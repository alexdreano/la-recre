//! Le déroulement : on pose, on lâche, la bille rate ou tombe dans la tasse ; niveaux, étoiles et bac libre.
use crate::{atelier::*, bete::{ESPECES, Humeur2 as H}, niveaux::*, physique::{DT, Fait, LARG, Matiere, borne}, pieces::*, scene::*};
use libm::{exp, sin};
use std::{cell::Cell, collections::HashSet};
use vivant::{Camera, De, Faits, Image, Monde, Regles, V, Vers, amorti};

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Ecran { Accueil, Jeu, Pause, Fin }
/// on pose, la bille roule, elle est dans la tasse, elle a raté
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Phase { Pose, Essai, Fete, Rate }
const TRAITS: [&str; 4] = ["#f2407a", "#6a4df0", "#0f9f86", "#ff7a2f"];
const CONFETTIS: [&str; 6] = ["#ff7f8f", "#8fe0ff", "#ffffff", "#b7f09a", "#ffc27a", "#c7a6ff"];
/// ce que l'essai donnera : on le sait dès le départ, pour le ralenti et pour l'animal inquiet
struct Futur { fin: Option<Fin>, t: f64 }
pub struct Partie {
    pub sc: Scene, pub at: Atelier, niveaux: Vec<Niveau>, pub n: Niveau, pub choix: usize, pub poses: Vec<Pose>, pub ecran: Ecran, pub phase: Phase, pub mode: usize, essai: Essai, reste: f64, trace: Vec<Chemin>, futur: Option<Futur>, vus: HashSet<usize>,
    espece: usize, fini: f64, gain: u8, allume: u8, ralenti: f64, tapes: u32, pub essais: u32, garde: Vec<Vec<Pose>>, joie: f64, peur: bool, pub t: f64, but: Rect, cadre: Rect, leger: bool, image: u32, faits: Faits, robot: Option<usize>, pub cote: Cell<f64>,
}
/// `leger` : au doigt
pub fn ouvrir(fichier: &[u8], graine: u64, leger: bool, aspect: f64) -> Result<Partie, String> {
    let sc = Scene::neuve(fichier, graine, aspect)?; let (n, poses) = vitrine(); let essai = Essai::neuf(&n, &poses); let but = rect_plein(sc.fenetre[0], sc.fenetre[1]);
    let mut p = Partie { sc, at: Atelier::default(), niveaux: niveaux(), n, choix: 0, poses, ecran: Ecran::Accueil, phase: Phase::Pose, mode: 1, essai, reste: 0., trace: vec![], futur: None, vus: HashSet::new(), espece: 9, fini: 0., gain: 0, allume: 0, ralenti: 1., tapes: 0, essais: 0, garde: vec![vec![]; 24], joie: 0., peur: false, t: 0., but, cadre: but, leger, image: 0, faits: Faits::default(), robot: None, cote: Cell::new(0.) };
    p.accueil(); p.viser(but, true); Ok(p)
}
impl Partie {
    pub fn actif(&self) -> bool { self.ecran == Ecran::Jeu && self.phase == Phase::Pose }
    fn debout(&self) -> bool { self.sc.fenetre[0] < self.sc.fenetre[1] }
    /// un bruit ; rien ne s'entend à l'accueil ni derrière la fiche de fin
    pub fn son(&mut self, nom: &str) { if self.ecran == Ecran::Jeu { self.faits.dire(nom, &[]); } }
    fn son_de(&mut self, nom: &str, n: &[f64]) { if self.ecran == Ecran::Jeu { self.faits.dire(nom, n); } }
    pub fn dit_pose(&mut self, k: Genre) { if self.ecran == Ecran::Jeu { self.faits.dire_mot("pose", &[k.nom()], &[]); } }
    fn choc(&mut self, mat: &str, genre: Matiere, v: f64) { if self.ecran == Ecran::Jeu { self.faits.dire_mot("choc", &[mat, genre.nom()], &[v]); } }

