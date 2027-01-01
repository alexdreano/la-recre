//! Des objets fabriqués pendant la partie, quand le relevé ne suffit pas (décor tiré au hasard, pièces en nombre variable).
//! `Volume` : les formes de base de Three.js, sommet pour sommet, à déplacer, colorer et réunir. `Maquette` : on empile des volumes colorés, tout finit en deux formes, mate et lumineuse. `Tuyau` : un corps souple, redessiné à chaque image.
//! Une forme n'est jamais libérée : réserver ses places une fois (`Volume::forme`), puis les réécrire (`verser`).
use crate::{calcul::*, monde::{Attribut, Forme}}; use libm::{acos, cos, hypot, sin, sqrt}; use scene_paf::geo::V; use std::{collections::HashMap, f64::consts::PI};
type P3 = [f32; 3]; fn f3(v: V) -> P3 { [v.0 as f32, v.1 as f32, v.2 as f32] } fn v3(p: P3) -> V { V(p[0] as f64, p[1] as f64, p[2] as f64) } fn signe(v: f64) -> f64 { if v > 0. { 1. } else if v < 0. { -1. } else { 0. } }
/// des triangles : places, normales, repères de texture, couleurs (linéaires)
#[derive(Clone, Debug, Default)] pub struct Volume { pub p: Vec<P3>, pub n: Vec<P3>, pub u: Vec<[f32; 2]>, pub c: Vec<P3>, pub i: Vec<u32> }
impl Volume {
    /// ajoute un sommet blanc ; les triangles s'ajoutent dans `i`
    pub fn sommet(&mut self, p: V, n: V, u: f64, v: f64) { self.p.push(f3(p)); self.n.push(f3(n)); self.u.push([u as f32, v as f32]); self.c.push([1.; 3]); }
    /// une grille de `l` × `h` cases, dont les sommets ont été posés rangée par rangée
    fn grille(&mut self, b: usize, l: usize, h: usize, f: impl Fn(u32, u32, u32, u32) -> [u32; 6]) { for j in 0..h { for i in 0..l { let a = (b + j * (l + 1) + i) as u32; let c = a + l as u32 + 1; self.i.extend(f(a, a + 1, c, c + 1)); } } }
    /// `BoxGeometry`, coupée en a × b × c
    pub fn boite(l: f64, h: f64, p: f64, a: usize, b: usize, c: usize) -> Volume { let mut s = Volume::default();
        for (u, v, w, su, sv, du, dv, prof, nu, nv) in [(2, 1, 0, -1., -1., p, h, l, c, b), (2, 1, 0, 1., -1., p, h, -l, c, b), (0, 2, 1, 1., 1., l, p, h, a, c), (0, 2, 1, 1., -1., l, p, -h, a, c), (0, 1, 2, 1., -1., l, h, p, a, b), (0, 1, 2, -1., -1., l, h, -p, a, b)] {
            let d = s.p.len(); for j in 0..=nv { for i in 0..=nu { let (x, y) = (i as f64 / nu as f64, j as f64 / nv as f64); let mut q = [0.; 3]; q[u] = (x - 0.5) * du * su; q[v] = (y - 0.5) * dv * sv; q[w] = prof / 2.; let mut n = [0.; 3]; n[w] = signe(prof); s.sommet(q.into(), n.into(), x, 1. - y); } } s.grille(d, nu, nv, |a, b, c, d| [a, c, b, c, d, b]); } s }
    /// `RoundedBoxGeometry` : `n` facettes par arrondi de rayon `r`. Sans repère de texture
    pub fn arrondie(l: f64, h: f64, p: f64, n: usize, r: f64) -> Volume { let r = r.min(l / 2.).min(h / 2.).min(p / 2.); let k = n * 2 + 1; if n == 0 { return Volume::boite(l, h, p, 1, 1, 1); } let s = Volume::boite(1., 1., 1., k, k, k); let d = 0.5 / k as f64; let b = V(l / 2. - r, h / 2. - r, p / 2. - r);
        // les six faces se partagent leurs arêtes : mêmes places, mêmes normales
        let m = |v: f32| ((v as f64 + 0.5) * k as f64).round() as usize; let mut vus: HashMap<[usize; 3], u32> = HashMap::new(); let mut t = Volume::default();
        s.i.iter().for_each(|&i| { let q = s.p[i as usize]; let j = *vus.entry(q.map(m)).or_insert_with(|| { let q = v3(q); let c = V(signe(q.0), signe(q.1), signe(q.2)); let n = V(q.0 - c.0 * d, q.1 - c.1 * d, q.2 - c.2 * d).unit(); t.sommet(V(b.0 * c.0, b.1 * c.1, b.2 * c.2) + n * r, n, 0., 0.); t.p.len() as u32 - 1 }); t.i.push(j); }); t }
    /// `CylinderGeometry` : rayon du haut, rayon du bas ; un cône si l'un des deux est nul
    pub fn cylindre(haut: f64, bas: f64, h: f64, n: usize, etages: usize, ouvert: bool) -> Volume { let mut s = Volume::default(); let pente = (bas - haut) / h; for j in 0..=etages { let v = j as f64 / etages as f64; let r = v * (bas - haut) + haut; for i in 0..=n { let u = i as f64 / n as f64; let (a, b) = (sin(u * 2. * PI), cos(u * 2. * PI)); s.sommet(V(r * a, -v * h + h / 2., r * b), V(a, pente, b).unit(), u, 1. - v); } }
        for i in 0..n { for j in 0..etages { let (a, b, c, d) = ((j * (n + 1) + i) as u32, ((j + 1) * (n + 1) + i) as u32, ((j + 1) * (n + 1) + i) as u32 + 1, (j * (n + 1) + i) as u32 + 1); if haut > 0. || j != 0 { s.i.extend([a, b, d]); } if bas > 0. || j + 1 != etages { s.i.extend([b, c, d]); } } }
        if !ouvert { for (r, k) in [(haut, 1.), (bas, -1.)] { if r <= 0. { continue; } let c = s.p.len() as u32; let m = n as u32; for _ in 0..n { s.sommet(V(0., h / 2. * k, 0.), V(0., k, 0.), 0.5, 0.5); } for i in 0..=n { let t = i as f64 / n as f64 * 2. * PI; s.sommet(V(r * sin(t), h / 2. * k, r * cos(t)), V(0., k, 0.), cos(t) * 0.5 + 0.5, sin(t) * 0.5 * k + 0.5); } for i in 0..m { s.i.extend(if k > 0. { [c + m + i, c + m + i + 1, c + i] } else { [c + m + i + 1, c + m + i, c + i] }); } } } s }
    pub fn cone(r: f64, h: f64, n: usize, etages: usize, ouvert: bool) -> Volume { Volume::cylindre(0., r, h, n, etages, ouvert) }
    pub fn sphere(r: f64, l: usize, h: usize) -> Volume { Volume::calotte(r, l, h, PI) }
    /// `SphereGeometry` arrêtée à l'angle `fin` depuis le haut (π : toute la boule, π / 2 : un dôme)
    pub fn calotte(r: f64, l: usize, h: usize, fin: f64) -> Volume { let (l, h) = (l.max(3), h.max(2)); let mut s = Volume::default(); for j in 0..=h { let v = j as f64 / h as f64; let du = if j == 0 { 0.5 / l as f64 } else if j == h && fin >= PI { -0.5 / l as f64 } else { 0. }; for i in 0..=l { let u = i as f64 / l as f64; let q = V(-cos(u * 2. * PI) * sin(v * fin), cos(v * fin), sin(u * 2. * PI) * sin(v * fin)); s.sommet(q * r, q.unit(), u + du, 1. - v); } } for j in 0..h { for i in 0..l { let a = (j * (l + 1) + i) as u32; let (b, c) = (a + 1, a + l as u32 + 1); if j != 0 { s.i.extend([b, a, c + 1]); } if j != h - 1 || fin < PI { s.i.extend([a, c, c + 1]); } } } s }
    /// `LatheGeometry` : un profil (distance à l'axe, hauteur) qui tourne
    pub fn tour(profil: &[[f64; 2]], n: usize) -> Volume { let mut s = Volume::default(); let m = profil.len(); let pas: Vec<V> = profil.windows(2).map(|w| V(w[1][1] - w[0][1], w[0][0] - w[1][0], 0.)).collect(); let no: Vec<V> = (0..m).map(|i| if i == 0 { pas[0].unit() } else if i == m - 1 { pas[m - 2] } else { (pas[i - 1] + pas[i]).unit() }).collect();
        for i in 0..=n { let a = i as f64 / n as f64 * 2. * PI; let (x, z) = (sin(a), cos(a)); for (j, q) in profil.iter().enumerate() { s.sommet(V(q[0] * x, q[1], q[0] * z), V(no[j].0 * x, no[j].1, no[j].0 * z), i as f64 / n as f64, j as f64 / (m - 1) as f64); } } s.grille(0, m - 1, n, |a, b, c, d| [a, c, b, d, b, c]); s }
    /// `TorusGeometry`, debout : son trou regarde vers z
    pub fn tore(r: f64, e: f64, n: usize, l: usize) -> Volume { let mut s = Volume::default(); for j in 0..=n { let v = j as f64 / n as f64 * 2. * PI; for i in 0..=l { let u = i as f64 / l as f64 * 2. * PI; s.sommet(V((r + e * cos(v)) * cos(u), (r + e * cos(v)) * sin(u), e * sin(v)), V(cos(v) * cos(u), cos(v) * sin(u), sin(v)), i as f64 / l as f64, j as f64 / n as f64); } } s.grille(0, l, n, |a, b, c, d| [c, a, d, a, b, d]); s }
    /// `CircleGeometry` : un disque tourné vers z, commencé à l'angle `debut`
    pub fn disque(r: f64, n: usize, debut: f64) -> Volume { let mut s = Volume::default(); let z = V(0., 0., 1.); s.sommet(V(0., 0., 0.), z, 0.5, 0.5); for i in 0..=n { let a = debut + i as f64 / n as f64 * 2. * PI; s.sommet(V(r * cos(a), r * sin(a), 0.), z, cos(a) / 2. + 0.5, sin(a) / 2. + 0.5); } for i in 1..=n as u32 { s.i.extend([i, i + 1, 0]); } s }
    /// `RingGeometry` : une couronne de `r0` à `r1`, tournée vers z, en `k` rangs
    pub fn couronne(r0: f64, r1: f64, n: usize, k: usize) -> Volume { let mut s = Volume::default(); for j in 0..=k { let r = r0 + (r1 - r0) * j as f64 / k as f64; for i in 0..=n { let a = i as f64 / n as f64 * 2. * PI; let (x, y) = (r * cos(a), r * sin(a)); s.sommet(V(x, y, 0.), V(0., 0., 1.), (x / r1 + 1.) / 2., (y / r1 + 1.) / 2.); } } s.grille(0, n, k, |a, b, c, d| [a, c, b, c, d, b]); s }
    /// `CapsuleGeometry` : rayon, longueur entre les deux dômes, finesse des dômes, côtés
    pub fn capsule(r: f64, l: f64, k: usize, n: usize) -> Volume { let mut p: Vec<[f64; 2]> = vec![]; for (y, a) in [(-l / 2., PI * 1.5), (l / 2., 0.)] { for i in 0..=k * 2 { let t = a + i as f64 / (k * 2) as f64 * PI / 2.; let q = [r * cos(t), y + r * sin(t)]; if p.last() != Some(&q) { p.push(q); } } } Volume::tour(&p, n) }
    /// `ExtrudeGeometry` : une plaque découpée, sans trou, d'épaisseur totale `h`, centrée, tournée vers z. Son bord est arrondi vers l'intérieur sur `b`, en `m` facettes. Sans repère de texture
    pub fn plaque(t: &Trace, h: f64, b: f64, m: usize) -> Volume { Volume::moule(t, h, b, m, true) }
    /// `ExtrudeGeometry` telle quelle, recentrée : son bord s'arrondit vers l'extérieur sur `b` (`bevelSize` et `bevelThickness`), `h` compris. Mêmes sommets, dans le même ordre
    pub fn extrusion(t: &Trace, h: f64, b: f64, m: usize) -> Volume { Volume::moule(t, h, b, m, false) }
    fn moule(t: &Trace, h: f64, b: f64, m: usize, dedans: bool) -> Volume {
        let mut l = t.l.clone(); let n = l.len(); let av = |i: usize| (i + n - 1) % n; let aire: f64 = (0..n).map(|i| l[av(i)][0] * l[i][1] - l[i][0] * l[av(i)][1]).sum(); if aire > 0. { l.reverse(); } if l.first() == l.last() { l.pop(); } let n = l.len(); let av = |i: usize| (i + n - 1) % n; let faces = crate::decoupe::trianguler(&l);
        // de combien chaque coin rentre quand le bord rentre de 1. Deux points presque confondus (la fin d'un arc, un tour refermé) : les mêmes cas que Three.js
        let dec: Vec<[f64; 2]> = (0..n).map(|i| { let (p, a, b) = (l[i], l[av(i)], l[(i + 1) % n]); let (ax, ay, bx, by) = (p[0] - a[0], p[1] - a[1], b[0] - p[0], b[1] - p[1]); let k = ax * by - ay * bx; let (la, lb) = (hypot(ax, ay), hypot(bx, by));
            if k.abs() > f64::EPSILON { let (sx, sy) = (a[0] - ay / la, a[1] + ax / la); let (ex, ey) = (b[0] - by / lb, b[1] + bx / lb); let s = ((ex - sx) * by - (ey - sy) * bx) / k; let (x, y) = (sx + ax * s - p[0], sy + ay * s - p[1]); let q = x * x + y * y; let q = if q <= 2. { 1. } else { sqrt(q / 2.) }; [x / q, y / q] } else if if ax > f64::EPSILON { bx > f64::EPSILON } else if ax < -f64::EPSILON { bx < -f64::EPSILON } else { signe(ay) == signe(by) } { [-ay / la, ax / la] } else { let q = la / sqrt(2.); [ax / q, ay / q] } }).collect();
        let z = h / 2. - b; let mut rangs: Vec<(f64, f64)> = vec![]; if b > 0. { for i in 0..m { let t = i as f64 / m as f64 * PI / 2.; rangs.push((-z - b * cos(t), b * sin(t) - if dedans { b } else { 0. })); } } rangs.push((-z, if dedans { 0. } else { b })); let haut: Vec<_> = rangs.iter().rev().map(|r| (-r.0, r.1)).collect(); rangs.extend(haut); let fin = rangs.len() - 1;
        let pt = |k: usize, i: usize| V(l[i][0] + dec[i][0] * rangs[k].1, l[i][1] + dec[i][1] * rangs[k].1, rangs[k].0); let mut s = Volume::default(); let mut tri = |a: V, b: V, c: V| { let n = (c - b).croix(a - b); let q = n.long(); if q == 0. && dedans { return; } for p in [a, b, c] { s.i.push(s.p.len() as u32); s.sommet(p, n * (1. / if q == 0. { 1. } else { q }), 0., 0.); } };
        if dedans { for f in &faces { tri(pt(0, f[2]), pt(0, f[1]), pt(0, f[0])); tri(pt(fin, f[0]), pt(fin, f[1]), pt(fin, f[2])); } } else { for f in &faces { tri(pt(0, f[2]), pt(0, f[1]), pt(0, f[0])); } for f in &faces { tri(pt(fin, f[0]), pt(fin, f[1]), pt(fin, f[2])); } } for j in 0..n { let j = if dedans { j } else { n - 1 - j }; for k in 0..fin { let (a, b, c, d) = (pt(k, j), pt(k, av(j)), pt(k + 1, av(j)), pt(k + 1, j)); tri(a, b, d); tri(b, c, d); } } s
    }
    /// `PlaneGeometry`, tourné vers z
    pub fn plan(l: f64, h: f64, a: usize, b: usize) -> Volume { let mut s = Volume::default(); for j in 0..=b { for i in 0..=a { let (x, y) = (i as f64 / a as f64, j as f64 / b as f64); s.sommet(V((x - 0.5) * l, (0.5 - y) * h, 0.), V(0., 0., 1.), x, 1. - y); } } s.grille(0, a, b, |a, b, c, d| [a, c, b, c, d, b]); s }
    /// `TubeGeometry` le long d'une courbe `CatmullRomCurve3` ouverte : `n` tronçons, `k` côtés
    pub fn fil(points: &[V], e: f64, n: usize, k: usize) -> Volume { let mut s = Volume::default(); let c = Courbe::nouvelle(points); let q: Vec<V> = (0..=n).map(|i| c.a(i as f64 / n as f64)).collect(); let t: Vec<V> = (0..=n).map(|i| c.sens(i as f64 / n as f64)).collect();
        let (x, y, z) = (t[0].0.abs(), t[0].1.abs(), t[0].2.abs()); let mut m = f64::MAX; let mut a = V(0., 0., 0.); if x <= m { m = x; a = V(1., 0., 0.); } if y <= m { m = y; a = V(0., 1., 0.); } if z <= m { a = V(0., 0., 1.); } let mut no = t[0].croix(t[0].croix(a).unit());
        for i in 0..=n { if i > 0 { let v = t[i - 1].croix(t[i]); if v.long() > f64::EPSILON { no = qtourne(qaxe(v.unit(), acos(t[i - 1].dot(t[i]).clamp(-1., 1.))), no); } } let bi = t[i].croix(no); for j in 0..=k { let f = j as f64 / k as f64 * 2. * PI; let d = (no * -cos(f) + bi * sin(f)).unit(); s.sommet(q[i] + d * e, d, i as f64 / n as f64, j as f64 / k as f64); } } s.grille(0, k, n, |a, b, c, d| [a, c, b, c, d, b]); s }
    /// déplace, tourne et étire
    pub fn deplacer(mut self, m: &M) -> Volume { let i = inverse(m); for p in &mut self.p { *p = f3(point(m, v3(*p))); } for n in &mut self.n { let v = v3(*n); *n = f3(V(i[0] * v.0 + i[1] * v.1 + i[2] * v.2, i[4] * v.0 + i[5] * v.1 + i[6] * v.2, i[8] * v.0 + i[9] * v.1 + i[10] * v.2).unit()); } self }
    /// recolore chaque sommet, d'après sa couleur et sa place
    pub fn peindre(mut self, f: impl Fn(&mut [f64; 3], V)) -> Volume { for (c, p) in self.c.iter_mut().zip(&self.p) { let mut q = c.map(|v| v as f64); f(&mut q, v3(*p)); *c = q.map(|v| v as f32); } self }
    pub fn teindre(self, c: [f64; 3]) -> Volume { self.peindre(|q, _| *q = c) }
    /// sépare tous les triangles : une couleur par facette, sans dégradé
    pub fn facettes(self) -> Volume { let l = |i: &u32| *i as usize; Volume { p: self.i.iter().map(|i| self.p[l(i)]).collect(), n: self.i.iter().map(|i| self.n[l(i)]).collect(), u: self.i.iter().map(|i| self.u[l(i)]).collect(), c: self.i.iter().map(|i| self.c[l(i)]).collect(), i: (0..self.i.len() as u32).collect() } }
    /// recolore chaque triangle d'après son milieu
    pub fn peindre_facettes(self, f: impl Fn(&mut [f64; 3], V)) -> Volume { let mut s = self.facettes(); for k in (0..s.p.len()).step_by(3) { let m = (v3(s.p[k]) + v3(s.p[k + 1]) + v3(s.p[k + 2])) * (1. / 3.); let mut q = s.c[k].map(|v| v as f64); f(&mut q, m); for c in &mut s.c[k..k + 3] { *c = q.map(|v| v as f32); } } s }
    pub fn ajouter(&mut self, o: &Volume) { let b = self.p.len() as u32; self.p.extend(&o.p); self.n.extend(&o.n); self.u.extend(&o.u); self.c.extend(&o.c); self.i.extend(o.i.iter().map(|i| i + b)); }
    /// une forme neuve, à donner à `Monde::ajouter_forme`
    pub fn forme(&self) -> Forme { let mut f = Forme::default(); for (n, pas) in [("position", 3), ("normal", 3), ("uv", 2), ("color", 3)] { f.attributs.insert(n.into(), Attribut { pas, ex: false, v: vec![] }); } self.verser(&mut f); f }
    /// remplace le contenu d'une forme
    pub fn verser(&self, f: &mut Forme) { for (n, v) in [("position", self.p.as_flattened()), ("normal", self.n.as_flattened()), ("uv", self.u.as_flattened()), ("color", self.c.as_flattened())] { if let Some(a) = f.attributs.get_mut(n) { a.v.clear(); a.v.extend_from_slice(v); if a.v.is_empty() { a.v.resize(a.pas * 3, 0.); } } } f.indices.clear(); f.indices.extend(&self.i); if f.indices.is_empty() { f.indices.extend([0, 0, 0]); } f.tire = (0, None); f.mesurer(); f.changer(); }
}

