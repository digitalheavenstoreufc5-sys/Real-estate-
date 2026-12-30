package com.aura3xo.app;

import android.Manifest;
import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.OpenableColumns;
import android.util.Log;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;

public class MainActivity extends Activity {
    static final int REQ_PICK_IMAGE = 4101;
    static final int REQ_PICK_AUDIO = 4102;
    static final int REQ_PERMISSIONS = 4103;
    private static final String TAG = "Aura3XO";

    private WebView web;
    private AuraBridge bridge;
    ObdManager obd;
    private final Handler main = new Handler(Looper.getMainLooper());

    private long sessionStart = System.currentTimeMillis();
    private long lastScreenOff = 0;
    private double driveKm = 0;
    private int driveMin = 0;
    private Location lastLocation = null;
    private LocationListener gpsListener;
    private boolean webReady = false;
    private boolean backPressedOnce = false;

    private final BroadcastReceiver powerReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            String a = intent.getAction();
            if (Intent.ACTION_SCREEN_OFF.equals(a)) {
                lastScreenOff = System.currentTimeMillis();
                runJs("AuraNative.onIgnitionOff()");
            } else if (Intent.ACTION_SCREEN_ON.equals(a) || Intent.ACTION_USER_PRESENT.equals(a)) {
                long gap = System.currentTimeMillis() - lastScreenOff;
                if (lastScreenOff > 0 && gap > 45000) runJs("AuraNative.onIgnitionOn()");
            }
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideBars();
        setContentView(R.layout.aura_main);

        web = (WebView) findViewById(R.id.web);
        configureWebView();

        bridge = new AuraBridge(this);
        web.addJavascriptInterface(bridge, "AuraBridge");

        obd = new ObdManager(new ObdManager.Listener() {
            public void onData(final JSONObject data) {
                runJs("AuraNative.onObd(" + data.toString() + ")");
            }
            public void onStatus(final String status, final String detail) {
                try {
                    JSONObject o = new JSONObject();
                    o.put("status", status);
                    o.put("detail", detail);
                    runJs("AuraNative.onObdStatus(" + o.toString() + ")");
                } catch (Exception ignored) {}
            }
            public void onCodes(final JSONArray codes) {
                runJs("AuraNative.onFaultCodes(" + codes.toString() + ")");
            }
        });

