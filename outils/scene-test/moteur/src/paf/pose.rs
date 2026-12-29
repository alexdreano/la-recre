//! Les gestes : ce que le corps veut faire à chaque instant, sans rien savoir du dessin. Une posture est une liste de nombres ; un coup est une suite de postures datées autour de l'instant du contact.
use super::{bete::Visage, regles::Coup, squelette::*, volumes::*};
use crate::geo::*;

/// une posture. Places comptées depuis les pieds du joueur, lui regardant vers +z, sa gauche vers +x
#[derive(Clone, Copy)] pub struct Posture(pub [f64; N]);
pub const N: usize = 42;
/// centre du tamis, paume, axe de la raquette ; torsion, avant, côté du buste ; torsion et bascule du bassin ; déplacement, abaissement, saut ; main gauche, sa paume, son poing ; pieds gauche et droit ; visage
pub const C: usize = 0; pub const PA: usize = 3; pub const AX: usize = 6; pub const TY: usize = 9; pub const TP: usize = 10; pub const TR: usize = 11; pub const BY: usize = 12; pub const BP: usize = 13; pub const X: usize = 14; pub const Z: usize = 15; pub const B: usize = 16; pub const H: usize = 17;
pub const GP: usize = 18; pub const GN: usize = 21; pub const GC: usize = 24; pub const FG: usize = 25; pub const FD: usize = 27; pub const PAUP: usize = 29; pub const PENCHE: usize = 30; pub const PLISSE: usize = 31; pub const BOUCHE: usize = 32; pub const SOURIRE: usize = 33; pub const LARGE: usize = 34; pub const RIRE: usize = 35; pub const SOURCIL: usize = 36; pub const FRONCE: usize = 37; pub const TZ: usize = 38; pub const TN: usize = 39; pub const OREILLE: usize = 40; pub const PUPILLE: usize = 41;
impl Posture {
    pub fn v(&self, i: usize) -> V { V(self.0[i], self.0[i + 1], self.0[i + 2]) }
    pub fn met(mut self, i: usize, v: V) -> Self { self.0[i] = v.0; self.0[i + 1] = v.1; self.0[i + 2] = v.2; self }
    pub fn un(mut self, i: usize, v: f64) -> Self { self.0[i] = v; self }
    pub fn plus(mut self, i: usize, v: f64) -> Self { self.0[i] += v; self }
    pub fn raq(self, c: V, paume: V, axe: V) -> Self { self.met(C, c).met(PA, paume).met(AX, axe) }
    /// torsion, avant et côté du buste ; torsion du bassin ; abaissement
    pub fn buste(self, ty: f64, tp: f64, tr: f64, by: f64, b: f64) -> Self { self.un(TY, ty).un(TP, tp).un(TR, tr).un(BY, by).un(B, b) }
    pub fn gauche(self, p: V, n: V, poing: f64) -> Self { self.met(GP, p).met(GN, n).un(GC, poing) }
    pub fn pieds(self, g: (f64, f64), d: (f64, f64)) -> Self { self.un(FG, g.0).un(FG + 1, g.1).un(FD, d.0).un(FD + 1, d.1) }
    /// paupières, colère (+) ou tristesse (−), joues ; bouche ouverte, sourire, largeur ; sourcils levés
    pub fn mine(self, p: f64, a: f64, j: f64, bo: f64, so: f64, la: f64, so2: f64) -> Self { self.un(PAUP, p).un(PENCHE, a).un(FRONCE, a).un(PLISSE, j).un(BOUCHE, bo).un(SOURIRE, so).un(LARGE, la).un(SOURCIL, so2) }
    pub fn vers(&self, b: &Posture, t: f64) -> Posture { Posture(std::array::from_fn(|i| mel(self.0[i], b.0[i], t))) }
    /// la raquette, une fois la paume et l'axe remis d'équerre
    pub fn raquette(&self) -> Raquette { let y = self.v(AX).unit(); let n = self.v(PA).le_long(y).unit(); Raquette { p: self.v(C) - y * LONG_RAQUETTE, y, n } }
    pub fn poser_raquette(self, r: &Raquette) -> Self { self.raq(r.centre(), r.n, r.y) }
    pub fn visage(&self, cligne: f64, regard: [f64; 2]) -> Visage { let g = |i: usize| self.0[i]; let p = b01(g(PAUP).max(cligne)); Visage { paupieres: [p; 2], penche: g(PENCHE), plisse: b01(g(PLISSE)), regard, pupille: g(PUPILLE), bouche: b01(g(BOUCHE)), sourire: g(SOURIRE), large: g(LARGE), rire: b01(g(RIRE)) } }
}
/// la main droite qui tient cette raquette : poignet et orientation. Le manche passe en biais dans la paume, comme pour serrer un marteau
pub fn main_sur(r: &Raquette, g: &Gabarit) -> Rep { const T: f64 = 0.64; const D: f64 = 0.768; let n = r.n; let q = n.croix(r.y); let y = r.y * D + q * T; let pouce = r.y * T - q * D; let x = -pouce; Rep { r: Rot(x, y, x.croix(y)), p: r.p - n * 0.043 - y * (g.paume * 0.8) } }

