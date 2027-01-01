//! La physique, sans affichage. Pas fixe de 1/960 s, billes pleines qui roulent vraiment, arcs parfaitement lisses, dominos rigides.
//! Seules + − × ÷ et la racine carrée servent au calcul : même montage, même résultat sur tous les appareils (voir `reference.txt`).
//! L'ordre des opérations compte : ne pas les regrouper autrement.
use crate::pieces::Crochet;

pub const DT: f64 = 1. / 960.;
pub const G: f64 = 22.;
pub const R: f64 = 0.28;
pub const LARG: f64 = 11.;
pub const HAUT: f64 = 10.;
const PI: f64 = std::f64::consts::PI;
const DEUXPI: f64 = 2. * PI;

/// sinus et cosinus faits main : ceux des appareils diffèrent parfois au dernier chiffre
pub fn sin(x: f64) -> f64 {
    let mut x = x - DEUXPI * ((x + PI) / DEUXPI).floor();
    if x > PI / 2. { x = PI - x; } else if x < -PI / 2. { x = -PI - x; }
    let q = x * x;
    x * (1. - q / 6. * (1. - q / 20. * (1. - q / 42. * (1. - q / 72. * (1. - q / 110. * (1. - q / 156. * (1. - q / 210.)))))))
}
pub fn cos(x: f64) -> f64 { sin(x + PI / 2.) }
pub fn rad(d: f64) -> f64 { d * PI / 180. }
pub fn long(x: f64, y: f64) -> f64 { (x * x + y * y).sqrt() }
pub fn borne(v: f64, a: f64, b: f64) -> f64 { if v < a { a } else if v > b { b } else { v } }

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Mat { Bois, Peint, Regle, Livre, Carton, Coussin, Peau, Metal, Gomme, Velours, Feutre, Verre, Domino, Bille }
impl Mat {
    pub fn nom(self) -> &'static str { ["bois", "peint", "regle", "livre", "carton", "coussin", "peau", "metal", "gomme", "velours", "feutre", "verre", "domino", "bille"][self as usize] }
    /// la poussière d'un choc
    pub fn poudre(self) -> &'static str { match self { Mat::Feutre => "#e6d2c0", Mat::Velours => "#ffe0b8", Mat::Coussin => "#fff0e0", Mat::Bois => "#f2d3a6", Mat::Metal => "#fff2c8", Mat::Peau => "#fff0d8", _ => "#fff" } }
    /// rebond, adhérence, résistance au roulement
    fn traits(self) -> (f64, f64, f64) {
        match self {
            Mat::Bois => (0.34, 0.5, 0.004), Mat::Peint => (0.3, 0.45, 0.005), Mat::Regle => (0.5, 0.035, 0.001), Mat::Livre => (0.12, 0.6, 0.022), Mat::Carton => (0.22, 0.45, 0.008),
            Mat::Coussin => (0., 0.9, 0.16), Mat::Peau => (0.97, 0.3, 0.01), Mat::Metal => (0.4, 0.3, 0.003), Mat::Gomme => (0.3, 1.1, 0.004), Mat::Velours => (0.1, 1.3, 0.75), Mat::Feutre => (0.06, 0.9, 0.11),
            Mat::Verre | Mat::Bille => (0.3, 0.3, 0.003), Mat::Domino => (0.15, 0.42, 0.01),
        }
    }
}
/// de quoi est faite une bille
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug)]
pub enum Matiere { Verre, Acier, Bois, Gomme }
impl Matiere {
    pub const TOUTES: [Matiere; 4] = [Matiere::Verre, Matiere::Acier, Matiere::Bois, Matiere::Gomme];
    pub fn nom(self) -> &'static str { ["verre", "acier", "bois", "gomme"][self as usize] }
    pub fn de(nom: &str) -> Matiere { Matiere::TOUTES.into_iter().find(|m| m.nom() == nom).unwrap_or(Matiere::Verre) }
    /// masse, rebond, rebond le plus faible
    fn traits(self) -> (f64, f64, f64) { match self { Matiere::Verre => (1., 1., 0.), Matiere::Acier => (2.4, 0.8, 0.), Matiere::Bois => (0.5, 0.72, 0.), Matiere::Gomme => (0.7, 1., 0.8) } }
}

