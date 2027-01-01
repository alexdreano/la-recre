//! Vroum : une course de karts, trois tours, sept adversaires. Les règles sont dans `course.rs` et `physique.rs`, la piste dans `piste.rs` ; ici, l'image : caméra, karts, effets. Karts et décors viennent des relevés (`games/vroum/rust/`), un par circuit, dessinés par `vivant`. Textes et sons sont à la page.
pub mod circuits; pub mod course; pub mod decors; pub mod effets; pub mod karts; pub mod physique; pub mod piste; #[cfg(target_arch = "wasm32")] pub mod web;
use circuits::CIRCUITS; use course::*; use decors::*; use effets::*; use karts::*; use libm::{atan2, cos, hypot, sin}; use physique::*; use piste::lire; use vivant::*;
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Ecran { Choix, Jeu, Pause, Fin }
/// l'œil, ce qu'il regarde, son ouverture ; `k` : le kart qu'il accompagne
#[derive(Clone, Copy)] struct Oeil { p: V, a: V, f: f64, k: Option<V> }
pub struct Vroum { m: Monde, scene: usize, decor: Option<Decor>, pub c: Course, habits: Vec<Habit>, #[cfg(test)] tous: Vec<N>, fx: Effets, sur: Surprises, pub ecran: Ecran, t: f64, temps: R, cam: Camera, q: Oeil, net: bool, dir: f64, haut: Option<f64>, tourne: Option<f64>, secoue: f64, faits: Faits, chauffe: bool }
pub fn rang_circuit(id: &str) -> Option<usize> { CIRCUITS.iter().position(|c| c.id == id) }
/// `fichier` : le relevé commun, puis celui d'un circuit
pub fn ouvrir(fichier: &[u8], graine: u64, _leger: bool, aspect: f64) -> Result<Vroum, String> {
    let mut m = Monde::ouvrir(fichier)?; let id = m.lieux.first().ok_or("aucun circuit")?.nom.clone(); let c = Course::nouvelle(rang_circuit(&id).ok_or("circuit inconnu")?, 1, graine); let tous: Vec<N> = ["fins", "autres"].iter().flat_map(|q| (0..NB).map(|k| m.n(&format!("{q}.{k}.g"))).collect::<Vec<_>>()).collect(); for n in &tous { m[*n].vu = false; }
    let habits = c.l.iter().enumerate().map(|(n, k)| Habit::nouveau(&m, if n == 0 { "fins" } else { "autres" }, k.k)).collect(); let fx = Effets::nouveaux(&mut m, graine ^ 0x5eed); let sur = Surprises::nouvelles(&m); let mut cam = m.camera("cam"); cam.aspect = aspect; let zero = V(0., 0., 0.);
    let mut j = Vroum { scene: m.scene("lieu"), temps: m.partage("U.uT"), m, decor: None, c, habits, #[cfg(test)] tous, fx, sur, ecran: Ecran::Choix, t: 0., cam, q: Oeil { p: zero, a: zero, f: 60., k: None }, net: true, dir: 0., haut: None, tourne: None, secoue: 0., faits: Faits::default(), chauffe: false }; j.arriver(&id)?; Ok(j)
}
impl Vroum {
    /* ── Circuits ── */
    /// à appeler avant de rendre le circuit : plus rien ne le montre
    pub fn quitter(&mut self) { self.decor = None; }
    /// le circuit vient d'être chargé
    pub fn arriver(&mut self, id: &str) -> Result<(), String> { let c = rang_circuit(id).ok_or_else(|| format!("circuit {id} inconnu"))?; self.decor = Some(Decor::nouveau(&mut self.m, id)?); if self.c.p.c.id != id { self.c.changer(c); } self.fx.vider(); self.q.f = 60.; self.remettre(); self.net = true; self.animer(0.016); Ok(()) }
    /// tout le monde sur la grille
    fn remettre(&mut self) { self.c.ranger(); self.sur.garnir(&mut self.m, &self.c, &mut self.fx.de); for (h, k) in self.habits.iter_mut().zip(&self.c.l) { h.poser(k); } if let Some(d) = &self.decor { d.eteindre(&mut self.m); } self.dir = self.c.moi().cap; self.tourne = None; self.secoue = 0.; }
    /* ── Commandes ── */
    pub fn niveau(&mut self, n: usize) { if n < NIVEAUX.len() { self.c.niv = n; } }
    pub fn commencer(&mut self) { self.remettre(); self.ecran = Ecran::Jeu; }
    /// retour au choix du circuit
    pub fn accueil(&mut self) { self.remettre(); self.net = true; self.ecran = Ecran::Choix; }
    pub fn pause(&mut self, oui: bool) { match (oui, self.ecran) { (true, Ecran::Jeu) => self.ecran = Ecran::Pause, (false, Ecran::Pause) => self.ecran = Ecran::Jeu, _ => {} } }
    pub fn lancer(&mut self) { if self.ecran == Ecran::Jeu { self.c.lancer(); } }
    /* ── Ce que racontent les règles ── */
    fn proche(&self, x: f64, z: f64) -> bool { let k = self.c.moi(); hypot(x - k.x, z - k.z) < 26. }
    fn son(&mut self, nom: &str, v: f64) { self.faits.dire_mot("bruit", &[nom], &[v]); }
    fn raconter(&mut self) {
        for s in std::mem::take(&mut self.c.signaux) { match s {
            Signal::Kart(n, e) => self.evenement(n, e), Signal::Rebond(x, z) => if self.proche(x, z) { self.son("rebond", 0.); },
            Signal::BallonFini(x, y, z) => { let c = ["#ff4f3d", "#fff", "#2b50d8", "#ffc53d"].map(teinte); self.fx.eclater(V(x, y, z), 14, |d, j| Grain { c: c[j % 4], f: 1., s: 0.5, s2: 0.1, v: V(d.entre(-6., 6.), d.entre(1., 7.), d.entre(-6., 6.)), g: 12., d: 0.6, ..GRAIN }); }
            Signal::FlaqueFinie(x, y, z) => { let c = teinte("#ff4f94"); self.fx.eclater(V(x, y + 0.2, z), 14, |d, _| Grain { c, s: 0.3, s2: 0.12, v: V(d.entre(-4., 4.), d.entre(2., 6.), d.entre(-4., 4.)), g: 14., d: 0.6, ..GRAIN }); }
            Signal::Feu(k) => { if let Some(d) = &self.decor { d.feu(&mut self.m, k, "#ff4a3d", "#ff2a1f"); } self.faits.dire("feu", &[k as f64]); }
            Signal::Partez => { if let Some(d) = &self.decor { for k in 0..3 { d.feu(&mut self.m, k, "#3be07a", "#12c455"); } } self.faits.dire("partez", &[]); }
            Signal::Canon => self.faits.dire("canon", &[]), Signal::Tour(t) => self.faits.dire("tour", &[t as f64]), Signal::DemiTour => self.faits.dire("demitour", &[]), Signal::Rang(r) => self.faits.dire("rang", &[r as f64]),
            Signal::Arrivee(r) => { let k = self.c.moi(); let p = V(k.x, k.y + 2., k.z); self.fx.confettis(p, 120); self.faits.dire("arrivee", &[r as f64]); }
            Signal::Fin => { self.ecran = Ecran::Fin; let o = self.c.classement(); let mut l = vec![self.c.moi().fini, o.iter().position(|n| *n == 0).unwrap() as f64 + 1.]; l.extend(o.iter().map(|n| self.c.l[*n].k as f64)); self.faits.dire("fin", &l); }
        } }
    }
    /// ce qui arrive à un kart : son, étincelles ; loin du joueur, rien
    fn evenement(&mut self, n: usize, e: Evt) {
        let m = n == 0; let k = &self.c.l[n]; if !m && !self.proche(k.x, k.z) { return; }
        // le nom du bruit, sa force, et s'il s'entend aussi chez un voisin
        let (nom, v, voisin) = match e { Evt::Bond => ("bond", 0., false), Evt::Figure => ("figure", 0., true), Evt::Elan(n) => ("elan", n as f64, false), Evt::Etage(n) => ("etage", n as f64, false), Evt::Accel => ("accel", 0., false), Evt::Mur(v) => ("mur", v, true), Evt::Choc(v) => ("choc", v, true), Evt::Sol(v) => ("sol", v, false), Evt::Remis => ("remis", 0., true), Evt::Toupie => ("toupie", 0., true), Evt::Bulle => ("bulle", 0., true), Evt::BullePrise(_) => ("bulleprise", 0., false), Evt::Objet => ("objet", 0., false), Evt::Piment => ("piment", 0., true), Evt::Protege => ("protege", 0., false), Evt::Lance => ("lance", 0., true), Evt::Pose => ("pose", 0., true), Evt::Plot => ("plot", 0., true), Evt::Derive | Evt::Envol | Evt::Touche | Evt::Glisse => ("", 0., false) };
        if !nom.is_empty() && (m || voisin) { self.son(nom, v); } let k = &self.c.l[n]; let (kx, kz) = (k.vx, k.vz); let bulles = ["#ff8fd0", "#8fe3ff", "#fff2a0", "#b9ffd9"];
        match e {
            Evt::Sol(v) if v > 3. => { self.habits[n].tasser(v * 0.34); let c = teinte(if k.herbe { self.c.p.c.poussiere } else { "#e9e6f5" }); self.fx.autour(k, if v > 7. { 14 } else { 5 }, |d, _| Grain { c, s: 0.5, s2: 1.5, v: V(d.entre(-3., 3.), d.entre(0.3, 1.4), d.entre(-3., 3.)), a: 0.6, d: d.entre(0.35, 0.7), fr: 2., ..GRAIN }); if m && v > 7. { self.secoue = 0.22; } }
            Evt::Mur(v) | Evt::Choc(v) => { let c = teinte("#fff1b8"); self.fx.autour(k, 6, |d, _| Grain { c, f: 1., s: 0.4, s2: 0.1, v: V(d.entre(-6., 6.), d.entre(1., 6.), d.entre(-6., 6.)), g: 14., d: 0.35, ..GRAIN }); let r = self.fx.de.entre(-1., 1.) * 2.4; self.habits[n].pencher(r); if m { self.secoue = (v * 0.022).min(0.3); } }
            Evt::BullePrise(b) => { let b = &self.c.boites[b]; let p = V(b.x, b.y, b.z); self.fx.eclater(p, 16, |d, j| Grain { c: teinte(bulles[j % 4]), f: 1., s: 0.55, s2: 0.1, v: V(d.entre(-5., 5.) + kx * 0.5, d.entre(-1., 6.), d.entre(-5., 5.) + kz * 0.5), g: 6., d: 0.55, ..GRAIN }); }
            Evt::Figure => { self.fx.autour(k, 14, |d, j| Grain { c: teinte(["#fff2a0", "#ff8fd0", "#8fe3ff"][j % 3]), f: 1., s: 0.5, s2: 0.1, v: V(kx * 0.8 + d.entre(-3., 3.), d.entre(0., 4.), kz * 0.8 + d.entre(-3., 3.)), d: 0.6, ..GRAIN }); if m { self.faits.dire("figure", &[]); } }
            Evt::Toupie if m => self.secoue = 0.3, Evt::Remis if m => self.faits.dire("remis", &[]), _ => {}
        }
    }
    /* ── Caméra ── */
    fn camera(&mut self, dt: f64) {
        let mou = |k: f64| amorti(dt, k); let debout = self.cam.aspect < 1.; let c = &self.c; let k = c.moi(); let ici = V(k.x, k.y, k.z); let choix = self.ecran == Ecran::Choix; let vue = choix || self.ecran == Ecran::Fin || c.phase == Phase::Fini; let (p, a, f, force);
        if vue { // présentation : autour du kart, décalé pour laisser la place à la fiche
            let b = k.cap + if choix { -0.62 + sin(self.t * 0.22) * 0.34 } else { let t0 = *self.tourne.get_or_insert(self.t); 0.5 + (self.t - t0) * 0.22 }; let joue = self.ecran == Ecran::Jeu; let (r, h) = if debout { (6.7, 1.9) } else { (4.9, 1.55) }; let g = if joue || debout { 0. } else { 1.25 };
            p = ici + V(sin(b) * r, h, cos(b) * r); a = ici + V(-cos(b) * g, if !debout { 0.85 } else if joue { 0.8 } else { -0.55 }, sin(b) * g); f = if debout { 52. } else { 40. }; force = if choix { if self.net { 999. } else { 4. } } else if c.phase == Phase::Fini { 9. * borne((c.t - c.fin) * 0.8, 0.15, 1.) } else { 4. }; self.net = false;
        } else {
            self.tourne = None; let vit = borne(k.v.abs() / 26., 0., 1.4); let dv = if hypot(k.vx, k.vz) > 3. && k.v > 0. { angle(atan2(k.vx, k.vz) - k.cap) } else { 0. }; let but = k.cap + borne(dv, -0.6, 0.6) * 0.45; self.dir += angle(but - self.dir) * mou(if k.toupie > 0. { 1.5 } else if k.derive != 0. { 4.6 } else { 6.2 }); let turbo = k.turbo > 0.;
            let (s, co) = (sin(self.dir), cos(self.dir)); let r = if debout { 6.6 } else { 5.2 } + vit * 0.7 + if turbo { 0.7 } else { 0. }; let h = if debout { 3.3 } else { 2.45 } + vit * 0.15; let feu = c.phase == Phase::Feu; let y = match self.haut { Some(y) if !feu => y + (k.y - y) * mou(if k.sol { 13. } else { 7. }), _ => k.y }; self.haut = Some(y); let pe = borne(k.pente, -0.2, 0.2);
            p = V(k.x - s * r, y + h - pe * r * 0.8, k.z - co * r); a = V(k.x + s * 5., y + 1.05 + pe * 4.5, k.z + co * 5.); f = if debout { 74. } else { 60. } + vit * 6. + if turbo { 11. } else { 0. }; force = if feu { 1.8 + borne(c.t + 3.2, 0., 3.) * 5. } else { 60. };
        }
        let q = &mut self.q; if vue && !choix { let d = ici - q.k.unwrap_or(ici); q.p += d; q.a += d; } q.k = Some(ici); // la caméra voyage avec le kart
        let e = if force > 900. { 1. } else { mou(force) }; q.p = q.p.vers(p, e); q.a = q.a.vers(a, e); q.f += (f - q.f) * mou(5.); self.secoue = (self.secoue - dt * 0.9).max(0.); let sec = self.secoue * 0.5; let de = &mut self.fx.de; let mut o = q.p + V(de.entre(-sec, sec), de.entre(-sec, sec), 0.);
        let (i, d) = c.p.projeter(q.p.0, q.p.2, k.i, 30); if d.abs() < lire(&c.p.gauche, i).min(lire(&c.p.droite, i)) + 6. { o.1 = o.1.max(c.p.sol(i, d) + 0.75); } self.cam.p = o; self.cam.vers(q.a); if !vue { self.cam.q = qmul(self.cam.q, qaxe(V(0., 0., 1.), borne(k.wz * k.v * 0.0009, -0.03, 0.03))); } self.cam.fov = q.f;
    }
    fn animer(&mut self, dt: f64) {
        self.t += dt; let t = self.t; let joue = self.ecran == Ecran::Jeu; let q = Moment { dt, t, oeil: self.cam.p, feu: joue && self.c.phase == Phase::Feu, gaz: self.chauffe, frein: self.c.cmd.frein > 0., terre: &self.c.p.c.terre }; for (n, h) in self.habits.iter_mut().enumerate() { h.vivre(&mut self.m, &self.c.l[n], n == 0, &q, &mut self.fx); }
        self.camera(dt); let k = self.c.moi(); let av = if joue || self.ecran == Ecran::Pause { 13. } else { 0. }; let v = V(k.x + sin(self.dir) * av, k.y, k.z + cos(self.dir) * av); if let Some(d) = &mut self.decor { d.eclairer(&mut self.m, v, self.cam.p); self.m.mettre(self.temps, &[t]); d.vivre(&mut self.m, &self.c.p, dt, t); } self.sur.dessiner(&mut self.m, &self.c, dt, t); self.fx.vivre(&mut self.m, dt);
    }
    pub fn robot(&mut self, oui: bool) { self.c.auto = oui; }
    /// les kars présents dans la scène, pour les essais
    #[cfg(test)] fn montres(&self) -> usize { self.tous.iter().filter(|n| self.m[**n].vu).count() }
}
impl Regles for Vroum {
    /// `touches` : voir `course::GAUCHE` et suivantes
    fn avancer(&mut self, dt: f64, touches: u32, aspect: f64) { let dt = if dt.is_finite() { dt.clamp(0., 0.05) } else { 0. }; self.cam.aspect = aspect; if self.ecran == Ecran::Pause { return; } self.chauffe = touches & GAZ != 0; if dt > 0. && matches!(self.ecran, Ecran::Jeu | Ecran::Fin) { self.c.avancer(dt, touches); self.raconter(); } self.animer(dt); }
    fn monde(&mut self) -> &mut Monde { &mut self.m }
    /// le décor donne sa lumière et sa brume aux karts, qui restent dans leur propre scène d'un circuit à l'autre
    fn image(&self) -> Image { let mut i = Image::nue(&self.m, self.decor.as_ref().map_or(self.scene, |d| d.scene), self.cam, 1., self.t); if self.decor.is_some() { i.passes[0].aussi.push((self.scene, false)); } i }
    fn peindre(&mut self, t: &mut Toile) { self.fx.hauteur = t.taille().1 as f64; }
    fn faits(&mut self) -> String { self.faits.json() }
    /// phase (0 feu, 1 course, 2 arrivé), temps, tour, rang, vitesse, gaz, crissement, herbe, élan, toupie, surprise (-1 : aucune ; piment, ballon, confiture, bulle), tirage en cours, temps d'arrivée, tours parcourus, écart au centre ; puis x, z et pilote de chaque kart, le joueur d'abord
    fn tableau(&self) -> Vec<f64> { let c = &self.c; let k = c.moi(); let b = |v: bool| v as i32 as f64; let objet = if k.roulette > 0. { ((self.t * 14.) as usize % 4) as f64 } else { k.objet.map_or(-1., |o| o as usize as f64) }; let mut l = vec![c.phase as usize as f64, c.t, c.tour as f64, c.rang as f64, k.v, c.cmd.gaz, b(k.derive != 0. && k.sol), b(k.herbe), b(k.turbo > 0.), b(k.toupie > 0.), objet, b(k.roulette > 0.), k.fini, k.prog / piste::N as f64, k.d]; l.extend(c.l.iter().flat_map(|k| [k.x, k.z, k.k as f64])); l }
}
#[cfg(test)] mod essais { use super::*;
    fn lire_(n: &str) -> Vec<u8> { std::fs::read(format!("{}/../../../games/vroum/rust/{n}.bin", env!("CARGO_MANIFEST_DIR"))).unwrap() }
    /// une partie entière avec son décor, puis un voyage : rien ne manque, rien ne grandit sans fin
    #[test] fn une_partie_puis_un_voyage() {
        let mut f = lire_("leger"); f.extend(lire_("prairie-leger")); let mut j = ouvrir(&f, 5, true, 0.5).unwrap(); let n0 = j.m.noeuds.len(); let objets = |j: &Vroum| j.m.noeuds.iter().filter(|n| n.parent.is_some()).count(); let mut avant = objets(&j);
        for id in ["prairie", "ville", "cosmos", "lagon", "banquise", "prairie"] {
            if j.c.p.c.id != id { let a = j.c.p.c.id; j.quitter(); j.m.oublier(a); let o = lire_(&format!("{id}-leger")); j.m.joindre(&o).unwrap(); j.arriver(id).unwrap(); } for _ in 0..60 { j.avancer(1. / 60., 0, 0.5); } j.commencer(); j.robot(true); let mut fini = false;
            for k in 0..60 * 260 { let tous = k % 7 == 0; if !tous { j.c.avancer(1. / 60., 0); j.raconter(); } else { j.avancer(1. / 60., 0, if k % 2 == 0 { 0.5 } else { 1.6 }); assert!(j.cam.p.1.is_finite() && j.cam.fov > 20. && j.cam.fov < 100.); let k = j.c.moi(); assert!((j.cam.p - V(k.x, k.y, k.z)).long() < 60., "caméra perdue"); assert!(j.montres() >= 1 && j.montres() <= 8); } let f = j.faits(); if f.contains("\"fin\"") { fini = true; break; } } assert!(fini, "{id} : pas de fin"); assert_eq!(j.ecran, Ecran::Fin); assert_eq!(j.tableau().len(), 15 + 24); j.accueil();
        }
        let apres = objets(&j); avant += 9 + 40; assert!(apres <= avant * 2, "{n0} {avant} {apres}");
    }
}
