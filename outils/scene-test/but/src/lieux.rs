//! Les quatre terrains, relevés chacun à part : leur lumière, leur reflet dans l'eau, et ce qui y bouge.
use crate::defis::LIEUX; use libm::{atan2, cos, sin}; use std::f64::consts::PI; use vivant::*;
/// ce que le relevé d'un terrain dit de sa lumière et de son image
#[derive(Clone)] struct Ambiance { air: [[f64; 3]; 4], force: f64, expo: f64, brume: ([f64; 3], f64, f64), haut: [f64; 3], bas: [f64; 3], terre: [f64; 3], ciel: f64, astre: V, trans: f64, sol: Vec<f64>, contre: Vec<f64>, face: Vec<f64>, net: f64, flou: f64, eclat: f64, sat: f64, ombre: [f64; 3], acc: [f64; 3], poudre: Vec<[f64; 3]> }
fn nombres(v: &serde_json::Value) -> Vec<f64> { v.as_array().map_or(vec![], |l| l.iter().filter_map(|v| v.as_f64()).collect()) } fn trois(v: &serde_json::Value) -> [f64; 3] { let l = nombres(v); [l[0], l[1], l[2]] }
fn ambiance(p: &serde_json::Value) -> Ambiance { let n = |q: &serde_json::Value, d: f64| q.as_f64().unwrap_or(d); let b = nombres(&p["brume"]); let i = &p["image"]; Ambiance { air: ["haut", "milieu", "bas", "terre"].map(|k| trois(&p["air"][k])), force: n(&p["force"], 1.), expo: n(&p["expo"], 1.), brume: ([b[0], b[1], b[2]], b[3], b[4]), haut: trois(&p["haut"]), bas: trois(&p["bas"]), terre: trois(&p["terre"]), ciel: n(&p["ciel"], 1.), astre: trois(&p["astre"]).into(), trans: n(&p["trans"], 1.), sol: nombres(&p["sol"]), contre: nombres(&p["contre"]), face: nombres(&p["face"]), net: n(&i["net"], 9.), flou: n(&i["flou"], 3.), eclat: n(&i["eclat"], 0.3), sat: n(&i["sat"], 1.), ombre: trois(&i["ombre"]), acc: trois(&p["acc"]), poudre: p["poudre"].as_array().unwrap().iter().map(trois).collect() } }
struct Papillon { g: N, w: [N; 2], u: Vec<f64> }
enum Vie { Pre { ailes: N, brumes: Vec<(N, f64)>, papillons: Vec<Papillon> }, Plage { hl: Mat, ph: N, phm: Mat, bat: Vec<(N, Vec<f64>)>, mou: Vec<(N, [N; 2], Vec<f64>)> }, Neige { l: [Mat; 4], fu: Vec<(N, Mat, Vec<f64>)> }, Nuit { hp: Vec<Mat>, hh: Mat } }
/// l'eau montre l'arrière-plan à l'envers : une seconde scène, faite de ce que le terrain a de lointain
struct Reflet { image: usize, scene: usize, y: f64, place: R, taille: (u32, u32) }
struct Ici { n: usize, g: N, a: Ambiance, arriere: Vec<N>, vie: Vie, reflet: Option<Reflet>, loin: N }
#[derive(Clone, Copy)] struct Reglages { t: R, h: R, haut: R, bas: R, sol: R, astre: R, trans: R }
pub struct Terrain { scene: usize, racine: N, lampes: [N; 4], u: Reglages, ici: Option<Ici>, net: f64, leger: bool, garde: bool, tic: u32, pub fenetre: (f64, f64), scene_reflet: Option<usize> }
/// hauteur de l'eau de la plage et de la nuit, comme `EAU` dans leurs décors
const EAU: [f64; 4] = [0., -0.5, 0., -0.42];
/// change de groupe sans bouger ; un objet posé droit garde ses angles, que le jeu tourne
fn ranger(m: &mut Monde, n: N, dans: N) { let droit = m[n].parent.is_none_or(|p| m.placer(p) == UN); if droit { m.donner(n, dans); } else { m.attacher(n, dans); } }
const BIAIS: M = [0.5, 0., 0., 0., 0., 0.5, 0., 0., 0., 0., 0.5, 0., 0.5, 0.5, 0.5, 1.];
impl Terrain {
    pub fn nouveau(m: &mut Monde, leger: bool) -> Terrain { let scene = m.scene("lieu"); let p = |n: &str| m.partage(&format!("U.{n}")); let u = Reglages { t: p("uT"), h: p("uH"), haut: p("uHaut"), bas: p("uBas"), sol: p("uSol"), astre: p("uAstre"), trans: p("uTrans") }; Terrain { racine: m.scenes[scene].racine, lampes: ["hemi", "sol", "contre", "face"].map(|n| m.n(&format!("lampes.{n}"))), scene, u, ici: None, net: 26., leger, garde: false, tic: 0, fenetre: (1280., 800.), scene_reflet: None } }
    pub fn nom(&self) -> Option<usize> { self.ici.as_ref().map(|i| i.n) }
    pub fn acc(&self) -> [f64; 3] { self.ici.as_ref().map_or([1.; 3], |i| i.a.acc) } pub fn poudre(&self) -> Vec<[f64; 3]> { self.ici.as_ref().map_or(vec![[1.; 3]], |i| i.a.poudre.clone()) }
    /// à faire avant que le terrain affiché soit rendu : ce qui est commun à tous reprend sa place
    pub fn quitter(&mut self, m: &mut Monde) { if let Some(i) = self.ici.take() { for l in self.lampes { m.donner(l, self.racine); } if let Some(s) = self.scene_reflet { m.scenes[s].racine = self.racine; } m.detacher(i.g); } }
    /// le terrain `n` vient d'être joint au monde : il entre en scène
    pub fn arriver(&mut self, m: &mut Monde, n: usize) {
        self.quitter(m); let nom = LIEUX[n]; let plus = m.lieu(nom).expect("terrain absent").plus.clone(); let a = ambiance(&plus); let q = |k: &str| format!("{nom}.{k}"); let g = m.n(&q("g")); let arr = m.n(&q("arriere")); m.donner(g, self.racine); m[g].vu = true;
        // le lointain à part : le reflet ne montre que lui, et une partie se cache quand on garde
        let loin = m.groupe(Some(g)); let loin_arr = m.groupe(Some(loin)); if EAU[n] != 0. { for (de, vers) in [(g, loin), (arr, loin_arr)] { let mut l: Vec<N> = m[de].enfants.clone(); while let Some(x) = l.pop() { if x == loin || x == arr { continue; } if m[x].calques & 2 != 0 { ranger(m, x, vers); } else if m[x].maille.is_none() { l.extend(m[x].enfants.iter().copied()); } } } }
        let ma = |m: &Monde, k: &str| m.mats(&q(k))[0]; let lm = |m: &Monde, k: &str| -> Vec<Mat> { m.liste_mats(&q(k)).into_iter().map(|l| l[0]).collect() }; let lignes = |k: &str| -> Vec<Vec<f64>> { plus[k].as_array().map_or(vec![], |l| l.iter().map(nombres).collect()) }; let deux = |l: Vec<N>| [l[0], l[1]];
        let vie = match n {
            0 => Vie::Pre { ailes: m.n(&q("ailes")), brumes: m.liste(&q("brumes")).into_iter().map(|b| (b, m[b].p.0)).collect(), papillons: lignes("papillons").into_iter().enumerate().map(|(i, u)| Papillon { g: m.n(&q(&format!("papillons.{i}.g"))), w: deux(m.liste(&q(&format!("papillons.{i}.w")))), u }).collect() },
            1 => Vie::Plage { hl: ma(m, "hl"), ph: m.n(&q("ph")), phm: ma(m, "phm"), bat: m.liste(&q("bat")).into_iter().zip(lignes("bat")).collect(), mou: lignes("mou").into_iter().enumerate().map(|(i, u)| (m.n(&q(&format!("mou.{i}.g"))), deux(m.liste(&q(&format!("mou.{i}.a")))), u)).collect() },
            2 => Vie::Neige { l: ["hl", "hg", "hs", "hf"].map(|k| ma(m, k)), fu: m.liste(&q("fu")).into_iter().zip(lm(m, "fum")).zip(lignes("fu")).map(|((n, m), u)| (n, m, u)).collect() }, _ => Vie::Nuit { hp: lm(m, "hp"), hh: ma(m, "hh") } };
        { let s = &mut m.scenes[self.scene]; s.brume = Some(a.brume); s.force = a.force; if let Some(r) = &mut s.air { [r.haut, r.milieu, r.bas, r.terre] = a.air; } }
        let reflet = (EAU[n] != 0.).then(|| { let mut s = m.scenes[self.scene].clone(); s.racine = loin; let scene = match self.scene_reflet { Some(i) => { m.scenes[i] = s; i } None => { m.scenes.push(s); m.scenes.len() - 1 } }; self.scene_reflet = Some(scene); Reflet { image: m.textures[&q("miroir")][0], scene, y: EAU[n], place: m.partage(&q("mMir")), taille: (0, 0) } });
        let coul = |l: &[f64]| [l[0], l[1], l[2]]; let [h, s, c, f] = self.lampes; let mut regle = |n: N, c: [f64; 3], force: f64, p: Option<V>| { let o = &mut m[n]; if let Some(p) = p { o.p = p; } let l = o.lampe.as_mut().unwrap(); l.couleur = c; l.force = force; }; regle(h, a.haut, a.ciel, None); regle(s, coul(&a.sol), a.sol[3], Some(V(a.sol[4], a.sol[5], a.sol[6]))); regle(c, coul(&a.contre), a.contre[3], Some(V(a.astre.0 * -10., 8., -20.))); regle(f, coul(&a.face), a.face[3], Some(V(a.face[4], a.face[5], a.face[6]))); m[h].lampe.as_mut().unwrap().sol = a.terre; if reflet.is_some() { for l in self.lampes { m.donner(l, loin); } }
        let v = a.astre.unit(); for (r, x) in [(self.u.haut, a.haut), (self.u.bas, a.bas), (self.u.sol, coul(&a.sol)), (self.u.astre, v.into())] { m.mettre(r, &x); } m.mettre(self.u.trans, &[a.trans]); self.ici = Some(Ici { n, g, a, arriere: vec![arr, loin_arr], vie, reflet, loin }); self.vers(m, self.garde); self.tic = 0;
    }
    /// quand on garde, la caméra recule derrière le but : ce qui la gênerait disparaît
    pub fn vers(&mut self, m: &mut Monde, garde: bool) { self.garde = garde; if let Some(i) = &self.ici { for a in &i.arriere { m[*a].vu = !garde; } } }
    /// `d` : la distance à garder nette ; `coupe` : la caméra vient de sauter ; `haut` : hauteur de l'image, en points
    pub fn anime(&mut self, m: &mut Monde, t: f64, dt: f64, d: f64, coupe: bool, haut: f64) {
        m.mettre(self.u.t, &[t]); m.mettre(self.u.h, &[haut]); self.net += (d - self.net) * amorti(dt, 3.); if dt > 0.3 || coupe { self.net = d; } let Some(i) = &self.ici else { return }; let op = |m: &mut Monde, q: Mat, v: f64| m.regler(q, "opacity", &[v]);
        match &i.vie {
            Vie::Pre { ailes, brumes, papillons } => { m[*ailes].r.2 = -t * 0.38; for (k, (b, x)) in brumes.iter().enumerate() { m[*b].p.0 = x + sin(t * 0.06 + k as f64 * 2.) * 2.5; } for p in papillons { let [a, x, y, z, v] = p.u[..] else { continue }; let s = t * v + a; let g = &mut m[p.g]; g.p = V(x + sin(s * 1.3) * 2.4 + sin(s * 3.1) * 0.4, y + sin(s * 4.) * 0.25 + sin(t * 7. + a) * 0.05, z + cos(s) * 2.); g.r = V(0., atan2(cos(s * 1.3) * 3.1, -sin(s) * 2.), 0.); let f = sin(t * 17. + a) * 0.9 + 0.25; m[p.w[0]].r.2 = f; m[p.w[1]].r.2 = -f; } }
            Vie::Plage { hl, ph, phm, bat, mou } => { op(m, *hl, 0.5 + 0.08 * sin(t * 5.) * sin(t * 3.1)); let e = sin(t * 1.3).max(0.).powi(6); op(m, *phm, 0.25 + 0.75 * e); m[*ph].taille(6. + 9. * e); for (n, u) in bat { let (x, v, i) = (u[0], u[1], u[2]); let o = &mut m[*n]; let s = t * v * 0.12 + i; o.p.0 = x + sin(s) * 9.; o.p.1 = EAU[1] + 0.25 + sin(t * 0.8 + i) * 0.1; o.r.2 = sin(t * 0.7 + i * 2.) * 0.05; o.r.1 = if cos(s) > 0. { 0. } else { PI }; }
                for (g, w, u) in mou { let (a, r, h, z, v) = (u[0], u[1], u[2], u[3], u[4]); let s = t * v + a; let g = &mut m[*g]; g.p = V(cos(s) * r * 1.6, h + sin(s * 3.) * 0.5, z + sin(s) * r); g.r.1 = -s + if v > 0. { PI } else { 0. }; g.r.2 = if v > 0. { 0.25 } else { -0.25 }; let f = sin(t * 5. + a * 7.) * 0.5 * (0.4 + 0.6 * sin(t * 0.7 + a).max(0.)); m[w[0]].r.2 = f; m[w[1]].r.2 = -f; } }
            Vie::Neige { l, fu } => { for (q, v) in l.iter().zip([0.62 + 0.08 * sin(t * 6.) * sin(t * 3.7), 0.45 + 0.1 * sin(t * 1.7), 0.45 + 0.2 * sin(t * 2.3), 0.36 + 0.03 * sin(t * 4.3)]) { op(m, *q, v); } for (n, q, p) in fu { let (x, y, z, d) = (p[0], p[1], p[2], p[3]); let u = (t * 0.1 + d).rem_euclid(1.); let o = &mut m[*n]; o.p = V(x + u * u * 2.6 + sin(t * 0.5 + d * 9.) * 0.15, y + u * 3.4, z); o.taille(0.7 + u * 2.6); op(m, *q, 0.3 * (u * 6.).min(1.) * (1. - u)); } }
            Vie::Nuit { hp, hh } => { for (k, q) in hp.iter().enumerate() { let k = k as f64; op(m, *q, 0.38 + 0.07 * sin(t * 2.2 + k * 1.7) * sin(t * 1.3 + k)); } op(m, *hh, 0.55 + 0.1 * sin(t * 5.) * sin(t * 3.3)); }
        }
    }
    /// ce que l'eau montre : vu par un œil placé sous elle, tourné à l'envers
    pub fn refleter(&mut self, m: &mut Monde, cam: &Camera, (l, h): (f64, f64)) -> Vec<Vers> {
        let Some(r) = self.ici.as_mut().and_then(|i| i.reflet.as_mut()) else { return vec![] }; let k = if self.leger { 4. } else { 2.5 }; let t = (((l / k) as u32).max(4), ((h / k) as u32).max(4)); if r.taille != t { r.taille = t; m.repeindre(r.image, Points::Cible { l: t.0, h: t.1, mips: false }); }
        let mut c = *cam; let miroir = |p: V| V(p.0, 2. * r.y - p.1, p.2); let de = miroir(cam.p); let but = miroir(cam.p + qtourne(cam.q, V(0., 0., -1.))); let mut haut = qtourne(cam.q, V(0., 1., 0.)); haut.1 *= -1.; c.p = de; c.q = regarder(de, but, haut); m.mettre(r.place, &mul(&mul(&BIAIS, &c.projection()), &c.vue())); vec![Vers { image: r.image, scene: r.scene, camera: c, garder: false, vide: [0., 0., 0., 1.], plat: false, cadre: None, ciseaux: None }]
    }
    /// sur téléphone, les ombres une image sur deux
    pub fn ombres(&mut self) -> bool { self.tic += 1; !self.leger || self.tic % 2 == 1 }
    pub fn image(&self, cam: Camera) -> Image { let Some(Ici { a, .. }) = &self.ici else { return Image::simple(self.scene, cam, [9., 34., 190.], 0., 0., 1., 1.) }; let d = self.net; Image { ombre: a.ombre, ..Image::simple(self.scene, cam, [d + a.net, d + 34., d + 190.], a.flou.min(4.), a.eclat * 0.8, a.sat * 0.95, a.expo) } }
    pub fn loin(&self) -> Option<N> { self.ici.as_ref().map(|i| i.loin) }
}