/* ── Formes et corps ── */
#[derive(Clone, Debug)]
pub enum Trace {
    /// polygone convexe à bords ronds, dans le sens inverse des aiguilles ; `p` : ses points dans le monde, à la suite
    Poly { l: Vec<[f64; 2]>, p: Vec<f64> },
    /// arc de rayon `ray` autour de `c`, ouvert de part et d'autre de `u` (`ch` : cosinus de la demi-ouverture) ; en majuscules, dans le monde
    Arc { c: [f64; 2], ray: f64, u: [f64; 2], ch: f64, bouts: [[f64; 2]; 2], cm: [f64; 2], um: [f64; 2], bm: [[f64; 2]; 2] },
}
#[derive(Clone, Debug)]
pub struct Forme { pub t: Trace, pub r: f64, pub mat: Mat, /// vitesse du tapis
    pub surf: f64 }
pub fn poly(pts: &[[f64; 2]], mat: Mat, r: f64) -> Forme { Forme { t: Trace::Poly { l: pts.to_vec(), p: vec![0.; pts.len() * 2] }, r, mat, surf: 0. } }
pub fn boite(w: f64, h: f64, mat: Mat, x: f64, y: f64, a: f64, r: f64) -> Forme {
    let (c, s, w, h) = (cos(a), sin(a), w / 2. - r, h / 2. - r);
    poly(&[[-w, -h], [w, -h], [w, h], [-w, h]].map(|[u, v]| [x + u * c - v * s, y + u * s + v * c]), mat, r)
}
/// centre, rayon, de l'angle a à l'angle b (degrés), demi-épaisseur
pub fn arc(x: f64, y: f64, ray: f64, a: f64, b: f64, mat: Mat, r: f64) -> Forme {
    let (m, h) = (rad((a + b) / 2.), rad((b - a) / 2.));
    let bouts = [[x + ray * cos(rad(a)), y + ray * sin(rad(a))], [x + ray * cos(rad(b)), y + ray * sin(rad(b))]];
    Forme { t: Trace::Arc { c: [x, y], ray, u: [cos(m), sin(m)], ch: cos(h), bouts, cm: [0.; 2], um: [0.; 2], bm: bouts }, r, mat, surf: 0. }
}

/// ce que fait un corps fixe quand on le touche
#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Toucher { Rien, Ressort { libre: f64 }, Bouton }
/// `im` et `ii` : inverses de la masse et de l'inertie (0 : il ne bouge pas sous les chocs)
#[derive(Clone, Debug)]
pub struct Corps {
    pub x: f64, pub y: f64, pub a: f64, pub miroir: f64, pub vx: f64, pub vy: f64, pub w: f64, pub im: f64, pub ii: f64, pub formes: Vec<Forme>, pub dort: bool,
    pub c: f64, pub s: f64, ax: f64, ay: f64, bx: f64, by: f64, /// l'objet dont il est une partie
    pub piece: Option<usize>, pub sol: bool, pub toucher: Toucher, /// la cuillère : 0 attend, 1 lance, 2 et 3 revient
    pub etat: u8,
}
impl Corps {
    pub fn neuf(x: f64, y: f64, a: f64, miroir: f64, formes: Vec<Forme>) -> Corps {
        let mut b = Corps { x, y, a, miroir, vx: 0., vy: 0., w: 0., im: 0., ii: 0., formes, dort: false, c: 1., s: 0., ax: 0., ay: 0., bx: 0., by: 0., piece: None, sol: false, toucher: Toucher::Rien, etat: 0 };
        b.placer(); b
    }
    /// coordonnées des formes dans le monde
    pub fn placer(&mut self) {
        let (c, s, k, bx, by) = (cos(self.a), sin(self.a), self.miroir, self.x, self.y);
        let vers = |u: f64, v: f64| [bx + u * k * c - v * s, by + u * k * s + v * c];
        self.c = c; self.s = s; let (mut x0, mut y0, mut x1, mut y1) = (1e9f64, 1e9f64, -1e9f64, -1e9f64);
        for f in &mut self.formes {
            let r = f.r;
            match &mut f.t {
                Trace::Poly { l, p } => { let n = l.len(); for i in 0..n { let [u, v] = l[if k < 0. { n - 1 - i } else { i }]; let [x, y] = vers(u, v); p[i * 2] = x; p[i * 2 + 1] = y; x0 = x0.min(x - r); x1 = x1.max(x + r); y0 = y0.min(y - r); y1 = y1.max(y + r); } }
                Trace::Arc { c: q, ray, u, bouts, cm, um, bm, .. } => { *cm = vers(q[0], q[1]); *um = [u[0] * k * c - u[1] * s, u[0] * k * s + u[1] * c]; *bm = bouts.map(|[u, v]| vers(u, v)); let q = *ray + r; x0 = x0.min(cm[0] - q); x1 = x1.max(cm[0] + q); y0 = y0.min(cm[1] - q); y1 = y1.max(cm[1] + q); }
            }
        }
        self.ax = x0; self.ay = y0; self.bx = x1; self.by = y1;
    }
    fn loin(&self, b: &Corps) -> bool { self.bx < b.ax || b.bx < self.ax || self.by < b.ay || b.by < self.ay }
}

