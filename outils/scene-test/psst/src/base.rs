//! Ce que partagent les vingt énigmes : le grenier et sa caméra, les lueurs, leurs prisons, les petits effets, et l'accès aux objets du relevé.
//! Chaque énigme attend cachée dans le relevé ; `Ctx::monter` en fait une copie qu'on bouge et qu'on jette ensuite.
use crate::regles::*;
use libm::{cos, sin};
use std::{collections::HashMap, f64::consts::PI};
use vivant::*;

pub const TEINTES: [&str; 5] = ["#ffd166", "#7fe8d0", "#ff9fc0", "#a9c8ff", "#c8f07a"];
pub fn v(x: f64, y: f64, z: f64) -> V { V(x, y, z) }
/// va un peu trop loin, puis revient
pub fn rebond(t: f64) -> f64 { if t >= 1. { 1. } else { 1. - libm::pow(2., -9. * t) * cos(t * 9.5) } }
/// rapproche `a` de `b`
pub fn suit(a: &mut f64, b: f64, dt: f64, k: f64) { *a += (b - *a) * amorti(dt, k); }
/// l'écart d'un angle à un autre, par le plus court
pub fn ecart(a: f64, b: f64) -> f64 { let mut d = b - a; while d > PI { d -= 2. * PI; } while d < -PI { d += 2. * PI; } d }

/* ── Le grenier ── */
#[derive(Clone, Copy, Debug)] pub struct Vue { pub l: f64, pub h: f64, pub inc: f64, pub x: f64, pub y: f64, pub z: f64, pub roul: f64 }
pub const VUE: Vue = Vue { l: 8.6, h: 6.3, inc: 0.72, x: 0., y: 0.3, z: 0.1, roul: 0. };
/// la part de chaque lumière, 1 : celle du grenier
#[derive(Clone, Copy, PartialEq, Debug)] pub struct Lum { pub cle: f64, pub hemi: f64, pub env: f64, pub lune: f64, pub chaud: f64, pub fond: f64 }
pub const LUM: Lum = Lum { cle: 1., hemi: 1., env: 1., lune: 1., chaud: 1., fond: 1. };
/// quatre nuits : ciel (haut, bas, nuages), papier peint (fond, motif), tapis (fond, fil), lampe, ciel et sol diffus, lune, rideau
/// ce que le décor des reflets envoie de devant et d'en haut (le grand mur clair derrière l'œil, les deux lampes) : couleur, puis d'où cela vient, pour chaque ambiance.
/// Le ciel du socle ne connaît que haut, tour et bas : il en faisait une moyenne, et les murs et le coffre sortaient trop sombres. Calculé en éclairant cette pièce point par point, au plus près de Three.js
const PIECE: [([f64; 3], [f64; 3]); 4] = [([1.592, 1.039, 0.620], [-0.152, 0.644, 0.750]), ([1.506, 1.142, 0.638], [-0.145, 0.682, 0.717]), ([1.594, 1.032, 0.657], [-0.073, 0.682, 0.728]), ([1.388, 1.115, 0.717], [-0.138, 0.717, 0.683])];
const AMBIANCES: [[&str; 12]; 4] = [
    ["#101a5e", "#5a6be8", "#8f9bff", "#2f6f86", "#3f8a9c", "#7d2347", "#ffc873", "#ffc68a", "#8fa0ff", "#c06a7a", "#8fb4ff", "#c8503f"],
    ["#2a1060", "#d868b8", "#ff9fd0", "#6d3d86", "#8450a0", "#17616b", "#ffd58a", "#ffbf8c", "#c09cff", "#c0607a", "#d6a4ff", "#2f8f92"],
    ["#04354f", "#46c8b4", "#a4ffe0", "#2c6b52", "#3b8464", "#4b3189", "#ffcf80", "#ffcb8a", "#86d8e0", "#a8705a", "#8ff0e0", "#d4782f"],
    ["#3b2f8a", "#ff9a76", "#ffd0a8", "#a4513f", "#ba6750", "#22457f", "#ffd894", "#ffc890", "#c6aaff", "#d07a5c", "#ffb0a0", "#3a8a6a"],
];
const CLE: V = V(-6.5, 13., 3.6);
struct Reglages { vent: R, lune: R, t: R, a: R, b: R, n: R, q: R, jour: R, pt: R, pk: R, ph: R }
struct Flamme { f: N, g: N, x: f64, off: f64 }
pub struct Grenier {
    pub vue: Vue, pub vb: Vue, pub niv: Lum, pub but: Lum, dir: (V, V, [f64; 3], [f64; 3]), quart: ([f64; 4], [f64; 4], f64, f64), par: (f64, f64), pub t: f64, pub quel: usize,
    /// l'écran, en pixels de la page
    pub l: f64, pub h: f64, pub dens: f64, pub tactile: bool, pub cam: Camera, pub loin: f64, u: Reglages, flammes: Vec<Flamme>, amp: Vec<([f64; 3], f64)>, airs: Vec<[[f64; 3]; 4]>, vus: [Vec<u8>; 2],
    pub tete: N, pub souris: N, abat: N, hal: N, cle: N, hemi: N, lune: N, chaud: N,
}
impl Grenier {
    pub fn cadrer(&mut self, v: Vue, vite: bool) { self.vb = v; if vite { self.vue = v; } }
    pub fn lumiere(&mut self, l: Lum, vite: bool) { self.but = l; if vite { self.niv = l; } }
    /// ce qui est revenu dans le ciel (lune, comète, nuage, soleil) et la part de jour
    pub fn ciel(&mut self, l: [bool; 4], jour: f64, vite: bool) { self.quart.1 = l.map(|v| v as u8 as f64); self.quart.3 = jour; if vite { self.quart.0 = self.quart.1; self.quart.2 = jour; } }
    pub fn soleil(&mut self, p: Option<V>, c: Option<[f64; 3]>) { self.dir.1 = p.unwrap_or(CLE); self.dir.3 = c.unwrap_or_else(|| teinte(AMBIANCES[self.quel][7])); }
    /// d'un point du monde à l'écran, en pixels de la page
    pub fn ecran(&self, p: V) -> (f64, f64) { let q = self.cam.projeter(p); ((q.0 + 1.) / 2. * self.l, (1. - q.1) / 2. * self.h) }
    pub fn rayon(&self, x: f64, y: f64) -> V { self.cam.rayon(x / self.l * 2. - 1., 1. - y / self.h * 2.) }
    /// le point à la hauteur `h` sous un point de l'écran
    pub fn sur(&self, x: f64, y: f64, h: f64) -> V { let d = self.rayon(x, y); let t = (h - self.cam.p.1) / d.1; if t.is_finite() && t > 0. { self.cam.p + d * t } else { v(0., h, 0.) } }
    fn placer(&mut self) {
        let a = self.l / self.h; let debout = a < 1.; let q = &self.vue; let inc = q.inc + if debout { 0.13 } else { 0. }; let e = (q.l / a).max(q.h * if debout { 1.1 } else { 1. }); let d = e / 2. / libm::tan(self.cam.fov * PI / 360.);
        let c = v(q.x + self.par.0 * 0.1, q.y, q.z + if debout { -0.35 } else { 0. }); self.cam.aspect = a; self.cam.p = c + v(sin(self.par.0 * 0.05), sin(inc + self.par.1 * 0.03), cos(inc + self.par.1 * 0.03)) * d; self.cam.q = regarder(self.cam.p, c, v(sin(q.roul), cos(q.roul), 0.)); self.loin = d;
    }
}

