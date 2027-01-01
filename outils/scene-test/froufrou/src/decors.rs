//! Les vingt-six décors : ce que le relevé laisse à refaire (boules de feuillage, brins d'herbe, repères de la matière), et ce qui y bouge. Chacun a son fichier, chargé quand son thème arrive.
use crate::regles::Hasard; use libm::{asin, atan2, cos, pow, sin, sqrt, tanh}; use std::collections::HashMap; use std::f64::consts::PI; use vivant::*; use vivant::volumes::{Trace, Volume};
type A3 = [f64; 3]; fn mel(a: f64, b: f64, t: f64) -> f64 { a + (b - a) * t } fn f(v: A3) -> [f32; 3] { v.map(|v| v as f32) } fn long(v: A3) -> f64 { (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]).sqrt() } fn unit(v: A3) -> A3 { let l = long(v); if l > 0. { v.map(|x| x / l) } else { v } }
/// le bruit doux des décors
pub fn nz(x: f64, y: f64, z: f64) -> f64 { (sin(x * 1.7 + y * 2.3 + z * 1.1) + sin(x * 3.1 - y * 1.9 + z * 2.7 + 1.3) * 0.6 + sin(-x * 5.3 + y * 4.1 + z * 4.7 + 2.1) * 0.35) / 1.95 }
/// une boule cabossée de feuillage : rayon, finesse, bosses, leur nombre, graine. Trois points par triangle, dans l'ordre de Three.js
pub fn boule(q: &[f64]) -> (Vec<A3>, Vec<A3>) {
    let (r, d, amp, fr, g) = (q[0], q[1] as usize, q[2], q[3], q[4]); let t = (1. + 5f64.sqrt()) / 2.; let s: [A3; 12] = [[-1., t, 0.], [1., t, 0.], [-1., -t, 0.], [1., -t, 0.], [0., -1., t], [0., 1., t], [0., -1., -t], [0., 1., -t], [t, 0., -1.], [t, 0., 1.], [-t, 0., -1.], [-t, 0., 1.]];
    const I: [usize; 60] = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1]; let l = |a: A3, b: A3, t: f64| -> A3 { std::array::from_fn(|k| mel(a[k], b[k], t)) }; let n = d + 1; let mut p: Vec<A3> = vec![];
    for c in I.chunks_exact(3) { let (a, b, e) = (s[c[0]], s[c[1]], s[c[2]]); let g: Vec<Vec<A3>> = (0..=n).map(|i| { let u = i as f64 / n as f64; let (x, y) = (l(a, e, u), l(b, e, u)); let k = n - i; (0..=k).map(|j| if j == 0 && i == n { x } else { l(x, y, j as f64 / k as f64) }).collect() }).collect(); for i in 0..n { for j in 0..2 * (n - i) - 1 { let k = j / 2; if j % 2 == 0 { p.extend([g[i][k + 1], g[i + 1][k], g[i][k]]); } else { p.extend([g[i][k + 1], g[i + 1][k + 1], g[i + 1][k]]); } } } }
    for v in &mut p { let [x, y, z] = unit(*v); let k = r * (1. + amp * nz(x * fr + g, y * fr + g * 1.7, z * fr) + amp * 0.5 * nz(x * fr * 2.6 + g, y * fr * 2.6, z * fr * 2.6)); *v = [x * k, y * k, z * k]; }
    let mut no = Vec::with_capacity(p.len()); for c in p.chunks_exact(3) { let e = |a: A3, b: A3| -> A3 { std::array::from_fn(|k| a[k] - b[k]) }; let (u, v) = (e(c[2], c[1]), e(c[0], c[1])); let w = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]); for q in c { no.push(l(w, unit(*q), 0.9)); } } (p, no)
}
/// une boîte aux arêtes cassées
fn boite(a: f64, b: f64, c: f64) -> Volume {
    let k = 0.035f64.min(a.min(b).min(c) * 0.16); let h = [a / 2., b / 2., c / 2.]; let mut s = Volume::default(); let mut id: HashMap<(usize, [i8; 3]), u32> = HashMap::new(); const C: [[i8; 2]; 4] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for ax in 0..3 { for t in [-1i8, 1] { let (u, v) = ((ax + 1) % 3, (ax + 2) % 3); let o = s.p.len() as u32; for [p, q] in C { let (mut x, mut n, mut g) = ([0.; 3], [0.; 3], [0i8; 3]); x[ax] = t as f64 * h[ax]; x[u] = p as f64 * (h[u] - k); x[v] = q as f64 * (h[v] - k); n[ax] = t as f64; g[ax] = t; g[u] = p; g[v] = q; id.insert((ax, g), s.p.len() as u32); s.sommet(x.into(), n.into(), 0., 0.); } s.i.extend(if t > 0 { [o, o + 1, o + 2, o, o + 2, o + 3] } else { [o, o + 2, o + 1, o, o + 3, o + 2] }); } }
    // les arêtes, puis les coins
    for ax in 0..3 { let (u, v) = ((ax + 1) % 3, (ax + 2) % 3); for p in [-1i8, 1] { for q in [-1i8, 1] { let g = |c: usize, t: i8| { let mut e = [0i8; 3]; e[ax] = t; e[u] = p; e[v] = q; id[&(c, e)] }; let (a, b, e, f) = (g(u, -1), g(u, 1), g(v, -1), g(v, 1)); s.i.extend(if p * q > 0 { [a, e, f, a, f, b] } else { [a, f, e, a, b, f] }); } } }
    for x in [-1i8, 1] { for y in [-1i8, 1] { for z in [-1i8, 1] { let t = [0, 1, 2].map(|e| id[&(e, [x, y, z])]); s.i.extend(if x * y * z > 0 { t } else { [t[0], t[2], t[1]] }); } } } s
}
/// `computeVertexNormals`
fn normales(p: &[[f32; 3]], i: &[u32]) -> Vec<[f32; 3]> { let mut n = vec![[0f64; 3]; p.len()]; for c in i.chunks_exact(3) { let v = |k: usize| p[c[k] as usize].map(|v| v as f64); let (a, b, e) = (v(0), v(1), v(2)); let w = croix(moins(e, b), moins(a, b)); for i in c { for k in 0..3 { n[*i as usize][k] += w[k]; } } } n.into_iter().map(|v| f(unit(v))).collect() }
/// le sol, un disque ondulé : rayon, finesse, sa couleur au loin et au milieu si elle se calcule. Le relevé n'a gardé que ses hauteurs
pub fn sol(g: &mut Forme, q: &[f64]) {
    let (r, n) = (q[0], q[1] as usize); let mut p: Vec<[f32; 3]> = g.attributs["position"].v.chunks_exact(3).map(|p| [p[0], p[1], p[2]]).collect(); let mut w = 0.01f64; let (mut c, mut u) = (vec![0f32; 0], vec![0f32; 0]);
    for j in 0..=70 { for i in 0..=n { let a = i as f64 / n as f64 * PI * 2.; let (x, y) = ((w * cos(a)) as f32 as f64, (w * sin(a)) as f32 as f64); u.extend([(x / r + 1.) / 2., (y / r + 1.) / 2.].map(|v| v as f32)); let l = libm::hypot(x, y); let k = pow(l / r, 1.8) * r / if l == 0. { 1. } else { l }; let (x, y) = (x * k, y * k); let v = &mut p[j * (n + 1) + i]; v[0] = x as f32; v[2] = -y as f32; if q.len() > 2 { let t = pente(9., 0., libm::hypot(x, y)); c.extend((0..3).map(|k| mel(q[2 + k], q[5 + k], t) as f32)); } } w += (r - 0.01) / 70.; }
    let mut no = normales(&p, &g.indices); if no[1][1] < 0. { for v in &mut no { *v = v.map(|v| -v); } } *g.sommets("position") = p.into_iter().flatten().collect(); if g.attributs.contains_key("normal") { *g.sommets("normal") = no.into_iter().flatten().collect(); } if !c.is_empty() && g.attributs.contains_key("color") { *g.sommets("color") = c; } if g.attributs.contains_key("uv") { *g.sommets("uv") = u; } g.mesurer();
}
/// un étage de sapin : la place de l'arbre et son rang lui donnent ses plis
fn sapin(x: f64, i: f64) -> Volume {
    let h = 0.62; let mut s = Volume::cone(0.72 - i * 0.125, h, 18, 5, false); for p in &mut s.p { let v = p.map(|v| v as f64); let a = atan2(v[0], v[2]); let q = 1. + 0.10 * sin(a * 7. + i * 2. + x); let t = (v[1] + h / 2.) / h; *p = f([v[0] * q, v[1] - (1. - t) * 0.07 * sin(a * 7. + i), v[2] * q]); }
    s.n = normales(&s.p, &s.i); s
}
fn moins(a: A3, b: A3) -> A3 { std::array::from_fn(|k| a[k] - b[k]) } fn croix(u: A3, v: A3) -> A3 { [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] }
/// un contour dont les points confondus n'en font qu'un, le même que dans Three.js : il le lit dans l'autre sens s'il tourne à gauche
fn contour(mut l: Vec<[f64; 2]>) -> Trace { let pres = |a: &[f64; 2], b: &[f64; 2]| (a[0] - b[0]).abs().max((a[1] - b[1]).abs()) < 1e-9; let n = l.len(); let gauche = (0..n).map(|i| { let (a, b) = (l[i], l[(i + 1) % n]); a[0] * b[1] - b[0] * a[1] }).sum::<f64>() > 0.; if gauche { l.reverse(); }
    let mut o: Vec<[f64; 2]> = vec![]; for p in l { if !o.last().is_some_and(|q| pres(q, &p)) { o.push(p); } } if o.len() > 1 && pres(&o[0], &o[o.len() - 1]) { o.remove(0); } if gauche { o.reverse(); } o.into_iter().fold(Trace::nouveau(4), |t, p| t.va(p[0], p[1])) }