/// dans l'entonnoir : elle tourne dans le cône, puis descend le cou
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Mode { Libre, Cone(usize), Cou(usize) }
#[derive(Clone, Debug)]
pub struct Bille {
    /// un numéro à elle, tant que dure l'essai
    pub id: u32, pub x: f64, pub y: f64, pub z: f64, pub a: f64, pub vx: f64, pub vy: f64, pub w: f64, pub im: f64, pub ii: f64, pub genre: Matiere, e: f64, emin: f64, pub dort: bool, pub calme: f64, pub sol: f64,
    pub sur: Option<Mat>, support: Option<usize>, pub vit: f64, pub mode: Mode, pub cx: f64, pub cz: f64, pub cv: f64, pub cw: f64, pub ct: f64, pub attire: bool,
    pub rang: usize, /// posée par le niveau, elle attend un choc
    pub attente: bool, pub but: f64, pub gagne: bool, pub finie: bool, pub perdue: bool, pub age: f64,
}
impl Bille {
    pub fn neuve(id: u32, x: f64, y: f64, genre: Matiere) -> Bille {
        let (m, e, emin) = genre.traits();
        Bille { id, x, y, z: 0., a: 0., vx: 0., vy: 0., w: 0., im: 1. / m, ii: 1. / (0.4 * m * R * R), genre, e, emin, dort: false, calme: 0., sol: 0., sur: None, support: None, vit: 0., mode: Mode::Libre, cx: 0., cz: 0., cv: 0., cw: 0., ct: 0., attire: false, rang: 0, attente: false, but: 0., gagne: false, finie: false, perdue: false, age: 0. }
    }
}

/* ── Contacts ── */
#[derive(Clone, Copy, Default)]
struct Pres { nx: f64, ny: f64, d: f64, x: f64, y: f64 }
/// distance signée d'un point à une forme : normale vers le point
fn proche(f: &Forme, x: f64, y: f64) -> Pres {
    let ou = |v: f64| if v == 0. { 1e-9 } else { v };
    match &f.t {
        Trace::Arc { ray, ch, cm, um, bm, .. } => {
            let (mut dx, mut dy) = (x - cm[0], y - cm[1]); let d = ou(long(dx, dy)); dx /= d; dy /= d;
            if dx * um[0] + dy * um[1] >= *ch { let e = d - ray; let s = if e < 0. { -1. } else { 1. }; let (nx, ny) = (dx * s, dy * s); return Pres { nx, ny, d: e * s - f.r, x: cm[0] + dx * ray + nx * f.r, y: cm[1] + dy * ray + ny * f.r }; }
            let [p, q] = bm; let c = |v: f64| v * v; let (a, b) = (c(x - p[0]) + c(y - p[1]), c(x - q[0]) + c(y - q[1])); let o = if a < b { p } else { q }; let l = ou((if a < b { a } else { b }).sqrt());
            let (nx, ny) = ((x - o[0]) / l, (y - o[1]) / l); Pres { nx, ny, d: l - f.r, x: o[0] + nx * f.r, y: o[1] + ny * f.r }
        }
        Trace::Poly { p, .. } => {
            let n = p.len(); let (mut dedans, mut prof, mut pi, mut m, mut bx, mut by) = (true, -1e9, 0, 1e18, 0., 0.);
            for i in (0..n).step_by(2) {
                let j = (i + 2) % n; let (ax, ay) = (p[i], p[i + 1]); let (ex, ey, qx, qy) = (p[j] - ax, p[j + 1] - ay, x - ax, y - ay); let (l2, s) = (ex * ex + ey * ey, qx * ey - qy * ex);
                if s > 0. { dedans = false; } let e = s / l2.sqrt(); if e > prof { prof = e; pi = i; }
                let t = borne((qx * ex + qy * ey) / l2, 0., 1.); let (cx, cy) = (ax + ex * t, ay + ey * t); let dd = (x - cx) * (x - cx) + (y - cy) * (y - cy); if dd < m { m = dd; bx = cx; by = cy; }
            }
            let (nx, ny, d) = if dedans { let j = (pi + 2) % n; let (ex, ey) = (p[j] - p[pi], p[j + 1] - p[pi + 1]); let l = long(ex, ey); (ey / l, -ex / l, prof - f.r) } else { let l = ou(m.sqrt()); ((x - bx) / l, (y - by) / l, l - f.r) };
            Pres { nx, ny, d, x: x - nx * d, y: y - ny * d }
        }
    }
}