/* ── Un visage : deux grands yeux qui suivent, clignent ou dorment, des joues et une bouche ── */
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Mine { Content, Rit, Dort, Peur }
#[derive(Clone)] pub struct Visage { g: N, yeux: Vec<N>, fermes: Vec<N>, sourire: N, rond: N, ecart: f64, haut: f64, cl: f64, pub mine: Mine, x: f64, y: f64 }
impl Visage {
    pub fn nouveau(n: &dyn Fn(&str) -> N, ecart: f64, haut: f64, de: &mut De) -> Visage { Visage { g: n("g"), yeux: vec![n("yeux.0"), n("yeux.1")], fermes: vec![n("fermes.0"), n("fermes.1")], sourire: n("sourire"), rond: n("rond"), ecart, haut, cl: de.entre(1., 4.), mine: Mine::Content, x: 0., y: 0. } }
    pub fn vivre(&mut self, m: &mut Monde, de: &mut De, dt: f64, t: f64, vise: Option<V>) {
        self.cl -= dt; if self.cl < -0.13 { self.cl = de.entre(1.6, 5.); } let b = if self.cl < 0. { 0.12 } else { 1. }; let dort = self.mine == Mine::Dort; let rit = self.mine == Mine::Rit; let clos = dort || rit; let (mut x, mut y) = (0., 0.);
        if let Some(c) = vise { let q = lieu(&m.placer(self.g)); x = borne((c.0 - q.0) * 0.16, -1., 1.); y = borne((c.1 - q.1 - (c.2 - q.2) * 0.4) * 0.16, -1., 1.); } suit(&mut self.x, x, dt, 7.); suit(&mut self.y, y, dt, 7.);
        for (i, n) in self.yeux.iter().enumerate() { let o = &mut m[*n]; o.vu = !clos; suit(&mut o.e.1, if self.mine == Mine::Peur { 1.18 } else { 1. } * b, dt, 40.); o.p.0 = if i > 0 { 1. } else { -1. } * self.ecart + self.x * 0.045; o.p.1 = 0.02 + self.haut + self.y * 0.035; }
        for n in &self.fermes { let o = &mut m[*n]; o.vu = clos; o.r.0 = if dort { PI } else { 0. }; o.p.1 = self.haut + if dort { 0.05 } else { -0.01 }; }
        let sourit = rit || self.mine == Mine::Content; m[self.sourire].vu = sourit; m[self.sourire].taille(if rit { 1.35 } else { 1. }); m[self.rond].vu = !sourit; m[self.rond].taille(if dort { 0.55 + 0.2 * sin(t * 2.) } else { 1. });
    }
}
/* ── La lueur : une petite goutte de lumière curieuse ── */
#[derive(Clone)] pub struct Lueur { pub g: N, o: N, pub f: Visage, bras: Vec<N>, lampe: N, corps: Mat, halo: Mat, pub i: usize, pub couleur: [f64; 3], pub e: f64, pub eclat: f64, pub saute: f64, pub tourne: f64, pub vole: bool, pub depart: V, pub regarde: Option<V>, phase: f64 }
impl Lueur {
    pub fn vivre(&mut self, m: &mut Monde, de: &mut De, dt: f64, t: f64) {
        self.f.vivre(m, de, dt, t, self.regarde); let mine = self.f.mine; let s = sin(t * if mine == Mine::Dort { 1.4 } else { 2.6 } + self.phase); self.saute = (self.saute - dt * 1.6).max(0.); self.tourne = (self.tourne - dt * 1.3).max(0.); let q = sin(self.saute * PI * 2.).abs() * 0.28;
        let o = &mut m[self.o]; o.p.1 = s * 0.025 + q + if self.vole { sin(t * 3.) * 0.06 } else { 0. }; o.e = v(1. - s * 0.02 - q * 0.12, 1. + s * 0.025 + q * 0.25, 1. - s * 0.02); o.r.1 = doux(0., 1., self.tourne) * PI * 4.; o.r.2 = if mine == Mine::Peur { sin(t * 34.) * 0.025 } else { sin(t * 1.3 + self.phase) * 0.05 };
        let joie = mine == Mine::Rit || self.vole; for (k, b) in self.bras.iter().enumerate() { let z = if k > 0 { 1. } else { -1. }; m[*b].r.2 = z * if joie { 2.3 + sin(t * 14. + k as f64) * 0.35 } else { 0.7 + s * 0.1 }; m[*b].p.1 = if joie { 0.03 } else { -0.06 }; }
        let e = self.eclat * (1. + 0.06 * s); m.regler(self.corps, "emissive", &fois(self.couleur, 0.4 * e)); m.regler(self.halo, "opacity", &[e.min(1.)]); if let Some(l) = &mut m[self.lampe].lampe { l.force = 4. * e; }
    }
}
/* ── Ceux qui dormaient dans les coffres : la lune, une comète, un nuage, le soleil ── */
pub struct Dormeur { pub g: N, o: N, pub f: Visage, i: usize, parts: Vec<N> }
impl Dormeur {
    pub fn vivre(&mut self, m: &mut Monde, de: &mut De, dt: f64, t: f64, vise: V) {
        self.f.vivre(m, de, dt, t, Some(vise)); for (k, n) in self.parts.iter().enumerate() { let u = k as f64; let o = &mut m[*n]; match self.i { 0 => o.p.0 = 0.72 + sin(t * 2.) * 0.04, 1 => o.p = v(0.5 + u * 0.3, 0.55 + u * 0.2 + sin(t * 4. - u * 0.6) * 0.12, -0.35 - u * 0.1), 2 => { let q = (t * 0.7 + u * 0.2) % 1.; o.p = v((u - 2.) * 0.42, -0.7 - q * 0.9, 0.1); o.taille((1. - q) * if q > 0.05 { 1. } else { 0. }); } _ => { o.r.2 = t * 0.35; o.taille(1. + 0.04 * sin(t * 3.)); } } }
        m[self.o].p.1 = sin(t * 1.7) * 0.09; m[self.o].r.2 = sin(t * 1.1) * 0.06;
    }
}
/* ── Le grand coffre, avec ses cinq étoiles creuses ── */
pub struct Coffre { pub g: N, pv: N, yeux: Vec<(N, N)>, etoiles: Vec<(N, f64, bool)>, dedans: N, mat: Vec<Mat>, pub ouvert: f64, pub secoue: f64, cl: f64 }
impl Coffre {
    pub fn nouveau(m: &Monde) -> Coffre { Coffre { g: m.n("coffre.g"), pv: m.n("coffre.pv"), yeux: (0..2).map(|i| (m.n(&format!("coffre.yeux.{i}.o")), m.n(&format!("coffre.yeux.{i}.n")))).collect(), etoiles: m.liste("coffre.pleines").into_iter().map(|n| (n, 0., false)).collect(), dedans: m.n("coffre.dedans"), mat: m.mats("coffre.mats.yeux"), ouvert: 0., secoue: 0., cl: 2. } }
    pub fn regard(&self, m: &mut Monde, c: &str) { for a in &self.mat { m.regler(*a, "diffuse", &fois(teinte(c), 2.1)); } }
    pub fn place(&self, m: &mut Monde, i: usize) -> V { lieu(&m.placer(self.etoiles[i].0)) }
    pub fn remplir(&mut self, n: usize, vite: bool) { for (i, e) in self.etoiles.iter_mut().enumerate() { e.2 = i < n; if vite { e.1 = e.2 as u8 as f64; } } }
    pub fn vivre(&mut self, m: &mut Monde, de: &mut De, dt: f64, t: f64, vise: Option<V>) {
        self.cl -= dt; if self.cl < -0.13 { self.cl = de.entre(1.4, 4.4); } let w = lieu(&m.placer(self.g)); for (o, n) in &self.yeux { let q = &mut m[*o]; suit(&mut q.e.1, if self.cl < 0. { 0.08 } else { 1. }, dt, 30.); q.vu = self.ouvert < 0.05; let (x, y) = vise.map_or((sin(t * 0.7) * 0.06, sin(t * 0.43) * 0.04), |c| (borne((c.0 - w.0) * 0.02, -0.07, 0.07), borne((c.1 - w.1 - 1. - (c.2 - w.2 - 1.) * 0.4) * 0.025, -0.06, 0.06))); let q = &mut m[*n]; suit(&mut q.p.0, x, dt, 8.); suit(&mut q.p.1, y, dt, 8.); }
        for (i, (n, k, but)) in self.etoiles.iter_mut().enumerate() { *k = b01(*k + if *but { dt * 1.4 } else { -dt * 3. }); m[*n].taille(rebond(*k).max(0.001) * (1. + 0.05 * sin(t * 3. + i as f64))); }
        m[self.pv].r.0 = -rebond(b01(self.ouvert)) * 1.75 - self.secoue.max(0.) * 0.05 * sin(t * 19.).abs(); self.secoue = (self.secoue - dt).max(0.); m[self.g].r.2 = if self.secoue > 0. { sin(t * 38.) * 0.012 * (self.secoue * 3.).min(1.) } else { 0. }; m[self.dedans].vu = self.ouvert > 0.05;
    }
}