/// le contour d'une plaque, comme `Shape` : `Trace::nouveau(8).va(…).courbe(…)`
#[derive(Clone, Debug)] pub struct Trace { l: Vec<[f64; 2]>, n: usize }
impl Trace {
    /// `n` : tronçons par courbe
    pub fn nouveau(n: usize) -> Trace { Trace { l: vec![], n } }
    pub fn va(mut self, x: f64, y: f64) -> Self { if self.l.last() != Some(&[x, y]) { self.l.push([x, y]); } self }
    /// `quadraticCurveTo` : tirée vers (a, b), jusqu'à (x, y)
    pub fn courbe(mut self, a: f64, b: f64, x: f64, y: f64) -> Self { let p = self.l[self.l.len() - 1]; for i in 1..=self.n { let t = i as f64 / self.n as f64; let k = 1. - t; self = self.va(k * k * p[0] + 2. * k * t * a + t * t * x, k * k * p[1] + 2. * k * t * b + t * t * y); } self }
    /// `absarc`, de l'angle `a` à l'angle `b`, dans le sens où ils vont
    pub fn arc(mut self, x: f64, y: f64, r: f64, a: f64, b: f64) -> Self { for i in 0..=self.n * 2 { let t = a + i as f64 / (self.n * 2) as f64 * (b - a); self = self.va(x + r * cos(t), y + r * sin(t)); } self }
}

