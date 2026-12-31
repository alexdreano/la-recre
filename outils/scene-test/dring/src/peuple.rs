//! L'épicier, ses aides et ses clients : un lot par espèce et par finesse ; les gestes, calculés ici, sont appliqués par la carte graphique. Les plus proches ont une tête sculptée, dont le visage vit.
use crate::{boutiques::*, economie::CLIENTS}; use libm::{atan2, cos, exp, hypot, sin}; use std::{collections::HashMap, f64::consts::PI}; use vivant::*;
const MAX: usize = 26; const TAILLE: f64 = 0.36;
/// chapeaux et tenues tirés au sort, selon la boutique
const CHAP: [&[i32]; 4] = [&[1, 1, 2, 5, 6, 0, 0], &[4, 4, 1, 6, 2, 0, 0], &[3, 3, 3, 3, 6, 0], &[2, 5, 6, 7, 0, 0]];
const COUL: [&str; 10] = ["#ff6f6a", "#ffb53d", "#4fb0e0", "#4fbf8f", "#a98cf0", "#ff8fb8", "#ff8a4a", "#5a7fe8", "#e8506e", "#38b0a0"];
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Geste { Porte, Encaisse, Content, Boude, Rale, Danse, Dort, Chante, Tourne, Saute, Grignote, Surpris, Pose }
#[derive(Clone, Debug)] pub struct Perso { pub cle: u64, pub espece: usize, pub x: f64, pub z: f64, /// vers où il regarde, sa vitesse, sa taille, sa taille en apparaissant
    pub cap: f64, pub va: f64, pub t: f64, pub e: f64, pub geste: Option<Geste>, /// rien, un panier, un sac
    pub tient: i32, pub joie: bool, pub chapeau: i32, pub tenue: i32, pub teinte: [f64; 3], /// sa pile qui penche, les objets encore en l'air, le petit sursaut
    pub s: [f64; 2], vs: [f64; 2], pub vol: usize, pub tasse: f64, pub fete: f64, pub ne: f64, a: [f64; 11], clin: f64, pas: f64, am: f64, main: i32, tour: f64, pub vu: f64, ph: f64, pub la: bool }