/* ── Éclats et petits signes ── */
struct Eclat { n: N, mat: Mat, cle: (N, u32), t: f64, taille: f64, x: f64, vx: f64, vy: f64, vz: f64, duree: f64, zig: f64, g: f64 }
#[derive(Default)] pub struct Effets { l: Vec<Eclat> }
#[derive(Clone, Copy)] pub struct Gerbe { pub force: f64, pub haut: f64, pub taille: f64, pub duree: f64, pub g: f64 }
pub const GERBE: Gerbe = Gerbe { force: 2.4, haut: 2.6, taille: 0.16, duree: 0.9, g: 5. };
#[derive(Clone, Copy)] pub struct Monte { pub taille: f64, pub vx: f64, pub vy: f64, pub duree: f64, pub zig: f64 }
pub const MONTE: Monte = Monte { taille: 0.6, vx: 0., vy: 0.9, duree: 1.3, zig: 0. };
/// les signes du relevé, dans son ordre ; les notes et les cinq signes de l'oiseau suivent la teinte
pub const QUOI_JAUNE: usize = 0; pub const QUOI: usize = 1; pub const QUOI_BLEU: usize = 2; pub const OH: usize = 3; pub const OH_ROUGE: usize = 4; pub const BRR: usize = 5; pub const BAS: usize = 6; pub const HAUT: usize = 7; pub const COIN: usize = 8; pub const DODO: usize = 9; pub const COEUR: usize = 10; pub const NOTE: usize = 11; pub const NOTES: usize = 16; pub const SIGNE: usize = 21;

