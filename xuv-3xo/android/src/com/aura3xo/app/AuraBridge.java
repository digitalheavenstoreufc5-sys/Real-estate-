package com.aura3xo.app;

import android.bluetooth.BluetoothAdapter;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.Locale;

/** JavaScript ↔ Android bridge exposed to the bundled Aura 3XO web UI. */
public class AuraBridge {
    private final MainActivity act;
    private final Handler main = new Handler(Looper.getMainLooper());
    private TextToSpeech tts;

    AuraBridge(MainActivity act) {
        this.act = act;
        try {
            tts = new TextToSpeech(act, new TextToSpeech.OnInitListener() {
                public void onInit(int status) {
                    if (status == TextToSpeech.SUCCESS && tts != null) tts.setLanguage(Locale.getDefault());
                }
            });
        } catch (Exception ignored) {}
    }

    void destroy() {
        if (tts != null) { try { tts.shutdown(); } catch (Exception ignored) {} tts = null; }
    }

    private void js(final String call) {
        main.post(new Runnable() { public void run() { act.runJs(call); } });
    }

    private SharedPreferences prefs() {
        return act.getSharedPreferences("aura3xo", Context.MODE_PRIVATE);
    }

    @JavascriptInterface public String getPlatform() { return "android"; }
    @JavascriptInterface public String getAppVersion() { return "1.0.0"; }

    @JavascriptInterface
    public String getSetting(String key, String def) { return prefs().getString(key, def); }

    @JavascriptInterface
    public void saveSetting(String key, String value) { prefs().edit().putString(key, value).apply(); }

    @JavascriptInterface
    public void onReady() { act.onWebViewReady(); }

