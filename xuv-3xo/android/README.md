# Aura 3XO — Android APK

Installable Android app for the **Mahindra XUV 3XO**, packaged as a native launcher wrapping the same Aura 3XO interface. Default name: **Noamaan Shaikh**. Other details (variant, plate, paint, welcome sound, car photo) are editable in the app and saved on the device.

## Install

Copy `xuv-3xo/Aura3XO.apk` to your Android head unit (USB or phone transfer) and open it. Allow "Install unknown apps". Android 6.0 (API 23) and newer.

To make it open automatically when you start the car: **Settings → Home / Default launcher → Aura 3XO → Always**. If your unit doesn't offer a launcher picker, open Aura 3XO and choose "Back to head unit's own home screen" from Settings when you need the stock launcher.

## Native features (beyond the web preview)

- **Home/launcher replacement** (`CATEGORY_HOME`) + `BOOT_COMPLETED` receiver so it greets you on start.
- **Real OBD-II telemetry** via Bluetooth SPP or Wi-Fi ELM327 adapter (RPM, coolant, battery voltage `ATRV`, engine load, speed, fuel level, Mode 03 fault codes). PIDs the XUV 3XO doesn't report are left blank — nothing is invented.
- **GPS drive time/distance/speed** for the drive summary and speed tile.
- **Native spoken welcome** via Android TextToSpeech ("Welcome back, Noamaan Shaikh"), plus chime or uploaded audio.
- **Settings → OBD-II adapter**: pair a Bluetooth ELM327 in Android Bluetooth settings, tap *Bluetooth devices*, then *Connect*; or enter your Wi-Fi adapter's `IP:port` (commonly `192.168.0.10:35000`). The adapter is remembered and reconnected on startup.
- **Settings → Head unit**: import your car photo / welcome sound from Downloads, replay welcome/goodbye, set brightness and volume, or return to the head unit's original launcher.
- **Immersive fullscreen**, screen-on/off detection to trigger welcome/goodbye, and hardware back-button navigation.

## Signing

The APK is signed (v1 + v2 + v3) with a self-signed key generated at build time, so it installs by sideloading but is **not** signed for Google Play or OTA updates from a different key. Keep `/tmp/android-tools/key.pem` and `cert.pem` if you want later builds to upgrade over this one.

## Rebuild

```bash
bash xuv-3xo/android/build-apk.sh
```

The script downloads a compact Android toolchain (JRE, `android.jar`, `ecj`, `dx`, `aapt2`, `apk_sign_ts`) into `AURA_TOOLS_DIR` (default `/tmp/android-tools`) on first run, then compiles Java, builds `classes.dex`, aligns and signs the APK into `xuv-3xo/Aura3XO.apk`.

## Known caveats

- **Goodbye on ignition-off** depends on how long your head unit keeps the display powered after the key is removed. If it cuts power instantly, the goodbye animation won't have time to render.
- **CarPlay (DiPlay)** is only launched if a compatible DiPlay/CarPlay app package is already installed; it is not bundled.
- The web app (`xuv-3xo/index.html`) remains the easiest way to preview changes in a browser; rebuild the APK after editing shared files.