/// une courbe douce qui passe par tous ses points (`CatmullRomCurve3`), lue à vitesse constante
pub struct Courbe { p: Vec<V>, longs: Vec<f64> }
impl Courbe {
    pub fn nouvelle(p: &[V]) -> Courbe { let mut c = Courbe { p: p.to_vec(), longs: vec![0.] }; let (mut d, mut s) = (c.point(0.), 0.); for i in 1..=200 { let q = c.point(i as f64 / 200.); s += (q - d).long(); d = q; c.longs.push(s); } c }
    pub fn point(&self, t: f64) -> V { let l = self.p.len(); let x = (l - 1) as f64 * t; let (mut i, mut w) = (x.floor() as usize, x - x.floor()); if w == 0. && i == l - 1 { i = l - 2; w = 1.; } let b = self.p[i]; let c = self.p[i + 1]; let a = if i > 0 { self.p[i - 1] } else { self.p[0] * 2. - self.p[1] }; let d = if i + 2 < l { self.p[i + 2] } else { self.p[l - 1] * 2. - self.p[l - 2] };
        let e = |a: V, b: V| sqrt((b - a).long()); let (mut d0, mut d1, mut d2) = (e(a, b), e(b, c), e(c, d)); if d1 < 1e-4 { d1 = 1.; } if d0 < 1e-4 { d0 = d1; } if d2 < 1e-4 { d2 = d1; }
        let u = |a: f64, b: f64, c: f64, d: f64| { let t1 = ((b - a) / d0 - (c - a) / (d0 + d1) + (c - b) / d1) * d1; let t2 = ((c - b) / d1 - (d - b) / (d1 + d2) + (d - c) / d2) * d1; b + t1 * w + (-3. * b + 3. * c - 2. * t1 - t2) * w * w + (2. * b - 2. * c + t1 + t2) * w * w * w }; V(u(a.0, b.0, c.0, d.0), u(a.1, b.1, c.1, d.1), u(a.2, b.2, c.2, d.2)) }
    fn part(&self, u: f64) -> f64 { let l = &self.longs; let b = u * l[200]; let i = l.partition_point(|v| *v <= b).saturating_sub(1).min(199); if l[i] == b { return i as f64 / 200.; } (i as f64 + (b - l[i]) / (l[i + 1] - l[i])) / 200. }
    /// à la part `u` de sa longueur, de 0 à 1
    pub fn a(&self, u: f64) -> V { self.point(self.part(u)) }
    pub fn sens(&self, u: f64) -> V { let t = self.part(u); (self.point((t + 1e-4).min(1.)) - self.point((t - 1e-4).max(0.))).unit() }
}

