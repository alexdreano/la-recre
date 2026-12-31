//! Le plan du flipper : tout ce que la bille touche, sans aucun dessin. x : vers la droite, y : vers le fond, h : hauteur.
use libm::{cos, hypot, sin}; use std::f64::consts::PI; use vivant::*;
/// rayon de la bille, pente, vitesse maximale
pub const RB: f64 = 0.27; pub const G: f64 = 15.5; pub const VMAX: f64 = 35.;
/// là où la bille attend le lanceur, dans le couloir de droite
pub const DEPART: (f64, f64) = (5.55, 1.27);
/// le haut arrondi : centre et rayon ; les deux bords
pub const ARCHE: (f64, f64, f64) = (0.45, 12.4, 5.45); pub const GAUCHE: f64 = -5.; pub const DROITE: f64 = 5.9;
pub const LETTRES: [(f64, f64); 4] = [(-1.95, 15.35), (-0.65, 15.35), (0.65, 15.35), (1.95, 15.35)];
/// le manège, puis deux chapiteaux : centre et rayon
pub const BUMPERS: [(f64, f64, f64); 3] = [(0., 11.5, 0.88), (-1.5, 13.3, 0.6), (1.5, 13.3, 0.6)];
pub struct Batteur { pub x: f64, pub y: f64, pub l: f64, pub r0: f64, pub r1: f64, pub bas: f64, pub haut: f64, pub monte: f64, pub descend: f64 }
pub const BATTEUR: Batteur = Batteur { x: 2., y: 2.5, l: 1.72, r0: 0.26, r1: 0.15, bas: -0.5, haut: 0.52, monte: 19., descend: 11. };
/// l'entrée des montagnes russes, celle de la grande roue
pub const RAMPE: (f64, f64) = (-3.02, 9.5); pub const GARE: (f64, f64) = (3.02, 9.5);
pub const TRAMPO: [(f64, f64); 2] = [(-4.62, 3.2), (4.62, 3.2)];
pub struct Roue { pub x: f64, pub y: f64, pub h: f64, pub r: f64, pub penche: f64, pub nb: usize }
pub const ROUE: Roue = Roue { x: 1.9, y: 19.7, h: 3.35, r: 2.35, penche: 0.3, nb: 8 };
/// du plan du flipper vers la scène
pub fn vers(x: f64, y: f64, h: f64) -> V { V(x, h, -y) }

#[derive(Clone, Copy, PartialEq, Debug)] pub enum Nom { Bois, Borne, Fronde }
/// une paroi : un trait à bouts ronds. `sens` : ne bloque que dans cette direction ; `cote` : −1 à gauche, 1 à droite
#[derive(Clone, Copy, Debug)] pub struct Trait { pub a: (f64, f64), pub b: (f64, f64), pub r: f64, pub e: f64, pub nom: Nom, pub sens: Option<(f64, f64)>, pub cote: f64 }
pub fn parois() -> Vec<Trait> {
    let t = |a, b, r, e, nom| Trait { a, b, r, e, nom, sens: None, cote: 0. };
    // plus bas que ce bout de cloison, le couloir est infranchissable par construction (voir physique.rs) ; puis le clapet : on sort du couloir, on n'y revient pas ; et le piston
    let mut l = vec![t((5.1, 11.), (5.1, 12.), 0.1, 0.42, Nom::Bois), Trait { sens: Some((-0.67, 0.74)), ..t((5.1, 12.), (5.98, 12.8), 0.06, 0.3, Nom::Bois) }, t((5.1, 0.85), (6., 0.85), 0.15, 0., Nom::Bois)];
    let mut deux = |a: (f64, f64), b: (f64, f64), r, e, nom| for s in [-1., 1.] { l.push(Trait { cote: s, ..t((a.0 * s, a.1), (b.0 * s, b.1), r, e, nom) }); };
    deux((4.25, 5.2), (4.25, 3.9), 0.1, 0.3, Nom::Bois); deux((4.25, 3.9), (2.2, 2.78), 0.1, 0.15, Nom::Bois); // guides
    deux((3.2, 5.9), (3.2, 4.53), 0.15, 0.42, Nom::Bois); deux((3.2, 4.53), (2.25, 4.), 0.15, 0.42, Nom::Bois); deux((3.2, 5.9), (2.25, 4.), 0.15, 0.42, Nom::Fronde);
    deux((4.75, 6.95), (4.25, 6.4), 0.1, 0.42, Nom::Bois); deux((4.78, 7.), (4.78, 9.45), 0.15, 0.42, Nom::Bois); deux((4.78, 9.45), (5.05, 10.), 0.15, 0.42, Nom::Bois); // stands
    deux((3.6, 9.5), (3.78, 11.6), 0.1, 0.42, Nom::Bois); deux((2.44, 9.5), (2.56, 11.6), 0.1, 0.42, Nom::Bois); deux((3.78, 11.6), (3.15, 12.1), 0.1, 0.42, Nom::Bois); deux((2.56, 11.6), (3.15, 12.1), 0.1, 0.42, Nom::Bois); // poches
    for x in [-2.6, -1.3, 0., 1.3, 2.6] { l.push(t((x, 15.), (x, 15.75), 0.1, 0.5, Nom::Borne)); } l
}
/// les stands : trois canards à gauche (0 à 2), trois piles de boîtes à droite (3 à 5)
pub const CIBLES: [(f64, f64); 6] = [(-4.72, 7.55), (-4.72, 8.25), (-4.72, 8.95), (4.72, 7.55), (4.72, 8.25), (4.72, 8.95)];
pub fn cible(i: usize) -> Trait { let (x, y) = CIBLES[i]; let s = x.signum(); Trait { a: (4.66 * s, y - 0.22), b: (4.66 * s, y + 0.22), r: 0.11, e: 0.55, nom: Nom::Bois, sens: None, cote: s } }

