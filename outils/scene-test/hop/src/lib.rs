//! Hop : une gerboise court, saute et rebondit à travers cinq mondes. La physique est dans `physique.rs`, les mondes dans `mondes.rs` ; ici, le déroulement, les effets, la caméra et la lumière.
//! Le décor vient du relevé (`games/hop/rust/`) : ce que les mondes partagent, puis un fichier par monde, joint quand on l'ouvre. Textes et sons sont à la page.
pub mod decor; pub mod etincelles; pub mod gerboise; pub mod mondes; pub mod physique; #[cfg(target_arch = "wasm32")] pub mod web;
use crate::mondes::Sorte; use decor::*; use etincelles::*; use gerboise::*; use libm::{exp, sin, tan}; use mondes::*; use physique::*; use std::f64::consts::PI; use vivant::*;
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Ecran { Accueil, Jeu, Pause, Fin }
/// ce que la page dit être appuyé, une touche par bit
pub const GAUCHE: u32 = 1; pub const DROITE: u32 = 2; pub const BAS: u32 = 4; pub const SAUT: u32 = 8;
const CHAMPIS: [&str; 5] = ["#ff4f9a", "#5f7fff", "#8f6fff", "#ff5fd0", "#8f5fff"]; const POUSS: [&str; 5] = ["#fff6d8", "#ffe6ea", "#ffffff", "#9fe8e0", "#fff1dc"]; const JAUNE: [&str; 3] = ["#ffd23f", "#fff3b0", "#ffffff"]; const FEUX: [&str; 5] = ["#ff6f8f", "#ffd86b", "#6fe0ff", "#b48fff", "#8ff0a0"];
struct Lampes { ciel: N, soleil: N, soleil_vise: N, contre: N, contre_vise: N, lampe: N, rel: Vec<N>, voute: N, ombre: N, om: R, t: R, h: R, haut: R, bas: R, sol: R, nuit: R, astre: R, nuages: R, aurore: R, noir: R }
/// une manche : ce qui repart de zéro à chaque « Jouer »
#[derive(Default)] struct Manche { serie: usize, t_serie: f64, chutes: u32, fete: f64, mort: f64, cy: f64, av: f64, arret: f64, pas: f64, plouf: bool, secousse: f64, vise: Option<(f64, f64)>, cam: Option<[f64; 3]> }
/// le joueur automatique : les gestes trouvés par l'explorateur
struct Robot { plan: Vec<u8>, k: usize }
pub struct Partie { m: Monde, scene: usize, l: Lampes, h: Gerboise, fx: Etincelles, i: usize, pub c: Monde2D, d: Option<Decor>, pub j: Joueur, pub pris: Vec<bool>, ev: Vec<Ev>, deja: u32, g: Manche, reste: f64, x0: f64, y0: f64, touches: u32, pub ecran: Ecran, t: f64, cam: Camera, net: f64, leger: bool, de: De, robot: Option<Robot>, faits: Faits }
pub fn ouvrir(fichier: &[u8], graine: u64, leger: bool, aspect: f64) -> Result<Partie, String> {
    let mut m = Monde::ouvrir(fichier)?; let u = |s: &str| m.partage(s); let vise = |n: N| m[n].lampe.as_ref().unwrap().vise.unwrap(); let (soleil, contre) = (m.n("soleil"), m.n("contre"));
    let l = Lampes { ciel: m.n("hemi"), soleil, soleil_vise: vise(soleil), contre, contre_vise: vise(contre), lampe: m.n("lampe"), rel: m.liste("rel"), voute: m.n("ciel"), ombre: m.n("ombre"), om: u("om"), t: u("U.uT"), h: u("U.uH"), haut: u("U.uHaut"), bas: u("U.uBas"), sol: u("U.uSol"), nuit: u("U.uNuit"), astre: u("U.uAstre"), nuages: u("cu.nuages"), aurore: u("cu.aurore"), noir: u("cu.noir") };
    let (scene, mut cam) = (m.scene("lieu"), m.camera("cam")); cam.aspect = aspect; let (h, fx) = (Gerboise::nouvelle(&mut m, graine), Etincelles::nouvelles(&mut m, graine ^ 3)); let premier = m.lieux.first().map(|l| l.nom.clone()); let c = faire(0); let j = nouveau(&c);
    let mut p = Partie { m, scene, l, h, fx, i: 0, c, d: None, j, pris: vec![], ev: vec![], deja: 0, g: Manche::default(), reste: 0., x0: 0., y0: 0., touches: 0, ecran: Ecran::Accueil, t: 0., cam, net: 20., leger, de: De::nouveau(graine), robot: None, faits: Faits::default() }; if let Some(k) = premier.and_then(|n| MONDES.iter().position(|w| w.0 == n)) { p.monter(k); } Ok(p)
}
impl Partie {
    /// le monde `i`, dont le relevé vient d'être joint : sa lumière, son ciel, sa brume, et la gerboise à son départ
    pub fn monter(&mut self, i: usize) {
        let i = i.min(4); self.i = i; self.c = faire(i); let nom = MONDES[i].0; let d = Decor::trouver(&self.m, nom, &self.c); let racine = self.m.scenes[self.scene].racine; self.m.donner(d.racine, racine); self.d = Some(d); let (a, m, l) = (&AIRS[i], &mut self.m, &self.l);
        // les réglages que ce monde partage avec le reste, trouvés à nouveau
        m.mettre(l.haut, &teinte(a.haut)); m.mettre(l.bas, &teinte(a.bas)); m.mettre(l.sol, &teinte(a.sol)); m.mettre(l.nuit, &[a.nuit]); m.mettre(l.nuages, &[a.nuages]); m.mettre(l.aurore, &[a.aurore]); m.mettre(l.noir, &[a.noir as i32 as f64]); let s = a.astre.unit(); m.mettre(l.astre, &[s.0, s.1, s.2]); if let Some(b) = &mut m.scenes[self.scene].brume { b.0 = melc(teinte(a.bas), teinte(a.haut), if a.noir { 0.4 } else { 0.12 }); }
        { let h = m[l.ciel].lampe.as_mut().unwrap(); h.couleur = melc(teinte(a.haut), [1.; 3], 0.62); h.sol = teinte(a.terre); h.force = a.ciel * 1.25; } { let s = m[l.soleil].lampe.as_mut().unwrap(); s.couleur = teinte(a.sol); s.force = a.force; } { let s = m[l.contre].lampe.as_mut().unwrap(); s.couleur = teinte(a.bas); s.force = if a.noir { 0.25 } else { 0.7 }; }
        self.robot = None; self.deja = 0; self.ecran = Ecran::Accueil; self.remettre(); self.g.cam = None; self.animer(0.001);
    }
    /// avant de rendre le relevé d'un monde : plus rien ne doit le montrer
    pub fn quitter(&mut self) { if let Some(d) = self.d.take() { self.m.detacher(d.racine); } }
    fn remettre(&mut self) { self.j = nouveau(&self.c); self.j.sol = true; self.j.avant_saut = true; self.pris = vec![false; self.c.etoiles.len()]; self.reste = 0.; self.x0 = self.j.x; self.y0 = self.j.y; let cam = self.g.cam; self.g = Manche { cy: self.j.y, cam, ..Default::default() }; self.ev.clear(); let deja = self.deja; if let Some(d) = &mut self.d { d.remettre(deja); } self.robot = None; self.touches = 0; }
    /// les grandes étoiles déjà trouvées dans ce monde, une par bit
    pub fn deja(&mut self, n: u32) { self.deja = n; if let Some(d) = &mut self.d { d.remettre(n); } }
    pub fn commencer(&mut self) { let neuf = self.ecran == Ecran::Fin || self.ecran == Ecran::Pause; self.remettre(); if neuf { self.g.cam = None; } self.ecran = Ecran::Jeu; }
    pub fn pause(&mut self, oui: bool) { match (oui, self.ecran) { (true, Ecran::Jeu) => self.ecran = Ecran::Pause, (false, Ecran::Pause) => { self.ecran = Ecran::Jeu; self.j.avant_saut = true; } _ => {} } }
    /// retour à l'écran d'accueil, avec ce monde
    pub fn accueil(&mut self) { self.remettre(); self.g.cam = None; self.ecran = Ecran::Accueil; }
    /// joue tout seul, du départ à la cloche
    pub fn robot(&mut self) { let r = explorer(&self.c, true, 600_000, 0, &mut vec![false; self.c.etoiles.len()], (0., self.c.l as f64)); self.commencer(); self.j = nouveau(&self.c); self.robot = Some(Robot { plan: r.plan, k: 0 }); }
    /// pose le personnage quelque part
    pub fn va(&mut self, x: f64, y: f64) { let j = &mut self.j; (j.x, j.y, j.vx, j.vy, j.sol, j.pf) = (x, y, 0., 0., false, None); (self.x0, self.y0) = (x, y); self.robot = None; self.g.cam = None; self.g.cy = y; self.g.av = 0.; }
    pub fn etincelles(&self) -> usize { self.fx.vives() } pub fn objets(&self) -> usize { self.m.noeuds.len() }
    pub fn petites(&self) -> (usize, usize) { let l = || self.c.etoiles.iter().zip(&self.pris).filter(|(e, _)| e.grande.is_none()); (l().filter(|(_, p)| **p).count(), l().count()) }
    fn grandes(&self) -> u32 { self.c.etoiles.iter().zip(&self.pris).filter(|(_, p)| **p).filter_map(|(e, _)| e.grande).fold(0, |a, k| a | 1 << k) }