/* ── Maquette ── */
/// comment poser un morceau : `o().rx(0.3).n(8)`
#[derive(Clone, Copy, Debug)] pub struct Options { rx: f64, ry: f64, rz: f64, sx: f64, sy: f64, sz: f64, r: f64, n: usize, lum: f64, deg: Option<&'static str>, ouvert: bool }
pub fn o() -> Options { Options { rx: 0., ry: 0., rz: 0., sx: 1., sy: 1., sz: 1., r: 0.06, n: 0, lum: 0., deg: None, ouvert: false } }
impl Options {
    pub fn rx(self, rx: f64) -> Self { Self { rx, ..self } } pub fn ry(self, ry: f64) -> Self { Self { ry, ..self } } pub fn rz(self, rz: f64) -> Self { Self { rz, ..self } } pub fn sx(self, sx: f64) -> Self { Self { sx, ..self } } pub fn sy(self, sy: f64) -> Self { Self { sy, ..self } } pub fn sz(self, sz: f64) -> Self { Self { sz, ..self } }
    /// rayon des arrondis d'une boîte
    pub fn r(self, r: f64) -> Self { Self { r, ..self } }
    /// finesse
    pub fn n(self, n: usize) -> Self { Self { n, ..self } }
    /// lumineux, à cette force
    pub fn lum(self, lum: f64) -> Self { Self { lum, ..self } }
    /// dégradé vers cette couleur, de bas en haut
    pub fn deg(self, c: &'static str) -> Self { Self { deg: Some(c), ..self } }
    pub fn ouvert(self) -> Self { Self { ouvert: true, ..self } } fn finesse(self, n: usize) -> usize { if self.n == 0 { n } else { self.n } }
}
/// on empile des morceaux colorés ; `y` est leur dessous, sauf pour une boule et un tore : leur milieu
#[derive(Clone, Debug)] pub struct Maquette { pub mat: Volume, pub lum: Volume, base: M }
impl Default for Maquette { fn default() -> Self { Maquette { mat: Volume::default(), lum: Volume::default(), base: UN } } }
impl Maquette {
    /// tout ce qui suit est posé là, tourné de `ry` et grandi de `e`
    pub fn poser(&mut self, x: f64, y: f64, z: f64, ry: f64, e: f64) { self.base = composer(V(x, y, z), euler(V(0., ry, 0.), *b"XYZ"), V(e, e, e)); }
    pub fn volume(&mut self, g: Volume, x: f64, y: f64, z: f64, c: &str, t: Options) { self.peint(g, x, y, z, c, t, |_, _| {}); }
    /// `f` recolore chaque sommet selon sa place dans le morceau
    pub fn peint(&mut self, g: Volume, x: f64, y: f64, z: f64, c: &str, t: Options, f: impl Fn(&mut [f64; 3], V)) {
        let c = teinte(c); let d = t.deg.map(|d| { let (a, b) = g.p.iter().fold((f32::MAX, f32::MIN), |(a, b), p| (a.min(p[1]), b.max(p[1]))); (teinte(d), a as f64, (b - a) as f64) }); let k = if t.lum > 0. { t.lum } else { 1. };
        let g = g.peindre(|q, p| { *q = match d { Some((d, a, h)) => melc(c, d, (p.1 - a) / h), None => c }; f(q, p); *q = fois(*q, k); }).deplacer(&mul(&self.base, &composer(V(x, y, z), euler(V(t.rx, t.ry, t.rz), *b"XYZ"), V(t.sx, t.sy, t.sz)))); if t.lum > 0. { &mut self.lum } else { &mut self.mat }.ajouter(&g);
    }
    /// un volume qui garde ses propres couleurs
    pub fn tel_quel(&mut self, g: Volume, x: f64, y: f64, z: f64, t: Options) { let g = g.deplacer(&mul(&self.base, &composer(V(x, y, z), euler(V(t.rx, t.ry, t.rz), *b"XYZ"), V(t.sx, t.sy, t.sz)))); if t.lum > 0. { &mut self.lum } else { &mut self.mat }.ajouter(&g); }
    pub fn boite(&mut self, l: f64, h: f64, p: f64, x: f64, y: f64, z: f64, c: &str, t: Options) { let r = t.r.min(l / 2.05).min(h / 2.05).min(p / 2.05); self.volume(Volume::arrondie(l, h, p, t.finesse(1), r), x, y + h / 2., z, c, t); }
    /// rayon du bas, rayon du haut
    pub fn cyl(&mut self, bas: f64, haut: f64, h: f64, x: f64, y: f64, z: f64, c: &str, t: Options) { self.volume(Volume::cylindre(haut, bas, h, t.finesse(20), 1, t.ouvert), x, y + h / 2., z, c, t); }
    pub fn boule(&mut self, r: f64, x: f64, y: f64, z: f64, c: &str, t: Options) { let n = t.finesse(16); self.volume(Volume::sphere(r, n, (n as f64 * 0.7) as usize), x, y, z, c, t); }
    pub fn tour(&mut self, p: &[[f64; 2]], x: f64, y: f64, z: f64, c: &str, t: Options) { self.volume(Volume::tour(p, t.finesse(24)), x, y, z, c, t); }
    pub fn tore(&mut self, r: f64, e: f64, x: f64, y: f64, z: f64, c: &str, t: Options) { self.volume(Volume::tore(r, e, 8, t.finesse(24)), x, y, z, c, t); }
    pub fn fil(&mut self, p: &[[f64; 3]], e: f64, c: &str, t: Options) { let p: Vec<V> = p.iter().map(|p| (*p).into()).collect(); self.volume(Volume::fil(&p, e, t.finesse(12), 6), 0., 0., 0., c, t); }
}

/* ── Tuyau : corps, pattes, queues ── */
/// `n` tronçons, `k` côtés ; `repere` : ce qui est « dessus »
#[derive(Clone, Debug)] pub struct Tuyau { pub n: usize, pub k: usize, pub repere: V }
impl Tuyau {
    /// place chaque sommet autour d'une suite de points [x, y, z, rayon], arrondie entre eux. Les sommets sont rangés anneau par anneau, `k + 1` par anneau
    pub fn former(&self, s: &[[f64; 4]], p: &mut [f32], no: &mut [f32]) {
        let (n, k) = (self.n, self.k); let m = s.len() - 1; let cat = |a: f64, b: f64, c: f64, d: f64, t: f64| 0.5 * (2. * b + (c - a) * t + (2. * a - 5. * b + 4. * c - d) * t * t + (3. * b - a - 3. * c + d) * t * t * t);
        let c: Vec<[f64; 4]> = (0..=n).map(|i| { let u = i as f64 / n as f64 * m as f64; let a = (u as usize).min(m - 1); let t = u - a as f64; let (e, f, g, h) = (s[a.saturating_sub(1)], s[a], s[a + 1], s[(a + 2).min(m)]); std::array::from_fn(|j| cat(e[j], f[j], g[j], h[j], t)) }).collect(); let tours: Vec<(f64, f64)> = (0..=k).map(|j| { let f = j as f64 / k as f64 * 2. * PI; (cos(f), sin(f)) }).collect();
        for i in 0..=n { let (a, b, o) = (c[i.saturating_sub(1)], c[(i + 1).min(n)], c[i]); let t = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]); let l = t.long(); let l = if l == 0. { 1. } else { l }; let dr = (b[3] - a[3]) / l; let t = t * (1. / l); let cote = self.repere.croix(t); let q = cote.long(); let cote = cote * (1. / if q == 0. { 1. } else { q }); let haut = t.croix(cote); let r = o[3].max(0.); let w = 1. / hypot(1., dr);
            for (j, (cs, sn)) in tours.iter().enumerate() { let d = haut * *cs + cote * *sn; let e = (i * (k + 1) + j) * 3; p[e..e + 3].copy_from_slice(&f3(V(o[0], o[1], o[2]) + d * r)); no[e..e + 3].copy_from_slice(&f3((d - t * dr) * w)); } }
    }
    /// un tuyau neuf, sans relevé : `volume(…).forme()`, puis `verser` à chaque image. Blanc, ouvert aux deux bouts ; texture dans la longueur, puis autour
    pub fn volume(&self, s: &[[f64; 4]]) -> Volume { let (n, k) = (self.n, self.k); let mut v = Volume::default(); for i in 0..=n { for j in 0..=k { v.sommet(V(0., 0., 0.), V(0., 0., 0.), i as f64 / n as f64, j as f64 / k as f64); } } self.former(s, v.p.as_flattened_mut(), v.n.as_flattened_mut()); v.grille(0, k, n, |a, b, c, d| [a, c, b, c, d, b]); v }
    /// réécrit une forme du relevé (à nommer dans `brutes`, pour que ses sommets restent dans l'ordre) ; à faire aussi pour sa fourrure
    pub fn verser(&self, s: &[[f64; 4]], formes: &mut [&mut Forme]) { let t = (self.n + 1) * (self.k + 1) * 3; let (mut p, mut n) = (vec![0.; t], vec![0.; t]); self.former(s, &mut p, &mut n); for f in formes { f.sommets("position").copy_from_slice(&p); f.sommets("normal").copy_from_slice(&n); } }
}
/// le milieu d'un membre plié entre `a` et `b`, dont les deux moitiés font ensemble `l` : vers l'avant (sens 1) ou l'arrière (-1)
pub fn genou(a: V, b: V, l: f64, sens: f64) -> V { let d = b - a; let x = d.long(); let h = sqrt((l * l - x * x / 4.).max(0.)); let n = hypot(d.1, d.2); let n = if n == 0. { 1. } else { n }; V((a.0 + b.0) / 2., (a.1 + b.1) / 2. + sens * h * d.2 / n, (a.2 + b.2) / 2. - sens * h * d.1 / n) }

