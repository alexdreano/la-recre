//! Ding : un flipper dont le plateau est une fête foraine. On allume les quatre attractions, puis la grande roue offre trois billes.
//! Règles et caméra ; la bille est dans `physique`, ce qui bouge dans `fete`. Le décor vient du relevé (`games/ding/rust/`), dessiné par `vivant`. Textes et sons sont à la page.
pub mod fete; pub mod physique; pub mod plateau; #[cfg(target_arch = "wasm32")] pub mod web;
use fete::*; use libm::{cos, exp, sin}; use physique::*; use plateau::*; use vivant::*;
/// billes par partie, secondes de protection au départ, chocs pour lancer le manège
const BILLES: usize = 3; const PROTEGE: f64 = 13.; fn tours(n: usize) -> usize { 10 + n * 5 }
/// les points
const P_BUMPER: f64 = 100.; const P_FRONDE: f64 = 50.; const P_CIBLE: f64 = 250.; const P_STAND: f64 = 1500.; const P_RAMPE: f64 = 2000.; const P_ROUE: f64 = 3000.; const P_LETTRE: f64 = 500.; const P_DING: f64 = 5000.; const P_ADRESSE: f64 = 2500.; const P_ATTRACTION: f64 = 5000.; const P_JACKPOT: f64 = 10000.;
const CREME: &str = "#fff2dd"; const ROSE: &str = "#ff8fb2"; const MENTHE: &str = "#2fae98"; const CIEL: &str = "#4fb0ea"; const ORANGE: &str = "#ff9148";
/// les quatre attractions à allumer : manège, canards, boîtes, montagnes russes ; leurs couleurs
const BUTS: [&str; 4] = ["#ff86c8", "#ffd257", "#4db4ff", "#3fe0bd"];
/// les commandes d'`avancer`
pub const T_GAUCHE: u32 = 1; pub const T_DROITE: u32 = 2; pub const T_RESSORT: u32 = 4;
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Ecran { Accueil, Jeu, Pause, Fin }
struct Manche { score: f64, affiche: f64, mult: usize, restent: usize, niveau: usize, faits: usize, compte: [usize; 4], lettres: [bool; 4], pret: bool, fete: bool, protege: f64, charge: f64, tire: bool, file: usize, t_file: f64, attente: f64, vise: usize, pause: f64, eclat: [f64; 10], clin: f64, secoue: f64, fusees: usize, t_fus: f64, t: f64, neuve: bool, releve: [f64; 2], manege: f64, ding: f64, demo: bool }
fn manche() -> Manche { Manche { score: 0., affiche: 0., mult: 1, restent: BILLES, niveau: 0, faits: 0, compte: [0; 4], lettres: [false; 4], pret: false, fete: false, protege: 0., charge: 0., tire: false, file: 0, t_file: 0., attente: 0., vise: 0, pause: 0., eclat: [0.; 10], clin: 0., secoue: 0., fusees: 0, t_fus: 0., t: 0., neuve: true, releve: [0.; 2], manege: 0., ding: 0., demo: false } }
/// un cadrage : l'œil, le point regardé, le glissement de l'image
#[derive(Clone, Copy)] struct Cadrage { p: V, c: V, x: f64, y: f64 }
pub struct Partie { pub m: Monde, f: Fete, pub p: Physique, g: Manche, de: De, pub ecran: Ecran, record: f64, t: f64, cam: Camera, scene: usize, jeu: Cadrage, pose: Cadrage, vu: Option<Cadrage>, hauteur: f64, cadre: (f64, f64), avant: u32, robot: Option<f64>, faits: Faits, /// depuis l'ouverture, pour les essais : billes coincées, sorties de la table, fêtes
    vus: (usize, usize, usize) }