pub fn garde() -> Posture {
    Posture([0.; N]).raq(V(-0.03, 0.78, 0.49), V(1., 0., -0.3), V(0.36, 0.72, 0.36)).buste(-0.12, 0.2, 0., -0.05, 0.062).un(BP, 0.12).gauche(V(0.1, 0.55, 0.36), V(-1., 0.1, 0.2), 0.45).pieds((0.165, 0.02), (-0.165, 0.0)).mine(0.05, 0.18, 0.05, 0., 0.45, 1., 0.).un(PUPILLE, 1.)
}
fn suite(l: &[(f64, Posture)], vif: Option<(usize, V)>, t: f64) -> Posture {
    let n = l.len(); if t <= l[0].0 { return l[0].1; } if t >= l[n - 1].0 { return l[n - 1].1; } let i = (0..n - 1).find(|i| t < l[i + 1].0).unwrap(); let h = l[i + 1].0 - l[i].0; let u = (t - l[i].0) / h; let (u2, u3) = (u * u, u * u * u);
    let pente = |k: usize, c: usize| -> f64 { if let Some((j, v)) = vif { if k == j && c < 3 { return [v.0, v.1, v.2][c]; } } if k == 0 || k == n - 1 { return 0.; } let (a, b) = ((l[k].1.0[c] - l[k - 1].1.0[c]) / (l[k].0 - l[k - 1].0), (l[k + 1].1.0[c] - l[k].1.0[c]) / (l[k + 1].0 - l[k].0)); if a * b <= 0. { 0. } else { 2. * a * b / (a + b) } };
    Posture(std::array::from_fn(|c| { let (a, b) = (l[i].1.0[c], l[i + 1].1.0[c]); (2. * u3 - 3. * u2 + 1.) * a + (u3 - 2. * u2 + u) * h * pente(i, c) + (3. * u2 - 2. * u3) * b + (u3 - u2) * h * pente(i + 1, c) }))
}
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Geste { CoupDroit, Revers, VoleeDroite, VoleeRevers, LobDroit, LobRevers, Smash, Haut, Service }
/// le geste qui convient à ce coup et à cette balle
pub fn geste(coup: Coup, b: V) -> Geste { let d = b.0 < 0.06; match coup { Coup::Service => Geste::Service, Coup::Smash => Geste::Smash, _ if b.1 > 1.38 => Geste::Haut, Coup::Lob => if d { Geste::LobDroit } else { Geste::LobRevers }, Coup::Volee => if d { Geste::VoleeDroite } else { Geste::VoleeRevers }, _ => if d { Geste::CoupDroit } else { Geste::Revers } } }
/// la durée de l'accompagnement après la frappe
pub fn suite_de(g: Geste) -> f64 { match g { Geste::Smash | Geste::Haut => 0.62, Geste::VoleeDroite | Geste::VoleeRevers => 0.36, _ => 0.52 } }

