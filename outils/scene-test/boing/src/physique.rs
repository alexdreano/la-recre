//! La balle, sans image : pistes (forme, relief, bords), obstacles qui bougent, tuyaux, tremplins, planètes et trou.
//! Avancer, c'est aller vers les z négatifs. p = [x, y, z], où y est le point qui touche le sol. Même coup, même résultat.
use std::rc::Rc;
pub const R: f64 = 0.3; pub const PAS: f64 = 1. / 120.; pub const G: f64 = 15.; pub const TROU: f64 = 0.47; pub const BORD: f64 = 0.36; pub const VMAX: f64 = 15.5;
const REBOND: f64 = 0.74;
pub fn borne(v: f64) -> f64 { v.clamp(0., 1.) }
fn mel(a: f64, b: f64, t: f64) -> f64 { a + (b - a) * t }
fn doux(a: f64, b: f64, v: f64) -> f64 { let v = borne((v - a) / (b - a)); v * v * (3. - 2. * v) }
fn carre(v: f64) -> f64 { v * v }
pub type P2 = [f64; 2]; pub type P3 = [f64; 3];

/* ── Formes à plat : distance au bord, négative dedans ── */
#[derive(Clone)] pub enum Forme { /// x, z, rayon
    Disque(f64, f64, f64), /// x, z, largeur, longueur, arrondi, angle
    Rect(f64, f64, f64, f64, f64, f64), /// points, largeur
    Ruban(Vec<P2>, f64) }
pub fn dist(f: &Forme, x: f64, z: f64) -> f64 { match f {
    Forme::Disque(a, b, r) => (x - a).hypot(z - b) - r,
    &Forme::Rect(cx, cz, l, h, r, g) => { let (mut a, mut b) = (x - cx, z - cz); if g != 0. { let (s, c) = g.sin_cos(); let t = a * c - b * s; b = a * s + b * c; a = t; } let (q, w) = (a.abs() - l / 2. + r, b.abs() - h / 2. + r); q.max(0.).hypot(w.max(0.)) + q.max(w).min(0.) - r }
    Forme::Ruban(p, l) => p.windows(2).fold(1e9f64, |m, s| m.min(segment(x, z, s[0], s[1]).0)) - l / 2.,
} }
/// distance au segment, et place du point le plus proche (0 à 1)
fn segment(x: f64, z: f64, a: P2, b: P2) -> (f64, f64) { let (dx, dz) = (b[0] - a[0], b[1] - a[1]); let l = dx * dx + dz * dz; let u = if l > 0. { borne(((x - a[0]) * dx + (z - a[1]) * dz) / l) } else { 0. }; ((x - a[0] - dx * u).hypot(z - a[1] - dz * u), u) }
fn union(l: &[Forme], x: f64, z: f64) -> f64 { l.iter().fold(1e9f64, |m, f| m.min(dist(f, x, z))) }

/* ── Relief ── */
#[derive(Clone)] pub enum Relief { /// z, demi-longueur, hauteur
    Dos(f64, f64, f64), /// x, z, rayon, creux
    Cuve(f64, f64, f64, f64), /// x0, z0, x1, z1, hauteur : une pente qui finit raide
    Tremplin(f64, f64, f64, f64, f64), /// hauteur, largeur des bords relevés
    Talus(f64, f64), /// x, z, étages (du rayon intérieur au rayon extérieur, hauteur)
    Gateau(f64, f64, Vec<P3>) }