/// une forme de base : son genre (dans l'ordre de `GENRES`, js/decor.js), puis ses mesures
pub fn base(q: &[f64]) -> Volume {
    let m = &q[1..]; let n = |i: usize| m[i] as usize; match q[0] as u8 {
        0 => { let (p, no) = boule(m); let k = p.len() as u32; Volume { p: p.into_iter().map(f).collect(), n: no.into_iter().map(f).collect(), i: (0..k).collect(), ..Default::default() } } 1 => boite(m[0], m[1], m[2]), 2 => Volume::cylindre(m[0], m[1], m[2], n(3), 1, m[4] > 0.), 3 => Volume::cone(m[0], m[1], n(2), 1, false), 4 => Volume::sphere(m[0], n(1), n(2)), 5 => Volume::tore(m[0], m[1], n(2), n(3)), 6 => Volume::plan(m[0], m[1], n(2), n(3)),
        7 => Volume::tour(&m[1..].chunks_exact(2).map(|p| [p[0], p[1]]).collect::<Vec<_>>(), n(0)), 8 => Volume::fil(&m[3..].chunks_exact(3).map(|p| V(p[0], p[1], p[2])).collect::<Vec<_>>(), m[0], n(1), n(2)),
        9 => { let r = m[3]; let (x, y) = (m[0] / 2. - r, m[1] / 2. - r); let q = PI / 2.; let l = [(x, y), (-x, y), (-x, -y), (x, -y)].into_iter().enumerate().flat_map(|(i, (x, y))| (0..=8).map(move |k| { let a = q * (i as f64 + k as f64 / 8.); [x + r * cos(a), y + r * sin(a)] })).collect(); Volume::extrusion(&contour(l), m[2], r * 0.5, 2) } 10 => Volume::extrusion(&contour(m[3..].chunks_exact(2).map(|p| [p[0], p[1]]).collect()), m[0], m[1], n(2)), _ => sapin(m[0], m[1]) }
}
fn pente(a: f64, b: f64, x: f64) -> f64 { let t = ((x - a) / (b - a)).clamp(0., 1.); t * t * (3. - 2. * t) }
/// un morceau du décor : premier sommet, axe du fil du bois, place, angles, taille ; sa forme et ses teintes, si elles se calculent
#[derive(Clone, Debug)] pub struct Morceau { m: [f64; 11], forme: Option<Vec<f64>>, teintes: Option<Vec<f64>>, plus: u8 }
pub fn morceaux(plus: &serde_json::Value, i: usize) -> Vec<Morceau> { let t = |k: &str, i: f64| (i >= 0.).then(|| serde_json::from_value(plus[k][i as usize].clone()).unwrap()); let l: Vec<Vec<f64>> = serde_json::from_value(plus["pieces"][i].clone()).unwrap_or_default(); l.into_iter().map(|p| Morceau { m: std::array::from_fn(|k| p[k]), forme: t("formes", p[11]), teintes: t("teintes", p[12]), plus: p[13] as u8 }).collect() }
/// remet dans une forme du décor ce que chaque morceau avait de calculable
pub fn refaire(g: &mut Forme, l: &[Morceau]) {
    let n = g.attributs["position"].v.len() / 3; let mut p = std::mem::take(g.sommets("position")); let mut lu = |k: &str| g.attributs.get_mut(k).map(|a| std::mem::take(&mut a.v)); let (mut no, mut co, mut lo) = (lu("normal"), lu("color"), lu("aL")); let mut faites: HashMap<Vec<u64>, Volume> = HashMap::new();
    for (i, q) in l.iter().enumerate() {
        let m = &q.m; let a = m[0] as usize; let b = l.get(i + 1).map_or(n, |m| m.m[0] as usize); let k0 = (a as f64 * 0.137) % 17.; let r = composer(V(0., 0., 0.), euler(V(m[5], m[6], m[7]), *b"XYZ"), V(1., 1., 1.)); let s = [m[8], m[9], m[10]];
        let vol = q.forme.as_ref().map(|q2| &*faites.entry(q2.iter().map(|v| v.to_bits()).chain([(q.plus & 1) as u64]).collect()).or_insert_with(|| { let v = base(q2); if q.plus & 1 > 0 { decoupe(&v) } else { v } })); if let Some(v) = vol { assert_eq!(v.p.len(), b - a, "un morceau n'a pas ses sommets : {:?}", q.forme); }
        // la forme avant d'être posée : refaite, ou retrouvée depuis sa place
        let nu: Vec<A3> = (a..b).map(|j| match vol { Some(v) => std::array::from_fn(|k| v.p[j - a][k] as f64 * s[k]), None => { let q: A3 = std::array::from_fn(|k| p[j * 3 + k] as f64 - m[2 + k]); std::array::from_fn(|k| r[k * 4] * q[0] + r[k * 4 + 1] * q[1] + r[k * 4 + 2] * q[2]) } }).collect();
        if let Some(v) = vol { for (j, x) in nu.iter().enumerate() { let o = (a + j) * 3; p[o..o + 3].copy_from_slice(&f(std::array::from_fn(|k| r[k] * x[0] + r[k + 4] * x[1] + r[k + 8] * x[2] + m[2 + k]))); if let Some(no) = &mut no { let w: A3 = std::array::from_fn(|k| v.n[j][k] as f64 / s[k]); no[o..o + 3].copy_from_slice(&f(unit(std::array::from_fn(|k| r[k] * w[0] + r[k + 4] * w[1] + r[k + 8] * w[2])))); } } }
        if let (Some(t), Some(co)) = (&q.teintes, &mut co) { let c = |k: usize| -> A3 { std::array::from_fn(|i| t[k * 3 + i]) }; let (haut, bas) = ((q.plus & 2 > 0).then(|| c(1)), (q.plus & 4 > 0).then(|| c(1 + (q.plus >> 1 & 1) as usize))); let y = |v: &A3| v[1] / s[1]; let (y0, y1) = nu.iter().fold((f64::MAX, f64::MIN), |(a, b), v| (a.min(y(v)), b.max(y(v)))); let h = if y1 - y0 == 0. { 1. } else { y1 - y0 };
            for (j, v) in nu.iter().enumerate() { let k = (y(v) - y0) / h; let mut x = c(0); if let Some(t) = haut { let w = pente(0.35, 1., k); x = std::array::from_fn(|i| mel(x[i], t[i], w)); } if let Some(t) = bas { let w = pente(0.55, 0., k); x = std::array::from_fn(|i| mel(x[i], t[i], w)); } co[(a + j) * 3..(a + j) * 3 + 3].copy_from_slice(&f(x)); } }
        if let Some(lo) = &mut lo { for (j, v) in nu.iter().enumerate() { let x = v[0] + k0; lo[(a + j) * 3..(a + j) * 3 + 3].copy_from_slice(&f(match m[1] as u8 { 0 => [x, v[1], v[2]], 1 => [v[1] + k0, x, v[2]], _ => [x, v[2], v[1]] })); } }
    }
    *g.sommets("position") = p; for (k, v) in [("normal", no), ("color", co), ("aL", lo)] { if let Some(v) = v { *g.sommets(k) = v; } } g.mesurer();
}
/// tous les triangles séparés
fn decoupe(v: &Volume) -> Volume { let l = |a: &[[f32; 3]]| v.i.iter().map(|i| a[*i as usize]).collect(); Volume { p: l(&v.p), n: l(&v.n), i: (0..v.i.len() as u32).collect(), ..Default::default() } }
/* ── Les feuillages : l'arbre, ou la forme qu'ils couvrent, suffit à retrouver chaque feuille ── */
#[derive(Default)] pub struct Feuilles { pub places: Vec<f32>, pub teintes: Vec<f32>, pub vers: Vec<f32> }
impl Feuilles { fn poser(&mut self, n: A3, p: A3, r: A3, s: f64, c: A3) { self.places.extend(composer(V(p[0], p[1], p[2]), euler(V(r[0], r[1], r[2]), *b"XYZ"), V(s, s, s)).iter().map(|v| *v as f32)); self.teintes.extend(f(c)); self.vers.extend(f(unit([n[0], n[1] + 0.22, n[2]]))); } }
/// `peu` : la version des petits appareils, avec moins de feuilles. Un arbre y a ses boules ailleurs : elles sont corrigées dans `m`
pub fn feuillage(plus: &serde_json::Value, i: usize, peu: bool, m: &mut [Vec<Morceau>]) -> Feuilles {
    let mut o = Feuilles::default(); for q in plus["feuilles"][i].as_array().into_iter().flatten() {
        let v = |k: &str| q[k].as_f64().unwrap_or(0.); let cols: Vec<A3> = q["cols"].as_array().into_iter().flatten().filter_map(|c| c.as_str()).map(teinte).collect(); let couche = |n: A3, d: &mut Hasard, e: f64| -> A3 { [-asin(n[1].clamp(-1., 1.)) + (d.suivant() - 0.5) * e, atan2(n[0], n[2]) + (d.suivant() - 0.5) * e, d.suivant() * 6.] };
        if let Some(a) = q["arbre"].as_array() { let a: Vec<f64> = a.iter().map(|v| v.as_f64().unwrap()).collect(); let (x, z, s, graine, y, large, nb, penche) = (a[0], a[1], a[2], a[3], a[4], a[5], a[6] as usize, a[7]); let mut d = Hasard(graine as i64 as u32); for _ in 0..4 { d.suivant(); } let nl = if peu { 380 } else { 900 }; let (de, premiere) = (v("de") as usize, v("boule") as usize);
            for i in 0..nb { let a = i as f64 / nb as f64 * PI * 2. * 1.6 + d.suivant(); let r = if i == 0 { 0. } else { 0.45 + d.suivant() * 0.5 } * large; let k = 0.52 + d.suivant() * 0.28; let c = [x + (penche + cos(a) * r) * s, y + (2.35 + if i == 0 { 0.55 } else { d.suivant() * 0.75 }) * s, z + sin(a) * r * 0.8 * s]; let g = graine + i as f64 * 3.;
                if peu { let b = &mut m[de][premiere + i]; b.m[2..5].copy_from_slice(&c); b.forme.as_mut().unwrap()[1] = k; }
                for q in 0..nl { let v = 1. - 2. * (q as f64 + 0.5) / nl as f64; let h = q as f64 * 2.39996; let e = sqrt(1. - v * v); let n = [cos(h) * e, v, sin(h) * e]; let m = k * s * (1. + 0.2 * nz(n[0] * 2.4 + g, n[1] * 2.4 + g * 1.7, n[2] * 2.4)) * (0.98 + d.suivant() * 0.12); let r = couche(n, &mut d, 1.5); let t = if peu { 0.044 } else { 0.036 } * (0.8 + d.suivant() * 0.8) * s; o.poser(n, std::array::from_fn(|j| c[j] + n[j] * m), r, t, cols[(d.suivant() * cols.len() as f64) as usize]); } }
        } else { let g: Vec<f64> = serde_json::from_value(plus["formes"][v("forme") as usize].clone()).unwrap(); let g = decoupe(&base(&g)); let l = |a: &[f32; 3]| a.map(|v| v as f64); let s: A3 = q["s"].as_f64().map_or_else(|| serde_json::from_value(q["s"].clone()).unwrap(), |s| [s; 3]); let c: A3 = serde_json::from_value(q["p"].clone()).unwrap(); let (off, tombe, t) = (v("off"), v("tombe"), v("t")); let mut d = Hasard(v("graine") as i64 as u32); let neige = q["neige"].as_f64(); let vert = ["#2f6d5c", "#3f8069", "#4d917a", "#28594f"].map(teinte);
            let mut total = 0.; let aires: Vec<f64> = g.p.chunks_exact(3).map(|p| { total += long(croix(moins(l(&p[1]), l(&p[0])), moins(l(&p[2]), l(&p[0])))); total }).collect(); let n = v("n"); let n = if peu { n * 0.45 } else { n } as usize;
            for _ in 0..n { let x = d.suivant() * total; let i = aires.partition_point(|a| *a < x).min(aires.len() - 1) * 3; let (mut u, mut w) = (d.suivant(), d.suivant()); if u + w > 1. { u = 1. - u; w = 1. - w; } let m = |b: &[[f32; 3]]| -> A3 { std::array::from_fn(|c| b[i][c] as f64 * (1. - u - w) + b[i + 1][c] as f64 * u + b[i + 2][c] as f64 * w) }; let p = m(&g.p); let mut e = m(&g.n); e[1] -= tombe; let e = unit(e);
                let r = couche(e, &mut d, 1.3); let t = t * (0.7 + d.suivant() * 0.7) * s[1]; let teinte = match neige { Some(i) => if p[1] + 0.10 * sin(atan2(p[0], p[2]) * 5. + i) + (d.suivant() - 0.5) * 0.16 > 0.02 { [1.; 3] } else { vert[(d.suivant() * 4.) as usize] }, None => cols[(d.suivant() * cols.len() as f64) as usize] }; o.poser([e[0], e[1] + tombe, e[2]], std::array::from_fn(|k| p[k] * s[k] + c[k] + e[k] * off), r, t, teinte); } }
    } o
}
/* ── Teintes, comme Three.js : décalées en HSL, dans l'espace linéaire, puis arrondies à l'écran ── */
fn decaler(c: A3, dh: f64, dl: f64) -> A3 {
    let (a, b) = (c.iter().copied().fold(f64::MIN, f64::max), c.iter().copied().fold(f64::MAX, f64::min)); let l = (a + b) / 2.; let (mut h, mut s) = (0., 0.); if a != b { let d = a - b; s = if l <= 0.5 { d / (a + b) } else { d / (2. - a - b) }; h = if a == c[0] { (c[1] - c[2]) / d + if c[1] < c[2] { 6. } else { 0. } } else if a == c[1] { (c[2] - c[0]) / d + 2. } else { (c[0] - c[1]) / d + 4. } / 6.; }
    let h = (h + dh).rem_euclid(1.); let (s, l) = (s.clamp(0., 1.), (l + dl).clamp(0., 1.)); if s == 0. { return [l; 3]; } let p = if l <= 0.5 { l * (1. + s) } else { l + s - l * s }; let q = 2. * l - p; let v = |t: f64| { let t = if t < 0. { t + 1. } else if t > 1. { t - 1. } else { t }; if t < 1. / 6. { q + (p - q) * 6. * t } else if t < 0.5 { p } else if t < 2. / 3. { q + (p - q) * 6. * (2. / 3. - t) } else { q } }; [v(h + 1. / 3.), v(h), v(h - 1. / 3.)]
}
fn arrondir(c: A3) -> A3 { teinte(&format!("#{}", c.map(|v| { let s = if v < 0.0031308 { v * 12.92 } else { 1.055 * pow(v, 0.41666) - 0.055 }; format!("{:02x}", (s * 255.).clamp(0., 255.).round() as u8) }).concat())) }
/// le pré : combien de brins, graine, près, loin, hauteur, puis ses verts ; le relevé n'a gardé que la hauteur du sol sous chacun
pub fn herbe(q: &serde_json::Value, avant: &[f32]) -> (Vec<f32>, Vec<f32>) {
    let q = q.as_array().unwrap(); let v = |i: usize| q[i].as_f64().unwrap(); let (n, graine, r0, r1, h) = (v(0) as usize, v(1), v(2), v(3), v(4)); let verts: Vec<A3> = q[5..].iter().filter_map(|c| c.as_str()).map(teinte).collect(); let mut d = Hasard(graine as u32); let (mut p, mut c) = (Vec::with_capacity(n * 16), Vec::with_capacity(n * 3));
    for i in 0..n { let r = mel(r0, r1, pow(d.suivant(), 1.15)); let a = PI + d.suivant() * PI + if r < 3. { (d.suivant() - 0.5) * 1.7 } else { 0. }; let (x, z) = (cos(a) * r * 1.3, sin(a) * r); let k = 0.75 + 0.5 * (0.5 + 0.5 * nz(x * 0.8, 1., z * 0.8)); let j = ((nz(x * 0.7, graine, z * 0.7) * 0.5 + 0.5 + (d.suivant() - 0.5) * 0.5) * verts.len() as f64).trunc(); let vert = verts[if j > 0. && (j as usize) < verts.len() { j as usize } else { 0 }]; let dh = (d.suivant() - 0.5) * 0.02; let dl = (d.suivant() - 0.5) * 0.05; c.extend(f(arrondir(decaler(vert, dh, dl))));
        let ry = d.suivant() * 6.; let s = V(1.2 + d.suivant() * 0.8, h * k * (0.75 + d.suivant() * 0.7), 1.2 + d.suivant() * 0.8); let y = avant.get(i * 16 + 13).copied().unwrap_or(0.) as f64; p.extend(composer(V(x, y, z), euler(V(0., ry, 0.), *b"XYZ"), s).iter().map(|v| *v as f32)); }
    (p, c)
}
/* ── Ce qui bouge ── */
pub const GENRES: [&str; 17] = ["mobile", "bete", "crabe", "tortue", "ballon", "faisceau", "foyer", "boule", "papel", "flamme", "meduse", "filante", "drapeau", "bulle", "papillon", "voilier", "mouette"]; pub const NUIT: [&str; 2] = ["chauve", "brouillard"];
struct Vif { genre: &'static str, i: usize, n: N, e: Vec<N>, q: Vec<f64>, p: V }
/// un décor ouvert
pub struct Decor { pub nom: String, pub scene: usize, pub h: f64, pub ombre: A3, pub sat: f64, pub eclat: f64, pub flou: f64, pub expo: f64, vifs: Vec<Vif>, temps: Vec<R>, plus40: Vec<R>, haut: Vec<R>, soleils: Vec<N> }
impl Decor {
    /// à faire une fois, dès que son fichier est joint
    pub fn ouvrir(m: &mut Monde, nom: &str, peu: bool) -> Decor {
        let plus = m.lieu(nom).map(|l| l.plus.clone()).unwrap_or_default(); let long = |s: &str| format!("{nom}.{s}"); let partages = |m: &Monde, s: &str| (0..).map(|i| m.partage(&long(&format!("{s}.{i}")))).take_while(|r| r.0 != u32::MAX).collect::<Vec<_>>();
        let mut lots: Vec<Vec<Morceau>> = (0..plus["pieces"].as_array().map_or(0, |l| l.len())).map(|i| morceaux(&plus, i)).collect();
        for i in 0..plus["feuilles"].as_array().map_or(0, |l| l.len()) { let l = feuillage(&plus, i, peu, &mut lots); let Some(n) = m.cherche(&long(&format!("feuilles.{i}"))) else { continue }; if let Some(a) = m.forme_de(n).attributs.get_mut("aN") { a.v = l.vers; } m.forme_de(n).sommets("position"); m.maille(n).semer(l.places, l.teintes); }
        for (i, l) in lots.iter().enumerate() { let Some(n) = m.cherche(&long(&format!("pieces.{i}"))) else { continue }; refaire(m.forme_de(n), l); }
        for (i, q) in plus["sol"].as_array().into_iter().flatten().enumerate() { let Some(n) = m.cherche(&long(&format!("sol.{i}"))) else { continue }; sol(m.forme_de(n), &serde_json::from_value::<Vec<f64>>(q.clone()).unwrap()); }
        for (i, q) in plus["herbe"].as_array().into_iter().flatten().enumerate() { let Some(n) = m.cherche(&long(&format!("herbe.{i}"))) else { continue }; let (p, c) = herbe(q, m.maille(n).places()); m.maille(n).semer(p, c); }
        if peu { for (i, q) in plus["peu"].as_array().into_iter().flatten().enumerate() { let (Some(n), Some(k)) = (m.cherche(&long(&format!("peu.{i}"))), q.as_u64()) else { continue }; let k = k as usize; if m.maille(n).combien() > 0 { let (mut p, mut c) = (m.maille(n).places().to_vec(), m.maille(n).teintes().to_vec()); p.truncate(k * 16); c.truncate(k * 3); m.maille(n).semer(p, c); } else { m.forme_de(n).nombre = Some(k); } } }
        let mut vifs = vec![]; for genre in GENRES.into_iter().chain(NUIT) { for (i, n) in m.liste(&long(genre)).into_iter().enumerate() { let q = serde_json::from_value(plus["an"][genre][i].clone()).unwrap_or_default(); let mut e = m[n].enfants.clone(); match genre { "bete" => { let y = m[e[1]].enfants[1]; e.push(y); } "papillon" => {} _ => {} } vifs.push(Vif { genre, i, n, e, q, p: m[n].p }); } }
        let im = &plus["image"]; let v = |k: &str, d: f64| im[k].as_f64().unwrap_or(d); let scene = m.scene(&long("lieu")); let soleils = m.descendants(m.scenes[scene].racine).into_iter().filter(|n| m[*n].lampe.is_some()).collect();
        Decor { nom: nom.into(), scene, h: plus["h"].as_f64().unwrap_or(0.), ombre: teinte(im["ombre"].as_str().unwrap_or("#3a1a5c")), sat: v("sat", 1.1), eclat: v("eclat", 0.8), flou: v("flou", 4.6), expo: v("expo", 1.), vifs, temps: partages(m, "temps"), plus40: partages(m, "plus40"), haut: partages(m, "haut"), soleils }
    }
    /// combien de lampes il apporte
    pub fn lampes(&self) -> usize { self.soleils.len() }
    /// ses lampes, sa brume et son ciel éclairent la poupée, qui a sa propre scène
    /// sans rayons de soleil : la clarté du ciel passerait devant le visage et bleuirait les cheveux
    pub fn eclairer(&self, m: &mut Monde, chez: usize) { let l: Vec<N> = m.descendants(m.scenes[chez].racine).into_iter().filter(|n| m[*n].lampe.is_some()).collect(); for (a, b) in l.iter().zip(&self.soleils) { m[*a].p = m[*b].p; m[*a].q = m[*b].q; m[*a].r = m[*b].r; let s = m[*b].lampe.clone().unwrap(); let d = m[*a].lampe.as_mut().unwrap(); (d.couleur, d.sol, d.force, d.ombre) = (s.couleur, s.sol, s.force, s.ombre); } let s = m.scenes[self.scene].clone(); let d = &mut m.scenes[chez]; (d.brume, d.fond, d.milieu, d.force, d.air, d.rayons, d.creux, d.rayon, d.voute, d.devant, d.lieu) = (s.brume, s.fond, s.milieu, s.force, s.air, 0., s.creux, s.rayon, s.voute, s.devant, s.lieu); }
    /// `h` : hauteur de l'image, en points de l'écran
    pub fn vivre(&self, m: &mut Monde, t: f64, h: f64) {
        for r in &self.temps { m.mettre(*r, &[t]); } for r in &self.plus40 { m.mettre(*r, &[t + 40.]); } for r in &self.haut { m.mettre(*r, &[h]); }
        for v in &self.vifs { let n = v.n; let i = v.i as f64; let q = |k: usize| v.q.get(k).copied().unwrap_or(0.); let V(x, y, z) = v.p; match v.genre {
            // ce qui n'existe que dans un décor : gondole, tambour, poissons, soucoupe, perroquet
            "mobile" => match self.nom.as_str() {
                "carnaval" => { m[n].p = V(-2. + sin(t * 0.12) * 0.7, 0.14 + sin(t * 1.1) * 0.03, -6.7); tourner(m, n, sin(t * 0.9) * 0.04, 0.12, 0.); }
                "mexique" => { m[n].p = V(1.6, 2.35, -4.6); tourner(m, n, 0., sin(t * 0.6) * 0.5, sin(t * 1.1) * 0.1); }
                "sirenes" => { let pair = v.i % 2 == 0; let a = t * (0.16 + i * 0.012) * if pair { -1. } else { 1. } + i * 1.9; let r = 2.6 + (v.i % 3) as f64 * 0.7; m[n].p = V(cos(a) * r, 1.3 + (v.i % 4) as f64 * 0.6 + sin(t * 0.7 + i) * 0.12, -4.7 + sin(a) * 1.5); tourner(m, n, 0., -a + std::f64::consts::FRAC_PI_2 * if pair { 1. } else { 3. } + sin(t * 6. + i) * 0.12, 0.); }
                "espace" => { m[n].p = V(2.5 + sin(t * 0.4) * 0.5, 3.1 + sin(t * 0.9) * 0.15, -6.4); tourner(m, n, sin(t * 0.7) * 0.1, t * 0.5, cos(t * 0.6) * 0.1); }
                "pirates" => { m[n].p = V(1.1, 1.8 + sin(t * 1.6).abs() * 0.03, -4.38); tourner(m, n, 0., sin(t * 0.8) * 0.6, 0.); } _ => {} },
            "bete" => { let (y, ph, vers, saut) = (q(0), q(1), q(2), q(3) > 0.); let r = sin(t * 2. + ph); let k = sin(t * 0.31 + ph) + sin(t * 0.53 + ph * 2.); m[v.e[0]].e = V(1. + r * 0.012, 1. - r * 0.012, 1. + r * 0.012); let e = &mut m[v.e[1]]; e.p.1 = 0.385 - r * 0.004; e.r = V(0.06 * sin(t * 0.7 + ph), 0.34 * tanh(k * 1.6) + vers, 0.10 * sin(t * 0.43 + ph)); e.q = None; let ferme = (t * 0.37 + ph) % 1.9 > 1.84; let e = &mut m[v.e[2]]; e.e.1 = if ferme { 0.08 } else { 1. }; e.p.1 = if ferme { 0.016 } else { 0. }; m[n].p.1 = y + if saut && sin(t * 0.6 + ph) > 0.75 { sin(t * 5. + ph).max(0.) * 0.07 } else { 0. }; }
            "crabe" => { let u = sin(t * 0.5) + 0.2 * sin(t * 1.3); m[n].p = V(-1.15 + u * 0.22, q(0) + sin(t * 9.).abs() * 0.008, -1.25); tourner(m, n, 0., 0.3, 0.); }
            "tortue" => { let a = t * 0.13; m[n].p = V(-0.6 + cos(a) * 2.7, 2.1 + sin(t * 0.5) * 0.2, -4.6 + sin(a) * 1.3); tourner(m, n, 0.1 * sin(t), -a, 0.2 * sin(t * 0.6)); m[n].taille(1.2); }
            "ballon" => { let q = x * 3. + y; m[n].p.1 = y + sin(t * 0.9 + q) * 0.07; tourner(m, n, sin(t * 0.6 + q) * 0.06, sin(t * 0.4 + q) * 0.35, sin(t * 0.8 + q) * 0.07); }
            "faisceau" => { let (sp, am) = (q(0), q(1)); tourner(m, n, -0.15 + cos(t * sp * 0.8 + x) * am * 0.5, 0., sin(t * sp + x * 1.3) * am + x * 0.06); }
            "foyer" => { m[n].p = V(q(0), 0., q(1) + 0.05); m[n].e = V(1. + sin(t * 9.) * 0.05, 1. + sin(t * 7.) * 0.10 + sin(t * 13.) * 0.06, 1.); }
            "boule" => tourner(m, n, 0., t * 0.4, 0.), "papel" => m[n].r.0 = sin(t * 1.7 + q(0)) * 0.22, "drapeau" => m[n].r.1 = sin(t * 2.) * 0.22,
            "flamme" => { m[n].p = V(q(0), 1.05, q(1)); m[n].e.1 = 1. + sin(t * 8. + q(2)) * 0.12 + sin(t * 13.) * 0.06; }
            "meduse" => { let p = sin(t * 1.3 + i * 2.); m[n].p = V(q(0), q(1) + p * 0.16, q(2)); m[n].e = V(1. + p * 0.09, 1. - p * 0.08, 1. + p * 0.09); }
            "filante" => { let u = ((t * 0.16 + i * 0.37) % 1.) * 3.; m[n].vu = u < 1.; m[n].p = V(10. - u * 20. + i * 2., 13. - u * 8.5 + i * 1.5, -32.); }
            "bulle" => { m[n].p = V(q(0), q(1), q(2)); m[n].taille(1. + sin(t * 3. + q(0)) * 0.07); tourner(m, n, 0., 0., sin(t * 1.4 + q(0)) * 0.12); }
            "papillon" => { let a = t * (0.22 + i * 0.03) + i * 1.9; let (x, y, z) = (sin(a) * (1.2 + i * 0.28), 0.75 + i * 0.16 + sin(t * 1.1 + i) * 0.22, -1.7 - i * 0.45 + cos(a * 1.3) * 0.6); let o = m[n].p; if (x - o.0).abs() + (z - o.2).abs() > 1e-6 { tourner(m, n, 0., atan2(x - o.0, z - o.2) + PI, 0.); } m[n].p = V(x, y, z); let f = sin(t * 9. + i).abs() * 1.15; m[v.e[0]].r.2 = -f; m[v.e[1]].r.2 = f; }
            "voilier" => { m[n].p = V(9. - ((t * 0.12) % 30.), 0.05 + sin(t * 0.9) * 0.07, -34.); m[n].r.2 = sin(t * 0.8) * 0.05; }
            "mouette" => { let a = t * 0.12 + i * 0.9; m[n].p = V(sin(a) * 9. + i, 5.8 + i * 0.5 + sin(t + i) * 0.3, -26. + cos(a) * 4.); tourner(m, n, 0., a, 0.); let f = sin(t * 4. + i) * 0.4; m[v.e[0]].r.2 = -f; m[v.e[1]].r.2 = f; }
            "chauve" => { let a = t * (0.25 + i * 0.02) + i * 0.75; m[n].p = V(sin(a) * (3.4 + i * 0.4), 3. + (v.i % 4) as f64 * 0.55 + sin(t * 1.4 + i) * 0.22, -7.5 - (v.i % 3) as f64 * 1.5 + cos(a) * 1.6); tourner(m, n, -0.3, 0., sin(a) * 0.25); let f = sin(t * 11. + i * 2.) * 0.75; m[v.e[0]].r.1 = f; m[v.e[1]].r.1 = -f; }
            _ => m[n].p = V(sin(t * 0.12) * 1.2, y, z) } }
    }
}
fn tourner(m: &mut Monde, n: N, x: f64, y: f64, z: f64) { let o = &mut m[n]; o.r = V(x, y, z); o.q = None; }
#[cfg(test)] mod essais { use super::*;
    /// ce qui est refait est ce que chaque décor contenait : FROUFROU_TEMOINS=dossier de decors.mjs, PEU=1 pour ceux des petits appareils
    #[test] fn les_decors_se_refont() { let Ok(d) = std::env::var("FROUFROU_TEMOINS") else { return }; let peu = std::env::var("PEU").is_ok(); let mut pires = 0f32;
        for x in std::fs::read_dir(&d).unwrap().flatten().map(|e| e.path()).filter(|p| p.extension().is_some_and(|e| e == "json")) {
            let v: serde_json::Value = serde_json::from_slice(&std::fs::read(&x).unwrap()).unwrap(); let b = std::fs::read(x.with_extension("bin")).unwrap(); let lu = |q: &serde_json::Value| -> Vec<f32> { let Some(q) = q.as_array() else { return vec![] }; let (o, n) = (q[0].as_u64().unwrap() as usize * 4, q[1].as_u64().unwrap() as usize * 4); b[o..o + n].chunks_exact(4).map(|c| f32::from_le_bytes(c.try_into().unwrap())).collect() }; let e = |a: &[f32], b: &[f32]| { assert_eq!(a.len(), b.len(), "{x:?}"); a.iter().zip(b).map(|(x, y)| (x - y).abs()).fold(0., f32::max) };
            // les témoins des petits appareils ont leurs propres boules : celles qu'on corrige doivent retomber dessus
            let plus = &v["plus"]; let nb = v["L"]["pieces"].as_array().unwrap().len(); let mut lots: Vec<_> = (0..nb).map(|i| morceaux(plus, i)).collect(); let mut r = vec![];
            for (i, l) in v["L"]["feuilles"].as_array().unwrap().iter().enumerate() { if peu { for q in plus["feuilles"][i].as_array().unwrap() { if q["arbre"].is_array() { let k = q["boule"].as_u64().unwrap() as usize; for b in &mut lots[q["de"].as_u64().unwrap() as usize][k..k + q["arbre"][6].as_u64().unwrap() as usize] { b.m[2] = 99.; b.forme.as_mut().unwrap()[1] = 9.; } } } } let f = feuillage(plus, i, peu, &mut lots); r.extend([e(&f.places, &lu(&l["M"])), e(&f.teintes, &lu(&l["C"])), e(&f.vers, &lu(&l["avant"]["aN"]))]); }
            for (i, l) in v["L"]["pieces"].as_array().unwrap().iter().enumerate() { let mut g = Forme::default(); for k in ["position", "normal", "color"] { g.attributs.insert(k.into(), Attribut { pas: 3, ex: false, v: lu(&l["apres"][k]) }); } let bois = lu(&l["avant"]["aL"]); if !bois.is_empty() { g.attributs.insert("aL".into(), Attribut { pas: 3, ex: false, v: vec![0.; bois.len()] }); } refaire(&mut g, &lots[i]); for k in ["position", "normal", "color", "aL"] { if let Some(a) = g.attributs.get(k) { r.push(e(&a.v, &lu(&l["avant"][k]))); } } }
            for (i, l) in v["L"]["herbe"].as_array().unwrap().iter().enumerate() { if !peu { let (p, c) = herbe(&plus["herbe"][i], &lu(&l["M1"])); r.extend([e(&p, &lu(&l["M"])), e(&c, &lu(&l["C"]))]); } }
            for (i, l) in v["L"]["sol"].as_array().unwrap().iter().enumerate() { let mut g = Forme::default(); for k in ["position", "normal", "color"] { g.attributs.insert(k.into(), Attribut { pas: 3, ex: false, v: lu(&l["apres"][k]) }); } g.attributs.insert("uv".into(), Attribut { pas: 2, ex: false, v: vec![] }); g.indices = lu(&l["idx"]).iter().map(|v| *v as u32).collect(); sol(&mut g, &serde_json::from_value::<Vec<f64>>(plus["sol"][i].clone()).unwrap()); for k in ["position", "normal", "color", "uv"] { r.push(e(&g.attributs[k].v, &lu(&l["avant"][k]))); } }
            let m = r.iter().copied().fold(0., f32::max); pires = pires.max(m); println!("{:12} {m:.1e} {}", x.file_stem().unwrap().to_string_lossy(), if m > 1e-3 { format!("{r:?}") } else { String::new() }); } assert!(pires < 1e-3, "{pires}"); }
}