    @JavascriptInterface
    public void speakWelcome(String name) {
        final String text = "Welcome back, " + (name == null || name.trim().length() == 0 ? "" : name.trim());
        main.post(new Runnable() {
            public void run() {
                if (tts == null) return;
                try {
                    if (Build.VERSION.SDK_INT >= 21) tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "aura-welcome");
                    else tts.speak(text, TextToSpeech.QUEUE_FLUSH, null);
                } catch (Exception ignored) {}
            }
        });
    }

    @JavascriptInterface
    public String getDeviceInfo() {
        try {
            JSONObject o = new JSONObject();
            o.put("model", Build.MODEL);
            o.put("brand", Build.MANUFACTURER);
            o.put("android", Build.VERSION.RELEASE);
            o.put("sdk", Build.VERSION.SDK_INT);
            o.put("width", act.getResources().getDisplayMetrics().widthPixels);
            o.put("height", act.getResources().getDisplayMetrics().heightPixels);
            o.put("density", act.getResources().getDisplayMetrics().density);
            return o.toString();
        } catch (Exception e) { return "{}"; }
    }

    @JavascriptInterface
    public void setBrightness(final int percent) {
        main.post(new Runnable() {
            public void run() {
                try {
                    int b = Math.max(10, Math.min(255, percent * 255 / 100));
                    Settings.System.putInt(act.getContentResolver(), Settings.System.SCREEN_BRIGHTNESS, b);
                    android.view.WindowManager.LayoutParams lp = act.getWindow().getAttributes();
                    lp.screenBrightness = b / 255f;
                    act.getWindow().setAttributes(lp);
                } catch (Exception ignored) {}
            }
        });
    }

    @JavascriptInterface
    public void setKeepScreenOn(final boolean keep) {
        main.post(new Runnable() {
            public void run() {
                if (keep) act.getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else act.getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            }
        });
    }

    @JavascriptInterface
    public void setVolume(final int percent) {
        main.post(new Runnable() {
            public void run() {
                try {
                    AudioManager am = (AudioManager) act.getSystemService(Context.AUDIO_SERVICE);
                    if (am != null) {
                        int max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
                        am.setStreamVolume(AudioManager.STREAM_MUSIC, Math.max(0, Math.min(max, percent * max / 100)), 0);
                    }
                } catch (Exception ignored) {}
            }
        });
    }

    @JavascriptInterface public String getDriveStats() { return act.getDriveStats(); }
    @JavascriptInterface public String getObdStatus() { return act.obd == null ? "{\"connected\":false}" : act.obd.getStatus(); }

    @JavascriptInterface
    public void getBluetoothDevices() {
        new Thread(new Runnable() {
            public void run() {
                JSONArray arr = act.obd == null ? new JSONArray() : act.obd.pairedDevices();
                js("AuraNative.onBluetoothDevices(" + arr.toString() + ")");
            }
        }, "aura-bt-list").start();
    }

    @JavascriptInterface
    public boolean isBluetoothOn() {
        BluetoothAdapter bt = BluetoothAdapter.getDefaultAdapter();
        return bt != null && bt.isEnabled();
    }

    @JavascriptInterface
    public void enableBluetooth() {
        main.post(new Runnable() {
            public void run() {
                try {
                    BluetoothAdapter bt = BluetoothAdapter.getDefaultAdapter();
                    if (bt != null && !bt.isEnabled()) bt.enable();
                } catch (Exception ignored) {}
            }
        });
    }

    @JavascriptInterface
    public void connectBluetoothObd(final String address, final String name) {
        main.post(new Runnable() {
            public void run() { if (act.obd != null) act.obd.connectBluetooth(address, name); }
        });
    }

    @JavascriptInterface
    public void connectWifiObd(final String host, final int port) {
        main.post(new Runnable() {
            public void run() { if (act.obd != null) act.obd.connectWifi(host, port); }
        });
    }

    @JavascriptInterface
    public void disconnectObd() {
        main.post(new Runnable() { public void run() { if (act.obd != null) act.obd.stop(); } });
    }

    @JavascriptInterface
    public void readFaultCodes() {
        main.post(new Runnable() { public void run() { if (act.obd != null) act.obd.readCodes(); } });
    }

    @JavascriptInterface
    public void launchNavigation() {
        main.post(new Runnable() {
            public void run() {
                try {
                    Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0?q=Mahindra+XUV+3XO"));
                    i.setPackage("com.google.android.apps.maps");
                    act.startActivity(i);
                } catch (Exception e) {
                    try {
                        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0"));
                        act.startActivity(Intent.createChooser(i, "Navigation"));
                    } catch (Exception ignored) {
                        Toast.makeText(act, "No navigation app installed", Toast.LENGTH_SHORT).show();
                    }
                }
            }
        });
    }

    @JavascriptInterface
    public void launchCarPlay() {
        main.post(new Runnable() {
            public void run() {
                String[] packages = { "com.diplay.carplay", "com.zjx.app.carplay", "com.carplay.launcher" };
                for (int i = 0; i < packages.length; i++) {
                    try {
                        Intent intent = act.getPackageManager().getLaunchIntentForPackage(packages[i]);
                        if (intent != null) { act.startActivity(intent); return; }
                    } catch (Exception ignored) {}
                }
                js("AuraNative.onCarPlayMissing()");
            }
        });
    }

    @JavascriptInterface
    public void showStockLauncher() {
        main.post(new Runnable() {
            public void run() {
                try {
                    Intent home = new Intent(Intent.ACTION_MAIN);
                    home.addCategory(Intent.CATEGORY_HOME);
                    home.addCategory(Intent.CATEGORY_DEFAULT);
                    ResolveInfo ri = act.getPackageManager().resolveActivity(home, PackageManager.MATCH_DEFAULT_ONLY);
                    String current = act.getPackageName();
                    if (ri != null && ri.activityInfo != null && !current.equals(ri.activityInfo.packageName)) {
                        Intent i = new Intent(home);
                        i.setClassName(ri.activityInfo.packageName, ri.activityInfo.name);
                        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        act.startActivity(i);
                    } else {
                        Intent chooser = Intent.createChooser(home, "Choose home screen");
                        chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        act.startActivity(chooser);
                    }
                } catch (Exception ignored) {}
            }
        });
    }

    @JavascriptInterface
    public void pickFile(final String kind) {
        main.post(new Runnable() {
            public void run() {
                try {
                    Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                    i.setType("image".equals(kind) ? "image/*" : "audio/*");
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    act.startActivityForResult(Intent.createChooser(i, "Choose " + kind),
                            "image".equals(kind) ? MainActivity.REQ_PICK_IMAGE : MainActivity.REQ_PICK_AUDIO);
                } catch (Exception ignored) {}
            }
        });
    }

    @JavascriptInterface
    public void importSharedFiles() {
        main.post(new Runnable() { public void run() { act.importSharedFiles(); } });
    }

    @JavascriptInterface
    public void toast(final String message) {
        main.post(new Runnable() {
            public void run() { Toast.makeText(act, message, Toast.LENGTH_SHORT).show(); }
        });
    }

    static String readStreamAsBase64(InputStream in) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        return android.util.Base64.encodeToString(out.toByteArray(), android.util.Base64.NO_WRAP);
    }

    void onPickedFile(final String kind, final String mime, final String base64) {
        try {
            JSONObject o = new JSONObject();
            o.put("kind", kind);
            o.put("mime", mime);
            o.put("data", base64);
            js("AuraNative.onFilePicked(" + o.toString() + ")");
        } catch (Exception ignored) {}
    }

    void onImportedFiles(final JSONArray files) {
        js("AuraNative.onImportedFiles(" + files.toString() + ")");
    }
}