pub struct Piste { pub forme: Vec<Forme>, pub relief: Vec<Relief>, pub ouvert: Vec<Forme>, pub y: f64, pub bouge: Option<fn(f64) -> P3> }
impl Piste {
    pub fn contour(&self, x: f64, z: f64) -> f64 { union(&self.forme, x, z) }
    fn est_ouvert(&self, x: f64, z: f64) -> bool { !self.ouvert.is_empty() && union(&self.ouvert, x, z) < 0. }
    pub fn haut(&self, x: f64, z: f64) -> f64 {
        let mut y = self.y; for r in &self.relief { match r {
            &Relief::Tremplin(x0, z0, x1, z1, h) => { let (dx, dz) = (x1 - x0, z1 - z0); let u = borne(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz)); y += h * u * u; }
            &Relief::Dos(c, l, h) => { let d = (z - c).abs() / l; if d < 1. { y += h * carre(1. - d * d); } }
            &Relief::Cuve(a, b, r, h) => { let d = (x - a).hypot(z - b) / r; if d < 1. { y -= h * (1. - d * d); } }
            &Relief::Talus(h, l) => { let d = -self.contour(x, z); if d < l { y += h * carre(1. - d.max(0.) / l); } }
            Relief::Gateau(a, b, e) => { let d = (x - a).hypot(z - b); for &[i, o, h] in e { y += h * (1. - doux(i, o, d)); } }
        } } y
    }
    fn decal(&self, t: f64) -> P3 { self.bouge.map_or([0.; 3], |f| f(t)) }
}

/* ── Ce qu'un trou contient ── */
/// un obstacle : une capsule couchée, entre y0 et y1 ; va, vb : vitesse de ses bouts ; boing : renvoie la balle au moins à cette vitesse
#[derive(Clone, Copy)] pub struct Corps { pub a: P2, pub b: P2, pub r: f64, pub y0: f64, pub y1: f64, pub va: P2, pub vb: P2, pub e: f64, pub boing: f64, pub id: i32, pub genre: &'static str }
pub struct Courbe { pub q: Vec<P3>, l: Vec<f64>, pub long: f64 }
pub struct Canon { pub x: f64, pub y: f64, pub z: f64, pub angle: fn(f64) -> f64, pub v: f64, pub vy: f64 }
pub enum Entre { /// x, z, rayon
    Ici(f64, f64, f64), /// ce qui bouge, rayon
    Suit(fn(f64) -> P2, f64) }
/// ce que fait une machine de la balle avalée
pub enum Suite { /// elle suit la courbe à la vitesse v, ou librement (boucle) ; à la sortie : vitesse de base, part de l'élan gardée, direction
    Rail { c: Rc<Courbe>, v: f64, libre: bool, sort: Option<(f64, f64)>, sortie: Option<P3>, canon: Option<Canon> }, /// elle attend, puis saute de `de` à `vers` en `t` secondes
    Saut { attend: f64, de: fn(f64) -> P3, vers: fn(f64) -> P3, t: f64 }, /// elle ressort ailleurs : x, z, angle
    Porte(f64, f64, f64), /// emportée le long d'une courbe calculée au moment de l'entrée, puis lâchée
    Vole { v: f64, c: fn(P3) -> Vec<P3> } }
