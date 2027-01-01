//! Des robots jouent dans le vrai décor : tout se construit, tout le monde vient, rien ne casse. cargo test --profile rapide
use toctoc::{regles::*, *}; use vivant::Regles;
fn lire(n: &str) -> Vec<u8> { std::fs::read(format!("../../../games/toctoc/rust/{n}.bin")).unwrap() }
fn sain(p: &mut Partie, ou: &str) { let m = p.monde(); for (n, o) in m.noeuds.iter().enumerate() { for v in [o.p.0, o.p.1, o.p.2, o.r.0, o.r.1, o.r.2, o.e.0, o.e.1, o.e.2] { assert!(v.is_finite(), "{ou} : objet {n} hors du monde"); } } }
fn vivants(p: &mut Partie) -> usize { p.monde().noeuds.len() }
fn avance(p: &mut Partie, s: f64) -> String { let mut t = String::new(); for _ in 0..(s * 30.) as usize { p.avancer(1. / 30., 0, 1.6); t += &p.faits(); } t }
/// le robot construit ce que veulent les visiteurs jusqu'à ce que l'île soit au complet
fn complet(id: Ou, nom: &str) {
    let mut p = ouvrir(&lire("leger"), 5 + id as u64, true, 1.6).unwrap(); p.jouer(id, ""); let mut k = 0; let mut dits = String::new(); let mut taille = 0; while p.tableau()[0] < 22. { k += 1; assert!(k < 500, "{nom} : bloqué à {} habitants", p.tableau()[0]); p.construire(); dits += &avance(&mut p, 1.); p.ouvrir_porte(); if k == 60 { taille = vivants(&mut p); } }
    dits += &avance(&mut p, 45.); if std::env::var("DIT").is_ok() { println!("{nom} {} {:?}", dits.matches("bienvenue").count(), p.bulles()); } assert!(dits.contains("\"complet\""), "{nom} : pas de fête"); let gens = dits.matches("\"bienvenue\"").count(); println!("{nom} : 22 habitants en {k} poses, {gens} bienvenues, {} objets (au début {taille})", vivants(&mut p)); sain(&mut p, nom);
    p.montrer_ecran(Ecran::Fete); avance(&mut p, 8.); p.montrer_ecran(Ecran::Jeu); let avant = vivants(&mut p); avance(&mut p, 60.); let apres = vivants(&mut p); assert!(apres <= avant + 40, "{nom} : {avant} objets, puis {apres}"); let t = p.ecrire(); let mut q = ouvrir(&lire("leger"), 1, true, 1.6).unwrap(); assert!(q.jouer(id, &t)); assert_eq!(q.tableau()[0], 22.); assert_eq!(q.ecrire(), t);
}
#[test] fn les_pres() { complet(Ou::Pre, "Les Prés"); } #[test] fn le_lagon() { complet(Ou::Lagon, "Le Lagon"); } #[test] fn l_automne() { complet(Ou::Automne, "L'Automne"); } #[test] fn la_neige() { complet(Ou::Neige, "La Neige"); }
/// des gestes au hasard, comme une main d'enfant : souris, doigts, clavier, palette, pause, retour
fn au_hasard(graine: u64) -> String {
    let mut p = ouvrir(&lire("leger"), graine, true, 1.6).unwrap(); p.fenetre(1280., 800.); let mut g = graine * 7919 + 13; let mut h = |n: usize| { g = g * 48271 % 2147483647; g as usize % n }; let els: Vec<K> = TOUTES.into_iter().filter(|k| k.existe()).collect(); p.jouer(ILES[graine as usize % 4], "");
    for n in 0..1500 { let (x, y) = (h(1280) as f64, 100. + h(650) as f64); match h(26) {
        0..=3 => { p.appuyer(1, x, y, 0, false); p.lacher(1, false, true); } 4 | 5 => { p.appuyer(1, x, y, 0, h(5) == 0); for _ in 0..6 { p.bouger(1, x + h(300) as f64 - 150., y + h(200) as f64 - 100., true, true); avance(&mut p, 0.1); } p.lacher(1, h(6) == 0, true); }
        6 => { p.appuyer(1, x, y, 0, false); p.appuyer(2, x + 90., y, 0, false); p.bouger(2, x + h(200) as f64, y + 40., false, true); p.bouger(1, x, y - 30., false, true); p.lacher(1, false, false); p.lacher(2, false, false); } 7 => { p.appuyer(1, x, y, 2, false); p.bouger(1, x + 80., y + 30., true, true); p.lacher(1, false, true); } 8 => p.molette(h(300) as f64 - 150., h(3) == 0),
        9..=11 => { let d = [[1., 0.], [-1., 0.], [0., 1.], [0., -1.]][h(4)]; p.curseur(d[0], d[1]); p.valider(); } 12 => { p.effacer_ici(); } 13 => { p.porter_ici(); } 14 => p.annuler(), 15..=17 => p.prendre(els[h(els.len())], [Outil::Poser, Outil::Poser, Outil::Poser, Outil::Gomme, Outil::Main][h(5)], if h(2) == 0 { None } else { Some(h(6) as u8) }), 18 => { p.ouvrir_porte(); } 19 => { p.voir(h(28)); } 20 => p.regler(h(4), h(2) == 0), 21 => { p.construire(); } 22 => { p.montrer_ecran(Ecran::Pause); avance(&mut p, 0.2); p.montrer_ecran(Ecran::Jeu); } 23 if h(12) == 0 => p.recommencer(), 24 if h(12) == 0 => { let i = ILES[h(4)]; let t = p.ecrire(); p.accueil(i); avance(&mut p, 1.); p.jouer(i, if h(2) == 0 { &t } else { "" }); } 25 => p.sortir(), _ => { p.fenetre(if h(2) == 0 { 390. } else { 1280. }, 800.); } }
        avance(&mut p, 0.1 + h(8) as f64 * 0.1); p.bulles(); p.carnet(); if n % 100 == 0 { sain(&mut p, "au hasard"); } }
    p.ecrire()
}
#[test] fn au_hasard_1() { assert_eq!(au_hasard(1), au_hasard(1), "même graine, autre partie"); } #[test] fn au_hasard_2() { au_hasard(2); au_hasard(3); } #[test] fn au_hasard_3() { au_hasard(4); au_hasard(5); }
