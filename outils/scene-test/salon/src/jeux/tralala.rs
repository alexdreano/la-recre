//! Tralala : les notes arrivent sur les quatre lames d'un marimba, on les joue en rythme. Repris de games/tralala/jeu.js, musique.js et voix.js. Modèle des jeux calés sur la musique : elle part à l'heure dite (`Son::caler`), et la partie suit l'horloge du son.
use crate::{cadre::*, son::*}; use std::{collections::HashMap, sync::Arc}; use tralala::Partie; use vivant::Regles;
const DEBUT: f64 = 0.5; const LANCES: u8 = 4; /// ce que met le son à sortir de l'appareil
const RETARD: f64 = 0.06; const COTES: [f64; 4] = [-0.32, -0.12, 0.12, 0.32]; const TOUCHES: [Touche; 4] = [Touche::Gauche, Touche::Bas, Touche::Haut, Touche::Droite];
/// une lame de marimba, calculée une fois : bois, tube qui résonne, choc feutré du maillet
fn lame(n: i32, doux: bool) -> Bande {
    let sr = 48000.; let f = midi(n as f64); let t = 0.6 * 2f64.powf((60 - n) as f64 / 17.); let long = (sr * (t * 5.5).min(2.6)).ceil() as usize; let mut a = vec![0f64; long]; let w = std::f64::consts::TAU / sr; let h = ((n - 57) as f64 / 30.).clamp(0., 1.);
    for (r, v, t, m) in [(1., 1., t, 0.0012), (1.0016, 0.55, t * 1.5, 0.016), (3.94, if doux { 0.1 } else { 0.24 } * (1. - 0.55 * h), t * 0.17, 0.001), (9.6, if doux { 0. } else { 0.05 } * (1. - h), 0.018, 0.0006)] { if v == 0. || f * r > 6500. { continue; } let u = w * f * r; let (kd, km) = ((-1. / (t * sr)).exp(), (-1. / (m * sr)).exp()); let (mut d, mut q) = (1., 1.); for (i, a) in a.iter_mut().enumerate() { *a += v * (u * i as f64).sin() * d * (1. - q); d *= kd; q *= km; } }
    let (mut l, mut l2, mut g) = (0., 0., n as u64 * 7919 + 1); for (i, a) in a.iter_mut().take((sr * 0.03) as usize).enumerate() { g = g * 16807 % 2147483647; l += (g as f64 / 1073741823.5 - 1. - l) * 0.11; l2 += (l - l2) * 0.11; *a += l2 * if doux { 0.5 } else { 1.1 } * (-(i as f64) / (sr * 0.006)).exp(); }
    let max = a.iter().fold(1e-9f64, |m, v| m.max(v.abs())); let fin = a.len(); Bande { taux: sr, voies: 1, v: a.iter().enumerate().map(|(i, v)| (v * 0.9 / max * ((fin - i) as f64 / (sr * 0.05)).min(1.)) as f32).collect() }
}
struct Zik { s: Son, lames: HashMap<(i32, bool), Arc<Bande>> }
impl Zik {
    /// `coupe` : durée avant d'étouffer la lame
    fn note(&mut self, n: f64, vol: f64, t: f64, v: usize, doux: bool, coupe: f64) { let k = (n as i32, doux); let bande = self.lames.entry(k).or_insert_with(|| Arc::new(lame(k.0, k.1))).clone(); self.s.lire(Lecture { bande, debut: 0., long: 9., pas: 1., vol: vol * (1. - 0.012 * (n - 72.).max(0.)) * 0.5, t: t.max(self.s.maintenant()), tenue: if coupe > 0. { coupe * 0.3 } else { 99. }, lache: if coupe > 0. { coupe / 3. } else { 0.1 }, cote: COTES[v % 4], sec: 1., salle: 0.6, grave: 0., bus: Bus::Direct, famille: LANCES }); }
    fn monte(&mut self, sons: &[i32], n: usize, vol: f64) { let t = self.s.maintenant(); for (i, k) in (60..92).filter(|k| sons.contains(&(k % 12))).take(n).enumerate() { self.note(k as f64, vol, t + i as f64 * 0.06, i, false, 0.); } }
    fn couper(&self) { self.s.silence(); self.s.relacher(self.s.maintenant(), 0.03, LANCES); }
}
struct Tralala { p: Partie, z: Zik, morceau: String, suivant: String, pas: f64, duree: f64, t: Vec<f64>, /// l'instant zéro du morceau sur l'horloge du son ; rien tant que la bande n'est pas prête
    t0: Option<f64>, attend: f64, gele: f64, etoiles: Vec<(f64, f64, f64)>, nom: String }