/// un coup complet, à `t` secondes du contact (négatif : avant). `b` : la balle à cet instant ; `rb` son rayon
pub fn frappe(g: Geste, b: V, rb: f64, t: f64, ga: &Gabarit) -> Posture {
    use Geste::*; let droit = matches!(g, CoupDroit | VoleeDroite | LobDroit | Service); let haut = matches!(g, Smash | Haut); let s = if droit || haut { -1. } else { 1. }; let ga0 = garde();
    // le corps se range à bonne distance de la balle
    let (pres, loin) = if haut { (0.38, 0.5) } else if s < 0. { (0.74, 0.88) } else { (0.5, 0.6) }; let x0 = b.0 - s * borne(b.0 * s, pres, loin); let z0 = b.2 - borne(b.2, if s < 0. { 0.12 } else { 0.5 }, if s < 0. { 0.42 } else { 0.58 }); let bas = doux(0.75, 0.25, b.1); let c = |v: V| v + V(x0, 0., z0);
    let devant = match g { Smash => V(0.05, -0.42, 1.), Haut => V(0.02, 0.08, 1.), LobDroit | LobRevers => V(-0.05 * s, 0.85, 0.8), VoleeDroite | VoleeRevers => V(-0.08 * s, 0.12, 1.), Service => V(0.08, 0.3, 1.), _ => V(-0.12 * s, 0.2, 1.) }.unit(); let paume = |n: V| if s < 0. { n } else { -n };
    let touche = b - devant * (rb + EPAIS); let rel = touche - V(x0, 0., z0); let place = |p: Posture, k: f64| p.un(X, x0 * k).un(Z, z0 * k);
    // en revers, la main passe sous le menton : la raquette se redresse d'autant
    let axe = |dy: f64| { if s > 0. { return V(0.62, borne((touche.1 - 0.56) / 0.425, -0.7, 0.92) + 0.3 * dy.min(0.2), 0.12).le_long(devant).unit(); } let e = V(-0.08 * -s.signum() * -1. + x0, 0.72 - 0.1 * bas, z0); let u = (touche - e).unit(); (u + V(0.35 * s, dy, 0.)).le_long(devant).unit() };
    let sol = |y: f64| y.max(0.24);
    let impact; let mut l: Vec<(f64, Posture)>; let vite;
    match g {
        CoupDroit | LobDroit | Service => {
            let lob = g != CoupDroit; let sert = g == Service; let y = rel.1; let creux = 0.05 + 0.12 * bas + if lob { 0.03 } else { 0. };
            let p1 = place(ga0, 0.35).raq(c(V(-0.62, sol(if lob { y * 0.5 + 0.12 } else { y * 0.55 + 0.42 }), -0.22)), V(-0.75, 0.05, 0.65), V(-0.72, if lob { 0.0 } else { 0.5 }, -0.55)).buste(-0.75, 0.16, 0.05, -0.45, creux).gauche(c(V(0.16, 0.72, 0.38)), V(-0.4, -0.6, 0.6), 0.1).pieds((0.13, 0.13), (-0.17, -0.1)).mine(0.0, 0.35, 0., 0.0, 0.2, 0.85, 0.25);
            let p2 = place(ga0, 0.8).raq(c(V(rel.0 * 0.92 - 0.06, sol(mel(y - 0.1, 0.3, if lob { 0.6 } else { 0.15 })), rel.2 - 0.34)), V(-0.35, 0.05, 0.95), V(-0.9, if sert { 0.2 } else if lob { -0.45 } else { -0.05 }, -0.3)).buste(-0.4, 0.2 + 0.2 * bas, 0.1, -0.2, creux + 0.02).gauche(c(V(0.27, 0.66, 0.3)), V(-0.2, -0.8, 0.4), 0.15).pieds((0.12, 0.17), (-0.17, -0.1)).mine(0.1, 0.6, 0.1, 0.1, 0.1, 0.8, -0.1);
            let ti = place(ga0, 1.).raq(touche, paume(devant), axe(if sert { 0.4 } else if lob { mel(-0.35, 0.7, doux(0.78, 0.96, touche.1)) } else { mel(-0.05, 0.25, doux(0.9, 1.3, touche.1)) })).buste(0.2, 0.2 + 0.25 * bas, 0.12, 0.12, creux).gauche(c(V(0.34, 0.6, 0.12)), V(0., -0.9, 0.3), 0.3).pieds((0.12, 0.18), (-0.17, -0.1)).mine(0.05, 0.7, 0.2, 0.55, 0.3, 0.9, 0.1);
            let p4 = if lob { place(ga0, 0.7).raq(c(V(-0.18, 1.2, 0.56)), V(0.25, 0.85, 0.3), V(-0.12, 0.75, 0.5)).buste(0.4, -0.02, 0.05, 0.25, 0.02) } else { place(ga0, 0.7).raq(c(V(0.3, 0.98, 0.5)), V(0.75, -0.1, 0.45), V(0.6, 0.62, 0.35)).buste(0.75, 0.16, -0.05, 0.4, 0.05) }.gauche(c(V(0.38, 0.62, -0.02)), V(0., -0.8, -0.3), 0.3).pieds((0.12, 0.17), (-0.16, -0.05)).mine(0., 0.2, 0.3, 0.3, 0.7, 1., 0.35);
            vite = devant * if lob { 3.6 } else { 5. }; impact = 2; l = vec![(-0.3, p1), (-0.09, p2), (0., ti), (0.17, p4), (suite_de(g), ga0)];
        }
        Revers | LobRevers => {
            let lob = g == LobRevers; let y = rel.1; let creux = 0.05 + 0.12 * bas;
            let p1 = place(ga0, 0.35).raq(c(V(0.56, sol(if lob { 0.4 } else { y * 0.5 + 0.45 }), 0.02)), V(-0.35, 0., -0.9), V(0.72, if lob { -0.1 } else { 0.55 }, -0.2)).buste(0.85, 0.16, -0.05, 0.5, creux).gauche(c(V(0.42, sol(if lob { 0.42 } else { y * 0.4 + 0.33 }), 0.17)), V(-0.7, 0., -0.5), 0.6).pieds((0.17, -0.1), (-0.12, 0.13)).mine(0., 0.35, 0., 0., 0.2, 0.85, 0.25);
            let p2 = place(ga0, 0.8).raq(c(V(rel.0 * 0.92 + 0.02, sol(mel(y - 0.08, 0.3, if lob { 0.6 } else { 0.15 })), rel.2 - 0.28)), V(0., 0.05, -1.), V(0.92, if lob { -0.45 } else { 0.05 }, -0.05)).buste(0.65, 0.2 + 0.2 * bas, -0.1, 0.35, creux + 0.02).gauche(c(V(0.42, 0.5, 0.05)), V(-0.3, -0.7, 0.), 0.3).pieds((0.17, -0.1), (-0.11, 0.17)).mine(0.1, 0.6, 0.1, 0.1, 0.1, 0.8, -0.1);
            let ti = place(ga0, 1.).raq(touche, paume(devant), axe(if lob { mel(-0.35, 0.35, doux(0.7, 1.15, touche.1)) } else { mel(-0.05, 0.25, doux(0.9, 1.3, touche.1)) })).buste(0.6, 0.2 + 0.25 * bas, -0.1, 0.3, creux).gauche(c(V(0.4, 0.56, -0.14)), V(0., -0.8, -0.3), 0.3).pieds((0.17, -0.1), (-0.11, 0.18)).mine(0.05, 0.7, 0.2, 0.55, 0.3, 0.9, 0.1);
            let p4 = if lob { place(ga0, 0.7).raq(c(V(0.05, 1.2, 0.58)), V(-0.1, -0.85, -0.35), V(0.2, 0.75, 0.5)).buste(-0.1, -0.02, 0., 0., 0.02) } else { place(ga0, 0.7).raq(c(V(-0.52, 0.95, 0.42)), V(0.25, 0.1, -0.9), V(-0.55, 0.65, 0.3)).buste(-0.45, 0.14, 0.05, -0.15, 0.05) }.gauche(c(V(0.4, 0.55, -0.18)), V(0., -0.8, -0.3), 0.3).pieds((0.16, -0.05), (-0.12, 0.17)).mine(0., 0.2, 0.3, 0.3, 0.7, 1., 0.35);
            vite = devant * if lob { 3.6 } else { 5. }; impact = 2; l = vec![(-0.3, p1), (-0.09, p2), (0., ti), (0.17, p4), (suite_de(g), ga0)];
        }
        VoleeDroite | VoleeRevers => {
            let creux = 0.08 + 0.1 * bas; let av = |d: f64| touche - devant * d; let y = (axe(0.55) + V(0., 0., 0.12)).le_long(devant).unit();
            let ma = |z: f64| c(if s < 0. { V(0.26, 0.66, 0.3 + z) } else { V(0.42, 0.5, 0.06 - z) });
            let p1 = place(ga0, 0.5).raq(av(0.27) + V(0., 0.07, 0.), paume(devant + V(0.25 * s, 0., 0.)), y).buste(if s < 0. { -0.32 } else { 0.75 }, 0.22, 0.04 * s, 0.25 * s, creux).gauche(ma(0.), V(-0.3, -0.7, 0.4), 0.2).pieds((0.18, 0.02), (-0.18, 0.02)).mine(0., 0.5, 0., 0., 0.1, 0.7, 0.3);
            let ti = place(ga0, 1.).raq(touche, paume(devant), y).buste(if s < 0. { -0.1 } else { 0.6 }, 0.26, 0.06 * s, if s < 0. { -0.05 } else { 0.25 }, creux + 0.01).gauche(ma(0.06), V(-0.3, -0.7, 0.4), 0.3).pieds(if s < 0. { ((0.15, 0.16), (-0.18, -0.04)) } else { ((0.18, -0.04), (-0.15, 0.16)) }.0, if s < 0. { (-0.18, -0.04) } else { (-0.15, 0.16) }).mine(0.05, 0.7, 0.2, 0.35, 0.3, 0.7, 0.);
            let p3 = place(ga0, 0.8).raq(touche + devant * 0.15 - V(0., 0.04, 0.), paume(devant), y).buste(if s < 0. { 0. } else { 0.4 }, 0.28, 0.05 * s, 0., creux).gauche(ma(0.06), V(-0.3, -0.7, 0.4), 0.3).pieds((0.16, 0.1), (-0.17, 0.02)).mine(0., 0.3, 0.3, 0.2, 0.7, 0.9, 0.2);
            vite = devant * 2.4; impact = 1; l = vec![(-0.16, p1), (0., ti), (0.09, p3), (suite_de(g), ga0)];
        }
        Smash | Haut => {
            let fort = g == Smash; let sa = (b.1 - 1.36).max(if fort { 0.14 } else { 0. }); let h = |p: Posture, k: f64| p.un(H, sa * k); let y = (V(0.02, 0.96, 0.2)).le_long(devant).unit();
            // armé : tamis haut derrière l'épaule, main gauche qui montre la balle ; puis boucle dans le dos, détente, et la raquette finit près du genou opposé
            let p1 = place(ga0, 0.35).raq(c(V(-0.66, 1.06, -0.2)), V(-0.8, 0.1, 0.5), V(-0.45, 0.85, -0.25)).buste(-0.8, -0.12, 0.12, -0.5, 0.1).gauche(c(V(0.24, 1.0, 0.4)), V(-0.2, 0.3, 0.9), 0.).pieds((0.13, 0.13), (-0.16, -0.12)).mine(0., 0.2, 0., 0.15, 0.3, 0.7, 0.6);
            let p2 = h(place(ga0, 0.75).raq(c(V(-0.62, 1.12 + sa * 0.55, -0.3)), V(-0.35, 0.55, 0.8), V(-0.25, 0.25, -0.9)).buste(-0.55, -0.2, 0.15, -0.35, 0.02).gauche(c(V(0.32, 0.98 + sa * 0.55, 0.3)), V(-0.2, 0.2, 0.9), 0.1), 0.6).pieds((0.12, 0.08), (-0.14, -0.14)).mine(0.05, 0.8, 0.1, 0.35, 0., 0.7, 0.);
            let ti = h(place(ga0, 1.).raq(touche, devant, y).buste(0.28, 0.12, 0.16, 0.15, -0.015).gauche(c(V(0.34, 0.72 + sa, 0.16)), V(0., -0.8, 0.3), 0.7), 1.).pieds((0.11, 0.02), (-0.13, -0.16)).mine(0.05, 1., 0.3, if fort { 1. } else { 0.5 }, 0.5, 1.05, -0.2);
            let p4 = h(place(ga0, 0.9).raq(c(V(0.02, 0.72 + sa * 0.75, 0.68)), V(0.25, -0.75, -0.2), V(0.12, -0.1, 0.9)).buste(0.5, 0.42, 0., 0.25, 0.02).gauche(c(V(0.4, 0.66 + sa * 0.7, 0.)), V(0., -0.8, 0.), 0.6), 0.72).pieds((0.13, 0.02), (-0.14, -0.05)).mine(0.05, 0.6, 0.3, 0.6, 0.6, 1., 0.);
            let p5 = place(ga0, 0.6).raq(c(V(0.3, 0.52, 0.52)), V(0.3, -0.7, -0.5), V(0.55, -0.12, 0.65)).buste(0.55, 0.36, 0., 0.25, 0.115).gauche(c(V(0.42, 0.58, -0.08)), V(0., -0.8, 0.), 0.4).pieds((0.17, 0.05), (-0.16, 0.04)).mine(0., 0.2, 0.4, 0.4, 1., 1.05, 0.3);
            vite = V(0.05, -0.15, 1.) * if fort { 7. } else { 4.5 }; impact = 2; l = vec![(-0.36, p1), (-0.12, p2), (0., ti), (0.12, p4), (0.32, p5), (suite_de(g), ga0)];
        }
    }
    // si le bras est trop court à l'instant du contact, c'est le corps qui s'avance
    for _ in 0..5 { let p = &mut l[impact].1; let e = epaule(p, ga, 0); let m = main_sur(&p.raquette(), ga).p; let d = m - e; let trop = d.long() - (ga.bras + ga.avant) * 0.965; if trop > 0. { let k = d.unit() * trop; p.0[X] += k.0; p.0[Z] += k.2; if k.1 > 0. { p.0[H] += k.1; } else { p.0[B] = (p.0[B] - k.1).min(0.19); } } }
    if haut { let k = l[impact].1.0[H]; for (i, q) in [(1, 0.6), (3, 0.72)] { l[i].1.0[H] = k * q; } }
    suite(&l, Some((impact, vite)), t)
}
/// l'épaule d'une posture (0 : droite), sans construire tout le squelette
pub fn epaule(p: &Posture, g: &Gabarit, k: usize) -> V { let t = tronc(p, g); t[POITRINE] * (V(g.epaule[0] * [-1., 1.][k], g.epaule[1] - g.poitrine, g.epaule[2])) }
/// bassin, ventre, poitrine, dans le repère des pieds
pub fn tronc(p: &Posture, g: &Gabarit) -> [Rep; 3] {
    let q = |i: usize| p.0[i]; let b = Rep { r: Rot::y(q(BY)) * Rot::x(q(BP)), p: V(q(X), g.bassin - q(B) + q(H), q(Z) - q(BP) * 0.12) }; let t = |k: f64| Rot::y(q(TY) * k) * Rot::x((q(TP) - q(BP) * 0.5) * k) * Rot::z(q(TR) * k);
    let v = b * Rep { r: t(0.45), p: V(0., g.ventre - g.bassin, 0.) }; [b, v, v * Rep { r: t(0.55), p: V(0., g.poitrine - g.ventre, 0.) }]
}

