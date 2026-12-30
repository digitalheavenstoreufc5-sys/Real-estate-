#!/usr/bin/env bash
# Build a signed, installable Aura 3XO APK for Android 6+ head units.
# The Android build tools are fetched into AURA_TOOLS_DIR (default /tmp/android-tools).
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
WEB="$(cd "$HERE/.." && pwd)"
TOOLS="${AURA_TOOLS_DIR:-/tmp/android-tools}"
BUILD="$HERE/build"
JAVA_BIN="${JAVA_HOME:+$JAVA_HOME/bin/}java"

echo "== Aura 3XO APK build =="
echo "Web assets: $WEB"
echo "Tools:      $TOOLS"

fetch_blob() { # repo branch path dest
  local repo="$1" br="$2" path="$3" dest="$4"
  local sha
  sha=$(curl -fsSL "https://api.github.com/repos/$repo/git/trees/$br?recursive=1" \
    | python3 -c 'import sys,json; t=json.load(sys.stdin)["tree"]; print(next(x["sha"] for x in t if x["path"]==sys.argv[1]))' "$path")
  curl -fsSL -H "Accept: application/vnd.github.raw" -o "$dest" \
    "https://api.github.com/repos/$repo/git/blobs/$sha"
}

fetch_tools() {
  mkdir -p "$TOOLS/node"
  echo "Fetching Android build tools into $TOOLS (one time)…"
  # JRE 25 (ecj + dx run on it)
  local whl
  whl=$(curl -fsSL https://pypi.org/pypi/jdk4py/json \
    | python3 -c 'import sys,json; print(next(u["url"] for u in json.load(sys.stdin)["urls"] if "manylinux_2_17_x86_64.whl" in u["filename"]))')
  curl -fsSL -o "$TOOLS/jdk4py.whl" "$whl"
  python3 -m zipfile -e "$TOOLS/jdk4py.whl" "$TOOLS/jdk4py"
  chmod +x "$TOOLS/jdk4py/jdk4py/java-runtime/bin/java"
  JAVA_BIN="$TOOLS/jdk4py/jdk4py/java-runtime/bin/java"

  # android.jar (API 30)
  fetch_blob wyu0hop/android-platforms master android-30/android.jar "$TOOLS/android.jar"
  # Eclipse Java compiler
  fetch_blob SDI4Apps/liferay master dependencies/com.liferay.jasper.jspc/lib/ecj.jar "$TOOLS/ecj.jar"
  # dx (DEX compiler)
  fetch_blob khoa-aosp-folk/android.googlesource.com-platform-prebuilts-build-tools android10-c2f2-s2-release common/framework/dx.jar "$TOOLS/dx.jar"
  # aapt2
  curl -fsSL -o "$TOOLS/aaptjs3.tgz" https://registry.npmjs.org/aaptjs3/-/aaptjs3-2.0.2.tgz
  tar -xzf "$TOOLS/aaptjs3.tgz" -C "$TOOLS" package/bin/x64/linux/aapt2
  mv "$TOOLS/package/bin/x64/linux/aapt2" "$TOOLS/aapt2"
  rm -rf "$TOOLS/package" "$TOOLS/aaptjs3.tgz"
  chmod +x "$TOOLS/aapt2"
  # APK v1/v2/v3 signer
  npm install --prefix "$TOOLS/node" apk_sign_ts@1.0.1 --no-audit --no-fund >/dev/null
}

if [ ! -f "$TOOLS/android.jar" ] || [ ! -f "$TOOLS/ecj.jar" ] || [ ! -f "$TOOLS/dx.jar" ] \
   || [ ! -f "$TOOLS/aapt2" ] || [ ! -x "$TOOLS/jdk4py/jdk4py/java-runtime/bin/java" ]; then
  fetch_tools
fi
JAVA_BIN="$TOOLS/jdk4py/jdk4py/java-runtime/bin/java"
if [ ! -f "$TOOLS/key.pem" ] || [ ! -f "$TOOLS/cert.pem" ]; then
  openssl req -x509 -newkey rsa:2048 -keyout "$TOOLS/key.pem" -out "$TOOLS/cert.pem" \
    -days 3650 -nodes -subj "/CN=Aura 3XO/O=Aura 3XO/C=IN" 2>/dev/null
fi

rm -rf "$BUILD"
mkdir -p "$BUILD/compiled" "$BUILD/assets/www" "$BUILD/gen" "$BUILD/classes" "$HERE/dist"
cp "$WEB/index.html" "$WEB/styles.css" "$WEB/app.js" "$WEB/sw.js" "$WEB/sw-register.js" "$WEB/manifest.json" "$BUILD/assets/www/"
cp -r "$WEB/assets/." "$BUILD/assets/www/assets/"

echo "[1/6] Compiling resources"
"$TOOLS/aapt2" compile --dir "$HERE/res" -o "$BUILD/compiled/res.zip"
"$TOOLS/aapt2" link -o "$BUILD/unsigned.apk" \
  -I "$TOOLS/android.jar" \
  --manifest "$HERE/AndroidManifest.xml" \
  --min-sdk-version 23 --target-sdk-version 30 \
  -R "$BUILD/compiled/res.zip" \
  -A "$BUILD/assets" \
  --java "$BUILD/gen" \
  --auto-add-overlay

echo "[2/6] Compiling Java"
find "$HERE/src" "$BUILD/gen" -name '*.java' > "$BUILD/sources.txt"
"$JAVA_BIN" -cp "$TOOLS/ecj.jar" org.eclipse.jdt.internal.compiler.batch.Main \
  -source 1.7 -target 1.7 -nowarn -bootclasspath "$TOOLS/android.jar" \
  -cp "$TOOLS/android.jar" -d "$BUILD/classes" @"$BUILD/sources.txt"

echo "[3/6] Building classes.dex"
"$JAVA_BIN" -cp "$TOOLS/dx.jar" com.android.dx.command.Main \
  --dex --output="$BUILD/classes.dex" "$BUILD/classes"

echo "[4/6] Aligning APK"
python3 "$HERE/align.py" "$BUILD/unsigned.apk" "$BUILD/aligned.apk" "$BUILD/classes.dex"

echo "[5/6] Signing APK (v1 + v2 + v3)"
node "$HERE/sign.mjs" "$BUILD/aligned.apk" "$WEB/Aura3XO.apk" \
  "$TOOLS/key.pem" "$TOOLS/cert.pem" "$TOOLS/node/node_modules"

echo "[6/6] Verifying"
"$TOOLS/aapt2" dump badging "$WEB/Aura3XO.apk" | head -6
echo "Done: $WEB/Aura3XO.apk"