    /* ── Installer un niveau, le bac libre ou le circuit de l'accueil ── */
    /// combien il reste de cet objet à poser
    pub fn reste(&self, k: Genre) -> usize { if self.n.libre { return if self.poses.len() < 40 { 99 } else { 0 }; } let s = self.n.stock.iter().find(|s| s.0 == k).map_or(0, |s| s.1).saturating_sub(self.poses.iter().filter(|p| p.k == k).count()); if self.mode == 2 { s.min(self.n.peu.saturating_sub(self.poses.len())) } else { s } }
    fn installer(&mut self, n: Niveau, mut poses: Vec<Pose>, rang: Option<usize>) {
        for p in &mut poses { p.id = self.at.numero(); } self.at.raz(); self.sc.loupe = None; self.n = n; self.poses = poses; self.trace.clear(); self.futur = None; self.robot = None; self.phase = Phase::Pose; self.allume = 0; self.fini = 0.; self.joie = 0.;
        let l: Vec<usize> = (0..ESPECES.len()).filter(|e| *e != self.espece).collect(); self.espece = l[((self.sc.de.un() * l.len() as f64) as usize).min(l.len() - 1)]; self.sc.ouvrir(&self.n, rang, self.espece); self.sc.trace(&[], None, 1.); self.recadrer(0., 5., 1.); self.refaire();
    }
    fn recadrer(&mut self, x: f64, y: f64, z: f64) { let v = &mut self.sc.vue; (v.cx, v.cy, v.cz) = (x, y, z); }
    fn refaire(&mut self) { self.sc.objets(&self.poses); self.essai = Essai::neuf(&self.n, &self.poses); self.sc.suivre(&self.essai); }
    /// les poses ont changé ; `fixe` : la réserve ou la tasse aussi
    pub fn changer(&mut self, fixe: bool) { if fixe { self.sc.situer(&self.n); } self.refaire(); if self.at.conseil.is_some() { self.conseiller(); } if self.n.libre && !self.at.glisse() && self.ecran == Ecran::Jeu { self.faits.dire("bac", &[]); } }
    fn repeindre(&mut self) { let r = (!self.n.libre).then_some(self.choix); self.sc.ouvrir(&self.n, r, self.espece); self.changer(false); }
    pub fn accueil(&mut self) { self.ecran = Ecran::Accueil; self.garde = vec![vec![]; 24]; let (n, p) = vitrine(); self.installer(n, p, None); self.essai.lacher(&self.n); self.sc.bete.humeur(H::Suit); }
    /// `guide` : montrer d'office le premier contour
    pub fn commencer(&mut self, i: usize, guide: bool) { let i = i.min(23); self.choix = i; self.essais = 0; self.ecran = Ecran::Jeu; let (n, p) = (self.niveaux[i].clone(), self.garde[i].clone()); self.installer(n, p, Some(i)); if self.mode == 0 || guide { self.conseiller(); } }
    pub fn recommencer(&mut self) { self.garde[self.choix].clear(); let g = self.at.conseil.is_some(); self.commencer(self.choix, g); }
    /// le bac libre, tel qu'on l'avait laissé ; `garde` : ce qu'avait rendu `garder_bac`, ou rien
    pub fn bac(&mut self, garde: &str) {
        self.ecran = Ecran::Jeu; let (mut n, mut poses) = vitrine(); let v: serde_json::Value = serde_json::from_str(garde).unwrap_or_default(); let deux = |v: &serde_json::Value| Some([v[0].as_f64().filter(|v| v.is_finite())?, v[1].as_f64().filter(|v| v.is_finite())?]);
        if let Some(l) = v["poses"].as_array() {
            if let Some(l) = v["lieu"].as_str().map(Lieu::de) { n.lieu = l; } if let Some(b) = v["bille"].as_str().map(Matiere::de) { n.bille = b; } let (wd, wb) = (LARG / 2. - 0.55, LARG / 2. - 1.15); if let Some([x, y]) = deux(&v["depart"]) { n.depart = [borne(x, -wd, wd), borne(y, 2., 9.1)]; } if let Some([x, y]) = deux(&v["but"]) { n.but = [borne(x, -wb, wb), borne(y, 0.3, 7.8)]; }
            poses = l.iter().filter_map(|p| { let k = Genre::de(p["k"].as_str()?).filter(|k| GENRES.contains(k))?; let [x, y] = deux(&serde_json::json!([p["x"], p["y"]]))?; Some(pose(k, borne(x, -LARG / 2., LARG / 2.), borne(y, 0., 10.), p["a"].as_f64().unwrap_or(0.), if p["m"].as_f64() == Some(-1.) { -1. } else { 1. })) }).take(40).collect();
        }
        self.installer(n, poses, None);
    }
    pub fn garder_bac(&self) -> String { let r = |v: f64| (v * 1000.).round() / 1000.; let l: Vec<_> = self.poses.iter().map(|p| serde_json::json!({ "k": p.k.nom(), "x": r(p.x), "y": r(p.y), "a": p.a, "m": p.m })).collect(); serde_json::json!({ "lieu": self.n.lieu.id(), "bille": self.n.bille.nom(), "depart": self.n.depart, "but": self.n.but, "poses": l }).to_string() }
    pub fn autre_bille(&mut self) { if !self.actif() || !self.n.libre { return; } let l = Matiere::TOUTES; let i = l.iter().position(|b| *b == self.n.bille).unwrap_or(0); self.n.bille = l[(i + 1) % l.len()]; self.choc("bille", self.n.bille, 6.); self.repeindre(); }
    pub fn autre_lieu(&mut self) { if !self.actif() || !self.n.libre { return; } self.n.lieu = Lieu::TOUS[(self.n.lieu as usize + 1) % 4]; self.repeindre(); }

