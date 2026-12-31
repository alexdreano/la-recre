//! Miam : des crêpes et des pizzas de plus en plus folles, à préparer avant que l'animal ait trop faim. Ici, le déroulement ; les gestes sont dans `gestes.rs`. Le décor vient du relevé (`games/miam/rust/`), dessiné par `vivant`. Textes, sons et fiches sont à la page.
pub mod betes; pub mod cuisine; pub mod gestes; pub mod plat; pub mod recettes; #[cfg(target_arch = "wasm32")] pub mod web;
use betes::*; use cuisine::*; use gestes::*; use libm::{cos, exp, sin}; use plat::*; use recettes::*; use std::f64::consts::PI; use vivant::*;
pub const COEURS: i32 = 3;
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Ecran { Accueil, Jeu, Pause, Fin }
/// où en est la commande
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Ph { Rien, Arrive, Cuisine, Mange, Fache, Pause, Fin }
/// la main du joueur : sur la page, en points, et sur la table
#[derive(Clone, Copy, Default, Debug)] pub struct Doigt { pub bas: bool, pub souris: bool, pub geste: bool, pub x: f64, pub z: f64, pub x0: f64, pub z0: f64, pub vx: f64, pub vz: f64, pub dx: f64, pub dz: f64, pub px: f64, pub py: f64, px0: f64, py0: f64, pub long: f64, pub trajet: f64, tm: f64, /// rangs des derniers événements : appui, mouvement
    pub apres: u64, pub bouge_a: u64 }
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Touche { G, D, H, B }
#[derive(Clone, Copy, Debug)] pub struct Jauge { pub v: f64, pub bien: [f64; 2], pub parfait: [f64; 2], pub loin: bool }
/// une partie en cours
#[derive(Clone, Debug, Default)] pub struct Score { pub n: usize, pub score: f64, pub vie: i32, pub serie: i32, pub servis: i32, pub fautes: i32, pub bonus: f64 }
struct Cadre { p: V, c: V, f: f64 }
pub struct Partie {
    pub m: Monde, scene: usize, photo: usize, pub c: Cuisine, pub plats: Vec<Plat>, betes: Vec<Bete>, /// matières à cru, et sur le plat
    crus: Vec<N>, cuits: Vec<N>, eclats: Vec<&'static str>, cam: Camera, vise: Option<Cadre>, vue: Vue, peint: bool,
    pub ecran: Ecran, pub ph: Ph, pub s: Score, pub com: Recette, pub pas: Option<usize>, suite: Option<f64>, t: f64, pub reste: f64, tp: f64, np: usize, inactif: f64, tic: f64, tic_: f64, humeur: f64, etoiles: i32, croc: f64, aime: bool, derniers: Vec<usize>, vus: [u32; 10],
    pub support: Option<usize>, pub plat: Option<usize>, ancien: Option<usize>, pub bete: Option<usize>, partants: Vec<usize>, volants: Vec<N>, choc: f64, temps: f64,
    pub g: Etat, pub doigt: Doigt, pub tenues: [bool; 4], pub clavier: bool, rang: u64, jauge: Option<Jauge>, main: Option<[f64; 3]>, touches: bool, fenetre: (f64, f64), pub leger: bool, cliches: Vec<(Cliche, Option<usize>)>, rendre: Vec<usize>, faits: Faits, pub d: De, pub auto: bool, /// part de gestes ratés exprès par le robot
    pub rate: f64 }
