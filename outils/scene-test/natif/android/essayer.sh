#!/bin/bash
# Dans un émulateur déjà démarré : installe l'application d'essai, prend des photos aux étapes du robot, vérifie ses notes.   bash essayer.sh dossier
set -euo pipefail
S=$1; adb logcat -c || true; adb install -r "$S/essai.apk"; adb shell am start -W -n essai.paf/com.appmoi.larecre.Essai; faites=""
for _ in $(seq 1 700); do sleep 1; adb logcat -d -s PAF:I > "$S/essai.txt" || true; for e in accueil jeu reduite pause; do if [[ $faites != *$e* ]] && grep -q "ETAPE $e" "$S/essai.txt"; then adb exec-out screencap -p > "$S/$e.png"; faites="$faites $e"; fi; done; grep -q 'PAF *: FIN' "$S/essai.txt" && break; done
adb exec-out screencap -p > "$S/fin.png" || true; adb logcat -d | grep -iE "PAF|AndroidRuntime|DEBUG  *:|vulkan|panick|chromium" | tail -80 > "$S/journal.txt" || true; cat "$S/essai.txt"; tail -40 "$S/journal.txt" | cut -c1-300; for f in "$S"/*.png; do n=$(basename "$f" .png); convert "$f" -resize 760x760 -quality 55 "$S/$n.jpg" && echo "PHOTO $n $(base64 -w0 "$S/$n.jpg")"; done; grep -q 'ouvert rust' "$S/essai.txt" && grep -q 'PAF *: FIN' "$S/essai.txt" && ! grep -q '✗' "$S/essai.txt"