    /* ── Coup de pouce : le contour d'un objet à sa bonne place ── */
    pub fn aide(&self) -> bool { !self.n.libre && (self.mode == 0 || self.essais >= 3) }
    pub fn conseiller(&mut self) {
        let mut reste = self.poses.clone(); self.at.conseil = None; let Some(sol) = self.n.sols.first() else { return };
        for s in sol { let i = reste.iter().position(|p| p.k == s.k && (p.x - s.x).hypot(p.y - s.y) < 0.28 && (p.k.droit() || ((p.a - s.a + 540.) % 360. - 180.).abs() < 5.) && p.m == s.m); if let Some(i) = i { reste.remove(i); } else { self.at.conseil = Some(*s); return; } }
    }
    pub fn pouce(&mut self) { if self.actif() && self.aide() { if self.at.conseil.is_some() { self.at.conseil = None; } else { self.conseiller(); } } }

    /* ── L'essai ── */
    /// la barre d'espace : lâcher la bille, en lâcher une autre au bac libre, ou revenir aux objets
    pub fn espace(&mut self) { if self.ecran != Ecran::Jeu { return; } match self.phase { Phase::Pose => self.lancer(), Phase::Essai if !self.n.libre => self.arreter(false), Phase::Essai => if self.essai.m.billes.len() < 14 { self.essai.lacher(&self.n); } else { self.son("non"); }, _ => {} } }
    pub fn lancer(&mut self) {
        if !self.actif() || self.at.glisse() { return; } if self.poses.iter().any(|p| gene(p, &obstacles(&self.n, &self.poses, Some(p.id))).is_some_and(|g| g[2] > 0.12)) { return self.son("non"); }
        self.at.sel = None; self.son("debut"); self.vus.clear(); self.essai = Essai::neuf(&self.n, &self.poses); self.sc.suivre(&self.essai); let ancien = std::mem::take(&mut self.trace); self.sc.trace(&ancien, None, 0.35); (self.reste, self.fini, self.tapes, self.allume) = (0., 0., 0, 0);
        if self.n.libre { self.essai.lacher(&self.n); self.futur = None; } else { let mut f = Essai::neuf(&self.n, &self.poses); let fin = f.jouer(&self.n); self.futur = Some(Futur { fin, t: f.m.t }); } self.sc.bete.humeur(H::Suit); self.phase = Phase::Essai;
    }
    pub fn arreter(&mut self, rate: bool) { if self.ecran != Ecran::Jeu || self.phase == Phase::Pose { return; } self.phase = Phase::Pose; self.allume = 0; let p = self.essai.m.billes.iter().rfind(|b| b.perdue).filter(|_| rate).map(|b| [b.x, b.y]); self.sc.trace(&self.trace, p, 1.); self.refaire(); self.recadrer(0., 5., 1.); self.sc.bete.humeur(H::Attend); if self.at.conseil.is_some() { self.conseiller(); } }
    fn confettis(&mut self) { let but = self.n.but; for i in 0..if self.leger { 26 } else { 44 } { let d = &mut self.sc.de; let (p, vx, vy, v, t) = (V(but[0] + (d.un() - 0.5) * 1.4, but[1] + 1.1, 0.6), (d.un() - 0.5) * 7., 5. + d.un() * 7., 1.6 + d.un(), 0.1 + d.un() * 0.1); self.sc.grain(p, vx, vy, v, CONFETTIS[i % 6], t, Vol { g: 9., f: 1.1, a: 0.9, plein: true }); } }
    /// premier passage sur cet objet : la gamme monte d'une note
    fn monte(&mut self, i: Option<usize>) { if let Some(i) = i && self.vus.insert(i) { self.son("monte"); } }
    fn evenement(&mut self, e: crate::physique::Evt) {
        match e.k {
            Fait::Eveil => {}
            Fait::Choc => { self.monte(e.piece); self.choc(e.mat.nom(), e.genre, e.v); if let Some(q) = e.piece.and_then(|i| self.sc.modele(&self.essai, i)) { q.choc = q.choc.max(e.v); } if e.v > 4.5 { self.sc.gerbe(e.x, e.y, (e.v as usize).min(7), &[e.mat.poudre()], e.v * 0.16, Vol { g: 2., f: 3., a: 0.5, plein: false }); } }
            Fait::Clac => self.son_de("clac", &[e.v]), Fait::Toc => self.son_de("toc", &[e.v]), Fait::Cran => self.son("cran"), Fait::Lache => self.son("lache"),
            Fait::Ressort => { if let Some(q) = e.piece.and_then(|i| self.sc.modele(&self.essai, i)) { q.tir = true; } self.son("ressort"); self.sc.gerbe(e.x, e.y, 8, &["#fff", "#ffd9a0"], 3., GERBE); }
            Fait::Cone | Fait::Cuillere | Fait::Aimant => { self.son(match e.k { Fait::Cone => "cone", Fait::Cuillere => "cuillere", _ => "aimant" }); self.monte(e.piece); }
            Fait::Bouton => { if let Some(q) = e.piece.and_then(|i| self.sc.modele(&self.essai, i)) { q.appuye = true; } self.son("bouton"); self.sc.gerbe(e.x, e.y + 0.3, 12, &["#ff8a7a", "#fff"], 3., GERBE); }
            // une cloche frappée très vite fait un feu d'artifice
            Fait::Cloche => { let f = borne(if e.vx == 0. { 1. } else { e.vx } * 1.1, -7., 7.); self.sc.frapper(f); self.son_de("cloche", &[e.v / 6.]); let (n, c): (_, &[&str]) = if e.v > 9. { (44, &["#ff9ad0", "#8fe6ff", "#fff", "#b9f5a0"]) } else { (22, &["#ffe6a0", "#fff", "#ffc070"]) }; self.sc.gerbe(e.x, e.y, n, c, 4.5, GERBE); self.allume = 2 | (self.essai.rentrees > 0) as u8; }
            Fait::But => { self.son_de("but", &[e.v]); let [x, y] = self.n.but; self.sc.gerbe(x, y + 1., 18, &["#fff", "#c9f0ff", "#ffc2d0"], 4., GERBE); if self.ecran == Ecran::Accueil { self.sc.bete.humeur(H::Joie); self.joie = 1.6; } else if self.n.libre && self.ecran == Ecran::Jeu && self.phase == Phase::Essai { self.reussir(); } }
            Fait::Perdue => if self.n.libre { self.son("non"); self.sc.bete.humeur(H::Triste); self.joie = 1.; }
            Fait::Gagne => { self.gain = 1 | (self.essai.cloche as u8) << 1 | ((self.poses.len() <= self.n.peu) as u8) << 2; self.allume = self.gain; self.reussir(); }
            Fait::Perdu => { self.fini = 0.001; self.essais += 1; self.sc.bete.humeur(H::Triste); self.son("perdu"); let [x, y] = self.n.but; let d = self.essai.m.billes.iter().filter(|b| !b.dort).map(|b| (b.x - x).hypot((b.y - y) * 0.7)).fold(9e9, f64::min); if d < 1.9 { self.son("presque"); } self.phase = Phase::Rate; }
        }
    }
    fn reussir(&mut self) { self.fini = 0.001; self.sc.bete.humeur(H::Joie); self.son("gagne"); self.confettis(); self.phase = Phase::Fete; }
    fn simuler(&mut self, dt: f64) {
        let mut v = 1.; if let Some(f) = &self.futur && f.fin == Some(Fin::Gagne) && self.fini == 0. { let r = f.t - self.essai.m.t; if r < 1.05 && r > 0.2 { v = 0.34; } } self.ralenti += (v - self.ralenti) * amorti(dt, 12.); self.reste += dt.min(0.05) * self.ralenti; let mut n = 0;
        while self.reste >= DT && n < 110 {
            n += 1; self.reste -= DT; self.essai.pas(&self.n); for e in std::mem::take(&mut self.essai.m.evts) { self.evenement(e); }
            if self.essai.m.n % 40 == 0 { for b in self.essai.m.billes.iter().filter(|b| !b.dort && b.but == 0. && !b.finie) { let i = self.trace.iter().position(|l| l.id == b.id).unwrap_or_else(|| { self.trace.push(Chemin { id: b.id, pts: vec![], c: TRAITS[b.rang % 4] }); self.trace.len() - 1 }); let l = &mut self.trace[i].pts; if l.len() < 500 { l.push(V(b.x, b.y, b.z)); } } }
        }
        if n >= 110 { self.reste = 0.; } for q in self.sc.fixes.iter_mut().chain(&mut self.sc.poses) { q.marche = true; }
        // au bac libre, les billes arrivées s'en vont
        if self.n.libre { let mut i = self.essai.m.billes.len(); while i > 0 { i -= 1; let b = &mut self.essai.m.billes[i]; if !b.finie { continue; } b.age += dt; if b.age > if b.gagne { 2.6 } else { 3.4 } { let (x, y, g) = (b.x, b.y, b.gagne); if g { self.son("miam"); } self.sc.gerbe(x, y, 8, &["#fff"], 2., GERBE); self.essai.m.billes.remove(i); } } let n = self.trace.len().saturating_sub(6); self.trace.drain(..n); }
        self.sc.synchro(&self.essai);
    }

