#!/bin/sh
# Construit le salon (tous les jeux en Rust) et range leurs fichiers dans l'application : lancé par Xcode avant la compilation (étape « Jeux en Rust »). Demande Rust : https://rustup.rs
set -eu
PATH="$HOME/.cargo/bin:/opt/homebrew/opt/rustup/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
command -v cargo > /dev/null && command -v rustup > /dev/null || { echo "error: Rust est absent (https://rustup.rs) : les jeux ne peuvent pas être construits"; exit 1; }
R="$SRCROOT/../.."; M="$R/outils/scene-test/salon"; mkdir -p "$DERIVED_FILE_DIR"
case "$PLATFORM_NAME" in appletvos) c=aarch64-apple-tvos ;; appletvsimulator) c=aarch64-apple-tvos-sim ;; *) echo "error: $PLATFORM_NAME n'est pas prévu"; exit 1 ;; esac
[ "$CONFIGURATION" = Debug ] && p=rapide || p=release
# les réglages d'Xcode gêneraient les outils que cargo construit pour le Mac : on ne garde que le nécessaire
propre() { env -i HOME="$HOME" PATH="$PATH" DEVELOPER_DIR="$DEVELOPER_DIR" TVOS_DEPLOYMENT_TARGET="$TVOS_DEPLOYMENT_TARGET" "$@"; }
# SALON_PRET=chemin/libsalon.a : reprend un salon déjà construit, quand seul le Swift change
if [ -n "${SALON_PRET:-}" ]; then cp "$SALON_PRET" "$DERIVED_FILE_DIR/libsalon.a"; else (cd "$M"; propre rustup target add "$c"; propre cargo build --profile "$p" --lib --target "$c"); cp "$M/target/$c/$p/libsalon.a" "$DERIVED_FILE_DIR/libsalon.a"; fi

# Les fichiers des jeux que le salon connaît : données, musiques, vignette, et leur fiche tirée de projets.json
V="$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH/jeux"; mkdir -p "$V/images"
/usr/bin/python3 -I - "$R" "$V" "$M/src/jeux/mod.rs" <<'PY'
import glob, json, os, re, shutil, sys
racine, vers, liste = sys.argv[1:]; noms = re.findall(r'Carte \{ nom: "(\w+)"', open(liste, encoding="utf8").read()); prets = []
def copie(a, b):
    os.makedirs(os.path.dirname(b), exist_ok=True)
    if not os.path.exists(b) or os.path.getsize(a) != os.path.getsize(b) or os.path.getmtime(a) > os.path.getmtime(b): shutil.copyfile(a, b)
for p in json.load(open(f"{racine}/projets.json", encoding="utf8")):
    n = (p.get("lien") or "").strip("/").split("/")[-1]
    if n not in noms: continue
    d = f"{racine}/games/{n}"; css = "".join(open(f, encoding="utf8").read() for f in [f"{d}/style.css"] + sorted(glob.glob(f"{d}/css/*.css")) if os.path.exists(f)); encre = re.search(r"--ink:\s*(#[0-9a-fA-F]{6})", css)
    copie(f"{racine}/{p['image']}", f"{vers}/images/{n}.jpg")
    for sous, fin in (("rust", ".bin"), ("rust/habits", ".bin"), ("musique", ".m4a"), ("img", (".webp", ".jpg"))):
        if os.path.isdir(f"{d}/{sous}"):
            for f in sorted(os.listdir(f"{d}/{sous}")):
                if f.endswith(fin) and not f.endswith("leger.bin") and not (n == "paf" and f == "animaux.bin"): copie(f"{d}/{sous}/{f}", f"{vers}/{n}/{sous}/{f}")  # animaux.bin de Paf ne sert qu'à la galerie
    i = f"{racine}/natif/tvos/Images/{n}"  # dessinées pour le téléviseur seulement : le site les dessine lui-même
    for f in sorted(os.listdir(i)) if os.path.isdir(i) else []: copie(f"{i}/{f}", f"{vers}/{n}/img/{f}")
    prets.append({"nom": n, "titre": p["titre"], "texte": p["texte"], "couleur": p["couleur"], "encre": encre.group(1) if encre else "#17121f", "ajoute": p.get("ajoute", ""), "tags": "|".join(p.get("tags", [])), "mots": p.get("mots", ""), "detail": p.get("detail", "")})
manque = set(noms) - {p["nom"] for p in prets}
if manque: sys.exit(f"error: absents de projets.json : {', '.join(sorted(manque))}")
json.dump(prets, open(f"{vers}/liste.json", "w", encoding="utf8"), ensure_ascii=False)
# les mots proches de la recherche du site : une seule source, portail/recherche.js
js = open(f"{racine}/portail/recherche.js", encoding="utf8").read(); familles = re.search(r"const FAMILLES = `\n(.*?)\n`", js, re.S); vides = re.search(r"const VIDES = new Set\('(.*?)'", js)
if not familles or not vides: sys.exit("error: portail/recherche.js a changé de forme : la recherche de l'Apple TV ne trouve plus ses mots")
json.dump({"familles": familles.group(1).split("\n"), "vides": vides.group(1)}, open(f"{vers}/recherche.json", "w", encoding="utf8"), ensure_ascii=False)
PY
