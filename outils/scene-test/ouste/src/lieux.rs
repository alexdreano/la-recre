//! Les cinq pays : le sol sous les pieds, le temps qu'il fait, la nuit, ce qui flotte dans l'air.
use crate::tables::{Id, T}; use libm::{cos, sin}; use std::f64::consts::PI; use vivant::*;
pub const PAS: f64 = 12.; pub fn nom(c: usize) -> Id { T.pays[c].id }
pub fn chemin(x: f64) -> f64 { 0.9 * sin(x * PI / 12.) }
fn relief(x: f64, z: f64, k: f64) -> f64 { let d = (z - chemin(x)).abs(); (doux(4.5, 13., -z) * 0.45 + doux(13., 46., -z) * 1.6 + sin(x * 0.21 + 1.) * cos(z * 0.19) * 0.55 * doux(5., 12., d)) * k + doux(9., 26., z) * -1.2 }
const RU: f64 = 42.;
/// la hauteur du sol
pub fn sol(c: usize, x: f64, z: f64) -> f64 {
    let d = (z - chemin(x)).abs(); match c {
        0 => relief(x, z, 1.) - doux(2.5, 0.9, (x - RU - 0.9 * sin(z * 0.35)).abs()) * 0.85,
        1 => { let m = z + 8.2 - 1.1 * sin(x * 0.13) - 0.5 * sin(x * 0.37 + 1.); doux(3.4, 7., d) * (0.22 * sin(x * 0.33) + 0.16 * sin(x * 0.9 + z)) * doux(-1., 2., m) + doux(1.6, -6., m) * -1.7 + doux(9., 26., z) * -1.2 }
        2 => { let l = ((x - 40.) / 13.).hypot((z + 10.) / 5.4); doux(3.6, 9., d) * (0.35 * sin(x * 0.5 + z * 0.3) + 0.3 * sin(x * 0.23) + 0.25) + doux(9., 22., -z) * 3.2 * (1. - doux(1.35, 0.8, l)) - doux(1., 0.55, l) * 1.4 + doux(9., 26., z) * -1.2 }
        3 => { let g = doux(1., 0.7, ((x - 66.) / 11.).hypot((z + 9.5) / 4.8)); relief(x, z, 1.5) * (1. - g) + doux(2.6, 4.4, d) * (0.16 + 0.1 * sin(x * 1.1 + z)) * (1. - g) - g * 0.5 }
        _ => { let b = |x: f64, z: f64| 0.5 + 0.5 * sin(x * 0.9 + sin(z * 0.7)) * cos(z * 0.8 + x * 0.2); doux(2.8, 5., d) * (0.35 + 0.5 * b(x, z)) + doux(6., 9., d) * 0.5 * b(x * 0.6, z * 0.6) - doux(7.5, 13., d) * 5. }
    }
}
/// là où l'on marche : au Val, un pont passe le ruisseau
pub fn hauteur(c: usize, x: f64, z: f64) -> f64 { let u = (x - RU + 3.) / 6.; if c == 0 && u > 0. && u < 1. { 0.12 + 0.5 * sin(u * PI) } else { sol(c, x, z) } }
/// présence quand c'est triste, quand c'est gai ; aucune : la bruine
const FLOTTE: [&[Option<(f64, f64)>]; 5] = [&[None, Some((0.1, 1.)), Some((0., 1.))], &[None, Some((0.1, 1.)), Some((0., 1.))], &[Some((0.35, 1.)), Some((1., 0.3))], &[Some((1., 0.)), Some((0.2, 1.))], &[None, Some((0., 1.)), Some((0.15, 1.))]];
struct Suit { n: N, mat: Mat, de: Option<(f64, f64)>, x: f64, alpha: f64 }
type C3 = [f64; 3];
/// le décor d'un pays, posé dans la scène commune, où vivent les personnages ; il retourne dans la sienne avant de partir
pub struct Pays { pub c: usize, pub fumees: Vec<V>, decor: N, scene: usize, suit: Vec<Suit>, lum: Vec<Mat>, feux: Vec<Mat>, temps: Vec<(String, [C3; 2])>, force: Vec<(String, [f64; 2])>, air: [C3; 4], numero: f64, astre: V }
pub struct Lampes { hemi: N, sol: N, contre: N, face: N }
impl Lampes { pub fn neuves(m: &Monde) -> Lampes { let n = |s: &str| m.n(&format!("lampes.{s}")); Lampes { hemi: n("hemi"), sol: n("sol"), contre: n("contre"), face: n("face") } } }
/// les réglages de l'image finale
#[derive(Clone, Copy)] pub struct Rendu { pub eclat: f64, pub sat: f64, pub expo: f64, pub ombre: C3 }
fn trois(v: &serde_json::Value) -> C3 { std::array::from_fn(|k| v[k].as_f64().unwrap_or(0.)) }
impl Pays {
    pub fn ouvrir(m: &mut Monde, c: usize) -> Pays {
        let nom = nom(c); let q = |s: &str| format!("{nom}.{s}"); let p = m.lieu(nom).unwrap().plus.clone(); let decor = m.n(&q("decor")); let scene = m.scene(&q("lieu")); let jeu = m.scenes[m.scene("jeu")].racine; m.donner(decor, jeu);
        let suit = m.liste(&q("suit")).into_iter().zip(FLOTTE[c]).map(|(n, de)| { let mat = m.mat_de(n); Suit { n, mat, de: *de, x: m.lu(mat, "v36")[0], alpha: m.lu(mat, "v35")[0] } }).collect();
        Pays { c, decor, scene, suit, lum: m.cherche(&q("lampes")).map(|n| m.mat_de(n)).into_iter().collect(), feux: m.mats(&q("feux")), fumees: p["fumees"].as_array().into_iter().flatten().map(|f| V::from(trois(f))).collect(), temps: p["temps"].as_object().unwrap().iter().map(|(k, l)| (k.clone(), [trois(&l[0]), trois(&l[1])])).collect(), force: p["force"].as_object().unwrap().iter().map(|(k, l)| (k.clone(), [l[0].as_f64().unwrap(), l[1].as_f64().unwrap()])).collect(), air: std::array::from_fn(|k| trois(&p["air"][k + 1])), numero: p["air"][0].as_f64().unwrap(), astre: V::from(trois(&p["astre"])).unit() }
    }
    pub fn rendre(self, m: &mut Monde) { let r = m.scenes[self.scene].racine; m.donner(self.decor, r); }
    fn c(&self, k: &str, t: f64) -> C3 { let l = &self.temps.iter().find(|x| x.0 == k).unwrap_or_else(|| panic!("couleur {k}")).1; melc(l[0], l[1], t) }
    fn f(&self, k: &str, t: f64) -> f64 { let l = &self.force.iter().find(|x| x.0 == k).unwrap_or_else(|| panic!("force {k}")).1; mel(l[0], l[1], t) }
    /// l'humeur des Ronchons, c'est la météo : `t` vaut 0 sous l'orage, 1 quand tout le monde a retrouvé le sourire ; `k` : la nuit que Comète fait tomber
    pub fn meteo(&self, m: &mut Monde, l: &Lampes, t: f64, k: f64, x: f64) -> Rendu {
        let nuit = |a: C3, b: &str, f: f64| if k < 0.004 { a } else { melc(a, teinte(b), k * f) }; let fois = |a: C3, f: f64| a.map(|v| v * f); let n = if k < 0.004 { 0. } else { k };
        let (haut, bas, jour) = (self.c("haut", t), self.c("bas", t), self.c("sol", t)); let s = m.scene("jeu"); let sc = &mut m.scenes[s]; sc.voute = true; sc.brume = Some((nuit(self.c("brume", t), "#1a1c52", 0.85), self.f("pres", t), self.f("loin", t)));
        let clair = fois(jour, mel(0.45, 1., t)); let astre = [self.astre.0, self.astre.1, self.astre.2]; sc.lieu = Some((0., vivant::releve::Lieu { haut: Some(nuit(haut, "#4a50c8", 0.7)), bas: Some(bas), sol: Some(clair), astre: Some(astre) }));
        let tr = ["#5a60a8", "#7a80bc", "#9a9cd0", "#4a4a7a"].map(teinte); let a: [C3; 4] = std::array::from_fn(|i| melc(tr[i], self.air[i], t)); if let Some(q) = &mut sc.air { q.haut = a[0]; q.milieu = a[1]; q.bas = a[2]; q.terre = a[3]; q.halo = fois(clair, 0.3 * t); } let p = sc.plus.get_or_insert_with(|| vec![0.; 256]); p[0] = self.numero as f32; p[1] = t as f32;
        let mut pose = |n: N, couleur: C3, force: f64, sol: Option<C3>, p: V| { let o = &mut m[n]; o.p = p; let q = o.lampe.as_mut().unwrap(); q.couleur = couleur; q.force = force; if let Some(s) = sol { q.sol = s; } let v = q.vise; if let Some(v) = v { m[v].p = V(x, 0., 0.); } };
        pose(l.hemi, haut, self.f("ciel", t) * (1. - 0.35 * n), Some(self.c("terre", t)), V(0., 1., 0.)); pose(l.sol, nuit(jour, "#8f9cff", 0.8), self.f("sol", t) * (1. - 0.72 * n), None, V(x - 7.5, 11.5, 8.5)); pose(l.contre, self.c("contre", t), self.f("contre", t), None, V(x + 9., 8., -15.)); pose(l.face, self.c("face", t), self.f("face", t) * (1. - 0.5 * n), None, V(x - 6., 6., 16.));
        for s in &self.suit { let q = match s.de { None => { let a = doux(0.7, 0.15, t); m.regler(s.mat, "v32", &[x, a]); a } Some((a, b)) => { let q = mel(a, b, doux(0.3, 0.95, t)); m.regler(s.mat, "v36", &[s.x + x]); m.regler(s.mat, "v35", &[s.alpha * q]); q } }; m[s.n].vu = q > 0.01; }
        for a in &self.lum { m.regler(*a, "opacity", &[mel(0.62, 0.3, t)]); } for a in &self.feux { m.regler(*a, "diffuse", &[mel(1.6, 1.15, t); 3]); }
        Rendu { eclat: self.f("eclat", t), sat: self.f("sat", t), expo: self.f("expo", t) * (1. - 0.42 * n), ombre: self.c("ombre", t) }
    }
}
pub fn pays_de(k: usize) -> usize { k / crate::tables::N }
