#!/usr/bin/env bash
# Lance fastlane dans la version figée par Gemfile.lock : npm run fastlane -- ios verifie
# Sur un Mac, les variables RECRE_… viennent de ~/.config/recre/cles.env ; celles déjà posées sont gardées.
set -euo pipefail
cd "$(dirname "$0")/.."
. scripts/environnement.sh

if ! ruby -e 'exit(RUBY_VERSION.to_f >= 3.0)'; then
  echo "Ruby $(ruby -e 'print RUBY_VERSION') est trop ancien pour fastlane : il faut Ruby 3 ou plus." >&2
  exit 1
fi
export BUNDLE_GEMFILE="$PWD/Gemfile" BUNDLE_PATH="${BUNDLE_PATH:-$PWD/vendor/bundle}"
bundle check >/dev/null 2>&1 || bundle install --quiet
exec bundle exec fastlane "$@"
