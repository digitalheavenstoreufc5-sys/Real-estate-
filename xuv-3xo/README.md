# Aura 3XO — home screen for the Mahindra XUV 3XO

An Ignis-inspired head-unit home screen built specifically for the **Mahindra XUV 3XO REVX EDGE (O)** in **Everest White with black roof**, personalised for **Noamaan Shaikh**.

- **Native Android APK:** `Aura3XO.apk` — an installable launcher app with real Bluetooth/Wi-Fi ELM327 OBD readings, GPS drive stats, native welcome speech and boot/ignition handling. See `android/README.md`.
- **Web preview:** a self-contained web app (no build step, no backend, no external requests) that can also be installed as a PWA or opened fullscreen on an Android head unit.

## Run locally

```bash
node xuv-3xo/server.mjs
# open http://localhost:3000
```

## What works

- **Welcome & goodbye sequences** — twin-peaks emblem, line of light, car rising out of the dark, name greeting, goodbye with headlights blinking and drive summary.
- **Personalisation** — your name, variant line, paint finish, MH/other state number plate, 7 accent themes, 10 configurable home widgets, custom car photo, custom welcome audio (chime / spoken greeting / uploaded file), and 4 screen-size layouts (12.3″ wide, 9/10″, 7″, portrait). Everything is saved in `localStorage` and never uploaded.
- **Screens** — Home, Music (Web Audio ambient synth + custom track upload + 3D-style wave visualiser + opt-in mic for visuals), Sport (speed/RPM dials + simulated 0–60 / 0–80 / 0–100 timer), Engine (gauge tiles + plain-English DTC examples), Maps (dark Mumbai-flavoured demo map).
- **Offline** — service worker caches the app and images.

## Honest limitations

This is a **web/PWA prototype**, not a replacement Android launcher:

- The gauges, map, and timed runs are clearly labelled **demo / simulated** data. A browser cannot reliably connect to a Bluetooth or Wi-Fi ELM327 OBD adapter on an Android head unit; real OBD telemetry and fault-code reading need the native Android app.
- Ignition-triggered startup and head-unit launcher replacement also require a native Android APK.
