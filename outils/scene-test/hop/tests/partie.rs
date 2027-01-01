//! La partie entière, avec son décor : un robot joue chaque monde jusqu'à la cloche.
use hop::{mondes::MONDES, *}; use vivant::Regles;
fn partie(i: usize, graine: u64, aspect: f64) -> Partie { let f = |n: String| std::fs::read(format!("{}/../../../games/hop/rust/{n}leger.bin", env!("CARGO_MANIFEST_DIR"))).unwrap(); let mut o = f(String::new()); o.extend(f(format!("{}-", MONDES[i].0))); ouvrir(&o, graine, true, aspect).unwrap() }
fn fini(p: &mut Partie) -> bool { p.monde().noeuds.iter().all(|n| n.p.0.is_finite() && n.p.1.is_finite() && n.p.2.is_finite() && n.r.0.is_finite() && n.r.1.is_finite() && n.r.2.is_finite() && n.q.iter().flatten().all(|v| v.is_finite()) && n.e.0.is_finite()) }
/// joue jusqu'à la fin ; rend le temps passé et tout ce qui a été raconté
fn jouer(i: usize, graine: u64, pas: f64) -> (f64, String, Vec<f64>, usize) {
    let mut p = partie(i, graine, 0.46); p.deja(1); p.robot(); let (mut t, mut dit, mut max) = (0., String::new(), 0); while p.ecran == Ecran::Jeu && t < 150. { p.avancer(pas, 0, 0.46); t += pas; dit += &p.faits(); max = max.max(p.etincelles()); assert!(fini(&mut p), "{} : un nombre perdu à {t}", MONDES[i].0); }
    assert_eq!(p.ecran, Ecran::Fin, "{} ne se finit pas : {:?}", MONDES[i].0, p.tableau()); (t, dit, p.tableau(), max)
}
fn monde(i: usize) { let a = jouer(i, 7, 1. / 60.); for mot in ["saut", "cloche", "fin"] { assert!(a.1.contains(mot), "{} : jamais « {mot} »", MONDES[i].0); } assert!(a.3 <= 420, "trop de grains : {}", a.3); println!("{} : fini en {:.1} s, {} étoiles sur {}, {} chutes, {} grains au plus", MONDES[i].0, a.0, a.2[0], a.2[1], a.2[4], a.3); assert_eq!(a.2[4], 0.); let b = jouer(i, 7, 1. / 60.); assert_eq!((a.1, a.2), (b.1, b.2), "la même graine ne rejoue pas la même partie"); }
#[test] fn clairiere() { monde(0) } #[test] fn vent() { monde(1) } #[test] fn glace() { monde(2) } #[test] fn grotte() { monde(3) } #[test] fn fete() { monde(4) }
/// tomber ramène au dernier moulinet, avec tous ses cœurs, et on peut rejouer
#[test] fn tomber_et_rejouer() {
    let mut p = partie(0, 3, 1.8); p.commencer(); let trou = (0..p.c.l * 4).map(|x| x as f64 / 4.).find(|x| (0..12).all(|y| p.c.appui(*x, y as f64) < -50.)).expect("un trou"); p.va(trou, 3.); let mut dit = String::new(); for _ in 0..180 { p.avancer(1. / 60., 0, 1.8); dit += &p.faits(); }
    assert!(dit.contains("ferme") && dit.contains("ouvre") && dit.contains("plouf"), "{dit}"); assert_eq!(p.tableau()[4], 1.); assert!((p.j.x - p.c.dep.0).abs() < 3.);
    p.pause(true); let x = p.tableau(); for _ in 0..60 { p.avancer(1. / 60., DROITE, 1.8); } assert_eq!(x, p.tableau(), "la pause bouge"); p.pause(false); for _ in 0..30 { p.avancer(1. / 60., DROITE, 1.8); } assert!(p.j.x > x[5] + 1.); p.commencer(); assert_eq!(p.tableau()[4], 0.);
}
/// passer d'un monde à l'autre ne laisse rien derrière
#[test] fn changer_de_monde() { let f = |n: &str| std::fs::read(format!("{}/../../../games/hop/rust/{n}leger.bin", env!("CARGO_MANIFEST_DIR"))).unwrap(); let mut o = f(""); o.extend(f("clairiere-")); let mut p = ouvrir(&o, 1, true, 1.).unwrap(); for i in [3, 0, 4, 1, 2] { let avant = p.monde().lieux.iter().map(|l| l.nom.clone()).collect::<Vec<_>>(); p.quitter(); for n in avant { p.monde().oublier(&n); } p.monde().joindre(&f(&format!("{}-", MONDES[i].0))).unwrap(); p.monter(i); p.commencer(); for _ in 0..90 { p.avancer(1. / 60., DROITE | SAUT, 1.); } assert!(fini(&mut p)); assert!(p.j.x > p.c.dep.0 + 0.5); } }
