//! Fabrique et contrôle Houla, sans fenêtre. Dans houla/ :
//!   cargo test --profile rapide                          chemins assez larges, robots, rien ne se traverse
//!   cargo run --profile rapide -- sculpter               écrit web/animaux.bin
//!   cargo run --profile rapide -- batir                  écrit web/plateaux.bin
//!   cargo run --profile rapide -- photo dossier 1 8 [pc]    photographie le plateau 1 après 8 secondes de jeu du robot, aux trois formats ou à un seul ; « accueil » à la place des secondes ; « fin » : l'arrivée
//!   cargo run --profile rapide -- pres dossier 0 3 x y z  tourne autour d'un point du plateau 0 après 3 secondes
//!   cargo run --profile rapide -- film 0 300 800 450      300 images sur la sortie, pour ffmpeg (voir chambre.rs)
//!   cargo run --profile rapide -- habiller dossier [nom…]  la vignette, les trois scènes et l'image du cube (deux fois trop grandes)
//!   cargo run --profile rapide -- noir 200               aucune image ne doit noircir
#[cfg(target_arch = "wasm32")] fn main() {}

// Après batir ou sculpter, essayer le fichier local avant de le publier.
// Dans un clone neuf, les deux fichiers sont déjà disponibles avec le jeu.
#[cfg(not(target_arch = "wasm32"))]
fn donnees(nom: &str) -> std::io::Result<Vec<u8>> {
    let ici = std::path::Path::new(env!("CARGO_MANIFEST_DIR"));
    match std::fs::read(ici.join("web").join(nom)) {
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => {
            std::fs::read(ici.join("../../../games/houla/rust").join(nom))
        }
        resultat => resultat,
    }
}

#[cfg(not(target_arch = "wasm32"))]
fn lire() -> Result<(scene_paf::scene::Scene, houla::vue::Partie), Box<dyn std::error::Error>> {
    let mut fichier = donnees("plateaux.bin")?;
    fichier.extend(donnees("animaux.bin")?);
    Ok(houla::vue::ouvrir(&fichier, 5)?)
}

#[cfg(all(test, not(target_arch = "wasm32")))]
#[test]
fn les_donnees_du_jeu_s_ouvrent() {
    lire().unwrap();
}

