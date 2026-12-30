package com.aura3xo.app;

import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothSocket;
import android.os.Handler;
import android.os.Looper;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.util.UUID;

/**
 * ELM327 OBD-II reader over classic Bluetooth SPP or Wi-Fi TCP.
 * Speaks standard AT commands and Mode 01 PIDs; pushes parsed JSON to the WebView.
 * Any PID the car does not answer is reported as absent (never invented).
 */
public class ObdManager {
    private static final UUID SPP_UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");

    public interface Listener {
        void onData(JSONObject data);
        void onStatus(String status, String detail);
        void onCodes(JSONArray codes);
    }

    private final Handler main = new Handler(Looper.getMainLooper());
    private final Listener listener;
    private volatile boolean running = false;
    private volatile Socket wifiSocket;
    private volatile BluetoothSocket btSocket;
    private Thread worker;
    private String transport = "none";
    private String deviceName = "";

    public ObdManager(Listener listener) {
        this.listener = listener;
    }

    public String getStatus() {
        try {
            JSONObject o = new JSONObject();
            o.put("connected", running && (wifiSocket != null || btSocket != null));
            o.put("transport", transport);
            o.put("adapter", deviceName);
            return o.toString();
        } catch (Exception e) {
            return "{\"connected\":false}";
        }
    }

    public JSONArray pairedDevices() {
        JSONArray arr = new JSONArray();
        try {
            BluetoothAdapter bt = BluetoothAdapter.getDefaultAdapter();
            if (bt == null || !bt.isEnabled()) return arr;
            for (BluetoothDevice d : bt.getBondedDevices()) {
                JSONObject o = new JSONObject();
                o.put("name", d.getName() == null ? "ELM327" : d.getName());
                o.put("address", d.getAddress());
                arr.put(o);
            }
        } catch (Exception ignored) {}
        return arr;
    }

    public void connectBluetooth(String address, String name) {
        stop();
        transport = "bluetooth";
        deviceName = name == null || name.length() == 0 ? "ELM327 Bluetooth" : name;
        startWorker(new BluetoothTask(address));
    }

    public void connectWifi(String host, int port) {
        stop();
        transport = "wifi";
        deviceName = "ELM327 Wi-Fi";
        startWorker(new WifiTask(host, port));
    }

    private interface ConnectTask {
        void connect() throws Exception;
    }

    private void startWorker(final ConnectTask task) {
        running = true;
        status("connecting", "Connecting to " + deviceName + "…");
        worker = new Thread(new Runnable() {
            public void run() {
                try {
                    task.connect();
                    if (running) talk();
                } catch (final Exception e) {
                    if (running) status("error", e.getMessage() == null ? "Connection failed" : e.getMessage());
                } finally {
                    closeSocket();
                    running = false;
                    status("disconnected", "Disconnected");
                }
            }
        }, "aura-obd");
        worker.setDaemon(true);
        worker.start();
    }

    public void stop() {
        running = false;
        closeSocket();
        if (worker != null) {
            try { worker.join(400); } catch (Exception ignored) {}
            worker = null;
        }
        transport = "none";
        deviceName = "";
    }

    private void closeSocket() {
        Socket w = wifiSocket;
        wifiSocket = null;
        BluetoothSocket b = btSocket;
        btSocket = null;
        if (w != null) { try { w.close(); } catch (Exception ignored) {} }
        if (b != null) { try { b.close(); } catch (Exception ignored) {} }
    }

    private InputStream getInput() throws Exception {
        if (btSocket != null) return btSocket.getInputStream();
        if (wifiSocket != null) return wifiSocket.getInputStream();
        throw new Exception("Not connected");
    }

    private OutputStream getOutput() throws Exception {
        if (btSocket != null) return btSocket.getOutputStream();
        if (wifiSocket != null) return wifiSocket.getOutputStream();
        throw new Exception("Not connected");
    }

    private boolean isConnected() {
        return (btSocket != null && btSocket.isConnected()) || (wifiSocket != null && wifiSocket.isConnected());
    }

    private class BluetoothTask implements ConnectTask {
        private final String address;
        BluetoothTask(String address) { this.address = address; }
        public void connect() throws Exception {
            BluetoothAdapter bt = BluetoothAdapter.getDefaultAdapter();
            if (bt == null) throw new Exception("Bluetooth not available");
            if (!bt.isEnabled()) throw new Exception("Bluetooth is off");
            BluetoothDevice dev = bt.getRemoteDevice(address);
            BluetoothSocket bs = dev.createRfcommSocketToServiceRecord(SPP_UUID);
            try {
                bt.cancelDiscovery();
                bs.connect();
                btSocket = bs;
            } catch (Exception e) {
                try { bs.close(); } catch (Exception ignored) {}
                throw e;
            }
        }
    }

    private class WifiTask implements ConnectTask {
        private final String host;
        private final int port;
        WifiTask(String host, int port) { this.host = host; this.port = port; }
        public void connect() throws Exception {
            Socket s = new Socket();
            s.connect(new InetSocketAddress(host, port), 6000);
            s.setSoTimeout(6000);
            wifiSocket = s;
        }
    }

    private void status(final String st, final String detail) {
        main.post(new Runnable() {
            public void run() { listener.onStatus(st, detail); }
        });
    }

