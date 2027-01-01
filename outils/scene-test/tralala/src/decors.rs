//! Une ambiance par morceau : un moment du jour, ses couleurs, et un décor qui s'anime en musique et s'illumine quand on joue bien. Leurs formes viennent du relevé, les cinq à la fois.
use crate::scene::PISTES; use libm::{cos, floor, sin}; use std::f64::consts::PI; use vivant::*;
/// `couleurs` : ciel (haut, milieu, horizon, astre), nuage (lumière, ombre), piste, lampes chaudes, voile, sol ; `x`, `y`, `r` : place et taille de l'astre ; `brin` : ce qui vole
pub struct Ambiance { pub id: &'static str, pub couleurs: [&'static str; 10], pub lum: &'static str, pub force: f64, pub r: f64, pub x: f64, pub y: f64, pub nuit: f64, pub aurore: f64, pub brin: [&'static str; 3], pub petale: bool }
/// dans l'ordre des morceaux
pub const AMBIANCES: [Ambiance; 5] = [
    Ambiance { id: "ode", couleurs: ["#1560dc", "#4aa6f6", "#ffbf8c", "#ffdf9a", "#fff0e4", "#8c9cec", "#33246e", "#ffb56a", "#ff8fb8", "#d98a52"], lum: "#ffedd0", force: 2.35, r: 0.1, x: -0.5, y: 0.17, nuit: 0., aurore: 0., brin: ["#ffffff", "#ffd9e6", "#ffe9a8"], petale: true },
    Ambiance { id: "cancan", couleurs: ["#4a2ba8", "#f2518a", "#ffae5c", "#ffd98a", "#ffc8ae", "#b0569c", "#4c1440", "#ff8a4a", "#ff7a5a", "#b8623a"], lum: "#ffd0a4", force: 2.6, r: 0.17, x: 0., y: 0.16, nuit: 0., aurore: 0., brin: ["#ffd98a", "#ff8fb0", "#ffffff"], petale: false },
    Ambiance { id: "roi", couleurs: ["#0b1650", "#12688c", "#6fe0bc", "#d8ffe4", "#98e8e0", "#2c64a4", "#0e2350", "#4fffc0", "#3a7fd0", "#7a5a4a"], lum: "#c4f4ff", force: 2., r: 0.045, x: 0.55, y: 0.36, nuit: 0.75, aurore: 1., brin: ["#9fffd8", "#8fd8ff", "#ffffff"], petale: false },
    Ambiance { id: "lune", couleurs: ["#0f0f48", "#2f2f9c", "#8f78e4", "#fff0c6", "#c2c8ff", "#4644ae", "#191752", "#ffc878", "#6a5ae0", "#8a5a4a"], lum: "#d4dcff", force: 1.9, r: 0.27, x: 0., y: 0.2, nuit: 1., aurore: 0., brin: ["#fff0c6", "#c8d0ff", "#ffffff"], petale: false },
    Ambiance { id: "huit", couleurs: ["#1c1470", "#8a35c4", "#ff86a8", "#ffe2ee", "#ffbce4", "#7a4cc8", "#241058", "#ff6fd0", "#40c8ff", "#8a4a5a"], lum: "#ffd8f0", force: 2.2, r: 0.075, x: -0.62, y: 0.3, nuit: 0.55, aurore: 0., brin: ["#8ff0ff", "#ffb0e8", "#ffffff"], petale: false },
];
/// une guirlande : ses lampes s'allument tour à tour
struct Guirlande { n: N, c: Vec<[f64; 3]> }
impl Guirlande {
    fn nouvelle(m: &mut Monde, n: N, c: &[&str]) -> Guirlande { let k = m.maille(n).combien(); Guirlande { n, c: (0..k).map(|i| teinte(c[i % c.len()])).collect() } }
    fn vivre(&self, m: &mut Monde, b: i64, en: f64) { let bl = teinte("#fff2d0"); let g = m.maille(self.n); for (i, c) in self.c.iter().enumerate() { let on = (i as i64 + b) % 2 != 0; g.teindre(i, fois(melc(*c, bl, if on { 0.45 } else { 0.1 }), if on { 1.5 + en * 1.3 } else { 0.6 + en * 0.5 })); } }
}
/// ce que reçoit un décor à chaque image : l'heure, le coup du temps, l'élan, la durée de l'image, la position dans la mesure, la lumière de chaque piste
pub struct Pouls { pub t: f64, pub coup: f64, pub en: f64, pub dt: f64, pub bt: f64, pub pistes: [f64; 4] }
struct Ode { ballons: Vec<N>, feux: Vec<Mat>, arc: Mat, am: Guirlande }
struct Cancan { roue: N, nac: Vec<N>, ar: Guirlande, gu: Vec<Guirlande>, ombs: Vec<(N, N, f64)>, pans: Vec<N> }
struct Roi { cris: Vec<(Mat, Mat, usize)>, ch: Vec<(N, Mat, Mat, [f64; 3])>, lf: Vec<Mat> }
struct Lune { mob: Vec<(N, N, Mat)>, or: Mat, lan: Vec<(N, Mat)>, mais: Vec<(N, Mat)> }
struct Huit { train: Vec<N>, rails: [Mat; 2], am: Guirlande, long: f64, voie: Vec<[V; 3]>, s: f64, v: f64 }
pub struct Decors { pub g: [N; 5], ode: Ode, cancan: Cancan, roi: Roi, lune: Lune, huit: Huit }
impl Decors {
    pub fn nouveaux(m: &mut Monde) -> Decors {
        let mats = |m: &Monde, n: &str| -> Vec<Mat> { m.liste(n).into_iter().map(|n| m.mat_de(n)).collect() }; let paires = |m: &Monde, l: &str, a: &str| -> Vec<(N, Mat)> { (0..).map_while(|i| Some((m.cherche(&format!("D.{l}.{i}.{a}"))?, m.mat_de(m.n(&format!("D.{l}.{i}.l")))))).collect() }; let nombres = |v: &serde_json::Value| -> Vec<f64> { v.as_array().map_or(vec![], |l| l.iter().map(|x| x.as_f64().unwrap_or(0.)).collect()) };
        let ode = Ode { ballons: m.liste("D.ode.ballons"), feux: mats(m, "D.ode.feux"), arc: m.mat_de(m.n("D.ode.arc")), am: { let n = m.n("D.ode.am"); Guirlande::nouvelle(m, n, &["#fff0c0", "#ffe0a0"]) } };
        let cancan = Cancan { roue: m.n("D.cancan.roue"), nac: m.liste("D.cancan.nac"), ar: { let n = m.n("D.cancan.ar"); Guirlande::nouvelle(m, n, &["#fff0c0", "#ff9fc0"]) }, gu: m.liste("D.cancan.gu").into_iter().map(|n| Guirlande::nouvelle(m, n, &["#ffe6b0", "#ffb0a0", "#ffffff"])).collect(), ombs: m.liste("D.cancan.ombs").into_iter().zip(m.liste("D.cancan.jupes")).map(|(a, b)| (a, b, 1.)).collect(), pans: m.liste("D.cancan.pans") };
        let vc = nombres(&m.plus["roi"]["cris"]); const CH: [&str; 8] = ["#ff5f7f", "#8f6bff", "#ff9f4a", "#3fc8ff", "#8f6bff", "#ff5f7f", "#ff9f4a", "#3fc8ff"]; let roi = Roi { cris: paires(m, "roi.cris", "m").into_iter().zip(vc).map(|((n, l), v)| (m.mat_de(n), l, v as usize)).collect(), ch: paires(m, "roi.ch", "t").into_iter().zip(CH).map(|((n, l), c)| (n, m.mat_de(n), l, teinte(c))).collect(), lf: mats(m, "D.roi.lf") };
        let lune = Lune { mob: paires(m, "lune.mob", "p").into_iter().enumerate().map(|(i, (p, l))| (p, m.n(&format!("D.lune.mob.{i}.m")), l)).collect(), or: m.mats("D.lune.or")[0], lan: paires(m, "lune.lan", "p"), mais: paires(m, "lune.mais", "p") };
        let voie = m.plus["huit"]["voie"].as_array().map_or(vec![], |l| l.iter().map(|q| { let q = nombres(q); [0, 3, 6].map(|k| V(q[k], q[k + 1], q[k + 2])) }).collect()); let huit = Huit { train: m.liste("D.huit.train"), rails: [0, 1].map(|i| m.mats(&format!("D.huit.rails.{i}"))[0]), am: { let n = m.n("D.huit.am"); Guirlande::nouvelle(m, n, &["#fff2c8", "#ff9fe0", "#8ff4ff"]) }, long: m.plus["huit"]["long"].as_f64().unwrap_or(1.), voie, s: 0., v: 7. };
        Decors { g: AMBIANCES.each_ref().map(|a| m.n(&format!("D.{}.g", a.id))), ode, cancan, roi, lune, huit }
    }
    pub fn vivre(&mut self, m: &mut Monde, quel: usize, p: &Pouls) {
        let &Pouls { t, coup: c, en, dt, bt, pistes } = p; let b = floor(bt) as i64;
        match quel {
            0 => { let d = &self.ode; const P: [[f64; 2]; 5] = [[-13.5, 5.2], [14.5, 6.6], [-22., 8.5], [22.5, 2.6], [8.5, 10.6]]; for (i, n) in d.ballons.iter().enumerate() { let u = i as f64 * 1.7; let q = &mut m[*n]; q.p.0 = P[i][0] + sin(t * 0.16 + u) * 0.9; q.p.1 = P[i][1] + sin(t * 0.42 + u) * 0.5 + c * 0.12; q.r.1 += dt * 0.09; q.r.2 = sin(t * 0.5 + u) * 0.04; m.regler(d.feux[i], "opacity", &[0.25 + 0.5 * en + 0.25 * c]); } m.regler(d.arc, "o", &[0.32 + 0.5 * en]); d.am.vivre(m, b, en); }
            1 => { let d = &mut self.cancan; m[d.roue].r.2 = -t * 0.12; for (i, n) in d.nac.iter().enumerate() { let i = i as f64; let a = i / 12. * 2. * PI; let q = &mut m[*n]; q.p = V(cos(a) * 9.5, sin(a) * 9.5 - 0.1, 0.); q.r.2 = t * 0.12 + sin(t + i) * 0.06; } d.ar.vivre(m, b, en); for g in &d.gu { g.vivre(m, b, en); }
                const Y: [f64; 5] = [2.6, 2.2, 5.4, 7.4, 1.4]; for (k, (n, jupe, v)) in d.ombs.iter_mut().enumerate() { *v += (0.7 + en * 3. - *v) * dt * 2.; m[*n].p.1 = Y[k] + sin(t * 0.8 + k as f64 * 1.4) * 0.3 + c * 0.16; let s = 1. + c * 0.05; let q = &mut m[*jupe]; q.r.1 += dt * *v; q.e = V(s, 1. / s, s); } for (i, n) in d.pans.iter().enumerate() { let i = i as f64; let q = &mut m[*n]; q.r.2 = sin(t * 0.6 + i * 2.) * 0.008; q.e.2 = 1. + sin(t * 0.9 + i) * 0.08 + c * 0.06; } }
            2 => { let d = &self.roi; for (i, (a, l, v)) in d.cris.iter().enumerate() { let f = pistes[*v]; m.regler(*a, "emissive", &fois(teinte(PISTES[*v]), 0.22 + en * 0.4 + f * 0.8 + 0.06 * sin(t * 1.3 + i as f64))); m.regler(*l, "opacity", &[0.16 + en * 0.3 + f * 0.45]); }
                for (n, a, l, k) in &d.ch { let s = 1. + c * 0.08 * (0.5 + en); m[*n].e = V(s, 2. - s, s); m.regler(*a, "emissive", &fois(*k, 0.2 + en * 0.5 + c * 0.15)); m.regler(*l, "opacity", &[0.18 + en * 0.35]); } for (i, l) in d.lf.iter().enumerate() { m.regler(*l, "opacity", &[0.24 + 0.08 * sin(t * 5. + i as f64 * 2.) + en * 0.2]); } }
            3 => { let d = &self.lune; const LAN: [f64; 9] = [1.6, 2., 1.8, 0.9, 3.6, 4., 3.4, 0.4, 0.6]; const MAIS: [f64; 4] = [-1.9, -2.2, -1.4, -1.3]; for (i, (p, a, l)) in d.mob.iter().enumerate() { let i = i as f64; m[*p].r.2 = sin(t * 0.7 + i * 1.9) * 0.022; m[*a].r.1 = sin(t * 0.6 + i) * 0.5; m.regler(*l, "opacity", &[0.16 + en * 0.4 + c * 0.12]); } m.regler(d.or, "emissive", &fois(teinte("#ffb84a"), 0.3 + en * 0.65 + c * 0.15));
                for (k, (p, l)) in d.lan.iter().enumerate() { let i = k as f64; m[*p].p.1 = LAN[k] + sin(t * 0.5 + i * 1.3) * 0.35; m[*p].r.2 = sin(t * 0.8 + i) * 0.07; m.regler(*l, "opacity", &[0.3 + en * 0.3 + 0.05 * sin(t * 6. + i * 3.)]); } for (k, (p, l)) in d.mais.iter().enumerate() { let i = k as f64; let q = &mut m[*p]; q.p.1 = MAIS[k] + sin(t * 0.4 + i) * 0.12; q.e.1 = q.e.0 * (1. + sin(t * 1.2 + i * 2.) * 0.018); m.regler(*l, "opacity", &[0.3 + en * 0.3]); } }
            _ => { let d = &mut self.huit; let n = d.voie.len(); if n == 0 { return; } let nf = n as f64; let sens = |k: usize| { let [_, s, h] = d.voie[k % n]; h.croix(s) }; let pente = sens((d.s / d.long * nf) as usize).1; d.v += (7. + en * 5. - pente * 6. - d.v) * dt * 1.6; d.s = (d.s + d.v * dt).rem_euclid(d.long);
                for (i, w) in d.train.iter().enumerate() { let u = ((d.s - i as f64 * 2.15) / d.long).rem_euclid(1.) * nf; let k = u as usize; let f = u - k as f64; let (a, b) = (d.voie[k % n], d.voie[(k + 1) % n]); let (x, y, z) = (a[1].vers(b[1], f).unit(), a[2].vers(b[2], f).unit(), sens(k).vers(sens(k + 1), f).unit() * -1.); let q = &mut m[*w]; q.p = a[0].vers(b[0], f); q.q = Some(qmatrice(&[x.0, x.1, x.2, 0., y.0, y.1, y.2, 0., z.0, z.1, z.2, 0., 0., 0., 0., 1.])); }
                for (a, c, f) in [(d.rails[0], "#2fd8ff", 0.5 + en * 1.1 + c * 0.3), (d.rails[1], "#ff3fb8", 0.28 + en * 0.6)] { m.regler(a, "emissive", &fois(teinte(c), f)); } d.am.vivre(m, floor(bt * 2.) as i64, en); }
        }
    }
}
