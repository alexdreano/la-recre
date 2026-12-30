//! De quoi bâtir un tronçon : formes, feuillages, et les solides qui vont avec, posés du même geste. Rien d'ici ne part dans le jeu : il lit le résultat.
//! Le hasard (`Graine`) est celui de `games/zou/formes.js`, tiré dans le même ordre : les solides sont donc les mêmes que dans le jeu JavaScript, ce que contrôle `pareil`.
use crate::voyage::*; use scene_paf::{geo::*, modeles::{decor::{feuille::*, forme::*, jour::Lampe}, hexa, melc}}; use std::{cell::Cell, f64::consts::{PI, TAU}};
pub const LAITON: &str = "#d9a441"; pub const BLANC: &str = "#fbf6ec";
pub struct Graine(Cell<i32>);
impl Graine {
    pub fn nouvelle(s: i32) -> Graine { Graine(Cell::new(s)) }
    pub fn r(&self) -> f64 { let s = self.0.get().wrapping_add(0x6D2B79F5); self.0.set(s); let u = |v: i32, n: u32| ((v as u32) >> n) as i32; let mut t = (s ^ u(s, 15)).wrapping_mul(1 | s); t = t.wrapping_add((t ^ u(t, 7)).wrapping_mul(61 | t)) ^ t; ((t ^ u(t, 14)) as u32) as f64 / 4294967296. }
    pub fn e(&self, a: f64, b: f64) -> f64 { a + self.r() * (b - a) } pub fn c<T: Copy>(&self, l: &[T]) -> T { l[(self.r() * l.len() as f64) as usize] }
    fn sauter(&self, n: usize) { for _ in 0..n { self.r(); } }
}
/// matière `m`, lueur `l`, souplesse au vent `s` (en mètres), brillance, arrondi des arêtes `r`, tour `ry`, côtés `n` ; `dur` : l'avion s'y cogne ; `tourne` : le motif suit z plutôt que x
#[derive(Clone, Copy)] pub struct O { pub m: u8, pub l: f64, pub s: f64, pub poli: f64, pub r: f64, pub ry: f64, pub dur: bool, pub n: usize, pub tourne: bool }
pub const D: O = O { m: UNI, l: 0., s: 0., poli: 0.25, r: 0.15, ry: 0., dur: true, n: 20, tourne: false }; pub const MOU: O = O { dur: false, ..D };
pub struct Troncon { pub nom: String, pub l: f64, pub pile: Pile, pub jardin: Jardin, d: De, pub corps: Vec<Corps>, pub courants: Vec<Courant>, pub routes: Vec<Vec<(V, bool)>>, pub iles: Vec<[f64; 3]>, pub lampes: Vec<Lampe>, /// fenêtres : coin, côté le long du mur, hauteur ; vitres : centre, largeur, hauteur
    pub rayons: Vec<[f64; 6]>, pub verres: Vec<[f64; 5]>, /// nuages : centre, taille
    pub nuages: Vec<[f64; 4]>, pub sol: Sol, mat: Rep, ry: f64 }