fn bandes(id: &str) -> (String, String) { (format!("tralala/musique/{id}.m4a"), format!("tralala/musique/{id}-eclat.m4a")) }
pub fn ouvrir(o: &[u8], graine: u64, c: &mut Cadre) -> super::Ouvert {
    let mut p = tralala::ouvrir(o, graine, false, 16. / 9.)?; p.fenetre(1080.); p.densite(1.); p.accueillir("", c.lire("tralala:dernier").unwrap_or(""), "", c.lire("tralala:animal").unwrap_or("")); let t = p.tableau();
    let mut j = Tralala { p, z: Zik { s: c.son.clone(), lames: HashMap::new() }, morceau: String::new(), suivant: String::new(), pas: 0.5, duree: 1., t, t0: None, attend: 0., gele: -3., etoiles: vec![], nom: String::new() }; j.raconter(c); Ok((Decor::Monde(j.p.dessus()), Box::new(j)))
}
fn ton_record(c: &Cadre) -> String { if c.best > 0. { format!("Ton record : {}", nf(c.best)) } else { String::new() } }
impl Tralala {
    fn charger(&self, id: &str) { let (a, b) = bandes(id); self.z.s.vouloir(&a); self.z.s.vouloir(&b); }
    /// la musique repart à l'instant `de` du morceau, dans `av` secondes ; faux tant qu'elle se décode
    fn lancer(&mut self, de: f64, av: f64) -> bool { let (a, b) = bandes(&self.morceau); let Some(x) = self.z.s.bande(&a) else { return false }; if self.z.s.bande(&b).is_none() && self.attend < 4. { return false; } let t = self.z.s.maintenant() + av; self.z.s.niveau(1.6); self.z.s.plein_en((self.t[4] * 1.15).min(1.), 0.12); let d = de.max(0.); self.z.s.caler(&a, Some(&b), DEBUT + x.decalage() + d, t + d - de); self.t0 = Some(t - de); let n = (av / self.pas).round().min(4.) as i32; for i in 0..n { self.z.note(if i > 0 { 67. } else { 72. }, 0.55, t - (n - i) as f64 * self.pas, 1, false, 0.16); } true }
    fn heure(&self) -> Option<f64> { self.t0.map(|t| self.z.s.maintenant() - t - RETARD) }
    fn tableau(&self, c: &mut Cadre) { let t = &self.t; c.vue.capsules = vec![capsule("gauche", "etoile", nf(t[0])), capsule("centre", "", String::new()).part(t[3])]; if t[1] > 4. { c.vue.capsules.push(capsule("droite", "note", format!("{:.0}{}", t[1], if t[2] > 1. { format!("  ×{:.0}", t[2]) } else { String::new() }))); } c.vue.etiquettes = (0..4).map(|v| etiquette(["←", "↓", "↑", "→"][v], t[5 + v * 2], (t[6 + v * 2] + 0.05).min(0.95))).collect(); }
    fn raconter(&mut self, c: &mut Cadre) {
        self.t = self.p.tableau(); let m = self.z.s.maintenant(); let quand = |t0: Option<f64>, t: f64| t0.map_or(m, |z| z + t);
        for f in lire_faits(&self.p.faits()) { let joue = c.vue.phase == Phase::Jeu; match f.nom.as_str() {
            "morceau" => { self.morceau = f.mot(0).into(); self.charger(&self.morceau.clone()); c.ecrire("tralala:dernier", self.morceau.clone()); } "suivant" => { self.suivant = f.mot(0).into(); self.charger(&self.suivant.clone()); c.ecrire("tralala:dernier", self.suivant.clone()); } "animal" => c.ecrire("tralala:animal", f.mot(0).into()), "debut" => { self.morceau = f.mot(0).into(); self.charger(&self.morceau.clone()); self.nom = f.mot(1).into(); (self.pas, self.duree) = (f.n(2), f.n(3)); c.annoncer(&self.nom.clone(), true, 2.4); }
            "note" if joue => self.z.note(f.n(0), f.n(2), m, f.n(1) as usize, false, 0.), "suite" if joue => self.z.note(f.n(0), 0.7, quand(self.t0, f.n(2)), f.n(1) as usize, false, 0.), "roule" if joue => self.z.note(f.n(0), f.n(2), quand(self.t0, f.n(3)), f.n(1) as usize, true, 0.), "rate" if joue => self.z.note(f.n(0), 0.5, m, 1, false, 0.3), "vide" if joue => self.z.note(f.n(0), 0.22, m, 1, true, 0.1),
            "bravo" => { c.gros(&format!("{:.0} !", f.n(0))); let l: Vec<i32> = (1..f.len()).map(|i| f.n(i) as i32).collect(); self.z.monte(&l, 7, 0.3); }
            "fin" => { let (p, n, pc) = (f.n(0).round(), f.n(1) as u32, f.n(2)); let neuf = p > c.best && c.best > 0.; c.record(p); self.t0 = None; c.vue.phase = Phase::Fin; c.taire(); c.vue.croix = false; for i in 0..n { let (k, t) = ([0., 7., 12.][i as usize % 3], m + 0.3 + i as f64 * 0.22); self.etoiles.push((t, 72. + pc.rem_euclid(12.) + k, 0.6)); self.etoiles.push((t, 60. + pc.rem_euclid(12.) + k, 0.3)); }
                c.fiche(Fiche { titre: nf(p), lignes: vec![self.nom.clone()], bilan: vec![((n > 0), format!("{n} étoile{} sur 3", s(n as f64)))], record: if neuf { "Nouveau record !".into() } else { ton_record(c) }, rangs: vec![vec![principal("rejouer", "Rejouer"), quitter()]], ..Fiche::default() }); } _ => {} } }
        for (t, n, v) in std::mem::take(&mut self.etoiles) { self.z.note(n, v, t, 1, false, 0.); }
    }
}
impl Jeu for Tralala {
    fn image(&mut self) -> Image<'_> { Image::Vivant(&mut self.p) }
    fn accueil(&mut self, c: &mut Cadre) -> Fiche { self.z.couper(); c.vue.capsules.clear(); c.vue.croix = false; Fiche { titre: "Tralala".into(), lignes: vec!["Joue la bonne lame quand la note arrive.".into()], gestes: vec![geste("croix", "une direction par lame : gauche, bas, haut, droite")], record: ton_record(c), rangs: vec![vec![principal("jouer", "Jouer"), quitter()]], ..Fiche::default() } }
    fn commencer(&mut self, c: &mut Cadre) { self.z.couper(); self.t0 = None; self.attend = 0.; self.gele = 0.; self.p.pause(false); self.p.commencer(); c.vue.croix = true; self.raconter(c); }
    fn pause(&mut self, oui: bool, c: &mut Cadre) { if oui { if let Some(h) = self.heure() { self.gele = h.max(0.); } self.t0 = None; self.z.couper(); self.p.pause(true); c.vue.croix = false; } else { self.p.pause(false); self.attend = 0.; c.vue.croix = true; } }
    fn avancer(&mut self, dt: f64, k: &Commandes, aspect: f64, c: &mut Cadre) {
        if c.vue.phase == Phase::Jeu {
            // on attend la musique ; si elle ne vient pas, on joue sans l'orchestre
            if self.t0.is_none() { self.attend += dt; let (de, av) = (self.gele, self.pas * if self.gele > 0. { 3. } else { 4. } + 0.5); if !self.lancer(de, av) { if self.attend > 9. { self.t0 = Some(self.z.s.maintenant() + av - de); } else { if self.attend > 0.4 { c.aide("", "Un instant…"); } self.tableau(c); return; } } c.aide("", ""); }
            let h = self.heure(); self.p.horloge(h); self.z.s.plein_en((self.t[4] * 1.15).min(1.), 0.12); for (v, t) in TOUCHES.into_iter().enumerate() { if k.neuve(t) { self.p.appuyer(v, h); } if !k.tient(t) { self.p.relacher(v); } }
        }
        self.p.avancer(dt, 0, aspect); self.raconter(c);
        if c.vue.phase == Phase::Jeu { self.tableau(c); }
    }
    fn sortir(&mut self, c: &mut Cadre) { if c.vue.phase == Phase::Pause { c.record(self.t[17].round()); } self.z.couper(); }
    fn robot(&mut self, a: f64) { self.p.robot = a; }
}
