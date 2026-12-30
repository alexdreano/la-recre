//! Le voyage, sans image : ce que chaque tronçon contient de solide, l'air qui monte, la route des anneaux, et la suite sans fin maison, village, mer. Les tronçons sont bâtis par `atelier.rs` et ses lieux ; le jeu ne lit que le résultat (`plan.bin`).
use scene_paf::{geo::*, horloge::De}; use std::sync::Arc;
/// hauteur de l'eau
pub const MER: f64 = -16.; /// jusqu'où la suite est posée devant l'avion
pub const LOIN: f64 = 330.;
pub const LIEUX: [&str; 3] = ["La maison", "Le village", "La mer"]; pub const BORDS: [f64; 3] = [99., 30., 34.];
pub const NOMS: [&str; 13] = ["chambre", "biblio", "cuisine", "bain", "salon", "toitsA", "toitsB", "toitsC", "port", "merA", "merB", "merC", "falaise"];
/// un solide : des plans (x, y, z, d) qui l'enferment, une boule, ou un cylindre debout
#[derive(Clone, Debug, PartialEq)] pub enum Volume { Plans(Vec<[f64; 4]>), Boule { c: V, r: f64 }, Fut { x: f64, z: f64, y0: f64, y1: f64, r: f64 } }
#[derive(Clone, Debug, PartialEq)] pub struct Corps { pub f: Volume, /// la boîte qui le contient
    pub a: [f64; 6] }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Souffle { Air, Chaud, Eau, Vapeur, Bulles }
#[derive(Clone, Copy, Debug)] pub struct Courant { pub p: V, pub r: f64, pub h: f64, pub dx: f64, pub dz: f64, pub genre: Souffle }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Sol { Aucun, Pente, Port, Mer }
pub fn pente(x: f64) -> f64 { let x = x.abs(); if x < 6.2 { -19. } else { -14.4 + (x - 15.).max(0.) * 0.4 + (x - 62.).max(0.) * 0.3 } }
impl Sol { pub fn haut(self, x: f64, z: f64) -> f64 { match self { Sol::Aucun => -1e3, Sol::Mer => MER - 0.1, Sol::Pente => pente(x), Sol::Port => { let a = (x.abs() - 26.).max(0.); let t = doux(-28. - a * 0.34, -44. - a * 0.5, z); let y = pente(x); y + (-21. - y) * t } } } }
/// un tronçon va de z = 0 à z = −l
#[derive(Clone, Debug)] pub struct Plan { pub nom: String, pub l: f64, pub corps: Vec<Corps>, pub courants: Vec<Courant>, /// (place, un anneau ici)
    pub routes: Vec<Vec<(V, bool)>>, /// les îlots, pour l'écume : x, z, rayon
    pub iles: Vec<[f64; 3]>, pub sol: Sol, /// nuages qui ferment l'horizon : place, taille
    pub nuages: Vec<[f64; 4]> }