pub struct Rail { pub id: i32, pub genre: &'static str, pub entre: Entre, pub sens: Option<P2>, pub suite: Suite }
pub struct Manege { pub piste: usize, pub x: f64, pub z: f64, pub r: f64, pub w: f64 }
pub struct Astre { pub x: f64, pub z: f64, pub r: f64, pub f: f64, pub c: f64 }
pub enum But { Fixe(P3), Bouge(fn(f64) -> P2) }
pub struct Trou { pub n: usize, pub id: &'static str, pub par: u32, pub depart: P2, pub trou: But, pub etoile: P3, pub vole: bool, pub route: Vec<P2>, pub pistes: Vec<Piste>, pub corps: fn(f64, &mut Vec<Corps>), pub rails: Vec<Rail>, pub maneges: Vec<Manege>, /// tapis qui élancent : forme, vitesse
    pub elans: Vec<(Forme, P2)>, pub astres: Vec<Astre>, pub eau: Option<f64>, pub bas: Option<f64> }
impl Trou {
    pub fn place(&self, t: f64) -> P3 { match self.trou { But::Fixe(p) => p, But::Bouge(f) => { let [x, z] = f(t); [x, z, 0.] } } }
    fn fond(&self) -> f64 { self.bas.unwrap_or(-1.3) }
    /// le sol sous un point : la plus haute piste qu'on peut toucher
    pub fn sol_sous(&self, x: f64, y: f64, z: f64, t: f64) -> (Option<usize>, f64) { let (mut k, mut h) = (None, -1e9); for (i, p) in self.pistes.iter().enumerate() { let [a, b, c] = p.decal(t); if p.contour(x - a, z - c) > 0. { continue; } let e = p.haut(x - a, z - c) + b; if e < y + 0.3 && e > h { h = e; k = Some(i); } } (k, h) }
    /// distance à la piste la plus proche, positive dehors
    pub fn preparer(mut self, n: usize) -> Self {
        self.n = n;
        if self.bas.is_none() { self.bas = Some(self.pistes.iter().map(|p| p.y - p.relief.iter().map(|r| if let Relief::Cuve(_, _, _, h) = r { *h } else { 0. }).sum::<f64>()).fold(1e9, f64::min) - 1.3); }
        if let But::Fixe([x, z, y]) = self.trou { self.trou = But::Fixe([x, z, self.sol_sous(x, y + 1., z, 0.).1]); }
        if !self.vole { let [x, y, z] = self.etoile; self.etoile[1] = self.sol_sous(x, y + 1., z, 0.).1; }
        if self.route.is_empty() { let p = self.place(0.); self.route = vec![self.depart, [p[0], p[1]]]; } self
    }
    /// vitesse du sol à cet endroit : plateau tournant, biscuit qui flotte
    fn vitesse_sol(&self, i: usize, x: f64, z: f64, t: f64) -> P2 { let mut v = derive(&self.pistes[i], t); for m in &self.maneges { if m.piste == i && (x - m.x).hypot(z - m.z) < m.r { v[0] -= m.w * (z - m.z); v[1] += m.w * (x - m.x); } } v }
}
fn derive(p: &Piste, t: f64) -> P2 { p.bouge.map_or([0.; 2], |f| { let (a, b) = (f(t - 0.01), f(t + 0.01)); [(b[0] - a[0]) * 50., (b[2] - a[2]) * 50.] }) }

pub fn courbe(p: &[P3]) -> Courbe {
    let n = 14; let cat = |a: f64, b: f64, c: f64, d: f64, t: f64| 0.5 * (2. * b + (c - a) * t + (2. * a - 5. * b + 4. * c - d) * t * t + (3. * b - a - 3. * c + d) * t * t * t);
    let mut q: Vec<P3> = vec![]; for i in 0..p.len() - 1 { for k in 0..n { q.push(std::array::from_fn(|j| cat(p[i.saturating_sub(1)][j], p[i][j], p[i + 1][j], p[(i + 2).min(p.len() - 1)][j], k as f64 / n as f64))); } } q.push(p[p.len() - 1]);
    let mut l = vec![0.]; for i in 1..q.len() { l.push(l[i - 1] + long([q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1], q[i][2] - q[i - 1][2]])); } let long = l[l.len() - 1]; Courbe { q, l, long }
}
fn long(v: P3) -> f64 { (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]).sqrt() }
impl Courbe { /// place et direction à cette distance du début
    pub fn sur(&self, s: f64) -> (P3, P3) { let s = s.clamp(0., self.long); let (mut a, mut b) = (0, self.l.len() - 1); while b - a > 1 { let m = (a + b) >> 1; if self.l[m] <= s { a = m } else { b = m } } let d = self.l[b] - self.l[a]; let d = if d == 0. { 1. } else { d }; let u = (s - self.l[a]) / d; let (p, q) = (self.q[a], self.q[b]); (std::array::from_fn(|i| mel(p[i], q[i], u)), std::array::from_fn(|i| (q[i] - p[i]) / d)) } }

