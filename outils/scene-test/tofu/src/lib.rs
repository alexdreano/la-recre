//! Couic : un petit tofu glisse sur une planche pour éviter le couteau d'un panda roux. Les règles sont dans `regles.rs` ; ici, ce qu'on voit. Le décor vient du relevé (`games/tofu/rust/`), dessiné par `vivant`. Textes et sons sont à la page.
pub mod ambiance; pub mod chef; pub mod corps; pub mod effets; pub mod regles; #[cfg(target_arch = "wasm32")] pub mod web;
use ambiance::*; use chef::*; use corps::*; use effets::*; use libm::{atan2, exp, sin}; use regles::*; use vivant::*;
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Ecran { Accueil, Jeu, Pause, Meurt, Fin }
/// ce qui n'existe qu'à l'écran : où est le cuisinier, ses humeurs, le ralenti, les secousses
#[derive(Clone, Copy)] struct Vu { cx: f64, vx: f64, pose: [f64; 2], penche: f64, content: f64, depit: f64, surpris: f64, frayeur: f64, arret: f64, lent: f64, secousse: f64 }
const VU: Vu = Vu { cx: 0., vx: 0., pose: [0.; 2], penche: 0., content: 0., depit: 0., surpris: 0., frayeur: 0., arret: 0., lent: 1., secousse: 0. };
const ETOILES: [&str; 3] = ["#fff3dc", "#ffc24a", "#ff93ae"];
pub struct Couic { m: Monde, scene: usize, racine: N, pub p: Partie, tofu: Tofu, chef: Chef, tranches: Tranches, traits: Traits, fx: Effets, planche: Planche, jour: Ambiance, ombre: N, ombre_m: Mat, temps: R, hauteur: [R; 2], v: Vu, pub ecran: Ecran, t: f64, fin: f64, cam: Camera, oeil: Option<(V, V)>, faits: Faits, de: De, /// le moment du jour où la partie commence, et s'il change en route
    depart: usize, pub fixe: bool, /// un robot joue, avec cette adresse
    pub auto: Option<f64>, points: (f64, f64) }