/// séparation de deux polygones le long des normales du premier
fn axe(p: &[f64], q: &[f64]) -> (f64, usize) {
    let (mut m, mut k) = (-1e9, 0); let n = p.len();
    for i in (0..n).step_by(2) {
        let j = (i + 2) % n; let (ex, ey) = (p[j] - p[i], p[j + 1] - p[i + 1]); let l = long(ex, ey); let l = if l == 0. { 1e-9 } else { l }; let (nx, ny) = (ey / l, -ex / l);
        let mut s = 1e9; for u in (0..q.len()).step_by(2) { let d = (q[u] - p[i]) * nx + (q[u + 1] - p[i + 1]) * ny; if d < s { s = d; } }
        if s > m { m = s; k = i; }
    }
    (m, k)
}
/// recouvrement de deux formes (pour la pose) : le plus petit déplacement qui sort `q` de `p`, et sa longueur
pub fn recouvre(p: &[f64], q: &[f64]) -> Option<[f64; 3]> {
    let ((s1, i), (s2, j)) = (axe(p, q), axe(q, p)); if s1 >= 0. || s2 >= 0. { return None; }
    let a = s1 > s2; let (p, k, s, d) = if a { (p, i, 1., -s1) } else { (q, j, -1., -s2) }; let l = (k + 2) % p.len(); let (ex, ey) = (p[l] - p[k], p[l + 1] - p[k + 1]); let n = long(ex, ey);
    Some([ey / n * s * d, -ex / n * s * d, d])
}
/// qui touche : un corps ou une bille, par son rang
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Qui { Corps(usize), Bille(usize) }
struct Contact { a: Qui, b: Qui, n: [f64; 2], x: f64, y: f64, d: f64, ma: Mat, mb: Option<Mat>, surf: f64, jn: f64, jt: f64, bb: bool, t: [f64; 2], an: f64, bn: f64, at: f64, bt: f64, kn: f64, kt: f64, vise: f64, mu: f64, pa: [f64; 2], pb: [f64; 2] }
impl Contact { fn neuf(a: Qui, b: Qui, n: [f64; 2], x: f64, y: f64, d: f64, ma: Mat, mb: Option<Mat>, surf: f64, bb: bool) -> Contact { Contact { a, b, n, x, y, d, ma, mb, surf, bb, jn: 0., jt: 0., t: [0.; 2], an: 0., bn: 0., at: 0., bt: 0., kn: 0., kt: 0., vise: 0., mu: 0., pa: [0.; 2], pb: [0.; 2] } } }
fn polypoly(ia: usize, ib: usize, fa: &Forme, fb: &Forme, lc: &mut Vec<Contact>) {
    let (Trace::Poly { p, .. }, Trace::Poly { p: q, .. }) = (&fa.t, &fb.t) else { return };
    let (s1, i) = axe(p, q); if s1 > 0. { return; } let (s2, j) = axe(q, p); if s2 > 0. { return; }
    let inv = s2 > s1 + 0.001; let (p, q, k) = if inv { (q, p, j) } else { (p, q, i) }; let k2 = (k + 2) % p.len(); let l = long(p[k2] - p[k], p[k2 + 1] - p[k + 1]); let (tx, ty) = ((p[k2] - p[k]) / l, (p[k2 + 1] - p[k + 1]) / l); let (nx, ny) = (ty, -tx);
    let (mut m, mut e) = (1e9, 0); for u in (0..q.len()).step_by(2) { let v = (u + 2) % q.len(); let (ex, ey) = (q[v] - q[u], q[v + 1] - q[u + 1]); let l = long(ex, ey); let d = (ey * nx - ex * ny) / l; if d < m { m = d; e = u; } }
    let e2 = (e + 2) % q.len(); let (mut a, mut b) = ([q[e], q[e + 1]], [q[e2], q[e2 + 1]]);
    for (sx, sy, o) in [(tx, ty, p[k] * tx + p[k + 1] * ty), (-tx, -ty, -(p[k2] * tx + p[k2 + 1] * ty))] {
        let (da, db) = (a[0] * sx + a[1] * sy - o, b[0] * sx + b[1] * sy - o); if da < 0. && db < 0. { return; }
        if da < 0. || db < 0. { let t = da / (da - db); let c = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if da < 0. { a = c; } else { b = c; } }
    }
    for c in [a, b] { let d = (c[0] - p[k]) * nx + (c[1] - p[k + 1]) * ny; if d <= 0. { lc.push(Contact::neuf(Qui::Corps(ia), Qui::Corps(ib), if inv { [-nx, -ny] } else { [nx, ny] }, c[0], c[1], d, fa.mat, Some(fb.mat), 0., false)); } }
}