/* ── Ce qu'on attrape ── */
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Mode { Touche, Pose, Tourne, Glisse, Mene }
/// un endroit où poser : son nom, sa place, son rayon
#[derive(Clone, Copy, Debug)] pub struct Cible { pub k: Id, pub p: V, pub r: f64 }
#[derive(Clone, Debug)] pub struct Verse { pub t: f64, pub but: V, pub couleur: &'static str, pub cote: f64, pub haut: f64, pub duree: f64, pub penche: f64, pub recul: f64, pub suite: u32 }
pub const VERSE: Verse = Verse { t: 0., but: V(0., 0., 0.), couleur: "#8fdcff", cote: 1., haut: 1.25, duree: 0.95, penche: 0.95, recul: 0.95, suite: 0 };
#[derive(Clone, Debug)] pub struct Prise {
    pub id: Id, pub o: N, pub mode: Mode, pub r: f64, pub haut: f64, pub cy: Option<f64>, pub pied: Option<f64>, pub sens: i32, pub pas: f64, /// 'x' ou 'y' : tourne en glissant tout droit
    pub droit: Option<char>, pub axe: char, pub unite: f64, pub tape: Option<Coup>, pub sans_taille: bool, pub droite: bool, pub discret: bool, pub maison: V, pub libre: Option<V>,
    pub presse: f64, pub saut: f64, pub refus: f64, pub vit: f64, pub e: f64, pub e0: f64, pub tient: f64, pub depart: (f64, f64), pub bouge: bool, pub bute: bool, pub ecart: (f64, f64), pub a0: f64, pub yp: Option<f64>, pub g0: V, pub n0: f64, pub g: Option<f64>, pub au_clavier: bool, pub vise: Option<Cible>, pub verse: Option<Verse>, pub fige: bool,
}
/// les réglages d'origine d'une prise ; `o` et `id` viennent avec `Ctx::prise`
pub fn prise(mode: Mode, r: f64) -> Prise { Prise { id: mot(""), o: N(0), mode, r, haut: 0.75, cy: None, pied: None, sens: 1, pas: PI / 4., droit: None, axe: 'x', unite: 1., tape: None, sans_taille: false, droite: false, discret: false, maison: V(0., 0., 0.), libre: None, presse: 0., saut: 0., refus: 0., vit: 0., e: 1., e0: 1., tient: 0., depart: (0., 0.), bouge: false, bute: false, ecart: (0., 0.), a0: 0., yp: None, g0: V(0., 0., 0.), n0: 0., g: None, au_clavier: false, vise: None, verse: None, fige: false } }
impl Prise { pub fn cy(self, y: f64) -> Self { Self { cy: Some(y), ..self } } pub fn haut(self, haut: f64) -> Self { Self { haut, ..self } } pub fn pied(self, r: f64) -> Self { Self { pied: Some(r), ..self } } pub fn raide(self) -> Self { Self { sans_taille: true, ..self } } pub fn chez(self, maison: V) -> Self { Self { maison, ..self } } pub fn tape(self, c: Coup) -> Self { Self { tape: Some(c), ..self } } }
#[derive(Clone, Copy, Default, Debug)] pub struct Pointeur { pub x: f64, pub y: f64, pub la: bool }

/* ── Une énigme mise en scène ── */
/// un trou où poser, un obstacle : centre et rayon, sur la table
pub type Rond = (f64, f64, f64);
#[derive(Clone)] pub struct Cadre { pub vue: Vue, pub lum: Lum, pub obstacles: Vec<Rond>, pub zone: [f64; 3], pub musique: f64 }
impl Default for Cadre { fn default() -> Self { Cadre { vue: VUE, lum: LUM, obstacles: vec![], zone: [3.9, -2.9, 3.5], musique: 1. } } }
#[allow(unused_variables)] pub trait Enigme {
    /// réagit à ce qui vient de se passer ; vrai : a déjà fait son bruit
    fn ev(&mut self, c: &mut Ctx, f: &Fait, coup: Option<&Coup>) -> bool { false }
    fn vivre(&mut self, c: &mut Ctx, dt: f64) {}
    /// la délivrance, de 0 à 1
    fn fin(&mut self, c: &mut Ctx, k: f64, dt: f64) {}
    fn finir(&mut self, c: &mut Ctx) {}
    /// une suite demandée par `Ctx::apres`
    fn suite(&mut self, c: &mut Ctx, quoi: u32) {}
    fn cibles(&self, c: &Ctx, id: Id) -> Vec<Cible> { vec![] }
    /// où est chez lui un objet déjà posé par les règles
    fn chez(&self, c: &Ctx, id: Id) -> Option<V> { None }
    fn si(&self, c: &Ctx, id: Id) -> bool { true }
    fn occupe(&self) -> bool { false } fn retarde(&self, f: &Fait) -> bool { false }
    fn incline(&self, c: &Ctx, id: Id) -> f64 { 0. }
    /// un objet guidé au clavier : où il se tient, et où mène une flèche
    fn mene(&mut self, c: &mut Ctx, id: Id) -> Option<V> { None } fn pas(&self, c: &Ctx, id: Id, d: (i32, i32)) -> Option<usize> { None }
    /// le point que montre la main pour ce geste
    fn montre(&self, c: &Ctx, k: &Coup) -> V { V(0., 0., 0.) }
    fn sur_plaque(&self, p: V) -> bool { false } fn garde(&self, id: Id) -> bool { false } fn fixe(&self, id: Id) -> bool { false }
    fn borne(&self, c: &Ctx, id: Id) -> (i32, i32, i32) { (0, 0, 0) }
    /// le doigt sans objet : vrai si l'énigme le prend pour elle
    fn saisir(&mut self, c: &mut Ctx, x: f64, y: f64) -> bool { false } fn trainer(&mut self, c: &mut Ctx, x: f64, y: f64) {} fn relacher(&mut self, c: &mut Ctx) {} fn fleche(&mut self, c: &mut Ctx, f: Fleche) -> bool { false }
    fn souris_bouge(&mut self, c: &mut Ctx, dx: f64, dy: f64) {} fn saisie(&self) -> bool { false } fn dans_la_page(&self, c: &Ctx) -> bool { false }
}
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Fleche { Gauche, Droite, Haut, Bas, Espace, Entree, Tab, Retour }
impl Fleche { pub fn sens(self) -> Option<(i32, i32)> { Some(match self { Fleche::Gauche => (-1, 0), Fleche::Droite => (1, 0), Fleche::Haut => (0, -1), Fleche::Bas => (0, 1), _ => return None }) } }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Suite { Saut(Id), Sourit(usize), Rire, FinConseil, Appel, Enigme(u32) }
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Phase { Accueil, Coffre, Entree, Jeu, Gagne, Sort, Finale }

