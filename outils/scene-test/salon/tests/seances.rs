//! Chaque jeu, mené comme à la télécommande : accueil, partie, pause, fin, records, retour. Sans image ni appareil.
use salon::{cadre::*, jeux::JEUX, porte::seance, son}; use std::collections::BTreeMap;
const A: f64 = 16. / 9.;
fn ouvrir(nom: &str, garde: &[(&str, &str)]) -> (Seance, son::Orgue) { let (o, s) = son::ouvrir(48000.); let g: BTreeMap<_, _> = garde.iter().map(|(k, v)| (k.to_string(), v.to_string())).collect(); (seance(nom, "../../../games", g, &s, 5).unwrap().1, o) }
fn passer(p: &mut Seance, o: &mut son::Orgue, s: f64) { for _ in 0..(s * 60.) as usize { p.lieux(None).unwrap(); p.avancer(1. / 60., A); let (mut g, mut d) = ([0.; 800], [0.; 800]); o.remplir(&mut g, &mut d); assert!(g.iter().chain(&d).all(|v| v.is_finite() && v.abs() <= 1.)); } }
fn presser(p: &mut Seance, t: Touche) { p.touche(t, true); p.avancer(1. / 60., A); p.touche(t, false); p.avancer(1. / 60., A); }
fn foyer(p: &Seance) -> String { let f = p.c.vue.fiche.as_ref().expect("une fiche"); f.rangs[f.foyer.0][f.foyer.1].id.clone() }
fn tour(nom: &str) {
    let (mut p, mut o) = ouvrir(nom, &[]); assert_eq!(p.c.vue.phase, Phase::Accueil); presser(&mut p, Touche::A); assert_eq!(p.c.vue.phase, Phase::Accueil, "un appui tenu depuis l'accueil ne lance rien"); passer(&mut p, &mut o, 0.5); assert_eq!(foyer(&p), "jouer");
    presser(&mut p, Touche::Droite); assert_eq!(foyer(&p), "quitter"); presser(&mut p, Touche::Gauche); presser(&mut p, Touche::A); assert_eq!(p.c.vue.phase, Phase::Jeu); assert!(p.c.vue.fiche.is_none()); passer(&mut p, &mut o, 2.); assert!(!p.c.vue.capsules.is_empty());
    presser(&mut p, Touche::Retour); assert_eq!(p.c.vue.phase, Phase::Pause); passer(&mut p, &mut o, 0.5); presser(&mut p, Touche::Retour); assert_eq!(p.c.vue.phase, Phase::Jeu, "Retour, en pause, reprend"); presser(&mut p, Touche::Pause); passer(&mut p, &mut o, 0.5); assert_eq!(foyer(&p), "reprendre");
    for _ in 0..4 { presser(&mut p, Touche::Bas); } for _ in 0..4 { presser(&mut p, Touche::Droite); } assert_eq!(foyer(&p), "quitter"); presser(&mut p, Touche::A); assert!(p.c.partir);
}
/// joue jusqu'à la fin, rejoue, puis quitte ; rend ce qui est à garder
fn finir(nom: &str, adresse: f64, max: f64) -> Vec<(String, String)> {
    let (mut p, mut o) = ouvrir(nom, &[]); passer(&mut p, &mut o, 0.5); presser(&mut p, Touche::A); p.jeu.robot(adresse); let mut s = 0.; while p.c.vue.phase == Phase::Jeu && s < max { passer(&mut p, &mut o, 1.); s += 1.; } assert_eq!(p.c.vue.phase, Phase::Fin, "{nom} : pas fini après {s} secondes"); println!("{nom} : fini en {s} s, {:?}", p.c.vue.fiche);
    passer(&mut p, &mut o, 1.); let g = p.c.a_garder(); let id = p.c.vue.fiche.as_ref().unwrap().rangs.iter().flatten().find(|b| b.id == "rejouer").map(|b| b.id.clone()); assert_eq!(id.as_deref(), Some("rejouer")); presser(&mut p, Touche::A); assert_eq!(p.c.vue.phase, Phase::Jeu); passer(&mut p, &mut o, 1.); g
}
#[test] fn houla_tour() { tour("houla") } #[test] fn zou_tour() { tour("zou") } #[test] fn plouf_tour() { tour("plouf") } #[test] fn patatras_tour() { tour("patatras") } #[test] fn paf_tour() { tour("paf") } #[test] fn pop_tour() { tour("pop") } #[test] fn gloups_tour() { tour("gloups") } #[test] fn hop_tour() { tour("hop") } #[test] fn splatch_tour() { tour("splatch") } #[test] fn oups_tour() { tour("oups") } #[test] fn ding_tour() { tour("ding") }
#[test] fn houla_finit() { let g = finir("houla", 0.9, 150.); assert!(g.iter().any(|(k, v)| k == "houla:etoiles" && v.starts_with('[')), "{g:?}"); assert!(g.iter().any(|(k, _)| k == "houla:record")); }
#[test] fn zou_finit() { assert!(finir("zou", 0.1, 400.).iter().any(|(k, _)| k == "zou:record")); }
#[test] fn plouf_finit() { assert!(finir("plouf", 0.1, 400.).iter().any(|(k, _)| k == "plouf:record")); }
#[test] fn pop_finit() { assert!(finir("pop", 0.2, 400.).iter().any(|(k, _)| k == "pop:record")); }
/// un monde fini ouvre le suivant ; on y va derrière l'écran fermé, et le choix est gardé
#[test] fn hop_change_de_monde() {
    let (mut p, mut o) = ouvrir("hop", &[]); passer(&mut p, &mut o, 0.5); { let f = p.c.vue.fiche.as_ref().unwrap(); assert_eq!(f.rangs[0].iter().map(|b| b.ferme).collect::<Vec<_>>(), [false, true, true, true, true]); } presser(&mut p, Touche::Haut); presser(&mut p, Touche::Droite); assert_eq!(foyer(&p), "monde:0", "un monde fermé ne se choisit pas");
    presser(&mut p, Touche::A); assert_eq!(p.c.vue.phase, Phase::Jeu); p.jeu.robot(1.); let mut s = 0.; while p.c.vue.phase == Phase::Jeu && s < 200. { passer(&mut p, &mut o, 1.); s += 1.; } assert_eq!(p.c.vue.phase, Phase::Fin); println!("hop : monde fini en {s} s"); passer(&mut p, &mut o, 1.); assert_eq!(foyer(&p), "suivant"); presser(&mut p, Touche::A); assert!(p.c.vue.iris); passer(&mut p, &mut o, 1.); assert!(!p.c.vue.iris); assert_eq!(p.c.vue.phase, Phase::Jeu); assert_eq!(p.c.vue.mot.as_ref().unwrap().texte, "Le grand vent");
    let g = p.c.a_garder(); let m = g.iter().rev().find(|(k, _)| k == "hop:mondes").unwrap(); assert!(m.1.contains("\"f\":1"), "{m:?}"); assert!(g.iter().any(|(k, _)| k == "hop:record")); let (p, _) = ouvrir("hop", &[("hop:mondes", &m.1)]); let f = p.c.vue.fiche.unwrap(); assert!(f.rangs[0][1].choisi && !f.rangs[0][1].ferme && f.rangs[0][2].ferme);
}
/// la main va où le manche la mène, lance au clic, et la partie finit par colorier les quatre mondes
#[test] fn splatch_peint() {
    let (mut p, mut o) = ouvrir("splatch", &[]); passer(&mut p, &mut o, 0.5); presser(&mut p, Touche::A); passer(&mut p, &mut o, 0.2); let a = p.c.vue.main.unwrap(); p.manche(1., 0.); passer(&mut p, &mut o, 0.5); p.manche(0., 0.); let b = p.c.vue.main.unwrap(); assert!(b.x > a.x + 0.05 && (b.y - a.y).abs() < 0.01, "{a:?} {b:?}"); p.touche(Touche::A, true); passer(&mut p, &mut o, 0.3); assert!(p.c.vue.main.unwrap().tient); p.touche(Touche::A, false);
    let c = p.c.vue.capsules.clone(); presser(&mut p, Touche::B); passer(&mut p, &mut o, 0.1); assert_ne!(c.last(), p.c.vue.capsules.last(), "la couleur change"); p.jeu.robot(1.); let mut s = 0.; while p.c.vue.phase == Phase::Jeu && s < 600. { passer(&mut p, &mut o, 1.); if p.c.vue.aide_geste == "a" { presser(&mut p, Touche::A); } s += 1.; } assert_eq!(p.c.vue.phase, Phase::Fin, "pas fini en {s} s"); println!("splatch : fini en {s} s"); assert!(p.c.a_garder().iter().any(|(k, v)| k == "splatch:record" && v == "4"));
}
/// son robot ne se cogne presque jamais : il joue vingt secondes, puis lâche tout
#[test] fn gloups_finit() { let (mut p, mut o) = ouvrir("gloups", &[]); passer(&mut p, &mut o, 0.5); presser(&mut p, Touche::A); p.jeu.robot(0.5); passer(&mut p, &mut o, 20.); assert_eq!(p.c.vue.phase, Phase::Jeu); p.jeu.robot(-1.); passer(&mut p, &mut o, 20.); assert_eq!(p.c.vue.phase, Phase::Fin); assert_eq!(p.c.vue.fiche.as_ref().unwrap().record, "Nouveau record !"); assert!(p.c.a_garder().iter().any(|(k, _)| k == "gloups:record")); presser(&mut p, Touche::A); assert_eq!(p.c.vue.phase, Phase::Jeu); }
#[test] fn oups_finit() { assert!(finir("oups", 0.1, 400.).iter().any(|(k, _)| k == "oups:record")); }
#[test] fn ding_finit() { assert!(finir("ding", 0.3, 900.).iter().any(|(k, _)| k == "ding:record")); }
#[test] fn paf_finit() { finir("paf", 0.8, 900.); }
/// les records du site sont relus tels quels
#[test] fn garde_du_site() { let (p, _) = ouvrir("houla", &[("houla:etoiles", "[7,3,0,0,0,0,0,0]"), ("houla:plateau", "1")]); let f = p.c.vue.fiche.unwrap(); assert_eq!(f.record, "Tes étoiles : 5 sur 24"); assert_eq!(f.rangs[0][0].etoiles, Some(7)); assert!(f.rangs[0][1].choisi); let (p, _) = ouvrir("plouf", &[("plouf:record", "1234")]); assert_eq!(p.c.vue.fiche.unwrap().record, "Ton record : 1\u{a0}234"); }
/// Patatras n'a pas de fin : on roule, on saute, on tombe ou on marque
#[test] fn patatras_roule() { let (mut p, mut o) = ouvrir("patatras", &[]); passer(&mut p, &mut o, 0.5); presser(&mut p, Touche::A); p.manche(0., -1.); passer(&mut p, &mut o, 2.); assert_ne!(p.c.vue.aide, "Pousse vers le haut pour avancer", "il n'avance pas"); let mut mots = vec![]; for _ in 0..12 { p.touche(Touche::A, true); passer(&mut p, &mut o, 0.3); p.touche(Touche::A, false); passer(&mut p, &mut o, 0.12); presser(&mut p, Touche::B); passer(&mut p, &mut o, 0.9); for c in &p.c.vue.capsules { if c.place == "bas" { mots.push(c.sous.clone()); } } } assert!(mots.iter().any(|m| m.contains("flip") || m.contains("Flip")), "{mots:?}"); }
/// la chenille obéit à une touche brève et au manche : menée contre le muret, elle finit vite
#[test] fn gloups_tourne() { let fin = |f: fn(&mut Seance)| { let (mut p, mut o) = ouvrir("gloups", &[]); passer(&mut p, &mut o, 0.5); presser(&mut p, Touche::A); passer(&mut p, &mut o, 1.); f(&mut p); let mut s = 0.; while p.c.vue.phase == Phase::Jeu && s < 60. { passer(&mut p, &mut o, 0.5); s += 0.5; } assert_eq!(p.c.vue.phase, Phase::Fin); p.c.vue.fiche.unwrap().lignes[0].clone() }; for f in [(|p| presser(p, Touche::Haut)) as fn(&mut Seance), |p| p.manche(0.1, -0.9), |p| presser(p, Touche::Bas)] { println!("{}", fin(f)); } }
/// la croix et le manche visent
#[test] fn pop_vise() { for m in [false, true] { let (mut p, mut o) = ouvrir("pop", &[]); passer(&mut p, &mut o, 0.5); presser(&mut p, Touche::A); if m { p.manche(0.9, 0.); } else { p.touche(Touche::Droite, true); } passer(&mut p, &mut o, 0.6); presser(&mut p, Touche::A); passer(&mut p, &mut o, 1.); presser(&mut p, Touche::B); assert_eq!(p.c.vue.phase, Phase::Jeu); } }
/// tous les fichiers annoncés existent, et le nom de chaque jeu est celui de son dossier
#[test] fn fichiers() { for j in JEUX { for g in 0..5 { for f in (j.fichiers)(g, &BTreeMap::new()) { assert!(std::path::Path::new(&format!("../../../games/{}/rust/{f}", j.nom)).exists(), "{} {f}", j.nom); } } } }