        web.loadUrl("file:///android_asset/www/index.html");
        requestPermissionsIfNeeded();
        startGps();
    }

    private void configureWebView() {
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowFileAccessFromFileURLs(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        s.setTextZoom(100);
        if (Build.VERSION.SDK_INT >= 21) WebView.setWebContentsDebuggingEnabled(true);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                Uri uri = req.getUrl();
                if (uri != null && ("http".equals(uri.getScheme()) || "https".equals(uri.getScheme()))) {
                    try { v.getContext().startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (Exception ignored) {}
                    return true;
                }
                return false;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(ConsoleMessage cm) {
                Log.d(TAG, cm.message() + " @" + cm.lineNumber());
                return true;
            }
            @Override public void onProgressChanged(WebView v, int p) {
                if (p == 100 && !webReady) {
                    webReady = true;
                    runJs("AuraNative.onPageLoaded()");
                }
            }
        });
        web.setBackgroundColor(0xFF07080B);
    }

    void runJs(final String script) {
        main.post(new Runnable() {
            public void run() { if (web != null) web.evaluateJavascript(script, null); }
        });
    }

    void onWebViewReady() {
        runJs("AuraNative.onReady(" + getDriveStats() + ")");
        SharedPreferences p = getSharedPreferences("aura3xo", MODE_PRIVATE);
        String obdType = p.getString("obd_type", "");
        String obdAddr = p.getString("obd_address", "");
        if ("bluetooth".equals(obdType) && obdAddr.length() > 0) {
            obd.connectBluetooth(obdAddr, p.getString("obd_name", "ELM327"));
        } else if ("wifi".equals(obdType) && obdAddr.contains(":")) {
            try {
                String[] parts = obdAddr.split(":");
                obd.connectWifi(parts[0], Integer.parseInt(parts[1]));
            } catch (Exception ignored) {}
        }
    }

    String getDriveStats() {
        try {
            JSONObject o = new JSONObject();
            long elapsedMin = (System.currentTimeMillis() - sessionStart) / 60000;
            o.put("driveMin", Math.max(driveMin, (int) elapsedMin));
            o.put("driveKm", driveKm);
            o.put("speed", lastLocation != null && lastLocation.hasSpeed() ? Math.round(lastLocation.getSpeed() * 3.6f) : 0);
            return o.toString();
        } catch (Exception e) { return "{}"; }
    }

    private void startGps() {
        try {
            final LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
            if (lm == null) return;
            gpsListener = new LocationListener() {
                public void onLocationChanged(Location loc) {
                    if (lastLocation != null) {
                        float dist = lastLocation.distanceTo(loc);
                        if (dist > 2 && dist < 500) driveKm += dist / 1000.0;
                        if (loc.hasSpeed() && loc.getSpeed() > 0.5) {
                            driveMin = (int) ((System.currentTimeMillis() - sessionStart) / 60000);
                        }
                        runJs("AuraNative.onGps(" + getDriveStats() + ")");
                    }
                    lastLocation = loc;
                }
                public void onStatusChanged(String p, int s, Bundle e) {}
                public void onProviderEnabled(String p) {}
                public void onProviderDisabled(String p) {}
            };
            if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1500, 3, gpsListener);
                lm.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 3000, 10, gpsListener);
            }
        } catch (Exception ignored) {}
    }

    private void requestPermissionsIfNeeded() {
        List<String> need = new ArrayList<String>();
        String[] perms = {
            Manifest.permission.ACCESS_FINE_LOCATION,
            Manifest.permission.ACCESS_COARSE_LOCATION,
            Manifest.permission.READ_EXTERNAL_STORAGE
        };
        for (int i = 0; i < perms.length; i++) {
            if (checkSelfPermission(perms[i]) != PackageManager.PERMISSION_GRANTED) need.add(perms[i]);
        }
        if (!need.isEmpty()) requestPermissions(need.toArray(new String[need.size()]), REQ_PERMISSIONS);
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] results) {
        super.onRequestPermissionsResult(req, perms, results);
        if (req == REQ_PERMISSIONS) startGps();
    }

    @Override
    protected void onResume() {
        super.onResume();
        hideBars();
        IntentFilter f = new IntentFilter();
        f.addAction(Intent.ACTION_SCREEN_OFF);
        f.addAction(Intent.ACTION_SCREEN_ON);
        f.addAction(Intent.ACTION_USER_PRESENT);
        registerReceiver(powerReceiver, f);
        if (webReady) runJs("AuraNative.onResume()");
    }

    @Override
    protected void onPause() {
        try { unregisterReceiver(powerReceiver); } catch (Exception ignored) {}
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (obd != null) obd.stop();
        if (bridge != null) bridge.destroy();
        try {
            LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
            if (lm != null && gpsListener != null) lm.removeUpdates(gpsListener);
        } catch (Exception ignored) {}
        super.onDestroy();
    }

    @Override
    protected void onActivityResult(int req, int result, Intent data) {
        super.onActivityResult(req, result, data);
        if (result != RESULT_OK || data == null || data.getData() == null) return;
        final String kind = req == REQ_PICK_IMAGE ? "image" : "audio";
        Uri uri = data.getData();
        try {
            ContentResolver cr = getContentResolver();
            String mime = cr.getType(uri);
            if (mime == null) mime = "image".equals(kind) ? "image/jpeg" : "audio/mpeg";
            InputStream in = cr.openInputStream(uri);
            if (in == null) return;
            String b64 = AuraBridge.readStreamAsBase64(in);
            in.close();
            bridge.onPickedFile(kind, mime, b64 + "|" + fileName(uri));
        } catch (Exception e) {
            Log.w(TAG, "File import failed: " + e.getMessage());
        }
    }

    private String fileName(Uri uri) {
        String name = "file";
        try {
            Cursor c = getContentResolver().query(uri, null, null, null, null);
            if (c != null) {
                int idx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0 && c.moveToFirst()) name = c.getString(idx);
                c.close();
            }
        } catch (Exception ignored) {}
        return name;
    }

    void importSharedFiles() {
        final JSONArray found = new JSONArray();
        try {
            File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
            File[] files = dir.listFiles();
            if (files != null) {
                for (int i = 0; i < files.length; i++) {
                    File f = files[i];
                    String n = f.getName().toLowerCase();
                    String kind = null, mime = null;
                    if (n.endsWith(".jpg") || n.endsWith(".jpeg") || n.endsWith(".png") || n.endsWith(".webp")) {
                        kind = "image"; mime = n.endsWith(".png") ? "image/png" : "image/jpeg";
                    } else if (n.endsWith(".mp3") || n.endsWith(".wav") || n.endsWith(".m4a") || n.endsWith(".ogg") || n.endsWith(".aac")) {
                        kind = "audio"; mime = n.endsWith(".wav") ? "audio/wav" : "audio/mpeg";
                    }
                    if (kind != null && f.length() < 6 * 1024 * 1024) {
                        FileInputStream in = new FileInputStream(f);
                        String b64 = AuraBridge.readStreamAsBase64(in);
                        in.close();
                        JSONObject o = new JSONObject();
                        o.put("kind", kind);
                        o.put("mime", mime);
                        o.put("name", f.getName());
                        o.put("data", "data:" + mime + ";base64," + b64);
                        found.put(o);
                    }
                }
            }
        } catch (Exception ignored) {}
        bridge.onImportedFiles(found);
    }

    private void hideBars() {
        View decor = getWindow().getDecorView();
        decor.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideBars();
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK) {
            web.evaluateJavascript(
                    "(function(){return typeof AuraNative!=='undefined' && AuraNative.onBack()===true;})()",
                    new ValueCallback<String>() {
                        public void onReceiveValue(String value) {
                            boolean consumed = "true".equals(value);
                            if (!consumed) main.post(new Runnable() {
                                public void run() { handleBack(); }
                            });
                        }
                    });
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    private void handleBack() {
        if (backPressedOnce) {
            bridge.showStockLauncher();
            backPressedOnce = false;
            return;
        }
        backPressedOnce = true;
        runJs("AuraNative.onBackHint()");
        main.postDelayed(new Runnable() {
            public void run() { backPressedOnce = false; }
        }, 2500);
    }
}
