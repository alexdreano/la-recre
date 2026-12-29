//! Mesure provisoire
use crate::{geo::*, paf::{bete::*, pose::*, regles::Coup, vie::*, volumes::*}};
pub fn mesurer(b: &Bete) {
    let mut l: Vec<(f64, f64, String)> = vec![]; let dt = 1. / 120.; let p = V(0., 0., 5.);
    for (n, c) in [("drive", Coup::Drive), ("volee", Coup::Volee), ("lob", Coup::Lob), ("smash", Coup::Smash), ("service", Coup::Service)] { if std::env::var("COUP").is_ok_and(|q| q != n) { continue; } for x in -4..=4 { for y in 0..10 { for z in 0..4 {
        let mut q = V(x as f64 * 0.32, 0.3 + y as f64 * 0.23, -0.1 + z as f64 * 0.3); if c == Coup::Smash && q.1 < 1.6 || c == Coup::Service && (x != -2 || y != 2 || z != 2) { continue; } if c == Coup::Service { q = V(-0.62, 0.72, 0.42); }
        let mut v = Vie::nouvelle(b.clone(), 0.); let mut e_ = (9., 9.);
        for i in 0..=72 { let r = 0.6 - i as f64 * dt; let e = Envie { p, v: NUL, ry: 0., coup: (r < 0.32).then_some((c, p + q, r.max(1e-4))), balle: Some(p + q + V(0., 0., 6.) * r), joie: 0., service: None, accueil: None, regard: p + q + V(0., 0., 6.) * r, sorte: 0 }; v.animer(dt, &e, &mut || 0.5); if i == 72 { let d = p + q - v.raquette.centre(); e_ = ((d.dot(v.raquette.n).abs() - crate::paf::physique::R - EPAIS).abs(), d.le_long(v.raquette.n).long()); } }
        l.push((e_.0, e_.1, format!("{n} {:?} ({:.2} {:.2} {:.2})", geste(c, q), q.0, q.1, q.2))); } } } }
    let bon = |a: f64, b: f64| a < 0.04 && b < TAMIS; println!("{} : {} balles, {} bien frappées", b.nom, l.len(), l.iter().filter(|e| bon(e.0, e.1)).count()); let mut par = std::collections::BTreeMap::new(); for e in &l { let g = e.2.split(' ').nth(1).unwrap(); let k = par.entry(g.to_string()).or_insert((0, 0, 0f64)); k.0 += 1; k.1 += bon(e.0, e.1) as i32; k.2 = k.2.max(e.1); } println!("{par:.2?}"); l.sort_by(|a, b| (b.0 + b.1).total_cmp(&(a.0 + a.1))); if std::env::var("TOUS").is_ok() { for e in l.iter().filter(|e| !bon(e.0, e.1)) { println!("raté {:.2} {:.2} {}", e.0, e.1, e.2); } } for e in l.iter().take(12) { println!("  {:.2} de la face, {:.2} du centre : {}", e.0, e.1, e.2); }
}
