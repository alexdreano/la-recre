//! Le skatepark, sans dessin : modules, relief et obstacles, mesure pour mesure ceux de `games/patatras/plan.js`. La physique, le décor et la peinture au sol partagent ces nombres : le décor suit, jamais l'inverse.
use scene_paf::{geo::*, physique::Sol}; use std::sync::OnceLock;
/// rayon des courbes ; longueur au sol d'une courbe de hauteur `h`
pub const R: f64 = 3.; pub fn large(h: f64) -> f64 { (R * R - (R - h) * (R - h)).sqrt() }
/// là où la clôture et la fresque arrêtent le skateur
pub const LIM: (f64, f64) = (52.3, 34.3); /// demi-côtés du sol peint
pub const BX: f64 = 54.; pub const BZ: f64 = 36.;
pub const CLOTURE: (f64, f64, f64) = (52.78, 34.78, 4.);
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Axe { X, Z }
/// une courbe : axe de montée, sens, place du bord dans ce sens, centre et demi-largeur, hauteur, plateforme, couleur
#[derive(Clone, Copy, Debug)] pub struct Quarter { pub ax: Axe, pub s: f64, pub lip: f64, pub c: f64, pub w: f64, pub h: f64, pub deck: f64, pub d: f64, pub ton: &'static str }
#[derive(Clone, Copy, Debug)] pub struct Bowl { pub ax: f64, pub bx: f64, pub z: f64, pub r: f64, pub h: f64, pub d: f64 }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Bloc { Plaza, Ledge, Caisson, Pad }
#[derive(Clone, Copy, Debug)] pub struct Boite { pub n: Bloc, pub x0: f64, pub x1: f64, pub z0: f64, pub z1: f64, pub h: f64, pub y: f64 }
#[derive(Clone, Copy, Debug)] pub struct Tremplin { pub ax: Axe, pub x0: f64, pub x1: f64, pub z0: f64, pub z1: f64, pub h: f64, pub d: f64, pub beton: bool }
#[derive(Clone, Copy, Debug)] pub struct Pyramide { pub cx: f64, pub cz: f64, pub x: f64, pub z: f64, pub tx: f64, pub tz: f64, pub h: f64 }
#[derive(Clone, Copy, Debug)] pub struct Volcan { pub x: f64, pub z: f64, pub r: f64, pub t: f64, pub h: f64 }
#[derive(Clone, Copy, Debug)] pub struct Bosses { pub x0: f64, pub x1: f64, pub z0: f64, pub z1: f64, pub n: f64, pub h: f64 }
/// massif planté ou bassin d'eau : un rond plein qu'on contourne. `coin` : dans un angle du parc
#[derive(Clone, Copy, Debug)] pub struct Ilot { pub x: f64, pub z: f64, pub r: f64, pub eau: bool, pub coin: bool }
#[derive(Clone, Copy, Debug)] pub struct Marches { pub x0: f64, pub x1: f64, pub z0: f64, pub z1: f64, pub h: f64, pub n: f64 }
/// muret en pente
#[derive(Clone, Copy, Debug)] pub struct Muret { pub x0: f64, pub x1: f64, pub z0: f64, pub z1: f64, pub h0: f64, pub h1: f64 }
/// ce sur quoi la planche glisse. `libre` : une vraie barre, qui se dessine ; sinon l'arête d'un bloc
#[derive(Clone, Copy, Debug)] pub struct Rail { pub a: V, pub b: V, pub libre: bool, pub larg: f64, pub l: f64, pub ux: f64, pub uz: f64, pub p: f64 }
/// un obstacle mince : segment au sol, bas et haut de sa partie pleine à chaque bout. `plein` : garde-corps
#[derive(Clone, Copy, Debug)] pub struct Barre { pub a: (f64, f64), pub b: (f64, f64), pub bas: (f64, f64), pub haut: (f64, f64), pub plein: bool }
pub const PYRS: [Pyramide; 1] = [Pyramide { cx: 0., cz: 0., x: 7., z: 4.8, tx: 3., tz: 1.8, h: 1.1 }];
pub const VOLCANS: [Volcan; 1] = [Volcan { x: -32., z: 0., r: 5.4, t: 1.5, h: 1.05 }];
pub const BOSSES: [Bosses; 1] = [Bosses { x0: -45., x1: -19., z0: -21.5, z1: -14.5, n: 5., h: 0.72 }];
pub const MARCHES: [Marches; 1] = [Marches { x0: 19.2, x1: 22., z0: -23., z1: -15., h: 1.05, n: 5. }];
const fn b(n: Bloc, x: (f64, f64), z: (f64, f64), h: f64, y: f64) -> Boite { Boite { n, x0: x.0, x1: x.1, z0: z.0, z1: z.1, h, y } }
pub const BOITES: [Boite; 8] = [b(Bloc::Plaza, (22., 36.), (-28., -13.), 1.05, 0.), b(Bloc::Ledge, (25., 33.), (-26., -25.3), 1.47, 1.05), b(Bloc::Caisson, (-7.4, -4.6), (8.2, 9.8), 0.76, 0.), b(Bloc::Pad, (11., 17.), (-10.6, -7.6), 0.28, 0.), b(Bloc::Ledge, (-20., -12.), (15., 15.7), 0.42, 0.), b(Bloc::Ledge, (4., 13.), (-18., -17.3), 0.45, 0.), b(Bloc::Ledge, (-14., 0.), (-27.6, -26.9), 0.5, 0.), b(Bloc::Pad, (20., 27.), (25.6, 28.), 0.3, 0.)];
const fn k(ax: Axe, x: (f64, f64), z: (f64, f64), h: f64, d: f64, beton: bool) -> Tremplin { Tremplin { ax, x0: x.0, x1: x.1, z0: z.0, z1: z.1, h, d, beton } }
pub const TREMPLINS: [Tremplin; 4] = [k(Axe::X, (-10.6, -8.5), (7.4, 10.6), 0.62, 1., false), k(Axe::X, (-3.5, -1.4), (7.4, 10.6), 0.62, -1., false), k(Axe::X, (36., 40.), (-25., -16.), 1.05, -1., true), k(Axe::Z, (25., 33.), (-13., -9.2), 1.05, -1., true)];
const fn i(x: f64, z: f64, r: f64, eau: bool, coin: bool) -> Ilot { Ilot { x, z, r, eau, coin } }
pub const ILOTS: [Ilot; 13] = [i(0., 18.6, 2.7, true, false), i(-14., -12.6, 1.7, false, false), i(14.6, 6., 1.6, false, false), i(-9.5, -22.4, 1.6, false, false), i(13.5, -27., 2.1, false, false), i(3., 28.8, 1.9, false, false), i(-38.5, 28., 1.7, false, false), i(38.5, 26.5, 1.9, false, false), i(42., -30.5, 1.8, false, false), i(-51.5, -33.5, 5.4, false, true), i(51.5, -33.5, 5., false, true), i(51.5, 33.5, 6., false, true), i(-51.5, 33.5, 6.4, false, true)];
pub struct Plan { pub quarters: Vec<Quarter>, pub bowls: Vec<Bowl>, pub murets: Vec<Muret>, pub rails: Vec<Rail>, pub barres: Vec<Barre> }
/// tout ce qui se calcule à partir des mesures, une fois
pub fn plan() -> &'static Plan { static P: OnceLock<Plan> = OnceLock::new(); P.get_or_init(|| {
    let q = |ax, s, lip, c, w, h, deck, ton| Quarter { ax, s, lip, c, w, h, deck, d: large(h), ton }; use Axe::*;
    let quarters = vec![q(X, -1., 48.4, 0., 16., 2.2, 4., "#f0604f"), q(X, 1., 48.4, 0., 18., 2.2, 4., "#1c7f8e"), q(Z, 1., 30.4, -20., 12., 1.9, 4., "#6a4a9e"), q(X, -1., 41., 17., 5., 1.5, 2., "#5cc7a9"), q(X, 1., -28., 17., 5., 1.5, 2., "#5cc7a9")];
    let bowls = [(27., 34., 14., 6.6, 2.5), (11., 11., 18.5, 5.2, 1.9)].map(|(ax, bx, z, r, h)| Bowl { ax, bx, z, r, h, d: large(h) }).to_vec();
    let murets: Vec<Muret> = MARCHES.iter().flat_map(|m| [m.z0 - 0.3, m.z1 + 0.3].map(|z| Muret { x0: m.x0 - 0.4, x1: m.x1, z0: z - 0.28, z1: z + 0.28, h0: 0.35, h1: m.h + 0.42 })).collect();
    let rail = |a: V, b: V, libre: bool, larg: f64| { let (x, z) = (b.0 - a.0, b.2 - a.2); let l = (x * x + z * z).sqrt(); Rail { a, b, libre, larg, l, ux: x / l, uz: z / l, p: (b.1 - a.1) / l } };
    let mut rails = vec![((-8., 0.52, -9.), (8., 0.52, -9.)), ((-2.9, 1.52, 0.), (2.9, 1.52, 0.)), ((18.3, 0.6, -19.), (23., 1.72, -19.)), ((20., 0.5, -7.), (20., 0.5, 5.)), ((-42., 0.5, -27.), (-24., 0.5, -27.)), ((40., 0.5, -8.), (40., 0.5, 4.))].into_iter().map(|(a, b)| rail(V(a.0, a.1, a.2), V(b.0, b.1, b.2), true, 0.62)).collect::<Vec<_>>();
    rails.extend(murets.iter().map(|m| { let z = (m.z0 + m.z1) / 2.; rail(V(m.x0, m.h0, z), V(m.x1, m.h1, z), false, 0.7) })); rails.extend(BOITES.iter().filter(|b| b.n == Bloc::Ledge).map(|b| { let z = (b.z0 + b.z1) / 2.; rail(V(b.x0, b.h, z), V(b.x1, b.h, z), false, 0.72) })); rails.extend(BOITES.iter().filter(|b| b.n == Bloc::Pad).flat_map(|b| [b.z0, b.z1].map(|z| rail(V(b.x0, b.h, z), V(b.x1, b.h, z), false, 0.4))));
    let mut barres: Vec<Barre> = rails.iter().filter(|r| r.libre).map(|r| Barre { a: (r.a.0, r.a.2), b: (r.b.0, r.b.2), bas: (r.a.1 - 0.1, r.b.1 - 0.1), haut: (r.a.1, r.b.1), plein: false }).collect();
    barres.extend(quarters.iter().map(|q| { let g = q.s * (q.lip + q.deck - if q.deck > 3. { 1.5 } else { 0.1 }); let p = |c: f64| if q.ax == X { (g, c) } else { (c, g) }; Barre { a: p(q.c - q.w), b: p(q.c + q.w), bas: (q.h, q.h), haut: (q.h + 1.05, q.h + 1.05), plein: true } })); Plan { quarters, bowls, murets, rails, barres }
}) }
pub fn prof(d: f64) -> f64 { R - (R * R - d * d).max(0.).sqrt() }
impl Quarter { /// distance parcourue dans la courbe, et si on est dans sa largeur
    pub fn avance(&self, x: f64, z: f64) -> f64 { (if self.ax == Axe::X { x } else { z }) * self.s - (self.lip - self.d) } fn dedans(&self, x: f64, z: f64) -> bool { ((if self.ax == Axe::X { z } else { x }) - self.c).abs() <= self.w } }
