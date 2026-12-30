//! Le bord de mer de Paf : une terrasse fleurie au-dessus d'une baie, quand le soleil descend. Bâti, planté et éclairé ici ; le jeu ne lit que le résultat.
//!   dans moteur/ : cargo run --release -- batir      écrit moteur/jeu/decor.bin
pub mod arbres; pub mod baie; pub mod feuille; pub mod forme; pub mod jour; pub mod lampes; pub mod lumiere; pub mod terrasse;
use crate::{geo::*, decor::*}; use feuille::*; use forme::*; use lumiere::*;
pub const EAU: f64 = -2.4;
/// coin et taille de l'image de lumière du sol, en mètres
pub const ZONE: [f64; 4] = [-9.8, -14.2, 19.6, 28.4];
fn octets(c: C3) -> [u8; 4] { let m = c[0].max(c[1]).max(c[2]).max(1e-4); let e = (m / 4.).sqrt().min(1.); let q = (e * 255.).ceil().max(1.); let k = (q / 255.).powi(2) * 4.; [c[0] / k, c[1] / k, c[2] / k].map(|v| (b01(v).sqrt() * 255.).round() as u8).iter().copied().chain([q as u8]).collect::<Vec<_>>().try_into().unwrap() }
pub fn petit(v: f64) -> i8 { (v.clamp(-1., 1.) * 127.).round() as i8 }
/// range des points sur 16 bits
pub fn grille(p: impl Iterator<Item = V> + Clone) -> ([f32; 3], [f32; 3]) { let (mut a, mut b) = ([1e9f64; 3], [-1e9f64; 3]); for q in p { for (k, v) in [q.0, q.1, q.2].into_iter().enumerate() { a[k] = a[k].min(v); b[k] = b[k].max(v); } } (a.map(|v| v as f32), std::array::from_fn(|k| ((b[k] - a[k]).max(1e-3) / 65535.) as f32)) }
pub fn dans(q: V, (a, s): ([f32; 3], [f32; 3])) -> [u16; 3] { let q = [q.0, q.1, q.2]; std::array::from_fn(|k| ((q[k] - a[k] as f64) / s[k] as f64).round().clamp(0., 65535.) as u16) }
/// une pile éclairée. Les normales commandent l'endroit de chaque triangle
pub fn pierre(m: &Monde, p: &Pile, loin: bool, rayons: usize) -> Pierre {
    let l = partager(&p.pts, |i, q| { let s = m.soleil(q.p, q.n); let nl = q.n.dot(VERS).max(0.); let a = m.ambiance(q.p, q.n, rayons, i as u64); (s, std::array::from_fn::<f64, 3, _>(|k| q.c[k] * (SOLEIL[k] * nl * s + a[k]) + q.c[k] * q.lueur)) });
    let g = grille(p.pts.iter().map(|q| q.p)); let mut o = Pierre { loin, org: g.0, pas: g.1, ..Default::default() }; for (q, (s, c)) in p.pts.iter().zip(&l) { let d = dans(q.p, g); o.place.extend([d[0], d[1], d[2], (q.poli * 65535.) as u16]); o.normale.extend([petit(q.n.0), petit(q.n.1), petit(q.n.2), petit(*s)]); o.lumiere.extend(octets(*c)); }
    for t in &p.tri { let [a, b, c] = t.map(|i| p.pts[i as usize]); let n = (b.p - a.p).croix(c.p - a.p); if n.long() < 1e-10 { continue; } o.tri.extend(if n.dot(a.n + b.n + c.n) < 0. { [t[0], t[2], t[1]] } else { *t }); } o
}
pub fn feuillage(m: &Monde, l: &[Carte], loin: bool) -> Feuillage {
    let c = partager(l, |i, f| { let o = f.p + f.n * f.taille * 0.12; let s = if m.tirer(o, VERS, 60.).is_some() { 0. } else { m.travers(o, VERS, 60.) }; let nl = f.n.dot(VERS); let a = m.ambiance(o, f.n, 40, i as u64); let e = (nl * 0.72 + 0.28).max(0.) + 0.35 * (-nl).max(0.) * (1. - s * 0.3); let passe = [1.12, 0.95, 0.78]; std::array::from_fn::<f64, 3, _>(|k| f.c[k] * (SOLEIL[k] * s * (e + 0.22 * passe[k]) + a[k] * 1.06 + 0.035)) });
    let g = grille(l.iter().map(|f| f.p)); let mut o = Feuillage { loin, org: g.0, pas: g.1, ..Default::default() }; for (f, c) in l.iter().zip(&c) { let d = dans(f.p, g); o.place.extend([d[0], d[1], d[2], (f.vent * 65535.) as u16]); o.lumiere.extend(octets(*c)); o.sorte.extend([f.motif, ((f.roule / std::f64::consts::TAU).rem_euclid(1.) * 255.) as u8, ((f.taille / 4.).sqrt() * 255.).round().min(255.) as u8, 0]); o.normale.extend([petit(f.n.0), petit(f.n.1), petit(f.n.2), 0]); } o
}
pub fn batir() -> Decor {
    let t0 = std::time::Instant::now(); let (atlas, cote) = planche(); let lire = |m: u8, u: f64, v: f64| -> f64 { let (x, y) = (((m % 4) as f64 + u) * COTE as f64, ((m / 4) as f64 + v) * COTE as f64); atlas[((y as usize).min(cote - 1) * cote + (x as usize).min(cote - 1)) * 4 + 3] as f64 / 255. }; println!("dessins : {:.1} s", t0.elapsed().as_secs_f64());
    let (dur, mince, j) = terrasse::batir(); let mut monde = dur.clone(); monde.ajouter(j.bois.clone()); let m = Monde::nouveau(&[&monde], j.touffes.clone(), 2., 9.); let mut tout = monde.clone(); tout.ajouter(mince.clone());
    // le sol reçoit aussi l'ombre des pièces fines ; les rayons du ciel les ignorent
    // les têtes de lampadaire y laisseraient une tache ronde, loin de leur poteau : on la prendrait pour l'ombre de la balle
    let mut fins = mince.clone(); fins.tri.retain(|t| t.iter().all(|i| mince.pts[*i as usize].p.1 < 5.1)); let s = sol(&m, &[&monde, &fins], &j.cartes, &lire, ZONE, (980, 1420)); let libre = m.ambiance(V(0., 60., 0.), HAUT, 256, 1); println!("sol : {:.1} s", t0.elapsed().as_secs_f64());
    let pres = pierre(&m, &tout, false, 40); let fpres = feuillage(&m, &j.cartes, false); println!("terrasse : {} points, {} triangles, {} feuilles, {:.1} s", tout.pts.len(), tout.tri.len(), j.cartes.len(), t0.elapsed().as_secs_f64());
    let (ile, k) = baie::batir(); let m = Monde::nouveau(&[&ile], k.touffes.clone(), 16., 24.); let mut tout = ile.clone(); tout.ajouter(k.bois.clone()); let loin = pierre(&m, &tout, true, 24); let floin = feuillage(&m, &k.cartes, true); println!("baie : {} points, {} triangles, {} feuilles, {:.1} s", tout.pts.len(), tout.tri.len(), k.cartes.len(), t0.elapsed().as_secs_f64());
    Decor { pierres: vec![pres, loin], feuillages: vec![fpres, floin], atlas, cote: cote as u32, sol: s.rg, sol_taille: [s.l as u32, s.h as u32], zone: ZONE.map(|v| v as f32), soleil: SOLEIL.map(|v| v as f32), vers: [VERS.0 as f32, VERS.1 as f32, VERS.2 as f32], libre: libre.map(|v| v as f32), heures: None }
}
