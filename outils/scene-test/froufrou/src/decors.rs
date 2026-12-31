//! Les vingt-six décors : ce que le relevé laisse à refaire (boules de feuillage, brins d'herbe, repères de la matière), et ce qui y bouge. Chacun a son fichier, chargé quand son thème arrive.
use crate::regles::Hasard; use libm::{atan2, cos, pow, sin, tanh}; use std::f64::consts::PI; use vivant::*;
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
/// remet dans une forme du décor ce que chaque morceau avait de calculable
pub fn refaire(g: &mut Forme, l: &[Vec<f64>]) {
    let n = g.attributs["position"].v.len() / 3; let mut p = std::mem::take(&mut g.sommets("position").clone()); let mut no = g.attributs.get("normal").map(|a| a.v.clone()).unwrap_or_default(); let mut lo = vec![0f32; n * 3];
    for (i, m) in l.iter().enumerate() {
        let a = m[0] as usize; let b = l.get(i + 1).map_or(n, |m| m[0] as usize); let k0 = (a as f64 * 0.137) % 17.; let r = composer(V(0., 0., 0.), euler(V(m[5], m[6], m[7]), *b"XYZ"), V(1., 1., 1.)); let s = [m[8], m[9], m[10]]; let boules = (m.len() > 12).then(|| boule(&m[11..]));
        for j in a..b { let v: A3 = if let Some((q, w)) = &boules { let v: A3 = std::array::from_fn(|k| q[j - a][k] * s[k]); let x: A3 = std::array::from_fn(|k| r[k] * v[0] + r[k + 4] * v[1] + r[k + 8] * v[2] + m[2 + k]); p[j * 3..j * 3 + 3].copy_from_slice(&f(x)); let w: A3 = std::array::from_fn(|k| w[j - a][k] / s[k]); let w = unit(std::array::from_fn(|k| r[k] * w[0] + r[k + 4] * w[1] + r[k + 8] * w[2])); if !no.is_empty() { no[j * 3..j * 3 + 3].copy_from_slice(&f(w)); } v } else { let q: A3 = std::array::from_fn(|k| p[j * 3 + k] as f64 - m[2 + k]); std::array::from_fn(|k| r[k * 4] * q[0] + r[k * 4 + 1] * q[1] + r[k * 4 + 2] * q[2]) };
            let x = v[0] + k0; lo[j * 3..j * 3 + 3].copy_from_slice(&f(match m[1] as u8 { 0 => [x, v[1], v[2]], 1 => [v[1] + k0, x, v[2]], _ => [x, v[2], v[1]] })); }
    }
    *g.sommets("position") = p; if !no.is_empty() { *g.sommets("normal") = no; } if g.attributs.contains_key("aL") { *g.sommets("aL") = lo; } g.mesurer();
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
    pub fn ouvrir(m: &mut Monde, nom: &str) -> Decor {
        let plus = m.lieu(nom).map(|l| l.plus.clone()).unwrap_or_default(); let long = |s: &str| format!("{nom}.{s}"); let partages = |m: &Monde, s: &str| (0..).map(|i| m.partage(&long(&format!("{s}.{i}")))).take_while(|r| r.0 != u32::MAX).collect::<Vec<_>>();
        for (i, l) in plus["pieces"].as_array().into_iter().flatten().enumerate() { let Some(n) = m.cherche(&long(&format!("pieces.{i}"))) else { continue }; let l: Vec<Vec<f64>> = serde_json::from_value(l.clone()).unwrap_or_default(); refaire(m.forme_de(n), &l); }
        for (i, q) in plus["herbe"].as_array().into_iter().flatten().enumerate() { let Some(n) = m.cherche(&long(&format!("herbe.{i}"))) else { continue }; let (p, c) = herbe(q, m.maille(n).places()); m.maille(n).semer(p, c); }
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
#[cfg(test)] mod essais { use super::*; use std::collections::HashMap;
    /// ce qui est refait est ce que le décor contenait : FROUFROU_TEMOINS=dossier de decors.mjs
    #[test] fn le_decor_se_refait() { let Ok(d) = std::env::var("FROUFROU_TEMOINS") else { return }; let v: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(d + "/decors.json").unwrap()).unwrap(); let n = |k: &str| -> Vec<f32> { serde_json::from_value(v[k].clone()).unwrap() }; let a = |v: Vec<f32>| Attribut { pas: 3, ex: false, v };
        let mut g = Forme::default(); g.attributs = HashMap::from([("position".into(), a(n("p0"))), ("normal".into(), a(n("n0"))), ("aL".into(), a(vec![0.; n("p0").len()]))]); refaire(&mut g, &serde_json::from_value::<Vec<Vec<f64>>>(v["pieces"].clone()).unwrap()); let e = |a: &[f32], b: &[f32]| { assert_eq!(a.len(), b.len()); a.iter().zip(b).map(|(x, y)| (x - y).abs()).fold(0., f32::max) };
        let (p, c) = herbe(&v["herbe"], &n("places")); let r = [e(&g.attributs["position"].v, &n("p")), e(&g.attributs["normal"].v, &n("n")), e(&g.attributs["aL"].v, &n("l")), e(&p, &n("places")), e(&c, &n("teintes"))]; println!("place, normale, repère, brins, verts : {r:?}"); assert!(r.iter().all(|v| *v < 1e-3), "{r:?}"); }
}
