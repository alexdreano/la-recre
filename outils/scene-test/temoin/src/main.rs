//! Fabrique et contrôle le témoin, sans fenêtre. Dans temoin/ :
//!   cargo run --profile rapide -- batir                  écrit web/temoin.bin (sol, arbre, renard)
//!   cargo run --profile rapide -- photo dossier [s…]     le photographie aux trois formats, après s secondes de jeu (le jour avance d'un moment toutes les 20 s)
//!   cargo run --profile rapide -- film 150 800 450      150 images sur la sortie, pour ffmpeg (voir chambre.rs)
//!   cargo run --profile rapide -- noir 200               joue et dessine 200 images : aucune ne doit noircir
#[cfg(target_arch = "wasm32")] fn main() {}
#[cfg(not(target_arch = "wasm32"))] type Rien = Result<(), Box<dyn std::error::Error>>;
#[cfg(not(target_arch = "wasm32"))]
fn main() -> Rien {
    use scene_paf::{chambre::*, table::Regles}; use std::{fs, path::Path}; use temoin::*; let a: Vec<String> = std::env::args().skip(1).collect(); let lire = || -> Result<_, Box<dyn std::error::Error>> { Ok(ouvrir(&fs::read("web/temoin.bin")?, 5)?) };
    // un robot : il pousse de côté puis de l'autre
    let robot = |k: usize| [touches::HAUT, touches::DROITE, touches::BAS, touches::GAUCHE, touches::HAUT | touches::DROITE][k / 45 % 5];
    match a.iter().map(|s| s.as_str()).collect::<Vec<_>>()[..] {
        ["batir"] => batir()?,
        ["photo", d, ref n @ ..] => { fs::create_dir_all(d)?; for (nom, t) in FORMATS { for s in if n.is_empty() { &["0.8", "4"][..] } else { n } { let (scene, mut j) = lire()?; let mut c = Chambre::ouvrir(&scene)?; for k in 0..(s.parse::<f64>()? * 60.) as usize { j.avancer(1. / 60., robot(k), t.0 as f64 / t.1 as f64); } c.photo(&scene, j.etat(), t, &Path::new(d).join(format!("{nom}-{s}.png")))?; println!("{nom} {s} s : {} programmes, bille {:.2?}", c.moteur.tuyaux(), j.tableau()); } } }
        ["film", n, l, h] => { let (scene, mut j) = lire()?; Chambre::ouvrir(&scene)?.film(&scene, &mut j, (l.parse()?, h.parse()?), n.parse()?, &mut std::io::stdout().lock(), |_, k| robot(k))?; }
        ["noir", n] => { let (scene, mut j) = lire()?; if !Chambre::ouvrir(&scene)?.noir(&scene, &mut j, n.parse()?, |_, k| robot(k))? { std::process::exit(1); } }
        _ => { eprintln!("temoin batir|photo|film|noir : voir l'en-tête de src/main.rs"); std::process::exit(2) }
    } Ok(())
}
#[cfg(not(target_arch = "wasm32"))]
fn batir() -> Rien {
    use scene_paf::{betes::bete, decor::Decor, geo::*, heures, modeles::{self, decor::{feuille::*, forme::*, jour::*, lampes::*, lumiere::*}}, physique::Sol}; use temoin::*;
    let mut d = De::nouveau(21); let mut sol = nappe(190, 190, [0.1, 0.26, 0.05], |u, v| { let (x, z) = ((u - 0.5) * 30., (v - 0.5) * 30.); let (r, l) = (x.hypot(z), 7.2); let k = if r > l { (l + (r - l) * 0.35) / r } else { 1. }; let h = Pre.haut(x * k, z * k).min(2.1); V(x, h, z) }); for q in &mut sol.pts { if q.n.1 < 0. { q.n = -q.n; } }
    let sol = sol.teindre(|p, n, _| { let t = bruits(p * 0.5); let k = 0.75 + 0.5 * t; [0.17 * k + 0.12 * (1. - n.1), 0.33 * k, 0.09 * k] });
    let mut j = Jardin::default(); let pied = V(ARBRE.0, Pre.haut(ARBRE.0, ARBRE.2), ARBRE.2); j.arbre(&mut d, pied, 1.35, &CERISE, FLEURS, V(0.2, 0., 0.15), "#7a4a40", 1.);
    // l'horizon : un cercle de buissons
    for i in 0..26 { let a = i as f64 / 26. * std::f64::consts::TAU; let r = d.entre(8.6, 10.5); let p = V(r * a.cos(), 0., r * a.sin()); if p.2 > 3.5 { continue; } /* pas devant la caméra */ let t = [&CERISE, &NEIGE, &MAUVE, &CORAIL][i % 4]; let h = Pre.haut(p.0 * 0.75, p.2 * 0.75).min(2.); let c = V(p.0, h + 0.2, p.2); j.touffe(&mut d, c, d_entre(i), 0.8, c, t, BOUTONS, 0.3, 1.3, 0.3); }
    // un fil de lampions, de l'arbre au bord du pré
    let mut bati = j.bois.clone(); let mut lampes = vec![]; let (a, b) = (pied + V(0.1, 2.4, 0.2), V(4.6, 3.2, -2.6)); bati.ajouter(poteau(3.2 - Pre.haut(b.0, b.2), 0.05, modeles::hexa("#2f6f7a"), modeles::hexa("#ffc24d")).en(b.0, Pre.haut(b.0, b.2), b.2)); guirlande(&mut d, a, b, 0.5, 6, 0.17, &["#ff7055", "#ffc24d", "#7fd0c0", "#ff9ac0"], 1., &mut bati, &mut lampes);
    bati.ajouter(pave_bois(V(1.4, 0.4, 0.8), 0.03, 0.15, modeles::hexa("#eab06a"), 0, true).poli(0.6).poser(Rep { r: Rot::y(-0.7), p: V(-3.6, Pre.haut(-3.6, 0.4) - 0.1, 0.4) })); let mut dur = sol.clone(); dur.ajouter(bati.clone()); let m = Monde::etendu(&[&dur], j.touffes.clone(), 2., 9., 18); let (atlas, cote) = planche(); let lire = |m: u8, u: f64, v: f64| -> f64 { let (x, y) = (((m % 4) as f64 + u) * COTE as f64, ((m / 4) as f64 + v) * COTE as f64); atlas[((y as usize).min(cote - 1) * cote + (x as usize).min(cote - 1)) * 4 + 3] as f64 / 255. };
    let vers: Vec<V> = heures::parc().iter().map(|m| m.vers).collect(); let l = Lieu { monde: &m, vers: &vers, lampes: &lampes }; let haut = |x: f64, z: f64| Pre.haut(x, z).min(2.1); let zone = [-8., -8., 16., 16.];
    let o = Decor { pierres: vec![l.pierre(&sol, false, 24), l.pierre(&bati, false, 40)], feuillages: vec![l.feuillage(&j.cartes, false)], sol: l.sol(&j.cartes, &lire, &haut, zone, (320, 320)), sol_taille: [320, 320], zone: zone.map(|v| v as f32), heures: Some(l.carte(&haut, [-10., -10., 20., 20.], (80, 80))), atlas, cote: cote as u32, soleil: [0.; 3], vers: [0., 1., 0.], libre: [0.; 3] };
    let mut f = o.ecrire(); let n = f.len(); f.extend(bete::emballer(&[modeles::sculpter_en("renard", &modeles::Tenue::sport().avec(modeles::Habit::Baskets, "#22a7a0", "#ff8f5c")).unwrap()])); std::fs::create_dir_all("web")?; std::fs::write("web/temoin.bin", &f)?; println!("web/temoin.bin : décor {} ko, renard {} ko, {} feuilles", n / 1000, (f.len() - n) / 1000, j.cartes.len()); Ok(())
}
#[cfg(not(target_arch = "wasm32"))] fn d_entre(i: usize) -> f64 { 0.9 + (i * 7 % 5) as f64 * 0.14 }
