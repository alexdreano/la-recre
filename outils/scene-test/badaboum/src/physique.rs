//! Le petit moteur physique de Badaboum : des formes convexes posées les unes sur les autres, dans le plan (x, y).
//! Chaque pas cherche les contacts, puis les résout en plusieurs sous-pas, avec des appuis légèrement souples : la tour plie et oscille avant de céder.
use std::collections::BTreeMap; type P = [f64; 2];
/* ── Réglages faciles à retoucher ── */
const G: f64 = 13.; const SOUS: usize = 8; const HZ: f64 = 30.; const AMORTI: f64 = 2.; pub const FROTTE: f64 = 0.85; const PENCHE: f64 = 1.5; const MARGE: f64 = 0.05; const ENFONCE: f64 = 0.006; const POUSSE: f64 = 3.;
#[derive(Clone, Copy)] struct Doux { taux: f64, masse: f64, garde: f64 } fn doux(hz: f64, z: f64, h: f64) -> Doux { let w = 2. * std::f64::consts::PI * hz; let a = 2. * z + h * w; let b = h * w * a; let c = 1. / (1. + b); Doux { taux: w / a, masse: b * c, garde: c } }
#[derive(Clone, Default)] pub struct Convexe { pub v: Vec<P>, n: Vec<P>, pub x0: f64, pub x1: f64, pub y0: f64, pub y1: f64 }
/// un corps : ses formes sont données depuis le milieu de son pied ; il tourne autour de son centre de gravité
#[derive(Clone)] pub struct Corps { pub id: u32, cx: f64, cy: f64, pub m: f64, i: f64, pub x: f64, pub y: f64, pub a: f64, pub vx: f64, pub vy: f64, pub w: f64, pub fixe: bool, pub dort: f64, pub touche: bool, formes: Vec<Convexe>, pub monde: Vec<Convexe>, pub x0: f64, pub x1: f64, pub y0: f64, pub y1: f64, avant: [f64; 3] }
#[derive(Clone, Copy)] pub struct Pose { pub x: f64, pub y: f64, pub a: f64, pub densite: f64, /// un objet lesté est plus stable
    pub bas: f64, pub fixe: bool, pub miroir: bool }
