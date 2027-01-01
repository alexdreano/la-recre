//! Les mondes, explorés avec la vraie physique : la cloche s'atteint sans jamais être touché, et chaque étoile s'attrape.
use hop::{mondes::*, physique::*};
fn verifier(i: usize) {
    let m = faire(i); let nom = MONDES[i].1; let r = explorer(&m, true, 600_000, 0, &mut vec![false; m.etoiles.len()], (0., m.l as f64)); println!("{nom} : {} cases, {} étoiles, fini en {:.1} s ({} états)", m.l, m.etoiles.len(), r.duree, r.etats); assert!(r.fini, "{nom} : bloqué en {}", r.loin);
    let mut pris = vec![false; m.etoiles.len()]; for k in 0..=m.reps.len() { let (x, y) = (if k == 0 { m.dep.0 } else { m.reps[k - 1].0 }, m.reps.get(k).map_or(m.l as f64, |r| r.0)); explorer(&m, false, 150_000, k, &mut pris, (x - 14., y + 12.)); }
    let manque: Vec<_> = m.etoiles.iter().zip(&pris).filter(|(_, p)| !**p).map(|(e, _)| (e.x, e.y)).collect(); assert!(manque.is_empty(), "{nom} : étoiles hors d'atteinte {manque:?}");
}
#[test] fn clairiere() { verifier(0); } #[test] fn vent() { verifier(1); } #[test] fn glace() { verifier(2); } #[test] fn grotte() { verifier(3); } #[test] fn fete() { verifier(4); }
/// rien n'est posé dans le vide ou dans un mur
#[test] fn pose() { for (i, w) in MONDES.iter().enumerate() { let m = faire(i); let plein = |x: f64, y: f64| m.case(x.floor() as i32, y.floor() as i32); let pose = |x: f64, y: f64, q: &str| assert!(plein(x, y - 0.1) == 1 && plein(x, y + 0.1) == 0, "{} : {q} mal posé en {x}, {y}", w.1);
    for r in &m.reps { pose(r.0, r.1, "reprise"); } for c in &m.champis { pose(c.x - c.r + 0.1, c.y, "champignon"); pose(c.x + c.r - 0.1, c.y, "champignon"); } for e in m.betes.iter().filter(|e| e.k != Espece::Bourdon) { pose(e.x0 - 0.2, e.y, "bête"); pose(e.x1 + 0.2, e.y, "bête"); } for z in &m.ronces { pose(z.0 + 0.1, z.1, "ronces"); pose(z.0 + z.2 - 0.1, z.1, "ronces"); } for e in &m.etoiles { assert_eq!(plein(e.x, e.y), 0, "{} : étoile dans un mur en {}, {}", w.1, e.x, e.y); } for f in &m.fleurs { pose(f.0, f.1 - 1., "fleur"); } pose(m.cloche.0, m.cloche.1, "cloche"); pose(m.dep.0, m.dep.1, "départ"); assert!(m.betes.len() <= 64); } }
