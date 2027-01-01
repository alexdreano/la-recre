//! Fonce : une course sans fin dans les rues d'un marché, vue de dos. Le parcours, les collisions et le robot sont à part, sans image ; ici, le déroulement et la mise en scène. Le coureur reste au centre du monde : c'est le chemin qui se courbe et qui défile sous lui.
//! Le décor vient du relevé (`games/fonce/rust/`), dessiné par `vivant`. Textes et sons sont à la page.
pub mod ciel; pub mod coureur; pub mod defis; pub mod effets; pub mod parcours; pub mod physique; pub mod robot; #[cfg(target_arch = "wasm32")] pub mod web;
use ciel::*; use coureur::*; use defis::Defis; use effets::*; use libm::{asin, cos, exp, sin}; use parcours::*; use physique::*; use std::f64::consts::PI; use vivant::*;
const JUS: [[&str; 2]; 5] = [["#ff8a1a", "#ffc24a"], ["#ffd92e", "#fff2a0"], ["#8f3fb8", "#c98aff"], ["#ff4a5a", "#ffb0b8"], ["#ff5fa8", "#ffd23f"]]; const SOL: [&str; 5] = ["#ffdcb0", "#fff4e0", "#f0c48a", "#ffffff", "#c8b0ff"];
/// parapluie, aimant, bulle, pastèque, ressort
const POUVOIRS: [&str; 5] = ["#ff8fb0", "#ff6f7a", "#8fe0ff", "#6fd05a", "#a8b4ff"];
const PLUMES: [&[&str]; 5] = [&["#4a3578", "#fff4e6", "#fff4e6"], &["#fff2dc", "#f6dcb4"], &["#2b4a9a", "#ffffff"], &["#8a5a40", "#ffe2b4"], &["#e08a4a", "#ffe6c4"]];
/// nœuds du chemin envoyés à la carte graphique, un tous les 4 m
const NC: usize = 54; const ROUL: f64 = 1.35; const PIED: f64 = 6.6; const O: V = V(0., 0., 0.);
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Ecran { Accueil, Jeu, Pause, Fin }
struct Troncon { g: N, portent: Vec<N> } struct Lieu { t: Vec<Troncon>, porte: Troncon }
/// les objets répétés d'un lieu
struct Lots { bas: [N; 3], haut: [N; 3], plein: [N; 2], toit: N, rampe: N, rebond: N, boule: N, poids: N, potence: N, fruit: N }
struct Decor { lieux: Vec<Lieu>, lots: Vec<Lots>, corde: N, surprises: [N; 5], verre: N, tous: Vec<N>, compte: Vec<usize>, vise: N, lampe: N, omb: N, omb_o: R, gp: N, bul: N, arche: N, t: R, s: R, c: R, c0: R }
/// ce que veut la caméra
#[derive(Clone, Copy)] pub enum Plan { Course, Autour { a: f64, r: f64, h: f64, y: f64, dx: f64, fov: f64, z: f64 } }
struct Camera_ { cam: Camera, p: V, vise: V, neuf: bool, roul: f64, secousse: f64, zoom: f64, d: f64 }
#[derive(Default)] struct Suivi { tombe: f64, dur: bool, contre: Option<u32>, lieu: usize, phrases: Vec<(u32, usize)>, rec: bool, vc: f64, pas: f64, w: f64, airs: u32, gros: f64 }
pub struct Partie { m: Monde, scene: usize, d: Decor, ciel: Ciel, fx: Effets, betes: Vec<Bete>, qui: usize, pub p: Parcours, pub j: Coureur, traces: Traces, pub defis: Defis, g: Suivi, pub ecran: Ecran, cam: Camera_, rendu: Rendu, t: f64, de: De, faits: Faits, record: f64, vus: usize, impose: Option<usize>, gagne: Option<usize>, pub auto: bool, attend: u32, /// un point de vue imposé, pour regarder de près
    pub fixe: Option<Plan> }
