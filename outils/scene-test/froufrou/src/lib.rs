//! Froufrou : la poupée à habiller. La page demande, tout se décide ici : la partie, la poupée, son décor et la caméra.
pub mod corps; pub mod decors; pub mod patron; pub mod poupee; pub mod regles; pub mod vitrines; pub mod vue;
#[cfg(target_arch = "wasm32")] pub mod web;
#[cfg(test)] mod essais;
use decors::Decor; use poupee::{Pose, Poupee, envie}; use regles::{Allure, Regles as Partie, Tenue}; use serde_json::{Value, json}; use vivant::*; use vue::{Libre, Vue};

/// ce qui est à l'écran
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Ecran { Accueil, Roue, Atelier, Fin, Essai }
/// les poses de la fin, l'une après l'autre
const DEFILE: [Pose; 5] = [Pose::Star, Pose::Coucou, Pose::Joie, Pose::Hanche, Pose::Reverence];
pub struct Salon { m: Monde, scene: usize, cam: Camera, loin: f64, pub partie: Partie, pub poupee: Poupee, decor: Option<Decor>, pub vue: Vue, pub ecran: Ecran, t: f64, doigt: bool, fin: (f64, usize), /// le format d'une photo d'album, le temps de la prendre
    photo: bool, faits: Faits, vitrine: Option<(Allure, Tenue)> }