pub fn ouvrir(fichier: &[u8], graine: u64, leger: bool, aspect: f64) -> Result<Couic, String> {
    let mut m = Monde::ouvrir(fichier)?; let scene = m.scene("lieu"); let racine = m.scenes[scene].racine; let mut tranches = Tranches::default(); tranches.preparer(&mut m, racine, 3); let mut traits = Traits::default(); traits.preparer(&mut m, racine, 9); let ombre = m.n("pied");
    let mut c = Couic { scene, racine, p: Partie::nouvelle(graine), tofu: Tofu::nouveau(&m), chef: Chef::nouveau(&mut m), tranches, traits, fx: Effets::nouveaux(&mut m, leger), planche: Planche::nouvelle(&m), jour: Ambiance::nouvelle(&m, scene), ombre, ombre_m: m.mat_de(ombre), temps: m.partage("U.uT"), hauteur: [m.partage("U.uH"), m.partage("eclatsH")], v: VU, ecran: Ecran::Accueil, t: 0., fin: 0., cam: m.camera("cam"), oeil: None, faits: Faits::default(), de: De::nouveau(graine ^ 99), depart: 0, fixe: false, auto: None, points: (800., 1.), m }; c.cam.aspect = aspect; c.jour.aller(&mut c.m, 0, true); c.remettre(); c.animer(0., 0.); Ok(c)
}
impl Couic {
    fn remettre(&mut self) { self.tranches.vider(&mut self.m); self.fx.vider(); self.planche.neuve(); self.p = Partie::nouvelle((self.de.un() * 1e12) as u64); self.tofu.tailler(&mut self.m, self.p.gauche, self.p.droite); self.tofu.visage.mine = Mine::Ok; self.v = VU; self.chef.couteau(&mut self.m, 0, true); self.chef.couteau(&mut self.m, 1, false); }
    /// `jour` : 0 matin, 1 couchant, 2 nuit
    pub fn commencer(&mut self, jour: usize) { self.depart = jour % 3; self.moment(self.depart); self.remettre(); self.ecran = Ecran::Jeu; }
    pub fn moment(&mut self, n: usize) { if n % 3 != self.jour.vers { self.jour.aller(&mut self.m, n, false); self.faits.dire("moment", &[(n % 3) as f64]); } }
    pub fn ciel(&mut self, n: usize) { self.depart = n % 3; self.jour.aller(&mut self.m, n, true); }
    pub fn pause(&mut self, oui: bool) { match (oui, self.ecran) { (true, Ecran::Jeu) => self.ecran = Ecran::Pause, (false, Ecran::Pause) => self.ecran = Ecran::Jeu, _ => {} } }
    /// la hauteur de l'image, en points : la taille des étincelles en dépend
    pub fn haute(&mut self, h: f64, densite: f64) { self.points = (h, densite); for r in self.hauteur { self.m.mettre(r, &[h * densite]); } }
    pub fn haut(&self) -> (f64, f64) { self.points }
    fn pop(&mut self, quoi: &str, n: f64) { let v = self.cam.projeter(V(self.p.x, 1.75, ZT)); self.faits.dire(quoi, &[n, v.0, v.1]); }
    /* ── Ce que racontent les règles ── */
    fn raconter(&mut self) {
        for e in std::mem::take(&mut self.p.evts) { match e {
            Evt::Palier(n) => { self.faits.dire("palier", &[n as f64]); let deux = PALIERS[n].2; self.chef.couteau(&mut self.m, 1, deux); if deux && (n == 0 || !PALIERS[n - 1].2) { self.fx.bouffee(V(self.v.cx - 1.8, 1.4, -5.6), 9, 1.5, "#fff6ea"); } }
            Evt::Leve(d, gros) => self.faits.dire("leve", &[d, gros as i32 as f64]),
            Evt::Frappe { gros, cote, duree, combien } => { self.v.secousse = self.v.secousse.max(if gros { 0.55 } else { 0.3 }); self.v.pose[cote] = 1.; self.faits.dire("toc", &[gros as i32 as f64, duree, combien as f64]); }
            Evt::Entaille(l) => { let mur = self.p.lignes.iter().filter(|s| s.p == 0.).count() > 3; self.fx.gerbe(&mut self.m, V(l[0], 0.1, ZK + 0.8), if mur { 4 } else { 10 }, false, 1.); self.fx.bouffee(V(l[0], 0.15, ZK + 0.5), if mur { 2 } else { 5 }, 1.1, "#ffe2b8"); self.planche.entailler(l); }
            Evt::Coupe { x, milieu, l, sens } => { // un beau salto, puis elle se sauve
                let v = &mut self.v; v.arret = 0.09; v.lent = 0.3; v.secousse = 0.7; v.frayeur = -0.8; v.content = 1.1; v.depit = 0.; self.tofu.tailler(&mut self.m, self.p.gauche, self.p.droite); self.tofu.visage.mine = Mine::Aie; let v = V(sens * self.de.entre(2.5, 4.), self.de.entre(4., 6.), self.de.entre(0.2, 1.4)); self.tranches.lancer(&mut self.m, self.racine, milieu, ZT, l, v, sens, false);
                self.fx.gerbe(&mut self.m, V(x, 0.7, ZT), 22, true, 1.05); self.fx.etoiles(V(x, 0.9, ZT + 0.5), 8, &ETOILES, 1.); self.fx.bouffee(V(x, 0.5, ZT + 0.5), 7, 1.2, "#fff6ea"); self.pop("coupe", ((l / 1.6 * 40.).round() * 10.).max(10.)); }
            Evt::Poil(n) => { self.v.depit = 1.; self.v.content = 0.; self.v.frayeur = -0.5; self.tofu.visage.mine = Mine::Cool; self.fx.etoiles(V(self.p.x, 1.3, ZT + 0.3), 6, &["#ffd98a", "#8fd8c8", "#ffffff"], 1.); let h = self.m[self.chef.g].p; for q in [-1., 1.] { self.fx.bouffee(V(h.0 + q * 1.5, 5.3, h.2 + 0.6), 4, 1.4, "#fff6ea"); } self.pop("poil", n as f64); }
            Evt::Passee(x) => self.fx.bouffee(V(x, 0.1, ZE), 2, 0.8, "#ffe2b8"),
            Evt::Meurt => { // plus assez large : il se partage en deux petits tofus, ravis d'être deux
                self.ecran = Ecran::Meurt; self.fin = 1.9; self.v.lent = 0.22; self.v.content = 0.; self.v.surpris = 9.; let x = self.p.x; for d in [-1., 1.] { self.tranches.lancer(&mut self.m, self.racine, x + d * 0.2, ZT, 0.36, V(d * 1.5, 5.2, 0.5), d, true); } self.fx.gerbe(&mut self.m, V(x, 0.7, ZT), 34, true, 1.3); self.fx.etoiles(V(x, 1., ZT + 0.5), 16, &["#fff3dc", "#ffc24a", "#ff93ae", "#8fd8c8"], 1.3); self.pop("deux", self.p.t); }
        } }
    }
    fn jouer(&mut self, dt: f64, sens: f64) {
        self.p.avance(dt, sens); self.raconter(); if self.ecran != Ecran::Jeu { return; } if !self.fixe { let t = self.p.t; self.moment(self.depart + if t >= 58. { 2 } else { (t >= 28.) as usize }); }
        self.v.frayeur += dt; if self.v.frayeur > 0. { self.tofu.visage.mine = if self.p.danger { Mine::Peur } else { Mine::Ok }; }
    }
    /* ── Tout ce qui bouge ── */
    fn animer(&mut self, dt: f64, brut: f64) {
        self.t += dt; let t = self.t; let sp = vitesse(self.p.t); let (accueil, fini) = (self.ecran == Ecran::Accueil, matches!(self.ecran, Ecran::Meurt | Ecran::Fin)); let acte = self.p.acte.as_ref().map(|a| (a.cote, (a.t / a.duree).min(1.))); let v = &mut self.v; let m = &mut self.m;
        let tx = self.p.acte.as_ref().map_or(if accueil { sin(t * 0.6) * 1.6 } else { v.cx }, |a| a.tx); let avant = v.cx; v.cx += (tx - v.cx) * amorti(dt, 11. * sp); m[self.chef.g].p.0 = v.cx; if dt > 0. { v.vx += ((v.cx - avant) / dt - v.vx) * (dt * 20.).min(1.); } for p in &mut v.pose { *p = (*p - dt * 3.4 * sp).max(0.); }
        self.chef.bouger(m, dt, t, acte, v.pose, accueil); let arme = acte.map_or(0., |a| a.1); let coup = v.pose[0].max(v.pose[1]); v.penche += (if coup > 0.4 { 0.14 } else { -arme * 0.12 } - v.penche) * amorti(dt, 22.); let c = &mut m[self.chef.corps]; c.r = V(v.penche, 0., -(tx - v.cx) * 0.03); c.p.1 = -1.2 + sin(t * 2.4) * 0.04 - coup * 0.12; self.chef.poser(m);
        let but = if fini { self.tranches.l.last().map_or(self.p.x, |k| k.x) } else if accueil { 0. } else { self.p.x }; for k in [&mut v.content, &mut v.depit, &mut v.surpris] { *k = (*k - dt).max(0.); }
        let h = &mut m[self.chef.tete]; let boude = v.depit > 0.; h.r = V(-v.penche * 0.4 + 0.1 + if boude { 0.1 } else { 0. }, atan2(but - v.cx, 12.) * 1.3, sin(t * 1.3) * 0.03 + if boude { sin(t * 24.) * 0.05 * v.depit } else { 0. } + if v.surpris > 0. { 0.16 } else { 0. }); h.taille(1. + sin(t * 2.4 + 0.6) * 0.008);
        self.chef.vivre(m, dt, t, Etat { regard: (but - v.cx) / 6., arme, coup, rage: (self.p.t / 60.).min(1.), content: v.content, depit: v.depit, surpris: v.surpris, vx: v.vx });
        // le tofu, son ombre
        let p = &self.p; let sq = 1. + sin(t * 5.) * 0.02 - (p.v.abs() * 0.008).min(0.1) - v.secousse * 0.12 * sin(t * 40.); let vu = !fini && !(p.sauf > 0. && p.sauf < 0.75 && sin(t * 45.) > 0.3); let g = &mut m[self.tofu.g]; g.p = V(p.x, 0., ZT); g.e = V(1. + (1. - sq) * 0.5, sq, 1. + (1. - sq) * 0.5); g.vu = vu; let (a, b) = (p.largeur() + 1., 2.15); let o = &mut m[self.ombre]; o.vu = vu; o.p.0 = p.x; o.p.2 = ZT; o.e = V(a, 1., b); m.regler(self.ombre_m, "t", &[a, b]);
        let joue = self.ecran == Ecran::Jeu; let regard = if accueil { sin(t * 0.7) } else if let Some(l) = p.acte.as_ref().and_then(|a| a.lignes.first()) { (l.a(ZT) - p.x) * 0.4 } else { (v.cx - p.x) * 0.2 }; self.tofu.vivre(m, brut, t, if joue { p.v } else { 0. }, v.secousse, regard, p.danger && joue);
        for b in self.tranches.vivre(m, dt, t) { let Bruit::Retombe(q) = b; self.fx.bouffee(q, 5, 0.9, "#fff6ea"); self.faits.dire("pouf", &[]); }
        if fini { self.p.effacer(dt); } self.traits.montrer(m, self.racine, self.p.acte.iter().flat_map(|a| &a.lignes).chain(&self.p.lignes), &mut self.de);
        self.camera(brut); self.m.mettre(self.temps, &[t]); self.jour.vivre(&mut self.m, dt, t); self.fx.vivre(&mut self.m, dt);
    }
    fn camera(&mut self, brut: f64) {
        let v = &mut self.v; v.secousse *= exp(-brut * 7.); let s = v.secousse * 0.5; let x = self.p.x; let (accueil, fini) = (self.ecran == Ecran::Accueil, matches!(self.ecran, Ecran::Meurt | Ecran::Fin)); let t = self.t; let debout = self.cam.aspect < 1.;
        let (p, l) = match (debout, accueil, fini) { (false, true, _) => (V(sin(t * 0.22) * 2.6 - 1., 3.7, 11.4), V(-2.7, 1.5, -4.)), (false, _, true) => (V(x * 0.7 - 1., 3.3, 11.6), V(x * 0.9 - 2.5, 1.5, 1.)), (false, ..) => (V(x * 0.34, 5.3, 12.3), V(x * 0.16, 1.75, -2.2)),
            // écran debout : on suit le tofu de plus près
            (_, true, _) => (V((sin(t * 0.22) * 2.6 - 1.) * 0.3, 5.6, 14.6), V(0., -3.4, -4.)), (_, _, true) => (V(x * 0.9, 5.6, 14.6), V(x * 0.9, -3.4, -4.)), _ => (V(x * 0.62, 6.6, 14.), V(x * 0.5, 0.9, -2.2)) };
        let k = amorti(brut, if matches!(self.ecran, Ecran::Jeu | Ecran::Pause) { 6. } else { 2.6 }); let q = self.oeil.get_or_insert((p, l)); q.0 = q.0.vers(p, k); q.1 = q.1.vers(l, k); let d = &mut self.de; let mut h = || (d.un() - 0.5) * s; let c = &mut self.cam; c.fov = if c.aspect < 1.2 { 60. } else { 46. }; c.p = q.0 + V(h(), h(), 0.); let but = q.1 + V(h() * 0.4, 0., 0.); c.vers(but); c.q = qmul(c.q, qaxe(V(0., 0., 1.), h() * 0.02 - self.p.v * 0.0012));
    }
}
impl Regles for Couic {
    /// `touches` : 1 à gauche, 2 à droite
    fn avancer(&mut self, dt: f64, touches: u32, aspect: f64) {
        let brut = if dt.is_finite() { dt.clamp(0., 0.05) } else { 0. }; if self.cam.aspect != aspect { let tourne = (self.cam.aspect < 1.) != (aspect < 1.); self.cam.aspect = aspect; if tourne { self.oeil = None; } } if self.ecran == Ecran::Pause { self.camera(brut); return; }
        let mut dt = brut; if self.v.arret > 0. { self.v.arret -= brut; dt = 0.; } self.v.lent += (if self.ecran == Ecran::Meurt { 0.3 } else { 1. } - self.v.lent) * amorti(brut, 5.); dt *= self.v.lent;
        if self.ecran == Ecran::Jeu { let sens = match self.auto { Some(a) => self.p.robot(a), None => (touches >> 1 & 1) as f64 - (touches & 1) as f64 }; self.jouer(dt, sens); } self.animer(dt, brut); if self.ecran == Ecran::Meurt { self.fin -= brut; if self.fin <= 0. { self.ecran = Ecran::Fin; self.faits.dire("fin", &[self.p.t]); } }
    }
    fn monde(&mut self) -> &mut Monde { &mut self.m }
    fn peindre(&mut self, t: &mut Toile) { self.planche.peindre(&self.m, t); }
    fn image(&self) -> Image { let d = self.cam.p.2; let (eclat, sat, ombre) = self.jour.image; let mut i = Image::simple(self.scene, self.cam, [d + 9.4, d + 20., d + 52.], 3.4, eclat * 0.8, sat * 0.95, 1.); i.ombre = ombre; i.temps = self.t; i }
    fn faits(&mut self) -> String { self.faits.json() }
    /// secondes, grammes, palier, moment du jour, place et vitesse du tofu, coupes au poil, morceaux coupés, largeur
    fn tableau(&self) -> Vec<f64> { let p = &self.p; vec![p.t, p.grammes(), p.palier.unwrap_or(0) as f64, self.jour.vers as f64, p.x, p.v, p.poils as f64, p.coupes as f64, p.largeur()] }
}
#[cfg(test)] mod essais { use super::*;
    #[test] fn des_parties_entieres_se_dessinent() { for (g, a) in [(1, 1.6), (2, 0.5)] { let mut j = ouvrir(include_bytes!("../../../../games/tofu/rust/leger.bin"), g, true, a).unwrap(); let mut apres = (0, 0); for tour in 0..4 { j.commencer(tour); j.auto = Some(0.75); let mut k = 0; while j.ecran != Ecran::Fin && k < 60 * 240 { j.avancer(1. / 60., 0, a); k += 1; let c = j.cam.p; assert!(c.0.is_finite() && c.2.is_finite()); } for _ in 0..90 { j.avancer(1. / 60., 0, a); } assert_eq!(j.ecran, Ecran::Fin); eprintln!("{} s : {:?}, {} objets, {} formes", k / 60, j.tableau(), j.m.noeuds.len(), j.m.formes.len()); if tour == 1 { apres = (j.m.noeuds.len(), j.m.formes.len()); } } assert!(j.m.noeuds.len() < apres.0 + 60 && j.m.formes.len() < apres.1 + 4, "les réserves grossissent"); } }
}
