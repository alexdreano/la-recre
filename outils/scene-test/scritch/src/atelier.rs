//! L'atelier : la table, son rebord, la caméra et les trois lumières (matin, couchant, nuit).
use libm::{atan, atan2, cos, hypot, sin, sqrt, tan}; use vivant::*;
struct Heure { soleil: &'static str, force: f64, dou: V, env: f64, ciel: &'static str, sol: &'static str, hemi: f64, lune: f64, mode: f64, expo: f64 }
/// dans l'ordre de `Support::heure`
const HEURES: [Heure; 3] = [
    Heure { soleil: "#fff0d0", force: 4.3, dou: V(-16., 19., -10.), env: 0.62, ciel: "#cfe8ff", sol: "#e8a878", hemi: 0.55, lune: 0., mode: 0., expo: 1.02 },
    Heure { soleil: "#ffdab4", force: 4.2, dou: V(-18., 14.5, -7.), env: 0.5, ciel: "#cfc6f6", sol: "#f0ae98", hemi: 0.95, lune: 0.45, mode: 0., expo: 1.06 },
    Heure { soleil: "#ffdcae", force: 5., dou: V(-18., 16., -3.), env: 0.24, ciel: "#3f62ff", sol: "#4a3a90", hemi: 1.05, lune: 1.25, mode: 1., expo: 1.05 },
];
#[derive(Clone, Copy)] struct Etat { soleil: [f64; 3], ciel: [f64; 3], sol: [f64; 3], dou: V, /// force, environnement, ciel, lune, nuit, exposition
    n: [f64; 6] }