pub struct Ctx {
    pub m: Monde, pub g: Grenier, pub fx: Effets, pub e: Etat, pub id: usize, pub teinte: usize, pub groupe: Option<N>, trad: HashMap<N, N>, copies: HashMap<(Mat, u32), Mat>, pub lueurs: Vec<Lueur>, pub de: De, pub t: f64, pub pt: f64, pub phase: Phase, pub attendu: Vec<(f64, Suite)>, pub faits: Faits, pub cadre: Cadre, /// des gestes que l'énigme fait d'elle-même
    pub coups: Vec<Coup>, /// l'énigme dit elle-même quand c'est gagné
    pub gagne: bool, pub surprises: Vec<&'static str>, pub jour: Option<f64>,
    pub prises: Vec<Prise>, pub tenu: Option<usize>, pub foyer: Option<Id>, pub clavier: bool, pub pointe: Pointeur, /// ce que regardent les lueurs
    pub visite: V, /// des repères de la page : le bouton du son, les deux flèches, l'ampoule
    pub reperes: [(f64, f64); 4], signes: Vec<N>, eclat: N, /// la photo sans ses pots
    pub photo: Option<std::sync::Arc<Vec<u8>>>,
}
impl Ctx {
    pub fn nouveau(mut m: Monde, tactile: bool, graine: u64) -> Ctx {
        let plus = m.plus.clone(); let liste = |x: &serde_json::Value| -> [f64; 3] { std::array::from_fn(|k| x[k].as_f64().unwrap_or(0.)) };
        let airs = plus["airs"].as_array().map_or(vec![], |l| l.iter().map(|a| std::array::from_fn(|k| liste(&a[k]))).collect()); let amp = plus["amp"].as_array().map_or(vec![], |l| l.iter().map(|a| (liste(a), 0.)).collect());
        let p = |n: &str| m.partage(&format!("U.{n}")); let u = Reglages { vent: p("VENT"), lune: p("LUNE"), t: p("t"), a: p("a"), b: p("b"), n: p("n"), q: p("q"), jour: p("jour"), pt: p("pt"), pk: p("pk"), ph: p("ph") };
        // peints en rouge et vert francs : la part du premier ton, du second et du blanc, dans le tapis et dans le papier
        let masque = |n: &str| match &m.images[m.textures[n][0]].points { Points::Octets { o, .. } => o.chunks_exact(4).flat_map(|p| [p[0].saturating_sub(p[2]), p[1].saturating_sub(p[2]), p[2]]).collect(), _ => vec![] }; let vus = [masque("tapis"), masque("papier")];
        let flammes = (0..4).map(|i| Flamme { f: m.n(&format!("flammes.{i}.f")), g: m.n(&format!("flammes.{i}.g")), x: 0., off: 0. }).collect(); let cam = m.camera("cam");
        let g = Grenier { vue: VUE, vb: VUE, niv: LUM, but: LUM, dir: (CLE, CLE, [1.; 3], [1.; 3]), quart: ([0.; 4], [0.; 4], 0., 0.), par: (0., 0.), t: 0., quel: 0, l: 1280., h: 800., dens: 1., tactile, cam, loin: 20., u, flammes, amp, airs, vus, tete: m.n("tete"), souris: m.n("souris"), abat: m.n("abat"), hal: m.n("halL"), cle: m.n("cle"), hemi: m.n("hemi"), lune: m.n("lune"), chaud: m.n("chaud") };
        let (signes, eclat) = (m.liste("signes"), m.n("eclat")); m[eclat].vu = false; let mut c = Ctx { m, g, fx: Effets::default(), e: tirer(0, &mut Graine::de(1)), id: 0, teinte: 0, groupe: None, trad: HashMap::new(), copies: HashMap::new(), lueurs: vec![], de: De::nouveau(graine), t: 0., pt: 0., phase: Phase::Accueil, attendu: vec![], faits: Faits::default(), cadre: Cadre::default(), coups: vec![], gagne: false, surprises: vec![], jour: None, prises: vec![], tenu: None, foyer: None, clavier: false, pointe: Pointeur::default(), visite: V(0., 1., 6.), reperes: [(0., 0.); 4], signes, eclat, photo: None };
        c.ambiance(0); c.g.dir.2 = c.g.dir.3; c
    }
    /* ── La nuit du grenier ── */
    pub fn ambiance(&mut self, i: usize) {
        let i = i % 4; self.g.quel = i; let a = AMBIANCES[i]; let c = |k: usize| teinte(a[k]);
        for (k, (nom, f, d)) in [("tapis", 5, 6), ("mur", 3, 4)].into_iter().enumerate() { let (f, d) = (brute(a[f]), brute(a[d])); let i = self.m.textures[["tapis", "papier"][k]][0]; let Points::Octets { l, h, srgb, .. } = self.m.images[i].points else { continue }; let o = self.g.vus[k].chunks_exact(3).flat_map(|p| { let q: [u8; 3] = std::array::from_fn(|i| (f[i] * p[0] as f64 + d[i] * p[1] as f64 + p[2] as f64 + 0.5) as u8); [q[0], q[1], q[2], 255] }).collect(); self.m.repeindre(i, Points::Octets { l, h, srgb, o: std::sync::Arc::new(o) }); for x in self.m.mats(&format!("mats.{nom}")) { self.m.montrer(x, "map", Some(i)); } }
        for x in self.m.mats("mats.rideau") { self.m.regler(x, "diffuse", &c(11)); } let u = &self.g.u; for (r, k) in [(u.a, 0), (u.b, 1), (u.n, 2), (u.lune, 10)] { self.m.mettre(r, &c(k)); } let lampe = |m: &mut Monde, n: N, c: [f64; 3], s: Option<[f64; 3]>| if let Some(l) = &mut m[n].lampe { l.couleur = c; if let Some(s) = s { l.sol = s; } }; lampe(&mut self.m, self.g.lune, c(10), None); lampe(&mut self.m, self.g.hemi, c(8), Some(c(9)));
        let s = self.m.scene("lieu"); if let (Some(x), Some(b)) = (self.m.scenes[s].air.as_mut(), self.g.airs.get(i)) { [x.haut, x.milieu, x.bas, x.terre] = *b; let (c, d) = PIECE[i]; x.percee = Some((c, V(d[0], d[1], d[2]).unit())); } self.g.dir.3 = c(7);
    }
    /// la caméra et les lumières glissent vers leurs réglages ; `px`, `py` : le pointeur, de -1 à 1
    pub fn eclairer(&mut self, dt: f64, px: f64, py: f64) {
        let g = &mut self.g; g.t += dt; let t = g.t; let (k, k2) = (amorti(dt, 3.5), amorti(dt, 3.)); { let (a, b) = (&mut g.vue, &g.vb); for (x, y) in [(&mut a.l, b.l), (&mut a.h, b.h), (&mut a.inc, b.inc), (&mut a.x, b.x), (&mut a.y, b.y), (&mut a.z, b.z)] { *x += (y - *x) * k; } suit(&mut a.roul, b.roul, dt, 7.); } g.par.0 += (px - g.par.0) * k2; g.par.1 += (py - g.par.1) * k2; g.placer();
        { let (a, b) = (&mut g.niv, &g.but); for (x, y) in [(&mut a.cle, b.cle), (&mut a.hemi, b.hemi), (&mut a.env, b.env), (&mut a.lune, b.lune), (&mut a.chaud, b.chaud), (&mut a.fond, b.fond)] { suit(x, y, dt, 4.); } } let q = amorti(dt, 1.2); for i in 0..4 { g.quart.0[i] += (g.quart.1[i] - g.quart.0[i]) * q; } suit(&mut g.quart.2, g.quart.3, dt, 0.9); let j = g.quart.2; g.dir.0 = g.dir.0.vers(g.dir.1, k); g.dir.2 = melc(g.dir.2, g.dir.3, k);
        let m = &mut self.m; let n = g.niv; let u = &g.u; for (r, x) in [(u.vent, t), (u.t, t), (u.pt, t), (u.jour, j), (u.pk, n.cle.min(1.)), (u.ph, g.h * g.dens)] { m.mettre(r, &[x]); } m.mettre(u.q, &g.quart.0);
        m[g.cle].p = g.dir.0; for (n, f) in [(g.cle, 3.7 * n.cle), (g.hemi, (1.25 + j * 0.9) * n.hemi), (g.lune, (1.5 + j) * n.lune), (g.chaud, 14. * n.chaud * (1. + 0.05 * sin(t * 9.) * sin(t * 5.3)))] { if let Some(l) = &mut m[n].lampe { l.force = f; } } if let Some(l) = &mut m[g.cle].lampe { l.couleur = g.dir.2; } let s = m.scene("lieu"); m.scenes[s].force = (0.5 + j * 0.3) * n.env;
        let cle = n.cle.min(1.); for x in m.mats("mats.ampoule") { m.regler(x, "diffuse", &fois(teinte("#ffdca4"), 0.12 + 3.3 * cle)); } for x in m.mats("mats.halL") { m.regler(x, "diffuse", &fois(teinte("#ffb060"), 0.55 * cle)); } for x in m.mats("mats.mur") { let c = mel(0.55, 1., n.fond); m.regler(x, "diffuse", &[c; 3]); } let p = lieu(&m.placer(g.abat)); m[g.hal].p = p;
        for (i, f) in g.flammes.iter_mut().enumerate() { let i = i as f64; let q = 1. + 0.12 * sin(t * 11. + i * 2.) + 0.08 * sin(t * 17. + i); let o = &mut m[f.f]; o.e = v(1., 2. * q, 1.); let x = sin(t * 3. + i) * 0.02; o.p.0 += x - f.x; f.x = x; f.off = (f.off - dt).max(0.); let vu = f.off <= 0.; o.vu = vu; m[f.g].vu = vu; let a = m.mat_de(f.g); m.regler(a, "opacity", &[0.8 * q]); }
        for (i, (c, fete)) in g.amp.iter_mut().enumerate() { let f = i as f64; let k = if *fete > 0. { *fete -= dt; 0.4 + 1.2 * sin(t * 7. + f).abs() } else { 0.75 + 0.25 * sin(t * 1.1 + f * 1.7) } * mel(0.4, 1., n.fond); let c = fois(*c, k); for x in m.mats(&format!("mats.amp.{i}")) { m.regler(x, "diffuse", &c); } }
    }
    pub fn guirlande(&mut self) { for a in &mut self.g.amp { a.1 = 2.6; } } pub fn souffler(&mut self, n: N) { for f in &mut self.g.flammes { if f.f == n { f.off = 1.6; } } } pub fn flammes(&self) -> Vec<N> { self.g.flammes.iter().map(|f| f.f).collect() }
    /* ── Les objets de l'énigme ── */
    fn modele(&self, nom: &str) -> String { format!("{}.{nom}", NOMS[self.id]) }
    /// un objet de l'énigme en cours, par le nom que lui donne le relevé
    pub fn n(&self, nom: &str) -> N { let n = self.m.n(&self.modele(nom)); self.trad.get(&n).copied().unwrap_or(n) }
    pub fn liste(&self, nom: &str) -> Vec<N> { self.m.liste(&self.modele(nom)).into_iter().map(|n| self.trad.get(&n).copied().unwrap_or(n)).collect() }
    pub fn mats(&self, nom: &str) -> Vec<Mat> { self.m.mats(&self.modele(nom)) } pub fn partage(&self, nom: &str) -> R { self.m.partage(&self.modele(&format!("U.{nom}"))) } pub fn regler(&mut self, l: &[Mat], nom: &str, x: &[f64]) { for a in l { self.m.regler(*a, nom, x); } }
    /// une copie toute neuve du modèle `nom`, avec de quoi retrouver ses parties
    pub fn copie(&mut self, nom: &str, parent: N) -> (N, HashMap<N, N>) { let n = self.m.n(nom); let r = self.m.cloner(n, parent); self.m[r.0].vu = true; r }
    pub fn monter(&mut self, id: usize) { self.vider(); self.id = id; let s = self.m.scene("lieu"); let racine = self.m.scenes[s].racine; let (g, t) = self.copie(&format!("{}.racine", NOMS[id]), racine); for n in t.values() { if let Some(l) = &mut self.m[*n].lampe { l.vise = l.vise.map(|v| t.get(&v).copied().unwrap_or(v)); } } self.groupe = Some(g); self.trad = t; }
    /// un groupe vide, pour le coffre et ses lueurs
    pub fn ouvrir(&mut self) { self.vider(); let s = self.m.scene("lieu"); self.groupe = Some(self.m.groupe(Some(self.m.scenes[s].racine))); }
    pub fn vider(&mut self) { for e in std::mem::take(&mut self.fx.l) { self.m.oter(e.n); } if let Some(g) = self.groupe.take() { self.m.oter(g); } self.trad.clear(); self.lueurs.clear(); self.prises.clear(); self.attendu.clear(); self.coups.clear(); self.gagne = false; self.tenu = None; self.foyer = None; self.jour = None; self.cadre = Cadre::default(); }
    /// un objet de plus, pareil à un autre de l'énigme
    pub fn encore(&mut self, n: N) -> N { let p = self.m[n].parent.unwrap(); self.m.cloner(n, p).0 }
    /// porte une réserve d'objets pareils à `n` ; le surplus est caché
    pub fn reserve(&mut self, l: &mut Vec<N>, n: usize) { while l.len() < n { let x = self.encore(l[0]); l.push(x); } for (i, o) in l.iter().enumerate() { self.m[*o].vu = i < n; } }
    /// donne à un objet une matière à lui, gardée sous `cle` d'une énigme à l'autre
    pub fn a_moi(&mut self, n: N, cle: u32) -> Mat { let a = self.m.mat_de(n); let b = match self.copies.get(&(a, cle)) { Some(b) => *b, None => { let b = self.m.copier_mat(a); self.copies.insert((a, cle), b); b } }; for p in &mut self.m.maille(n).parts { if p.2 == a { p.2 = b; } } b }
    pub fn lieu(&mut self, n: N) -> V { lieu(&self.m.placer(n)) }
    /* ── Bruits, signes, éclats ── */
    pub fn son(&mut self, n: &str) { self.faits.dire_mot("son", &[n], &[]); } pub fn son_a(&mut self, n: &str, a: &[f64]) { self.faits.dire_mot("son", &[n], a); }
    /// vrai avec la chance `p` ; un rang au hasard sous `n`
    pub fn chance(&mut self, p: f64) -> bool { self.de.entre(0., 1.) < p } pub fn choix(&mut self, n: usize) -> usize { (self.de.entre(0., n as f64) as usize).min(n - 1) }
    /// un tuyau refait sur place, dans la forme que le relevé a donnée à `n`
    pub fn tube(&mut self, n: N, points: &[V], e: f64, pas: usize, cotes: usize) { Volume::fil(points, e, pas, cotes).verser(self.m.forme_de(n)); }
    pub fn apres(&mut self, d: f64, quoi: u32) { self.attendu.push((self.pt + d, Suite::Enigme(quoi))); }
    fn eclat(&mut self, modele: N, p: V, taille: f64, duree: f64) -> usize { let s = self.m.scene("lieu"); let racine = self.m.scenes[s].racine; let n = self.m.cloner(modele, racine).0; let mut k = 0; while self.fx.l.iter().any(|e| e.cle == (modele, k)) { k += 1; } let mat = self.a_moi(n, k); let o = &mut self.m[n]; o.vu = true; o.p = p; o.taille(0.001); self.m.regler(mat, "opacity", &[1.]); self.fx.l.push(Eclat { n, mat, cle: (modele, k), t: 0., taille, x: p.0, vx: 0., vy: 0., vz: 0., duree, zig: 0., g: 0. }); self.fx.l.len() - 1 }
    pub fn signe(&mut self, quoi: usize, p: V, o: Monte) { let i = self.eclat(self.signes[quoi], p, o.taille, o.duree); let e = &mut self.fx.l[i]; e.vx = o.vx; e.vy = o.vy; e.zig = o.zig; }
    pub fn gerbe(&mut self, p: V, n: usize, couleurs: &[&str], o: Gerbe) { if self.fx.l.len() > 260 { return; } for i in 0..n { let d = &mut self.de; let (a, f, q, h, u) = (d.entre(0., 6.3), o.force * d.entre(0.3, 1.), d.entre(0.6, 1.4), d.entre(0.4, 1.), d.entre(0.7, 1.2)); let k = self.eclat(self.eclat, p, o.taille * q, o.duree * u); let e = &mut self.fx.l[k]; e.vx = cos(a) * f; e.vz = sin(a) * f; e.vy = o.haut * h; e.g = o.g; let mat = e.mat; self.m.regler(mat, "diffuse", &fois(teinte(couleurs[i % couleurs.len()]), 1.5)); } }
    pub fn animer_effets(&mut self, dt: f64) { let m = &mut self.m; self.fx.l.retain_mut(|p| { p.t += dt; let u = p.t / p.duree; if u >= 1. { m.oter(p.n); return false; } p.x += p.vx * dt; p.vy -= p.g * dt; let o = &mut m[p.n]; o.p = v(p.x + sin(p.t * 4.) * p.zig, (o.p.1 + p.vy * dt).max(0.05), o.p.2 + p.vz * dt); o.taille(p.taille * (u * 7.).min(1.)); m.regler(p.mat, "opacity", &[((1. - u) * 2.5).min(1.)]); true }); }
    /* ── Lueurs et dormeurs ── */
    /// `cle` : sa réserve de matières, une par lueur visible en même temps
    pub fn lueur(&mut self, i: usize, cle: u32) -> Lueur { let g = self.groupe.unwrap(); let (_, t) = self.copie("lueur.g", g); let m = &self.m; let f = |n: &str| t[&m.n(&format!("lueur.{n}"))]; let (g, o, bras, h, lampe) = (f("g"), f("o"), vec![f("bras.0"), f("bras.1")], f("h"), f("L")); let vis = Visage::nouveau(&|n| f(&format!("f.{n}")), 0.145, -0.01, &mut self.de); let l: Vec<N> = m.mats("lueur.mats.corps").first().map_or(vec![], |a| t.values().copied().filter(|n| self.m[*n].maille.as_ref().is_some_and(|g| g.parts[0].2 == *a)).collect()); let c = teinte(TEINTES[i % 5]); let mut corps = Mat(0); for n in l { corps = self.a_moi(n, cle); } let halo = self.a_moi(h, cle); self.m.regler(corps, "diffuse", &c); self.m.regler(halo, "diffuse", &fois(c, 0.62)); if let Some(l) = &mut self.m[lampe].lampe { l.couleur = c; } Lueur { g, o, f: vis, bras, lampe, corps, halo, i, couleur: c, e: 1., eclat: 1., saute: 0., tourne: 0., vole: false, depart: V(0., 0., 0.), regarde: None, phase: self.de.entre(0., 6.) } }
    /// une lueur de l'énigme ; la première est celle qu'on délivre
    pub fn lueur_de(&mut self, p: V, e: f64, i: usize) -> usize { let mut l = self.lueur(i, self.lueurs.len() as u32); l.e = e; self.m[l.g].p = p; self.m[l.g].taille(e); self.lueurs.push(l); self.lueurs.len() - 1 }
    pub fn l(&mut self, i: usize) -> &mut Noeud { let g = self.lueurs[i].g; &mut self.m[g] }
    pub fn dormeur(&mut self, i: usize) -> Dormeur { let g = self.groupe.unwrap(); let (_, t) = self.copie(&format!("dor.{i}.g"), g); let m = &self.m; let f = |n: &str| t[&m.n(&format!("dor.{i}.{n}"))]; let parts = [vec!["pom".to_string()], (0..9).map(|k| format!("q.{k}")).collect(), (0..5).map(|k| format!("G.{k}")).collect(), vec!["R".into()]][i].iter().map(|n| f(n)).collect(); let mut vis = Visage::nouveau(&|n| f(&format!("f.{n}")), 0.17, if i == 2 { -0.02 } else { 0. }, &mut self.de); vis.mine = Mine::Dort; Dormeur { g: f("g"), o: f("o"), f: vis, i, parts } }
    /* ── Prises ── */
    pub fn prise(&mut self, id: Id, o: N, mut p: Prise) { p.id = id; p.o = o; p.e0 = self.m[o].e.0; if p.maison == V(0., 0., 0.) { p.maison = self.m[o].p; } self.prises.push(p); }
    pub fn p(&mut self, id: Id) -> &mut Prise { self.prises.iter_mut().find(|p| p.id == id).unwrap() } pub fn tient(&self, id: Id) -> bool { self.tenu.is_some_and(|i| self.prises[i].id == id) } pub fn rang(&self, id: Id) -> Option<usize> { self.prises.iter().position(|p| p.id == id) }
    pub fn verser(&mut self, id: Id, but: V, x: Verse) { let p = self.p(id); p.verse = Some(Verse { but, ..x }); p.fige = true; }
    /// l'objet se penche au-dessus de la cible, le liquide tombe, puis il rentre ; `bec` : le bec, dans son repère. Rend la suite à faire quand c'est fini
    pub fn anime(&mut self, id: Id, bec: V, dt: f64) -> Option<u32> {
        let p = self.p(id); let o = p.o; let a = p.verse.as_mut()?; a.t += dt; let a = a.clone(); let u = a.t / a.duree; let k = doux(0., 0.22, u) * (1. - doux(0.82, 1.1, u)); let q = v(a.but.0 - a.cote * a.recul, a.but.1 + a.haut, a.but.2 + 0.02); let n = &mut self.m[o]; n.p = n.p.vers(q, amorti(dt, 15.)); suit(&mut n.r.2, -a.cote * a.penche * k, dt, 16.);
        if u > 0.28 && u < 0.85 { let q = self.m.du_monde(o, bec); self.gerbe(q, 2, &[a.couleur], Gerbe { force: 0.25, haut: 0.1, g: 9., taille: 0.2, duree: 0.42 }); } if a.t < a.duree + 0.15 { return None; } self.m[o].r.2 = 0.; let p = self.p(id); p.verse = None; p.fige = false; Some(a.suite)
    }
}