/// ce qui vient d'arriver ; `piece` : l'objet concerné, `bille` : le numéro de la bille
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Fait { Eveil, Choc, Clac, Ressort, Cone, Cuillere, Aimant, Toc, Cran, Bouton, Lache, Cloche, But, Perdue, Gagne, Perdu }
#[derive(Clone, Copy, Debug)]
pub struct Evt { pub k: Fait, pub bille: Option<u32>, pub genre: Matiere, pub piece: Option<usize>, pub mat: Mat, pub v: f64, pub x: f64, pub y: f64, pub vx: f64 }

/* ── Le monde ── */
pub struct Monde { pub t: f64, pub n: u32, pub billes: Vec<Bille>, pub corps: Vec<Corps>, pub fixes: Vec<usize>, pub mobiles: Vec<usize>, pub crochets: Vec<Crochet>, pub evts: Vec<Evt>, /// l'heure où le bouton a ouvert la porte
    pub ouvert: Option<f64>, lc: Vec<Contact>, numero: u32 }
impl Default for Monde { fn default() -> Self { Self::neuf() } }
impl Monde {
    pub fn neuf() -> Monde { Monde { t: 0., n: 0, billes: vec![], corps: vec![], fixes: vec![], mobiles: vec![], crochets: vec![], evts: vec![], ouvert: None, lc: vec![], numero: 0 } }
    pub fn fixe(&mut self, b: Corps) -> usize { self.corps.push(b); let i = self.corps.len() - 1; self.fixes.push(i); i }
    pub fn mobile(&mut self, b: Corps) -> usize { self.corps.push(b); let i = self.corps.len() - 1; self.mobiles.push(i); i }
    pub fn bille(&mut self, x: f64, y: f64, genre: Matiere) -> &mut Bille { self.numero += 1; self.billes.push(Bille::neuve(self.numero, x, y, genre)); self.billes.last_mut().unwrap() }
    pub fn dire(&mut self, k: Fait, bille: Option<usize>, piece: Option<usize>, v: f64, x: f64, y: f64) { let b = bille.map(|i| &self.billes[i]); let (id, genre, vx) = b.map_or((None, Matiere::Verre, 0.), |b| (Some(b.id), b.genre, b.vx)); self.evts.push(Evt { k, bille: id, genre, piece, mat: Mat::Bois, v, x, y, vx }); }
    /// à l'endroit de la bille
    pub fn dire_la(&mut self, k: Fait, i: usize, piece: Option<usize>, v: f64) { let (x, y) = (self.billes[i].x, self.billes[i].y); self.dire(k, Some(i), piece, v, x, y); }
    fn eveiller(&mut self, i: usize) { if self.billes[i].dort { self.billes[i].dort = false; self.dire_la(Fait::Eveil, i, None, 0.); } }
    /// la vue est-elle libre entre deux points ? (souffle du ventilateur)
    pub fn libre(&self, x: f64, y: f64, u: f64, v: f64, sauf: usize) -> bool {
        let n = (long(u - x, v - y) / 0.16).ceil(); if !(n > 1.) { return true; }
        for &i in &self.fixes {
            let b = &self.corps[i]; if i == sauf || x.max(u) < b.ax || x.min(u) > b.bx || y.max(v) < b.ay || y.min(v) > b.by { continue; }
            for i in 1..n as usize { let (px, py) = (x + (u - x) * i as f64 / n, y + (v - y) * i as f64 / n); if px < b.ax || px > b.bx || py < b.ay || py > b.by { continue; } if b.formes.iter().any(|f| proche(f, px, py).d < 0.) { return false; } }
        }
        true
    }
    pub fn pas(&mut self) {
        let h = DT; self.n += 1; self.t = self.n as f64 * h;
        let mut crochets = std::mem::take(&mut self.crochets); for c in &mut crochets { c.agir(self, h); } self.crochets = crochets;
        // forces
        for b in &mut self.billes { if !b.dort && b.mode == Mode::Libre { b.vy -= G * h; let q = 1. - 0.02 * h; b.vx *= q; b.vy *= q; b.w *= 1. - 0.05 * h; let v = long(b.vx, b.vy); if v > 26. { b.vx *= 26. / v; b.vy *= 26. / v; } } }
        for &i in &self.mobiles { let b = &mut self.corps[i]; if !b.dort && b.im != 0. { b.vy -= G * h; b.w *= 1. - 0.3 * h; } }
        self.contacts(); self.resoudre(h);
        // avance
        for b in &mut self.billes { if !b.dort && b.mode == Mode::Libre {
            b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h; b.vit = long(b.vx, b.vy); b.calme = if b.vit < 0.07 && b.w.abs() < 0.5 { b.calme + h } else { 0. };
            b.sol = if b.sur.is_some() && b.support.is_some_and(|s| self.corps[s].sol) { b.sol + h } else { 0. }; if b.sur.is_none() { b.support = None; }
        } }
        for &i in &self.mobiles { let b = &mut self.corps[i]; if !b.dort && (b.im != 0. || b.w != 0. || b.vx != 0. || b.vy != 0.) { b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h; b.placer(); } }
    }
    fn contacts(&mut self) {
        let mut lc = std::mem::take(&mut self.lc); lc.clear();
        for i in 0..self.billes.len() {
            let b = &mut self.billes[i]; if b.dort || b.mode != Mode::Libre { continue; } b.sur = None; let (x, y) = (b.x, b.y);
            for &k in self.fixes.iter().chain(&self.mobiles) {
                let c = &mut self.corps[k]; if x + R < c.ax || x - R > c.bx || y + R < c.ay || y - R > c.by { continue; }
                for f in &c.formes { let p = proche(f, x, y); let d = p.d - R; if d < 0. { c.dort = false; lc.push(Contact::neuf(Qui::Corps(k), Qui::Bille(i), [p.nx, p.ny], p.x, p.y, d, f.mat, None, f.surf * c.miroir, false)); } }
            }
        }
        for i in 0..self.billes.len() { for j in i + 1..self.billes.len() {
            let (a, b) = (&self.billes[i], &self.billes[j]); if a.mode != Mode::Libre || b.mode != Mode::Libre || a.dort && b.dort { continue; } let (dx, dy) = (b.x - a.x, b.y - a.y); let q = dx * dx + dy * dy;
            if q < 4. * R * R { let l = q.sqrt(); let l = if l == 0. { 1e-9 } else { l }; lc.push(Contact::neuf(Qui::Bille(i), Qui::Bille(j), [dx / l, dy / l], a.x + dx / 2., a.y + dy / 2., l - 2. * R, Mat::Verre, None, 0., true)); self.eveiller(i); self.eveiller(j); }
        } }
        // dominos : contre le décor et entre eux
        for i in 0..self.mobiles.len() {
            let ia = self.mobiles[i]; if self.corps[ia].im == 0. { continue; }
            for j in i + 1..self.mobiles.len() {
                let ib = self.mobiles[j]; let (a, b) = (&self.corps[ia], &self.corps[ib]); if b.im == 0. || a.dort && b.dort || a.loin(b) { continue; }
                let n = lc.len(); polypoly(ia, ib, &a.formes[0], &b.formes[0], &mut lc); if lc.len() > n { self.corps[ia].dort = false; self.corps[ib].dort = false; }
            }
            let a = &self.corps[ia]; if a.dort { continue; }
            for &k in &self.fixes { let b = &self.corps[k]; if a.loin(b) { continue; } for f in &b.formes { polypoly(k, ia, f, &a.formes[0], &mut lc); } }
        }
        self.lc = lc;
    }
    fn resoudre(&mut self, h: f64) {
        let mut lc = std::mem::take(&mut self.lc);
        if !lc.is_empty() {
            // vitesses des corps puis des billes, avec les inverses de masse et d'inertie
            let nc = self.corps.len(); let mut v: Vec<[f64; 5]> = self.corps.iter().map(|b| [b.vx, b.vy, b.w, b.im, b.ii]).chain(self.billes.iter().map(|b| [b.vx, b.vy, b.w, b.im, b.ii])).collect(); let rang = |q: Qui| match q { Qui::Corps(i) => i, Qui::Bille(i) => nc + i };
            // préparation : rebond voulu, masses apparentes
            for c in &mut lc {
                let (ia, ib) = (rang(c.a), rang(c.b)); let ou = |q: Qui, s: &Monde| match q { Qui::Corps(i) => (s.corps[i].x, s.corps[i].y), Qui::Bille(i) => (s.billes[i].x, s.billes[i].y) }; let (pa, pb) = (ou(c.a, self), ou(c.b, self)); let ([nx, ny], (re, rmu, _)) = (c.n, c.ma.traits());
                c.pa = [c.x - pa.0, c.y - pa.1]; c.pb = [c.x - pb.0, c.y - pb.1]; let (tx, ty) = (-ny, nx); c.t = [tx, ty]; let ([ax, ay], [bx, by]) = (c.pa, c.pb);
                (c.an, c.bn, c.at, c.bt) = (ax * ny - ay * nx, bx * ny - by * nx, ax * ty - ay * tx, bx * ty - by * tx); let (a, b) = (v[ia], v[ib]);
                c.kn = 1. / (a[3] + b[3] + a[4] * c.an * c.an + b[4] * c.bn * c.bn); c.kt = 1. / (a[3] + b[3] + a[4] * c.at * c.at + b[4] * c.bt * c.bt);
                let vn = (b[0] - b[2] * by - a[0] + a[2] * ay) * nx + (b[1] + b[2] * bx - a[1] - a[2] * ax) * ny;
                let e = match (c.a, c.b) { (Qui::Bille(i), Qui::Bille(j)) => 0.86 * self.billes[i].e.min(self.billes[j].e), (_, Qui::Bille(j)) => { let q = &self.billes[j]; (re * q.e).max(if re > 0.1 { q.emin * (0.6 + 0.4 * (re * 3.).min(1.)) } else { 0. }) } _ => re };
                c.vise = if vn < -0.45 { -e * vn } else { 0. }; c.mu = if c.bb { 0.12 } else if let Some(m) = c.mb { (rmu * m.traits().1).sqrt() } else { rmu };
                let avec = match c.a { Qui::Corps(i) => self.corps[i].piece, _ => None };
                match c.b { Qui::Bille(j) if vn < -0.5 => { self.dire(Fait::Choc, Some(j), avec, -vn, c.x, c.y); self.evts.last_mut().unwrap().mat = if c.bb { Mat::Bille } else { c.ma }; } Qui::Corps(_) if vn < -0.6 => self.dire(Fait::Clac, None, avec, -vn, c.x, c.y), _ => {} }
                if let Qui::Corps(i) = c.a { match self.corps[i].toucher {
                    Toucher::Ressort { libre } => if let Qui::Bille(j) = c.b { let (cc, s) = (-sin(self.corps[i].a), cos(self.corps[i].a)); if self.t >= libre && !(nx * cc + ny * s < 0.8) {
                        self.corps[i].toucher = Toucher::Ressort { libre: self.t + 0.2 }; let b = &mut v[ib]; let (q, k) = (b[0] * s - b[1] * cc, 12.6); b[0] = cc * k + s * q * 0.7; b[1] = s * k - cc * q * 0.7; b[2] *= 0.5; self.dire_la(Fait::Ressort, j, avec, 0.); } }
                    Toucher::Bouton => if self.ouvert.is_none() { self.ouvert = Some(if self.t != 0. { self.t } else { DT }); let (x, y) = (self.corps[i].x, self.corps[i].y); let j = if let Qui::Bille(j) = c.b { Some(j) } else { None }; self.dire(Fait::Bouton, j, avec, 0., x, y); }
                    Toucher::Rien => {} } }
            }
            for _ in 0..if lc.len() > 3 { 8 } else { 4 } { for c in &mut lc {
                let (ia, ib) = (rang(c.a), rang(c.b)); let (mut a, mut b) = (v[ia], v[ib]); let ([nx, ny], [tx, ty], [ax, ay], [bx, by]) = (c.n, c.t, c.pa, c.pb);
                let (rx, ry) = (b[0] - b[2] * by - a[0] + a[2] * ay, b[1] + b[2] * bx - a[1] - a[2] * ax); let mut j = (c.vise - rx * nx - ry * ny) * c.kn; if c.jn + j < 0. { j = -c.jn; } c.jn += j;
                a[0] -= nx * j * a[3]; a[1] -= ny * j * a[3]; a[2] -= c.an * j * a[4]; b[0] += nx * j * b[3]; b[1] += ny * j * b[3]; b[2] += c.bn * j * b[4];
                let (rx, ry) = (b[0] - b[2] * by - a[0] + a[2] * ay, b[1] + b[2] * bx - a[1] - a[2] * ax); let j = (-c.surf - rx * tx - ry * ty) * c.kt; let m = c.mu * c.jn; let t = borne(c.jt + j, -m, m); let j = t - c.jt; c.jt = t;
                a[0] -= tx * j * a[3]; a[1] -= ty * j * a[3]; a[2] -= c.at * j * a[4]; b[0] += tx * j * b[3]; b[1] += ty * j * b[3]; b[2] += c.bt * j * b[4];
                v[ia] = a; v[ib] = b;
            } }
            for (b, v) in self.corps.iter_mut().zip(&v) { (b.vx, b.vy, b.w) = (v[0], v[1], v[2]); } for (b, v) in self.billes.iter_mut().zip(&v[nc..]) { (b.vx, b.vy, b.w) = (v[0], v[1], v[2]); }
            // résistance au roulement, puis sortie douce des recouvrements
            for c in &lc {
                if let (Qui::Corps(i), Qui::Bille(j)) = (c.a, c.b) { let w = self.corps[i].w; let b = &mut self.billes[j]; let r = c.ma.traits().2 * c.jn * b.ii * R; let rel = b.w - w; b.w -= borne(rel, -r, r); b.sur = Some(c.ma); b.support = Some(i); if matches!(c.ma, Mat::Feutre | Mat::Coussin) { b.vx *= 1. - 2.2 * h; } }
                let p = -c.d - 0.001; if p > 0. {
                    let im = |q: Qui, s: &Monde| match q { Qui::Corps(i) => s.corps[i].im, Qui::Bille(i) => s.billes[i].im }; let (ia, ib) = (im(c.a, self), im(c.b, self)); let s = ia + ib; let k = p * 0.22 / if s == 0. { 1. } else { s };
                    let mut bouge = |q: Qui, x: f64, y: f64| match q { Qui::Corps(i) => { let b = &mut self.corps[i]; b.x += x; b.y += y; } Qui::Bille(i) => { let b = &mut self.billes[i]; b.x += x; b.y += y; } };
                    if ia != 0. { bouge(c.a, -(c.n[0] * k * ia), -(c.n[1] * k * ia)); } if ib != 0. { bouge(c.b, c.n[0] * k * ib, c.n[1] * k * ib); }
                }
            }
        }
        self.lc = lc;
    }
}