/// distance d'un point à un corps, et la direction qui en éloigne. Au-delà de `max`, on ne calcule pas
pub fn ecart(q: &Corps, p: V, max: f64) -> Option<(f64, V)> {
    let b = &q.a; if p.0 < b[0] - max || p.0 > b[3] + max || p.1 < b[1] - max || p.1 > b[4] + max || p.2 < b[2] - max || p.2 > b[5] + max { return None; }
    Some(match &q.f { Volume::Plans(l) => l.iter().map(|e| (e[0] * p.0 + e[1] * p.1 + e[2] * p.2 - e[3], V(e[0], e[1], e[2]))).fold((-1e3, HAUT), |a, b| if b.0 > a.0 { b } else { a }), Volume::Boule { c, r } => { let d = p - *c; (d.long() - r, d.unit()) }
        Volume::Fut { x, z, y0, y1, r } => { let (dx, dz) = (p.0 - x, p.2 - z); let l = (dx * dx + dz * dz).sqrt().max(1e-3); let d = l - r; let dessus = p.1 > (y0 + y1) / 2.; let h = if dessus { p.1 - y1 } else { y0 - p.1 }; if d > h { (d, V(dx / l, 0., dz / l)) } else { (h, V(0., if dessus { 1. } else { -1. }, 0.)) } } })
}
/* ── Le fichier : des nombres sur 32 bits, les mêmes pour tous les appareils ── */
const MARQUE: &[u8; 4] = b"PLA1";
pub fn ecrire(l: &[Plan]) -> Vec<u8> {
    let mut o: Vec<f32> = vec![]; for q in l { let mut e = |v: &[f64]| o.extend(v.iter().map(|v| *v as f32)); e(&[NOMS.iter().position(|n| *n == q.nom).unwrap() as f64, q.l, q.sol as u8 as f64, q.corps.len() as f64, q.courants.len() as f64, q.routes.len() as f64, q.iles.len() as f64, q.nuages.len() as f64]);
        for c in &q.corps { match &c.f { Volume::Plans(p) => { e(&[p.len() as f64]); e(&c.a); for p in p { e(p); } } Volume::Boule { c: p, r } => { e(&[0.]); e(&c.a); e(&[p.0, p.1, p.2, *r]); } Volume::Fut { x, z, y0, y1, r } => { e(&[-1.]); e(&c.a); e(&[*x, *z, *y0, *y1, *r]); } } }
        for c in &q.courants { e(&[c.p.0, c.p.1, c.p.2, c.r, c.h, c.dx, c.dz, c.genre as u8 as f64]); } for r in &q.routes { e(&[r.len() as f64]); for (p, a) in r { e(&[p.0, p.1, p.2, *a as u8 as f64]); } } for i in &q.iles { e(i); } for i in &q.nuages { e(i); } }
    let z = miniz_oxide::deflate::compress_to_vec(bytemuck::cast_slice(&o), 10); let mut v = MARQUE.to_vec(); v.extend((z.len() as u32).to_le_bytes()); v.extend(z); v
}
/// les plans, et la place qu'ils occupent en tête de `o`
pub fn lire(o: &[u8]) -> Result<(Vec<Plan>, usize), String> {
    if o.get(..4) != Some(MARQUE) { return Err("plan absent".into()); } let n = o.get(4..8).map(|b| u32::from_le_bytes(b.try_into().unwrap()) as usize).ok_or("plan coupé")?; let v = miniz_oxide::inflate::decompress_to_vec(o.get(8..8 + n).ok_or("plan coupé")?).map_err(|e| format!("plan abîmé : {e:?}"))?; let v: Vec<f64> = v.chunks_exact(4).map(|b| f32::from_le_bytes(b.try_into().unwrap()) as f64).collect(); let mut i = 0;
    let mut l = vec![]; let mut f = || -> Option<f64> { i += 1; v.get(i - 1).copied() }; while let Some(k) = f() { let mut faire = || -> Option<Plan> { let l = f()?; let sol = [Sol::Aucun, Sol::Pente, Sol::Port, Sol::Mer][f()? as usize]; let n: Vec<usize> = (0..5).map(|_| f().map(|v| v as usize)).collect::<Option<_>>()?; let mut corps = vec![]; for _ in 0..n[0] { let k = f()?; let mut a = [0.; 6]; for v in &mut a { *v = f()?; } corps.push(Corps { a, f: if k > 0. { let mut p = vec![]; for _ in 0..k as usize { p.push([f()?, f()?, f()?, f()?]); } Volume::Plans(p) } else if k == 0. { Volume::Boule { c: V(f()?, f()?, f()?), r: f()? } } else { Volume::Fut { x: f()?, z: f()?, y0: f()?, y1: f()?, r: f()? } } }); }
            let mut courants = vec![]; for _ in 0..n[1] { courants.push(Courant { p: V(f()?, f()?, f()?), r: f()?, h: f()?, dx: f()?, dz: f()?, genre: { use Souffle::*; [Air, Chaud, Eau, Vapeur, Bulles][f()? as usize] } }); } let mut routes = vec![]; for _ in 0..n[2] { let m = f()? as usize; let mut r = vec![]; for _ in 0..m { r.push((V(f()?, f()?, f()?), f()? > 0.)); } routes.push(r); } let mut iles = vec![]; for _ in 0..n[3] { iles.push([f()?, f()?, f()?]); } let mut nuages = vec![]; for _ in 0..n[4] { nuages.push([f()?, f()?, f()?, f()?]); } Some(Plan { nom: NOMS[k as usize].into(), l, corps, courants, routes, iles, sol, nuages }) }; l.push(faire().ok_or("plan coupé")?); }
    if l.len() != NOMS.len() { return Err("plan incomplet".into()); } Ok((l, 8 + n))
}
/* ── La suite des tronçons ── */
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Vu { Non, Oui, Manque }
#[derive(Clone, Debug)] pub struct Anneau { pub p: V, pub r: f64, pub vu: Vu, /// secondes depuis qu'il est franchi ou manqué
    pub t: f64, pub num: usize, pub dir: V }
