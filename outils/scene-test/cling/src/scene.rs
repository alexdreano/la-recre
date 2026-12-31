//! Le décor : les quatre lieux et leur lumière, les objets et les billes à l'écran, la trace, les poussières, la caméra et la loupe.
use crate::{bete::Bete, niveaux::{Lieu, Niveau}, physique::{Matiere, HAUT, LARG}, pieces::*};
use libm::{atan, cos, exp, sin, tan};
use std::{collections::HashMap, f64::consts::PI};
use vivant::*;

/// la lumière d'un lieu et les couleurs de son panneau
struct Ambiance { soleil: &'static str, force: f64, dou: V, mode: f64, hemi: f64, haut: &'static str, terre: &'static str, expo: f64, sat: f64, ombre: &'static str, bois: [&'static str; 3], nuit: bool, lampe: f64 }
const AMB: [Ambiance; 4] = [
    Ambiance { soleil: "#ffe6bd", force: 3.5, dou: V(-13., 19., 19.), mode: 0., hemi: 1., haut: "#cfeaff", terre: "#f3b79a", expo: 1., sat: 1.12, ombre: "#3a2a6c", bois: ["#efe0c6", "#dfc6a4", "#b48c66"], nuit: false, lampe: 0.2 },
    Ambiance { soleil: "#ffb478", force: 4.2, dou: V(-17., 14., 17.), mode: 0., hemi: 1.15, haut: "#c0a8ff", terre: "#ff9a80", expo: 1.02, sat: 1.14, ombre: "#4a1f5c", bois: ["#cfe6dd", "#a5cec6", "#649b98"], nuit: false, lampe: 0.85 },
    Ambiance { soleil: "#ffd8ac", force: 5., dou: V(-5., 22., 15.), mode: 1., hemi: 0.85, haut: "#6f8dff", terre: "#7a4a8a", expo: 1.06, sat: 1.05, ombre: "#120f3c", bois: ["#e9d3b4", "#cfab84", "#82593e"], nuit: true, lampe: 1. },
    Ambiance { soleil: "#fff0c8", force: 3.5, dou: V(-14., 21., 15.), mode: 2., hemi: 1.15, haut: "#bfe4ff", terre: "#a8d070", expo: 1., sat: 1.13, ombre: "#1f2f6c", bois: ["#b9d4ea", "#91b8d8", "#5a86b0"], nuit: false, lampe: 0.2 },
];
const INC: f64 = 0.2;
/// ce qui bouge de soi-même dans un objet
enum Anime {
    Rien, Coussin { c: N, bt: N, e: f64 }, Tambour { peau: N, k: N, e: f64, v: f64 }, Ressort { p: N, res: N, e: f64, v: f64 }, Aimant { ondes: Vec<(N, Mat)> }, Ventilo { he: N }, Tapis { tac: N, roues: Vec<N>, u: f64 }, Bouton { c: N },
}
/// un objet à l'écran ; `corps` : les corps de l'essai que suivent ses parties mobiles
pub struct Modele { pub id: u32, tout: N, g: N, parts: Vec<N>, corps: Vec<usize>, anime: Anime, neuf: f64, pub choc: f64, pub tir: bool, pub appuye: bool, pub marche: bool }
#[derive(Clone, Copy, Default)]
struct Grain { p: V, vx: f64, vy: f64, v: f64, v0: f64, c: [f64; 3], t: f64, g: f64, f: f64, a: f64, plein: bool }
/// comment tombe un grain : pesanteur, frein, opacité ; `plein` : un confetti
#[derive(Clone, Copy)]
pub struct Vol { pub g: f64, pub f: f64, pub a: f64, pub plein: bool }
pub const GERBE: Vol = Vol { g: 7., f: 1.6, a: 0.9, plein: false };
/// le chemin d'une bille
pub struct Chemin { pub id: u32, pub pts: Vec<V>, pub c: &'static str }
#[derive(Clone, Copy, Debug, PartialEq, Default)]
pub struct Rect { pub x: f64, pub y: f64, pub l: f64, pub h: f64 }
/// la loupe sous le doigt : ce qu'elle montre, son rayon et son milieu sur l'écran
#[derive(Clone, Copy, Debug)]
pub struct Loupe { pub x: f64, pub y: f64, pub r: f64, pub ex: f64, pub ey: f64 }
#[derive(Clone, Copy)]
pub struct Vue { pub x: f64, pub y: f64, pub z: f64, pub cx: f64, pub cy: f64, pub cz: f64 }
struct Regl { sol: R, haut: R, lampe: R, nuit: R, t: R, h: R }
pub struct Scene {
    pub m: Monde, scene: usize, ls: usize, u: Regl, monde: N, lieux: Vec<N>, cadres: Vec<N>, sol: N, hemi: N, contre: N, bougie: N, pts: N, trace: N, m_trace: Vec<Mat>, croix: N, m_planche: Vec<Mat>, m_tache: Vec<Mat>, m_loupe: Vec<Mat>, peints: [(usize, usize); 5], loupe_image: usize, a_peindre: Vec<usize>,
    tasses: Vec<[N; 3]>, reserve: N, dans_reserve: Vec<N>, cloche: N, piv: N, cl: (f64, f64), avec_cloche: bool, pub bete: Bete, sources: HashMap<Matiere, Vec<N>>, pub billes: HashMap<u32, N>, pub fixes: Vec<Modele>, pub poses: Vec<Modele>, copies: u32,
    pub lieu: Option<Lieu>, pub teinte: usize, grains: Vec<Grain>, ip: usize, pub cam: Camera, pub fenetre: [f64; 2], pub densite: f64, pub rect: Rect, base: f64, pub vue: Vue, pub par: [f64; 2], pub loupe: Option<Loupe>, sale: u32, t: f64, pub de: De,
}
fn dvers(o: &mut Noeud, a: f64) { o.r.2 = a; }
impl Scene {
    pub fn neuve(fichier: &[u8], graine: u64, aspect: f64) -> Result<Scene, String> {
        let m = Monde::ouvrir(fichier)?; let ids = Lieu::TOUS.map(|l| l.id()); let r = |n: &str| m.partage(&format!("U.{n}")); let u = Regl { sol: r("uSol"), haut: r("uHaut"), lampe: r("uLampe"), nuit: r("uNuit"), t: r("uT"), h: r("uH") };
        let peints = ["bois", "relief", "creux", "planche", "tache"].map(|n| (m.textures[n][0], m.scene(&format!("p_{n}")))); let mut cam = m.camera("cam"); cam.aspect = aspect;
        let sources = Matiere::TOUTES.into_iter().map(|g| (g, m.liste(&format!("billes.{}", g.nom())))).collect();
        let mut s = Scene {
            scene: m.scene("lieu"), ls: m.scene("ls"), u, monde: m.n("monde"), lieux: ids.map(|i| m.n(&format!("lieux.{i}"))).to_vec(), cadres: ids.map(|i| m.n(&format!("cadres.{i}"))).to_vec(), sol: m.n("sol"), hemi: m.n("hemi"), contre: m.n("contre"), bougie: m.n("bougie"), pts: m.n("pts"), trace: m.n("trace"), m_trace: m.mats("mats.trace"), croix: m.n("croix"),
            m_planche: m.mats("mats.planche"), m_tache: m.mats("mats.tache"), m_loupe: m.mats("mats.loupe"), peints, loupe_image: m.textures["loupe"][0], a_peindre: vec![0, 1, 2], tasses: ids.map(|i| ["g", "q", "an"].map(|n| m.n(&format!("tasses.{i}.{n}")))).to_vec(), reserve: m.n("reserve"), dans_reserve: vec![], cloche: m.n("cloche.g"), piv: m.n("cloche.piv"), cl: (0., 0.), avec_cloche: false,
            bete: Bete::neuve(&m), sources, billes: HashMap::new(), fixes: vec![], poses: vec![], copies: 0, lieu: None, teinte: 0, grains: vec![Grain::default(); 420], ip: 0, cam, fenetre: [840. * aspect, 840.], densite: 1., rect: Rect::default(), base: 40., vue: Vue { x: 0., y: 5., z: 1., cx: 0., cy: 5., cz: 1. }, par: [0.; 2], loupe: None, sale: 3, t: 0., de: De::nouveau(graine), m,
        };
        s.trace(&[], None, 1.); Ok(s)
    }

    /* ── Objets ── */
    fn placer(&mut self, i: usize, fixe: bool, p: &Pose) { let q = if fixe { &self.fixes[i] } else { &self.poses[i] }; let g = q.g; let o = &mut self.m[g]; o.p = V(p.x, p.y, o.p.2); o.e.0 = p.m; dvers(o, p.angle()); }
    fn creer(&mut self, p: &Pose, rang: usize, source: Option<String>) -> Modele {
        let nom = source.unwrap_or_else(|| if p.k == Genre::Livre { format!("M.livre.{}", rang % 3) } else { format!("M.{}", p.k.nom()) });
        let (tout, c) = self.m.cloner(self.m.n(&format!("{nom}.tout")), self.monde); self.m[tout].vu = true; let n = |s: &str| c[&self.m.n(&format!("{nom}.{s}"))]; let l = |s: &str| self.m.liste(&format!("{nom}.{s}")).iter().map(|n| c[n]).collect::<Vec<_>>(); let (g, parts) = (n("g"), l("parts"));
        let anime = match p.k {
            Genre::Coussin => Anime::Coussin { c: n("c"), bt: n("bt"), e: 0. }, Genre::Tambour => Anime::Tambour { peau: n("peau"), k: n("k"), e: 0., v: 0. }, Genre::Ressort => Anime::Ressort { p: n("p"), res: n("res"), e: 0., v: 0. }, Genre::Ventilo => Anime::Ventilo { he: n("he") }, Genre::Tapis => Anime::Tapis { tac: n("tac"), roues: l("roues"), u: 0. }, Genre::Bouton => Anime::Bouton { c: n("c") },
            // chaque onde a sa propre opacité
            Genre::Aimant => { let l = l("ond"); let ondes = l.into_iter().map(|n| { let a = self.m.mat_de(n); let a = self.m.copier_mat(a); self.m.maille(n).parts[0].2 = a; (n, a) }).collect(); Anime::Aimant { ondes } }
            _ => Anime::Rien,
        };
        self.copies += 1; Modele { id: p.id, tout, g, parts, corps: vec![], anime, neuf: 0., choc: 0., tir: false, appuye: false, marche: false }
    }
    /// installe un niveau : son lieu, ses éléments, la réserve, la tasse et l'animal. `rang` : le numéro du niveau, s'il en est un
    pub fn ouvrir(&mut self, n: &Niveau, rang: Option<usize>, espece: usize) {
        let k = n.lieu as usize; let a = &AMB[k];
        if self.lieu != Some(n.lieu) {
            self.lieu = Some(n.lieu); let m = &mut self.m; for (i, (l, c)) in self.lieux.iter().zip(&self.cadres).enumerate() { m[*l].vu = i == k; m[*c].vu = i == k; } let (soleil, haut) = (teinte(a.soleil), teinte(a.haut));
            m.mettre(self.u.sol, &soleil); m.mettre(self.u.haut, &haut); m.mettre(self.u.lampe, &[a.lampe]); m.mettre(self.u.nuit, &[a.nuit as i32 as f64]); let air = m.scene(&format!("air_{}", n.lieu.id())); let (fond, force, air) = (m.scenes[air].fond, m.scenes[air].force, m.scenes[air].air.clone()); let s = &mut m.scenes[self.scene]; s.fond = fond; s.force = force; s.air = air;
            m[self.sol].p = a.dou; let l = m[self.sol].lampe.as_mut().unwrap(); l.couleur = soleil; l.force = a.force; l.angle = if a.nuit { 0.82 } else { 0.66 }; let l = m[self.hemi].lampe.as_mut().unwrap(); l.couleur = haut; l.sol = teinte(a.terre); l.force = a.hemi; m[self.contre].lampe.as_mut().unwrap().force = if a.nuit { 0.8 } else { 0.45 }; m[self.bougie].lampe.as_mut().unwrap().force = if a.nuit { 26. } else { 0. };
            for q in &self.m_planche { for (n, c) in ["a", "b", "c"].iter().zip(a.bois) { m.regler(*q, n, &teinte(c)); } } for q in &self.m_tache { m.regler(*q, "mode", &[a.mode]); } self.a_peindre.retain(|i| *i < 3); self.a_peindre.extend([3, 4]);
        }
        for q in std::mem::take(&mut self.fixes) { self.m.oter(q.tout); } for (i, p) in n.fixes.iter().enumerate() { let source = matches!(p.k, Genre::Etagere | Genre::Bloc | Genre::Bouton | Genre::Porte).then(|| format!("fixes.{}.{i}", rang.unwrap_or(0))); let q = self.creer(p, i, source); self.fixes.push(q); self.placer(i, true, p); }
        for q in std::mem::take(&mut self.dans_reserve) { self.m.oter(q); }
        for i in 0..9 { let b = self.bille(n.bille, i + 1 + self.teinte, self.reserve); let a = i as f64 * 2.4; let o = &mut self.m[b]; o.taille(0.62); o.p = V(cos(a) * 0.24, 0.83 + (i / 5) as f64 * 0.24, sin(a) * 0.2); o.ombre = false; self.dans_reserve.push(b); }
        for (i, [g, q, an]) in self.tasses.iter().enumerate() { self.m[*g].vu = i == k; self.m[*q].e = V(n.large, 1., 0.72); self.m[*an].p.0 = n.large * 1.02; }
        self.avec_cloche = n.cloche.is_some(); self.m[self.cloche].vu = self.avec_cloche; self.cl = (0., 0.); self.bete.choisir(&mut self.m, espece); self.situer(n); self.ombres();
    }
    /// la réserve, la tasse, la cloche et l'animal à leur place
    pub fn situer(&mut self, n: &Niveau) {
        self.m[self.reserve].p = V(n.depart[0], n.depart[1] - 0.02, 0.); let but = V(n.but[0], n.but[1], 0.); for [g, ..] in &self.tasses { self.m[*g].p = but; } if let Some([x, y]) = n.cloche { self.m[self.cloche].p = V(x, y, 0.); }
        self.bete.p = V(n.but[0] + if n.but[0] > 3.2 { -0.1 } else { 0.1 }, n.but[1] + 0.1, -0.82);
    }
    pub fn ombres(&mut self) { self.sale = 3; }
    /// ajuste les objets à l'écran à la liste des poses : elles gardent leur numéro
    pub fn objets(&mut self, poses: &[Pose]) {
        let (l, partis): (Vec<_>, Vec<_>) = std::mem::take(&mut self.poses).into_iter().partition(|q| poses.iter().any(|p| p.id == q.id)); self.poses = l; for q in partis { self.m.oter(q.tout); }
        for (i, p) in poses.iter().enumerate() { let j = self.poses.iter().position(|q| q.id == p.id).unwrap_or_else(|| { let mut q = self.creer(p, i, None); q.neuf = 1.; self.poses.push(q); self.poses.len() - 1 }); self.placer(j, false, p); } self.ombres();
    }
    pub fn oublier(&mut self, id: u32) { if let Some(i) = self.poses.iter().position(|q| q.id == id) { let q = self.poses.remove(i); self.m.oter(q.tout); } }
    /// l'objet qui montre la pièce `i` de l'essai
    pub fn modele(&mut self, e: &Essai, i: usize) -> Option<&mut Modele> { if i < e.fixes { self.fixes.get_mut(i) } else { let id = e.pieces[i].id; self.poses.iter_mut().find(|q| q.id == id) } }
    fn bille(&mut self, g: Matiere, i: usize, parent: N) -> N { let l = &self.sources[&g]; let (b, _) = self.m.cloner(l[i % l.len()], parent); self.m[b].vu = true; b }
    /// relie l'essai aux objets : parties mobiles, billes
    pub fn suivre(&mut self, e: &Essai) {
        for i in 0..e.pieces.len() { let l: Vec<usize> = e.m.mobiles.iter().copied().filter(|b| e.m.corps[*b].piece == Some(i)).collect(); if let Some(q) = self.modele(e, i) { q.corps = l; (q.choc, q.tir, q.appuye, q.marche) = (0., false, false, false); } }
        for (_, b) in self.billes.drain() { self.m.oter(b); } self.synchro(e); self.ombres();
    }
    pub fn synchro(&mut self, e: &Essai) {
        for q in self.fixes.iter().chain(&self.poses) { for (b, n) in q.corps.iter().zip(&q.parts) { let b = &e.m.corps[*b]; let o = &mut self.m[*n]; o.p = V(b.x, b.y, 0.); o.e.0 = b.miroir; dvers(o, b.a); } }
        for b in &e.m.billes { let n = match self.billes.get(&b.id) { Some(n) => *n, None => { let n = self.bille(b.genre, if b.attente { 3 } else { b.rang + self.teinte }, self.monde); self.billes.insert(b.id, n); n } }; let o = &mut self.m[n]; o.p = V(b.x, b.y, b.z); dvers(o, b.a); }
        if self.billes.len() > e.m.billes.len() { let (m, l) = (&mut self.m, &e.m.billes); self.billes.retain(|id, n| { let la = l.iter().any(|b| b.id == *id); if !la { m.oter(*n); } la }); }
    }
    pub fn frapper(&mut self, f: f64) { if self.avec_cloche { self.cl.1 += f; } }
    /// `tenu` : l'objet qu'on glisse ; `choisi` : celui qui est sélectionné
    pub fn vivre(&mut self, dt: f64, t: f64, regarde: [f64; 2], tenu: Option<u32>, choisi: Option<u32>) {
        self.bete.vivre(&mut self.m, dt, t, regarde[0], regarde[1], &mut self.de); let m = &mut self.m; if self.avec_cloche { let (a, v) = &mut self.cl; *v += (-*a * 62. - *v * 1.5) * dt; *a = borne(*a + *v * dt, -1.1, 1.1); m[self.piv].r.2 = *a + sin(t * 1.3) * 0.03; }
        for q in self.fixes.iter_mut().chain(&mut self.poses) {
            match &mut q.anime {
                Anime::Rien => {}
                Anime::Coussin { c, bt, e } => { if q.choc > 0. { *e = (*e + q.choc * 0.09).min(1.); } *e *= 1. - (dt * 3.2).min(1.); for n in [c, bt] { m[*n].e = V(1. + *e * 0.08, 1. - *e * 0.34, 1. + *e * 0.08); } }
                Anime::Tambour { peau, k, e, v } => { if q.choc > 0. { *v -= (q.choc * 0.7).min(9.); } *v += (-*e * 900. - *v * 9.) * dt; *e = borne(*e + *v * dt, -0.12, 0.12); m[*peau].p.1 = *e * 0.5; m[*k].e.1 = 1. + *e * 0.5; }
                Anime::Ressort { p, res, e, v } => { if std::mem::take(&mut q.tir) { *v = 16.; } *v += (-*e * 260. - *v * 9.) * dt; *e = borne(*e + *v * dt, -0.12, 0.85); m[*p].p.1 = *e; m[*res].e.1 = 1. + *e / 0.2; m[*res].p.1 = 0.24 * (*e / 0.2); }
                Anime::Aimant { ondes } => for (i, (n, a)) in ondes.iter().enumerate() { let k = 1. - (t * 0.5 + i as f64 / 3.) % 1.; m[*n].taille(0.4 + k * 1.5); m.regler(*a, "opacity", &[if q.marche { 0.5 } else { 0.13 } * sin(k * PI)]); },
                Anime::Ventilo { he } => m[*he].r.0 = (m[*he].r.0 + dt * if q.marche { 26. } else { 3. }) % (2. * PI),
                Anime::Tapis { tac, roues, u } => { let v = if q.marche { 3.6 } else { 0.5 }; *u = (*u + v * dt) % TOUR; for i in 0..22 { let [x, y, a] = tapis(*u + i as f64 * TOUR / 22.); m.maille(*tac).poser(i, &composer(V(x, y, 0.), qaxe(V(0., 0., 1.), a), V(1., 1., 1.))); } for r in roues { m[*r].r.2 = (m[*r].r.2 - v * dt / 0.25) % (2. * PI); } }
                Anime::Bouton { c } => { let y = &mut m[*c].p.1; *y += (if q.appuye { -0.1 } else { 0. } - *y) * amorti(dt, 20.); }
            }
            q.choc = 0.; let pose = tenu == Some(q.id) && q.id != 0; let choisi = choisi == Some(q.id) && q.id != 0;
            if q.neuf > 0. { q.neuf += dt * 5.; let k = (q.neuf - 1.).min(1.); m[q.g].p.2 = (1. - k) * 1.2; if k >= 1. { q.neuf = 0.; } } if pose { m[q.g].p.2 = 0.35; } else if choisi && q.neuf == 0. { m[q.g].p.2 *= exp(-dt * 14.); }
        }
    }

    /* ── Poussières, étincelles, trace ── */
    #[allow(clippy::too_many_arguments)]
    pub fn grain(&mut self, p: V, vx: f64, vy: f64, vie: f64, c: &str, t: f64, o: Vol) { self.ip = (self.ip + 1) % self.grains.len(); self.grains[self.ip] = Grain { p, vx, vy, v: vie, v0: vie, c: teinte(c), t, g: o.g, f: o.f, a: o.a, plein: o.plein }; }
    pub fn gerbe(&mut self, x: f64, y: f64, n: usize, c: &[&str], f: f64, o: Vol) { for i in 0..n { let (a, q) = (self.de.entre(0., 2. * PI), f * self.de.entre(0.35, 1.15)); let (z, vie, t) = (self.de.entre(0.3, 0.6), self.de.entre(0.5, 1.2), self.de.entre(0.07, 0.17)); self.grain(V(x, y, z), cos(a) * q, sin(a) * q + f * 0.3, vie, c[i % c.len()], t, o); } }
    fn grains(&mut self, dt: f64) {
        let forme = self.m.forme_de(self.pts); let mut faire = |nom: &str, f: &dyn Fn(usize, &Grain, &mut [f32]), pas: usize| { let v = forme.sommets(nom); for (i, (g, v)) in self.grains.iter().zip(v.chunks_exact_mut(pas)).enumerate() { f(i, g, v); } };
        faire("position", &|_, g, v| if g.v > 0. { v.copy_from_slice(&[g.p.0 as f32, g.p.1 as f32, g.p.2 as f32]); }, 3);
        faire("teinte", &|_, g, v| if g.v > 0. { let k = borne(g.v / g.v0, 0., 1.); let a = if g.plein { 1.01 } else { g.a * sin(PI * (k * 1.3 + 0.02).min(1.) * 0.5) }; v.copy_from_slice(&[g.c[0] as f32, g.c[1] as f32, g.c[2] as f32, a as f32]); }, 4);
        faire("t", &|_, g, v| v[0] = if g.v > 0. { (g.t * if g.plein { (borne(g.v / g.v0, 0., 1.) * 3.).min(1.) } else { 1. }) as f32 } else { 0. }, 1);
        for p in &mut self.grains { if p.v > 0. { p.v -= dt; p.vy -= p.g * dt; let q = exp(-p.f * dt); p.vx *= q; p.vy *= q; p.p.0 += p.vx * dt; p.p.1 += p.vy * dt; } }
    }
    pub fn trace(&mut self, l: &[Chemin], fin: Option<[f64; 2]>, force: f64) {
        let t = self.m.maille(self.trace); let max = t.combien(); let mut n = 0; for c in l { let k = teinte(c.c); for (i, p) in c.pts.iter().enumerate() { if n >= max { break; } let e = if i % 4 > 0 { 0.8 } else { 1.35 }; t.poser(n, &composer(V(p.0, p.1, p.2 + 0.34), [0., 0., 0., 1.], V(e, e, e))); t.teindre(n, k); n += 1; } }
        t.nombre = n; for a in &self.m_trace { self.m.regler(*a, "opacity", &[0.8 * force]); } let o = &mut self.m[self.croix]; o.vu = fin.is_some(); if let Some([x, y]) = fin { o.p = V(x, y, 0.5); }
    }

    /* ── Caméra : le panneau tient dans la place libre ; elle s'approche de la bille ── */
    pub fn ecran(&mut self, l: f64, h: f64, densite: f64) { self.fenetre = [l.max(1.), h.max(1.)]; self.densite = densite; self.m.mettre(self.u.h, &[h * densite]); self.viser(self.rect); self.ombres(); }
    pub fn viser(&mut self, r: Rect) { self.rect = r; let [w, h] = self.fenetre; let t = 2. * tan(self.cam.fov * PI / 360.); self.base = ((LARG + if w < h { 1. } else { 1.5 }) / (r.l / h * t)).max((HAUT * cos(INC) + 1.7) / (r.h / h * t)); self.cadrer(); }
    fn cadrer(&mut self) {
        let ([w, h], r, v) = (self.fenetre, self.rect, self.vue); let d = self.base / v.z; let c = &mut self.cam; c.aspect = w / h; c.decale = [-(r.x + r.l / 2. - w / 2.) / w, -(r.y + r.h / 2. - h / 2.) / h];
        c.p = V(v.x + self.par[0] * 1.1, v.y + sin(INC) * d + self.par[1] * 0.5, cos(INC) * d); c.vers(V(v.x, v.y, 0.)); c.pres = (d - 24.).max(1.); c.loin = d + 190.;
    }
    /// la vue rejoint tout de suite sa place
    pub fn fixer(&mut self) { let v = &mut self.vue; (v.x, v.y, v.z) = (v.cx, v.cy, v.cz); self.cadrer(); }
    /// un point de l'écran, dans le plan du panneau
    pub fn vers_monde(&self, x: f64, y: f64) -> [f64; 2] { let [w, h] = self.fenetre; let (o, d) = (self.cam.p, self.cam.rayon(x / w * 2. - 1., 1. - y / h * 2.)); if d.2.abs() < 1e-9 { return [0.; 2]; } let k = -o.2 / d.2; [o.0 + d.0 * k, o.1 + d.1 * k] }
    pub fn vers_ecran(&self, x: f64, y: f64) -> [f64; 2] { let [w, h] = self.fenetre; let p = self.cam.projeter(V(x, y, 0.)); [(p.0 + 1.) / 2. * w, (1. - p.1) / 2. * h] }
    /// points de l'écran par unité du monde
    pub fn echelle(&self) -> f64 { self.vers_ecran(1., 5.)[0] - self.vers_ecran(0., 5.)[0] }
    /// juste avant l'image : la caméra glisse, les poussières volent ; `bouge` : les ombres sont à refaire
    pub fn finir(&mut self, dt: f64, bouge: bool) {
        self.t += dt; self.m.mettre(self.u.t, &[self.t]); let k = amorti(dt, 4.2); let v = &mut self.vue; v.x += (v.cx - v.x) * k; v.y += (v.cy - v.y) * k; v.z += (v.cz - v.z) * k; self.cadrer(); if bouge { self.sale = self.sale.max(1); }
        let jardin = self.lieu == Some(Lieu::Jardin); if self.de.un() < dt * 7. && !jardin { let d = &mut self.de; let (p, vx, vy, t) = (V(d.entre(-9., 9.), d.entre(0., 12.), d.entre(1.5, 4.5)), d.entre(0.1, 0.3), d.entre(-0.11, 0.05), d.entre(0.035, 0.075)); let c = AMB[self.lieu.map_or(0, |l| l as usize)].soleil; self.grain(p, vx, vy, 5., c, t, Vol { g: 0., f: 0., a: 0.55, plein: false }); }
        if jardin && self.de.un() < dt * 1.6 { let d = &mut self.de; let (p, vx, t, c) = (V(d.entre(-13., 3.), 12.5, d.entre(1.6, 3.6)), d.entre(0.5, 1.2), d.entre(0.1, 0.15), ["#ffc4d8", "#fff0f4", "#ff9ec0"][(d.un() * 2.999) as usize]); self.grain(p, vx, -0.7, 9., c, t, Vol { g: 0., f: 0., a: 0.9, plein: true }); }
        self.grains(dt); if let Some(l) = self.loupe { let [w, h] = self.fenetre; for a in &self.m_loupe { self.m.regler(*a, "r", &[l.ex / w * 2. - 1., 1. - l.ey / h * 2., 2. * l.r / w, 2. * l.r / h]); } }
    }
    pub fn a_ombrer(&mut self) -> bool { let s = self.sale > 0; self.sale = self.sale.saturating_sub(1); s }
    /// ce qui se peint dans une image : les bois et la tache de lumière quand le lieu change, la loupe tant qu'elle sert
    pub fn avant(&mut self) -> Vec<Vers> {
        let plate = Camera { p: V(0., 0., 1.), q: [0., 0., 0., 1.], fov: 24., aspect: 1., pres: 0., loin: 2., zoom: 1., cadre: Some([-1., 1., 1., -1.]), decale: [0.; 2] }; let mut l: Vec<Vers> = std::mem::take(&mut self.a_peindre).into_iter().map(|i| Vers { image: self.peints[i].0, scene: self.peints[i].1, camera: plate, garder: false, vide: [0., 0., 0., 1.], plat: true, cadre: None, ciseaux: None }).collect();
        if let Some(q) = self.loupe { let d = 40.; let mut c = self.cam; c.p = V(q.x, q.y + sin(INC) * d, cos(INC) * d); c.vers(V(q.x, q.y, 0.)); (c.fov, c.aspect, c.pres, c.loin, c.decale) = (2. * atan(3.7 / 2. / d) * 180. / PI, 1., 1., 200., [0.; 2]); let f = self.m.scenes[self.scene].fond.unwrap_or([0.; 3]); l.push(Vers { image: self.loupe_image, scene: self.scene, camera: c, garder: false, vide: [f[0] as f32, f[1] as f32, f[2] as f32, 1.], plat: false, cadre: None, ciseaux: None }); } l
    }
    pub fn dessus(&self) -> Vec<usize> { vec![self.ls] }
    pub fn image(&self) -> Image { let a = &AMB[self.lieu.map_or(0, |l| l as usize)]; let d = self.base / self.vue.z; let i = Image { ombre: teinte(a.ombre), ..Image::simple(self.scene, self.cam, [d + 9., d + 34., d + 190.], 3.6, 0.42 * 0.8, a.sat * 0.95, a.expo) }.a(self.t); if self.loupe.is_some() { i.dessus(self.ls) } else { i } }
    /// objets de la scène, pour les essais : leur nombre ne doit pas grandir sans fin
    pub fn compte(&self) -> usize { self.m.descendants(self.monde).len() }
}
/// le tour du tapis roulant : longueur, puis place et angle d'un taquet
const TOUR: f64 = 2. * 2.5 + 2. * PI * 0.25;
fn tapis(u: f64) -> [f64; 3] {
    let r = 0.25; let mut u = u.rem_euclid(TOUR); if u < 2.5 { return [-1.25 + u, r, 0.]; } u -= 2.5; if u < PI * r { let a = PI / 2. - u / r; return [1.25 + cos(a) * r, sin(a) * r, a - PI / 2.]; }
    u -= PI * r; if u < 2.5 { return [1.25 - u, -r, PI]; } u -= 2.5; let a = -PI / 2. - u / r; [-1.25 + cos(a) * r, sin(a) * r, a - PI / 2.]
}
/// la place du panneau quand la page n'a encore rien dit : celle de l'accueil
pub fn rect_plein(l: f64, h: f64) -> Rect { if l < h { Rect { x: 0., y: 66., l, h: h * 0.235 } } else { Rect { x: l * 0.47, y: 16., l: l * 0.53 - 14., h: h - 32. } } }