/// `leger` : le décor des téléphones
pub fn ouvrir(fichier: &[u8], graine: u64, leger: bool, aspect: f64) -> Result<Partie, String> {
    let mut m = Monde::ouvrir(fichier)?; let mut de = De::nouveau(graine); let o = |m: &Monde, n: &str| m.n(&format!("obst.{n}")); let troncon = |m: &Monde, n: String| Troncon { g: m.n(&format!("{n}.g")), portent: m.liste(&format!("{n}.portent")) };
    let lieux = LIEUX.iter().map(|l| Lieu { t: (0..8).map(|i| troncon(&m, format!("T.{l}.t.{i}"))).collect(), porte: troncon(&m, format!("T.{l}.porte")) }).collect(); let lots: Vec<Lots> = LIEUX.iter().map(|l| { let u = |n: &str| o(&m, &format!("{n}{l}")); Lots { bas: ["bas0", "bas1", "bas2"].map(u), haut: ["haut0", "haut1", "haut2"].map(u), plein: ["plein0", "plein1"].map(u), toit: u("toit"), rampe: u("rampe"), rebond: u("rebond"), boule: u("boule"), poids: u("poids"), potence: u("potence"), fruit: u("fruit") } }).collect();
    let surprises = SURPRISES.map(|k| o(&m, &format!("surp{k}"))); let (corde, verre) = (o(&m, "corde"), m.n("verre")); let mut tous: Vec<N> = lots.iter().flat_map(|l| l.bas.iter().chain(&l.haut).chain(&l.plein).copied().chain([l.toit, l.rampe, l.rebond, l.boule, l.poids, l.potence, l.fruit])).chain(surprises).chain([corde, verre]).collect(); tous.sort();
    let u = |n: &str| m.partage(&format!("U.{n}")); let d = Decor { lieux, lots, corde, surprises, verre, compte: vec![0; m.noeuds.len()], tous, vise: m.n("vise"), lampe: m.n("lampe"), omb: m.n("omb"), omb_o: m.partage("ombre"), gp: m.n("gp"), bul: m.n("bul"), arche: m.n("arche"), t: u("uT"), s: u("uS"), c: u("uC"), c0: u("uC0") };
    let ciel = Ciel::nouveau(&m); let fx = Effets::nouveaux(&mut m, leger); let betes: Vec<Bete> = (0..5).map(|i| Bete::nouvelle(&mut m, i)).collect(); for b in &betes { b.montrer(&mut m, false); } let mut cam = m.camera("cam"); cam.aspect = aspect; let scene = m.scene("lieu"); let qui = (de.un() * 5.) as usize;
    let mut p = Partie { scene, d, ciel, fx, betes, qui, p: Parcours::nouveau(1, 0), j: Coureur::nouveau(), traces: Traces::default(), defis: Defis::lire(""), g: Suivi::default(), ecran: Ecran::Accueil, cam: Camera_ { cam, p: O, vise: O, neuf: true, roul: 0., secousse: 0., zoom: 0., d: 6. }, rendu: Rendu { eclat: 0.5, sat: 1.1, ombre: [0.; 3] }, t: 0., de, faits: Faits::default(), record: 0., vus: 0, impose: None, gagne: None, auto: false, attend: 0, fixe: None, m }; p.installer(0., 0, None, ""); Ok(p)
}
impl Partie {
    /// ce que la page sait : le record, le lieu de départ, l'animal voulu, les défis gardés
    pub fn installer(&mut self, record: f64, lieu: usize, qui: Option<usize>, defis: &str) { self.record = record; self.impose = qui.filter(|q| *q < 5); self.defis = Defis::lire(defis); self.choisir(None); self.preparer(lieu % 5, None); self.ecran = Ecran::Accueil; self.animer(0.); }
    fn choisir(&mut self, neuf: Option<usize>) { let avant = self.qui; self.qui = self.impose.unwrap_or_else(|| (avant + 1 + (self.de.un() * 4.) as usize) % 5); self.betes[avant].montrer(&mut self.m, false); let b = &self.betes[self.qui]; b.montrer(&mut self.m, true); let n = self.defis.chapeaux(); b.chapeau(&mut self.m, neuf.or_else(|| (n > 0).then(|| (self.de.un() * n as f64) as usize))); }
    fn preparer(&mut self, lieu: usize, graine: Option<u64>) { let g = graine.unwrap_or_else(|| 1 + (self.de.un() * 1e6) as u64); self.p = Parcours::nouveau(g, lieu); self.j = Coureur::nouveau(); self.traces = Traces::default(); self.cam.neuf = true; self.g.lieu = lieu; self.g.phrases.clear(); self.faits.dire("air", &[lieu as f64]); self.m[self.d.arche].vu = false; }
    /// lieu et graine : pour les essais
    pub fn commencer(&mut self, lieu: Option<usize>, graine: Option<u64>) {
        if self.ecran != Ecran::Accueil || lieu.is_some() { self.preparer(lieu.unwrap_or(self.vus) % 5, graine); let c = self.gagne; self.choisir(c); } self.vus = (self.p.depart + 1) % 5; self.gagne = None; let l = self.g.lieu; self.g = Suivi { lieu: l, vc: 6., ..Default::default() }; self.fixe = None; self.defis.debut(); self.ecran = Ecran::Jeu; self.faits.dire("depart", &[l as f64, self.vus as f64]); self.m[self.d.arche].vu = self.record > 80.;
    }
    /// part de cette distance : pour les essais
    pub fn aller(&mut self, s: f64, lieu: usize, graine: u64) { self.commencer(Some(lieu), Some(graine)); self.p.jusque(s + VUE); self.j.s = s; self.p.obs.retain(|o| o.s > s + 26. || o.s + o.long < s); self.p.oublier(s); self.g.lieu = self.p.lieu(s); self.faits.dire("air", &[self.g.lieu as f64]); }
    pub fn pause(&mut self, oui: bool) { match (oui, self.ecran) { (true, Ecran::Jeu) if self.g.tombe == 0. => self.ecran = Ecran::Pause, (false, Ecran::Pause) => self.ecran = Ecran::Jeu, _ => {} } }
    pub fn ordre(&mut self, o: Ordre) { if self.ecran == Ecran::Jeu && self.g.tombe == 0. { self.j.ordre(o); } }
    /* ── Course ── */
    fn defi(&mut self, k: &str, v: u32, q: Option<usize>) { let Some((d, c)) = self.defis.note(k, v, q) else { return }; self.faits.dire_mot("defi", &[d.nom(), d.q.map_or("", |q| LIEUX[q])], &[d.n as f64]); if let Some(c) = c { self.faits.dire("chapeau", &[]); self.gagne = Some(c); } let p = V(self.j.x, self.j.y + 1.6, -4.); self.fx.fete(&mut self.m, &mut self.de, p, 26, 4.); }
    fn choc(&mut self, k: f64) { self.cam.secousse = self.cam.secousse.max(k); }
    fn evenement(&mut self, e: Evt) {
        let (x, y) = (self.j.x, self.j.y); let ici = self.p.lieu(self.j.s); let sol = SOL[ici]; let bord = |o: &Ob| o.l as f64 * VOIE; macro_rules! fx { ($f:ident, $($a:expr),*) => { self.fx.$f(&mut self.m, &mut self.de, $($a),*) } } macro_rules! dire { ($n:expr) => { self.faits.dire($n, &[]) }; ($n:expr, $($a:expr),+) => { self.faits.dire($n, &[$($a),+]) } }
        match e {
            Evt::Voie(w) => { dire!("voie", w as f64); fx!(pas, x, sol); } Evt::Bord(_) => { dire!("bord"); self.betes[self.qui].sursaut(); }
            Evt::Saut(g) => { dire!("saut", g as i32 as f64); fx!(pose, x, y, if g { 1.1 } else { 0.55 }, sol); if g { fx!(anneau, V(x, y + 0.1, 0.), "#c8d0ff", 2.4); } } Evt::Glisse => dire!("glisse"),
            Evt::Pose(v, toit) => { self.betes[self.qui].pose(v); if v > 5. { dire!("pose", v, toit as i32 as f64); fx!(pose, x, y, 0.5 + v * 0.03, sol); } } Evt::Toit => { dire!("toit"); self.defi("toit", 1, None); }
            Evt::Rebond(id) => { let t = self.t; if let Some(o) = self.p.obs.iter_mut().find(|o| o.id == id) { o.ti = t; } dire!("rebond"); fx!(anneau, V(x, 0.7, 0.), "#fff0c0", 4.); fx!(pose, x, 0.6, 1.4, "#fff4e0"); self.cam.zoom = 0.5; self.betes[self.qui].sursaut(); self.defi("rebond", 1, None); }
            Evt::Frole(o) => { dire!("frole"); fx!(etoile, V(x + if bord(&o) > x { 0.8 } else { -0.8 }, y + 1.2, 0.), "#fff2b0", 0.9); self.defi("frole", 1, None); } Evt::Dessus => { self.defi("dessus", 1, None); fx!(etoile, V(x, (y - 0.1).max(0.3), 0.3), "#fff2b0", 0.5); } Evt::Dessous => { self.defi("dessous", 1, None); dire!("dessous"); }
            Evt::Ecrase(o) => { dire!("ecrase"); self.choc(0.55); let q = bord(&o); let j = JUS[ici]; if o.t == Genre::Boule { fx!(eclat, V(q, 0.8, -1.), &j, 22, 1.); } else { fx!(bois, V(q, 0.5, -1.)); } fx!(eclat, V(q, 0.8, -1.), &["#ffcf8a", "#fff2dc", j[0], j[1]], 10, 1.); self.defi("ecrase", 1, None); }
            Evt::Cote => { dire!("cote"); self.choc(0.6); fx!(pose, x, y + 0.6, 0.8, "#ffffff"); self.betes[self.qui].sursaut(); } Evt::Bulle(o) => { dire!("eclate"); self.choc(0.6); fx!(anneau, V(x, y + 0.8, 0.), "#bff0ff", 6.); fx!(eclat, V(x, y + 0.9, 0.), &["#bff0ff", "#ffffff", "#ffc8ec"], 26, 1.); fx!(bois, V(bord(&o), 0.5, -1.)); }
            Evt::Fruit(f) => {
                let z = f.s - self.j.s; if z > 1.2 || (f.x - x).abs() > 1.2 { let t = self.t; if let Some(f) = self.p.fruits.iter_mut().find(|g| g.id == f.id) { f.tv = t; } } else { fx!(fruit, V(f.x, f.y + 0.3, -z), JUS[f.lieu][0]); } dire!("fruit", f.lieu as f64, f.k as f64, f.n as f64, f.ph as f64); self.defi("fruits", self.j.n, None);
                let l = &mut self.g.phrases; let i = l.iter().position(|p| p.0 == f.ph).unwrap_or_else(|| { l.push((f.ph, 0)); if l.len() > 8 { l.remove(0); } l.len() - 1 }); l[i].1 += 1; if l[i].1 == f.n && f.n >= 8 && !f.ciel { self.g.airs += 1; dire!("phrase", f.lieu as f64); fx!(fete, V(x, y + 2., -5.), 30, 5.); self.defi("air", 1, None); }
            }
            Evt::Objet(k) => { self.faits.dire_mot("objet", &[SURPRISES[k as usize]], &[]); fx!(anneau, V(x, y + 1., 0.), POUVOIRS[k as usize], 4.); for i in 0..9 { let p = V(x + self.de.entre(-0.9, 0.9), y + self.de.entre(0., 2.), 0.2); fx!(etoile, p, ["#fff2b0", "#ffc8e0", "#c8f0ff"][i % 3], 0.5); } if k == Surprise::Parapluie { self.cam.zoom = 0.8; self.defi("vol", 1, None); } if k == Surprise::Melon { self.choc(0.4); } }
            Evt::FinVol => dire!("finvol"), Evt::FinMelon => { fx!(eclat, V(x, 1.2, 0.), &["#ff4f5e", "#ff7a80", "#3f9a3f", "#fff0e0"], 46, 1.1); dire!("ecrase"); self.choc(0.5); }
            Evt::Chute(o) => self.tomber(o, ici),
        }
    }
    fn tomber(&mut self, o: Ob, ici: usize) {
        let dur = matches!(o.t, Genre::Plein | Genre::Toit); self.g.tombe = 1e-4; self.g.dur = dur; self.g.contre = Some(o.id); self.choc(1.); let (x, z) = (self.j.x, -0.6); let (m, d) = (&mut self.m, &mut self.de);
        if !dur { self.traces.casse.insert(o.id); if o.t == Genre::Boule { self.fx.eclat(m, d, V(o.l as f64 * VOIE, 0.7, z), &JUS[ici], 22, 1.); } else { self.fx.bois(m, d, V(x, 0.6, z)); } if o.t == Genre::Haut { self.fx.eclat(m, d, V(x, 1.2, z), &["#ff7f8f", "#fff2dc", "#6fd0d8"], 16, 1.); } } self.fx.pose(m, d, x, 0.4, 1.6, SOL[ici]); self.fx.plumes(m, d, V(x, 0.9, 0.), PLUMES[self.qui]);
        let l = self.j.s.floor(); if l > self.record { self.g.rec = true; self.record = l; } self.faits.dire("chute", &[dur as i32 as f64, l]);
    }
    fn avancer_course(&mut self, dt: f64) {
        if self.g.tombe > 0. { self.g.tombe += dt; let h = self.j.sous.filter(|a| a.t == Genre::Toit).map_or(0., |a| a.h); self.j.y = (self.j.y - dt * 9.).max(h); if self.g.tombe > 1.55 { self.finir(); } return; }
        if self.auto { self.attend = self.attend.saturating_sub(1); if self.attend == 0 { self.attend = 6; let o = robot::conseil(&self.p, &self.j, &self.traces.casse, 1.); if o != Ordre::Rien { self.j.ordre(o); } } }
        self.p.jusque(self.j.s + VUE); self.p.oublier(self.j.s); let n = (dt / PAS - 1e-6).ceil().max(1.) as usize; let mut evts = vec![]; for _ in 0..n { if self.j.fin { break; } let p = Piste { obs: &self.p.obs, fruits: &self.p.fruits, objets: &self.p.objets, casse: None }; self.j.pas(&p, dt / n as f64, Some(Carnet { traces: &mut self.traces, evts: &mut evts })); for e in evts.drain(..) { self.evenement(e); } }
        let j = self.j; let sol = SOL[self.p.lieu(j.s)]; let (m, d) = (&mut self.m, &mut self.de); if j.gl > 0. && d.un() < dt * 50. { self.fx.glisse(m, d, j.x, j.y, sol); } if j.sol && j.gl <= 0. && !j.fin { self.g.pas -= dt * vitesse(j.s); if self.g.pas < 0. { self.g.pas = 2.7; self.fx.pas(m, d, j.x, sol); self.faits.dire("pas", &[(j.y > 1.) as i32 as f64]); } }
        if j.melon > 0. && d.un() < dt * 40. { self.fx.glisse(m, d, j.x, 0., sol); } if j.ressort > 0. && d.un() < dt * 14. { let p = V(j.x + d.entre(-0.35, 0.35), j.y + 0.2, 0.3); self.fx.etoile(m, d, p, "#c8d0ff", 0.5); }
        let l = self.p.lieu(j.s); if l != self.g.lieu { self.g.lieu = l; self.faits.dire("lieu", &[l as f64]); self.fx.fete(m, d, V(0., 5., -6.), 40, 9.); self.defi("lieu", 1, Some(l)); } if !j.fin { self.defi("loin", j.s as u32, None); }
        if !self.g.rec && self.record > 80. && j.s > self.record { self.g.rec = true; self.faits.dire("record", &[]); for i in 0..3 { let i = i as f64; self.fx.fete(&mut self.m, &mut self.de, V(0., 3. + i * 2., -3. - i * 5.), 36, 9.); } }
    }
    /// rien ne reste entre la caméra et lui
    fn finir(&mut self) { let s = self.j.s; self.ecran = Ecran::Fin; self.p.fruits.retain(|f| (f.s - s).abs() > 14.); self.p.objets.retain(|o| (o.s - s).abs() > 14.); let (a, b) = (self.g.contre, self.j.sous.map(|a| a.id)); self.p.obs.retain(|o| Some(o.id) == a || Some(o.id) == b || o.s > s + 0.6); self.defis.fin(); self.faits.dire("fin", &[s.floor(), self.j.n as f64, self.g.airs as f64, self.g.rec as i32 as f64]); }
    /* ── Mise en scène ── */
    fn animer(&mut self, dt: f64) {
        self.t += dt; let t = self.t; let j = self.j; let v = vitesse(j.s); let court = matches!(self.ecran, Ecran::Jeu | Ecran::Pause) && self.g.tombe == 0.; let g = &mut self.g; g.vc += (if court { v } else { 0. } - g.vc) * amorti(dt, if court { 3. } else { 14. });
        // la pastèque géante : il court dessus
        g.gros += ((j.melon > 0.) as i32 as f64 - g.gros) * amorti(dt, if j.melon > 0. { 7. } else { 22. }); if g.gros <= 0.02 { g.gros = 0.; } let r = 1.12 * g.gros; { let o = &mut self.m[self.d.gp]; o.vu = r > 0.05; o.p = V(j.x, r * 0.98, 0.); o.taille(r.max(0.01)); o.r.0 -= dt * v / 1.12; } if self.ecran == Ecran::Fin { g.tombe += dt; }
        let e = Etat { x: j.x, y: j.y + r * 1.94, vy: j.vy, v: g.vc, sol: j.sol, gl: j.gl, vol: j.vol, melon: j.melon, mode: if self.ecran == Ecran::Accueil { Mode::Pret } else if g.tombe > 0. { Mode::Tombe } else { Mode::Court }, f: g.tombe, dur: g.dur, grace: if j.vol <= 0. && !j.fin { j.grace } else { 0. }, joie: self.ecran == Ecran::Fin && g.rec }; self.betes[self.qui].vivre(&mut self.m, dt, &e, &mut self.de);
        { let o = &mut self.m[self.d.bul]; o.vu = j.bulle && court; o.p = V(j.x, j.y + 0.95 + r * 1.94, 0.); o.taille(1.72 + 0.04 * sin(t * 6.)); }
        let debout = self.cam.cam.aspect < 1.; let plan = match self.ecran {
            Ecran::Accueil => { let a = PI - 0.62 + sin(t * 0.23) * 0.3; if debout { Plan::Autour { a, r: 9.6, h: 1.6, y: -0.75, dx: 0., fov: 42., z: 0. } } else { Plan::Autour { a, r: 5.2, h: 1.35, y: 1.12, dx: -1.15, fov: 38., z: 0. } } }
            Ecran::Fin => { let a = 0.3 + sin(t * 0.2) * 0.3; let z = self.betes[self.qui].recul(&self.m); if debout { Plan::Autour { a, r: 8.4, h: 2., y: -0.85, dx: 0., fov: 42., z } } else { Plan::Autour { a, r: 5.4, h: 1.7, y: 0.85, dx: -1.9, fov: 40., z } } } _ => Plan::Course };
        self.g.w += dt; let plan = self.fixe.unwrap_or(plan); let w = if self.fixe.is_some() { 99. } else if self.ecran == Ecran::Jeu { 2.4 + 9. * b01(self.g.w / 1.4) } else { 3.2 }; { let a = &mut self.m[self.d.arche]; if a.vu { let z = j.s - self.record; a.vu = z < 30. || !self.g.rec; a.p.2 = if z < -180. { -999. } else { z }; } }
        self.tourner(dt, plan, w);
    }
    fn tourner(&mut self, dt: f64, plan: Plan, w: f64) {
        let (t, j) = (self.t, self.j); let ici = self.p.point(j.s); let cap = ici[3]; let (c, q) = (cos(cap), sin(cap)); self.fx.t = t; self.fx.s = j.s; let m = &mut self.m; m.mettre(self.d.t, &[t]); m.mettre(self.d.s, &[j.s]);
        // un point du parcours (distance s, écart x, hauteur y) dans le repère du coureur
        let p = &self.p; let monde = |s: f64, x: f64, y: f64| { let b = p.point(s); let (dx, dz, a) = (b[0] - ici[0], b[2] - ici[2], b[3] - cap); V(dx * c - dz * q + x * cos(a), b[1] - ici[1] + y, -(dx * q + dz * c) + x * sin(a)) };
        let i0 = (j.s / PASN).floor() - 5.; m.mettre(self.d.c0, &[i0 * PASN - j.s]); let mut l = Vec::with_capacity(NC * 4); for i in 0..NC { let s = (i0 + i as f64) * PASN; let v = monde(s, 0., 0.); l.extend([v.0, v.1, v.2, p.point(s)[3] - cap]); } m.mettre(self.d.c, &l);
        let accueil = self.ecran == Ecran::Accueil; self.ciel.eclairer(m, self.scene, j.s, p.depart, cap, &mut self.rendu); self.fx.vivre(m, &mut self.de, dt, lieu_en(j.s, p.depart)); self.d.paver(m, j.s, p.depart, accueil); self.d.poser(m, t, p, &j, &self.traces);
        /* caméra */
        let k = &mut self.cam; let debout = k.cam.aspect < 1.; k.zoom -= k.zoom * amorti(dt, 3.); let (fov, d, v, vise) = match plan {
            Plan::Course => { let toit = if j.sous.is_some() && j.sol { j.y } else { 0. }; let (mut d, mut h) = if debout { (7.4, 4.5) } else { (5.9, 3.45) }; if j.vol > 0. { d += 1.4; h += 0.6; } if j.melon > 0. { d += 2.2; h += 1.6; } let x = j.x * if debout { 0.84 } else { 0.7 }; let ys = (j.y * 0.62).max(toit * 0.92); (if debout { 66. } else { 56. } + ((self.g.vc - 11.5) * 0.75).min(15.) + k.zoom * 9., d, monde(j.s - d, x, h + ys), monde(j.s + 9., x * 0.82, if debout { 0.9 } else { 1. } + ys * 0.86)) }
            Plan::Autour { a, r, h, y, dx, fov, z } => (fov, r, V(j.x + sin(a) * r, j.y + h, cos(a) * r + z), V(j.x + dx * cos(a), j.y + y, -dx * sin(a) + z)) };
        // quand elle doit se retourner, elle coupe : glisser la ferait passer à travers le coureur
        let (u, n) = (k.vise - k.p, vise - v); let f = |a: V, b: V| a.0 * b.0 + a.2 * b.2; if f(u, n) < -0.2 * (f(u, u) * f(n, n)).sqrt() { k.neuf = true; } let a = |w: f64| if k.neuf { 1. } else { amorti(dt, w) }; k.p = k.p.vers(v, a(w)); k.vise = k.vise.vers(vise, a(w * 1.1)); k.cam.fov += (fov - k.cam.fov) * a(4.);
        k.secousse = (k.secousse - dt * 1.6).max(0.); let se = k.secousse * k.secousse * 0.22; let r = if matches!(plan, Plan::Course) { borne(p.point(j.s + 10.)[3] - cap, -0.6, 0.6) * -0.16 } else { 0. }; k.roul += (r - k.roul) * a(4.); k.cam.p = k.p + V(sin(t * 71.) * se, sin(t * 83.) * se, 0.); k.cam.q = regarder(k.cam.p, k.vise, V(sin(-k.roul), cos(k.roul), 0.)); k.neuf = false; k.d = d;
        let sol = monde(j.s + 11., 0., 0.); m[self.d.vise].p = sol; self.ciel.placer(m, k.cam.p, cap, sol); { let l = &mut m[self.d.lampe]; l.p = V(j.x, j.y + 3., 1.6); l.lampe.as_mut().unwrap().force = self.ciel.nuit * 13.; }
        let app = j.sous.map_or(0., |a| if a.t == Genre::Rampe { j.y } else { a.h }); let h = j.y - app; { let o = &mut m[self.d.omb]; o.vu = h < 9.; o.p = V(j.x, app + 0.035, 0.); o.taille(borne(1.1 - h * 0.07, 0.5, 1.2)); } m.mettre(self.d.omb_o, &[borne(0.5 - h * 0.05, 0.16, 0.5)]);
    }
    /// pour les photos : l'ambiance d'un lieu, avec cet animal
    pub fn imposer(&mut self, qui: usize) { self.impose = Some(qui % 5); self.choisir(None); }
}
impl Decor {
    /// quel tronçon à quelle place : toujours la même réponse pour la même distance
    fn paver(&self, m: &mut Monde, s: f64, depart: usize, dos: bool) {
        for l in &self.lieux { for t in l.t.iter().chain([&l.porte]) { m[t.g].vu = false; } } let j0 = (s / TR).floor() as i64 - if dos { 6 } else { 1 }; let j1 = if dos { j0 + 7 } else { ((s + 176.) / TR).floor() as i64 }; let nt = (LONG / TR) as i64;
        for j in j0..=j1 { let q = j.max(0); let z = q / nt; let l = (depart + z as usize) % 5; let e = &self.lieux[l]; let t = if q % nt != nt - 1 { &e.t[((j + 800) % 8) as usize] } else { &e.porte }; if m[t.g].vu { continue; } let z = -(j as f64 * TR - s); let o = &mut m[t.g]; o.vu = true; o.p.2 = z; o.e.0 = if (l == 0 || l > 2) && (j + 800) / 8 % 2 == 1 { -1. } else { 1. }; for p in &t.portent { m[*p].ombre = z > -58.; } }
    }
    fn un(&mut self, m: &mut Monde, n: N, p: V, r: V, e: V) { let i = &mut self.compte[n.0 as usize]; let g = m.maille(n); if *i < g.combien() { g.poser(*i, &composer(p, euler(r, *b"XYZ"), e)); *i += 1; } }
    fn poser(&mut self, m: &mut Monde, t: f64, p: &Parcours, j: &Coureur, tr: &Traces) {
        let s = j.s; const U: V = V(1., 1., 1.); for n in &self.tous { self.compte[n.0 as usize] = 0; }
        for o in &p.obs {
            if tr.casse.contains(&o.id) { continue; } let (qs, x) = o.place(s); let z = -(qs - s); if z < -188. || z > 12. + o.long { continue; } let l = &self.lots[o.lieu]; let ici = V(x, 0., z);
            match o.t {
                Genre::Bas => { let n = l.bas[(o.v * 3.) as usize]; self.un(m, n, ici, O, U); } Genre::Haut => { let n = l.haut[(o.v * 3.) as usize]; self.un(m, n, ici, O, U); } Genre::Plein => { let n = l.plein[(o.v * 2.) as usize]; self.un(m, n, ici, O, U); } Genre::Rampe => { let n = l.rampe; self.un(m, n, ici, O, U); }
                Genre::Toit => { let n = l.toit; for i in 0..(o.long / 3.).round() as usize { self.un(m, n, V(x, 0., z - i as f64 * 3.), O, U); } } Genre::Rebond => { let n = l.rebond; let a = t - o.ti; let k = if a < 0.8 { 1. + sin(a * 24.) * 0.5 * exp(-a * 5.) } else { 1. }; self.un(m, n, ici, O, V(1., k, 1.)); }
                Genre::Boule => { let n = l.boule; let id = o.id as f64; let bond = if s > o.s - LACHE { sin((o.s - s) * 0.22 + id).abs() * 0.16 } else { sin(t * 9. + id).max(0.) * 0.06 }; self.un(m, n, V(x, 0.57 + bond, z - 0.55), V(-(o.s - s) * ROUL, 0., 0.), U); }
                Genre::Balance => { let (po, pi) = (l.potence, l.poids); let a = asin(borne(x / 4.6, -1., 1.)); let y = PIED - cos(a) * 5.05 + (1. - cos(a)) * 0.3; let z = z - 0.5; self.un(m, po, V(0., 0., z), O, U); self.un(m, pi, V(sin(a) * 5.05 * 0.985, y - 0.1, z), V(0., t * 0.6 + o.id as f64, a), U); self.un(m, self.corde, V(x * 0.87, y + 0.7, z), V(0., 0., a), V(1., PIED - y - 0.7, 1.)); }
            }
        }
        for f in &p.fruits { let n = self.lots[f.lieu].fruit; let z = -(f.s - s); if tr.pris.contains(&f.id) { let u = (t - f.tv) / 0.26; if u < 1. { let w = u * u; let k = 1.12 * (1. - 0.5 * w); self.un(m, n, V(f.x + (j.x - f.x) * w, f.y + 0.32 + (j.y + 0.9 - f.y) * w + sin(u * PI) * 0.5, z * (1. - w) - w * 0.2), V(0., t * 9., 0.18), V(k, k, k)); } continue; } if z < -170. { break; } if z > 6. { continue; } self.un(m, n, V(f.x, f.y + 0.32 + sin(t * 3. + f.s * 0.6) * 0.07, z), V(0., t * 2.4 + f.s * 0.4, 0.18), U * 1.12); }
        for o in &p.objets { let z = -(o.s - s); if tr.pris.contains(&o.id) || !(-170. ..=6.).contains(&z) { continue; } let q = V(o.l as f64 * VOIE, 1.15 + sin(t * 2.2 + o.s) * 0.12, z); self.un(m, self.surprises[o.k as usize], q, V(0., t * 1.6, 0.), U * 1.25); self.un(m, self.verre, q, O, U * (1. + 0.05 * sin(t * 3.))); }
        for n in &self.tous { let c = self.compte[n.0 as usize]; m[*n].vu = c > 0; m.maille(*n).nombre = c; }
    }
}
impl Regles for Partie {
    fn avancer(&mut self, dt: f64, _: u32, aspect: f64) { let dt = if dt.is_finite() { dt.clamp(0., 0.05) } else { 0. }; if self.cam.cam.aspect != aspect { self.cam.neuf |= (self.cam.cam.aspect < 1.) != (aspect < 1.); self.cam.cam.aspect = aspect; } if self.ecran == Ecran::Pause { self.animer(0.); return; } if self.ecran == Ecran::Jeu { self.avancer_course(dt); } self.animer(dt); }
    fn monde(&mut self) -> &mut Monde { &mut self.m }
    fn image(&self) -> Image { let (d, r) = (self.cam.d, self.rendu); let mut i = Image::simple(self.scene, self.cam.cam, [d + 16., d + 60., d + 210.], 2.6, r.eclat * 0.8, r.sat * 0.95, 1.).a(self.t); i.ombre = r.ombre; i }
    fn faits(&mut self) -> String { self.faits.json() }
    /// mètres, fruits, ce qui reste du vol, de la pastèque, de l'aimant, du ressort, de la bulle (0 à 1), secondes depuis la chute, lieu, vitesse, record battu, airs joués en entier, animal
    fn tableau(&self) -> Vec<f64> { let j = &self.j; let g = &self.g; vec![j.s, j.n as f64, j.vol / j.vol_d, j.melon / j.melon_d, (j.aimant / AIMANT).max(0.), (j.ressort / RESSORT).max(0.), j.bulle as i32 as f64, g.tombe, self.p.lieu(j.s) as f64, vitesse(j.s), g.rec as i32 as f64, g.airs as f64, self.qui as f64] }
}
#[cfg(test)] mod essais { use super::*;
    const F: &[u8] = include_bytes!("../../../../games/fonce/rust/leger.bin");
    #[test] fn une_course_entiere_se_dessine() { for a in [1.6, 0.5] { let mut p = ouvrir(F, 3, true, a).unwrap(); let n = p.m.noeuds.len(); p.commencer(None, None); p.auto = true; let mut k = 0; while p.ecran != Ecran::Fin && k < 60 * 90 { p.avancer(1. / 60., 0, a); let c = p.cam.cam; assert!(c.p.long() < 60. && c.fov.is_finite(), "{:?}", c); k += 1; } eprintln!("{} s, {} m, {} fruits, {} airs", k / 60, p.j.s.floor(), p.j.n, p.g.airs); assert_eq!(p.m.noeuds.len(), n); assert!(p.j.s > 1000.); let f = p.faits.json(); assert!(f.contains("\"fruit\"") && f.contains("\"lieu\"")); } }
    #[test] fn tomber_puis_rejouer() { let mut p = ouvrir(F, 5, true, 1.6).unwrap(); p.installer(100., 2, Some(3), ""); p.commencer(None, None); for _ in 0..60 * 60 { p.avancer(1. / 60., 0, 1.6); if p.ecran == Ecran::Fin { break; } } assert_eq!(p.ecran, Ecran::Fin); for _ in 0..200 { p.avancer(1. / 60., 0, 1.6); } let f = p.faits.json(); assert!(f.contains("[\"chute\"") && f.contains("[\"fin\""), "{f}"); p.commencer(None, None); assert_eq!((p.ecran, p.j.s, p.p.depart, p.qui), (Ecran::Jeu, 0., 3, 3)); p.pause(true); p.avancer(0.02, 0, 0.5); assert_eq!((p.ecran, p.j.s), (Ecran::Pause, 0.)); p.pause(false); p.avancer(0.02, 0, 0.5); assert!(p.j.s > 0.); }
}