impl Perso {
    pub fn nouveau(cle: u64, espece: usize, t: f64, lieu: usize, d: &mut De) -> Perso { let ch = CHAP[lieu][d.rang(CHAP[lieu].len())]; let te = [2, 2, 3, 0, if lieu == 2 { 3 } else { 0 }][d.rang(5)]; Perso { cle, espece, x: 0., z: 0., cap: 0., va: 0., t, e: 1., geste: None, tient: 0, joie: false, chapeau: ch, tenue: te, teinte: teinte(COUL[d.rang(10)]), s: [0.; 2], vs: [0.; 2], vol: 0, tasse: 0., fete: 0., ne: 1., a: [0., 0., 0., 0., 0.8, 0., 0.8, 0., 0.3, 1., 0.], clin: d.entre(0., 4.), pas: d.entre(0., 6.), am: 0., main: 0, tour: 0., vu: 0., ph: d.entre(0., 9.), la: true } }
    pub fn habille(mut self, chapeau: i32, tenue: i32, c: &str) -> Perso { self.chapeau = chapeau; self.tenue = tenue; self.teinte = teinte(c); self }
    pub fn saut(&self) -> f64 { self.a[3] }
    /// il marche : sa pile penche vers l'arrière, puis revient
    pub fn balancer(&mut self, vx: f64, vz: f64, n: usize, dt: f64) { let n = n.min(12) as f64; let h = dt.min(0.033); for (i, v) in [vx, vz].into_iter().enumerate() { let but = -v * 0.075 * n * 0.3; self.vs[i] += ((but - self.s[i]) * 60. - self.vs[i] * 7.) * h; self.s[i] = borne(self.s[i] + self.vs[i] * h, -0.5, 0.5); } }
    /// où est le rang `i` de sa pile : place, cap, hauteur
    pub fn pile(&self, x: f64, z: f64, pile: &[usize], i: usize, h: &[f64]) -> ([f64; 3], f64) { let c = self.vu; let t = self.t; let serre = 0.86 * libm::pow((7. / pile.len().max(1) as f64).min(1.), 0.7); let mut y = 0.47 * t; for k in 0..i { if let Some(q) = pile.get(k).or(pile.last()) { y += h[*q] * serre; } } let n = (i as f64 / 6.).powi(2); ([x + sin(c) * 0.47 * t + self.s[0] * n, y, z + cos(c) * 0.47 * t + self.s[1] * n], c) }
    /// ce que fait chacun ; tout glisse d'une pose à l'autre
    fn poser(&mut self, dt: f64, temps: f64, d: &mut De) {
        let t = temps + self.ph; let (k, k2) = (1. - exp(-dt * 10.), 1. - exp(-dt * 17.)); let marche = self.va > 0.25; let mut main = self.tient; let tenir = main != 0;
        let (mut rx, mut ry, mut rz) = (sin(t * 0.9) * 0.05, sin(t * 0.47) * 0.22, sin(t * 1.3) * 0.04); let (mut lx, mut lz, mut dx, mut dz) = (1.1, 0.2, 1.1, 0.2); let (mut bo, mut joie, mut oeil, mut saut, mut tour) = (0.28, false, 1., 0., 0.); let _ = &mut ry;
        if marche { let s = sin(self.pas); lx = 1. + s * 0.55; dx = 1. - s * 0.55; } if main == 1 { dx = 0.12; dz = 0.1; } if main == 2 { dx = -0.12; dz = -0.12; lx = 0.2; lz = -0.1; }
        match self.geste { None => {}
            Some(Geste::Porte) => { lx = -0.02 + if marche { sin(self.pas * 2.) * 0.04 } else { 0. }; dx = lx; lz = -0.2; dz = -0.2; bo = 0.3; rx = -0.05; main = 0; }
            Some(Geste::Encaisse) => { let s = sin(t * 13.); lx = -0.1 + s * 0.3; dx = -0.1 - s * 0.3; lz = -0.05; dz = -0.05; bo = 0.45; joie = true; }
            Some(Geste::Content) => { joie = true; bo = 0.9; saut = sin(t * 7.).abs() * 0.5; lx = -1.5; lz = 0.45; if !tenir { dx = -1.5; dz = 0.45; } }
            Some(Geste::Boude) => { rx = 0.3; bo = 0.12; oeil = 0.6; lx = 0.1; lz = -0.75; if !tenir { dx = 0.1; dz = -0.75; } rz = sin(t * 5.) * 0.05; }
            Some(Geste::Rale) => { bo = 0.5 + 0.35 * sin(t * 9.); oeil = 0.75; lx = 0.3 + sin(t * 8.) * 0.5; saut = sin(t * 8.).max(0.) * 0.09; rx = -0.06; }
            Some(Geste::Danse) => { joie = true; bo = 0.7; rz = 0.2 * sin(t * 5.); lx = -0.5 + 0.4 * sin(t * 5.); if !tenir { dx = -0.5 - 0.4 * sin(t * 5.); } saut = sin(t * 5.).abs() * 0.16; tour = sin(t * 2.5) * 0.5; }
            Some(Geste::Dort) => { rx = 0.42 + sin(t * 1.4) * 0.06; rz = 0.2; oeil = 0.08; bo = 0.3 + 0.2 * sin(t * 1.4); }
            Some(Geste::Chante) => { bo = 0.5 + 0.5 * sin(t * 3.).abs(); rx = -0.25; joie = true; lx = -0.6 + 0.3 * sin(t * 3.); lz = 0.6; rz = 0.12 * sin(t * 3.); }
            Some(Geste::Tourne) => { tour = (t * 1.6) % (2. * PI); joie = true; lx = -0.2; lz = 0.9; }
            Some(Geste::Saute) => { saut = sin(t * 6.).abs() * 0.5; joie = true; bo = 0.7; lx = -0.8; lz = 0.4; }
            Some(Geste::Grignote) => { lx = -0.35; dx = -0.35; lz = -0.5; dz = -0.5; bo = 0.3 + 0.4 * sin(t * 17.).abs(); joie = true; rx = 0.1; }
            Some(Geste::Surpris) => { oeil = 1.35; bo = 1.1; lx = -1.2; dx = -1.2; lz = 0.5; dz = 0.5; saut = 0.3 * sin(t * 14.).abs(); }
            Some(Geste::Pose) => { joie = true; bo = 0.5; lx = -0.9; lz = -0.3; rz = 0.16; tour = sin(t * 1.2) * 0.5; } }
        if self.joie { joie = true; bo = f64::max(bo, 0.75); } self.clin -= dt; if self.clin < -0.12 { self.clin = d.entre(1.8, 5.); } if self.clin < 0. { oeil = f64::min(oeil, 0.1); }
        if marche { self.pas += dt * (3.6 + self.va * 3.3) / self.t; } self.am = mel(self.am, if marche { (0.35 + self.va * 0.28).min(1.) } else { 0. }, k);
        for (i, c) in [rx, ry, rz, saut, lx, lz, dx, dz].into_iter().enumerate() { self.a[i] = mel(self.a[i], c, if i > 2 { k2 } else { k }); } self.a[8] = mel(self.a[8], bo, k2); self.a[9] = mel(self.a[9], oeil, 1. - exp(-dt * 26.)); self.a[10] = joie as i32 as f64; self.main = main;
        self.tour = if self.geste == Some(Geste::Tourne) { tour } else { mel(if self.tour.abs() > 3.5 { self.tour - 2. * PI } else { self.tour }, tour, k) }; let e = atan2(sin(self.cap - self.vu), cos(self.cap - self.vu)); self.vu += e * (1. - exp(-dt * 11.));
    }
}
pub trait Tirer { fn rang(&mut self, n: usize) -> usize; fn tire<T: Copy>(&mut self, l: &[T]) -> T; }
impl Tirer for De { fn rang(&mut self, n: usize) -> usize { ((self.un() * n as f64) as usize).min(n - 1) } fn tire<T: Copy>(&mut self, l: &[T]) -> T { l[self.rang(l.len())] } }
struct Tete { g: N, marche: N, tete: N, espece: usize }
pub struct Peuple { lots: Vec<[N; 3]>, modeles: Vec<Tete>, posees: HashMap<u64, (Tete, u32)>, libres: Vec<Tete>, tour: u32, tetes: usize, pres: f64 }
impl Peuple {
    pub fn nouveau(m: &Monde, leger: bool) -> Peuple { Peuple { lots: CLIENTS.iter().map(|e| ["p", "o", "s"].map(|k| m.n(&format!("e.{e}.{k}")))).collect(), modeles: CLIENTS.iter().enumerate().map(|(i, e)| Tete { g: m.n(&format!("tetes.{e}.g")), marche: m.n(&format!("tetes.{e}.marche")), tete: m.n(&format!("tetes.{e}.tete")), espece: i }).collect(), posees: HashMap::new(), libres: vec![], tour: 0, tetes: if leger { 6 } else { 18 }, pres: if leger { 13. } else { 24. } } }
    /// la tête de cet animal, s'il en reste
    fn tete(&mut self, m: &mut Monde, cle: u64, espece: usize) -> Option<(N, N, N)> {
        if self.posees.get(&cle).is_some_and(|t| t.0.espece != espece) { let t = self.posees.remove(&cle).unwrap().0; m[t.g].vu = false; self.libres.push(t); }
        if !self.posees.contains_key(&cle) { if self.posees.len() >= self.tetes { return None; } let t = match self.libres.iter().position(|t| t.espece == espece) { Some(i) => self.libres.swap_remove(i), None => { if self.libres.len() > 8 { let v = self.libres.remove(0); m.oter(v.g); } let q = &self.modeles[espece]; let parent = m[q.g].parent.unwrap(); let (g, c) = m.cloner(q.g, parent); Tete { g, marche: c[&q.marche], tete: c[&q.tete], espece } } }; m[t.g].vu = true; self.posees.insert(cle, (t, 0)); }
        let t = self.posees.get_mut(&cle).unwrap(); t.1 = self.tour; Some((t.0.g, t.0.marche, t.0.tete))
    }
    pub fn vivre(&mut self, m: &mut Monde, l: &mut [&mut Perso], oeil: V, dt: f64, t: f64, d: &mut De) {
        self.tour += 1; let mut n = vec![[0usize; 2]; self.lots.len()];
        for g in l.iter_mut() {
            g.poser(dt, t, d); let loin = (hypot(hypot(oeil.0 - g.x, oeil.2 - g.z), oeil.1) > self.pres) as usize; let i = n[g.espece][loin]; if i >= MAX { continue; } n[g.espece][loin] += 1; let s = TAILLE * g.t * g.e; let a = g.a; let p = V(g.x, 0.655 * g.t * g.e + a[3] * s, g.z); let place = composer(p, euler(V(0., g.vu + g.tour, 0.), *b"XYZ"), V(s, s, s)); let am = g.am; let pas = g.pas;
            let sculptee = if loin == 0 { if let Some((o, marche, tete)) = self.tete(m, g.cle, g.espece) { m[o].matrice = Some(place); let k = &mut m[marche]; k.r.2 = if am > 0. { sin(pas) * 0.09 * am } else { 0. }; k.p.1 = if am > 0. { sin(pas).abs() * 0.12 * am } else { 0. }; let k = &mut m[tete]; k.p = V(0., 1.32, 0.04); k.r = V(a[0], a[1], a[2]); k.ordre = *b"YXZ"; let h = if a[9] > 1.1 { Humeur::Peur } else if a[10] > 0.5 { Humeur::Joie } else if a[9] < 0.7 && a[9] > 0.3 { Humeur::Triste } else { Humeur::Calme }; m.sculpte(o).unwrap().vivre(dt, h, 0., 0., 0.); 1. } else { 0. } } else { 0. };
            let suite: [(&str, [f64; 4]); 4] = [("iT", [a[0], a[1], a[2], sculptee]), ("iG", [a[4], a[5], a[6], a[7]]), ("iV", [a[8], a[9], a[10], pas]), ("iO", [g.chapeau as f64, g.main as f64, g.tenue as f64, am])];
            let lot = self.lots[g.espece]; for q in if loin == 0 { vec![lot[0], lot[2]] } else { vec![lot[1]] } { m.maille(q).poser(i, &place); let f = m.forme_de(q); for (nom, v) in &suite { for k in 0..4 { f.serie(nom)[i * 4 + k] = v[k] as f32; } } if q != lot[2] { for k in 0..3 { f.serie("iC")[i * 3 + k] = g.teinte[k] as f32; } } }
        }
        for (l, n) in self.lots.iter().zip(&n) { for (q, n) in [(l[0], n[0]), (l[2], n[0]), (l[1], n[1])] { m[q].vu = n > 0; m.maille(q).nombre = n; } }
        let tour = self.tour; let partis: Vec<u64> = self.posees.iter().filter(|(_, t)| t.1 != tour).map(|(c, _)| *c).collect(); for c in partis { let t = self.posees.remove(&c).unwrap().0; m[t.g].vu = false; self.libres.push(t); }
    }
}
/// la hauteur de chaque marchandise dans une pile
pub fn hauteurs(m: &Monde) -> Vec<f64> { BIENS.iter().map(|b| m.plus["h"][b.nom].as_f64().unwrap_or(b.h)).collect() }
