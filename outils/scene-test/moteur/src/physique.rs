//! Le noyau physique commun : un relief, des volumes simples, des chocs, des points reliés. Ni dessin, ni règle de jeu, ni moteur complet : la pile de Badaboum et les objets de Scritch ont le leur.
//! Seulement + − × ÷ √ : le même coup donne la même suite sur tous les appareils. Un jeu avance avec `horloge::Horloge`, jamais avec la durée de l'image.
use crate::geo::*;

/// ce que rend une surface : `rend`, part de la vitesse rendue ; `frotte`, freinage le long d'elle ; `sous`, vitesse en dessous de laquelle on ne rebondit plus (mètres par seconde)
#[derive(Clone, Copy, Debug, PartialEq)] pub struct Matiere { pub rend: f64, pub frotte: f64, pub sous: f64 }
/// un point touché : où, vers où la surface repousse, de combien on y était entré, à quelle vitesse on arrivait
#[derive(Clone, Copy, Debug)] pub struct Contact { pub ou: V, pub normale: V, pub fond: f64, pub force: f64 }

/// Un relief : sa hauteur partout. La pente se mesure autour du point ; un jeu qui la connaît exactement la donne lui-même
pub trait Sol {
    fn haut(&self, x: f64, z: f64) -> f64;
    fn normale(&self, x: f64, z: f64) -> V { const E: f64 = 0.02; V(self.haut(x - E, z) - self.haut(x + E, z), 2. * E, self.haut(x, z - E) - self.haut(x, z + E)).unit() }
    fn matiere(&self, _x: f64, _z: f64) -> Matiere { Matiere { rend: 0.35, frotte: 0.5, sous: 0.4 } }
}

/// Un volume simple. `Boite` : centre, demi-côtés, tournée comme son repère. `Cylindre` : debout, pied et hauteur
#[derive(Clone, Copy, Debug)] pub enum Volume { Sphere { c: V, r: f64 }, Capsule { a: V, b: V, r: f64 }, Boite { rep: Rep, demi: V }, Cylindre { pied: V, r: f64, h: f64 } }
/// le point d'un segment le plus près de `p`
pub fn sur_segment(p: V, a: V, b: V) -> V { let d = b - a; let l = d.dot(d); a + d * if l > 0. { b01((p - a).dot(d) / l) } else { 0. } }
fn autour(q: V, r: f64) -> (f64, V) { (q.long() - r, q.unit()) }
impl Volume {
    /// distance de `p` à la surface, négative dedans, et vers où en sortir au plus court
    pub fn ecart(&self, p: V) -> (f64, V) {
        match *self {
            Volume::Sphere { c, r } => autour(p - c, r), Volume::Capsule { a, b, r } => autour(p - sur_segment(p, a, b), r),
            Volume::Boite { rep, demi } => { let q = rep.r.inv() * (p - rep.p); let c = V(borne(q.0, -demi.0, demi.0), borne(q.1, -demi.1, demi.1), borne(q.2, -demi.2, demi.2)); let d = q - c; if d.long() > 1e-12 { return (d.long(), rep.r * d.unit()); }
                let l = [demi.0 - q.0.abs(), demi.1 - q.1.abs(), demi.2 - q.2.abs()]; let k = if l[0] <= l[1] && l[0] <= l[2] { 0 } else if l[1] <= l[2] { 1 } else { 2 }; let s = |v: f64| if v < 0. { -1. } else { 1. }; (-l[k], rep.r * [V(s(q.0), 0., 0.), V(0., s(q.1), 0.), V(0., 0., s(q.2))][k]) }
            Volume::Cylindre { pied, r, h } => { let q = p - pied; let c = V(q.0, 0., q.2); let l = c.long(); let cote = l - r; let bout = (q.1 - h).max(-q.1); let (u, v) = (if l > 1e-12 { c * (1. / l) } else { V(1., 0., 0.) }, V(0., if q.1 - h > -q.1 { 1. } else { -1. }, 0.));
                if cote > 0. && bout > 0. { let d = u * cote + v * bout; (d.long(), d.unit()) } else if cote > bout { (cote, u) } else { (bout, v) } }
        }
    }
}