/// `fichier` : la poupée, puis un premier décor
pub fn ouvrir(fichier: &[u8], graine: u64, doigt: bool, aspect: f64) -> Result<Salon, String> {
    let mut m = Monde::ouvrir(fichier)?; let scene = m.scene("scene"); let cam = m.camera("cam"); let mut poupee = Poupee::nouvelle(&mut m, graine as u32 | 1, doigt); let partie = Partie::nouvelles("", graine as u32); poupee.choisir(&mut m, &partie.s.m); let lieu = m.lieux.first().map(|l| l.nom.clone());
    let mut s = Salon { m, scene, cam, loin: 5., partie, poupee, decor: None, vue: Vue::nouvelle(aspect), ecran: Ecran::Accueil, t: 0., doigt, fin: (0., 0), photo: false, faits: Faits::default(), vitrine: None }; if let Some(l) = lieu { s.installer(&l); } s.accueillir(); s.avancer(0., 0, aspect); Ok(s)
}
impl Salon {
    /* ── La partie ── */
    /// reprend une sauvegarde
    pub fn reprendre(&mut self, sauve: &str, graine: u32) { self.partie = Partie::nouvelles(sauve, graine); let m = self.partie.s.m.clone(); self.poupee.choisir(&mut self.m, &m); self.montrer(); }
    /// tout ce que la page affiche et garde
    pub fn etat(&self) -> String { json!({ "s": self.partie.s, "annulable": self.partie.annulable(), "note": self.partie.noter() }).to_string() }
    /// pose le décor qui vient d'être joint ; le précédent doit déjà être rendu
    pub fn installer(&mut self, nom: &str) { let d = Decor::ouvrir(&mut self.m, nom, self.doigt); d.eclairer(&mut self.m, self.scene); let r = self.poupee.racine; self.m[r].p.1 = d.h; self.decor = Some(d); if self.partie.s.cur.is_none() { self.montrer(); } }
    pub fn decor(&self) -> Option<&str> { self.decor.as_ref().map(|d| &*d.nom) }
    /// habille la poupée : la tenue du niveau, ou celle de l'accueil
    pub fn montrer(&mut self) { let (l, o) = match (&self.partie.s.cur, &self.vitrine) { (Some(c), _) => (c.look.clone(), c.outfit.clone()), (_, Some(v)) => v.clone(), _ => self.accueil() }; self.poupee.porter(&mut self.m, &l, &o); }
    /// le personnage et la tenue qu'on voit avant la première partie
    fn accueil(&self) -> (Allure, Tenue) {
        let h = self.partie.homme(); let l = if h { json!({ "skin": "#cf9068", "eyes": "#5a341d", "lips": "#b9685e", "hair": "cote", "fringe": "sans", "barbe": "sans", "hairColor": "#3b2318", "hairTip": "#5e3520", "height": 0.5, "girth": 0.25 }) } else { json!({ "skin": "#f0bf9c", "eyes": "#3f9a6b", "lips": "#d9486a", "hair": "ondule", "fringe": "sans", "hairColor": "#7e4a28", "hairTip": "#c8945a", "height": 0.5, "girth": 0.25 }) };
        (serde_json::from_value(l).unwrap(), self.partie.tenue(vitrines::vitrine(&self.partie.s.m, self.decor().unwrap_or("hiver"))))
    }
    /// les habits qui manquent, et ceux qu'on apporte
    pub fn manque(&self) -> Vec<String> { self.poupee.manque() } pub fn donner(&mut self, nom: &str, o: &[u8]) -> Result<(), String> { self.poupee.donner(&mut self.m, nom, o) }
    /* ── Les écrans ── */
    pub fn accueillir(&mut self) { self.ecran = Ecran::Accueil; self.vue.viser("tout"); self.vue.calmer(); self.poupee.pose = Pose::Coucou; self.poupee.content = false; }
    pub fn personnage(&mut self, m: &str) -> bool { if !self.partie.choisir(m) { return false; } self.poupee.choisir(&mut self.m, m); self.accueillir(); self.montrer(); true }
    /// un nouveau niveau : la roue, et la carte où elle s'arrête. La poupée s'y habillera à l'entrée de l'atelier
    pub fn niveau(&mut self, suivant: bool) -> String { if suivant { self.partie.suivant(); } else { self.partie.niveau(); } self.ecran = Ecran::Roue; let (l, i) = self.partie.roue(); json!([l, i]).to_string() }
    /// la roue s'est arrêtée : la poupée attend dans son décor
    pub fn attendre(&mut self) { self.poupee.content = false; self.poupee.pose = Pose::Douce; self.vue.calmer(); self.poupee.ry = 0.; self.montrer(); }
    pub fn atelier(&mut self) { self.ecran = Ecran::Atelier; self.poupee.pose = Pose::Douce; self.poupee.content = false; self.montrer(); }
    pub fn rayon(&mut self, k: &str) { self.vue.ouvrir(k, self.poupee.ry); }
    /// terminé : la note, et la poupée défile
    pub fn finir(&mut self) -> String { self.ecran = Ecran::Fin; self.vue.viser("tout"); self.vue.triompher(self.poupee.ry); self.poupee.content = true; self.poupee.pose = Pose::Star; let n = self.partie.noter(); self.fin = (4.3 + 0.42 * n.map_or(1, |n| n.stars) as f64, 0); json!(n).to_string() }
    /// la photo est rangée : ce niveau est fait
    pub fn ranger(&mut self, photo: Value) { if let Some(c) = &mut self.partie.s.cur { c.done = Some(true); c.photo = (!photo.is_null()).then_some(photo); } }
    pub fn nommer(&mut self, nom: &str) { let d = if self.partie.homme() { "Mon héros" } else { "Ma poupée" }; if let Some(c) = &mut self.partie.s.cur { c.name = if nom.trim().is_empty() { d } else { nom.trim() }.into(); } }
    /* ── S'habiller ── */
    pub fn porter(&mut self, cat: &str, id: &str) { self.poupee.reagir(envie(cat)); if self.partie.porter(cat, id) { self.montrer(); } }
    pub fn oter(&mut self, cat: &str) { self.partie.oter(cat); self.montrer(); }
    pub fn teindre(&mut self, cat: &str, quoi: &str, v: &str) { self.partie.teindre(cat, quoi, v); self.montrer(); }
    pub fn changer(&mut self, k: &str, v: Value, leger: bool) { if self.partie.trait_(k, v, leger) { self.montrer(); } }
    pub fn annuler(&mut self) -> bool { let b = self.partie.annuler(); if b { self.montrer(); } b }
    pub fn surprendre(&mut self) { self.partie.surprise(); self.vue.viser("tout"); self.vue.virevolter(self.poupee.ry); self.montrer(); }
    pub fn robot(&mut self, adresse: f64) { self.partie.robot(adresse); self.montrer(); }
    /* ── Le doigt ── */
    pub fn glisser(&mut self, dx: f64, dy: f64) { let mut r = self.poupee.ry; self.vue.glisser(dx, dy, self.doigt, &mut r); self.poupee.ry = r; }
    /// la souris est en x, y (en points) : la poupée la suit des yeux
    pub fn regarder(&mut self, x: f64, y: f64) { self.vue.regarder(); let (l, h) = (self.vue.l, self.vue.h); self.poupee.regard = Some([(x - l * 0.5 + self.vue.cote()) / (l * 0.45), -(y - h * 0.34) / (h * 0.5)]); }
    /// revient la voir de face, tout entière
    pub fn entiere(&mut self) { self.vue.viser("tout"); self.vue.face(self.poupee.ry); }
    pub fn tourner(&mut self, s: f64) { self.vue.tourner(s, self.poupee.ry); }
    pub fn placer(&mut self, cote: f64, bas: f64, large: f64, pres: f64) { self.vue.placer(Libre { cote, bas, large, pres }); }
    /// le temps d'une photo : 720 × 900, de face
    pub fn photographier(&mut self, oui: bool) { self.photo = oui; let t = self.poupee.tour; self.m[t].r.1 = if oui { 0.12 } else { self.poupee.ry }; self.cadrer(if oui { 0.8 } else { self.vue.l / self.vue.h.max(1.) }); }
    fn cadrer(&mut self, aspect: f64) { let (e, h) = (self.poupee.echelle(), self.decor.as_ref().map_or(0., |d| d.h)); self.cam.aspect = aspect; self.loin = if self.photo { vue::photo(&mut self.cam, e, h) } else { self.vue.poser(&mut self.cam, e, h) }; }
    /// regarder de près, pour un essai : { m, tenue: { haut: 'pull' }, look, vue: 'visage', ry, pose, mood, tilt, fit, cadre, vitrine }
    pub fn essayer(&mut self, v: &Value) {
        let mot = |k: &str| v[k].as_str(); if let Some(m) = mot("m") { if m != self.partie.s.m { self.partie.s.cur = None; self.personnage(m); } } self.ecran = Ecran::Essai; let (mut l, mut o) = match &self.partie.s.cur { Some(c) if v["vitrine"].is_null() => (c.look.clone(), c.outfit.clone()), _ => self.accueil() };
        if let Some(t) = v["look"].as_object() { let mut j = json!(l); for (k, x) in t { j[k] = x.clone(); } if let Ok(x) = serde_json::from_value(j) { l = x; } } if let Some(t) = v["tenue"].as_object() { o = Tenue::new(); for (c, x) in t { let id = x.as_str().or(x["id"].as_str()).unwrap_or(""); if let Some(mut w) = self.partie.tenue(&format!("{c}:{id}")).remove(c) { for (k, d) in [("c1", &mut w.c1), ("c2", &mut w.c2), ("pat", &mut w.pat)] { if let Some(q) = x[k].as_str() { *d = q.into(); } } o.insert(c.clone(), w); } } }
        if self.partie.s.cur.is_none() { self.vitrine = Some((l.clone(), o.clone())); } self.poupee.porter(&mut self.m, &l, &o); self.poupee.pose = Pose::de(mot("pose").unwrap_or("douce")); self.poupee.content = mot("mood") == Some("joie"); self.poupee.ry = v["ry"].as_f64().unwrap_or(0.);
        let c = v["cadre"].as_array().map_or_else(|| vue::cadre(mot("vue").unwrap_or("tout")), |c| std::array::from_fn(|i| c[i].as_f64().unwrap_or(1.))); self.vue.fixer(c, v["tilt"].as_f64().unwrap_or(0.06), v["fit"].as_f64().unwrap_or(1.)); for _ in 0..60 { self.poupee.vivre(&mut self.m, 0.05); }
    }
}
impl Regles for Salon {
    fn avancer(&mut self, dt: f64, _: u32, aspect: f64) {
        self.t += dt; let mut ry = self.poupee.ry; self.vue.vivre(dt, self.ecran == Ecran::Accueil, &mut ry); self.poupee.ry = ry; if self.vue.oublie() { self.poupee.regard = None; }
        if self.ecran == Ecran::Fin { self.fin.0 -= dt; if self.fin.0 < 0. { self.fin.0 += 3.2; self.fin.1 += 1; self.poupee.pose = DEFILE[self.fin.1 % 5]; } }
        self.poupee.vivre(&mut self.m, dt); if let Some(d) = &self.decor { if self.m.lieu(&d.nom).is_some() { d.vivre(&mut self.m, self.t, self.vue.h); } else { self.decor = None; } } let e = self.poupee.echelle(); let r = self.poupee.racine; self.m[r].taille(e); self.cadrer(aspect);
    }
    fn monde(&mut self) -> &mut Monde { &mut self.m }
    fn image(&self) -> Image {
        let d = self.loin; let mut p = Passe { scene: self.scene, camera: self.cam, aussi: vec![], cadre: None }; let Some(q) = &self.decor else { return Image { passes: vec![p], net: [d + 1.6, d + 9., d + 46.], flou: 4., eclat: 0.64, sat: 1.045, ombre: teinte("#3a1a5c"), expo: 1., temps: self.t } }; p.aussi.push((q.scene, false));
        Image { passes: vec![p], net: [d + 1.6, d + 9., d + 46.], flou: q.flou.min(4.), eclat: q.eclat * 0.8, sat: q.sat * 0.95, ombre: q.ombre, expo: q.expo, temps: self.t }
    }
    fn faits(&mut self) -> String { self.faits.json() }
    /// étoiles de la tenue, rotation de la poupée, distance de la caméra, ce qu'elle emploie : formes, matières, objets
    fn tableau(&self) -> Vec<f64> { let n = self.partie.noter().map_or(0, |n| n.stars); let p = self.poupee.poids(&self.m); vec![n as f64, self.poupee.ry, self.loin, p[0] as f64, p[1] as f64, p[2] as f64] }
}