#[derive(Clone, Debug)] pub struct Souffler { pub c: Courant, pub prise: f64, pub vu: bool }
/// un tronçon posé : lequel, dans quel lieu, retourné ou non (`mir`), à quelle heure (`h`)
#[derive(Clone, Debug)] pub struct Morceau { pub k: usize, pub lieu: usize, pub tour: usize, pub etape: usize, pub h: usize, pub mir: f64, pub z0: f64, pub z1: f64, pub rang: usize, pub courants: Vec<Souffler>, pub anneaux: Vec<Anneau>, route: Vec<V> }
pub struct Monde { plans: Arc<Vec<Plan>>, pub ici: Vec<Morceau>, suite: Vec<(usize, usize, usize, usize, usize, f64)>, bout: f64, tour: usize, etape: usize, rang: usize, num: usize, d: De, trace: Vec<V> }
fn melange(d: &mut De, l: &[usize]) -> Vec<usize> { let mut l = l.to_vec(); for i in (1..l.len()).rev() { l.swap(i, (d.un() * (i + 1) as f64) as usize); } l }
impl Monde {
    pub fn nouveau(plans: Arc<Vec<Plan>>, graine: u64) -> Monde { let mut m = Monde { plans, ici: vec![], suite: vec![], bout: 0., tour: 0, etape: 0, rang: 0, num: 0, d: De::nouveau(graine), trace: vec![] }; m.avancer(0.); m }
    pub fn plan(&self, c: &Morceau) -> &Plan { &self.plans[c.k] }
    /// une étape de plus au programme. L'heure change déjà dans le dernier tronçon d'une étape
    fn prevoir(&mut self) {
        let d = &mut self.d; let e = self.etape % 3; let l = match e { 0 => { let m = if self.tour > 0 { melange(d, &[1, 2, 3]) } else { vec![1, 2, 3] }; [vec![0], m, vec![4]].concat() } 1 => { let mut l = melange(d, &[5, 6, 7]); let q = melange(d, &[5, 6, 7]); l.extend(&q[..2]); if l[2] == l[3] { l.swap(3, 4); } l.push(8); l } _ => { let mut l = melange(d, &[9, 10, 11]); let k = 9 + (d.un() * 3.) as usize; l.push(if k == l[2] { l[0] } else { k }); l.push(12); l } };
        let n = l.len(); for (i, k) in l.into_iter().enumerate() { let mir = if e > 0 && k != 12 && self.d.un() < 0.5 { -1. } else { 1. }; self.suite.push((k, e, self.tour, self.etape, self.etape + (i == n - 1) as usize, mir)); } self.etape += 1; if e == 2 { self.tour += 1; }
    }
    fn poser(&mut self) {
        if self.suite.is_empty() { self.prevoir(); } let (k, lieu, tour, etape, h, mir) = self.suite.remove(0); let plans = self.plans.clone(); let t = &plans[k]; let z0 = self.bout; let courants = t.courants.iter().map(|c| Souffler { c: Courant { p: V(c.p.0 * mir, c.p.1, c.p.2 + z0), dx: c.dx * mir, ..*c }, prise: 0., vu: false }).collect();
        // les anneaux rapetissent un peu à chaque tour
        let r = (2.75 - tour as f64 * 0.25).max(2.); let l = &t.routes[((self.d.un() * t.routes.len() as f64) as usize).min(t.routes.len() - 1)]; let en = |p: V| V(p.0 * mir, p.1, p.2 + z0); let mut anneaux = vec![]; for (p, _) in l.iter().filter(|p| p.1) { anneaux.push(Anneau { p: en(*p), r, vu: Vu::Non, t: 0., num: self.num, dir: V(0., 0., -1.) }); self.num += 1; }
        self.ici.push(Morceau { k, lieu, tour, etape, h, mir, z0, z1: z0 - t.l, rang: self.rang, courants, anneaux, route: l.iter().map(|p| en(p.0)).collect() }); self.rang += 1; self.bout = z0 - t.l;
    }
    fn tracer(&mut self) { self.trace.clear(); for p in self.ici.iter().flat_map(|c| &c.route) { if self.trace.last().is_none_or(|a| a.2 - p.2 > 1.5) { self.trace.push(*p); } } }
    /// pose ce qui manque devant, retire ce qui est passé. La place occupée ne grandit pas avec la partie
    pub fn avancer(&mut self, z: f64) {
        let mut neuf = false; while self.bout > z - LOIN { self.poser(); neuf = true; } while self.ici[0].z1 > z + 26. { self.ici.remove(0); neuf = true; } if !neuf { return; } self.tracer();
        let l: Vec<(usize, usize, V)> = self.ici.iter().enumerate().flat_map(|(i, c)| c.anneaux.iter().enumerate().map(move |(j, a)| (i, j, a.p))).collect(); for (i, j, p) in l { let d = (self.route(p.2 - 1.) - self.route(p.2 + 1.)).unit(); self.ici[i].anneaux[j].dir = d; }
    }
    pub fn lieu(&self, z: f64) -> &Morceau { self.ici.iter().find(|c| z <= c.z0 && z > c.z1).unwrap_or(&self.ici[0]) }
    /// la route, lissée, à cette avancée
    pub fn route(&self, z: f64) -> V {
        let l = &self.trace; let mut i = 0; while i + 2 < l.len() && l[i + 1].2 > z { i += 1; } let (a, b, c, d) = (l[i.saturating_sub(1)], l[i], *l.get(i + 1).unwrap_or(&l[i]), l[(i + 2).min(l.len() - 1)]); let h = b.2 - c.2; let u = b01((b.2 - z) / h.max(0.01)); let (u2, u3) = (u * u, u * u * u);
        let m0 = (c - a) * (h / (a.2 - c.2).max(1.)); let m1 = (d - b) * (h / (b.2 - d.2).max(1.)); let q = b * (2. * u3 - 3. * u2 + 1.) + m0 * (u3 - 2. * u2 + u) + c * (3. * u2 - 2. * u3) + m1 * (u3 - u2); V(q.0, q.1, z)
    }
    fn autour(&self, z: f64, marge: f64) -> impl Iterator<Item = &Morceau> { self.ici.iter().filter(move |c| z < c.z0 + marge && z > c.z1 - marge) }
    /// le contact le plus profond d'une boule, s'il y en a un : distance, et direction qui en éloigne
    pub fn touche(&self, p: V, r: f64) -> Option<(f64, V)> {
        let mut o: Option<(f64, V)> = None; for c in self.autour(p.2, 6.) { let t = self.plan(c); let q = V(p.0 * c.mir, p.1, p.2 - c.z0); for b in &t.corps { if let Some((e, n)) = ecart(b, q, r) && e < r && o.is_none_or(|o| e < o.0) { o = Some((e, V(n.0 * c.mir, n.1, n.2))); } }
            if t.sol != Sol::Aucun && q.2 <= 0. && q.2 >= -t.l { let h = q.1 - t.sol.haut(q.0, q.2); if h < r && o.is_none_or(|o| h < o.0) { let e = 0.5; let s = |x, z| t.sol.haut(x, z); o = Some((h, V((s(q.0 - e, q.2) - s(q.0 + e, q.2)) * c.mir, 1., s(q.0, q.2 - e) - s(q.0, q.2 + e)).unit())); } } } o
    }
    /// hauteur de ce qui se trouve dessous, pour l'ombre
    pub fn dessous(&self, p: V) -> f64 {
        let mut h = MER; for c in self.autour(p.2, 0.) { let t = self.plan(c); let (x, z) = (p.0 * c.mir, p.2 - c.z0); if t.sol != Sol::Aucun { h = h.max(t.sol.haut(x, z)); } for q in &t.corps { let b = &q.a; if x < b[0] || x > b[3] || z < b[2] || z > b[5] || b[1] > p.1 { continue; } let y = match &q.f { Volume::Plans(l) => { let mut t = b[4]; for e in l { let v = e[3] - e[0] * x - e[2] * z; if e[1] > 0.01 { t = t.min(v / e[1]); } else if e[1] > -0.01 && v < 0. { t = -99.; } } t } Volume::Fut { x: cx, z: cz, y1, r, .. } => if (x - cx).powi(2) + (z - cz).powi(2) < r * r { *y1 } else { -99. }, Volume::Boule { c, r } => { let l = r * r - (x - c.0).powi(2) - (z - c.2).powi(2); if l > 0. { c.1 + l.sqrt() } else { -99. } } }; if y < p.1 && y > h { h = y; } } } h
    }
}
