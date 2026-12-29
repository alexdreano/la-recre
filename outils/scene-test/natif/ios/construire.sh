#!/bin/bash
# Sur un Mac, à puce Apple ou Intel : construit l'application d'essai, la lance dans le simulateur d'iPhone, prend trois photos et vérifie ce que le robot a noté.   bash ios/construire.sh dossier-des-photos
set -euo pipefail
borne() { perl -e 'alarm shift; exec @ARGV' "$@"; }; dit() { echo "== $(date +%H:%M:%S) $*"; }
cd "$(dirname "$0")/.."; sortie=$(mkdir -p "${1:-/tmp/paf-ios}" && cd "${1:-/tmp/paf-ios}" && pwd); app="$sortie/Essai.app"; if [ "$(uname -m)" = arm64 ]; then cible=aarch64-apple-ios-sim; puce=arm64; else cible=x86_64-apple-ios; puce=x86_64; fi; rm -rf "$app"; mkdir -p "$app"
export IPHONEOS_DEPLOYMENT_TARGET=17.0
dit moteur; (cd ../moteur && cargo build --release --lib --target $cible && cargo build --release --lib --target aarch64-apple-ios)
dit application; node www.mjs "$app/www"
xcrun --sdk iphonesimulator swiftc -O -swift-version 5 -target $puce-apple-ios17.0-simulator -import-objc-header paf.h ios/PafMoteur.swift ios/Essai.swift ../moteur/target/$cible/release/libscene_paf.a -framework Metal -framework QuartzCore -framework WebKit -framework UIKit -lc++ -o "$app/Essai"
# le même fichier doit aussi compiler pour un vrai téléphone
xcrun --sdk iphoneos swiftc -O -swift-version 5 -target arm64-apple-ios17.0 -import-objc-header paf.h ios/PafMoteur.swift ios/Essai.swift ../moteur/target/aarch64-apple-ios/release/libscene_paf.a -framework Metal -framework QuartzCore -framework WebKit -framework UIKit -Xlinker -weak_framework -Xlinker MetalFX -lc++ -o "$sortie/Essai-iphone"; ls -la "$sortie/Essai-iphone"
cat > "$app/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>CFBundleIdentifier</key><string>essai.paf</string><key>CFBundleExecutable</key><string>Essai</string><key>CFBundleName</key><string>Essai</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleShortVersionString</key><string>1</string><key>CFBundleVersion</key><string>1</string><key>LSRequiresIPhoneOS</key><true/><key>MinimumOSVersion</key><string>17.0</string><key>UILaunchScreen</key><dict/><key>UIDeviceFamily</key><array><integer>1</integer><integer>2</integer></array></dict></plist>
P
codesign --force --sign - "$app" || true
dit simulateur; tel=$(borne 120 xcrun simctl list devices available -j | node -e 'const d=JSON.parse(require("fs").readFileSync(0)).devices;const L=Object.entries(d).filter(([k])=>/iOS/.test(k)).sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true})).flatMap(([,v])=>v).filter(x=>/^iPhone/.test(x.name));console.log((L.filter(x=>/Pro$/.test(x.name)).at(-1)||L.at(-1)).udid)')
echo "$tel"; borne 120 xcrun simctl boot "$tel" || true; borne 600 xcrun simctl bootstatus "$tel" -b | tail -3; dit installer; borne 120 xcrun simctl install "$tel" "$app"; dit lancer; borne 120 xcrun simctl launch "$tel" essai.paf; notes="$(xcrun simctl get_app_container "$tel" essai.paf data)/Documents/essai.txt"
faites=""; for _ in $(seq 1 420); do sleep 1; for e in accueil jeu reduite pause; do if [[ $faites != *$e* ]] && grep -q "ETAPE $e" "$notes" 2>/dev/null; then borne 60 xcrun simctl io "$tel" screenshot "$sortie/$e.png"; faites="$faites $e"; fi; done; grep -q '^FIN' "$notes" 2>/dev/null && break; done
borne 60 xcrun simctl io "$tel" screenshot "$sortie/fin.png" || true; cp "$notes" "$sortie/essai.txt" || true; cat "$sortie/essai.txt" || true
# de petites copies dans le journal : là où le stockage de GitHub n'est pas joignable, elles se relisent avec ../photos-du-journal.sh
for f in "$sortie"/*.png; do n=$(basename "$f" .png); borne 60 sips -Z 760 -s format jpeg -s formatOptions 55 "$f" --out "$sortie/$n.jpg" > /dev/null && echo "PHOTO $n $(base64 -i "$sortie/$n.jpg" | tr -d '\n')"; done
rm -rf "$app" "$sortie/Essai-iphone"; grep -q '^ouvert rust' "$sortie/essai.txt" && grep -q '^FIN' "$sortie/essai.txt" && ! grep -q '✗' "$sortie/essai.txt"