    /* ── Petites surprises : on peut toucher le gourmand, la cloche et la réserve ── */
    pub fn tape(&mut self, m: [f64; 2]) {
        let (g, d) = (self.sc.bete.p, self.n.depart);
        if (m[0] - g.0).abs() < 0.75 && m[1] > g.1 + 0.7 && m[1] < g.1 + 2.4 { self.son_de("couic", &[(self.tapes % 6) as f64]); self.sc.bete.humeur(H::Joie); self.joie = 0.9; self.tapes += 1; if self.tapes % 5 == 0 { for i in 0..14 { let d = &mut self.sc.de; let (vx, vy) = ((d.un() - 0.5) * 4., 3. + d.un() * 4.); self.sc.grain(V(g.0, g.1 + 1.6, 0.5), vx, vy, 1.6, ["#ff8fae", "#ffc2d2"][i % 2], 0.16, Vol { g: 3., f: 0., a: 0.9, plein: true }); } } }
        else if self.n.cloche.is_some_and(|[x, y]| (m[0] - x).hypot(m[1] - y) < 0.5) { self.sc.frapper(5.); self.son_de("cloche", &[0.3]); }
        else if (m[0] - d[0]).hypot(m[1] - d[1] - 0.9) < 0.7 { self.sc.teinte = (self.sc.teinte + 1) % 5; let t = self.sc.teinte as f64; self.faits.dire("teinte", &[t]); self.choc("bille", Matiere::Verre, 6.); self.repeindre(); }
    }
    pub fn teinte(&mut self, i: usize) { self.sc.teinte = i % 5; self.repeindre(); if self.ecran == Ecran::Accueil { self.essai.lacher(&self.n); } }