pub fn ouvrir(fichier: &[u8], graine: u64, leger: bool, aspect: f64) -> Result<Partie, String> {
    let mut m = Monde::ouvrir(fichier)?; let mut de = De::nouveau(graine); let p = Physique::nouvelle((de.un() * 1e9) as u64); let f = Fete::nouvelle(&mut m, &p.rail, (de.un() * 1e9) as u64, leger); let (cam, scene) = (m.camera("cam"), m.scene("lieu")); let c = Cadrage { p: V(0., 1., 0.), c: V(0., 0., 0.), x: 0., y: 0. };
    let mut j = Partie { m, f, p, g: manche(), de, ecran: Ecran::Accueil, record: 0., t: 0., cam, scene, jeu: c, pose: c, vu: None, hauteur: 0., cadre: (0., 0.), avant: 0, robot: None, faits: Faits::default(), vus: (0, 0, 0) }; j.demo(); j.cadrer(aspect); j.animer(0.016); Ok(j)
}
fn ici(b: &Fait) -> V { vers(b.x, b.y, b.h) }
fn ou(b: bool) -> f64 { b as u8 as f64 }
impl Partie {
    /* ── Déroulement ── */
    fn table(&mut self) { self.p = Physique::nouvelle((self.de.un() * 1e9) as u64); self.g = manche(); }
    /// derrière la fiche, une bille joue toute seule
    fn demo(&mut self) { self.table(); self.g.demo = true; self.g.file = 1; self.bandeau(); }
    fn nouvelle(&mut self) { self.p.bille(DEPART.0, DEPART.1); self.p.trampo = [true; 2]; let g = &mut self.g; g.neuve = true; g.vise = (self.de.un() * 4.) as usize; g.attente = 0.; g.charge = 0.; g.tire = false; self.bandeau(); }
    /// les billes qui attendent au bas de la table
    fn bandeau(&mut self) { let n = self.g.restent.saturating_sub(matches!(self.ecran, Ecran::Jeu | Ecran::Pause) as usize); for (i, r) in self.f.rigole.iter().enumerate() { self.m[*r].vu = i < n; } }
    /// du plein jour (0) au soir de fête (1)
    pub fn heure(&mut self, n: f64) { self.f.heure(&mut self.m, n); }
    pub fn record(&mut self, r: f64) { self.record = r; }
    pub fn commencer(&mut self) { self.table(); self.ecran = Ecran::Jeu; self.nouvelle(); }
    pub fn pause(&mut self, oui: bool) { match (oui, self.ecran) { (true, Ecran::Jeu) => { self.lacher(); self.ecran = Ecran::Pause; } (false, Ecran::Pause) => self.ecran = Ecran::Jeu, _ => {} } }
    /// tout relâcher : fenêtre quittée, pause
    pub fn lacher(&mut self) { for f in &mut self.p.bat { f.on = false; } self.g.tire = false; self.g.charge = 0.; }
    fn finir(&mut self) { let s = self.g.score; let rec = s > self.record; self.record = self.record.max(s); self.lacher(); self.ecran = Ecran::Fin; self.faits.dire("fin", &[s, ou(rec)]); self.demo(); self.g.fusees = if rec { 9 } else { 3 }; }
    fn joue(&self) -> bool { self.ecran == Ecran::Jeu }
    fn son(&mut self, nom: &str, n: &[f64]) { if self.joue() { self.faits.dire_mot("son", &[nom], n); } }
    /// un mot au milieu de l'écran : roue, fete, mult, ding, sauve
    fn mot(&mut self, nom: &str, n: f64) { if self.joue() { self.faits.dire_mot("mot", &[nom], &[n]); } }
    /// le score monte, et le nombre s'envole de l'endroit touché
    fn points(&mut self, n: f64, o: V, gros: bool, c: &str) { if !self.joue() { return; } let n = n * self.g.mult as f64; self.g.score += n; let e = self.cam.projeter(o); self.faits.dire_mot("points", &[c], &[n, e.0, e.1, ou(gros)]); }
    fn eclaire(&mut self, g: usize, v: f64) { self.g.eclat[g] = v; }
    fn max(&self, k: usize) -> usize { match k { 0 => tours(self.g.niveau), 3 => 1, _ => 3 } } fn allumee(&self, k: usize) -> bool { self.g.compte[k] >= self.max(k) }