#[cfg(not(target_arch = "wasm32"))]
fn main() -> Result<(), Box<dyn std::error::Error>> {
    use houla::{batir, vue::*}; use scene_paf::{chambre::*, geo::V, table::Regles}; use std::{fs, path::Path}; let a: Vec<String> = std::env::args().skip(1).collect();
    let mener = |p: &mut Partie, k: usize, quand: &str, aspect: f64| { p.choisir(k); if quand == "accueil" { for _ in 0..100 { p.avancer(1. / 60., 0, aspect); } return; } p.commencer(); p.robot(0.8); let n = if quand == "fin" { 60 * 90 } else { (quand.parse::<f64>().unwrap() * 60.) as usize }; let mut apres = 0; for _ in 0..n { p.avancer(1. / 60., 0, aspect); if p.ecran == Ecran::Fin { apres += 1; if apres > 70 { break; } } } };
    match a.iter().map(|s| s.as_str()).collect::<Vec<_>>()[..] {
        ["batir"] => batir::batir()?, ["sculpter"] => batir::sculpter()?,
        ["photo", d, k, ref l @ ..] => { fs::create_dir_all(d)?; let (s, mut p) = lire()?; let mut c = Chambre::ouvrir(&s)?; let seuls: Vec<_> = FORMATS.iter().filter(|f| l.contains(&f.0)).collect(); let formats = if seuls.is_empty() { FORMATS.iter().collect() } else { seuls }; for q in l.iter().filter(|q| FORMATS.iter().all(|f| f.0 != **q)) { for (nom, t) in &formats { mener(&mut p, k.parse()?, q, t.0 as f64 / t.1 as f64); c.photo(&s, p.etat(), *t, &Path::new(d).join(format!("{k}-{q}-{nom}.png")))?; println!("{k} {q} {nom} : {} programmes, {:.1?}", c.moteur.tuyaux(), p.tableau()); } } }
        ["pres", d, k, q, x, y, z] => { fs::create_dir_all(d)?; let (s, mut p) = lire()?; let mut c = Chambre::ouvrir(&s)?; mener(&mut p, k.parse()?, q, 1.); let b = V(x.parse()?, y.parse()?, z.parse()?); for (n, a) in [0.3f64, 1.2, -0.9].into_iter().enumerate() { p.fige = Some((b + V(a.sin() * 3.6, 1.7, a.cos() * 3.6), b, 36.)); p.avancer(0., 0, 1.); c.photo(&s, p.etat(), (800, 800), &Path::new(d).join(format!("pres-{k}-{n}.png")))?; } }
        ["habiller", d, ref l @ ..] => { fs::create_dir_all(d)?; for nom in ["vignette", "1", "2", "3", "cube"] { if l.is_empty() || l.contains(&nom) { let (s, p) = lire()?; habiller(d, nom, s, p)?; } } }
        ["film", k, n, l, h] => { let (s, mut p) = lire()?; p.choisir(k.parse()?); p.commencer(); p.robot(0.8); Chambre::ouvrir(&s)?.film(&s, &mut p, (l.parse()?, h.parse()?), n.parse()?, &mut std::io::stdout().lock(), |_, _| 0)?; }
        ["noir", n] => { let mut bon = true; for k in 0..houla::plateaux::N { let (s, mut p) = lire()?; p.choisir(k); p.commencer(); p.robot(0.3); bon &= Chambre::ouvrir(&s)?.noir(&s, &mut p, n.parse()?, |_, _| 0)?; } if !bon { std::process::exit(1); } }
        _ => { eprintln!("houla sculpter|batir|photo|pres|film|noir : voir l'en-tête de src/main.rs"); std::process::exit(2) }
    } Ok(())
}
/// une image pour le site : le plateau, l'heure de chaque animal, la bille, l'œil et ce qu'il regarde
#[cfg(not(target_arch = "wasm32"))]
fn habiller(d: &str, nom: &str, s: scene_paf::scene::Scene, mut p: houla::vue::Partie) -> Result<(), Box<dyn std::error::Error>> {
    use houla::{plateaux::*, regles::Phase}; use scene_paf::{chambre::*, geo::*, heures::teinte, scene::*, table::Regles}; let t = if nom == "cube" { (1200, 1200) } else { (2200, 1376) }; let aspect = t.0 as f64 / t.1 as f64; let mut couleur_ = 0;
    let (k, heures, bille, tour, couleur, oeil, but, angle): (usize, &[f64], (f64, f64), Rot, usize, V, V, f64) = match nom {
        "vignette" => (0, &[0.68, 0., 0.4], (1.02, 1.95), Rot::x(0.9) * Rot::y(0.4) * Rot::z(0.2), 3, V(1.75, 1.7, 5.15), V(0.75, 0.86, 1.5), 41.), "1" => (0, &[0.2, 0., 1.6], (-1.7, -7.3), Rot::x(0.4), 1, V(-3.6, 2.5, -3.4), V(-1.2, 0.35, -7.6), 42.),
        "2" => (1, &[0., 1.5, 1.2, 0.3], (0.75, 2.1), Rot::z(0.5), 3, V(3.5, 1.9, 5.4), V(0.3, 0.55, 2.5), 42.), "3" => (3, &[0.2, 0.9, 5.6, 0., 0.6], (1.7, 0.75), Rot::z(0.3), 1, V(2.6, 2.2, 4.), V(-0.1, 0.45, -0.7), 44.), _ => (0, &[0.; 3], (-1.6, 7.3), { let v: Vec<f64> = std::env::var("TOUR").unwrap_or("0.9,0.4,0.2,3".into()).split(',').map(|v| v.parse().unwrap()).collect(); couleur_ = v[3] as usize; Rot::x(v[0]) * Rot::y(v[1]) * Rot::z(v[2]) }, 9, V(-1.4, 1.5, 9.6), V(-1.6, 0.3, 7.3), 20.) };
    p.choisir(k); p.commencer(); p.teindre(if couleur == 9 { couleur_ } else { couleur }); for _ in 0..50 { p.jeu.heures.copy_from_slice(heures); p.jeu.bille.p = V(bille.0, p.jeu.p.haut_en(bille.0, bille.1) + RAYON, bille.1); p.jeu.bille.v = NUL; p.jeu.bille.tour = tour; p.jeu.phase = if nom == "vignette" { Phase::Gagne(0.) } else { Phase::Roule }; p.jeu.faits.clear(); p.jeu.repit = 0.; p.avancer(1. / 60., 0, aspect); }
    p.jeu.heures.copy_from_slice(heures); p.fige = Some((oeil, but, angle)); p.pause(true); p.avancer(0., 0, aspect); let mut c = Chambre::ouvrir(&s)?; if nom != "cube" { return c.photo(&s, p.etat(), t, &std::path::Path::new(d).join(format!("{nom}.png"))); }
    let mut e = p.etat().clone(); let b = p.objet_bille(); for (i, v) in e.vus.iter_mut().enumerate() { *v = i == b; } let m = |h: &str, k: f32| teinte(h).map(|v| v * k); let u = |v: V| { let v = v.unit(); [v.0 as f32, v.1 as f32, v.2 as f32] }; let vers = (oeil - but).unit(); let cote = HAUT.croix(vers).unit(); let mut l = vec![]; for fond in [[0.; 3], [1.; 3]] { e.studio = Some(Studio { fond, decoupe: false, hemi: Hemi { ciel: m("#fff4e6", 1.1), terre: m("#ffe9c8", 0.8) }, soleils: vec![Soleil { couleur: m("#fff0dc", 2.6), vers: u(vers * 0.7 + HAUT * 0.8 - cote * 0.6) }, Soleil { couleur: m("#ffffff", 1.4), vers: u(vers * -0.8 + HAUT * 0.4 + cote * 0.7) }] }); e.net = Some(500.); l.push(c.tirer(&s, &e, t)?); } let (v, w, h) = cube(&l[0], &l[1], t.0 as usize, [0xf5, 0xad, 0x38], [0xff, 0xec, 0xb0], 0.8); ecrire_png(&std::path::Path::new(d).join("cube.png"), &v, w, h)
}