impl Bowl { /// distance au bord, vers l'intérieur
    pub fn creux(&self, x: f64, z: f64) -> f64 { self.r - (x - borne(x, self.ax, self.bx)).hypot_(z - self.z) } }
trait Hyp { fn hypot_(self, b: f64) -> f64; } impl Hyp for f64 { fn hypot_(self, b: f64) -> f64 { (self * self + b * b).sqrt() } }
fn dans(x: f64, z: f64, a: (f64, f64), b: (f64, f64)) -> bool { x >= a.0 && x <= a.1 && z >= b.0 && z <= b.1 }
pub fn haut(x: f64, z: f64) -> f64 {
    let p = plan(); for q in &p.quarters { if q.dedans(x, z) { let d = q.avance(x, z); if d > 0. && d <= q.d + q.deck { return if d >= q.d { q.h } else { prof(d) }; } } } for b in &p.bowls { let d = b.creux(x, z); if d > 0. { return if d >= b.d { -b.h } else { prof(b.d - d) - b.h }; } }
    let mut h = 0f64; for b in &BOITES { if b.h > h && dans(x, z, (b.x0, b.x1), (b.z0, b.z1)) { h = b.h; } } for k in &TREMPLINS { if dans(x, z, (k.x0, k.x1), (k.z0, k.z1)) { let t = if k.ax == Axe::Z { (z - k.z0) / (k.z1 - k.z0) } else { (x - k.x0) / (k.x1 - k.x0) }; h = h.max(k.h * if k.d > 0. { t } else { 1. - t }); } }
    for m in &MARCHES { if dans(x, z, (m.x0, m.x1), (m.z0, m.z1)) { h = h.max(m.h * (1. + (m.n - 1.).min(((x - m.x0) / (m.x1 - m.x0) * m.n).floor())) / (m.n + 1.)); } } for m in &p.murets { if dans(x, z, (m.x0, m.x1), (m.z0, m.z1)) { h = h.max(m.h0 + (m.h1 - m.h0) * (x - m.x0) / (m.x1 - m.x0)); } }
    for p in &PYRS { let k = ((p.x - (x - p.cx).abs()) / (p.x - p.tx)).min((p.z - (z - p.cz).abs()) / (p.z - p.tz)); if k > 0. { h = h.max(k.min(1.) * p.h); } } for v in &VOLCANS { let d = (x - v.x).hypot_(z - v.z); if d < v.r { h = h.max(v.h * ((v.r - d) / (v.r - v.t)).min(1.)); } }
    for b in &BOSSES { if dans(x, z, (b.x0, b.x1), (b.z0, b.z1)) { let c = 1f64.min((z - b.z0) / 1.4).min((b.z1 - z) / 1.4); h = h.max(b.h * 0.5 * (1. - libm::cos((x - b.x0) / (b.x1 - b.x0) * b.n * 2. * std::f64::consts::PI)) * c * c * (3. - 2. * c)); } } h
}
/// une courbe sous ce point : direction vers son bord, et laquelle
#[derive(Clone, Copy, Debug)] pub struct Courbe { pub vers: V, pub bowl: bool, i: usize }
pub fn courbe(x: f64, z: f64) -> Option<Courbe> {
    let p = plan(); for (i, q) in p.quarters.iter().enumerate() { if q.dedans(x, z) { let d = q.avance(x, z); if d > 0. && d < q.d { return Some(Courbe { vers: if q.ax == Axe::X { V(q.s, 0., 0.) } else { V(0., 0., q.s) }, bowl: false, i }); } } }
    for (i, b) in p.bowls.iter().enumerate() { let d = b.creux(x, z); if d > 0. && d < b.d { return Some(Courbe { vers: V(x - borne(x, b.ax, b.bx), 0., z - b.z).unit(), bowl: true, i }); } } None
}
impl Courbe { /// ce point a-t-il franchi le bord ?
    pub fn hors(&self, x: f64, z: f64) -> bool { let p = plan(); if self.bowl { p.bowls[self.i].creux(x, z) <= 0. } else { let q = &p.quarters[self.i]; q.avance(x, z) >= q.d } } }
