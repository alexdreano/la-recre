//! Un robot joue des parties entières : rien ne sort de la maison, ne traverse un mur ni ne se bloque ; il finit des nuits ; même graine, même partie.
use chut::{nuits::*, regles::*}; use vivant::De;
/// une partie de `max` secondes au plus : score, nuit atteinte, durée, somme des places
fn partie(graine: u64, max: f64, joue: bool) -> (i32, usize, f64, f64) {
    let mut p = Partie::nouvelle(1, graine as i64, De::nouveau(graine)); let mut s = 0.; let (mut ici, mut depuis) = (0, 0.);
    while p.t < max && !p.finie { if joue { p.pilote(); } p.avancer(1. / 60.); p.evts.clear(); let q = p.c.q; assert!(q.0.is_finite() && q.1.is_finite() && (0. ..=p.m.l).contains(&q.0) && (0. ..=p.m.p).contains(&q.1), "chat dehors : {q:?}"); assert!((0. ..=1.).contains(&p.bruit)); s += q.0 * 0.37 + q.1;
        if p.c.etat == Corps::Sol { for w in &p.m.solides { assert!(!dans(w, q.0, q.1, -0.05), "chat dans un mur"); } } for g in p.ro.iter().map(|r| &r.g).chain([&p.ch.g]) { assert!(g.q.0.is_finite() && !p.m.murs.iter().any(|w| dans(&w.o, g.q.0, g.q.1, -0.02)), "gardien dans un mur"); }
        if p.score != ici { ici = p.score; depuis = p.t; } if joue { assert!(p.t - depuis < 400., "bloqué : nuit {}, graine {graine}, {} biscuits, chat {:?} chien {:?} {:?} robots {:?} panier {:?} vu {} bruit {} manette {:?} scene {:?} rideau {:?}", p.n, p.pris, p.c, p.ch.etat, p.ch.g.q, p.ro.iter().map(|r| (r.etat, r.g.q)).collect::<Vec<_>>(), p.m.panier, p.vu, p.bruit, p.manette, p.scene, p.rideau); } }
    (p.score, p.n, p.t, s)
}
#[test] fn des_parties_entieres() { let fils: Vec<_> = (0..4).map(|k| std::thread::spawn(move || (1..=20).skip(k).step_by(4).map(|g| (g, partie(g, 300., true))).collect::<Vec<_>>())).collect(); let mut l: Vec<_> = fils.into_iter().flat_map(|f| f.join().unwrap()).collect(); l.sort_by_key(|x| x.0); let l: Vec<_> = l.into_iter().map(|x| x.1).collect(); for l in &l { println!("{} biscuits, nuit {}, {:.0} s", l.0, l.1, l.2); } let m = l.iter().map(|l| l.0 as f64).sum::<f64>() / 20.; println!("moyenne {m}"); assert!(m > 8.); assert!(partie(1, 300., true) == l[0]); assert!(partie(3, 60., false).0 == 0); }
