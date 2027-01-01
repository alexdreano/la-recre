//! Les animaux de « Bim » : un corps souple qu'on place comme une marionnette. Leur dessin vient du relevé, leurs gestes sont ici.
//! Repère : l'animal regarde vers +z ; sa main droite (0) est du côté −x, la gauche (1) du côté +x. Il mesure environ 1,2 m.
use libm::{atan2, cos, exp, hypot, sin, sqrt}; use std::f64::consts::PI; use vivant::*;
pub type P3 = [f64; 3]; pub const S: [f64; 2] = [-1., 1.];
pub const NOMS: [&str; 12] = ["renard", "lapin", "tamia", "panda", "raton", "neige", "koala", "roux", "ours", "chat", "souris", "cochon"];
#[derive(Clone, Copy, PartialEq)] enum Oreille { Autre, Pointe, Longue }
fn oreille(e: usize) -> Oreille { match e { 0 | 4 | 7 | 9 => Oreille::Pointe, 1 => Oreille::Longue, _ => Oreille::Autre } }
pub const X: V = V(1., 0., 0.); pub const Y: V = V(0., 1., 0.); pub const Z: V = V(0., 0., 1.);
/* ── Placer un objet comme Three.js ── */
/// des angles d'Euler, dans l'ordre X, Y, Z
pub fn tourner(m: &mut Monde, n: N, x: f64, y: f64, z: f64) { let o = &mut m[n]; o.q = None; o.ordre = *b"XYZ"; o.r = V(x, y, z); }
/// un tour de plus autour d'un axe de l'objet
pub fn pivoter(m: &mut Monde, n: N, axe: V, a: f64) { let q = qmul(m[n].rotation(), qaxe(axe, a)); m[n].q = Some(q); }
pub fn mettre(m: &mut Monde, n: N, x: f64, y: f64, z: f64) { m[n].p = V(x, y, z); }
pub fn montrer(m: &mut Monde, l: &[N], oui: bool) { for n in l { m[*n].vu = oui; } }
/// une matière qu'un objet est seul à porter
pub fn opacite(m: &mut Monde, n: N, v: f64) { let a = m.mat_de(n); m.regler(a, "opacity", &[v]); }
pub fn couleur(m: &mut Monde, n: N, c: [f64; 3]) { let a = m.mat_de(n); m.regler(a, "diffuse", &c); }
/// le milieu d'un membre plié, du côté de `vers`
fn pli(a: P3, b: P3, l: f64, vers: P3) -> P3 { let (a, b, w) = (V::from(a), V::from(b), V::from(vers)); let e = b - a; let d = e.long(); let d = if d == 0. { 1. } else { d }; let h = sqrt((l * l - d * d / 4.).max(0.)); let q = w - e * (w.dot(e) / d / d); let n = q.long(); let n = if n == 0. { 1. } else { n }; ((a + b) * 0.5 + q * (h / n)).into() }
/// un tuyau du relevé et sa fourrure
pub struct Souple { t: Tuyau, formes: Vec<usize>, p: Vec<f32>, n: Vec<f32> }
impl Souple {
    pub fn de(m: &Monde, o: N, n: usize, k: usize, repere: V) -> Souple { let t = (n + 1) * (k + 1) * 3; let mut formes: Vec<usize> = m.descendants(o).into_iter().filter_map(|x| m[x].maille.as_ref().map(|g| g.forme)).filter(|f| m.formes[*f].attributs.get("position").is_some_and(|a| a.v.len() == t)).collect(); formes.sort(); formes.dedup(); assert!(!formes.is_empty(), "tuyau sans forme"); Souple { t: Tuyau { n, k, repere }, formes, p: vec![0.; t], n: vec![0.; t] } }
    pub fn former(&mut self, m: &mut Monde, s: &[[f64; 4]]) { self.t.former(s, &mut self.p, &mut self.n); for i in &self.formes { let f = &mut m.formes[*i]; f.sommets("position").copy_from_slice(&self.p); f.sommets("normal").copy_from_slice(&self.n); } }
}
/// ce qu'un duel demande à un animal. vx, vz : vitesse dans son repère ; assis, plie : 0 à 1 ; penche : [x, z] ; tw : torsion ; mains : [droite, gauche] ; vite : vivacité des mains ; pieds : x, y, z, bascule ; regard : un point, ou tete : ses angles ; h : hauteur des hanches ; fige : il s'arrête net
#[derive(Clone, Copy)] pub struct Pose { pub vx: f64, pub vz: f64, pub saut: f64, pub assis: Option<f64>, pub plie: f64, pub penche: [f64; 2], pub tw: f64, pub mains: Option<[P3; 2]>, pub vite: f64, pub pieds: Option<[[f64; 4]; 2]>, pub regard: Option<P3>, pub tete: Option<P3>, pub humeur: Humeur, pub joues: f64, pub h: Option<f64>, pub calme: bool, pub fige: bool }
pub const POSE: Pose = Pose { vx: 0., vz: 0., saut: 0., assis: None, plie: 0., penche: [0.; 2], tw: 0., mains: None, vite: 15., pieds: None, regard: None, tete: None, humeur: Humeur::Calme, joues: 0., h: None, calme: false, fige: false };
struct Etat { h: f64, lx: f64, lz: f64, tw: f64, ry: f64, rx: f64, rz: f64, assis: f64, f: f64, sq: f64, amp: f64, qx: f64, qz: f64, bo: f64, tour: f64, jo: f64, saut: f64, oeil: f64 }
pub struct Bete { pub espece: usize, pub camp: usize, pub g: N, pub corps: N, pub tete: N, tronc: Souple, bras: [Souple; 2], jambes: [Souple; 2], queue: Option<Souple>, panache: bool, pompon: Option<N>, vrille: Option<N>, oreilles: Vec<N>, yeux: N, oeil: Vec<N>, joie_y: N, sour: N, sourcils: Vec<N>, bouche: N, moue: N, joues: Vec<N>, chap: N, chapeau: N, col: N, pans: Vec<Souple>, pieds: Vec<N>, p: Etat, m: [V; 2], t: f64, cl: f64, or: [f64; 2], /// ses mains, dans le repère du corps
    pub mains: [V; 2], de: De }
