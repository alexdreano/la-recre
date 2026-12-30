# Chargé par publie.sh et fastlane.sh, depuis natif/ : langue, outils du Mac et clés.
# fastlane lit et envoie des accents : sans UTF-8, il échoue ou les abîme.
case "$(uname)" in
  Darwin) LANG=en_US.UTF-8 ;;
  *) LANG=C.UTF-8 ;;
esac
LC_ALL=$LANG
export LANG LC_ALL FASTLANE_SKIP_UPDATE_CHECK=1 FASTLANE_HIDE_CHANGELOG=1 FASTLANE_OPT_OUT_USAGE=1 FASTLANE_SKIP_DOCS=1

# Le Ruby de macOS est trop ancien : prendre celui de Homebrew s'il est là. Pareil pour Java 21 et le SDK Android.
# MAC_A_SOI : un Mac à soi, qui travaille pour GitHub Actions.
if [ -z "${CI:-}" ] || [ "${MAC_A_SOI:-}" = true ]; then
  for d in /opt/homebrew/opt/ruby/bin /usr/local/opt/ruby/bin; do
    if [ -x "$d/bundle" ]; then PATH="$d:$PATH"; break; fi
  done
  jdk=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home
  if [ -z "${JAVA_HOME:-}" ] && [ -d "$jdk" ]; then export JAVA_HOME="$jdk"; fi
  if [ -z "${ANDROID_HOME:-}" ] && [ -d "$HOME/Library/Android/sdk" ]; then export ANDROID_HOME="$HOME/Library/Android/sdk"; fi
fi

# Une variable déjà posée l'emporte sur le fichier.
cles="${RECRE_CLES:-$HOME/.config/recre/cles.env}"
if [ -f "$cles" ]; then
  deja=$(export -p | grep -E '^(declare -x|export) RECRE_' || true)
  set -a
  # shellcheck disable=SC1090
  . "$cles"
  set +a
  eval "$deja"
fi