/* ── Formes, centrées sur l'origine sauf mention ── */
pub fn ici(x: f64, y: f64, z: f64) -> Rep { Rep { r: DROIT, p: V(x, y, z) } }
/// tour, bascule, roulis, dans cet ordre, puis place
pub fn pose(x: f64, y: f64, z: f64, ry: f64, rx: f64, rz: f64) -> Rep { Rep { r: Rot::y(ry) * Rot::x(rx) * Rot::z(rz), p: V(x, y, z) } }
fn pt(p: V, n: V, c: C3) -> Pt { Pt { p, n, c, poli: 0., lueur: 0., uv: [0.; 2], genre: UNI } }
/// un pavé aux arêtes adoucies : vingt-quatre points
pub fn pave_(w: f64, h: f64, d: f64, r: f64, c: C3) -> Pile {
    let a = [w / 2., h / 2., d / 2.]; let r = r.min(a[0] * 0.99).min(a[1] * 0.99).min(a[2] * 0.99); let mut o = Pile::default(); let id = |axe: usize, s: [usize; 3]| (axe * 8 + s[0] + s[1] * 2 + s[2] * 4) as u32; let g = |s: usize| s as f64 * 2. - 1.;
    for axe in 0..3 { for k in 0..8 { let s = [k & 1, k >> 1 & 1, k >> 2]; let mut p = [0.; 3]; let mut n = [0.; 3]; for i in 0..3 { p[i] = g(s[i]) * (a[i] - if i == axe { 0. } else { r }); } n[axe] = g(s[axe]); o.pts.push(pt(p.into(), n.into(), c)); } }
    for axe in 0..3 { let (u, v) = ((axe + 1) % 3, (axe + 2) % 3); let mk = |su: usize, sv: usize, sa: usize| { let mut s = [0; 3]; s[axe] = sa; s[u] = su; s[v] = sv; s }; for sa in 0..2 { let q = [id(axe, mk(0, 0, sa)), id(axe, mk(1, 0, sa)), id(axe, mk(1, 1, sa)), id(axe, mk(0, 1, sa))]; o.tri.push([q[0], q[1], q[2]]); o.tri.push([q[0], q[2], q[3]]); }
        if r > 0. { for su in 0..2 { for sv in 0..2 { let q = [id(u, mk(su, sv, 0)), id(u, mk(su, sv, 1)), id(v, mk(su, sv, 1)), id(v, mk(su, sv, 0))]; o.tri.push([q[0], q[1], q[2]]); o.tri.push([q[0], q[2], q[3]]); } } } }
    if r > 0. { for k in 0..8 { let s = [k & 1, k >> 1 & 1, k >> 2]; o.tri.push([id(0, s), id(1, s), id(2, s)]); } } o
}
/// un pavé tout rond : coussins, canapés, lit
pub fn coussinet(w: f64, h: f64, d: f64, r: f64, c: C3) -> Pile { pave(V(w, h, d), r, 1.6, c).en(0., -h / 2., 0.) }
/// un cylindre fermé, posé sur y = 0
pub fn fut_(r0: f64, r1: f64, h: f64, n: usize, c: C3) -> Pile { let mut o = tour(&[(r0, 0.), (r1, h)], n, c); for (y, r, s) in [(0., r0, -1.), (h, r1, 1.)] { if r < 0.03 { continue; } let k = o.pts.len() as u32; o.pts.push(pt(V(0., y, 0.), V(0., s, 0.), c)); for i in 0..=n { let a = i as f64 / n as f64 * TAU; o.pts.push(pt(V(a.cos() * r, y, a.sin() * r), V(0., s, 0.), c)); if i > 0 { o.tri.push([k, k + i as u32, k + i as u32 + 1]); } } } o }
/// une pièce tournée aux arêtes vives là où le profil tourne court
pub fn tourne(l: &[(f64, f64)], n: usize, c: C3) -> Pile { let mut o = Pile::default(); let mut a = 0; for i in 1..l.len() { let vif = i + 1 < l.len() && { let (p, q, r) = (l[i - 1], l[i], l[i + 1]); let (u, v) = (V(q.0 - p.0, q.1 - p.1, 0.).unit(), V(r.0 - q.0, r.1 - q.1, 0.).unit()); u.dot(v) < 0.35 }; if vif || i + 1 == l.len() { o.ajouter(tour(&l[a..=i].iter().map(|p| (p.0.max(1e-3), p.1)).collect::<Vec<_>>(), n, c)); a = i; } } o }
pub fn oeuf(r: f64, e: V, n: usize, c: C3) -> Pile { let mut o = boule(r, n, c); for q in &mut o.pts { q.n = V(q.n.0 / e.0, q.n.1 / e.1, q.n.2 / e.2).unit(); q.p = q.p.fois(e); } o }
/// un anneau couché dans le plan xy ; `arc` : sa part de tour, en radians
pub fn tore(r: f64, t: f64, k: usize, n: usize, arc: f64, c: C3) -> Pile { let mut o = Pile::default(); for i in 0..=n { let a = i as f64 / n as f64 * arc; for j in 0..=k { let b = j as f64 / k as f64 * TAU; let d = V(a.cos(), a.sin(), 0.); let n = d * b.cos() + V(0., 0., b.sin()); o.pts.push(pt(d * r + n * t, n, c)); if i > 0 && j > 0 { let q = (i * (k + 1) + j) as u32; let w = k as u32 + 1; o.tri.push([q - w - 1, q - 1, q]); o.tri.push([q - w - 1, q, q - w]); } } } o }
pub fn ligne(p: &[V], r: f64, n: usize, k: usize, c: C3) -> Pile { tube(&courbe(p, n.div_ceil(p.len() - 1)).into_iter().map(|p| (p, r)).collect::<Vec<_>>(), k, c) }
/// une nappe de tissu ou de bois mince, vue des deux côtés
pub fn double(p: Pile, e: f64) -> Pile { let mut q = p.clone(); for a in &mut q.pts { a.p = a.p - a.n * e; a.n = -a.n; } let mut p = p; p.ajouter(q); p }
/// découpe un contour en triangles
fn oreilles(l: &[(f64, f64)]) -> Vec<[u32; 3]> { let croix = |a: (f64, f64), b: (f64, f64), c: (f64, f64)| (b.0 - a.0) * (c.1 - a.1) - (b.1 - a.1) * (c.0 - a.0); let aire: f64 = (0..l.len()).map(|i| { let (a, b) = (l[i], l[(i + 1) % l.len()]); a.0 * b.1 - b.0 * a.1 }).sum(); let mut r: Vec<usize> = (0..l.len()).collect(); if aire < 0. { r.reverse(); } let mut o = vec![]; let mut tours = 0; let mut i = 0;
    while r.len() > 3 && tours < 9000 { tours += 1; let n = r.len(); let (a, b, c) = (r[(i + n - 1) % n], r[i % n], r[(i + 1) % n]); let k = croix(l[a], l[b], l[c]); let libre = k > 1e-12 && r.iter().all(|q| [a, b, c].contains(q) || { let p = l[*q]; !(croix(l[a], l[b], p) >= -1e-12 && croix(l[b], l[c], p) >= -1e-12 && croix(l[c], l[a], p) >= -1e-12) }); if libre || k.abs() <= 1e-12 { if libre { o.push([a as u32, b as u32, c as u32]); } r.remove(i % n); i = i.saturating_sub(1); } else { i = (i + 1) % n; } } if r.len() == 3 { o.push([r[0] as u32, r[1] as u32, r[2] as u32]); } o }
