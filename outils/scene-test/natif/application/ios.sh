#!/bin/bash
# La vraie application, sans signature, dans le simulateur d'iPhone.   bash ios.sh dossier-des-photos
set -euo pipefail
borne() { perl -e 'alarm shift; exec @ARGV' "$@"; }; dit() { echo "== $(date +%H:%M:%S) $*"; }
S=$(mkdir -p "$1" && cd "$1" && pwd); cd "$(dirname "$0")/../../../../natif"
dit construire; xcodebuild -version; xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath "$S/x" CODE_SIGNING_ALLOWED=NO ARCHS="$(uname -m)" build > "$S/xcode.txt" 2>&1 || { grep -E "error:|BUILD|error\[|ld: |Undefined" "$S/xcode.txt" | head -30; exit 1; }
app=$(ls -d "$S"/x/Build/Products/Debug-iphonesimulator/*.app | head -1); id=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$app/Info.plist")
# la même construction que pour TestFlight, vrai téléphone et version finale, sans la signature
dit "construire pour un vrai iPhone"; xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release -sdk iphoneos -destination 'generic/platform=iOS' -derivedDataPath "$S/x" CODE_SIGNING_ALLOWED=NO build > "$S/xcode-iphone.txt" 2>&1 || { grep -E "error:|BUILD|error\[|ld: |Undefined" "$S/xcode-iphone.txt" | head -30; exit 1; }
vrai=$(ls -d "$S"/x/Build/Products/Release-iphoneos/*.app | head -1); nm "$vrai/App" 2>/dev/null | grep -c paf_ | sed 's/^/moteur dans la version iPhone, fonctions trouvées : /' || true; ls -lh "$vrai/App" | awk '{print "programme :",$5}'
dit simulateur; tel=$(borne 120 xcrun simctl list devices available -j | node -e 'const d=JSON.parse(require("fs").readFileSync(0)).devices;const L=Object.entries(d).filter(([k])=>/iOS/.test(k)).sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true})).flatMap(([,v])=>v).filter(x=>/^iPhone/.test(x.name));console.log((L.filter(x=>/Pro$/.test(x.name)).at(-1)||L.at(-1)).udid)')
borne 120 xcrun simctl boot "$tel" || true; borne 600 xcrun simctl bootstatus "$tel" -b | tail -2; borne 240 xcrun simctl install "$tel" "$app"; fil=
# un simulateur qui sort du démarrage est parfois trop occupé pour ouvrir l'application : trois essais, puis on dit ce qu'il faisait
for k in 1 2 3; do dit "ouvrir, essai $k"; fil=$(borne 240 xcrun simctl launch --terminate-running-process "$tel" "$id" | grep -oE '[0-9]+$') && break; fil=; sleep 15; done
[ -n "$fil" ] || { echo "✗ l'application ne s'ouvre pas"; uptime; borne 60 xcrun simctl spawn "$tel" log show --last 6m --style compact --predicate 'process == "App" OR eventMessage CONTAINS "'"$id"'"' 2>/dev/null | tail -40 | cut -c1-300; exit 1; }
data=$(xcrun simctl get_app_container "$tel" "$id" data)
# ce que la visite a noté est dans le stockage de la page, un fichier SQLite en UTF-16
notes() { find "$data/Library/WebKit" -name 'localstorage.sqlite3' 2>/dev/null | while read -r f; do cp "$f"* "$S/" 2>/dev/null; sqlite3 "$S/localstorage.sqlite3" "select hex(value) from ItemTable where key='visite'" 2>/dev/null | xxd -r -p | iconv -f UTF-16LE -t UTF-8 2>/dev/null; echo; done; }
fini=non; for i in $(seq 1 60); do sleep 12; borne 60 xcrun simctl io "$tel" screenshot "$S/vue-$(printf %02d "$i").png" > /dev/null 2>&1 || true; notes > "$S/visite.txt" || true; [ "$(grep -oE '(OK|KO) [a-z-]+ :' "$S/visite.txt" | sort -u | wc -l)" -ge 6 ] && { fini=oui; sleep 8; break; }; kill -0 "$fil" 2>/dev/null || { echo "✗ l'application s'est fermée"; break; }; done
borne 60 xcrun simctl io "$tel" screenshot "$S/z-fin.png" || true; echo "VISITE $(cat "$S/visite.txt")"
for f in $(ls "$S"/vue-*.png | tail -14) "$S/z-fin.png"; do n=$(basename "$f" .png | tr 0-9 a-j); borne 60 sips -Z 560 -s format jpeg -s formatOptions 50 "$f" --out "$S/$n.jpg" > /dev/null && echo "PHOTO $n $(base64 -i "$S/$n.jpg" | tr -d '\n')"; done; rm -rf "$S/x"
[ $fini = oui ] && ! grep -q 'KO ' "$S/visite.txt"
