//! Un robot joue des soirées entières : elles finissent toutes, rien ne déborde, et la même graine donne la même soirée.
use dodo::*;
fn partie() -> Partie { let f = std::fs::read(concat!(env!("CARGO_MANIFEST_DIR"), "/../../../games/dodo/rust/leger.bin")).unwrap(); ouvrir(&f, 7, true, 1.6).unwrap() }
/// joue une soirée ; rend sa durée, ou l'endroit où elle s'est arrêtée
fn soiree(p: &mut Partie, n: usize, g: f64, l: &[usize]) -> Result<f64, String> { p.soir(n, g, l); let (mut t, mut av, mut depuis) = (0., String::new(), 0.); while t < 900. { let e = p.sim(2., true, 1. / 30.); t += 2.; if e.starts_with("Fin") { return Ok(t); } if e == av { depuis += 2.; } else { av = e.clone(); depuis = 0.; } if depuis > 60. { return Err(format!("soir {n} : bloqué à {t} s sur {e}")); } sain(p, &e); } Err(format!("soir {n} : pas finie, {av}")) }
fn sain(p: &mut Partie, e: &str) { assert!(p.tableau().iter().all(|v| v.is_finite()), "tableau : {e}"); for b in &p.bb { assert!(p.m[b.b.g].p.0.is_finite() && b.b.l.iter().all(|o| o.e.iter().chain(&o.f).all(|v| v.is_finite())), "bébé : {e}"); } assert!(p.m.noeuds.len() < 40000, "{} objets", p.m.noeuds.len()); }
use vivant::Regles;
fn plusieurs(l: &[(usize, &[usize])]) { let mut p = partie(); for (n, b) in l { match soiree(&mut p, *n, *n as f64 * 17., b) { Ok(t) => println!("soir {n} {b:?} : {t} s, {} objets, {} phases", p.m.noeuds.len(), p.s.phases.len()), Err(e) => panic!("{e}") } } }
#[test] fn premiers_soirs() { plusieurs(&[(1, &[0]), (2, &[7]), (3, &[1, 3])]); }
#[test] fn autres_bebes() { plusieurs(&[(4, &[5, 4]), (5, &[6, 9]), (6, &[8, 2])]); }
#[test] fn grandes_soirees() { plusieurs(&[(9, &[0, 5, 7]), (14, &[])]); }
#[test] fn meme_graine() { let f = || { let mut p = partie(); p.soir(3, 5., &[]); (0..20).map(|_| p.sim(1., true, 1. / 30.)).collect::<Vec<_>>() }; assert_eq!(f(), f()); }
/// sans rien faire, la soirée n'avance pas
#[test] fn sans_joueur() { let mut p = partie(); p.soir(1, 3., &[0]); let a = p.sim(40., false, 1. / 30.); assert!(a.starts_with("Jeu 0"), "{a}"); }
