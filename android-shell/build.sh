#!/usr/bin/env bash
# Builds a signed APK from the web export, with no Gradle and no Android SDK download.
# Needs: node, a JDK, and from Ubuntu: sudo apt install aapt apksigner zipalign dalvik-exchange
#   ANDROID_JAR  a framework jar with resources (Robolectric's android-all 14 from Maven Central works)
#   KEYSTORE     the signing key; KEYPASS_FILE holds its password. Keep both out of any zip or repository.
# Usage: ANDROID_JAR=... KEYSTORE=... KEYPASS_FILE=... android-shell/build.sh out.apk
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; app="$(dirname "$here")"; out="$(realpath -m "$1")"
: "${ANDROID_JAR:?}" "${KEYSTORE:?}" "${KEYPASS_FILE:?}"
w="$(mktemp -d)"; trap 'rm -rf "$w"' EXIT
version=$(node -p "require('$app/app.json').expo.version"); code=$(node -p "require('$app/app.json').expo.android.versionCode")
echo "== web export $version ($code)"
(cd "$app" && npx expo export -p web --output-dir "$w/www" >"$w/export.log" 2>&1) || { tail -20 "$w/export.log"; exit 1; }
find "$w/www" -name '*.map' -delete
echo "== resources"
cp -r "$here/res" "$w/res"
python3 "$here/icons.py" "$app/assets" "$w/res"
mkdir -p "$w/gen" "$w/classes"
aapt2 compile --dir "$w/res" -o "$w/res.zip"
aapt2 link -I "$ANDROID_JAR" --manifest "$here/AndroidManifest.xml" --min-sdk-version 26 --target-sdk-version 34 --version-code "$code" --version-name "$version" \
  --java "$w/gen" --auto-add-overlay -o "$w/base.apk" "$w/res.zip"
echo "== code"
find "$here/src" "$w/gen" -name '*.java' > "$w/sources"
javac -nowarn -Xlint:-options --release 8 -classpath "$ANDROID_JAR" -encoding UTF-8 -d "$w/classes" @"$w/sources"
dalvik-exchange --dex --min-sdk-version=26 --output="$w/classes.dex" "$w/classes"
echo "== package"
python3 - "$w" <<'P'
import sys, zipfile, os
w = sys.argv[1]
with zipfile.ZipFile(f'{w}/base.apk', 'a', zipfile.ZIP_DEFLATED) as z:
    z.write(f'{w}/classes.dex', 'classes.dex')
    for d, _, fs in os.walk(f'{w}/www'):
        for f in sorted(fs):
            p = os.path.join(d, f)
            if f.endswith('.wasm'): continue  # the browser's own SQLite; the APK uses Android's
            z.write(p, 'assets/www/' + os.path.relpath(p, f'{w}/www'))
P
zipalign -f -p 4 "$w/base.apk" "$w/aligned.apk"
mkdir -p "$(dirname "$out")"
apksigner sign --ks "$KEYSTORE" --ks-key-alias academy --ks-pass "file:$KEYPASS_FILE" --min-sdk-version 26 --v2-signing-enabled true --v3-signing-enabled true --out "$out" "$w/aligned.apk"
rm -f "$out.idsig"
apksigner verify --verbose --print-certs --min-sdk-version 26 "$out" | grep -E "^Verif|scheme|SHA-256" | head -8
ls -l "$out"