    fn finir(&mut self) { if self.n.libre { self.faits.dire("bac", &[]); } else { self.garde[self.choix] = self.poses.clone(); } self.at.sel = None; self.faits.dire("fini", &[self.gain as f64]); self.ecran = Ecran::Fin; let [x, y] = self.n.but; let z = if self.debout() || self.n.libre { 1.7 } else { 1.75 }; self.recadrer(x * 0.8, borne(y + 1.6, 2.6, 7.4), z); }
    pub fn pause(&mut self, oui: bool) { match (oui, self.ecran) { (true, Ecran::Jeu) => { self.lacher_tout(); self.ecran = Ecran::Pause; } (false, Ecran::Pause) => self.ecran = Ecran::Jeu, _ => {} } }
    /// la place libre de l'écran, en points de la page ; `sec` : tout de suite
    pub fn viser(&mut self, r: Rect, sec: bool) { self.but = r; if sec { self.cadre = r; self.sc.viser(r); } }

    /* ── Boucle ── */
    fn vivre(&mut self, dt: f64) {
        self.t += dt; self.jouer();
        match self.ecran {
            Ecran::Jeu => match self.phase { Phase::Pose => {} Phase::Essai => self.simuler(dt), Phase::Fete | Phase::Rate => { let rate = self.phase == Phase::Rate; self.fini += dt; self.simuler(dt); if !rate && self.fini > 1.75 { self.finir(); } else if rate && self.fini > 1.05 { self.arreter(true); } } },
            Ecran::Accueil => { self.fini += dt; if self.fini > 3.4 && self.essai.m.billes.len() < 4 { self.fini = 0.; self.essai.lacher(&self.n); } self.simuler(dt); } Ecran::Fin => self.simuler(dt), Ecran::Pause => return,
        }
        if self.joie > 0. { self.joie -= dt; if self.joie <= 0. && self.phase != Phase::Fete && self.ecran != Ecran::Fin { self.sc.bete.humeur(if self.phase == Phase::Essai || self.ecran == Ecran::Accueil { H::Suit } else { H::Attend }); } }
        let suivi = self.essai.m.billes.iter().rfind(|b| !b.dort && !b.finie).map(|b| [b.x, b.y, b.vy]); let debout = self.debout(); let [bx, by] = self.n.but;
        if self.ecran == Ecran::Jeu && self.phase != Phase::Pose { let fete = self.phase == Phase::Fete; let fin = fete || self.futur.as_ref().is_some_and(|f| f.fin == Some(Fin::Gagne) && f.t - self.essai.m.t < 1.2); let z = if fin { if debout { 1.9 } else { 1.7 } } else if self.n.libre { 1. } else if debout { 1.42 } else { 1.16 }; let v = self.sc.vue; let (x, y) = if fete { (bx, by + 1.2) } else { suivi.map_or((v.cx, v.cy), |s| (s[0], s[1])) }; let (lx, ly) = (LARG / 2. * (1. - 1. / z) + 0.3, 5. * (1. - 1. / z) + 0.3); self.recadrer(borne(x * 0.8, -lx, lx), borne(y, 5. - ly, 5. + ly), z); }
        let t = self.t; let p = &mut self.sc.par; if self.ecran == Ecran::Accueil { *p = [sin(t * 0.22) * 1.6, sin(t * 0.17) * 0.8]; } else { for p in p { *p *= exp(-dt * 3.); } }
        if let Some([x, y, vy]) = suivi && self.phase == Phase::Essai && self.futur.as_ref().is_some_and(|f| f.fin == Some(Fin::Perdu)) { if (x - bx).hypot(y - by - 0.5) < 2.4 && vy < 0. && !self.peur { self.peur = true; self.sc.bete.humeur(H::Peur); } } else { self.peur = false; }
        let regarde = suivi.map(|s| [s[0], s[1]]).or(self.choisie().map(|p| [p.x, p.y])).unwrap_or([sin(t * 0.5) * 3., 5. + sin(t * 0.37) * 3.]); self.sc.vivre(dt, t, regarde, self.at.tenu(), self.at.sel);
        let (a, k) = (self.but, amorti(dt, 6.)); let c = &mut self.cadre; let mut bouge = false; for (c, a) in [(&mut c.x, a.x), (&mut c.y, a.y), (&mut c.l, a.l), (&mut c.h, a.h)] { if (a - *c).abs() > 0.5 { *c += (a - *c) * k; bouge = true; } else { *c = a; } } if bouge { self.sc.viser(self.cadre); }
    }
    /// un joueur automatique, pour les essais : il pose le montage enregistré numéro `j`, puis lâche la bille ; négatif : plus de robot
    pub fn robot(&mut self, j: f64) { self.robot = (j >= 0.).then_some(j as usize); }
    pub fn montage(&mut self, j: usize) { if !self.actif() { return; } let Some(s) = self.n.sols.get(j).or(self.n.sols.first()).cloned() else { return }; self.poses = s.into_iter().map(|p| Pose { id: self.at.numero(), ..p }).collect(); self.at.sel = None; self.changer(false); }
    fn jouer(&mut self) { if let Some(j) = self.robot && self.actif() { self.robot = None; self.montage(j); self.lancer(); } }
    /// les billes qui roulent : matière dessous, bille, vitesse ; pour le bruit de roulement
    pub fn roulis(&self) -> Vec<f64> { if self.ecran != Ecran::Jeu || self.phase == Phase::Pose { return vec![]; } self.essai.m.billes.iter().filter(|b| !b.dort && b.vit > 0.25).filter_map(|b| Some([b.sur? as usize as f64, b.genre as usize as f64, b.vit])).flatten().collect() }
    /// place des billes, pour les essais
    pub fn billes(&self) -> Vec<f64> { self.essai.m.billes.iter().flat_map(|b| [b.x, b.y]).collect() }
    pub fn heure(&self) -> (f64, Option<Fin>) { (self.essai.m.t, self.essai.fin) }
}
impl Regles for Partie {
    fn avancer(&mut self, dt: f64, _: u32, _: f64) { let dt = if dt.is_finite() { dt.clamp(0., 0.05) } else { 0. }; if self.ecran == Ecran::Pause { return self.sc.finir(0., false); } self.vivre(dt); self.image = (self.image + 1) % 4; let bouge = self.ecran != Ecran::Jeu || self.phase != Phase::Pose || self.at.glisse() || self.image == 0; self.sc.finir(dt, bouge); }
    fn monde(&mut self) -> &mut Monde { &mut self.sc.m }
    fn image(&self) -> Image { self.sc.image() }
    fn ombres(&mut self) -> bool { self.sc.a_ombrer() }
    fn avant(&mut self) -> Vec<Vers> { self.sc.avant() }
    fn dessus(&self) -> Vec<usize> { self.sc.dessus() }
    fn faits(&mut self) -> String { self.faits.json() }
    /// phase, étoiles allumées, un objet est choisi, on glisse, la place est bonne, on peut annuler, l'aide est là, elle se montre, vitesse du temps, bille du bac, puis ce qui reste de chacun des 18 objets
    fn tableau(&self) -> Vec<f64> { let v = |b: bool| b as i32 as f64; let mut l = vec![self.phase as usize as f64, self.allume as f64, v(self.at.sel.is_some()), v(self.at.glisse()), v(self.at.ok()), v(self.at.peut()), v(self.aide()), v(self.at.conseil.is_some()), self.ralenti, self.n.bille as usize as f64]; l.extend(GENRES.iter().map(|k| self.reste(*k) as f64)); l }
}
impl Partie { pub fn camera(&self) -> Camera { self.sc.cam } pub fn hasard(&mut self) -> &mut De { &mut self.sc.de } }