#[cfg(test)] mod tests { use super::*;
    /// `volumes.json` vient de Three.js : pour chaque forme, ses triangles, son aire, et la somme pondérée des places et des normales de ses coins
    #[test] fn comme_three() { let r: HashMap<String, [f64; 4]> = serde_json::from_str(include_str!("../essais/volumes.json")).unwrap(); let p = [V(0., 1., 0.), V(0.3, 1.4, -0.3), V(0.7, 1.5, 0.2), V(0.5, 1.1, 0.6)]; let prof = [[0., 0.], [0.3, 0.], [0.5, 0.4], [0.4, 0.6], [0., 0.6]];
        for (nom, g) in [("boite", Volume::boite(1., 2., 3., 2, 3, 1)), ("arrondie", Volume::arrondie(1., 0.6, 0.4, 2, 0.1)), ("cylindre", Volume::cylindre(0.3, 0.5, 1.2, 11, 2, false)), ("cone", Volume::cone(0.4, 1., 9, 3, true)), ("sphere", Volume::sphere(0.7, 13, 9)), ("dome", Volume::calotte(0.7, 16, 8, PI / 2.)), ("tour", Volume::tour(&prof, 14)), ("tore", Volume::tore(0.5, 0.1, 8, 17)), ("disque", Volume::disque(0.6, 7, 0.4)), ("plan", Volume::plan(2., 1., 3, 2)), ("fil", Volume::fil(&p, 0.05, 12, 6)), ("couronne", Volume::couronne(0.2, 0.7, 13, 4)), ("capsule", Volume::capsule(0.3, 0.6, 5, 12))] {
            let (mut aire, mut sp, mut sn) = (0., 0., 0.); for t in g.i.chunks(3) { let q: Vec<V> = t.iter().map(|i| v3(g.p[*i as usize])).collect(); let c = (q[1] - q[0]).croix(q[2] - q[0]); aire += c.long() / 2.; for i in t { let (p, n) = (v3(g.p[*i as usize]), v3(g.n[*i as usize])); sp += p.dot(V(1., 2., 3.)) + p.dot(p); sn += n.dot(V(1., 2., 3.)) * (1. + p.0 - p.1); } }
            let v = [g.i.len() as f64 / 3., aire, sp, sn]; for (a, b) in v.iter().zip(&r[nom]) { assert!((a - b).abs() < 2e-3 * (1. + b.abs()), "{nom} : {v:?} au lieu de {:?}", r[nom]); } } }
    /// découpe : triangles, aire, volume enfermé et largeurs, comme Three.js
    #[test] fn une_plaque_comme_three() { let r: HashMap<String, [f64; 6]> = serde_json::from_str(include_str!("../essais/plaques.json")).unwrap();
        for (nom, t, h, b, m) in [("porte", Trace::nouveau(8).va(-0.2, 0.).va(-0.2, 0.5).arc(0., 0.5, 0.2, PI, 0.).va(0.2, 0.).va(-0.2, 0.), 0.1, 0.02, 2), ("creux", Trace::nouveau(6).va(0., 0.).va(1., 0.).courbe(0.2, 0.3, 1., 1.).va(0., 1.).courbe(0.4, 0.5, 0., 0.), 0.3, 0.01, 3), ("nu", Trace::nouveau(1).va(0., 0.).va(1., 0.).va(1., 1.).va(0.5, 0.3).va(0., 1.), 0.2, 0., 1), ("tour", (0..=6).fold(Trace::nouveau(2), |t, i| { let (a, r) = (i as f64 / 6. * 2. * PI, 0.4 + 0.1 * (i % 2) as f64); t.va(cos(a) * r, sin(a) * r) }), 0.16, 0.035, 2)] {
            let g = Volume::plaque(&t, h, b, m); let (mut aire, mut vol) = (0., 0.); for t in g.i.chunks(3) { let q: Vec<V> = t.iter().map(|i| v3(g.p[*i as usize])).collect(); aire += (q[1] - q[0]).croix(q[2] - q[0]).long() / 2.; vol += q[0].dot(q[1].croix(q[2])) / 6.; } let l = |k: usize| { let (a, b) = g.p.iter().fold((9f32, -9f32), |(a, b), p| (a.min(p[k]), b.max(p[k]))); (b - a) as f64 };
            let v = [g.i.len() as f64 / 3., aire, vol, l(0), l(1), l(2)]; for (a, b) in v.iter().zip(&r[nom]) { assert!((a - b).abs() < 1e-3, "{nom} : {v:?} au lieu de {:?}", r[nom]); } } }
    #[test] fn un_tuyau_sans_releve() { let t = Tuyau { n: 6, k: 9, repere: V(0., 1., 0.) }; let s = [[0., 1., 0., 0.2], [0.1, 1.2, 1., 0.3], [0.4, 1., 2., 0.2]]; let v = t.volume(&s); for q in v.i.chunks(3) { let [a, b, c] = [0, 1, 2].map(|k| v3(v.p[q[k] as usize])); assert!((b - a).croix(c - a).dot(v3(v.n[q[0] as usize])) > 0.); } let mut f = v.forme(); t.verser(&[s[0], s[1], [0.4, 3., 2., 0.2]], &mut [&mut f]); assert_eq!(f.indices.len(), 6 * 9 * 6); }
    #[test] fn une_maquette_se_reecrit() { let mut m = Maquette::default(); m.boite(1., 1., 1., 0., 0., 0., "#ff0000", o()); m.boule(0.2, 0., 2., 0., "#ffffff", o().lum(1.2)); let mut f = m.mat.forme(); assert_eq!(f.indices.len(), 108 * 3); let mut m = Maquette::default(); m.poser(3., 0., 0., PI / 2., 2.); m.cyl(0.1, 0.1, 1., 1., 0., 0., "#00ff00", o()); m.mat.verser(&mut f); let c = f.sphere.unwrap().0; assert!((c - V(3., 1., -2.)).long() < 1e-6, "{c:?}"); Volume::default().verser(&mut f); assert_eq!(f.indices, [0, 0, 0]); }
    #[test] fn couleurs_courtes() { assert_eq!(teinte("#fc0"), teinte("#ffcc00")); }
    #[test] fn un_tuyau_droit() { let t = Tuyau { n: 4, k: 8, repere: V(0., 1., 0.) }; let (mut p, mut n) = (vec![0.; 135], vec![0.; 135]); t.former(&[[0., 1., 0., 0.2], [0., 1., 1., 0.2], [0., 1., 2., 0.2]], &mut p, &mut n); for (p, n) in p.chunks(3).zip(n.chunks(3)) { assert!((hypot(p[0] as f64, p[1] as f64 - 1.) - 0.2).abs() < 1e-6 && n[2].abs() < 1e-6); } let g = genou(V(0., 1., 0.), V(0., 0., 0.), 0.7, 1.); assert!(g.2 > 0.4); }
}