pub fn plaque(l: &[(f64, f64)], c: C3) -> Pile { Pile { pts: l.iter().map(|p| pt(V(p.0, p.1, 0.), V(0., 0., 1.), c)).collect(), tri: oreilles(l) } }
/// un contour épaissi de z = 0 à z = e
pub fn extruder(l: &[(f64, f64)], e: f64, c: C3) -> Pile { let mut o = plaque(l, c).en(0., 0., e); let mut dos = plaque(l, c); for q in &mut dos.pts { q.n = V(0., 0., -1.); } o.ajouter(dos); let n = l.len(); let aire: f64 = (0..n).map(|i| { let (a, b) = (l[i], l[(i + 1) % n]); a.0 * b.1 - b.0 * a.1 }).sum(); for i in 0..n { let (a, b) = (l[i], l[(i + 1) % n]); let d = V(b.0 - a.0, b.1 - a.1, 0.); if d.long() < 1e-9 { continue; } let m = V(d.1, -d.0, 0.).unit() * aire.signum(); let k = o.pts.len() as u32; for (p, z) in [(a, 0.), (b, 0.), (b, e), (a, e)] { o.pts.push(pt(V(p.0, p.1, z), m, c)); } o.tri.push([k, k + 1, k + 2]); o.tri.push([k, k + 2, k + 3]); } o }
/// quatre coins, une face
pub fn quatre(l: [V; 4], n: V, c: C3) -> Pile { Pile { pts: l.iter().map(|p| pt(*p, n, c)).collect(), tri: vec![[0, 1, 2], [0, 2, 3]] } }
pub fn arc(cx: f64, cy: f64, r: f64, a: f64, b: f64, n: usize) -> impl Iterator<Item = (f64, f64)> { (0..=n).map(move |i| { let t = mel(a, b, i as f64 / n as f64); (cx + r * t.cos(), cy + r * t.sin()) }) }