/// les montagnes russes : une courbe lisse dans l'espace (x, y, h), en points régulièrement espacés
pub struct Rail { pub pts: Vec<[f64; 3]>, pub pas: f64, pub long: f64 }
impl Rail {
    pub fn nouveau() -> Rail {
        let mut p: Vec<[f64; 3]> = vec![[-3.02, 9.9, 0.28], [-3.08, 10.8, 0.5], [-3.35, 12., 1.15], [-4., 13.6, 1.95], [-4.75, 15.2, 2.5], [-5.1, 16.7, 2.75], [-4.75, 18., 2.4], [-3.7, 18.55, 1.9]]; let (bx, by, bh, br) = (-2.55, 18.75, 1.75, 1.25);
        for i in 0..13 { let u = i as f64 / 12.; let a = u * 2. * PI; p.push([bx + sin(a) * br + (u - 0.5) * 0.7, by + (u - 0.5) * -0.5, bh + (1. - cos(a)) * br]); }
        p.extend([[-1., 18.45, 2.], [0.6, 18.3, 2.3], [2.4, 18.15, 2.1], [4.1, 17.6, 2.35], [5.35, 16.3, 2.6], [5.75, 14.6, 2.3], [5.7, 12.8, 1.7], [5.9, 11., 1.7], [5.95, 9.2, 1.4], [5.75, 7.7, 1.05], [5.05, 6.65, 0.8], [4.15, 6., 0.5], [3.72, 5.3, 0.27]]);
        let f = |a: f64, b: f64, c: f64, d: f64, t: f64| 0.5 * (2. * b + (c - a) * t + (2. * a - 5. * b + 4. * c - d) * t * t + (3. * b - a - 3. * c + d) * t * t * t); let n = p.len(); let pas = 0.12; let mut brut = vec![];
        for i in 0..n - 1 { let (a, b, c, d) = (p[i.saturating_sub(1)], p[i], p[i + 1], p[(i + 2).min(n - 1)]); for k in 0..24 { brut.push(std::array::from_fn::<f64, 3, _>(|j| f(a[j], b[j], c[j], d[j], k as f64 / 24.))); } } brut.push(p[n - 1]);
        let mut pts = vec![brut[0]]; let mut reste = 0.; for w in brut.windows(2) { let (a, b) = (w[0], w[1]); let d = hypot(hypot(b[0] - a[0], b[1] - a[1]), b[2] - a[2]); let mut s = pas - reste; while s <= d { pts.push(std::array::from_fn(|j| a[j] + (b[j] - a[j]) * s / d)); s += pas; } reste = d - (s - pas); }
        let long = (pts.len() - 1) as f64 * pas; Rail { pts, pas, long }
    }
    pub fn sur(&self, s: f64) -> [f64; 3] { let k = borne(s / self.pas, 0., self.pts.len() as f64 - 1.001); let i = k as usize; let t = k - i as f64; let (a, b) = (self.pts[i], self.pts[i + 1]); std::array::from_fn(|n| a[n] + (b[n] - a[n]) * t) }
}