pub const POSE: Pose = Pose { x: 0., y: 0., a: 0., densite: 1., bas: 0., fixe: false, miroir: false };
impl Corps {
    pub fn nouveau(formes: &[Vec<P>], o: Pose) -> Corps {
        let formes: Vec<Vec<P>> = formes.iter().map(|f| if o.miroir { f.iter().rev().map(|p| [-p[0], p[1]]).collect() } else { f.clone() }).collect(); let (mut a, mut cx, mut cy, mut i) = (0., 0., 0., 0.); // aire, centre et inertie de l'ensemble
        for f in &formes { for k in 0..f.len() { let ([x0, y0], [x1, y1]) = (f[k], f[(k + 1) % f.len()]); let c = x0 * y1 - x1 * y0; a += c / 2.; cx += (x0 + x1) * c / 6.; cy += (y0 + y1) * c / 6.; i += c * (x0 * x0 + x0 * x1 + x1 * x1 + y0 * y0 + y0 * y1 + y1 * y1) / 12.; } } cx /= a; cy /= a; i -= a * (cx * cx + cy * cy); cy *= 1. - o.bas;
        let formes: Vec<Convexe> = formes.iter().map(|f| Convexe { v: f.iter().map(|p| [p[0] - cx, p[1] - cy]).collect(), n: (0..f.len()).map(|k| { let (p, q) = (f[k], f[(k + 1) % f.len()]); let (dx, dy) = (q[0] - p[0], q[1] - p[1]); let l = libm::hypot(dx, dy); [dy / l, -dx / l] }).collect(), ..Default::default() }).collect();
        let mut c = Corps { id: 0, cx, cy, m: a * o.densite, i: i * o.densite, x: 0., y: 0., a: o.a, vx: 0., vy: 0., w: 0., fixe: o.fixe, dort: 0., touche: false, monde: formes.clone(), formes, x0: 0., x1: 0., y0: 0., y1: 0., avant: [0.; 3] }; let (co, si) = (libm::cos(o.a), libm::sin(o.a)); c.x = o.x + co * cx - si * cy; c.y = o.y + si * cx + co * cy; c.maj(); c
    }
    fn im(&self) -> f64 { if self.fixe { 0. } else { 1. / self.m } } fn ii(&self) -> f64 { if self.fixe { 0. } else { 1. / self.i } }
    /// le milieu du pied
    pub fn pied(&self) -> P { let (c, s) = (libm::cos(self.a), libm::sin(self.a)); [self.x - c * self.cx + s * self.cy, self.y - s * self.cx - c * self.cy] }
    fn maj(&mut self) { let (c, s) = (libm::cos(self.a), libm::sin(self.a)); (self.x0, self.y0, self.x1, self.y1) = (1e9, 1e9, -1e9, -1e9); for (f, m) in self.formes.iter().zip(&mut self.monde) { (m.x0, m.y0, m.x1, m.y1) = (1e9, 1e9, -1e9, -1e9); for i in 0..f.v.len() { let ([px, py], [nx, ny]) = (f.v[i], f.n[i]); let q = [self.x + c * px - s * py, self.y + s * px + c * py]; m.v[i] = q; m.n[i] = [c * nx - s * ny, s * nx + c * ny]; m.x0 = m.x0.min(q[0]); m.x1 = m.x1.max(q[0]); m.y0 = m.y0.min(q[1]); m.y1 = m.y1.max(q[1]); } self.x0 = self.x0.min(m.x0); self.x1 = self.x1.max(m.x1); self.y0 = self.y0.min(m.y0); self.y1 = self.y1.max(m.y1); } }
    /// le morceau le plus haut
    pub fn sommet(&self) -> &Convexe { self.monde.iter().reduce(|a, b| if b.y1 > a.y1 { b } else { a }).unwrap() }
}
/// l'arête de A la plus éloignée de B
fn ecart(a: &Convexe, b: &Convexe) -> (f64, usize) { let mut m = (-1e9, 0); for i in 0..a.v.len() { let (n, v) = (a.n[i], a.v[i]); let d = b.v.iter().map(|p| (p[0] - v[0]) * n[0] + (p[1] - v[1]) * n[1]).fold(1e9, f64::min); if d > m.0 { m = (d, i); } } m }
/// jusqu'à deux points de contact entre deux formes ; la normale va de A vers B
fn croiser(a: &Convexe, b: &Convexe) -> Option<(P, Vec<[f64; 3]>)> {
    let (ea, ia) = ecart(a, b); if ea > MARGE { return None; } let (eb, ib) = ecart(b, a); if eb > MARGE { return None; } let inv = eb > ea + 0.002; let (p, q, i) = if inv { (b, a, ib) } else { (a, b, ia) }; let [nx, ny] = p.n[i]; let (o, f) = (p.v[i], p.v[(i + 1) % p.v.len()]); let j = (0..q.n.len()).min_by(|x, y| (q.n[*x][0] * nx + q.n[*x][1] * ny).total_cmp(&(q.n[*y][0] * nx + q.n[*y][1] * ny))).unwrap();
    let (tx, ty) = (-ny, nx); let long = (f[0] - o[0]) * tx + (f[1] - o[1]) * ty; let (r, s) = (q.v[j], q.v[(j + 1) % q.v.len()]); let u = (r[0] - o[0]) * tx + (r[1] - o[1]) * ty; let v = (s[0] - o[0]) * tx + (s[1] - o[1]) * ty; let (lo, hi) = (u.min(v).max(0.), u.max(v).min(long)); if lo > hi { return None; }
    let mut pts = vec![]; for t in if hi - lo < 0.01 { vec![(lo + hi) / 2.] } else { vec![lo, hi] } { let k = if (v - u).abs() < 1e-9 { 0. } else { (t - u) / (v - u) }; let w = [r[0] + (s[0] - r[0]) * k, r[1] + (s[1] - r[1]) * k]; let d = (w[0] - o[0]) * nx + (w[1] - o[1]) * ny; if d <= MARGE { pts.push([w[0] - nx * d / 2., w[1] - ny * d / 2., d]); } } if pts.is_empty() { None } else { Some((if inv { [-nx, -ny] } else { [nx, ny] }, pts)) }
}
#[derive(Clone, Copy)] struct Pt { x: f64, y: f64, a: P, b: P, s0: f64, na: f64, nb: f64, ta: f64, tb: f64, mn: f64, mt: f64, jn: f64, jt: f64 }
#[derive(Clone)] pub struct Contact { ia: usize, ib: usize, pub a: u32, pub b: u32, pub n: P, pts: Vec<Pt> }
#[derive(Clone, Copy, Debug)] pub struct Choc { pub a: u32, pub b: u32, pub v: f64, pub x: f64, pub y: f64 }
pub struct Monde2 { pub corps: Vec<Corps>, pub contacts: BTreeMap<(u32, u32, usize, usize), Contact>, pub chocs: Vec<Choc>, suite: u32, pub frotte: f64 }
fn elan(corps: &mut [Corps], c: &Contact, p: &Pt, jn: f64, jt: f64) { let [nx, ny] = c.n; let (x, y) = (nx * jn - ny * jt, ny * jn + nx * jt); let a = &mut corps[c.ia]; if !a.fixe { a.vx -= x / a.m; a.vy -= y / a.m; a.w -= (p.na * jn + p.ta * jt) / a.i; } let b = &mut corps[c.ib]; if !b.fixe { b.vx += x / b.m; b.vy += y / b.m; b.w += (p.nb * jn + p.tb * jt) / b.i; } }
fn resoudre(corps: &mut [Corps], c: &mut Contact, h: f64, mou: Option<Doux>, frotte: f64) {
    let [nx, ny] = c.n; let (da, db) = { let (a, b) = (&corps[c.ia], &corps[c.ib]); (a.a - a.avant[2], b.a - b.avant[2]) };
    for k in 0..c.pts.len() { let mut p = c.pts[k]; let (a, b) = (&corps[c.ia], &corps[c.ib]); let dx = b.x - b.avant[0] - a.x + a.avant[0] + p.b[0] - db * p.b[1] - p.a[0] + da * p.a[1]; let dy = b.y - b.avant[1] - a.y + a.avant[1] + p.b[1] + db * p.b[0] - p.a[1] - da * p.a[0]; let s = p.s0 + dx * nx + dy * ny; let (biais, masse, garde) = if s > 0. { (s / h, 1., 0.) } else if let Some(m) = mou { ((m.taux * (s + ENFONCE).min(0.)).max(-POUSSE), m.masse, m.garde) } else { (0., 1., 0.) }; // les corps ne se traversent pas
        let vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + p.nb * b.w - p.na * a.w; let j = (-p.mn * masse * (vn + biais) - garde * p.jn).max(-p.jn); p.jn += j; c.pts[k] = p; elan(corps, c, &p, j, 0.); }
    for k in 0..c.pts.len() { let mut p = c.pts[k]; let (a, b) = (&corps[c.ia], &corps[c.ib]); let vt = -(b.vx - a.vx) * ny + (b.vy - a.vy) * nx + p.tb * b.w - p.ta * a.w; let max = frotte * p.jn; let j = (p.jt - p.mt * vt).min(max).max(-max) - p.jt; p.jt += j; c.pts[k] = p; elan(corps, c, &p, 0., j); }
}
impl Monde2 {
    pub fn nouveau() -> Monde2 { Monde2 { corps: vec![], contacts: BTreeMap::new(), chocs: vec![], suite: 0, frotte: FROTTE } }
    pub fn ajouter(&mut self, mut c: Corps) -> u32 { self.suite += 1; c.id = self.suite; self.corps.push(c); self.suite } pub fn c(&self, id: u32) -> &Corps { self.corps.iter().find(|c| c.id == id).unwrap() } pub fn cm(&mut self, id: u32) -> &mut Corps { self.corps.iter_mut().find(|c| c.id == id).unwrap() }
    pub fn oter(&mut self, id: u32) { self.corps.retain(|c| c.id != id); self.contacts.retain(|_, c| c.a != id && c.b != id); }
    /// avance de dt secondes (un soixantième, en général) ; remplit `chocs` avec les nouveaux contacts
    pub fn pas(&mut self, dt: f64) {
        self.chocs.clear(); for c in &mut self.corps { c.touche = false; } let mut neufs = BTreeMap::new(); let n = self.corps.len();
        for i in 0..n { for j in i + 1..n { let (a, b) = (&self.corps[i], &self.corps[j]); let e = MARGE; let loin = |p: [f64; 4], q: [f64; 4]| p[0] > q[1] + e || q[0] > p[1] + e || p[2] > q[3] + e || q[2] > p[3] + e; if a.fixe && b.fixe || loin([a.x0, a.x1, a.y0, a.y1], [b.x0, b.x1, b.y0, b.y1]) { continue; } let mut touche = false;
            for k in 0..a.monde.len() { for l in 0..b.monde.len() { let (p, q) = (&a.monde[k], &b.monde[l]); if loin([p.x0, p.x1, p.y0, p.y1], [q.x0, q.x1, q.y0, q.y1]) { continue; } let Some(([nx, ny], pts)) = croiser(p, q) else { continue }; let cle = (a.id, b.id, k, l); let vieux = self.contacts.get(&cle); let im = a.im() + b.im(); let (tx, ty) = (-ny, nx); let mut v = 0f64;
                let l: Vec<Pt> = pts.iter().map(|&[x, y, s]| { let (ax, ay, bx, by) = (x - a.x, y - a.y, x - b.x, y - b.y); let (na, nb, ta, tb) = (ax * ny - ay * nx, bx * ny - by * nx, ax * ty - ay * tx, bx * ty - by * tx); v = v.min((b.vx - b.w * by - a.vx + a.w * ay) * nx + (b.vy + b.w * bx - a.vy - a.w * ax) * ny); let o = vieux.and_then(|v| v.pts.iter().find(|o| (o.x - x).abs() + (o.y - y).abs() < 0.12)); Pt { x, y, a: [ax, ay], b: [bx, by], s0: s - ((bx - ax) * nx + (by - ay) * ny), na, nb, ta, tb, mn: 1. / (im + na * na * a.ii() + nb * nb * b.ii()), mt: 1. / (im + ta * ta * a.ii() + tb * tb * b.ii()), jn: o.map_or(0., |o| o.jn), jt: o.map_or(0., |o| o.jt) } }).collect();
                touche = true; if vieux.is_none() && v < -0.8 { self.chocs.push(Choc { a: a.id, b: b.id, v: -v, x: pts[0][0], y: pts[0][1] }); } neufs.insert(cle, Contact { ia: i, ib: j, a: a.id, b: b.id, n: [nx, ny], pts: l }); } } if touche { self.corps[i].touche = true; self.corps[j].touche = true; } } }
        let h = dt / SOUS as f64; let (mou, dur) = (doux(HZ, AMORTI, h), doux(HZ * 1.6, AMORTI, h)); let (fw, fv) = (1. / (1. + h * PENCHE), 1. / (1. + h * 0.02)); let mut l: Vec<Contact> = neufs.values().cloned().collect(); let corps = &mut self.corps; let f = self.frotte; for c in corps.iter_mut() { c.avant = [c.x, c.y, c.a]; }
        for n in 0..SOUS { for c in corps.iter_mut().filter(|c| !c.fixe) { c.vy -= G * h; c.vx *= fv; c.w *= fw; } for c in &l { for p in &c.pts { elan(corps, c, p, p.jn, p.jt); } } let un = |c: &mut Contact, corps: &mut Vec<Corps>| { let m = if corps[c.ia].fixe || corps[c.ib].fixe { dur } else { mou }; resoudre(corps, c, h, Some(m), f); }; if n % 2 == 1 { for c in l.iter_mut().rev() { un(c, corps); } } else { for c in l.iter_mut() { un(c, corps); } } for c in corps.iter_mut().filter(|c| !c.fixe) { c.x += c.vx * h; c.y += c.vy * h; c.a += c.w * h; } for c in l.iter_mut() { resoudre(corps, c, h, None, f); } }
        for c in corps.iter_mut().filter(|c| !c.fixe) { c.maj(); c.dort = if c.vx.abs() + c.vy.abs() + c.w.abs() < 0.12 { c.dort + dt } else { 0. }; } self.contacts = neufs.into_keys().zip(l).collect();
    }
}
#[cfg(test)] mod essais { use super::*; fn b(l: f64, h: f64) -> Vec<P> { vec![[-l, 0.], [l, 0.], [l, h], [-l, h]] }
    #[test] fn une_pile_tient_debout() { let mut m = Monde2::nouveau(); m.ajouter(Corps::nouveau(&[b(20., 1.)], Pose { y: -1., fixe: true, ..POSE })); let l: Vec<u32> = (0..8).map(|i| m.ajouter(Corps::nouveau(&[b(1., 1.)], Pose { y: i as f64 * 1.02, ..POSE }))).collect(); for _ in 0..600 { m.pas(1. / 60.); } let h = m.c(l[7]).pied(); assert!((h[1] - 7.).abs() < 0.1 && h[0].abs() < 0.05, "{h:?}"); assert!(m.c(l[7]).dort > 1.); }
    #[test] fn un_objet_au_bord_bascule() { let mut m = Monde2::nouveau(); m.ajouter(Corps::nouveau(&[b(1., 1.)], Pose { y: -1., fixe: true, ..POSE })); let o = m.ajouter(Corps::nouveau(&[b(1., 1.)], Pose { x: 1.3, ..POSE })); for _ in 0..90 { m.pas(1. / 60.); } assert!(m.c(o).y < -1.); }
}