/// l'attente de la balle, puis tout ce qui n'est pas un coup
pub fn attente(t: f64, balle: Option<V>, eveil: f64) -> Posture {
    let s = libm::sin(t * 7.) * eveil; let mut p = garde().plus(B, 0.014 * s + 0.012 * eveil).plus(C + 1, -0.012 * s).plus(C, 0.012 * libm::sin(t * 2.3)).plus(TR, 0.02 * libm::sin(t * 3.5) * eveil); if let Some(b) = balle { let k = borne(b.0 * 0.12, -0.22, 0.22); p = p.plus(TY, k).plus(C, k * 0.35); } p
}
/// en main, avant le service : la balle rebondit sous la main gauche
pub fn avant_service(t: f64, m: V, b: V) -> Posture { let suit = b01((b.1 - 0.45) / 0.4); garde().raq(V(-0.52, 0.5, 0.2), V(-0.1, 0.2, 0.9), V(-0.55, -0.12, 0.6)).buste(0.12, 0.26, 0., 0.05, 0.05).gauche(V(m.0, 0.66 + 0.16 * suit, m.2 - 0.06), V(0., -1., 0.), 0.15).pieds((0.13, 0.1), (-0.16, -0.05)).mine(0.12, 0.1, 0., 0., 0.4, 0.8, 0.1).plus(TN, 0.1).plus(TR, 0.02 * libm::sin(t * 2.)) }
/// un point gagné : sauts et bras en l'air. `k` : ce qu'il reste de joie
pub fn joie(t: f64, sorte: usize) -> Posture {
    let a = libm::sin(t * 9.).abs(); let g = garde().mine(0., -0.1, 0.8, 0.9, 1.1, 1.1, 0.8);
    match sorte % 3 {
        0 => g.raq(V(-0.44, 1.3 + a * 0.14, 0.12), V(0.3, 0., 0.9), V(-0.35, 0.9, 0.05)).buste(0.06 * libm::sin(t * 9.), -0.1, 0., 0., 0.06 * (1. - a)).un(BP, 0.).un(H, a * 0.2).gauche(V(0.42, 0.98 + a * 0.14, 0.12), V(0., 0.2, 1.), 1.).un(RIRE, 1.).un(PAUP, 1.),
        1 => { let q = libm::sin(t * 11.); g.raq(V(-0.5, 0.6, 0.4), V(0.3, 0.2, 0.9), V(-0.6, 0.35, 0.5)).buste(0.25 * q, 0.12, 0.1 * q, -0.3 * q, 0.075 + 0.02 * q).gauche(V(0.3, 0.62 + 0.1 * q, 0.34), V(-1., 0., 0.), 1.).un(TZ, 0.14 * q).un(RIRE, 0.).un(PAUP, 0.) }
        _ => { let p = doux(0.2, 0.45, t) * (1. - doux(0.9, 1.3, t)); g.raq(V(-0.5, 0.56, 0.3), V(0.2, 0., 0.9), V(-0.6, 0.2, 0.5)).buste(0.35 - 0.5 * p, 0.05, 0., 0.2, 0.05 + 0.06 * p).gauche(V(0.3 - 0.02 * p, 0.78 - 0.24 * p, 0.42 - 0.06 * p), V(-1., 0., 0.), 1.).un(BOUCHE, 0.7 * p).un(RIRE, p).un(PAUP, p).un(H, 0.) }
    }
}
/// un point perdu : épaules et oreilles qui tombent
pub fn peine(t: f64) -> Posture { let q = libm::sin(t * 2.2); garde().raq(V(-0.42, 0.33, 0.22), V(0.9, 0., 0.3), V(-0.32, -0.62, 0.42)).buste(0.05 * q, 0.42, 0., 0., 0.05).un(BP, 0.05).gauche(V(0.27, 0.43, 0.13), V(-0.9, 0., -0.2), 0.3).pieds((0.12, 0.), (-0.12, 0.)).mine(0.38, -0.8, 0., 0.05, -0.5, 0.7, 0.5).un(TN, 0.42).un(TZ, 0.1 * q).un(OREILLE, 1.) }
/// à l'accueil, chacun la sienne
pub fn pose_accueil(t: f64, sorte: usize) -> Posture {
    let r = libm::sin(t * 1.7); let g = garde().un(BP, 0.02).mine(0., -0.05, 0.25, 0.28 + 0.1 * r, 0.9, 1., 0.25).pieds((0.13, 0.02), (-0.14, -0.02));
    if sorte == 0 { let v = libm::sin(t * 6.) * doux(0.3, 0.7, libm::sin(t * 0.8)); g.raq(V(-0.42, 0.86 + 0.008 * r, 0.34), V(0.35, 0., 0.9), V(-0.22, 0.88, 0.2)).buste(0.12, 0., 0.03 * r, -0.05, 0.02).gauche(V(0.42 + 0.05 * v, 0.84, 0.2), V(0., 0.1, 1.), 0.).un(TZ, 0.07) }
    else { g.raq(V(-0.5, 0.42, 0.24), V(0.25, 0.1, 0.95), V(-0.45, -0.35, 0.35)).buste(-0.15, -0.02, -0.03 * r, 0.1, 0.02).gauche(V(0.27, 0.45, 0.07), V(-0.9, 0., -0.3), 1.).un(TZ, -0.08) }
}