/// Une bille : place du centre, vitesse, orientation. Elle roule sur le relief, saute quand il se dérobe, rebondit sur les volumes
#[derive(Clone, Copy, Debug)] pub struct Bille { pub p: V, pub v: V, pub r: f64, pub tour: Rot, pub au_sol: bool }
impl Bille {
    pub fn nouvelle(p: V, r: f64) -> Bille { Bille { p, v: NUL, r, tour: DROIT, au_sol: false } }
    /// Un pas. `g` : pesanteur ; `roule` : part de la vitesse perdue par seconde en roulant. Rend le plus fort des chocs
    pub fn pas(&mut self, dt: f64, g: f64, roule: f64, sol: &impl Sol, volumes: &[(Volume, Matiere)]) -> Option<Contact> {
        self.v.1 -= g * dt; let mut fort: Option<Contact> = None; let mut noter = |c: Contact| if fort.is_none_or(|f| c.force > f.force) { fort = Some(c); };
        // jamais plus d'un demi-rayon à la fois : rien ne se traverse
        let n = ((self.v.long() * dt) / (self.r * 0.5)).ceil().clamp(1., 64.); let h = dt / n; self.au_sol = false;
        for _ in 0..n as usize {
            self.p += self.v * h;
            for (q, m) in volumes { let (e, d) = q.ecart(self.p); if e < self.r { let c = Contact { ou: self.p - d * e, normale: d, fond: self.r - e, force: (-self.v.dot(d)).max(0.) }; self.choc(&c, m); if c.force > m.sous { noter(c); } } }
            let (x, z) = (self.p.0, self.p.2); let d = sol.normale(x, z); let e = (self.p.1 - sol.haut(x, z)) * d.1; if e < self.r { let m = sol.matiere(x, z); let c = Contact { ou: self.p - d * e, normale: d, fond: self.r - e, force: (-self.v.dot(d)).max(0.) }; self.choc(&c, &m); self.au_sol = true; if c.force > m.sous { noter(c); } }
        }
        if self.au_sol { self.v = self.v * (1. - roule * dt).max(0.); }
        // elle tourne comme elle avance ; une petite rotation, remise au net, sans sinus
        let w = V(self.v.2, 0., -self.v.0) * (dt / self.r); let t = self.tour; let f = |e: V| e + w.croix(e); self.tour = Rot(f(t.0), f(t.1), f(t.2)).net(); fort
    }
    fn choc(&mut self, c: &Contact, m: &Matiere) { self.p += c.normale * c.fond; let vn = self.v.dot(c.normale); if vn >= 0. { return; } let long = self.v - c.normale * vn; let rend = if -vn > m.sous { m.rend } else { 0. };
        // le frottement ne vaut qu'au choc : une bille posée roule
        let perd = if -vn > m.sous { (m.frotte * -vn * (1. + rend)).min(long.long()) } else { 0. }; self.v = long - long.unit() * perd + c.normale * (-vn * rend); }
}

/// Des points reliés par des longueurs fixes : une chute, une queue, une écharpe, une guirlande, un câble
#[derive(Clone, Debug, Default)] pub struct Fil { pub p: Vec<V>, pub avant: Vec<V>, /// rayon de chaque point, et son poids inverse : 0, il est tenu
    pub r: Vec<f64>, pub libre: Vec<f64>, /// (deux points, longueur, fermeté de 0 à 1)
    pub liens: Vec<(usize, usize, f64, f64)> }
impl Fil {
    /// une chaîne tenue par son premier point
    pub fn chaine(points: &[V], r: f64) -> Fil { let n = points.len(); Fil { p: points.to_vec(), avant: points.to_vec(), r: vec![r; n], libre: (0..n).map(|i| (i > 0) as u8 as f64).collect(), liens: (1..n).map(|i| (i - 1, i, (points[i] - points[i - 1]).long(), 1.)).collect() } }
    pub fn tenir(&mut self, i: usize, p: V) { self.p[i] = p; self.avant[i] = p; self.libre[i] = 0.; }
    /// Un pas. `force` : pesanteur et vent ; `garde` : part de l'élan gardée ; `tours` : plus il y en a, moins le fil s'étire ; `sortir` : où remettre un point de ce rayon s'il est entré dans quelque chose
    pub fn pas(&mut self, dt: f64, force: V, garde: f64, tours: usize, sortir: impl Fn(V, f64) -> V) {
        for i in 0..self.p.len() { if self.libre[i] == 0. { continue; } let v = (self.p[i] - self.avant[i]) * garde; self.avant[i] = self.p[i]; self.p[i] += v + force * (dt * dt); }
        for _ in 0..tours { for (a, b, l, k) in &self.liens { let (wa, wb) = (self.libre[*a], self.libre[*b]); if wa + wb == 0. { continue; } let d = self.p[*b] - self.p[*a]; let e = d.long(); if e < 1e-9 { continue; } let q = d * ((e - l) / e * k / (wa + wb)); self.p[*a] += q * wa; self.p[*b] = self.p[*b] - q * wb; }
            for i in 0..self.p.len() { if self.libre[i] > 0. { self.p[i] = sortir(self.p[i], self.r[i]); } } }
    }
}