    /* ── Ce que racontent les règles ── */
    fn raconter(&mut self, e: Ev) {
        let (pc, i) = (POUSS[self.i], self.i); let j = self.j; let (fx, h, g, f) = (&mut self.fx, &mut self.h, &mut self.g, &mut self.faits); match e {
            Ev::Saut(x, y) => { f.dire("saut", &[]); h.ecrase(-3.2); fx.poussiere(x, y, 0.8, pc, 6); }
            Ev::Pose(x, v) => { h.ecrase((v * 0.42).min(7.)); if v > 5. { f.dire("pose", &[v]); fx.poussiere(x, j.y, (v * 0.08).min(1.4), pc, if v > 14. { 11 } else { 6 }); } }
            Ev::Boing(k, fort) => { if let Some(d) = &mut self.d { d.rebond(k); } f.dire("boing", &[fort as i32 as f64]); h.ecrase(-6.); h.joie(0.6); if fort { h.tourne(); } let c = self.c.champis[k]; fx.eclats(c.x, c.y + 0.9, &[CHAMPIS[i], "#fff6e6"], 12, 1.1, 0); }
            Ev::Pouic(k, x) => { f.dire("pouic", &[]); h.ecrase(-5.); h.joie(0.5); g.arret = 0.045; fx.eclats(x, self.c.betes[k].y + 0.6, &["#ffffff", "#ffd23f", "#ff8fb8"], 14, 1.2, 1); }
            Ev::Etoile(k) => { g.serie = if g.t_serie > 0. { g.serie + 1 } else { 0 }; g.t_serie = 0.9; f.dire("etoile", &[g.serie as f64]); let e = self.c.etoiles[k]; fx.eclats(e.x, e.y, &JAUNE, 8, 0.8, 1); }
            Ev::Grande(k) => { let e = self.c.etoiles[k]; f.dire("grande", &[e.grande.unwrap_or(0) as f64]); h.joie(1.5); g.arret = 0.09; fx.eclats(e.x, e.y, &["#ff8fd0", "#ffffff", "#ffd23f", "#8fd8ff"], 34, 1.7, 1); }
            Ev::Aie(x, y) => { f.dire("aie", &[]); h.ecrase(5.); g.arret = 0.06; g.secousse = 0.3; fx.eclats(x, y + 0.5, &["#ff5f7f", "#ffffff"], 12, 1.1, 1); }
            Ev::Reprise(k) => { f.dire("reprise", &[]); let r = self.c.reps[k]; fx.eclats(r.0, r.1 + 1.75, &["#ff5f7f", "#ffcf4a", "#4fc8f0", "#7fe07a"], 16, 1., 2); }
            Ev::Lampe(k) => { f.dire("lampe", &[]); let q = self.c.fleurs.iter().find(|q| q.2 == k).unwrap(); fx.eclats(q.0, q.1 + 0.7, &["#fff0b0", "#ff9fe8", "#8ffff0"], 26, 1.4, 0); h.joie(0.8); g.vise = self.c.plates.iter().find(|p| p.k == Sorte::Lum && p.n == k).map(|p| (p.x, 1.5)); }
            Ev::Plouf => { f.dire("plouf", &[]); g.chutes += 1; } Ev::Cloche => { g.fete = 0.001; g.arret = 0.08; if let Some(d) = &mut self.d { d.sonne = 1.6; } f.dire("cloche", &[]); h.tourne(); } Ev::Mur | Ev::Tete => {}
        }
    }
    /* ── Une image de jeu ── */
    fn jouer(&mut self, dt: f64) {
        if self.g.fete > 0. { return self.feter(dt); } let eau = self.d.as_ref().map_or(-9., |d| d.eau); let vent = self.i == 1;
        if matches!(self.j.fin, Fin::Chute | Fin::Aie) { // l'iris se ferme, on repart du dernier moulinet
            let j = &mut self.j; let av = self.g.mort; self.g.mort += dt; j.t += dt; j.vy -= 40. * dt; if j.fin == Fin::Chute { j.y = (j.y + j.vy * dt).max(eau - 2.); if !self.g.plouf && j.y < eau + 0.3 { self.g.plouf = true; self.fx.eclats(j.x, eau + 0.2, if vent { &["#ffffff", "#ffd8e0"] } else { &["#ffffff", "#8fe8f0"] }, 22, 1.7, 0); } } else { j.y += j.vy * dt; j.x += j.vx * dt; }
            if av <= 0.18 && self.g.mort > 0.18 { self.faits.dire("ferme", &[]); } if self.g.mort > 0.62 { reprise(&self.c, &mut self.j); self.j.avant_saut = true; let g = &mut self.g; g.mort = 0.; g.plouf = false; g.cy = self.j.y; g.cam = None; g.av = 0.; self.reste = 0.; self.faits.dire("ouvre", &[]); } self.x0 = self.j.x; self.y0 = self.j.y; return;
        }
        if self.g.arret > 0. { self.g.arret -= dt; return; } self.g.t_serie -= dt; let t = self.touches; let oui = |k: u32| (t & k != 0) as i32 as f64; let mut cmd = Cmd { dir: oui(DROITE) - oui(GAUCHE), saut: t & SAUT != 0, bas: t & BAS != 0 }; self.reste += dt;
        while self.reste >= PAS {
            if let Some(r) = &mut self.robot { let a = r.plan.get(r.k / TENU).copied().unwrap_or(1); r.k += 1; let g = GESTES[a as usize]; cmd = Cmd { dir: g.0, saut: g.1, bas: false }; }
            self.x0 = self.j.x; self.y0 = self.j.y; pas(&self.c, &mut self.j, cmd, &mut self.pris, &mut self.ev); self.reste -= PAS; if !self.ev.is_empty() { for e in std::mem::take(&mut self.ev) { self.raconter(e); } if self.g.fete > 0. || self.j.fin != Fin::Non || self.g.arret > 0. { self.reste = 0.; self.x0 = self.j.x; self.y0 = self.j.y; break; } }
        }
        let j = self.j; if j.sol && j.vx.abs() > 5. { self.g.pas -= dt; if self.g.pas < 0. { self.g.pas = 0.15; self.fx.poussiere(j.x - j.vx.signum() * 0.25, j.y, 0.35, POUSS[self.i], 2); if !j.sur_glace { self.faits.dire("pas", &[]); } } } if self.d.as_mut().map_or(0, |d| d.secrets()) > 0 { self.faits.dire("secret", &[]); }
    }
    /// la cloche a sonné : elle saute de joie sous les confettis
    fn feter(&mut self, dt: f64) {
        let a = self.g.fete; self.g.fete += dt; let f = self.g.fete; let c = self.c.cloche; let j = &mut self.j; j.t += dt; self.x0 = j.x; j.vx *= exp(-dt * 6.); if !j.sol || j.y > c.1 { j.vy -= 42. * dt; j.y += j.vy * dt; if j.y <= c.1 { j.y = c.1; j.vy = 0.; j.sol = true; self.h.ecrase(4.); } } else if f % 0.8 < dt { j.vy = 10.; j.sol = false; if f > 1.4 { self.h.tourne(); } } self.y0 = j.y;
        if (a * 3.) as i32 != (f * 3.) as i32 { self.fx.confettis(c.0, c.1 + 5., if self.leger { 20 } else { 34 }, 7.); if self.i == 4 { self.feu(); } } if f > 3. { self.ecran = Ecran::Fin; let n = self.petites(); self.faits.dire("fin", &[n.0 as f64, n.1 as f64]); }
    }
    fn feu(&mut self) { let d = &mut self.de; let c = FEUX[(d.un() * 5.) as usize % 5]; let p = V(self.j.x + d.entre(-11., 11.), self.j.y + d.entre(7., 14.), -9.); self.fx.bouquet(p, c); }
    fn animer(&mut self, dt: f64) {
        self.t += dt; let t = self.t; let en = self.ecran; let accueil = en == Ecran::Accueil; let joue = en == Ecran::Jeu; let k = |v: f64| amorti(dt, v); let u = if joue && self.g.fete == 0. && self.j.fin == Fin::Non { self.reste / PAS } else { 1. }; let (x, y) = (mel(self.x0, self.j.x, u), mel(self.y0, self.j.y, u));
        if !joue { self.j.t += dt; } if en == Ecran::Fin { if self.i == 4 && self.de.un() < dt * 1.2 { self.feu(); } if self.de.un() < dt * 2. { self.fx.confettis(self.j.x, self.j.y + 6., 8, 7.); } }
        if self.i == 4 && joue && self.g.fete == 0. && self.de.un() < dt * 0.22 { let d = &mut self.de; let c = FEUX[(d.un() * 3.) as usize % 3]; let p = V(self.j.x + d.entre(-12., 12.), self.j.y + d.entre(9., 14.), -24.); self.fx.bouquet(p, c); }
        let j = self.j; let fete = self.g.fete > 0. || en == Ecran::Fin; self.h.anime(&mut self.m, dt, t, &Allure { x, y, vx: if accueil { 0. } else { j.vx }, vy: j.vy, sol: j.sol, dir: j.dir, inv: j.inv, pente: if j.sol { j.pente * j.dir } else { 0. }, vent: j.vent, porte: j.porte > 0.5, cache: self.g.plouf, fete, face: accueil.then(|| 0.15 + sin(t * 0.6) * 0.25) }); if accueil && t % 4.2 < dt { self.h.tourne(); }
        /* caméra : elle regarde devant, suit le sol plutôt que chaque saut, et s'écarte pour garder la vue sur un écran debout */
        let air = &AIRS[self.i]; let eau = self.d.as_ref().map_or(-9., |d| d.eau); let (g, asp) = (&mut self.g, self.cam.aspect); let debout = asp < 1.; let fov = 30.; let tg = tan(fov * PI / 360.); let b;
        if !accueil {
            let haut = if debout { 10.6 / asp } else if self.leger { 9.8 } else { 10.8 }; let d = haut / 2. / tg; let vise = match &mut g.vise { Some(v) if v.1 > 0. => { v.1 -= dt; borne((v.0 - j.x) * 0.5, -4., 4.) } _ => borne(j.vx / VMAX, -1.25, 1.25) * if debout { 1.5 } else { 3. } }; g.av += (vise - g.av) * k(if vise.abs() < g.av.abs() { 1.1 } else { 2.1 });
            if j.sol || j.porte > 0. { g.cy += (y - g.cy) * k(if j.porte > 0. { 4. } else { 6. }); } else if y > g.cy + haut * 0.2 { g.cy += (y - haut * 0.2 - g.cy) * k(8.); } else if y < g.cy - 0.4 { g.cy += (y + 0.4 - g.cy) * k(12.); }
            let dw = tg * d * asp; let bas = eau - 0.6 + haut * if debout { 0.32 } else { 0.42 }; let fin = en == Ecran::Fin; b = if fete { let c = self.c.cloche; [c.0 - if !debout && fin { dw * 0.32 } else { 0. }, c.1 + if debout && fin { -1.6 } else { 2.4 }, d * if debout { 0.9 } else { 0.78 }] } else { [borne(x + g.av, dw + 0.5, (dw + 0.5).max(self.c.l as f64 - dw - 0.5)), bas.max(g.cy + haut * if debout { 0.08 } else { 0.19 }), d] };
        } else { b = if debout { [x + 0.1, y - 0.55, 10.5] } else { [x - 1.5 * asp.min(1.6) * 0.72, y + 1.25, 7.8] }; }
        let suit = !accueil && !fete; let q = g.cam.get_or_insert(b); q[0] += (b[0] - q[0]) * k(if suit { 14. } else { 3.2 }); q[1] += (b[1] - q[1]) * k(if suit { 9. } else { 3.2 }); q[2] += (b[2] - q[2]) * k(3.); let q = *q; g.secousse = (g.secousse - dt).max(0.); let se = g.secousse * 0.5; self.cam.fov = fov; self.cam.p = V(q[0] + sin(t * 70.) * se * 0.3, q[1] + q[2] * if accueil { 0.09 } else { 0.15 }, q[2]); self.cam.vers(V(q[0], q[1] + sin(t * 57.) * se * 0.3, 0.)); self.net = q[2];
        if let Some(f) = &mut self.m.scenes[self.scene].brume { f.1 = q[2] + 9.; f.2 = q[2] + 125. / air.brume * if air.noir { 0.5 } else { 1. }; }
        /* le vent se voit */
        let d = &mut self.de; if j.vent != 0. && joue && d.un() < dt * 14. { let c = teinte(["#ffb8c8", "#8ff0c4", "#fff3e0"][(d.un() * 3.) as usize % 3]); self.fx.un(Grain { p: V(q[0] - j.vent.signum() * 12., y + d.entre(-0.3, 0.7) * 7., d.entre(-1., 1.)), e: V(j.vent * 4., d.entre(-0.5, 0.5), 0.), f: 0., v: 1.6, t: 0.22, k: 2, va: 6., c, ..GRAIN }); }
        if j.porte > 0. && joue && d.un() < dt * 20. { let c = teinte(["#ffb8c8", "#fff3e0"][(d.un() * 2.) as usize % 2]); self.fx.un(Grain { p: V(x + d.entre(-1.2, 1.2), y - 1., d.entre(-0.5, 0.5)), e: V(0., 11., 0.), f: 0.3, v: 0.8, t: 0.16, k: 2, va: 6., c, ..GRAIN }); }
        self.eclairer(dt, q[0], q[1]);
    }
    fn eclairer(&mut self, dt: f64, cx: f64, cy: f64) {
        let t = self.t; let j = self.j; let l = &self.l; let m = &mut self.m; m.mettre(l.t, &[t]); if let Some(d) = &mut self.d { d.animer(m, &self.c, t, dt, &j, &self.pris, cx); } self.fx.vivre(m, dt);
        // les ombres avancent par crans, sinon leur bord tremble
        let p = if self.leger { 0.5 } else { 0.25 }; let rond = |v: f64| (v / p + 0.5).floor() * p; let (gx, gy) = (rond(cx), rond(cy)); m[l.soleil_vise].p = V(gx, gy, -1.); m[l.soleil].p = V(gx - 11., gy + 23., 15.); m[l.contre_vise].p = V(cx, cy, 0.); m[l.contre].p = V(cx + 8., cy + 3., -12.); m[l.voute].p = self.cam.p;
        // dans la grotte, une lampe suit la gerboise, et trois autres vont à ce qui brille le plus près
        let noir = AIRS[self.i].noir; m[l.lampe].p = V(j.x, j.y + 1.3, 1.8); let f = |m: &mut Monde, n: N, v: f64| m[n].lampe.as_mut().unwrap().force = v; f(m, l.lampe, if noir { 12. + sin(t * 5.) * 0.8 } else { 0. }); let mut s: Vec<(f64, f64, f64, &str)> = vec![];
        if let (true, Some(d)) = (noir, &self.d) { s.extend(d.fleurs.iter().filter(|f| f.v > 0.05).map(|f| (f.x, f.y + 0.8, 46. * f.v, "#ffe9a8"))); s.extend(self.c.champis.iter().enumerate().map(|(i, c)| (c.x, c.y + 1.4, 17. + 60. * d.elan(i).abs(), "#ff7fe0"))); s.extend(self.c.reps.iter().take(j.rep).map(|r| (r.0, r.1 + 1.8, 14., "#ffd8a0"))); s.push((self.c.cloche.0, self.c.cloche.1 + 3., 40., "#ffd88f")); s.sort_by(|a, b| (a.0 - cx).abs().total_cmp(&(b.0 - cx).abs())); }
        for (i, n) in l.rel.iter().enumerate() { let Some(q) = s.get(i) else { f(m, *n, 0.); continue }; m[*n].p = V(q.0, q.1, 1.6); let o = m[*n].lampe.as_mut().unwrap(); o.couleur = teinte(q.3); o.force = q.2; }
        // l'ombre sous elle aide à viser
        let h = self.dessous(); let d = j.y - h; let vu = h > -50. && d < 12. && self.m[self.h.g].vu; let o = &mut self.m[self.l.ombre]; o.vu = vu; o.p = V(j.x, h + 0.05, 0.); o.taille(borne(1.15 - d * 0.06, 0.5, 1.2)); self.m.mettre(self.l.om, &[borne(0.55 - d * 0.03, 0.22, 0.55)]);
    }
    fn dessous(&self) -> f64 { let (c, j) = (&self.c, &self.j); let mut h = c.appui(j.x, j.y); for p in &c.plates { if (p.mx - j.x).abs() < p.ex { let o = pos_plate(p, j.t, &j.lum); if o.2 && (o.0 - j.x).abs() < p.w / 2. + 0.1 && o.1 <= j.y + 0.15 && o.1 > h { h = o.1; } } } h }
}
impl Regles for Partie {
    fn avancer(&mut self, dt: f64, touches: u32, aspect: f64) { self.cam.aspect = aspect; self.touches = touches; if self.d.is_none() || self.ecran == Ecran::Pause { return; } if self.ecran == Ecran::Jeu { self.jouer(dt); } self.animer(dt); }
    fn monde(&mut self) -> &mut Monde { &mut self.m }
    fn image(&self) -> Image { let a = &AIRS[self.i]; let d = self.net; let mut i = Image::simple(self.scene, self.cam, [d + 9., d + 34., d + 190.], a.flou, a.eclat * 0.8, a.sat * 0.95, 1.); i.ombre = teinte(a.coin); i.a(self.t) }
    fn ombres(&mut self) -> bool { self.ecran != Ecran::Pause }
    /// les grains se comptent en points de l'image
    fn peindre(&mut self, t: &mut Toile) { let h = t.taille().1 as f64 * t.echelle as f64; self.fx.hauteur(&mut self.m, h); self.m.mettre(self.l.h, &[h]); }
    fn faits(&mut self) -> String { self.faits.json() }
    /// étoiles prises, étoiles en tout, cœurs, grandes étoiles prises (une par bit), chutes, x, y, temps, écran, la fête, tombée
    fn tableau(&self) -> Vec<f64> { let (n, tout) = self.petites(); vec![n as f64, tout as f64, self.j.coeurs as f64, self.grandes() as f64, self.g.chutes as f64, self.j.x, self.j.y, self.j.t, self.ecran as i32 as f64, (self.g.fete > 0.) as i32 as f64, (self.j.fin != Fin::Non) as i32 as f64] }
}