impl Troncon {
    pub fn neuf(nom: &str, l: f64, g: i32) -> (Troncon, Graine) { (Troncon { nom: nom.into(), l, pile: Pile::default(), jardin: Jardin::default(), d: De::nouveau(g as u64 * 13 + 5), corps: vec![], courants: vec![], routes: vec![], iles: vec![], lampes: vec![], rayons: vec![], verres: vec![], nuages: vec![], sol: Sol::Aucun, mat: ICI, ry: 0. }, Graine::nouvelle(g)) }
    /// pose une forme : à sa place dans le repère du moment, avec sa matière
    pub fn add(&mut self, p: Pile, o: O) -> &mut Self {
        let mut p = p.poser(self.mat); for q in &mut p.pts { let a = V(q.n.0.abs(), q.n.1.abs(), q.n.2.abs()); if q.genre == UNI { q.genre = o.m; q.uv = if a.1 > a.0 && a.1 > a.2 { if o.tourne { [q.p.2, q.p.0] } else { [q.p.0, q.p.2] } } else if a.0 > a.2 { [q.p.2, q.p.1] } else { [q.p.0, q.p.1] }; } if o.l != 0. { q.lueur = o.l; } if o.s != 0. { q.lueur = -o.s; } if q.poli == 0. { q.poli = o.poli; } } self.pile.ajouter(p); self
    }
    /// pareil, mais déjà en place : le repère du moment ne compte pas
    pub fn libre(&mut self, p: Pile, o: O) { let m = std::mem::replace(&mut self.mat, ICI); self.add(p, o); self.mat = m; }
    /// tout ce que pose `f` est déplacé et tourné d'un bloc
    pub fn dans(&mut self, x: f64, y: f64, z: f64, ry: f64, f: impl FnOnce(&mut Troncon)) { let (m, r) = (self.mat, self.ry); self.mat = m * Rep { r: Rot::y(ry), p: V(x, y, z) }; self.ry = r + ry; f(self); self.mat = m; self.ry = r; }
    pub fn lieu(&self, x: f64, y: f64, z: f64) -> V { self.mat * V(x, y, z) }
    /// un pavé posé sur y, avec son contact
    #[allow(clippy::too_many_arguments)] pub fn bloc(&mut self, x: f64, y: f64, z: f64, w: f64, h: f64, d: f64, c: &str, o: O) { self.blocc(x, y, z, w, h, d, hexa(c), o); }
    #[allow(clippy::too_many_arguments)] pub fn blocc(&mut self, x: f64, y: f64, z: f64, w: f64, h: f64, d: f64, c: C3, o: O) { let p = if o.r >= 0.4 { coussinet(w, h, d, o.r, c) } else { pave_(w, h, d, o.r * 0.7, c) }; self.add(p.poser(pose(x, y + h / 2., z, o.ry, 0., 0.)), o); if o.dur { self.boite(x, y + h / 2., z, w, h, d, o.ry); } }
    #[allow(clippy::too_many_arguments)] pub fn fut(&mut self, x: f64, y: f64, z: f64, r0: f64, r1: f64, h: f64, c: &str, o: O) { self.add(fut_(r0, r1, h, o.n, hexa(c)).en(x, y, z), o); if o.dur { self.cyl(x, y, z, r0.max(r1), h); } }
    pub fn boule(&mut self, x: f64, y: f64, z: f64, r: f64, c: &str, o: O) { self.add(boule(r, o.n, hexa(c)).en(x, y, z), o); if o.dur { self.rond(x, y, z, r); } }
    /* contacts */
    pub fn rond(&mut self, x: f64, y: f64, z: f64, r: f64) { let c = self.lieu(x, y, z); self.sphere(c, r); }
    pub fn sphere(&mut self, c: V, r: f64) { self.corps.push(Corps { f: Volume::Boule { c, r }, a: [c.0 - r, c.1 - r, c.2 - r, c.0 + r, c.1 + r, c.2 + r] }); }
    #[allow(clippy::too_many_arguments)] pub fn boite(&mut self, x: f64, y: f64, z: f64, w: f64, h: f64, d: f64, ry: f64) { let p = self.lieu(x, y, z); let ry = ry + self.ry; let (c, s) = (ry.cos(), ry.sin()); let pl = [[c, 0., -s, w / 2.], [-c, 0., s, w / 2.], [0., 1., 0., h / 2.], [0., -1., 0., h / 2.], [s, 0., c, d / 2.], [-s, 0., -c, d / 2.]].map(|[a, b, e, f]| [a, b, e, a * p.0 + b * p.1 + e * p.2 + f]).to_vec(); let (ex, ez) = ((c.abs() * w + s.abs() * d) / 2., (s.abs() * w + c.abs() * d) / 2.); self.corps.push(Corps { f: Volume::Plans(pl), a: [p.0 - ex, p.1 - h / 2., p.2 - ez, p.0 + ex, p.1 + h / 2., p.2 + ez] }); }
    pub fn cyl(&mut self, x: f64, y: f64, z: f64, r: f64, h: f64) { let p = self.lieu(x, y, z); self.corps.push(Corps { f: Volume::Fut { x: p.0, z: p.2, y0: p.1, y1: p.1 + h, r }, a: [p.0 - r, p.1, p.2 - r, p.0 + r, p.1 + h, p.2 + r] }); }
    /// un toit à deux pentes : le faîte suit x, ou z si `axe`
    #[allow(clippy::too_many_arguments)] pub fn prisme(&mut self, x: f64, y: f64, z: f64, w: f64, h: f64, d: f64, axe: bool) { let demi = if axe { w } else { d } / 2.; let n = h.hypot(demi); let (a, b) = (h / n, demi / n); let l: [[f64; 3]; 4] = if axe { [[a, b, 0.], [-a, b, 0.], [0., 0., 1.], [0., 0., -1.]] } else { [[0., b, a], [0., b, -a], [1., 0., 0.], [-1., 0., 0.]] }; let mut pl: Vec<[f64; 4]> = l.iter().enumerate().map(|(i, v)| { let q = if i < 2 { [x, y + h, z] } else if axe { [x, y, z + v[2] * d / 2.] } else { [x + v[0] * w / 2., y, z] }; [v[0], v[1], v[2], v[0] * q[0] + v[1] * q[1] + v[2] * q[2]] }).collect(); pl.push([0., -1., 0., -y]); self.corps.push(Corps { f: Volume::Plans(pl), a: [x - w / 2., y, z - d / 2., x + w / 2., y + h, z + d / 2.] }); }
    pub fn souffle(&mut self, x: f64, y: f64, z: f64, r: f64, h: f64, (dx, dz): (f64, f64), genre: Souffle) { self.courants.push(Courant { p: V(x, y, z), r, h, dx, dz, genre }); }
    /// une route : (x, y, z, un anneau ici)
    pub fn route(&mut self, l: &[(f64, f64, f64, bool)]) { self.routes.push(l.iter().map(|p| (V(p.0, p.1, p.2), p.3)).collect()); }
    pub fn lampe(&mut self, x: f64, y: f64, z: f64, force: f64, c: &str) { let c = hexa(c); self.lampes.push(Lampe { p: V(x, y, z), c, force, r: 0.6 }); }
    pub fn plan(&self) -> Plan { Plan { nom: self.nom.clone(), l: self.l, corps: self.corps.clone(), courants: self.courants.clone(), routes: self.routes.clone(), iles: self.iles.clone(), sol: self.sol, nuages: self.nuages.clone() } }