#[cfg(test)] mod essais { use super::*;
    struct Creux; impl Sol for Creux { fn haut(&self, x: f64, z: f64) -> f64 { 0.05 * (x * x + z * z) } }
    struct Plat; impl Sol for Plat { fn haut(&self, _: f64, _: f64) -> f64 { 0. } }
    const DUR: Matiere = Matiere { rend: 0.6, frotte: 0.1, sous: 0.3 };
    #[test] fn sortir_mene_a_la_surface() { let l = [Volume::Sphere { c: V(1., 2., 3.), r: 0.7 }, Volume::Capsule { a: V(0., 0., 0.), b: V(1., 1., 0.), r: 0.3 }, Volume::Boite { rep: Rep { r: Rot::y(0.6) * Rot::x(0.3), p: V(0.5, 0., 0.) }, demi: V(1., 0.4, 0.6) }, Volume::Cylindre { pied: V(0., -1., 0.), r: 0.8, h: 2. }];
        let mut d = crate::horloge::De::nouveau(3); for q in l { for _ in 0..500 { let p = V(d.entre(-3., 3.), d.entre(-3., 4.), d.entre(-3., 4.)); let (e, n) = q.ecart(p); assert!((n.long() - 1.).abs() < 1e-9); let (reste, _) = q.ecart(p - n * e); assert!(reste.abs() < 1e-6, "{q:?} {p:?} {e} {reste}"); } } }
    #[test] fn la_bille_finit_au_creux() { let mut b = Bille::nouvelle(V(3., 2., -1.), 0.2); for _ in 0..240 * 60 { b.pas(1. / 240., 9.81, 0.6, &Creux, &[]); assert!(b.p.1 > Creux.haut(b.p.0, b.p.2)); } assert!(b.p.0.hypot(b.p.2) < 0.02 && b.v.long() < 0.02, "{b:?}"); }
    #[test] fn rien_ne_se_traverse() { let mur = [(Volume::Boite { rep: Rep { r: DROIT, p: V(3., 1., 0.) }, demi: V(0.05, 1., 4.) }, DUR)]; for v in [5., 20., 80.] { let mut b = Bille::nouvelle(V(0., 0.3, 0.), 0.2); b.v = V(v, 0., 0.4); let mut touche = false; for _ in 0..240 * 5 { touche |= b.pas(1. / 240., 9.81, 0.5, &Plat, &mur).is_some(); assert!(b.p.0 < 3. && b.p.1 >= 0.2 - 1e-9, "{v} {b:?}"); } assert!(touche); } }
    #[test] fn elle_roule_sans_glisser() { let mut b = Bille::nouvelle(V(0., 0.5, 0.), 0.5); b.v = V(1., 0., 0.); for _ in 0..240 { b.pas(1. / 240., 9.81, 0., &Plat, &[]); } let a = b.p.0 / 0.5; let haut = b.tour * V(0., 1., 0.); assert!((haut.0 - a.sin()).abs() < 0.02 && (haut.1 - a.cos()).abs() < 0.02, "{a} {haut:?}"); }
    #[test] fn un_fil_garde_sa_longueur() { let l: Vec<V> = (0..12).map(|i| V(i as f64 * 0.1, 2., 0.)).collect(); let mut f = Fil::chaine(&l, 0.02); for _ in 0..120 * 10 { f.pas(1. / 120., V(0., -9.81, 0.), 0.99, 30, |p, r| V(p.0, p.1.max(r), p.2)); } let long: f64 = f.p.windows(2).map(|w| (w[1] - w[0]).long()).sum(); assert!((long - 1.1).abs() < 0.02, "{long}"); assert!((f.p[11].1 - 0.9).abs() < 0.05, "{:?}", f.p[11]); }
}