impl Bete {
    /// chapeau : 0 cône, 1 haut-de-forme, 2 nœud
    pub fn nouvelle(m: &mut Monde, espece: usize, camp: usize, chapeau: usize, graine: u64) -> Bete {
        let a = format!("B.{}.{camp}", NOMS[espece]); let q = |n: &str| format!("{a}.{n}"); let mut de = De::nouveau(graine); let tube = |m: &Monde, n: &str, k: (usize, usize), r: V| Souple::de(m, m.n(&q(n)), k.0, k.1, r); let un = |m: &Monde, n: &str| m.n(&q(n));
        let chapeau = m.n(&format!("CH.{}.{camp}", ["cone", "haut", "noeud"][chapeau])); let chap = un(m, "chap"); m.donner(chapeau, chap); m[chapeau].vu = true; let g = un(m, "g"); m[g].vu = true;
        let b = Bete { espece, camp, g, corps: un(m, "corps"), tete: un(m, "tete"), tronc: tube(m, "tronc", (20, 28), Z), bras: [0, 1].map(|i| tube(m, &format!("bras.{i}"), (14, 14), Z)), jambes: [0, 1].map(|i| tube(m, &format!("jambes.{i}"), (14, 16), Z)), queue: m.cherche(&q("queue")).map(|_| tube(m, "queue", (22, 16), Y)), panache: espece == 2, pompon: m.cherche(&q("pompon")), vrille: m.cherche(&q("vrille")), oreilles: m.liste(&q("oreilles")), yeux: un(m, "yeux"), oeil: m.liste(&q("oeil")), joie_y: un(m, "joieY"), sour: un(m, "sour"), sourcils: m.liste(&q("sourcils")), bouche: un(m, "bouche"), moue: un(m, "moue"), joues: m.liste(&q("joues")), chap, chapeau, col: un(m, "col"), pans: (0..2).map(|i| tube(m, &format!("pans.{i}"), (10, 10), Z)).collect(), pieds: m.liste(&q("pieds")),
            p: Etat { h: 0.42, lx: 0., lz: 0., tw: 0., ry: 0., rx: 0., rz: 0., assis: 0., f: de.entre(0., 6.), sq: 1., amp: 0., qx: 0., qz: 0., bo: 0.1, tour: 0., jo: 0., saut: 0., oeil: 1. }, m: [V(-0.24, 0.5, 0.16), V(0.24, 0.5, 0.16)], t: de.entre(0., 9.), cl: 2., or: [0.; 2], mains: [V(0., 0., 0.); 2], de }; b
    }
    /// il s'en va, et rend son chapeau
    pub fn ranger(&self, m: &mut Monde) { m[self.g].vu = false; m[self.chapeau].vu = false; let _ = self.chap; }
    pub fn pas(&self) -> f64 { self.p.f }
    /// où est une main dans le monde ; ou un point entre les deux
    pub fn main(&self, m: &mut Monde, i: usize) -> V { m.du_monde(self.corps, self.mains[i]) } pub fn milieu(&self, m: &mut Monde) -> V { m.du_monde(self.corps, (self.mains[0] + self.mains[1]) * 0.5) }
    pub fn anime(&mut self, m: &mut Monde, dt: f64, d: Pose) {
        let dt = if d.fige { 0. } else { dt }; self.t += dt; let t = self.t; let k = |v: f64| 1. - exp(-dt * v); macro_rules! va { ($n:ident, $b:expr, $v:expr) => {{ let b = $b; self.p.$n += (b - self.p.$n) * k($v); self.p.$n }} }
        let (vx, vz) = (d.vx, d.vz); let sp = hypot(vx, vz); let (dx, dz) = if sp > 0.05 { (vx / sp, vz / sp) } else { (0., 1.) }; let hu = d.humeur; let (joie, triste, effort, peur, sonne) = (hu == Humeur::Joie, hu == Humeur::Triste, hu == Humeur::Effort, hu == Humeur::Peur, hu == Humeur::Sonne); let a = va!(assis, d.assis.unwrap_or(triste as i32 as f64), 10.);
        let amp = va!(amp, if sp > 0.15 { 0.1 + 0.17 * b01(sp / 5.) } else { 0. }, 14.); self.p.f += dt * if sp > 0.15 { sp / amp.max(0.12) * 0.72 } else { 0. }; let saut = va!(saut, d.saut + if joie && !d.calme { sin(t * 7.5).abs() * 0.2 } else { 0. }, 40.); let air = b01(saut * 5.);
        let bond = cos(self.p.f).abs() * 0.05 * b01(amp / 0.2); let souffle = sin(t * 2.3) * 0.006 + if peur { sin(t * 40.) * 0.004 } else { 0. }; let plie = d.plie; let h = va!(h, d.h.unwrap_or(mel(0.42 - plie * 0.16, 0.15, a)), 18.) + bond;
        let [px, pz] = d.penche; let lx = va!(lx, px + borne(vx * 0.035, -0.16, 0.16) + if sonne { sin(t * 4.) * 0.09 } else { 0. }, 12.); let lz = va!(lz, pz + borne(vz * 0.035, -0.14, 0.16) - a * 0.05, 12.); let tw = va!(tw, d.tw, 16.); let (ct, st) = (cos(tw), sin(tw)); let tourne = |x: f64, z: f64| (x * ct + z * st, -x * st + z * ct);
        let sq = va!(sq, 1. + if saut > 0.02 { 0.05 } else { -bond * 0.6 } - plie * 0.12, 20.); let ax = |u: f64| lx * u * u; let az = |u: f64| lz * u * u; let hh = 0.54 * sq * (1. - a * 0.06); let gr = 1. / sqrt(sq) * (1. + self.p.jo * 0.06);
        self.tronc.t.repere = V(st, 0., ct); self.tronc.former(m, &[[ax(0.), h - 0.115, az(0.), 0.], [ax(0.), h - 0.105, az(0.), 0.15 * gr], [ax(0.1), h - 0.01, az(0.1), 0.232 * gr], [ax(0.3), h + hh * 0.28, az(0.3) + 0.012, (0.25 + souffle) * gr], [ax(0.6), h + hh * 0.6, az(0.6), (0.215 + souffle) * gr], [ax(0.85), h + hh * 0.85, az(0.85), 0.155 * gr], [ax(1.), h + hh, az(1.), 0.1], [ax(1.), h + hh + 0.01, az(1.), 0.]]);
        /* jambes */
        for i in 0..2 { let s = S[i]; let ph = self.p.f + i as f64 * PI; let (sn, cs) = (sin(ph), cos(ph)); let mut x = s * (0.125 + plie * 0.05) + dx * sn * amp; let mut z = dz * sn * amp; let mut y = cs.max(0.) * amp * 0.62 + air * 0.05 * if i > 0 { 0.4 } else { 1. }; let mut pi = cs.max(0.) * sn * -0.5 * b01(amp * 6.) + air * 0.5;
            x = mel(x, s * 0.17, a); z = mel(z, 0.4, a); y = mel(y, 0.06, a); pi = mel(pi, -0.95 + sin(t * 5. + i as f64 * 2.) * 0.08, a); if let Some(p) = d.pieds { [x, y, z, pi] = p[i]; }
            let (hx, hz, hy) = (ax(0.) + s * 0.115, az(0.), h - 0.035); let p = [x, y + 0.1, z - 0.015]; let dl = (V::from(p) - V(hx, hy, hz)).long(); let g = pli([hx, hy, hz], p, (dl * 0.505).max(0.205), [s * 0.35 + dx * 0.2, 0.2, 1.]);
            self.jambes[i].former(m, &[[hx * 0.8 + ax(0.) * 0.2, hy + 0.06, hz, 0.], [hx, hy + 0.03, hz, 0.108], [g[0], g[1], g[2], 0.088], [p[0], p[1] + 0.045, p[2], 0.06], [p[0], p[1], p[2], 0.056], [p[0], p[1] - 0.03, p[2], 0.]]);
            let f = &mut m[self.pieds[i]]; f.p = V(x, y, z); f.q = None; f.ordre = *b"YXZ"; f.r = V(pi, s * 0.22 + borne(vx * 0.1, -0.6, 0.6) * b01(amp * 6.) * if dz < -0.3 { -0.4 } else { 1. }, 0.); }
        /* bras : balancés par la marche, ou là où le duel le demande */
        let bal = sin(self.p.f) * amp * 1.3; let repos = if joie { let w = sin(t * 15.) * 0.06; [[-0.36, 1.28 + w, 0.12], [0.36, 1.28 - w, 0.12]] } else if triste { [[-0.3, 0.28, 0.3], [0.3, 0.26 + sin(t * 3.) * 0.01, 0.3]] } else if peur { [[-0.16, 0.92, 0.3], [0.16, 0.92, 0.3]] } else if sonne { [[-0.4, 0.52, 0.1], [0.4, 0.56, 0.05]] } else { [[-0.3 - air * 0.16, 0.5 + air * 0.35, 0.12 + bal], [0.3 + air * 0.16, 0.5 + air * 0.35, 0.12 - bal]] };
        let mains = d.mains.unwrap_or(repos); for i in 0..2 { let s = S[i]; self.m[i] = self.m[i] + (V::from(mains[i]) - self.m[i]) * k(d.vite); let (sx, sz) = tourne(s * 0.165, 0.01); let e = V(ax(0.8) + sx, h + hh * 0.77, az(0.8) + sz); let mut q = self.m[i] - e; let l = q.long(); if l > 0.66 { q = q * (0.66 / l); } let l = q.long(); let p = e + q; let (wx, wz) = tourne(s * 0.8, -0.5); let g = V::from(pli(e.into(), p.into(), (l * 0.505).max(0.27), [wx, -0.7, wz])); let o = (1. - (l - 0.5).max(0.) * 0.6).max(0.8);
            let u = p - g; let n = u.long(); let u = u * (1. / if n == 0. { 1. } else { n }); let r = |v: V, r: f64| [v.0, v.1, v.2, r]; self.bras[i].former(m, &[[e.0 * 0.7 + ax(0.8) * 0.3, e.1 - 0.02, e.2, 0.], r(e, 0.086 * o), r(g, 0.07 * o), r(p - u * 0.06, 0.058), r(p, 0.07), r(p + u * 0.05, 0.055), r(p + u * 0.075, 0.)]); self.mains[i] = p + u * 0.03; }
        /* queue et écharpe, avec du retard sur le corps */
        let qx = va!(qx, -vx * 0.05 - tw * 0.12, 5.); let qz = va!(qz, vz * 0.05, 5.); let (bx, bz) = tourne(0., -1.); let rem = sin(t * if joie { 14. } else { 2.6 }) * if joie { 0.16 } else { 0.06 };
        if let Some(q) = &mut self.queue { let l: [[f64; 3]; 7] = if self.panache { [[0., 0., 0.05], [0.13, 0., 0.1], [0.24, 0.2, 0.15], [0.22, 0.46, 0.18], [0.24, 0.7, 0.17], [0.4, 0.8, 0.125], [0.52, 0.68, 0.]] } else { [[0., 0., 0.05], [0.13, 0., 0.095], [0.29, 0.05, 0.13], [0.43, 0.17, 0.14], [0.5, 0.33, 0.125], [0.49, 0.48, 0.085], [0.46, 0.58, 0.]] }; let mut p = vec![[0.; 4]]; let pan = if self.panache { 0.15 } else { 0.8 };
            for (i, [l, y, r]) in l.into_iter().enumerate() { let u = i as f64 / 6.; let w = u * u; let o = 0.17 + l * (1. + a * 0.3); p.push([ax(0.) + bx * o + (qx + rem + sin(t * 2.1 - i as f64 * 0.7) * 0.03) * w * 2.2, (h - 0.02 + y * (1. - a * pan) + bond * w - qx.abs() * w * 0.5).max(0.07 + r * 0.8), az(0.) + bz * o - qz * w * 1.4, r]); } p[0] = [p[1][0] - bx * 0.05, p[1][1], p[1][2] - bz * 0.05, 0.]; q.former(m, &p); }
        if let Some(n) = self.pompon { mettre(m, n, ax(0.1) + bx * 0.27 + rem * 0.15, h + 0.02, az(0.1) + bz * 0.27); } if let Some(n) = self.vrille { mettre(m, n, ax(0.2) + bx * 0.24, h + 0.08, az(0.2) + bz * 0.24); tourner(m, n, -0.3, tw, rem * 4.); }
        mettre(m, self.col, ax(0.97), h + hh * 0.97, az(0.97) + 0.01); tourner(m, self.col, lz * 0.8, tw, -lx * 0.8);
        for (i, q) in self.pans.iter_mut().enumerate() { let (cx, cz) = tourne(if i > 0 { 0.1 } else { 0.16 }, 0.12); let v = b01(sp * 0.2 + air * 0.3); let mut p = vec![]; for j in 0..5 { let j = j as f64; let u = j / 4.; let o = sin(t * (2. + sp * 1.6) - j * 0.9 + i as f64) * 0.03 * u * (1. + sp * 0.6); p.push([ax(0.95) + cx + o + bx * v * 0.28 * u - lx * 0.3 * u - vx * 0.03 * u, h + hh * 0.93 - (0.27 - v * 0.16) * u * if i > 0 { 0.8 } else { 1. } + v * 0.05 * sin(t * 9. - j), az(0.95) + cz + (1. - v) * 0.07 * sin(u * 2.4) + bz * v * 0.34 * u - vz * 0.03 * u, if j > 0. { 0.032 + 0.012 * u } else { 0.02 }]); } p.push([p[4][0], p[4][1] - 0.012, p[4][2], 0.]); q.former(m, &p); }
        /* tête */
        let (mut rx, mut ry, mut rz) = (0., 0., 0.); if let Some([a, b, c]) = d.tete { (rx, ry, rz) = (a, b, c); } else if let Some(b) = d.regard { let l = hypot(b[0], b[2]); ry = borne(atan2(b[0], b[2]), -1.15, 1.15); rx = borne(-(b[1] - 1.15) / l.max(0.8), -0.55, 0.5); } if triste { rx = 0.3; ry = sin(t * 2.6) * 0.3; } if joie && d.tete.is_none() { rx = -0.22; rz = sin(t * 7.5) * 0.16; } if sonne { rz = sin(t * 5.) * 0.26; rx = 0.1 + cos(t * 5.) * 0.12; }
        let ry = va!(ry, ry, 12.); let rx = va!(rx, rx, 12.); let rz = va!(rz, rz - lx * 0.4, 10.); { let o = &mut m[self.tete]; o.p = V(ax(1.) + lx * 0.25 + sin(ry) * 0.03, h + hh + 0.235 - a * 0.02 + bond * 0.35, az(1.) + lz * 0.25 + 0.035); o.q = None; o.ordre = *b"YXZ"; o.r = V(rx, ry, rz); }
        self.cl -= dt; if self.cl < -0.13 { self.cl = self.de.entre(1.4, 4.2); } let fe = if self.cl < 0. { 0.1 } else if triste { 0.62 } else if peur { 1.22 } else if sonne { 0.5 } else if effort { 0.8 } else { 1. }; m[self.yeux].vu = !joie; m[self.joie_y].vu = joie; let oe = va!(oeil, fe, 28.); for o in &self.oeil { m[*o].e.1 = oe; }
        m[self.sour].vu = triste || effort || peur; for (i, n) in self.sourcils.iter().enumerate() { let o = &mut m[*n]; o.r.2 = PI / 2. + S[i] * if triste || peur { -0.42 } else { 0.35 }; o.p.1 = if triste || peur { 0.42 } else { 0.35 }; }
        let jo = va!(jo, d.joues, 9.); for n in &self.joues { let o = &mut m[*n]; o.vu = jo > 0.03; o.taille(jo * (1. + 0.05 * sin(t * 30.) * jo) + 0.001); }
        let bo = va!(bo, if joie { 1. } else if jo > 0.1 { 0.3 } else if peur { 0.85 } else if effort { 0.35 } else if sonne { 0.5 } else { 0.3 + 0.05 * sin(t * 2.) }, 16.); m[self.bouche].e = V(if jo > 0.1 { 0.35 } else if peur { 0.7 } else { 1. }, bo, 1.); m[self.bouche].vu = !triste; m[self.moue].vu = triste;
        let genre = oreille(self.espece); let lg = genre == Oreille::Longue; for (i, n) in self.oreilles.iter().enumerate() { let s = S[i]; let tic = if sin(t * 1.3 + i as f64 * 2.1) > 0.985 { 0.22 } else { 0. }; let b = -borne(vz * 0.05, -0.1, 0.4) - air * 0.3 + if triste { if lg { 0.2 } else { -0.35 } } else { 0. } + if peur { -0.3 } else { 0. } + if lg { sin(self.p.f * 2.) * 0.14 * b01(amp * 5.) } else { 0. }; self.or[i] += (b - self.or[i]) * k(9.); tourner(m, *n, self.or[i], 0., -s * (if lg { 0.16 } else if genre == Oreille::Pointe { 0.22 } else { 0.1 } + tic + if triste { if lg { 1.1 } else { 0.55 } } else { 0. } + lx * s * 0.8)); }
        if let Some(s) = m.sculpte(self.tete) { s.vivre(dt, hu, d.joues, d.saut, vz); }
        self.p.tour = if joie && !d.calme { (self.p.tour + dt * 1.6).min(1.) } else { 0. }; m[self.corps].p.1 = saut; tourner(m, self.corps, 0., doux(0., 1., self.p.tour) * 2. * PI, 0.);
    }
}

