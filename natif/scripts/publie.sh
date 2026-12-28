#!/usr/bin/env bash
# Publie La Récré :
#   npm run publie -- test                   construit et envoie sur TestFlight et sur la piste interne de Google Play
#   npm run publie -- production [remplace]  met en ligne les builds déjà testés, sans reconstruire
# remplace retire d'abord de la revue Apple une version précédente qui y attend encore.
# --ios ou --android : un seul store. --sec : tous les contrôles, et rien n'est envoyé.
#
# Tout est contrôlé avant le premier envoi. Un store où la version est déjà en ligne est sauté : ce n'est
# pas une erreur. Une publication interrompue se reprend en relançant la même commande.
set -euo pipefail
cd "$(dirname "$0")/.."

usage() { echo "Usage : npm run publie -- test | production [remplace] [--ios | --android] [--sec]" >&2; exit 1; }
refuse() { echo "✗ $1" >&2; exit 1; }
MODE='' REMPLACE=false SEC=false IOS=oui ANDROID=oui
for a in "$@"; do
  case "$a" in
    test | production) [ -z "$MODE" ] || usage; MODE=$a ;;
    remplace) REMPLACE=true ;;
    --ios) ANDROID=non ;;
    --android) IOS=non ;;
    --sec) SEC=true ;;
    *) usage ;;
  esac
done
[ -n "$MODE" ] || usage
[ "$REMPLACE" = false ] || [ "$MODE" = production ] || usage
[ "$IOS$ANDROID" != nonnon ] || usage

propre() { [ -z "$(git status --porcelain)" ] || refuse "$1"; }
propre "Des changements ne sont pas validés : les valider ou les ranger avant de publier."

. scripts/environnement.sh

# Les clés : une variable vide, ou un fichier absent ou vide pour celles en _PATH. Leur contenu n'est jamais affiché.
CLES=''
if [ "$IOS" = oui ]; then CLES="RECRE_ASC_KEY_ID RECRE_ASC_ISSUER_ID RECRE_ASC_KEY_PATH RECRE_APPLE_TEAM_ID"; fi
if [ "$ANDROID" = oui ]; then
  CLES="$CLES RECRE_PLAY_JSON_PATH"
  if [ "$MODE" = test ]; then CLES="$CLES RECRE_ANDROID_KEYSTORE_PATH RECRE_ANDROID_KEYSTORE_PASSWORD RECRE_ANDROID_KEY_ALIAS RECRE_ANDROID_KEY_PASSWORD"; fi
fi
MANQUE=''
for nom in $CLES; do
  valeur=${!nom:-}
  case "$nom" in
    *_PATH) [ -s "$valeur" ] || MANQUE="$MANQUE $nom" ;;
    *) [ -n "$valeur" ] || MANQUE="$MANQUE $nom" ;;
  esac
done
if [ -n "$MANQUE" ]; then
  [ "$SEC" = true ] || refuse "Clés absentes :$MANQUE (voir natif/LISEZMOI.md)."
  echo "! Clés absentes :$MANQUE"
fi

node scripts/version.mjs --verifier
node scripts/textes.mjs
node ../outils/verifier.mjs
node ../outils/embarquer.mjs
if [ "$MODE" = test ]; then
  if [ "$IOS" = oui ]; then npx --no-install cap sync ios; fi
  if [ "$ANDROID" = oui ]; then npx --no-install cap sync android; fi
  propre "« cap sync » a changé des fichiers du dépôt : les valider avant de publier."
fi

# Ce que disent les stores, lu avant tout envoi. Les voies verifie rendent leur décision dans PUBLIE_ETAT.
PUBLIE_ETAT=$(mktemp -d)
export PUBLIE_ETAT
trap 'rm -rf "$PUBLIE_ETAT"' EXIT
trap 'exit 130' INT TERM
OPTIONS=()
if [ "$MODE" = production ]; then OPTIONS=(production:true); fi
juge() { # plateforme, options : affiche ce que dit le store, et rend faire ou sauter
  bash scripts/fastlane.sh "$1" verifie "${@:2}" >&2 || return 1
  local d
  d=$(cat "$PUBLIE_ETAT/$1" 2>/dev/null || true)
  case "$d" in faire | sauter) echo "$d" ;; *) return 1 ;; esac
}
if [ -n "$MANQUE" ]; then
  echo "! Stores non consultés, faute de clés"
else
  if [ "$IOS" = oui ]; then IOS=$(juge ios ${OPTIONS[@]+"${OPTIONS[@]}"} remplace:"$REMPLACE") || refuse "App Store Connect : rien n'a été envoyé."; fi
  if [ "$ANDROID" = oui ]; then ANDROID=$(juge android ${OPTIONS[@]+"${OPTIONS[@]}"}) || refuse "Google Play : rien n'a été envoyé."; fi
fi

VERSION=$(node -p 'require("./package.json").version')
envoie() {
  if [ "$SEC" = true ]; then echo "[sec] fastlane $*"; else bash scripts/fastlane.sh "$@"; fi
}
bilan() { # état du store, son nom, ce qui vient d'être fait
  case "$1" in
    sauter) echo "Version $VERSION : rien à publier sur $2, elle y est déjà." ;;
    non) ;;
    *) if [ "$SEC" = true ]; then echo "Version $VERSION : aurait été $3."; else echo "Version $VERSION : $3."; fi ;;
  esac
}
fait() { [ "$1" != non ] && [ "$1" != sauter ]; }

# Apple d'abord, Google Play ensuite.
if [ "$MODE" = test ]; then
  if fait "$IOS"; then envoie ios beta; fi
  bilan "$IOS" "l'App Store" "envoyée sur TestFlight"
  if fait "$ANDROID"; then envoie android interne; fi
  bilan "$ANDROID" "Google Play" "envoyée sur la piste interne de Google Play"
else
  if fait "$IOS"; then envoie ios production remplace:"$REMPLACE"; fi
  bilan "$IOS" "l'App Store" "soumise à la revue Apple"
  if fait "$ANDROID"; then envoie android production; fi
  bilan "$ANDROID" "Google Play" "promue en production sur Google Play"
fi
if [ "$SEC" = true ]; then echo "Mode sec : rien n'a été envoyé."; fi
