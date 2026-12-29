#!/bin/sh
# Construit le moteur Rust de Paf pour l'application : lancé par Xcode avant la compilation (étape « Moteur Rust »). Demande Rust : https://rustup.rs
set -eu
PATH="$HOME/.cargo/bin:/opt/homebrew/opt/rustup/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
command -v cargo > /dev/null && command -v rustup > /dev/null || { echo "error: Rust est absent (https://rustup.rs) : le moteur de Paf ne peut pas être construit"; exit 1; }
M="$SRCROOT/../../../outils/scene-test/moteur"; mkdir -p "$DERIVED_FILE_DIR"; L=""
for a in $ARCHS; do
  case "$PLATFORM_NAME-$a" in iphoneos-arm64) c=aarch64-apple-ios ;; iphonesimulator-arm64) c=aarch64-apple-ios-sim ;; iphonesimulator-x86_64) c=x86_64-apple-ios ;; *) echo "error: $PLATFORM_NAME-$a n'est pas prévu"; exit 1 ;; esac
  # les réglages d'Xcode gêneraient les outils que cargo construit pour le Mac : on ne garde que le nécessaire
  propre() { env -i HOME="$HOME" PATH="$PATH" DEVELOPER_DIR="$DEVELOPER_DIR" IPHONEOS_DEPLOYMENT_TARGET="$IPHONEOS_DEPLOYMENT_TARGET" "$@"; }
  (cd "$M"; propre rustup target add "$c"; propre cargo build --release --lib --target "$c" --config 'profile.release.panic="unwind"'); L="$L $M/target/$c/release/libscene_paf.a"
done
# shellcheck disable=SC2086
lipo -create $L -output "$DERIVED_FILE_DIR/libpaf.a"