/* ── Le gros oiseau rond du tambour : une boule de plumes, des petites ailes, une huppe ── */
pub struct Oiseau { pub g: N, pub corps: N, ailes: Vec<N>, huppe: N, sour: Vec<N>, pieds: Vec<N>, t: f64, pub sy: f64 }
#[derive(Clone, Copy, Default)] pub struct Vol { pub c: f64, pub v: f64, pub bat: bool }
impl Oiseau {
    pub fn nouveau(m: &Monde, a: &str, t: f64) -> Oiseau { let q = |n: &str| m.n(&format!("{a}.{n}")); let l = |n: &str| m.liste(&format!("{a}.{n}")); Oiseau { g: q("g"), corps: q("corps"), ailes: l("ailes"), huppe: q("huppe"), sour: l("sour"), pieds: l("pieds"), t, sy: 1. } }
    /// c : charge, de 0 à 1 ; v : vitesse ; bat : des ailes
    pub fn anime(&mut self, m: &mut Monde, dt: f64, Vol { c, v, bat }: Vol) {
        self.t += dt; let t = self.t; let k = |o: f64, b: f64, w: f64| o + (b - o) * (1. - exp(-dt * w)); let pas = sin(t * 13.) * if c < 0.01 && v < 1. { 1. } else { 0. }; self.sy = k(self.sy, 1. - c * 0.26, 16.); let sy = self.sy;
        { let o = &mut m[self.corps]; let rx = k(o.r.0, -c * 0.22 + borne(v * 0.05, 0., 0.35), 14.); o.e = V(1. / sqrt(sy), sy, 1. / sqrt(sy)); o.p.1 = 0.6 * sy + 0.06 + pas.abs() * 0.035 + if c > 0.8 { sin(t * 60.) * 0.008 } else { 0. }; o.q = None; o.r = V(rx, 0., pas * 0.05); }
        for (i, n) in self.ailes.iter().enumerate() { m[*n].r.2 = S[i] * (0.25 + sin(t * if bat { 28. } else { 3. }).abs() * if bat { 1.6 } else { 0.08 } + c * 0.5 + b01(v * 0.16) * 0.9); } for (i, n) in self.pieds.iter().enumerate() { let o = &mut m[*n]; o.p.1 = (S[i] * pas).max(0.) * 0.09; o.p.2 = c * 0.06; } m[self.huppe].r.0 = -b01(v * 0.12) - c * 0.3 + sin(t * 5.) * 0.06; for (i, n) in self.sour.iter().enumerate() { m[*n].r.2 = PI / 2. + S[i] * if c > 0. || v > 2. { 0.4 } else { -0.1 }; }
    }
}