    /* ── Missions : quatre attractions à allumer, puis la grande roue ── */
    fn progres(&mut self, k: usize, o: V) {
        if self.g.fete || self.g.pret || self.g.demo || self.allumee(k) { return; } self.g.compte[k] += 1; self.faits.dire("tape", &[k as f64]); if !self.allumee(k) { return; }
        self.g.faits += 1; self.points(P_ATTRACTION, o, true, BUTS[k]); self.son("fini", &[]); self.g.clin = 1.; self.f.etincelles(o, 40, 7., Some(BUTS[k])); self.g.fusees += 1; if self.g.faits == 4 { self.g.pret = true; self.son("pret", &[]); self.mot("roue", 0.); }
    }
    fn feter(&mut self, n: usize) { self.g.pret = false; self.g.fete = true; self.vus.2 += 1; self.g.fusees += 7; self.g.protege = 14.; self.mot("fete", 0.); self.son("fete", &[]); self.faits.dire("musique", &[1.]); let a = self.f.angle; for k in [1, 2] { let b = self.p.bille(ROUE.x, ROUE.y); b.mode = Mode::Tenu; b.roue = Some(Voyage { t: 0.5, n: Some((n + k) % ROUE.nb), a }); b.couloir = false; } }
    fn fin_fete(&mut self) { let g = &mut self.g; g.fete = false; g.niveau += 1; g.faits = 0; g.compte = [0; 4]; self.faits.dire("musique", &[0.]); }
    fn evenement(&mut self, e: Fait) {
        let p = ici(&e); match e.quoi {
            Quoi::Bumper(i, a) => { self.f.taper(i, a); self.eclaire([MANEGE, GAUCHES, DROITES][i], 2.); self.f.etincelles(p, 9, 4.5, Some([ROSE, CIEL, ORANGE][i])); self.son("bumper", &[i as f64]); let q = BUMPERS[i]; self.points(P_BUMPER, vers(q.0, q.1, 1.), false, ""); self.g.secoue = (self.g.secoue + 0.3).min(1.); self.progres(0, vers(BUMPERS[0].0, BUMPERS[0].1, 1.5)); }
            Quoi::Fronde(i) => { self.f.repousser(i); self.f.etincelles(p, 5, 3., Some(CREME)); self.son("fronde", &[]); self.points(P_FRONDE, p, false, ""); }
            Quoi::Cible(i, n) => { let (x, y) = CIBLES[i]; let s = i / 3; let q = vers(x, y, 0.6); self.f.tomber(i); self.eclaire([CANARDS, BOITES][s], 1.8); self.f.etincelles(q, 12, 4., Some(["#9fe8ff", CREME][s])); self.son(["canards", "boites"][s], &[(i % 3) as f64]); self.points(P_CIBLE, q, false, ""); if n == 3 { self.g.releve[s] = 1.3; self.points(P_STAND, vers(x * 0.85, 8.25, 1.), true, ""); if self.g.compte[s + 1] >= 3 || self.g.fete || self.g.pret { self.son("fini", &[]); } } if n > self.g.compte[s + 1] { self.progres(s + 1, vers(x * 0.9, 8.25, 0.8)); } }
            Quoi::Lettre(n) => { if !self.joue() { return; } let q = vers(LETTRES[n].0, LETTRES[n].1, 0.3); if self.g.neuve && n == self.g.vise { self.points(P_ADRESSE, q, true, MENTHE); self.son("gros", &[]); self.f.etincelles(q, 24, 5., None); } self.g.neuve = false; if self.g.lettres[n] { return self.son("borne", &[]); }
                self.g.lettres[n] = true; self.points(P_LETTRE, q, false, ""); self.son("lettre", &[n as f64]); if self.g.lettres.iter().all(|l| *l) { self.g.ding = 1.2; self.points(P_DING, vers(0., 14.6, 0.5), true, ROSE); if self.g.mult < 5 { self.g.mult += 1; self.mot("mult", self.g.mult as f64); } else { self.mot("ding", 0.); } self.son("gros", &[]); self.eclaire(MOTS, 2.5); self.f.etincelles(vers(0., 15.3, 0.4), 40, 7., None); } }
            Quoi::Rampe => { self.eclaire(RAMPES, 3.); self.son("rampe", &[]); if self.g.fete { self.points(P_JACKPOT, p, true, MENTHE); self.son("gros", &[]); self.g.fusees += 2; } else { self.points(P_RAMPE, p, true, ""); } self.progres(3, p); }
            Quoi::Roue => { self.eclaire(ROUES, 3.); self.son("roue", &[]); if self.g.fete { self.points(P_JACKPOT, p, true, ORANGE); self.son("gros", &[]); self.g.fusees += 2; } else { self.points(P_ROUE, p, true, ""); } }
            Quoi::Trampo(i) => { self.f.rebondir(i); self.son("trampo", &[]); self.f.etincelles(vers(TRAMPO[i].0, TRAMPO[i].1, 0.3), 18, 5., Some(MENTHE)); }
            Quoi::Lance(f) => self.son("lance", &[f]), Quoi::Batteur { v, monte } => if monte { self.son("frappe", &[v]); }, Quoi::Mur(v) => self.son("mur", &[v]), Quoi::Borne => self.son("borne", &[]), Quoi::Billes => self.son("billes", &[]),
            Quoi::Perdue(n) => { if self.g.demo { self.g.file += 1; return; } if self.g.protege > 0. { self.g.file += 1; self.son("sauve", &[]); return self.mot("sauve", 0.); } let n = n + self.g.file; if n > 1 { return; } if self.g.fete { self.fin_fete(); } if n > 0 { return; } self.son("perdue", &[]); self.g.restent -= 1; self.g.pause = 1.1; self.bandeau(); }
            Quoi::Coincee => self.vus.0 += 1, Quoi::Sortie => self.vus.1 += 1, Quoi::Secousse => {}
        }
    }
    fn regles(&mut self, dt: f64) {
        self.g.t += dt; for s in 0..2 { if self.g.releve[s] > 0. { self.g.releve[s] -= dt; if self.g.releve[s] <= 0. { for c in &mut self.p.cibles[s * 3..s * 3 + 3] { c.leve = true; } } } }
        if self.g.ding > 0. { self.g.ding -= dt; if self.g.ding <= 0. { self.g.ding = 0.; self.g.lettres = [false; 4]; } } if self.g.pause > 0. { self.g.pause -= dt; if self.g.pause <= 0. { if self.g.restent == 0 { return self.finir(); } self.nouvelle(); } }
        // la protection commence quand la bille arrive sur le plateau
        let w = self.p.attend().copied(); let couloir = self.p.billes.iter().any(|b| b.couloir); if w.is_none() && !couloir { self.g.protege = (self.g.protege - dt).max(0.); }
        if self.g.file > 0 { self.g.t_file -= dt; if self.g.t_file <= 0. && !couloir { self.g.file -= 1; self.g.t_file = 0.5; self.p.bille(DEPART.0, DEPART.1).auto = true; } }
        match w { Some(b) if b.auto => { if let Some(b) = self.p.trouve(b.id) { b.auto = false; } let f = self.de.entre(0.3, 1.); self.p.lancer(b.id, f); } Some(_) => if !self.g.demo { self.g.attente += dt; if self.g.tire { let c = self.g.charge; self.g.charge = (c + dt / 0.85).min(1.); let n = self.g.charge; if (c * 8.) as i32 != (n * 8.) as i32 { self.son("tend", &[n]); } } }, None => { self.g.charge = (self.g.charge - dt * 14.).max(0.); self.g.attente = 0.; } }
        // voyage en grande roue
        let mut actif = false; for i in 0..self.p.billes.len() { let mut b = self.p.billes[i]; let Some(mut r) = b.roue else { continue }; r.t += dt; actif = true; b.roue = Some(r); if r.t < 0.4 { b.h = RB - r.t * 1.8; b.y += dt * 1.2; self.p.billes[i] = b; continue; }
            let n = match r.n { Some(n) => n, None => { let n = self.f.basse(); r.n = Some(n); r.a = self.f.angle; b.roue = Some(r); if self.g.pret { self.p.billes[i] = b; self.feter(n); break; } n } }; let q = self.f.nacelle(n); (b.x, b.y, b.h) = (q.0, -q.2, q.1);
            if self.f.angle - r.a > 5. && sin(self.f.tour(n)) < -0.93 { b.roue = None; b.couloir = false; let d = &mut self.de; let x = LETTRES[(d.un() * 4.) as usize].0 + d.entre(-0.2, 0.2); let vx = d.entre(-1., 1.); Physique::vol(&mut b, x, 16.5, 0.75, 1.1, vx, -3.); self.f.etincelles(q, 12, 4., None); } self.p.billes[i] = b; }
        self.f.elan += (if actif { 2.5 } else if self.g.pret { 0.9 } else { 0.25 } - self.f.elan) * amorti(dt, if actif { 5. } else { 1.5 });
    }
    fn tendre(&mut self) { if self.p.attend().is_some_and(|b| !b.auto) { self.g.tire = true; self.g.charge = 0.; } }
    fn tirer(&mut self) { if !self.g.tire { return; } let Some(b) = self.p.attend().map(|b| b.id) else { return }; self.g.tire = false; self.p.lancer(b, self.g.charge); self.g.protege = PROTEGE; }
    /// ce que les doigts changent, depuis la dernière image
    fn commandes(&mut self, touches: u32) {
        let avant = std::mem::replace(&mut self.avant, touches); if !self.joue() { return; }
        for i in 0..2 { let v = touches >> i & 1 > 0; if v == (avant >> i & 1 > 0) || self.p.bat[i].on == v { continue; } self.p.bat[i].on = v; self.son(if v { "batteur" } else { "lache" }, &[]); if v && self.p.attend().is_none() { if i > 0 { self.g.lettres.rotate_right(1); } else { self.g.lettres.rotate_left(1); } } }
        match (avant & T_RESSORT > 0, touches & T_RESSORT > 0) { (false, true) => self.tendre(), (true, false) => self.tirer(), _ => {} }
    }
    /// joue tout seul, de 0 (personne ne joue) à 1 ; en dessous de 0, s'arrête
    pub fn robot(&mut self, adresse: f64) { self.robot = (adresse >= 0.).then_some(adresse); if self.robot.is_none() { self.lacher(); } }

