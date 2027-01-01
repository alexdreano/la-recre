//! Ce qu'on voit : l'estrade dans les nuages, la piste et ses quatre lames, le marimba, les lumières, les effets. Le musicien est dans `bete.rs`, ce qui l'entoure dans `decors.rs`.
use crate::{bete::TAILLE as GRANDEUR, decors::*}; use libm::{cos, exp, pow, sin, tan}; use std::f64::consts::PI; use vivant::*;
pub const PISTES: [&str; 4] = ["#ff4f64", "#ffb92b", "#1fcfa8", "#4f86ff"]; pub const LONG: f64 = 17.; const OR: &str = "#fff1d0";
fn lum(c: &str) -> [f64; 3] { teinte(c) }
/// un ressort qui revient à sa place, compté par petits pas
fn ressort(p: &mut f64, v: &mut f64, k: f64, a: f64, but: f64, dt: f64) { let n = (dt * 120.).ceil().max(1.); let h = dt / n; for _ in 0..n as usize { *v += ((but - *p) * k - *v * a) * h; *p += *v * h; } }
/* ── Le marimba de scène : huit lames, deux par piste ── */
struct Lame { n: N, mat: Mat, lueur: Mat, c: [f64; 3], d: f64, v: f64, e: f64 }
pub struct Marimba { g: N, plan: N, l: Vec<Lame>, vues: Vec<[V; 2]> }
impl Marimba {
    fn nouveau(m: &Monde) -> Marimba { let l = (0..8).map(|i| { let n = |a: &str| format!("marimba.L.{i}.{a}"); Lame { n: m.n(&n("q")), mat: m.mats(&n("m"))[0], lueur: m.mat_de(m.n(&n("lu"))), c: lum(PISTES[i >> 1]), d: 0., v: 0., e: 0. } }).collect(); let mut r = Marimba { g: m.n("marimba.g"), plan: m.n("marimba.plan"), l, vues: vec![] }; r.viser(m); r }
    /// où se frappe chaque lame, vu de l'animal : au bord et à une unité de là
    fn viser(&mut self, m: &Monde) { let (g, p) = (&m[self.g], &m[self.plan]); let bete = V(0., 0.42 + 3.6, -17.3); self.vues = self.l.iter().map(|l| { let q = &m[l.n]; [0., 1.].map(|k| { let a = qtourne(q.rotation(), V(0., 0.28, k)) + V(q.p.0, l.d.clamp(-0.16, 0.1), q.p.2); let b = qtourne(p.rotation(), a) + p.p; (b * g.e.0 + g.p - bete) * (1. / GRANDEUR) }) }).collect(); }
    pub fn vu_de_la_bete(&self, i: usize, k: f64) -> V { let [a, b] = self.vues[i]; a.vers(b, k) }
    pub fn frappe(&mut self, i: usize, f: f64) { let l = &mut self.l[i]; l.v -= 2.6 * f; l.e = l.e.max(f); }
    fn vivre(&mut self, m: &mut Monde, dt: f64, en: f64) { for l in &mut self.l { ressort(&mut l.d, &mut l.v, 520., 15., 0., dt); l.e *= exp(-dt * 5.); m[l.n].p.1 = borne(l.d, -0.16, 0.1); m.regler(l.mat, "emissive", &fois(l.c, 0.03 + en * 0.05 + l.e * 0.75)); m.regler(l.lueur, "opacity", &[l.e * 0.75]); } self.viser(m); }
}
/* ── La scène ── */
struct Lampe { g: N, bois: Mat, motif: Mat, trait_: Mat, lueur: Mat, c: [f64; 3], sombre: [f64; 3], clair: [f64; 3], e: f64, v: f64, a: f64, p: f64 }
/// une note à l'écran : son jeton, sa traînée ; elle ressert
pub struct Jeton { v: usize, pub g: N, pub t: N, pub trait_: Mat, pub on: f64, pris: bool }
#[derive(Clone, Copy)] struct Etincelle { t: f64, d: f64, p: V, v: V, c: [f64; 3], s: f64 }
#[derive(Clone, Copy)] struct Petale { t: f64, d: f64, p: V, v: V, s: f64, a: f64, b: f64 }
struct Onde { n: N, m: Mat, t: f64, r: f64, d: f64 }
struct Reg { t: R, bt: R, ener: R, ec: R, coup: R, f: R, nuit: R, aur: R, ray: R, pos: R, grains: R }
/// tout ce qui glisse d'une ambiance à l'autre : les dix couleurs, la lumière, la nuit, l'aurore, l'astre
#[derive(Clone, Copy)] struct Air { c: [[f64; 3]; 10], lum: [f64; 3], n: [f64; 6] }
fn air(a: &Ambiance) -> Air { Air { c: a.couleurs.map(lum), lum: lum(a.lum), n: [a.nuit, a.aurore, a.r, a.x, a.y, a.force] } }
const CHAMPS: [&str; 10] = ["uHaut", "uMil", "uHor", "uAstre", "uClair", "uOmbre", "uPiste", "uChaud", "uVoile", "uSol"];
pub struct Podium {
    pub id: usize, u: Reg, champs: [R; 10], ciel: N, hemi: N, cle: N, dos: N, rampe: N, faisceaux: Vec<(N, Mat, f64)>, jupe: Mat, amp: N, rail: N, reserve: Vec<Jeton>, lampes: Vec<Lampe>, ondes: Vec<Onde>, io: usize, motifs: [usize; 4], cols: Vec<(N, Mat, f64)>, pts: N, et: Vec<Etincelle>, ie: usize, conf: N, petales: Vec<Petale>, ic: usize, poussieres: Vec<(V, f64, f64)>,
    pub marimba: Marimba, decors: Decors, airs: Vec<vivant::Air>, pub quel: usize, vieux: Option<usize>, monte: f64, a: Air, pub large: f64, pub grand: f64, leger: bool, t: f64, pub ener: f64, pub coup: f64, pistes: [f64; 4], pub pixels: f64, de: De,
}
impl Podium {
    pub fn nouveau(m: &mut Monde, leger: bool, graine: u64) -> Podium {
        let mut de = De::nouveau(graine); let r = |m: &Monde, n: &str| m.partage(&format!("U.{n}")); let u = Reg { t: r(m, "uT"), bt: r(m, "uBt"), ener: r(m, "uEner"), ec: r(m, "uEc"), coup: r(m, "uCoup"), f: r(m, "uF"), nuit: r(m, "uNuit"), aur: r(m, "uAur"), ray: r(m, "uRay"), pos: r(m, "uPos"), grains: m.partage("uH") }; let champs = CHAMPS.map(|n| r(m, n)); let avec = |m: &Monde, l: Vec<N>| -> Vec<(N, Mat, f64)> { l.into_iter().map(|n| (n, m.mat_de(n), 0.)).collect() };
        let lampes = (0..4).map(|v| { let n = |a: &str| format!("cibles.{v}.{a}"); let c = lum(PISTES[v]); Lampe { g: m.n(&n("g")), bois: m.mats(&n("m"))[0], motif: m.mats(&n("mc"))[0], trait_: m.mats(&n("mt"))[0], lueur: m.mat_de(m.n(&n("lu"))), c, sombre: fois(c, 0.36), clair: fois(melc(c, [1.; 3], 0.55), 2.), e: 0., v: 0., a: 0., p: 0. } }).collect();
        let ondes: Vec<Onde> = m.liste("ondes").into_iter().map(|n| Onde { n, m: m.mat_de(n), t: 9., r: 1., d: 0.5 }).collect(); let motifs = std::array::from_fn(|i| m.maille(ondes[i].n).forme); let reserve = (0..4).map(|v| { let t = m.n(&format!("notes.{v}.t")); Jeton { v, g: m.n(&format!("notes.{v}.g")), t, trait_: m.mat_de(t), on: 0., pris: false } }).collect();
        let (pts, conf) = (m.n("pts"), m.n("conf")); let ne = m.forme_de(pts).sommets("position").len() / 3; let nc = m.maille(conf).combien(); for i in 0..nc { let g = m.maille(conf); g.teindre(i, [1.; 3]); g.poser(i, &composer(V(0., 0., 0.), [0., 0., 0., 1.], V(0., 0., 0.))); }
        let poussieres = (0..if leger { 34 } else { 80 }).map(|_| (V(de.entre(-16., 16.), de.entre(-1., 11.), de.entre(-30., 3.)), de.entre(0., 6.), de.entre(0.07, 0.22))).collect(); let c3 = |v: &serde_json::Value| -> [f64; 3] { std::array::from_fn(|k| v[k].as_f64().unwrap_or(0.)) }; let airs = AMBIANCES.iter().map(|a| { let v = &m.plus["airs"][a.id]; vivant::Air { haut: c3(&v["haut"]), milieu: c3(&v["milieu"]), bas: c3(&v["bas"]), terre: c3(&v["terre"]), halo: [0.; 3], force: 1., nuit: 0., heros: 1., percee: v.get("percee").map(|p| { let p = [c3(&p[0]), c3(&p[1])]; (p[0], V(p[1][0], p[1][1], p[1][2])) }) } }).collect();
        let mut s = Podium { id: m.scene("lieu"), u, champs, ciel: m.n("ciel"), hemi: m.n("hemi"), cle: m.n("cle"), dos: m.n("dos"), rampe: m.n("rampe"), faisceaux: avec(m, m.liste("faisceaux")), jupe: m.mats("jupe")[0], amp: m.n("amp"), rail: m.n("rail"), reserve, lampes, ondes, io: 0, motifs, cols: avec(m, m.liste("cols")), pts, et: vec![Etincelle { t: 9., d: 1., p: V(0., 0., 0.), v: V(0., 0., 0.), c: [0.; 3], s: 1. }; ne], ie: 0, conf, petales: vec![Petale { t: 9., d: 1., p: V(0., 0., 0.), v: V(0., 0., 0.), s: 0., a: 0., b: 0. }; nc], ic: 0, poussieres,
            marimba: Marimba::nouveau(m), decors: Decors::nouveaux(m), airs, quel: 0, vieux: None, monte: 1., a: air(&AMBIANCES[0]), large: if leger { 2.05 } else { 1.4 }, grand: if leger { 1.38 } else { 1.06 }, leger, t: 0., ener: 0., coup: 0., pistes: [0.; 4], pixels: 840., de }; let mer = m.n("mer"); m[mer].vu = true; for g in s.decors.g { m[g].vu = false; } s.ambiance(m, 0, true); s
    }
    pub fn x(&self, v: usize) -> f64 { (v as f64 - 1.5) * self.large }
    /// l'ombre des couleurs de l'image finale
    pub fn ombre(&self) -> [f64; 3] { lum(AMBIANCES[self.quel].couleurs[5]) }
    /// `net` : d'un coup, sans glisser d'une ambiance à l'autre
    pub fn ambiance(&mut self, m: &mut Monde, quel: usize, net: bool) { if quel != self.quel || net { if let Some(v) = self.vieux.take() { m[self.decors.g[v]].vu = false; } if quel != self.quel { if net { m[self.decors.g[self.quel]].vu = false; } else { self.vieux = Some(self.quel); } } self.quel = quel; self.monte = if net { 1. } else { 0. }; let g = &mut m[self.decors.g[quel]]; g.vu = true; g.p.1 = if net { 0. } else { -26. }; } m.scenes[self.id].air = Some(self.airs[quel].clone()); if net { self.a = air(&AMBIANCES[quel]); } self.fondre(m, 0.); }
    fn fondre(&mut self, m: &mut Monde, dt: f64) {
        let k = amorti(dt, 2.6); let b = air(&AMBIANCES[self.quel]); let a = &mut self.a; for i in 0..10 { a.c[i] = melc(a.c[i], b.c[i], k); m.mettre(self.champs[i], &a.c[i]); } a.lum = melc(a.lum, b.lum, k); for i in 0..6 { a.n[i] += (b.n[i] - a.n[i]) * k; } let [nuit, aur, ray, x, y, force] = a.n; m.mettre(self.u.nuit, &[nuit]); m.mettre(self.u.aur, &[aur]); m.mettre(self.u.ray, &[ray]); m.mettre(self.u.pos, &[x, y]);
        let [_, mil, hor, astre, clair, ombre, _, chaud, _, sol] = a.c; let blanc = [1.; 3]; m.regler(self.jupe, "diffuse", &melc(sol, blanc, 0.25)); let s = &mut m.scenes[self.id]; s.force = 0.5; if let Some(f) = &mut s.brume { f.0 = melc(hor, mil, 0.3); }
        let l = m[self.cle].lampe.as_mut().unwrap(); l.couleur = a.lum; l.force = force; let l = m[self.dos].lampe.as_mut().unwrap(); l.couleur = melc(astre, chaud, 0.3); l.force = 2.2; let l = m[self.hemi].lampe.as_mut().unwrap(); l.couleur = melc(mil, blanc, 0.5); l.sol = melc(clair, ombre, 0.35); l.force = 0.62; m[self.rampe].lampe.as_mut().unwrap().couleur = melc(chaud, lum("#fff0d8"), 0.5);
    }
    /* ── Les notes : un modèle par piste, copié à la demande, puis gardé pour les suivantes ── */
    pub fn prendre(&mut self, m: &mut Monde, v: usize) -> usize { let i = self.reserve.iter().position(|j| j.v == v && !j.pris).unwrap_or_else(|| { let (g, t, mat) = { let j = self.reserve.iter().find(|j| j.v == v).unwrap(); (j.g, j.t, j.trait_) }; let r = m.scenes[self.id].racine; let g = m.cloner(g, r).0; let t = m.cloner(t, r).0; let trait_ = m.copier_mat(mat); m.maille(t).parts[0].2 = trait_; self.reserve.push(Jeton { v, g, t, trait_, on: 0., pris: false }); self.reserve.len() - 1 }); let j = &mut self.reserve[i]; j.pris = true; m[j.g].vu = true; m[j.t].vu = false; i }
    pub fn rendre(&mut self, m: &mut Monde, i: usize) { let j = &mut self.reserve[i]; j.pris = false; m[j.g].vu = false; m[j.t].vu = false; } pub fn jeton(&mut self, i: usize) -> &mut Jeton { &mut self.reserve[i] }
    /* ── Effets ── */
    pub fn onde(&mut self, m: &mut Monde, x: f64, z: f64, c: &str, r: f64, d: f64, y: f64, motif: usize) { let i = self.io; self.io = (i + 1) % self.ondes.len(); let o = &mut self.ondes[i]; (o.t, o.r, o.d) = (0., r, d); m.maille(o.n).forme = self.motifs[motif]; m[o.n].p = V(x, y, z); m[o.n].vu = true; m.regler(o.m, "diffuse", &lum(c)); }
    fn etincelle(&mut self, p: V, c: &str, v: V, d: f64, s: f64) { let i = self.ie; self.ie = (i + 1) % self.et.len(); self.et[i] = Etincelle { t: 0., d, p, v, c: lum(c), s }; }
    pub fn confetti(&mut self, m: &mut Monde, p: V, c: &str, v: V, d: f64, s: f64) { let i = self.ic; self.ic = (i + 1) % self.petales.len(); self.petales[i] = Petale { t: 0., d, p, v, s, a: self.de.entre(0., 6.), b: self.de.entre(-6., 6.) }; m.maille(self.conf).teindre(i, lum(c)); }
    fn un_de<'a>(&mut self, l: &[&'a str]) -> &'a str { l[((self.de.un() * l.len() as f64) as usize).min(l.len() - 1)] }
    pub fn appui(&mut self, v: usize, oui: bool) { self.lampes[v].a = oui as i32 as f64; if oui { self.pistes[v] = self.pistes[v].max(0.3); } }
    /// une note réussie : la lame, la piste, le projecteur, le décor et les nuages répondent en même temps
    pub fn touche(&mut self, m: &mut Monde, v: usize, juste: bool, fort: bool) {
        let (x, c, g) = (self.x(v), PISTES[v], self.grand); let l = &mut self.lampes[v]; l.v = -3.6; l.e = 1.; self.pistes[v] = 1.; self.cols[v].2 = if juste { 0.55 } else { 0.3 }; self.onde(m, x, 0., c, if juste { g } else { 0.7 * g }, 0.42, 0.36, v); if juste { self.onde(m, x, 0., "#fff4d8", 0.55 * g, 0.28, 0.42, v); }
        for i in 0..if self.leger { 8 } else { 18 } { let d = &mut self.de; let (a, s) = (d.entre(0., 2. * PI), d.entre(1., 4.2)); let (h, t, k) = (d.entre(2., 7.), d.entre(0.35, 0.8), d.entre(0.12, 0.34)); self.etincelle(V(x, 0.4, 0.), if i % 3 != 0 { c } else { OR }, V(cos(a) * s, h, sin(a) * s * 0.6), t, k); }
        if juste || fort { for i in 0..if self.leger { 2 } else { 5 } { let c = if i % 2 == 1 { c } else { self.un_de(&AMBIANCES[self.quel].brin) }; let d = &mut self.de; let q = V(d.entre(-2.4, 2.4), d.entre(4.5, 8.), d.entre(-2.4, 0.6)); let (t, s) = (d.entre(1., 1.6), d.entre(0.09, 0.16)); self.confetti(m, V(x, 0.5, 0.), c, q, t, s); } }
    }
    pub fn tenir(&mut self, v: usize) { let x = self.x(v); self.pistes[v] = self.pistes[v].max(0.75); let l = &mut self.lampes[v]; l.e = l.e.max(0.7); self.cols[v].2 = self.cols[v].2.max(0.28); let d = &mut self.de; if d.un() < 0.6 { let (a, b, q, t, s, c) = (d.entre(-0.3, 0.3), d.entre(-0.2, 0.2), V(d.entre(-1.2, 1.2), d.entre(3., 6.), d.entre(-1., 0.5)), d.entre(0.4, 0.8), d.entre(0.1, 0.28), d.un() < 0.5); self.etincelle(V(x + a, 0.35, b), if c { PISTES[v] } else { OR }, q, t, s); } }
    pub fn temps(&mut self, fort: bool) { self.coup = if fort { 1. } else { 0.5 }; }
    pub fn fete(&mut self, m: &mut Monde, k: f64) {
        let b = AMBIANCES[self.quel].brin; let l = [b[0], b[1], b[2], PISTES[0], PISTES[1], PISTES[2], PISTES[3]]; let n = (if self.leger { 34. } else { 90. } * k).ceil() as usize; for i in 0..n { let s = if i % 2 == 1 { 1. } else { -1. }; let c = self.un_de(&l); let d = &mut self.de; let p = V(s * d.entre(5., 6.4), d.entre(-0.5, 0.5), d.entre(-13., -9.)); let v = V(-s * d.entre(0.5, 5.), d.entre(8., 15.), d.entre(-1., 4.)); let (t, e) = (d.entre(2., 3.4), d.entre(0.12, 0.22)); self.confetti(m, p, c, v, t, e); }
        self.onde(m, 0., -16.4, "#fff0d8", 11., 0.9, 0.7, 0); for (v, c) in PISTES.iter().enumerate() { self.pistes[v] = 1.; for _ in 0..(6. * k).ceil() as usize { let d = &mut self.de; let a = d.entre(0., 2. * PI); let q = V(cos(a) * 3., d.entre(3., 9.), sin(a) * 2.); let (t, s) = (d.entre(0.6, 1.2), d.entre(0.2, 0.5)); self.etincelle(V((v as f64 - 1.5) * 2., 3.4, -14.6), c, q, t, s); } }
    }
    /* ── Chaque image ── */
    /// `bt` : la position dans la mesure, en temps ; `ener` : l'élan voulu ; `vit` : la distance entre deux temps sur la piste
    pub fn vivre(&mut self, m: &mut Monde, dt: f64, bt: f64, ener: f64, vit: f64, oeil: V) {
        self.t += dt; let t = self.t; m[self.ciel].p = oeil; self.ener += (ener - self.ener) * amorti(dt, 4.); let en = self.ener; self.coup *= exp(-dt * 7.); let coup = self.coup; self.fondre(m, dt); m.mettre(self.u.t, &[t]); m.mettre(self.u.bt, &[bt.rem_euclid(4.)]); m.mettre(self.u.ec, &[vit]); m.mettre(self.u.ener, &[en]); m.mettre(self.u.coup, &[coup]); m.mettre(self.u.grains, &[self.pixels / (2. * tan(23f64.to_radians()))]);
        self.monte = (self.monte + dt * 0.8).min(1.); let k = 1. - self.monte; m[self.decors.g[self.quel]].p.1 = -k * k * k * 26.; self.decors.vivre(m, self.quel, &Pouls { t, coup, en, dt, bt, pistes: self.pistes }); if let Some(v) = self.vieux { let g = &mut m[self.decors.g[v]]; g.p.1 -= dt * 24.; if g.p.1 < -30. { g.vu = false; self.vieux = None; } }
        self.marimba.vivre(m, dt, en); let nuit = self.a.n[0];
        for (v, (n, mat, k)) in self.faisceaux.iter_mut().enumerate() { let v_ = v as f64; let a = t * 0.5 + v_ * 1.7; let d = V((v_ - 1.5) * (1.1 + 0.5 * sin(a)) * 1.4, 1., -15.6 + cos(a * 0.8)) - m[*n].p; m[*n].q = Some(qvers(V(0., -1., 0.), d.unit())); *k += ((0.035 + en * 0.1 + coup * 0.03 * en + self.pistes[v] * 0.14) * (0.6 + 0.7 * nuit) - *k) * amorti(dt, 16.); m.regler(*mat, "k", &[*k]); }
        for (v, l) in self.lampes.iter_mut().enumerate() { ressort(&mut l.p, &mut l.v, 420., 20., -l.a * 0.09, dt); l.e *= exp(-dt * 6.5); m[l.g].p.1 = 0.03 + borne(l.p, -0.17, 0.12); m.regler(l.bois, "emissive", &fois(l.c, 0.04 + l.a * 0.12 + l.e * 0.5 + en * 0.04)); m.regler(l.motif, "emissive", &fois(l.c, l.e * 0.9 + l.a * 0.2)); m.regler(l.trait_, "diffuse", &melc(l.sombre, l.clair, b01(l.e + l.a * 0.35))); m.regler(l.lueur, "opacity", &[l.e * 0.3]); self.pistes[v] *= exp(-dt * 6.); let (n, mat, k) = &mut self.cols[v]; *k *= exp(-dt * 7.); m[*n].vu = *k > 0.01; m.regler(*mat, "k", &[*k]); } m.mettre(self.u.f, &self.pistes);
        for o in &mut self.ondes { if m[o.n].vu { o.t += dt; let k = o.t / o.d; if k >= 1. { m[o.n].vu = false; } else { let r = 1. - k; m[o.n].taille(0.5 + (1. - r * r * r) * o.r); m.regler(o.m, "opacity", &[pow(r, 1.6)]); } } }
        self.grains(m, dt, nuit); let a = &AMBIANCES[self.quel]; if a.petale && self.de.un() < dt * 5. { let c = self.un_de(&["#ffb8d0", "#ffffff", "#ff8fb4"]); let d = &mut self.de; let (p, v, s) = (V(d.entre(-14., 14.), d.entre(8., 12.), d.entre(-26., 0.)), V(d.entre(-1., 1.4), -0.5, d.entre(-0.4, 0.8)), d.entre(0.1, 0.17)); self.confetti(m, p, c, v, 7., s); }
        let g = m.maille(self.conf); for (i, p) in self.petales.iter_mut().enumerate() { let avant = p.t < p.d; p.t += dt; if p.t < p.d { p.v.1 = (p.v.1 - 9.5 * dt).max(-1.9); p.v.0 *= 1. - dt; p.p += V(p.v.0 + sin(p.t * 3. + p.a) * 0.7, p.v.1, p.v.2) * dt; let s = p.s * ((p.d - p.t) * 3.).min(p.t * 9.).min(1.); g.poser(i, &composer(p.p, euler(V(p.a + p.b * p.t * 0.6, p.a * 2. + p.b * 0.5 * p.t, p.a), *b"XYZ"), V(s, s, s))); } else if avant { g.poser(i, &composer(p.p, [0., 0., 0., 1.], V(0., 0., 0.))); } }
        let nb = bt.floor() as i64; let pistes = PISTES.map(lum); let or = lum("#ffe9b8"); let g = m.maille(self.amp); for i in 0..g.combien() { let on = (i as i64 + nb) % 2 != 0; g.teindre(i, if on { fois(or, 1.5 + en) } else { fois(pistes[(i >> 1) % 4], 0.8 + en * 0.4) }); }
        let (vif, doux_) = (fois(lum("#fff0c8"), 1.7 + en * 1.3), fois(lum("#ffd08a"), 0.55 + en * 0.75)); let g = m.maille(self.rail); for i in 0..g.combien() { g.teindre(i, if ((i >> 1) as i64 + nb).rem_euclid(4) == 0 { vif } else { doux_ }); } m[self.rampe].lampe.as_mut().unwrap().force = 11. + ener * 17. + coup * 4. * (0.4 + en);
    }
    /// les étincelles, et les poussières qui flottent dans les places libres
    fn grains(&mut self, m: &mut Monde, dt: f64, nuit: f64) {
        let n = self.et.len(); let (mut pos, mut col, mut tai) = (vec![0f32; n * 3], vec![0f32; n * 3], vec![0f32; n]); let mut un = |i: usize, p: V, c: [f64; 3], s: f64| { pos[i * 3..i * 3 + 3].copy_from_slice(&[p.0 as f32, p.1 as f32, p.2 as f32]); col[i * 3..i * 3 + 3].copy_from_slice(&c.map(|v| v as f32)); tai[i] = s as f32; };
        for (i, e) in self.et.iter_mut().enumerate() { e.t += dt; let k = e.t / e.d; if k < 1. { e.v.1 -= 9. * dt; e.p += e.v * dt; if e.p.1 < 0.08 && e.p.2 > -13. { e.p.1 = 0.08; e.v.1 *= -0.4; } let a = pow(1. - k, 1.2); un(i, e.p, fois(e.c, a), e.s * (0.6 + 0.4 * a)); } }
        let b = AMBIANCES[self.quel].brin; for (i, (p, a, s)) in self.poussieres.iter_mut().enumerate() { *a += dt; p.1 += dt * 0.3; p.0 += sin(*a * 0.7) * dt * 0.3; if p.1 > 11. { p.1 = -1.; } let j = n - 1 - i; if self.et[j].t < self.et[j].d { continue; } un(j, *p, fois(lum(b[i % 3]), (0.3 + 0.35 * nuit + 0.3 * self.ener) * (0.5 + 0.5 * sin(*a * 1.7))), *s); }
        let f = m.forme_de(self.pts); f.sommets("position").copy_from_slice(&pos); f.sommets("color").copy_from_slice(&col); f.sommets("taille").copy_from_slice(&tai);
    }
}