fn vers(a: &mut f64, b: f64, k: f64, dt: f64) { *a += (b - *a) * amorti(dt, k); }
pub fn ouvrir(fichier: &[u8], graine: u64, leger: bool, aspect: f64) -> Result<Partie, String> {
    let mut m = Monde::ouvrir(fichier)?; let scene = m.scene("lieu"); let racine = m.scenes[scene].racine; let c = Cuisine::nouvelle(&mut m, De::nouveau(graine ^ 77)); let l = |q: &str| GARNITURES.iter().map(|g| m.n(&format!("{q}.{}", g.0))).collect::<Vec<_>>(); let (crus, cuits) = (l("crus"), l("cuits")); let betes = (0..ESPECES.len()).map(|i| Bete::nouvelle(&m, i)).collect(); let plats = (0..8).map(|_| Plat::nouveau(&mut m, racine)).collect(); let mut cam = m.camera("cam"); cam.aspect = aspect;
    let mut p = Partie { scene, photo: m.scene("photo"), c, plats, betes, crus, cuits, eclats: GARNITURES.iter().map(|g| g.2).collect(), cam, vise: None, vue: Vue::Accueil, peint: false, ecran: Ecran::Accueil, ph: Ph::Rien, s: Score::default(), com: Recette::default(), pas: None, suite: None, t: 0., reste: 0., tp: 0., np: 0, inactif: 0., tic: 6., tic_: 0., humeur: 0., etoiles: 0, croc: 0., aime: false, derniers: vec![], vus: [0; 10], support: None, plat: None, ancien: None, bete: None, partants: vec![], volants: vec![], choc: 0., temps: 0., g: Etat::default(), doigt: Doigt::default(), tenues: [false; 4], clavier: false, rang: 0, jauge: None, main: None, touches: false, fenetre: if aspect < 1. { (390., 844.) } else { (1280., 800.) }, leger, cliches: vec![], rendre: vec![], faits: Faits::default(), d: De::nouveau(graine), auto: false, rate: 0., m };
    p.vitrine(); p.animer(0.); Ok(p)
}
impl Partie {
    /* ── Réserves ── */
    fn neuf(&mut self, pizza: bool, sauce: &str, racine: N) -> usize { let i = self.plats.iter().position(|p| p.libre).expect("plus de plat libre"); self.plats[i].servir(&mut self.m, racine, pizza, sauce); i }
    fn jeter(&mut self, i: usize) { let g = self.plats[i].g; self.cliches.retain(|c| c.0.objet != g); self.c.quitter(&mut self.m, g); self.plats[i].ranger(&mut self.m, self.c.racine); }
    fn dresser(&mut self) { let r = self.c.racine; let (p, s) = (self.com.pizza, self.com.sauce.unwrap_or("#000000")); let i = self.neuf(p, s, r); let h = self.y(); self.m[self.plats[i].g].p = V(0., h, 0.); self.plat = Some(i); }
    pub fn p(&mut self) -> &mut Plat { &mut self.plats[self.plat.expect("pas de plat")] } fn gp(&self) -> N { self.plats[self.plat.expect("pas de plat")].g }
    pub fn b(&mut self) -> &mut Bete { &mut self.betes[self.bete.expect("personne au comptoir")] }
    fn arriver(&mut self, i: usize) { self.betes[i].venir(&mut self.m, &mut self.d); self.bete = Some(i); }
    fn partie(&mut self, i: usize) { self.betes[i].la = false; if let Some(c) = self.betes[i].chapeau.take() { self.jeter(c); } self.m[self.betes[i].g].vu = false; }
    pub fn retirer(&mut self, n: N) { if let Some(k) = self.volants.iter().position(|v| *v == n) { self.volants.swap_remove(k); self.m.oter(n); } }
    /// la hauteur du support : là où se pose le plat
    pub fn y(&self) -> f64 { self.support.map_or(0., |s| HAUT[s]) }
    /* ── Ce que les gestes peuvent demander ── */
    pub fn son(&mut self, nom: &str) { self.faits.dire_mot("son", &[nom], &[]); } pub fn son_de(&mut self, nom: &str, v: f64) { self.faits.dire_mot("son", &[nom], &[v]); }
    pub fn dire(&mut self, hum: &str) { let v = self.b().voix; self.faits.dire_mot("voix", &[hum], &[v]); }
    pub fn agir(&mut self) { self.inactif = 0.; } pub fn secouer(&mut self, v: f64) { self.choc = self.choc.max(v); } pub fn faute(&mut self, n: i32) { self.s.fautes += n; } pub fn mine(&mut self, h: Hum, t: f64) { self.b().hum = h; if t > 0. { self.humeur = t; } } pub fn rate(&mut self) -> bool { let r = self.rate; r > 0. && self.d.un() < r }
    pub fn parfait(&mut self, x: f64) { self.s.bonus += 5.; self.son("parfait"); let h = self.y() + 0.3; self.c.etincelles(x, h, 0., 20, "#ffd75a"); self.c.etincelles(x, h, 0., 8, "#ff9ec4"); }
    pub fn fini(&mut self, d: f64) { if self.suite.is_none() { self.suite = Some(d); self.jauge = None; } }
    pub fn jauger(&mut self, v: f64, bien: [f64; 2], parfait: [f64; 2], loin: bool) { self.jauge = Some(Jauge { v: b01(v), bien, parfait, loin }); } pub fn sans_jauge(&mut self) { self.jauge = None; }
    pub fn viser(&mut self, x: Option<f64>, k: f64) { let h = self.y(); self.c.viser(&mut self.m, x, h, k); }
    pub fn voir(&mut self, v: Vue) { self.vue = v; }
    pub fn eclat(&self, k: usize) -> &'static str { self.eclats[k] }
    pub fn objet(&mut self, k: usize, p: V) -> N { let n = self.m.cloner(self.crus[k], self.c.racine).0; let q = &mut self.m[n]; (q.p, q.r, q.vu) = (p, V(0., 0., 0.), true); self.volants.push(n); n }
    pub fn poser(&mut self, k: usize, l: [f64; 2], ry: f64) { let i = self.plat.unwrap(); self.plats[i].pose(&mut self.m, self.cuits[k], l, ry, 0.2); }
    pub fn dresser_bols(&mut self) {
        let l = self.com.bols.clone(); let n = l.len(); let d = self.cam.aspect < 1.; let e = if d { (3.75 / n as f64).min(0.98) } else { 1.02 };
        for i in 0..self.c.bols.len() { self.c.vider(&mut self.m, i); self.c.bols[i].ferme = i >= n; if i >= n { continue; } let g = self.c.bols[i].g; self.m[g].vu = true; self.m[g].p = V((i as f64 - (n as f64 - 1.) / 2.) * e, 0., if d { 2.2 } else { 2.12 }); self.c.bols[i].but = if d { (e / 0.92).min(1.) } else { 1.06 };
            let r = self.m.forme_de(self.crus[l[i]]).sphere.map_or(0.3, |s| s.1); let k = (0.34 / r).min(1.); let gros = r > 0.33; for j in 0..if gros { 1 } else { 3 } { let j = j as f64; let a = j * 2.1 + 0.4; let q = if gros { 0. } else { 0.14 }; let h = 0.22 + j * 0.055; let ry = j * 2. + self.d.entre(-0.3, 0.3); let o = self.m.cloner(self.crus[l[i]], g).0; let x = &mut self.m[o]; (x.p, x.r, x.vu) = (V(cos(a) * q, h, sin(a) * q), V(if j > 0. { 0.25 } else { 0.1 }, ry, 0.), true); x.taille(k * if gros { 1.12 } else { 1. }); self.c.bols[i].dedans.push((o, h)); } }
    }
    /// le bol sous le doigt
    pub fn bol_sous(&self) -> Option<usize> { let (l, h) = self.fenetre; let mut mieux = (f64::MAX, None); for (i, b) in self.c.bols.iter().enumerate() { if b.ferme || !self.m[b.g].vu { continue; } let q = self.m[b.g].p; let p = self.cam.projeter(V(q.0, 0.25, q.2)); let e = libm::hypot((p.0 + 1.) / 2. * l - self.doigt.px, (1. - p.1) / 2. * h - self.doigt.py); if e < mieux.0 { mieux = (e, Some(i)); } } mieux.1.filter(|_| mieux.0 < (l.min(h) * 0.13).max(58.)) }
    pub fn compter(&mut self, k: usize, n: usize) { self.faits.dire_mot("compte", &[GARNITURES[k].0], &[n as f64]); }
    pub fn assiette(&mut self) { if self.support == Some(ASSIETTE) { return; } self.support = Some(ASSIETTE); self.m[self.c.supports[ASSIETTE]].p = V(0., HAUT[ASSIETTE], 0.); }
    /// raté : le plat atterrit sur la tête du gourmand, et un autre arrive
    pub fn chapeauter(&mut self) { let v = self.plat.take().unwrap(); let i = self.bete.unwrap(); if let Some(c) = self.betes[i].chapeau.replace(v) { self.jeter(c); } let (tete, haut) = (self.betes[i].tete, self.betes[i].haut); let g = self.plats[v].g; self.c.quitter(&mut self.m, g); self.m.donner(g, tete); let q = &mut self.m[g]; q.p = V(0., haut + 0.13, -0.02); q.r = V(0.12, 0.4, -0.1); q.taille(0.92); self.plats[v].pli = V(-0.36, 0.03, 1.); self.mine(Hum::Surpris, 1.); self.dire("surpris"); self.dresser(); let e = if self.com.pizza { 0.6 } else { 1. }; self.etaler(e); self.p().dessous = 0.6; let g = self.gp(); self.m[g].taille(0.001); }
    pub fn etaler(&mut self, v: f64) { let i = self.plat.unwrap(); self.plats[i].etale(&mut self.m, v); } pub fn modeler(&mut self) { let i = self.plat.unwrap(); self.plats[i].modele(&mut self.m); }
    pub fn geste(&self) -> Option<Geste> { if self.ph == Ph::Cuisine { self.pas.and_then(|i| self.com.pas.get(i).copied()) } else { None } } fn libre(&self) -> bool { self.ecran == Ecran::Jeu && self.suite.is_none() && self.geste().is_some() }
    /* ── Accueil ── */
    fn vitrine(&mut self) {
        self.menage(); self.com = Recette { pizza: true, sauce: Some(TOMATE), ..Default::default() }; self.support = Some(PLANCHE); for (i, s) in self.c.supports.into_iter().enumerate() { self.m[s].taille(if i == PLANCHE { 1. } else { 0.001 }); } self.dresser(); let l = [("tomate", 5), ("olive", 5), ("basilic", 4), ("champignon", 3)].map(|(k, n)| (self.cuits[garniture(k)], n)); let i = self.plat.unwrap(); self.plats[i].garnir(&mut self.m, &mut self.d, &l, true, 0.92);
        let b = tire(&mut self.d, &[0, 5, 4, 8]); self.arriver(b); let b = self.b(); b.but = -0.15; b.y = -0.15; b.saut = 0.;
    }
    fn menage(&mut self) { for (_, p) in std::mem::take(&mut self.cliches) { if let Some(p) = p { self.jeter(p); } } for p in std::mem::take(&mut self.rendre) { self.jeter(p); } if let Some(p) = self.plat.take() { self.jeter(p); } if let Some(p) = self.ancien.take() { self.jeter(p); } if let Some(b) = self.bete.take() { self.partie(b); } for b in std::mem::take(&mut self.partants) { self.partie(b); } for n in std::mem::take(&mut self.volants) { self.m.oter(n); } self.c.vide_fils(&mut self.m); self.c.range(); self.c.ranger_bols(); self.jauge = None; self.viser(None, 0.); self.g = Etat::default(); }
    /* ── Déroulement ── */
    pub fn commencer(&mut self) { self.menage(); self.s = Score { vie: COEURS, ..Default::default() }; self.humeur = 0.; self.inactif = 0.; self.ph = Ph::Rien; self.derniers.clear(); self.vus = [0; 10]; self.pas = None; self.suite = None; self.tenues = [false; 4]; self.doigt.bas = false; self.ecran = Ecran::Jeu; self.commander(); }
    pub fn pause(&mut self, oui: bool) { match (oui, self.ecran) { (true, Ecran::Jeu) => { self.lacher(false); self.tenues = [false; 4]; self.doigt.bas = false; self.ecran = Ecran::Pause; } (false, Ecran::Pause) => self.ecran = Ecran::Jeu, _ => {} } }
    fn commander(&mut self) {
        if let Some(p) = self.plat.take() { self.jeter(p); } self.c.vide_fils(&mut self.m); let c = recette(self.s.n, &mut self.d); self.support = Some(if c.pizza { PLANCHE } else { POELE }); let s = self.support.unwrap(); let q = &mut self.m[self.c.supports[s]]; q.p = V(0., HAUT[s], 0.); q.r = V(0., 0., 0.); self.c.bruler(&mut self.m, 0.); self.com = c.clone();
        let mots: Vec<&str> = c.liste.iter().map(|q| GARNITURES[q.0].0).collect(); let mut n: Vec<f64> = c.liste.iter().map(|q| q.1 as f64).collect(); n.push(self.s.n as f64); self.faits.dire_mot("commande", &mots, &n);
        // la photo du plat commandé
        while let Some(k) = self.cliches.iter().position(|c| c.0.nom == "commande") { let (_, p) = self.cliches.remove(k); if let Some(p) = p { self.jeter(p); } } let r = self.c.racine; let i = self.neuf(c.pizza, c.sauce.unwrap_or("#000000"), r); let l: Vec<(N, usize)> = c.liste.iter().map(|q| (self.cuits[q.0], q.1)).collect(); self.plats[i].garnir(&mut self.m, &mut self.d, &l, c.sauce.is_some(), 0.8); if c.sucre { for _ in 0..40 { let (x, z) = (self.d.entre(-1., 1.), self.d.entre(-1., 1.)); self.plats[i].peins(POUDRE, x, z, 0.3, 0.2); } } if c.creme { let q = self.plats[i].chantilly(&mut self.m); self.m[q].e = V(1.1, 0.9, 1.1); self.m[q].p.1 = 0.05; } let g = self.plats[i].g; self.m[g].vu = false; self.photographier("commande", g, 264, 1.42, 0.05, 0.98, Some(i));
        let l: Vec<usize> = (0..ESPECES.len()).filter(|i| !self.derniers.contains(i) && !self.betes[*i].la).collect(); let b = tire(&mut self.d, &l); self.derniers.push(b); if self.derniers.len() > 5 { self.derniers.remove(0); } self.arriver(b); self.ph = Ph::Arrive; self.t = 0.; self.reste = c.temps; self.s.fautes = 0; self.s.bonus = 0.; self.pas = None; self.suite = None; self.tic = 6.; self.tic_ = 0.;
    }
    /// une photo de ce plat, pour la page ; `rayon`, `y`, `hausse` : ce qu'on cadre et d'où
    #[allow(clippy::too_many_arguments)] fn photographier(&mut self, nom: &str, objet: N, n: u32, rayon: f64, y: f64, hausse: f64, a_moi: Option<usize>) { let mut c = self.m.camera("photo"); let d = rayon / sin(14. * PI / 180.); c.p = V(0., y + sin(hausse) * d, cos(hausse) * d); c.vers(V(0., y, 0.)); c.fov = 28.; c.aspect = 1.; self.cliches.push((Cliche { nom: nom.into(), objet, scene: self.photo, camera: c, n }, a_moi)); }
    fn etape(&mut self, i: usize) { self.pas = Some(i); self.suite = None; self.tp = 0.; self.np = 0; self.inactif = 0.; self.doigt.geste = false; if self.plat.is_none() { self.dresser(); } self.vue = Vue::Table; let g = self.com.pas[i]; self.debut(g); self.vus[g.rang()] += 1; self.faits.dire("geste", &[g.rang() as f64]); }
    /// le plat est devant l'animal
    fn juger(&mut self) {
        let e = (3 - self.s.fautes).clamp(0, 3); self.ph = Ph::Mange; self.t = 0.; self.etoiles = e; self.b().hum = Hum::Attend; self.croc = 0.; self.aime = false; self.c.range(); self.faits.dire("bulle", &[0.]); let g = self.gp(); self.photographier("menu", g, 172, 1.45, 0.06, 0.9, None);
        if e > 0 { self.s.servis += 1; let pts = e as f64 * 10. + (10. * b01(self.reste / self.com.temps)).round() + self.s.bonus; self.s.serie = if e == 3 { self.s.serie + 1 } else { 0 }; let k = (self.s.serie - 1).clamp(0, 4) as f64 * 5.; self.s.score += pts + k; self.faits.dire("etoiles", &[e as f64, pts + k]); if self.s.serie > 0 && self.s.serie % 4 == 0 && self.s.vie < COEURS { self.s.vie += 1; } }
        else { self.s.serie = 0; self.s.vie -= 1; self.b().hum = Hum::Beurk; self.son("beurk"); self.faits.dire("etoiles", &[0., 0.]); }
    }
    /// trop tard : l'animal s'impatiente et s'en va
    fn trop(&mut self) { self.s.serie = 0; self.s.vie -= 1; self.ph = Ph::Fache; self.t = 0.; let b = self.b(); b.hum = Hum::Fache; b.saut = 0.7; self.dire("fache"); self.faits.dire("bulle", &[0.]); self.c.range(); self.c.ranger_bols(); self.jauge = None; self.viser(None, 0.); for n in std::mem::take(&mut self.volants) { self.m.oter(n); } self.g.vol.clear(); self.g.prise = None; self.secouer(0.15); self.faits.dire("coeur", &[]); }
    fn partir(&mut self) { if let Some(i) = self.bete { self.betes[i].but = -3.6; self.partants.push(i); } if let Some(p) = self.plat.take() { if let Some(a) = self.ancien.replace(p) { self.jeter(a); } } self.t = 0.; if self.s.vie <= 0 { self.ph = Ph::Fin; return; } self.s.n += 1; self.ph = Ph::Pause; }
    fn finir(&mut self) { self.ecran = Ecran::Fin; self.ph = Ph::Rien; self.faits.dire("fin", &[self.s.score, self.s.servis as f64]); self.support = None; let l: Vec<usize> = (0..ESPECES.len()).filter(|i| !self.betes[*i].la).collect(); let b = tire(&mut self.d, &l); self.arriver(b); let b = self.b(); b.saut = 1.; b.hum = Hum::Content; b.regard = V(0., 1.4, 0.); }
    fn regler(&mut self, dt: f64) {
        self.t += dt; if self.humeur > 0. { self.humeur -= dt; if self.humeur <= 0. && self.bete.is_some() { self.b().hum = Hum::Attend; } }
        match self.ph {
            Ph::Arrive => { if self.t > 0.35 && self.tic_ == 0. { self.tic_ = 1.; self.faits.dire("bulle", &[1.]); self.dire("salut"); } if self.t > 0.75 { self.ph = Ph::Cuisine; self.etape(0); } }
            Ph::Cuisine => {
                let i = self.pas.unwrap(); let k = self.com.pas[i]; self.tp += dt; self.np += 1; self.inactif += dt; if k != Geste::Sert || self.reste > 1. { self.reste -= dt; } let f = self.reste / self.com.temps; if f < 0.25 && self.reste < self.tic { self.tic = self.reste - 0.5; self.son("tic"); } if self.humeur <= 0. { self.b().hum = if f < 0.25 { Hum::Presse } else { Hum::Attend }; }
                if self.suite.is_none() || self.suite.is_some_and(|s| s > 0.) && matches!(k, Geste::Saute(_)) { self.maj(k, dt); } if let Some(s) = &mut self.suite { *s -= dt; if *s <= 0. { if i + 1 >= self.com.pas.len() { return self.juger(); } self.etape(i + 1); } } if self.reste <= 0. { self.trop(); }
            }
            Ph::Mange => {
                self.vue = Vue::Table; let t = self.t; let g = self.gp(); if self.etoiles > 0 {
                    let k = b01((t - 0.3) / 1.05); self.p().mange = if k > 0. { k } else { -1. }; if k > 0.5 { if let Some(c) = self.p().creme { let f = exp(-dt * 13.4); self.m[c].e = self.m[c].e * f; } }
                    if k > 0. && k < 1. { self.b().mach = 0.2; if t > self.croc { self.croc = t + 0.15; self.son("croque"); let x = self.d.entre(-0.5, 0.5); let s = self.com.sauce.unwrap_or("#ffb45e"); let c = tire(&mut self.d, &["#ffce7a", s, "#fff0c8"]); self.c.gicle(&mut self.m, x, 0.4, -2.4, 3, c, 0.7); } }
                    if k >= 1. && !self.aime { self.aime = true; let e = self.etoiles; let b = self.b(); b.hum = if e > 1 { Hum::Content } else { Hum::Attend }; b.saut = if e > 2 { 1.1 } else { 0.5 }; self.dire("content"); if e > 1 { for _ in 0..12 { let (x, y) = (self.d.entre(-1., 1.), self.d.entre(1.6, 2.8)); let c = tire(&mut self.d, &["#ff8ab8", "#ffd75a", "#8ff0e0"]); self.c.etincelles(x, y, -3.2, 2, c); } } } if t > 2.05 { self.partir(); }
                } else { if t > 0.5 { let q = &mut self.m[g]; q.p.1 += dt * 7.; q.p.0 += dt * 9.; q.r.2 -= dt * 9.; } if t > 1.4 { self.partir(); } }
            }
            Ph::Fache => { if self.plat.is_some() && self.t > 0.2 { let g = self.gp(); let q = &mut self.m[g]; q.p.1 -= dt * 2.; q.e = q.e * exp(-dt * 7.); } if self.t > 1.1 { self.partir(); } }
            Ph::Pause => if self.t > 0.3 { self.commander(); }, Ph::Fin => if self.t > 0.7 { self.finir(); }, Ph::Rien => {}
        }
    }
    fn animer(&mut self, dt: f64) {
        self.temps += dt; let t = self.temps; let jeu = self.ecran == Ecran::Jeu; if !jeu { self.vue = if self.ecran == Ecran::Accueil { Vue::Accueil } else { Vue::Table }; } let k = if self.ph == Ph::Cuisine { self.geste() } else { None };
        // les supports apparaissent et s'effacent
        for (i, n) in self.c.supports.into_iter().enumerate() { let ici = self.support == Some(i); let q = &mut self.m[n]; let mut e = q.e.0; vers(&mut e, if ici { 1. } else { 0.001 }, if ici { 14. } else { 18. }, dt); q.taille(e); q.vu = e > 0.02; if ici && !matches!(k, Some(Geste::Saute(_) | Geste::Sert)) && self.ph != Ph::Mange { q.p = V(0., HAUT[i], 0.); } } let (vu, e) = { let q = &self.m[self.c.supports[POELE]]; (q.vu, q.e.0) }; let q = &mut self.m[self.c.rechaud]; q.vu = vu; q.taille(e.max(0.001));
        for b in &self.c.bols { let q = &mut self.m[b.g]; let mut e = q.e.0; vers(&mut e, if b.ferme { 0.001 } else { b.but }, 13., dt); q.taille(e); q.vu = e > 0.02 || !b.ferme; }
        if let Some(i) = self.plat { self.plats[i].vivre(&mut self.m, dt); let h = self.y(); let g = self.plats[i].g; if jeu && k.is_some() && !matches!(k, Some(Geste::Saute(_) | Geste::Four | Geste::Sert)) { self.m[g].p = V(0., h, 0.); } let accueil = self.ecran == Ecran::Accueil; if accueil && self.d.un() < dt * 9. { self.c.vapeur(0., 0.35, 0.1, 1, 1.2); } let p = &self.plats[i]; let (brule, fonte) = (if accueil { 0.5 } else if p.pizza { p.cuit } else { 0. }, p.fonte); self.c.bruler(&mut self.m, brule); self.c.vivre_fils(&mut self.m, dt, fonte); if jeu && !self.com.pizza && self.support == Some(POELE) && self.d.un() < dt * 22. { self.son_de("gresille", 1.); } }
        for l in [self.ancien, self.bete.and_then(|b| self.betes[b].chapeau)].into_iter().flatten() { self.plats[l].vivre(&mut self.m, dt); }
        if let Some(i) = self.bete { if self.ecran == Ecran::Accueil { let b = &mut self.betes[i]; b.regard = V(sin(t * 0.6) * 0.8, 0.3, 0.); b.hum = if t % 7. > 5. { Hum::Content } else { Hum::Attend }; } self.betes[i].vivre(&mut self.m, &mut self.d, dt); }
        for i in self.partants.clone() { if Some(i) == self.bete { continue; } self.betes[i].vivre(&mut self.m, &mut self.d, dt); if self.betes[i].y < -3.4 { self.partie(i); self.partants.retain(|p| *p != i); } }
        if let Some(i) = self.ancien { let q = &mut self.m[self.plats[i].g]; q.e = q.e * exp(-dt * 16.); if q.e.0 < 0.02 { self.jeter(i); self.ancien = None; } }
        self.c.bouger(&mut self.m, dt); self.c.vivre(&mut self.m, dt); let b = self.bete.map(|i| { let b = &self.betes[i]; (b.x, b.y, b.teinte) }); self.c.refleter(&mut self.m, b, self.support.is_some()); for p in &mut self.plats { p.montrer(&mut self.m); }
        let (p, c, f) = vue(self.vue, self.cam.aspect); let q = self.vise.get_or_insert(Cadre { p, c, f }); let a = amorti(dt, match self.vue { Vue::Haut => 7., Vue::Four => 6.5, _ => 5. }); q.p = q.p.vers(p, a); q.c = q.c.vers(c, a); q.f += (f - q.f) * a; self.choc = (self.choc - dt).max(0.); let ch = self.choc * 0.22; self.cam.p = q.p + V(sin(t * 0.35) * 0.07 + sin(t * 61.) * ch, cos(t * 53.) * ch, 0.); self.cam.fov = q.f; let c = q.c; self.cam.vers(c); if jeu { self.guider(); }
    }
    /// la main qui montre le geste, et les touches
    fn guider(&mut self) { let k = self.geste(); let vus = k.map_or(9, |g| self.vus[g.rang()]); let voir = k.is_some() && self.suite.is_none() && !self.doigt.bas && !self.tenues.contains(&true) && self.tp > 0.45 && self.inactif > if vus < 3 { 0.5 } else { 2.6 }; self.main = if voir && (!self.clavier || self.leger) { self.montrer(k.unwrap(), self.inactif).map(|m| { let p = self.cam.projeter(V(m[0], self.y() + 0.1 + m[1], m[2])); [p.0, p.1, m[3]] }) } else { None }; self.touches = k.is_some() && (vus < 3 || self.inactif > 2.5); }
    /* ── La main du joueur ── */
    pub fn fenetre(&mut self, l: f64, h: f64) { if l > 0. && h > 0. { self.fenetre = (l, h); } } pub fn densite(&mut self, r: f64) { self.c.points = self.fenetre.1 * r; }
    fn situer(&mut self, px: f64, py: f64) { let (l, h) = self.fenetre; let d = self.cam.rayon(px / l * 2. - 1., 1. - py / h * 2.); let y = self.y() + 0.08; self.doigt.px = px; self.doigt.py = py; let k = (y - self.cam.p.1) / d.1; if k > 0. && k.is_finite() { let p = self.cam.p + d * k; self.doigt.x = borne(p.0, -9., 12.); self.doigt.z = borne(p.2, -9., 6.); } }
    /// `t` : l'heure du geste, en secondes
    pub fn poser_doigt(&mut self, px: f64, py: f64, souris: bool, t: f64) { if self.ecran != Ecran::Jeu { return; } if self.doigt.bas { self.lacher(true); } self.clavier = false; self.situer(px, py); self.rang += 1; let d = self.doigt; self.doigt = Doigt { bas: true, souris, x0: d.x, z0: d.z, x: d.x, z: d.z, px, py, px0: px, py0: py, tm: t, apres: self.rang, bouge_a: d.bouge_a, ..Default::default() }; self.appuyer(true); }
    pub fn glisser_doigt(&mut self, px: f64, py: f64, souris: bool, t: f64) {
        if self.ecran != Ecran::Jeu { return; } let a = self.doigt; self.situer(px, py); let d = &mut self.doigt; d.souris = souris; if libm::hypot(px - a.px, py - a.py) > 1. { self.rang += 1; d.bouge_a = self.rang; } d.dx = d.x - a.x; d.dz = d.z - a.z; d.trajet = libm::hypot(d.dx, d.dz); let dt = (t - d.tm).max(0.004); let k = (dt * 22.).min(1.); d.tm = t; d.vx += (d.dx / dt - d.vx) * k; d.vz += (d.dz / dt - d.vz) * k; if !d.bas { return; }
        let (lx, ly) = (px - d.px0, py - d.py0); let l = libm::hypot(lx, ly); d.long = d.long.max(l); if !self.libre() { return; } let g = self.geste().unwrap(); self.bouger(g); if !self.doigt.geste && l > 44. { self.doigt.geste = true; self.glisser(g, if lx.abs() > ly.abs() { if lx > 0. { Touche::D } else { Touche::G } } else if ly > 0. { Touche::B } else { Touche::H }); }
    }
    /// `net` : le doigt s'est levé de lui-même
    pub fn lever_doigt(&mut self, net: bool, t: f64) { if !self.doigt.bas { return; } self.doigt.bas = false; if self.ecran != Ecran::Jeu { return; } if t - self.doigt.tm > 0.09 { self.doigt.vx = 0.; self.doigt.vz = 0.; } self.lacher(true); if net && self.doigt.long < 14. && self.libre() { let g = self.geste().unwrap(); self.taper(g); } }
    pub fn oublier(&mut self) { if self.doigt.bas { self.doigt.bas = false; self.lacher(true); } self.tenues = [false; 4]; }
    /// une flèche
    pub fn fleche(&mut self, c: Touche, bas: bool) { if !bas { self.tenues[c as usize] = false; return; } self.clavier = true; self.tenues[c as usize] = true; self.presser(c); }
    pub fn presser(&mut self, c: Touche) { if self.libre() { let g = self.geste().unwrap(); self.toucher(g, c); } }
    /// la barre d'espace
    pub fn espace(&mut self, bas: bool) { if bas { self.appuyer(false); } else { self.lacher(false); } }
    fn appuyer(&mut self, doigt: bool) { if self.libre() { let g = self.geste().unwrap(); self.appui(g, doigt); } }
    fn lacher(&mut self, doigt: bool) { if self.ecran == Ecran::Jeu { if let Some(g) = self.geste() { self.lache(g, doigt); } } }
}
impl Regles for Partie {
    fn avancer(&mut self, dt: f64, _: u32, aspect: f64) { self.cam.aspect = aspect; for p in std::mem::take(&mut self.rendre) { self.jeter(p); } if self.ecran == Ecran::Pause || dt <= 0. { return; } if self.auto { self.tenues = [false; 4]; if self.libre() && self.tp > 0.2 { let g = self.geste().unwrap(); self.robot(g); } } if self.ecran == Ecran::Jeu { self.regler(dt); } self.animer(dt); if self.auto { self.tenues = [false; 4]; } }
    fn monde(&mut self) -> &mut Monde { &mut self.m }
    fn image(&self) -> Image { Image::nue(&self.m, self.scene, self.cam, 0.92, self.temps) }
    /// le ciel et le comptoir sont peints par la carte graphique, une fois, à la première image
    fn avant(&mut self) -> Vec<Vers> { if self.peint { return vec![]; } self.peint = true; let camera = Camera { p: V(0., 0., 0.), q: [0., 0., 0., 1.], fov: 50., aspect: 1., pres: 0., loin: 1., zoom: 1., cadre: Some([-1., 1., 1., -1.]), decale: [0.; 2] }; ["paysage", "dalle"].iter().enumerate().map(|(i, n)| Vers { image: self.m.textures["peints"][i], scene: self.m.scene(n), camera, garder: false, vide: [0.; 4], plat: i == 1, cadre: None, ciseaux: None }).collect() }
    fn photos(&mut self) -> Vec<Cliche> { std::mem::take(&mut self.cliches).into_iter().map(|(c, p)| { self.rendre.extend(p); c }).collect() }
    fn photographies(&self) -> Vec<N> { vec![self.plats[0].g, self.cuits[0], self.m.n("creme"), self.m.n("fil")] }
    fn faits(&mut self) -> String { self.faits.json() }
    fn tableau(&self) -> Vec<f64> {
        let oui = |b: bool| if b { 1. } else { 0. }; let j = self.jauge.filter(|_| self.ecran == Ecran::Jeu); let ou = j.map(|j| self.cam.projeter(if j.loin { V(FOUR.0 + 1.5, 0.8, 0.3) } else { V(1.85, 1., 0.2) })).unwrap_or_default(); let z = j.unwrap_or(Jauge { v: 0., bien: [0.; 2], parfait: [0.; 2], loin: false }); let m = self.main.unwrap_or_default(); let f = if self.com.temps > 0. { b01(self.reste / self.com.temps) } else { 1. };
        vec![self.s.score, self.s.vie as f64, self.s.servis as f64, self.s.n as f64, f, oui(self.ph != Ph::Arrive), oui(self.ph == Ph::Cuisine && f < 0.25), oui(j.is_some()), z.v, z.bien[0], z.bien[1], z.parfait[0], z.parfait[1], ou.0, ou.1, oui(self.main.is_some()), m[0], m[1], m[2], oui(self.touches), self.reste, self.com.temps, self.s.fautes as f64, self.geste().map_or(-1., |g| g.rang() as f64), self.ph as usize as f64, self.tp, self.pas.map_or(-1., |i| i as f64), self.bete.map_or(-1., |i| i as f64)]
    }
}
#[cfg(test)] mod essais;