pub fn normale(x: f64, z: f64) -> V { const E: f64 = 0.04; let m = if courbe(x, z).is_some() { 4.6 } else { 1.2 }; let g = |a: f64, b: f64| { let v = (a - b) / (2. * E); if v.abs() > m { 0. } else { v } }; V(-g(haut(x + E, z), haut(x - E, z)), 1., -g(haut(x, z + E), haut(x, z - E))).unit() }
/// douze directions, à plat
pub const DIRS: [(f64, f64); 12] = { const C: f64 = 0.8660254037844387; [(1., 0.), (C, 0.5), (0.5, C), (0., 1.), (-0.5, C), (-C, 0.5), (-1., 0.), (-C, -0.5), (-0.5, -C), (0., -1.), (0.5, -C), (C, -0.5)] };
/// Que touche un corps de rayon `r` en `p`, qui va vers `v` ? La direction de l'obstacle, à plat
pub fn obstacle(p: V, v: V, r: f64) -> Option<V> {
    let (x, y, z) = (p.0, p.1, p.2); let mut o = (0., 0.); let mut n = 0;
    if courbe(x, z).is_none() { for (a, b) in DIRS { if a * v.0 + b * v.2 > 1e-12 { let mut h = haut(x, z); for i in 1..5 { let t = r * i as f64 / 4.; let k = haut(x + a * t, z + b * t); if k - h > 0.12 && k > y + 0.16 { o.0 += a; o.1 += b; n += 1; break; } h = k; } } } }
    for s in &plan().barres { let (dx, dz) = (s.b.0 - s.a.0, s.b.1 - s.a.1); let t = b01(((x - s.a.0) * dx + (z - s.a.1) * dz) / (dx * dx + dz * dz)); let (a, b) = (s.a.0 + dx * t - x, s.a.1 + dz * t - z); let d = a.hypot_(b); let (bas, ht) = (mel(s.bas.0, s.bas.1, t), mel(s.haut.0, s.haut.1, t)); if d < if s.plein { 0.3 } else { 0.2 } && d > 1e-4 && y < ht - 0.1 && y + 1.45 > bas && a * v.0 + b * v.2 > 0. { o.0 += a / d; o.1 += b / d; n += 1; } }
    for c in &ILOTS { let (a, b) = (c.x - x, c.z - z); let d = a.hypot_(b); if d < c.r + r - 0.05 && d > 1e-4 && a * v.0 + b * v.2 > 0. { o.0 += a / d; o.1 += b / d; n += 1; } } if x.abs() >= LIM.0 && x * v.0 > 0. { o.0 += x.signum() * 3.; n += 1; } if z.abs() >= LIM.1 && z * v.2 > 0. { o.1 += z.signum() * 3.; n += 1; }
    let l = o.0.hypot_(o.1); if n == 0 || l < 1e-3 { None } else { Some(V(o.0 / l, 0., o.1 / l)) }
}
pub struct Parc; impl Sol for Parc { fn haut(&self, x: f64, z: f64) -> f64 { haut(x, z) } fn normale(&self, x: f64, z: f64) -> V { normale(x, z) } }