impl Etat { fn de(h: &Heure) -> Etat { Etat { soleil: teinte(h.soleil), ciel: teinte(h.ciel), sol: teinte(h.sol), dou: h.dou, n: [h.force, h.env, h.hemi, h.lune, h.mode, h.expo] } } fn vers(&self, b: &Etat, k: f64) -> Etat { Etat { soleil: melc(self.soleil, b.soleil, k), ciel: melc(self.ciel, b.ciel, k), sol: melc(self.sol, b.sol, k), dou: self.dou + (b.dou - self.dou) * k, n: std::array::from_fn(|i| mel(self.n[i], b.n[i], k)) } } }
/// un côté du rebord : son milieu, son angle, ses demi-mesures ; `dedans` et `dir` : par où il arrête les objets
#[derive(Clone, Copy, Debug)] pub struct Mur { pub p: V, pub cap: f64, pub l: f64, pub n: f64, pub dedans: V, pub dir: V }
/// garde un point à l'intérieur du rebord
pub fn dedans(mut p: V, murs: &[Mur], marge: f64) -> V { for m in murs { let d = (p.0 - m.dedans.0) * m.dir.0 + (p.2 - m.dedans.2) * m.dir.2; if d < marge { p.0 += m.dir.0 * (marge - d); p.2 += m.dir.2 * (marge - d); } } p }
/// là où le regard par (x, y) traverse la hauteur h
pub fn sur(cam: &Camera, x: f64, y: f64, h: f64) -> V { let d = cam.rayon(x, y); let t = (h - cam.p.1) / d.1; if t.is_finite() && t > 0. { cam.p + d * t } else { V(0., 0., 0.) } }
pub struct Atelier { pub cam: Camera, pub murs: Vec<Mur>, base: V, rayon: f64, etat: Etat, passage: Option<(f64, Etat, Etat)>, par: [f64; 2], pub temps: f64, scene: usize, sol: N, lune: N, hemi: N, table: N, rebord: Vec<N> }
impl Atelier {
    pub fn nouveau(m: &Monde) -> Atelier { Atelier { cam: m.camera("cam"), murs: vec![], base: V(0., 20., 7.), rayon: 9., etat: Etat::de(&HEURES[0]), passage: None, par: [0.; 2], temps: 0., scene: m.scene("lieu"), sol: m.n("sol"), lune: m.n("lune"), hemi: m.n("hemi"), table: m.n("table"), rebord: m.liste("rebord") } }
    pub fn expo(&self) -> f64 { self.etat.n[5] } pub fn nuit(&self) -> f64 { self.etat.n[4] }
    fn applique(&self, m: &mut Monde) { let e = &self.etat; m[self.sol].p = e.dou; let l = m[self.sol].lampe.as_mut().unwrap(); (l.couleur, l.force) = (e.soleil, e.n[0]); l.angle = (atan(self.rayon / e.dou.long()) * 1.12).min(1.1); let l = m[self.hemi].lampe.as_mut().unwrap(); (l.couleur, l.sol, l.force) = (e.ciel, e.sol, e.n[2]); m[self.lune].lampe.as_mut().unwrap().force = e.n[3]; m.scenes[self.scene].force = e.n[1]; }
    /// `doux` : la lumière change peu à peu.
    pub fn heure(&mut self, m: &mut Monde, i: usize, doux: bool) {
        let a = m.plus["airs"][["jour", "soir", "nuit"][i]].clone(); let c = |n: &str| -> [f64; 3] { std::array::from_fn(|k| a[n][k].as_f64().unwrap_or(0.)) }; m.scenes[self.scene].air = Some(Air { haut: c("haut"), milieu: c("milieu"), bas: c("bas"), terre: c("terre"), halo: c("halo"), force: a["force"].as_f64().unwrap_or(1.), nuit: a["nuit"].as_f64().unwrap_or(0.), heros: a["heros"].as_f64().unwrap_or(1.), percee: a["percee"].is_object().then(|| { let p = |n: &str, k: usize| a["percee"][n][k].as_f64().unwrap_or(0.); ([p("couleur", 0), p("couleur", 1), p("couleur", 2)], V(p("vers", 0), p("vers", 1), p("vers", 2))) }) });
        let b = Etat::de(&HEURES[i]); if doux { self.passage = Some((0., self.etat, b)); } else { self.etat = b; self.passage = None; self.applique(m); }
    }
    /// la table remplit toujours l'écran, le rebord suit exactement ses bords. `l` × `h` : ce qui doit tenir à l'écran, en unités. Rend le nombre de points de la page par unité
    pub fn cadrer(&mut self, m: &mut Monde, fen: [f64; 2], l: f64, h: f64) -> f64 {
        const INC: f64 = 0.36; let a = fen[0] / fen[1]; self.cam.aspect = a; let e = (l / a).max(h); let d = e / 2. / tan(self.cam.fov.to_radians() / 2.); self.base = V(0., cos(INC) * d, sin(INC) * d); self.cam.p = self.base; self.cam.vers(V(0., 0., 0.));
        let (e1, hr) = (if a < 1. { 0.44 } else { 0.5 }, 0.62); let coins = [(-1., 1.), (1., 1.), (1., -1.), (-1., -1.)].map(|(x, y)| sur(&self.cam, x, y, hr)); self.rayon = coins.iter().map(|c| hypot(c.0, c.2)).fold(0., f64::max) + 0.4; self.murs.clear();
        for i in 0..4 {
            let (a, b) = (coins[i], coins[(i + 1) % 4]); let l = (b - a).long() + e1; let dir = V(b.0 - a.0, 0., b.2 - a.2).unit(); let n = V(-dir.2, 0., dir.0); let mut c = (a + b) * 0.5 + n * 0.06; c.1 = hr / 2. - 0.1; let cap = atan2(-dir.2, dir.0);
            let o = &mut m[self.rebord[i]]; o.p = c; o.r = V(0., cap, 0.); o.q = None; o.e = V(1., 1., 1.); self.murs.push(Mur { p: c, cap, l: l / 2., n: e1 / 2., dedans: a + n * (e1 / 2. + 0.06), dir: n });
            let mut v = Volume::arrondie(l, hr + 0.2, e1, 5, 0.17); v.u = v.p.iter().map(|p| [p[0] / 8., (p[2] + p[1]) / 1.4]).collect(); v.verser(m.forme_de(self.rebord[i]));
        }
        let (mut x, mut z) = (0f64, 0f64); for c in &coins { x = x.max(c.0.abs()); z = z.max(c.2.abs()); } let (x, z) = (2. * x + 1., 2. * z + 1.); m[self.table].e = V(x, 1., z); let uv: Vec<f32> = [(0., 1.), (1., 1.), (0., 0.), (1., 0.)].iter().flat_map(|(a, b)| [((a - 0.5) * x / 22. + 0.5) as f32, ((b - 0.5) * z / 13.75 + 0.5) as f32]).collect(); m.forme_de(self.table).sommets("uv").copy_from_slice(&uv);
        self.applique(m); fen[1] / e
    }
    /// la lumière qui change et la caméra qui suit un peu la souris ; vrai si les ombres ont bougé
    pub fn vivre(&mut self, m: &mut Monde, dt: f64, vise: [f64; 2]) -> bool {
        self.temps += dt; let mut bouge = false; if let Some((t, a, b)) = self.passage { let t = (t + dt / 1.1).min(1.); self.etat = a.vers(&b, t * t * (3. - 2. * t)); self.passage = (t < 1.).then_some((t, a, b)); self.applique(m); bouge = true; }
        let k = (dt * 3.).min(1.); for i in 0..2 { self.par[i] += (vise[i] - self.par[i]) * k; } let [x, y] = self.par; self.cam.p = V(self.base.0 + x * 0.16, self.base.1, self.base.2 - y * 0.16); self.cam.vers(V(x * 0.1, 0., -y * 0.05)); bouge
    }
    /// un point de l'image par point de la page, à cette densité : la taille des grains en dépend
    pub fn grain(&self, haut: f64, densite: f64) -> f64 { haut * densite / 2. / tan(self.cam.fov.to_radians() / 2.) }
}
/// une rotation donnée par ses angles, comme partout dans ce jeu
pub fn q(x: f64, y: f64, z: f64) -> Q { euler(V(x, y, z), *b"YXZ") }
/// l'angle entre deux rotations
pub fn ecart(a: Q, b: Q) -> f64 { 2. * libm::acos((0..4).map(|k| a[k] * b[k]).sum::<f64>().abs().min(1.)) }
pub fn qinv(a: Q) -> Q { [-a[0], -a[1], -a[2], a[3]] } pub fn vmel(a: V, b: V, k: f64) -> V { a + (b - a) * k } pub fn plat(a: V) -> f64 { sqrt(a.0 * a.0 + a.2 * a.2) }
