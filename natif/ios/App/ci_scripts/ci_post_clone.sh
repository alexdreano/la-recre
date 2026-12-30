#!/bin/sh
# Prépare le projet sur les Mac d'Apple (Xcode Cloud), juste après la copie du dépôt : Node, Rust, les jeux dans www/.
# Apple construit, signe, numérote et envoie ensuite tout seul. Voir natif/MACS.md.
# Aucune clé ici : le dépôt est public.
set -eu
cd "$CI_PRIMARY_REPOSITORY_PATH/natif"
encore() { "$@" || { sleep 15; "$@"; } || { sleep 60; "$@"; }; } # le réseau peut flancher

export HOMEBREW_NO_AUTO_UPDATE=1 HOMEBREW_NO_INSTALL_CLEANUP=1
encore brew install node@24
PATH="$(brew --prefix node@24)/bin:$HOME/.cargo/bin:$PATH"; export PATH
encore curl --proto '=https' --tlsv1.2 -sSf -o /tmp/rustup.sh https://sh.rustup.rs
encore sh /tmp/rustup.sh -y --profile minimal --target aarch64-apple-ios # moteur.sh le trouve dans ~/.cargo/bin

encore npm ci --ignore-scripts
node scripts/version.mjs --verifier
node scripts/textes.mjs
node ../outils/verifier.mjs
node ../outils/embarquer.mjs
npx --no-install cap sync ios

# « À tester », affiché dans TestFlight
mkdir -p ios/App/TestFlight
cp fastlane/metadata/ios/fr-FR/release_notes.txt ios/App/TestFlight/WhatToTest.fr-FR.txt
