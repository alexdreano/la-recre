#!/bin/bash
# La vraie application, en version d'essai sans clé, dans un émulateur déjà démarré.   bash android.sh dossier-des-photos
set -euo pipefail
# un émulateur sans vraie carte graphique peut ne plus répondre : aucune commande n'attend sans fin
adb() { timeout 40 "$(type -P adb)" "$@"; }
S=$(mkdir -p "$1" && cd "$1" && pwd); cd "$(dirname "$0")/../../../../natif"; A=android/app/build/outputs/apk/debug/app-debug.apk
adb shell wm size 540x1200 || true; adb shell wm density 210 || true; adb logcat -G 8M || true; adb logcat -c || true; timeout 300 "$(type -P adb)" install -r "$A"; adb shell am start -W -n com.appmoi.larecre/.MainActivity; k=0; touch "$S/visite.txt"
for _ in $(seq 1 150); do sleep 6; adb logcat -d | grep -oE 'VISITE .*' | cut -c1-600 > "$S/neuf.txt" || true; if [ -s "$S/neuf.txt" ]; then diff "$S/visite.txt" "$S/neuf.txt" | grep '^>' || true; mv "$S/neuf.txt" "$S/visite.txt"; fi; pgrep -f qemu-system > /dev/null || { echo "✗ l'émulateur s'est arrêté"; tail -15 "${RUNNER_TEMP:-/tmp}/emulateur.txt"; break; }; m=$(wc -l < "$S/visite.txt"); if (( _ % 4 == 0 )); then k=$((k + 1)); adb exec-out screencap -p > "$S/vue-$(printf %02d $k).png" || true; fi; grep -q 'VISITE FINIE' "$S/visite.txt" && break; done
sleep 2; adb exec-out screencap -p > "$S/z-fin.png" || true; sort -u "$S/visite.txt"; (adb logcat -d || true) | grep -E "AndroidRuntime|FATAL|crash_dump" | tail -20 | cut -c1-300 || true
for f in $(ls "$S"/*.png | awk 'NR%2==1' | tail -14) "$S/z-fin.png"; do n=$(basename "$f" .png | tr 0-9 a-j); convert "$f" -resize 520x520 -quality 50 "$S/$n.jpg" && echo "PHOTO $n $(base64 -w0 "$S/$n.jpg")"; done
grep -q 'VISITE FINIE' "$S/visite.txt" && ! grep -q 'VISITE KO' "$S/visite.txt"