/* ── Ce qui retient les lueurs ── */
/// une lueur enfermée dans un coffret : elle n'en montre que les yeux, puis en jaillit
pub struct Coffret { pub g: N, pv: N, yeux: Vec<(N, N)>, pub p: V, pub l: usize, cl: f64 }
impl Coffret {
    pub fn nouveau(c: &mut Ctx, nom: &str, p: V) -> Coffret {
        let f = |c: &Ctx, n: &str| c.n(&format!("{nom}.{n}")); let (g, pv, fo) = (f(c, "g"), f(c, "pv"), f(c, "fo")); c.m[g].p = p; let t = teinte(TEINTES[c.teinte]); let a = c.a_moi(fo, 0); c.m.regler(a, "diffuse", &fois(t, 0.2)); let yeux: Vec<(N, N)> = (0..2).map(|i| (f(c, &format!("yeux.{i}.o")), f(c, &format!("yeux.{i}.n")))).collect(); for (o, _) in &yeux { let y = c.m[*o].enfants[0]; let a = c.a_moi(y, 0); c.m.regler(a, "diffuse", &fois(t, 1.9)); }
        let l = c.lueur_de(p + v(0., 0.5, 0.), 0.95, c.teinte); c.l(l).vu = false; Coffret { g, pv, yeux, p, l, cl: 2. }
    }
    pub fn vivre(&mut self, c: &mut Ctx, dt: f64) { self.cl -= dt; if self.cl < -0.12 { self.cl = c.de.entre(1.5, 5.); } let w = c.lieu(self.g); let sortie = c.l(self.l).vu; let q = c.visite; for (o, n) in &self.yeux { c.m[*o].e.1 = if self.cl < 0. { 0.1 } else { 1. }; c.m[*o].vu = !sortie; c.m[*n].p = v(borne((q.0 - w.0) * 0.02, -0.045, 0.045), borne((w.2 - q.2) * 0.015 + 0.01, -0.04, 0.04), 0.004); } }
    pub fn fin(&mut self, c: &mut Ctx, k: f64) { c.m[self.pv].r.0 = -rebond(b01(k * 1.4)) * 1.9; if k > 0.3 { let u = doux(0.3, 1., k); let p = self.p + v(0., 0.5 + u * 1.5, u * 0.3); let l = c.l(self.l); l.vu = true; l.p = p; l.taille(0.95 * (0.4 + 0.6 * u)); } }
}
pub struct Bocal { g: N, b: N, r: f64, h: f64, pub l: usize }
impl Bocal {
    pub fn nouveau(c: &mut Ctx, nom: &str, p: V, r: f64, h: f64) -> Bocal { let (g, b) = (c.n(&format!("{nom}.g")), c.n(&format!("{nom}.b"))); c.m[g].p = p; let e = r * 1.28; let l = c.lueur_de(p + v(0., 0.36 * e, 0.), e, c.teinte); Bocal { g, b, r, h, l } }
    pub fn fin(&mut self, c: &mut Ctx, k: f64) { let o = &mut c.m[self.b]; o.p.1 = if k >= 1. { 0.32 } else { self.h * 0.97 + rebond(k) * 0.9 * (1. - k * 0.2) + sin(k * PI) * 0.8 }; o.p.0 = k * (self.r + 0.55); o.r.2 = -k * 1.9; let y = c.m[self.g].p.1 + 0.36 * self.r * 1.28 + doux(0.4, 1., k) * (self.h + 0.5); c.l(self.l).p.1 = y; }
}
pub struct Cage { pub g: N, pv: N, r: f64, pub l: usize }
impl Cage {
    pub fn nouvelle(c: &mut Ctx, nom: &str, p: V, r: f64) -> Cage { let (g, pv) = (c.n(&format!("{nom}.g")), c.n(&format!("{nom}.pv"))); c.m[g].p = p; let l = c.lueur_de(p + v(0., 0.55, 0.), 1.05, c.teinte); Cage { g, pv, r, l } }
    pub fn fin(&mut self, c: &mut Ctx, k: f64) { c.m[self.pv].r.1 = -rebond(k) * 2.; let p = c.m[self.g].p; let r = self.r; let l = c.l(self.l); l.p.2 = p.2 + doux(0.35, 1., k) * (r + 0.7); l.p.1 = p.1 + 0.55 + sin(k * PI) * 0.4; }
}
