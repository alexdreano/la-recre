//! Des parties entières, jouées par le robot : tout se finit, rien ne déraille, les étoiles et les coups sont justes.
use boing::{Partie, Phase, ouvrir}; use vivant::Regles;
fn neuve(graine: u64) -> Partie { let mut p = ouvrir(&std::fs::read(concat!(env!("CARGO_MANIFEST_DIR"), "/../../../games/boing/rust/complet.bin")).unwrap(), graine, false, 1.6).unwrap(); p.vite = true; p }
/// joue un parcours en entier ; rend le temps passé
fn parcours(p: &mut Partie, lieu: usize, nb: usize, adresse: f64) -> f64 {
    p.jouer(lieu, 0, nb); p.robot(adresse); let mut t = 0.; while p.ph != Phase::Fin { p.avancer(1. / 30., 0, 1.6); t += 1. / 30.; assert!(t < 1500., "partie sans fin au trou {}", p.trou() + 1); let c = p.camera(); assert!(c.p.0.is_finite() && c.p.1.is_finite() && c.p.2.is_finite() && c.fov > 10. && c.fov < 90., "caméra perdue au trou {}", p.trou() + 1); let b = p.balle(); assert!(b.p.iter().all(|x| x.is_finite() && x.abs() < 400.), "balle perdue au trou {}", p.trou() + 1); p.faits(); } t
}
#[test] fn trois_parcours() {
    std::thread::scope(|s| { for l in 0..3 { s.spawn(move || {
        let mut p = neuve(3 + l as u64); let n = p.noeuds(); let t = parcours(&mut p, l, 1, 1.); let bon = p.joueurs[0].clone(); assert!(bon.res.iter().all(|r| r.is_some())); let e: u32 = p.etoiles.iter().map(|b| b.count_ones()).sum(); assert_eq!(e, p.gagnes); assert_eq!(e, bon.res.iter().flatten().map(|r| r.1.count_ones()).sum::<u32>()); assert!((0..18).all(|i| (p.coups[i] > 0) == (i / 6 == l)));
        let t2 = parcours(&mut p, l, 1, 0.); assert!(p.gagnes <= 18 - e, "une étoile comptée deux fois"); let mal = p.joueurs[0].somme(); println!("parcours {l} : robot habile {} coups et {e} étoiles en {t:.0} s, maladroit {mal} coups en {t2:.0} s", bon.somme()); assert!(bon.somme() < mal, "viser juste ne sert à rien"); assert_eq!(p.noeuds(), n, "des objets s'accumulent");
    }); } });
}
#[test] fn a_quatre() { let mut p = neuve(9); parcours(&mut p, 1, 4, 0.6); assert_eq!(p.joueurs.len(), 4); let mut k: Vec<usize> = p.joueurs.iter().map(|q| q.k).collect(); k.sort(); k.dedup(); assert_eq!(k.len(), 4, "quatre animaux différents"); assert!(p.joueurs.iter().all(|q| q.res.iter().all(|r| r.is_some()))); assert_eq!(p.gagnes, 0, "à plusieurs, pas d'étoile gardée"); let r = p.rang(); assert!(r.windows(2).all(|w| p.joueurs[w[0]].somme() <= p.joueurs[w[1]].somme())); }
#[test] fn meme_graine_meme_partie() { let f = |g| { let mut p = neuve(g); p.jouer(0, 2, 1); p.robot(0.4); for _ in 0..900 { p.avancer(1. / 60., 0, 1.6); } (p.balle().p, p.joueurs[0].coups, p.trou()) }; assert_eq!(f(5), f(5)); assert_ne!(f(5).0, f(6).0); }
#[test] fn commandes() {
    let mut p = neuve(1); let pas = |p: &mut Partie, s: f64, t: u32| for _ in 0..(s * 60.) as usize { p.avancer(1. / 60., t, 1.6); }; p.jouer(0, 0, 1); assert_eq!(p.ph, Phase::Survol); pas(&mut p, 0.5, 0); assert!(p.agir()); assert_eq!(p.ph, Phase::Vise);
    let c = p.cap(); pas(&mut p, 0.5, 2); assert!(p.cap() > c, "la flèche droite tourne à droite"); p.saisir(); p.tendre(0., 3.); p.lacher(true); assert_eq!(p.ph, Phase::Vise, "un tout petit geste ne tire pas"); p.saisir(); p.tendre(0., 90.); p.lacher(false); assert_eq!(p.ph, Phase::Vise); p.saisir(); p.tendre(0., 90.); p.pause(true); let t = p.temps(); pas(&mut p, 1., 0); assert_eq!((p.ph, p.temps()), (Phase::Vise, t), "rien ne bouge en pause"); p.pause(false);
    p.charger(true); pas(&mut p, 0.6, 0); p.charger(false); assert_eq!(p.ph, Phase::Frappe); pas(&mut p, 0.3, 0); assert_eq!((p.ph, p.joueurs[0].coups), (Phase::Roule, 1)); p.recommencer(); assert_eq!((p.ph, p.joueurs[0].coups), (Phase::Survol, 0));
    // neuf coups ratés : l'animal finit à pied, et cela compte un coup de plus
    p.agir(); pas(&mut p, 0.4, 0); p.agir(); for _ in 0..60 * 200 { if p.ph == Phase::Vise { p.frapper(p.cap() + 1.57, 0.06); } if p.ph == Phase::Trou { break; } p.avancer(1. / 60., 0, 1.6); } assert_eq!(p.ph, Phase::Trou); assert_eq!(p.joueurs[0].res[0], Some((10, 1)));
}