    private void talk() throws Exception {
        if (!isConnected()) return;
        final OutputStream out = getOutput();
        final BufferedReader in = new BufferedReader(new InputStreamReader(getInput(), "US-ASCII"));

        send(out, "ATZ");
        drain(in, 1200);
        send(out, "ATE0"); drain(in, 400);
        send(out, "ATL0"); drain(in, 300);
        send(out, "ATS0"); drain(in, 300);
        send(out, "ATH0"); drain(in, 300);
        send(out, "ATSP0"); drain(in, 400);

        status("connected", deviceName);
        final String[] pids = { "010C", "0105", "0104", "010D", "012F", "ATRV" };

        while (running && isConnected()) {
            final JSONObject data = new JSONObject();
            data.put("source", "obd");
            data.put("transport", transport);
            for (int i = 0; i < pids.length; i++) {
                if (!running) break;
                String pid = pids[i];
                String raw = query(in, out, pid);
                if (raw == null) continue;
                if (pid.equals("010C")) {
                    int[] ab = hexBytes(raw, 2);
                    if (ab != null) data.put("rpm", ((ab[0] * 256) + ab[1]) / 4);
                } else if (pid.equals("0105")) {
                    int[] a = hexBytes(raw, 1);
                    if (a != null) data.put("coolant", a[0] - 40);
                } else if (pid.equals("0104")) {
                    int[] a = hexBytes(raw, 1);
                    if (a != null) data.put("load", Math.round(a[0] * 100f / 255f));
                } else if (pid.equals("010D")) {
                    int[] a = hexBytes(raw, 1);
                    if (a != null) data.put("speed", a[0]);
                } else if (pid.equals("012F")) {
                    int[] a = hexBytes(raw, 1);
                    if (a != null) data.put("fuel", Math.round(a[0] * 100f / 255f));
                } else if (pid.equals("ATRV")) {
                    try {
                        double v = Double.parseDouble(raw.replace("V", "").trim());
                        if (v > 5 && v < 20) data.put("battery", v);
                    } catch (Exception ignored) {}
                }
            }
            if (data.length() > 2) {
                final JSONObject payload = data;
                main.post(new Runnable() {
                    public void run() { listener.onData(payload); }
                });
            }
            Thread.sleep(450);
        }
    }

    public void readCodes() {
        if (!running || !isConnected()) return;
        new Thread(new Runnable() {
            public void run() {
                try {
                    OutputStream out = getOutput();
                    BufferedReader in = new BufferedReader(new InputStreamReader(getInput(), "US-ASCII"));
                    String resp = query(in, out, "03");
                    final JSONArray codes = new JSONArray();
                    if (resp != null) {
                        String clean = resp.replaceAll("[^0-9A-Fa-f]", "");
                        for (int i = 0; i + 4 <= clean.length(); i += 4) {
                            String h = clean.substring(i, i + 4).toUpperCase();
                            if (h.startsWith("00") && h.endsWith("00")) continue;
                            String letter = "P";
                            int first = Integer.parseInt(h.substring(0, 1), 16);
                            if (first >= 8) letter = "U";
                            else if (first >= 4) letter = "B";
                            else if (first >= 2) letter = "C";
                            codes.put(letter + h);
                        }
                    }
                    main.post(new Runnable() {
                        public void run() { listener.onCodes(codes); }
                    });
                } catch (Exception ignored) {}
            }
        }, "aura-dtc").start();
    }

    private void send(OutputStream out, String cmd) throws Exception {
        out.write((cmd + "\r").getBytes("US-ASCII"));
        out.flush();
    }

    private void drain(BufferedReader in, long ms) {
        long end = System.currentTimeMillis() + ms;
        try {
            while (System.currentTimeMillis() < end && in.ready()) {
                if (in.readLine() == null) break;
            }
        } catch (Exception ignored) {}
    }

    private String query(BufferedReader in, OutputStream out, String cmd) {
        StringBuilder sb = new StringBuilder();
        try {
            send(out, cmd);
            long end = System.currentTimeMillis() + 2200;
            while (System.currentTimeMillis() < end) {
                if (!in.ready()) {
                    Thread.sleep(25);
                    continue;
                }
                String line = in.readLine();
                if (line == null) break;
                String t = line.trim();
                if (t.equals(">") || t.endsWith(">")) {
                    sb.append(t.replace(">", "").trim()).append(' ');
                    break;
                }
                if (t.length() == 0 || t.startsWith("SEARCHING") || t.startsWith("STOPPED")
                        || t.startsWith("NO DATA") || t.startsWith("UNABLE")
                        || t.startsWith("BUS INIT") || t.equalsIgnoreCase(cmd)) continue;
                if (t.matches("[0-9A-Fa-f ]+") || (cmd.equals("ATRV") && t.matches("[0-9.]+V?"))) {
                    sb.append(t).append(' ');
                }
            }
        } catch (Exception ignored) {
            return null;
        }
        String res = sb.toString().trim();
        return res.length() == 0 ? null : res;
    }

    private int[] hexBytes(String response, int count) {
        String compact = response.replaceAll("[^0-9A-Fa-f]", "");
        if (compact.length() < count * 2) return null;
        int[] out = new int[count];
        try {
            for (int i = 0; i < count; i++) {
                out[i] = Integer.parseInt(compact.substring(i * 2, i * 2 + 2), 16);
            }
        } catch (Exception e) {
            return null;
        }
        return out;
    }
}