/* ── La balle ── */
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Fin { Non, Trou, Eau, Dehors }
#[derive(Clone)] pub struct SurRail { pub i: usize, pub s: f64, pub v: f64, v0: f64, c: Rc<Courbe> }
#[derive(Clone)] struct Saut { de: P3, vers: P3, t: f64, id: i32 }
#[derive(Clone)] pub struct Balle { pub p: P3, pub v: P3, pub sol: bool, pub piste: usize, pub rail: Option<SurRail>, pub canon: Option<usize>, pub attend: f64, saut: Option<Saut>, pub calme: f64, pub finie: Fin, chute: f64, pub elan: bool, pub dans_trou: bool, libre: f64, pub rel: f64, leche: bool }
/// ce qui arrive : genre, force, numéro et nature de ce qu'on a touché
#[derive(Clone, Copy, Debug)] pub struct Ev { pub t: &'static str, pub f: f64, pub id: i32, pub genre: &'static str }
fn ev(l: &mut Option<&mut Vec<Ev>>, t: &'static str, f: f64, id: i32, genre: &'static str) { if let Some(l) = l { l.push(Ev { t, f, id, genre }); } }

impl Balle {
    pub fn neuve(t: &Trou) -> Balle { let [x, z] = t.depart; Balle::a([x, t.pistes[0].haut(x, z), z]) }
    pub fn a(p: P3) -> Balle { Balle { p, v: [0.; 3], sol: true, piste: 0, rail: None, canon: None, attend: 0., saut: None, calme: 0., finie: Fin::Non, chute: 0., elan: false, dans_trou: false, libre: 0., rel: 0., leche: false } }
    pub fn au_repos(&self) -> bool { self.finie == Fin::Non && self.rail.is_none() && !self.dans_trou && self.canon.is_none() && self.attend <= 0. && self.sol && self.calme > 0.12 }
    /// frapper : angle (0 : tout droit vers -z, positif vers la droite) et force de 0 à 1
    pub fn frappe(&mut self, angle: f64, f: f64) { let s = elan(f); self.v[0] += angle.sin() * s; self.v[2] -= angle.cos() * s; self.calme = 0.; self.leche = false; self.elan = false; }
    /// sortir du canon
    pub fn feu(&mut self, tr: &Trou, t: f64) { let Some(c) = self.canon.and_then(|i| canon(tr, i)) else { return }; let (s, k) = (c.angle)(t).sin_cos(); self.p = [c.x + s * 0.9, c.y + 1.1, c.z - k * 0.9]; self.v = [s * c.v, c.vy, -k * c.v]; self.canon = None; self.sol = false; self.libre = 0.5; }