    /* ── Ce qui pousse. `cas` : 0 feuilles, 1 fleurs, 3 aiguilles ── */
    /// des boules de feuillage : (x, y, z, rayon, aplatissement)
    #[allow(clippy::too_many_arguments)] pub fn boules(&mut self, h: &Graine, l: &[(f64, f64, f64, f64, f64)], n: usize, taille: f64, [bas, haut]: [&str; 2], cas: u8, souple: f64) {
        let tot: f64 = l.iter().map(|q| q.3 * q.3).sum(); let (a, b) = (hexa(bas), hexa(haut)); let motif = [FEUILLES, BOUTONS, PALME, AIGUILLES][cas as usize]; let k = l.len() as f64; let c0 = l.iter().fold(NUL, |s, q| s + V(q.0, q.1, q.2) * (1. / k)); let vert = melc(hexa("#2f7a45"), hexa("#8fc65a"), 0.4);
        for (x, y, z, r, ap) in l { let m = ((n as f64 * r * r / tot + 0.5).floor() as usize).max(3); h.sauter(9 * m); let c = V(*x, *y, *z); let d = &mut self.d; let base = d.entre(-0.12, 0.12); let taille = taille * 1.12; let m = m + m / 4;
            for i in 0..m { let u = 1. - 1.86 * (i as f64 + 0.5) / m as f64; let t = i as f64 * 2.39996 + base * 40.; let q = (1. - u * u).sqrt(); let dir = V(q * t.cos(), u, q * t.sin()); let p = c + V(dir.0, dir.1 * ap, dir.2) * *r * d.entre(0.74, 1.05); let n = (dir * 0.7 + (p - c0).unit() * 0.4 + V(0., 0.15, 0.)).unit(); let clair = b01(0.46 + dir.1 * 0.4 + base + d.entre(-0.2, 0.2)); let feuille = cas == 1 && i % 5 == 0; let teinte = if feuille { fois(vert, 0.7 + 0.5 * clair) } else { melc(a, b, clair) }; self.jardin.cartes.push(Carte { p, taille: taille * d.entre(0.8, 1.2), n, motif: if feuille { FEUILLES } else { motif }, roule: d.entre(0., TAU), c: teinte, vent: (souple * 4.).min(1.) }); }
            self.jardin.touffes.push((c, r * (0.45 + 0.4 * ap), melc(a, b, 0.4))); }
    }
    /// une palme arquée, de la base vers la pointe : une nervure et ses folioles
    #[allow(clippy::too_many_arguments)] pub fn palme(&mut self, x: f64, y: f64, z: f64, az: f64, long: f64, large: f64, tombe: f64, c: &str, souple: f64) {
        let c = hexa(c); let (ca, sa) = (az.cos(), az.sin()); let en = |t: f64| V(x + ca * long * (t * 1.5).sin() * 0.95, y + long * (0.45 * t - tombe * t * t), z + sa * long * (t * 1.5).sin() * 0.95); let cote = V(-sa, 0., ca); let mut o = Pile::default(); let n = 12;
        for i in 0..n { let t = 0.1 + 0.88 * i as f64 / n as f64; let p = en(t); let av = (en(t + 0.05) - p).unit(); let l = large * 0.62 * (1.75 * (t * 1.25).min(1.)).sin().max(0.2) * (1.15 - 0.45 * t); for s in [-1., 1.] { let dir = (cote * s + av * 0.75 - V(0., 0.22 + 0.3 * t, 0.)).unit(); let e = av * (long * 0.052); let bout = p + dir * l; let nn = { let q = dir.croix(av) * -s; if q.1 < 0. { -q } else { q } }.unit(); let k = fois(c, 0.62 + 0.55 * t); let v = o.pts.len() as u32; for (q, k, f) in [(p - e, k, 0.6), (p + e, k, 0.6), (p.vers(bout, 0.55) + e * 0.5, k, 0.8), (bout, fois(k, 1.25), 1.)] { let mut a = pt(q, (nn + V(0., 0.25, 0.)).unit(), k); a.lueur = -souple * t * t * f; o.pts.push(a); } o.tri.push([v, v + 1, v + 2]); o.tri.push([v, v + 2, v + 3]); } }
        let mut o = double(o, 0.012); let mut nerv = tube(&(0..=6).map(|i| { let t = i as f64 / 6.; (en(t), 0.045 * long.sqrt() * (1.1 - t)) }).collect::<Vec<_>>(), 5, fois(c, 1.1)); for (i, q) in nerv.pts.iter_mut().enumerate() { let t = (i / 6) as f64 / 6.; q.lueur = -souple * t * t * 0.6; } o.ajouter(nerv); for q in &mut o.pts { if q.lueur == 0. { q.lueur = -0.001; } } self.libre(o.poli(0.3), MOU); let m = en(0.6); self.jardin.touffes.push((m, large * 0.28, c));
    }
}
/// le tissu plissé suspendu : `axe`, le long de z
#[allow(clippy::too_many_arguments)] pub fn rideau(t: &mut Troncon, x: f64, y: f64, z: f64, w: f64, h: f64, c: &str, axe: bool, amp: f64, m: u8) {
    let mut p = nappe(45, 9, hexa(c), |a, v| { let u = (a - 0.5) * w; V(u * (1. - 0.16 * (v * PI).sin()), -v * h, ((a - 0.5) * PI * 9.).sin() * 0.28 * (0.6 + v * 0.5)) }); for q in &mut p.pts { q.lueur = -amp * b01(-q.p.1 / h) - 0.001; } t.add(double(p, 0.05).poser(pose(x, y, z, if axe { PI / 2. } else { 0. }, 0., 0.)), O { m, poli: 0.05, ..MOU });
}
pub fn suivi(l: &[(f64, f64, f64)], r: f64) -> Vec<(f64, f64, f64, f64, f64)> { l.iter().map(|p| (p.0, p.1, p.2, r, 0.86)).collect() }