    /* ── Image ── */
    fn lumieres(&mut self, dt: f64) {
        let (t, g) = (self.t, &mut self.g); g.clin = (g.clin - dt).max(0.); for e in &mut g.eclat { *e *= exp(-dt * 4.5); } let tout = g.fete || g.demo; let b = |v: f64| t * v % 1. < 0.5; let on: [bool; 4] = std::array::from_fn(|k| self.allumee(k)); let g = &mut self.g; g.manege += (ou(tout || on[0]) - g.manege) * amorti(dt, 2.); let faits = g.faits as f64;
        let si = |k: usize, v: f64, sinon: f64| if tout || on[k] { v } else { sinon }; let mut but = [if tout { 1. } else { 0.55 + g.clin }, si(0, 1.15, 0.15 + 0.5 * g.compte[0] as f64 / tours(g.niveau) as f64), si(1, 1.15, 0.15), si(2, 1.15, 0.15), si(3, 1.15, 0.15), if tout { 1.2 } else if g.pret { if b(4.) { 1.7 } else { 0.5 } } else { 0.12 + faits * 0.13 }, si(0, 1.1, 0.3), si(0, 1.1, 0.3), 0.75 + faits * 0.1, if tout { 1. } else { 0.5 }]; for (v, e) in but.iter_mut().zip(g.eclat) { *v += e; }
        let mut l = [0.; 17]; for i in 0..4 { l[V_LETTRE + i] = ou(if g.ding > 0. { b(7.) } else if g.lettres[i] { true } else if g.neuve && !g.demo && i == g.vise { b(3.) } else { tout && ((t * 4.) as usize + i) % 4 == 0 }); l[V_MULT + i] = ou(g.mult >= i + 2 || g.demo && (t * 3.) as usize % 4 == i); }
        l[V_RAMPE] = ou(if g.fete || !g.demo && !on[3] && !g.pret { b(2.4) } else { tout }); l[V_ROUE] = ou(if g.fete { b(5.) } else if g.pret { b(6.) } else { tout }); for i in 0..6 { l[V_CIBLE + i] = ou(self.p.cibles[i].bas); } l[V_COEUR] = ou(!g.demo && (self.p.attend().is_some() || g.protege > 3. || g.protege > 0. && b(5.))); let fete = g.fete; self.f.eclairer(&mut self.m, dt, &but, &l, fete);
        if self.g.fusees > 0 { self.g.t_fus -= dt; if self.g.t_fus <= 0. { self.g.fusees -= 1; let d = &mut self.de; self.g.t_fus = d.entre(0.22, 0.5); let s = if d.un() < 0.5 { -1. } else { 1. }; let jeu = self.ecran == Ecran::Jeu; let o = if !jeu { V(d.entre(-9., 6.), d.entre(6., 9.), -d.entre(22., 27.)) } else if self.cam.aspect < 1. { V(d.entre(-4.5, 5.), d.entre(1., 4.), -d.entre(22., 25.)) } else { V(0.5 + s * d.entre(9.5, 13.), d.entre(1., 4.), -d.entre(6., 19.)) }; self.f.fusee(o); if jeu || self.ecran == Ecran::Fin { self.faits.dire_mot("son", &["fusee"], &[]); } } }
    }
    fn animer(&mut self, dt: f64) {
        self.t += dt; let t = self.t; self.f.bouger(&mut self.m, dt, t, &self.p, self.g.manege, self.g.charge); self.lumieres(dt); self.f.briller(&mut self.m, dt); self.camera(dt); self.f.rouler(&mut self.m, dt, t, &self.p, self.g.fete); if self.joue() { let g = &mut self.g; g.affiche += (g.score - g.affiche) * amorti(dt, 12.); if g.score - g.affiche < 6. { g.affiche = g.score; } }
    }
    /// hauteur de la page, en points de page : un écran bas montre moins de décor, un écran debout garde la place du score
    pub fn fenetre(&mut self, h: f64) { self.hauteur = h; }
    /// la caméra se place toute seule pour que tout le plateau tienne dans l'écran, debout comme couché
    fn cadrer(&mut self, aspect: f64) {
        let h = if self.hauteur > 0. { self.hauteur } else if aspect < 1. { 844. } else { 840. }; if self.cadre == (aspect, h) { return; } self.cadre = (aspect, h); self.vu = None; self.cam.aspect = aspect; self.cam.fov = 26.; let r = aspect; let c = |l: &[[f64; 3]]| l.iter().map(|p| vers(p[0], p[1], p[2])).collect::<Vec<V>>();
        let coins = c(&[[-5.45, -1., 0.6], [6.35, -1., 0.6], [-5.45, 12.4, 0.6], [6.35, 12.4, 0.6], [-4., 18.9, 3.6], [ROUE.x - 2.4, 20.8, 5.2], [ROUE.x + 2.5, 20.8, 5.2], [ROUE.x, 20.4, 6.]]); let bas = c(&[[-5.45, -0.5, 0.6], [6.35, -0.5, 0.6], [-5.45, 12.4, 0.6], [6.35, 12.4, 0.6], [ROUE.x, 20., 4.4]]); let k = self.cam;
        (self.jeu, self.pose) = if r < 1. { (cadrage(k, borne(1.04 - (r - 0.46) * 0.7, 0.84, 1.04), [-0.97, 0.97, -0.98, 1. - 2. * 128. / h], 0., &coins), cadrage(k, 0.3, [-1.1, 1.1, -0.22, 0.7], 0.2, &coins)) } else { (if h < 480. { cadrage(k, 0.78, [-0.98, 0.98, -0.99, 0.97], 0., &bas) } else { cadrage(k, 0.84, [-0.98, 0.98, -0.97, 0.95], 0., &coins) }, cadrage(k, 0.27, [if r > 1.5 { -0.3 } else { -0.2 }, 1.03, -0.98, 0.66], 0.24, &coins)) };
    }
    fn camera(&mut self, dt: f64) {
        let en_jeu = matches!(self.ecran, Ecran::Jeu | Ecran::Pause); let s = self.scene; self.m.scenes[s].bas = if en_jeu { 0.62 } else { 0.3 }; let o = if en_jeu { self.jeu } else { self.pose }; let v = match self.vu { Some(v) => { let k = amorti(dt, 3.6); Cadrage { p: v.p.vers(o.p, k), c: v.c.vers(o.c, k), x: mel(v.x, o.x, k), y: mel(v.y, o.y, k) } } None => o }; self.vu = Some(v);
        self.g.secoue = (self.g.secoue - dt * 5.).max(0.); let s = self.g.secoue * 0.035; viser(&mut self.cam, &Cadrage { x: v.x + sin(self.t * 71.) * s * 0.1, y: v.y + cos(self.t * 83.) * s * 0.16, ..v });
    }
}
fn viser(c: &mut Camera, o: &Cadrage) { c.p = o.p; c.vers(o.c); c.decale = [-o.x / 2., o.y / 2.]; }
/// recule jusqu'à ce que tous les coins tiennent dans le rectangle (gauche, droite, bas, haut, de −1 à 1), vus de cette inclinaison et de ce côté
fn cadrage(mut cam: Camera, inclin: f64, [x0, x1, y0, y1]: [f64; 4], cote: f64, coins: &[V]) -> Cadrage {
    let c = vers(0.45, 9.2, 0.5); let dir = V(sin(cote) * cos(inclin), sin(inclin), cos(cote) * cos(inclin)); let mut essai = |d: f64| { let o = Cadrage { p: c + dir * d, c, x: 0., y: 0. }; viser(&mut cam, &o); let mut b = [9f64, -9., 9., -9.]; for q in coins { let e = cam.projeter(*q); b = [b[0].min(e.0), b[1].max(e.0), b[2].min(e.1), b[3].max(e.1)]; } (o, b) };
    let (mut a, mut b) = (12., 160.); for _ in 0..26 { let m = (a + b) / 2.; let e = essai(m).1; if e[1] - e[0] <= x1 - x0 && e[3] - e[2] <= y1 - y0 { b = m; } else { a = m; } } let (o, e) = essai(b); Cadrage { x: (x0 + x1) / 2. - (e[0] + e[1]) / 2., y: (y0 + y1) / 2. - (e[2] + e[3]) / 2., ..o }
}
impl Regles for Partie {
    /// touches : 1 batteur gauche, 2 batteur droit, 4 ressort (tenir, puis relâcher)
    fn avancer(&mut self, dt: f64, touches: u32, aspect: f64) {
        self.cadrer(aspect); self.commandes(touches); if self.ecran == Ecran::Pause || dt <= 0. { return self.camera(0.); }
        if self.g.demo { self.p.robot(1.); } else if let Some(a) = self.robot { self.p.robot(a); if self.p.attend().is_some_and(|b| !b.auto) { self.g.tire = true; if self.g.charge > 0.3 + (self.g.vise + self.g.restent) as f64 * 0.1 { self.tirer(); } } }
        self.p.ajouter(dt); loop { for e in std::mem::take(&mut self.p.faits) { self.evenement(e); } if !self.p.un() { break; } } self.regles(dt); self.animer(dt);
    }
    fn monde(&mut self) -> &mut Monde { &mut self.m }
    fn image(&self) -> Image { let d = (self.cam.p - self.vu.map_or(V(0., 0., 0.), |v| v.c)).long(); Image { ombre: teinte("#2a3d6e"), temps: self.t, ..Image::simple(self.scene, self.cam, [d + 12., d + 40., d + 150.], 2.8, (0.55 + self.f.nuit * 0.35) * 0.8, 1.1 * 0.95, 1.02) } }
    /// ["son", nom, …], ["points", couleur, nombre, x, y, gros] (x et y de −1 à 1), ["mot", nom, n], ["tape", attraction], ["musique", fête], ["fin", score, record battu]
    fn faits(&mut self) -> String { self.faits.json() }
    /// score, score affiché, billes restantes, progrès des quatre attractions puis de la roue (0 à 1), roue prête, fête, conseil de lancer, une bille attend, écran (0 accueil, 1 jeu, 2 pause, 3 fin), coup double à quintuple, tours finis, billes en jeu, coincées, sorties
    fn tableau(&self) -> Vec<f64> { let g = &self.g; let p = |k: usize| (g.compte[k] as f64 / self.max(k) as f64).min(1.); vec![g.score, g.affiche, g.restent as f64, p(0), p(1), p(2), p(3), if g.pret || g.fete { 1. } else { g.faits as f64 / 4. }, ou(g.pret), ou(g.fete), ou(g.attente > 0.7 && !g.tire), ou(self.joue() && self.p.attend().is_some()), self.ecran as u8 as f64, g.mult as f64, g.niveau as f64, self.p.billes.len() as f64, self.vus.0 as f64, self.vus.1 as f64] }
}
#[cfg(test)] mod essais;