    /// un pas de temps
    pub fn pas(&mut self, tr: &Trou, t: f64, l: Option<&mut Vec<Ev>>, corps: &mut Vec<Corps>) {
        let mut l = l; if self.finie != Fin::Non { return; } let dt = PAS;
        if self.attend > 0. {
            self.attend -= dt; if self.attend <= 0. && let Some(s) = self.saut.take() { self.p = s.de; let e = s.t; self.v = [(s.vers[0] - s.de[0]) / e, (s.vers[1] - s.de[1]) / e + G * e / 2., (s.vers[2] - s.de[2]) / e]; self.sol = false; self.libre = 0.3; ev(&mut l, "lance", 0., s.id, ""); } return;
        }
        if let Some(c) = self.canon.and_then(|i| canon(tr, i)) { let (s, k) = (c.angle)(t).sin_cos(); self.p = [c.x + s * 0.2, c.y + 0.3, c.z - k * 0.2]; return; }
        if self.dans_trou { let [x, z, _] = tr.place(t); self.chute += dt; self.p[0] += (x - self.p[0]) * 0.16; self.p[2] += (z - self.p[2]) * 0.16; self.v[1] -= G * dt; self.p[1] += self.v[1] * dt; if self.chute > 0.22 { self.finie = Fin::Trou; } return; }
        if self.rail.is_some() { self.suivre(tr, &mut l); return; }
        self.libre = (self.libre - dt).max(0.);

        /* forces */
        let vitesse = self.v[0].hypot(self.v[2]); for a in &tr.astres { let (dx, dz) = (a.x - self.p[0], a.z - self.p[2]); let d = dx.hypot(dz); let d = if d == 0. { 1. } else { d }; if d < a.r && vitesse > 0.35 { let f = a.f * (1. - d / a.r); self.v[0] += dx / d * f * dt; self.v[2] += dz / d * f * dt; } }
        self.v[1] -= G * dt; for i in 0..3 { self.p[i] += self.v[i] * dt; }

        /* bords des pistes */
        for q in &tr.pistes {
            let [ox, oy, oz] = q.decal(t); let (x, z) = (self.p[0] - ox, self.p[2] - oz); let d = q.contour(x, z); if !(-R..=R).contains(&d) { continue; }
            let e = 0.01; let (nx, nz) = (q.contour(x + e, z) - q.contour(x - e, z), q.contour(x, z + e) - q.contour(x, z - e)); let g = nx.hypot(nz); let g = if g == 0. { 1. } else { g }; let (nx, nz) = (nx / g, nz / g); let (bx, bz) = (x - nx * (d + 0.02), z - nz * (d + 0.02)); let h = q.haut(bx, bz) + oy;
            if if d > 0. { self.p[1] > h - 0.12 || self.p[1] < h - 1.4 } else { q.est_ouvert(bx, bz) || self.p[1] > h + BORD || self.p[1] < h - 0.35 } { continue; }
            let s = if d > 0. { -1. } else { 1. }; let [wx, wz] = derive(q, t); let pe = if d > 0. { R - d } else { d + R }; let vn = ((self.v[0] - wx) * nx + (self.v[2] - wz) * nz) * s; self.p[0] -= nx * pe * s; self.p[2] -= nz * pe * s;
            if vn > 0. { let k = (1. + REBOND) * vn; self.v[0] -= nx * k * s; self.v[2] -= nz * k * s; if vn > 0.5 { ev(&mut l, "bord", vn, -1, ""); } }
        }
        /* obstacles */
        corps.clear(); (tr.corps)(t, corps);
        for c in corps.iter() {
            if self.p[1] > c.y1 || self.p[1] + 2. * R < c.y0 { continue; } let (h, u) = segment(self.p[0], self.p[2], c.a, c.b); let d = h - c.r - R; if d > 0. { continue; }
            let (mut x, mut z) = (self.p[0] - mel(c.a[0], c.b[0], u), self.p[2] - mel(c.a[1], c.b[1], u)); let k = x.hypot(z); let k = if k == 0. { 1. } else { k }; x /= k; z /= k; if h < 1e-6 { x = 0.; z = 1.; }
            let (wx, wz) = (mel(c.va[0], c.vb[0], u), mel(c.va[1], c.vb[1], u)); let vn = (self.v[0] - wx) * x + (self.v[2] - wz) * z; self.p[0] -= x * d; self.p[2] -= z * d;
            if vn < 0. { let j = if c.boing > 0. { (-vn * 1.05).max(c.boing) - vn } else { -(1. + c.e) * vn }; self.v[0] += x * j; self.v[2] += z * j; if c.boing > 0. { self.v[1] = self.v[1].max(1.4); } if vn < -0.3 || c.boing > 0. { ev(&mut l, if c.boing > 0. { "boing" } else { "choc" }, -vn, c.id, c.genre); } }
        }
        /* sol */
        let (k, h) = tr.sol_sous(self.p[0], self.p[1], self.p[2], t); let avant = self.sol; self.sol = false;
        if let Some(k) = k && self.p[1] <= h + 0.004 {
            let q = &tr.pistes[k]; let [ox, _, oz] = q.decal(t); let (x, z, e) = (self.p[0] - ox, self.p[2] - oz, 0.02); let (gx, gz) = ((q.haut(x + e, z) - q.haut(x - e, z)) / (2. * e), (q.haut(x, z + e) - q.haut(x, z - e)) / (2. * e));
            let vy = self.v[0] * gx + self.v[2] * gz; let vn = self.v[1] - vy; self.p[1] = h; self.sol = true; self.piste = k;
            if vn < -1.6 { ev(&mut l, "sol", -vn, -1, ""); self.v[1] = vy - vn * 0.36; if !avant { self.v[0] *= 0.93; self.v[2] *= 0.93; } } else { self.v[1] = vy; }
            let (mut frein, mut visc, mut sur) = (1.15, 0.3, false);
            for (f, s) in &tr.elans { if dist(f, self.p[0], self.p[2]) < 0. { sur = true; let vl = s[0].hypot(s[1]); let a = self.v[0] * s[0] / vl + self.v[2] * s[1] / vl; if a < vl { self.v[0] += s[0] / vl * 34. * dt; self.v[2] += s[1] / vl * 34. * dt; } let c = (self.v[0] * s[1] - self.v[2] * s[0]) / vl; self.v[0] -= s[1] / vl * c * 5. * dt; self.v[2] += s[0] / vl * c * 5. * dt; frein = 0.; visc = 0.; if !self.elan { ev(&mut l, "elan", 0., -1, ""); } } } self.elan = sur;
            let [wx, wz] = tr.vitesse_sol(k, self.p[0], self.p[2], t); let pente = gx.hypot(gz); let (mut rx, mut rz) = (self.v[0] - wx, self.v[2] - wz); let s = rx.hypot(rz);
            if s < 0.16 && pente * G < 1.7 { rx *= 0.8; rz *= 0.8; if s < 0.05 { rx = 0.; rz = 0.; } self.calme += dt; }
            else { if s > 0.3 || pente > 0.12 { self.calme = 0.; } rx -= G * 0.72 * gx * dt; rz -= G * 0.72 * gz * dt; let n = rx.hypot(rz); let f = (n - (frein + visc * n) * dt).max(0.) / if n == 0. { 1. } else { n }; rx *= f; rz *= f; }
            self.v[0] = rx + wx; self.v[2] = rz + wz; self.rel = rx.hypot(rz);
        } else { self.calme = 0.; }

        /* entrées : tuyaux, grille-pain, portes, soucoupe */
        if self.libre == 0. { for (i, r) in tr.rails.iter().enumerate() {
            let (x, z, rayon) = match r.entre { Entre::Ici(x, z, r) => (x, z, r), Entre::Suit(f, r) => { let [x, z] = f(t); (x, z, r) } }; if (self.p[0] - x).hypot(self.p[2] - z) > rayon || self.p[1].abs() > 0.5 { continue; }
            let vit = self.v[0].hypot(self.v[2]); if let Some(s) = r.sens && self.v[0] * s[0] + self.v[2] * s[1] < 0.25 * vit { continue; }
            match &r.suite {
                Suite::Saut { attend, de, vers, t: d } => { let de = de(t); self.attend = *attend; self.saut = Some(Saut { de, vers: vers(t), t: *d, id: r.id }); self.p = [de[0], self.p[1], de[2]]; self.v = [0.; 3]; }
                &Suite::Porte(x, z, a) => { let (s, c) = a.sin_cos(); self.p = [x, 0., z]; let (vx, vz) = (self.v[0], self.v[2]); self.v[0] = vx * c - vz * s; self.v[2] = vx * s + vz * c; self.libre = 0.4; }
                Suite::Vole { c, .. } => self.rail = Some(SurRail { i, s: 0.001, v: 1., v0: vit, c: Rc::new(courbe(&c(self.p))) }),
                Suite::Rail { c, .. } => self.rail = Some(SurRail { i, s: 0.001, v: vit, v0: vit, c: c.clone() }),
            }
            ev(&mut l, "entre", 0., r.id, r.genre); return;
        } }
        /* le trou */
        let [tx, tz, ty] = tr.place(t); let (dx, dz) = (tx - self.p[0], tz - self.p[2]); let d = dx.hypot(dz);
        if (self.p[1] - ty).abs() < 0.3 {
            let tv = if let But::Bouge(f) = tr.trou { let b = f(t + 0.01); [(b[0] - tx) * 100., (b[1] - tz) * 100.] } else { [0.; 2] }; let rv = (self.v[0] - tv[0]).hypot(self.v[2] - tv[1]);
            if d < TROU && self.p[1] < ty + 0.16 { if rv < 7.2 { self.dans_trou = true; self.v[1] = -0.6; ev(&mut l, "trou", rv, -1, ""); return; } if !self.leche { self.leche = true; self.v[1] = self.v[1].max(1.6); self.v[0] *= 0.7; self.v[2] *= 0.7; ev(&mut l, "leche", 0., -1, ""); } }
            else { if d > 1. { self.leche = false; } if d < 1.05 && rv < 3.4 && self.sol { let f = 6.5 * (1. - d / 1.2) * dt; self.v[0] += dx / d * f + tv[0] * dt * 2.; self.v[2] += dz / d * f + tv[1] * dt * 2.; if d < 0.8 { self.calme = 0.; } } }
        }
        /* tombée */
        if self.p[1] < tr.fond() || tr.eau.is_some_and(|e| self.p[1] < e) { self.finie = if tr.eau.is_some() { Fin::Eau } else { Fin::Dehors }; ev(&mut l, if tr.eau.is_some() { "eau" } else { "dehors" }, long(self.v), -1, ""); }
    }
    fn suivre(&mut self, tr: &Trou, l: &mut Option<&mut Vec<Ev>>) {
        let dt = PAS; let mut e = self.rail.take().unwrap(); let r = &tr.rails[e.i]; let (vise, libre) = match r.suite { Suite::Rail { v, libre, .. } => (v, libre), Suite::Vole { v, .. } => (v, false), _ => (7., false) };
        if libre { let q = e.c.sur(e.s).1; e.v -= G * 0.8 * q[1] * dt; e.v -= 0.25 * e.v * dt; if e.v > 0. && e.v < 0.4 { e.v = -1.5; } } else { e.v += (vise - e.v) * (dt * 5.).min(1.); }
        e.s += e.v * dt; let (p, d) = e.c.sur(e.s); self.p = p; self.v = d.map(|x| x * e.v); if e.s > 0. && e.s < e.c.long { self.rail = Some(e); return; }
        self.libre = 0.35; if e.s <= 0. { ev(l, "recule", 0., r.id, ""); return; }
        match &r.suite {
            Suite::Rail { canon: Some(_), .. } => { self.canon = Some(e.i); self.v = [0.; 3]; ev(l, "canon", 0., -1, ""); return; }
            Suite::Rail { sort, sortie, .. } => if let Some((a, g)) = sort { let n = a + g * e.v0; if let Some(s) = sortie { self.v = s.map(|x| x * n); } else { let k = long(self.v); let k = n / if k == 0. { 1. } else { k }; for x in &mut self.v { *x *= k; } } },
            Suite::Vole { .. } => self.v = [0.; 3], _ => {}
        }
        ev(l, "sort", 0., r.id, "");
    }
}
pub fn canon(t: &Trou, i: usize) -> Option<&Canon> { if let Suite::Rail { canon, .. } = &t.rails[i].suite { canon.as_ref() } else { None } }
pub fn elan(f: f64) -> f64 { 1.3 + (VMAX - 1.3) * f.powf(1.25) }
