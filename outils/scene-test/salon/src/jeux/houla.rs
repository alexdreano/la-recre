//! Houla ! : huit plateaux, trois étoiles chacun. Repris de games/houla/rust/jeu.js et musique.js.
use crate::{cadre::*, son::*}; use houla::vue::Partie; use scene_paf::{scene::Scene, table::Regles};
const PLATEAUX: [(&str, &str); 8] = [("Clairière", "clairiere"), ("Plage", "plage"), ("Potager", "potager"), ("Neige", "neige"), ("Lanternes", "plage"), ("Désert", "desert"), ("Automne", "clairiere"), ("Étoiles", "etoiles")];
const GRELOTS: u32 = 5; const TOUTES: u32 = 24;
struct Bruits { s: Son, gamme: [f64; 5] }
impl Bruits {
    fn air(&mut self, n: &str) { let (long, g) = match n { "plage" => (80., [62., 64., 66., 69., 71.]), "neige" => (69.2308, [67., 69., 72., 74., 76.]), "potager" => (64., [67., 69., 71., 74., 76.]), "desert" => (76.8, [65., 67., 69., 72., 74.]), "etoiles" => (68.5714, [67., 69., 72., 74., 76.]), _ => (68.5714, [65., 67., 69., 72., 74.]) }; self.gamme = g; self.s.air(&format!("houla/musique/{n}.m4a"), 0.5, long, 1.6); }
    fn note(&self, n: i32) -> f64 { midi(self.gamme[n.rem_euclid(5) as usize] + 12. * n.div_euclid(5) as f64) }
    fn lame(&self, f: f64, vol: f64, at: f64, dur: f64) { self.s.ton(Ton { f, dur, vol, at, attaque: 0.006, salle: true, ..TON }); self.s.ton(Ton { f: f * 3.98, dur: 0.06, vol: vol * 0.09, at, ..TON }); }
    fn coup(&self, f: f64, vol: f64) { self.s.ton(Ton { f: f * 1.7, vers: f, dur: 0.14, vol, attaque: 0.003, ..TON }); self.s.bruit(Bruit { dur: 0.04, vol: vol * 0.3, filtre: Filtre::Grave, f: 800., attaque: 0.004, ..BRUIT }); }
    fn bois(&self, f: f64) { let k = (f * 0.22).clamp(0.12, 1.); self.coup(230. - f * 14., 0.5 * k); self.s.ton(Ton { f: self.note(0), dur: 0.05, vol: 0.06 * k, attaque: 0.003, ..TON }); }
    fn choc(&self, animal: bool) { self.coup(120., 0.7); self.lame(self.note(7), 0.07, 0.02, 0.5); let b = if animal { 1.35 } else { 1. }; let t = |f: f64, v: f64, dur, vol, attaque, at, salle| self.s.ton(Ton { f, vers: v, dur, vol, attaque, at, salle, ..TON }); t(330. * b, 250. * b, 0.17, 0.24, 0.02, 0.06, false); t(300. * b, 470. * b, 0.26, 0.22, 0.03, 0.24, true); t(165. * b, 235. * b, 0.26, 0.1, 0.03, 0.24, false); if animal { for i in 0..2 { t(520., 700., 0.09, 0.07, 0.015, 0.56 + i as f64 * 0.13, false); } } }
    fn grelot(&self, n: i32) { let f = self.note(3 + n); for (i, k) in [1., 1.5, 1., 2.].into_iter().enumerate() { let i = i as f64; self.lame(f * k, 0.1 - i * 0.015, i * 0.055, 0.5); } for i in 0..5 { self.s.bruit(Bruit { dur: 0.03, vol: 0.035, filtre: Filtre::Bande, f: 3600., q: 3., at: i as f64 * 0.05, attaque: 0.004, ..BRUIT }); } if n >= 5 { for (i, n) in [5, 7, 9, 10].into_iter().enumerate() { self.lame(self.note(n), 0.12, 0.3 + i as f64 * 0.08, 0.9); } } }
    fn suite(&self, l: &[i32], vol: f64, pas: f64, dur: f64) { for (i, n) in l.iter().enumerate() { self.lame(self.note(*n), vol, i as f64 * pas, dur); } }
    fn perdu(&self) { for (i, n) in [4, 2, 0, -3].into_iter().enumerate() { let f = self.note(n); self.s.ton(Ton { f, vers: f * 0.96, dur: 0.22, vol: 0.18, at: i as f64 * 0.15, attaque: 0.02, ..TON }); } self.s.ton(Ton { f: self.note(-5), vers: self.note(-8), dur: 0.5, vol: 0.2, at: 0.6, attaque: 0.03, ..TON }); }
    fn gagne(&self) { for (i, n) in [0, 2, 4, 5, 7, 5, 7, 10].into_iter().enumerate() { let at = i as f64 * 0.11; self.lame(self.note(n), 0.15, at, 1.1); if i % 2 == 0 { self.lame(self.note(n - 5), 0.1, at, 1.2); } } }
    fn bilan(&self, i: i32, at: f64) { self.lame(self.note(i * 2 + 1), 0.14, at, 0.9); self.lame(self.note(i * 2 + 3), 0.08, at + 0.05, 0.9); }
    fn roule(&self, v: f64, glace: bool) { let k = if glace { (0.02, 900., 160.) } else { (0.034, 190., 70.) }; self.s.souffle(0, Filtre::Bande, k.1 + v * k.2, 0.6, (v * k.0).clamp(0., 0.13), 0.06); }
}
struct Houla { p: Partie, b: Bruits, k: usize, etoiles: [u32; 8] }
pub fn ouvrir(o: &[u8], graine: u64, c: &mut Cadre) -> super::Ouvert { let (s, p): (Scene, Partie) = houla::vue::ouvrir(o, graine)?; let l: Vec<u32> = c.lire("houla:etoiles").and_then(|t| serde_json::from_str(t).ok()).unwrap_or_default(); let etoiles = std::array::from_fn(|i| l.get(i).copied().unwrap_or(0) & 7); let k = c.lire("houla:plateau").and_then(|v| v.parse().ok()).unwrap_or(0usize).min(7); Ok((Decor::Scene(Box::new(s)), Box::new(Houla { p, b: Bruits { s: c.son.clone(), gamme: [65.; 5] }, k, etoiles }))) }
impl Houla {
    fn total(&self) -> u32 { self.etoiles.iter().map(|m| m.count_ones()).sum() }
    fn record(&self) -> String { if self.total() > 0 { format!("Tes étoiles : {} sur {TOUTES}", self.total()) } else { String::new() } }
    fn aller(&mut self, k: usize, c: &mut Cadre) { self.k = k.min(7); c.ecrire("houla:plateau", self.k.to_string()); self.p.choisir(self.k); self.b.air(PLATEAUX[self.k].1); }
    fn fin(&mut self, c: &mut Cadre) {
        let t = self.p.tableau(); let (g, chocs) = (t[2] as u32, t[3]); let m = 1 | if g >= GRELOTS { 2 } else { 0 } | if chocs > 0. { 0 } else { 4 }; let avant = self.total(); self.etoiles[self.k] |= m; c.ecrire("houla:etoiles", serde_json::to_string(&self.etoiles).unwrap()); c.record(self.total() as f64); c.vue.phase = Phase::Fin; self.b.roule(0., false);
        for i in 0..3 { if m >> i & 1 == 1 { self.b.bilan(i, 0.35 + i as f64 * 0.38); } }
        let bilan = vec![(true, "Arrivé sous l’arche".into()), (m & 2 > 0, format!("{g} grelot{} sur {GRELOTS}", s(g as f64))), (m & 4 > 0, if chocs > 0. { format!("{chocs:.0} choc{}", s(chocs)) } else { "Aucun choc".into() })];
        let suite = if self.k < 7 { principal("suivant", "Plateau suivant") } else { principal("accueil", "Choisir un plateau") }; let mut r = vec![suite, bouton("rejouer", "Rejouer")]; if self.k < 7 { r.push(bouton("accueil", "Plateaux")); } r.push(quitter());
        c.fiche(Fiche { titre: if m == 7 { "Parfait !" } else { "Bravo !" }.into(), bilan, record: format!("{}{}", if self.total() > avant && avant > 0 { "De nouvelles étoiles ! " } else { "" }, self.record()), rangs: vec![r], ..Fiche::default() });
    }
}
impl Jeu for Houla {
    fn image(&mut self) -> Image<'_> { Image::Scene(self.p.etat()) }
    fn accueil(&mut self, c: &mut Cadre) -> Fiche { self.aller(self.k, c); c.son.niveau(0.78); c.vue.capsules.clear(); let l: Vec<_> = PLATEAUX.iter().enumerate().map(|(i, p)| Bouton { etoiles: Some(self.etoiles[i]), ..option(format!("plateau:{i}"), p.0, i == self.k) }).collect(); Fiche { titre: "Houla !".into(), lignes: vec!["Penche le plateau et mène la bille sous l’arche.".into(), "Attention aux animaux et au décor !".into()], gestes: vec![geste("manche", "pencher le plateau")], record: self.record(), rangs: vec![l[..4].to_vec(), l[4..].to_vec(), vec![principal("jouer", "Jouer"), quitter()]], ..Fiche::default() } }
    fn choix(&mut self, id: &str, c: &mut Cadre) { if let Some(k) = id.strip_prefix("plateau:").and_then(|k| k.parse().ok()) { self.b.lame(self.b.note(2), 0.08, 0., 0.25); self.aller(k, c); } else if id == "suivant" { self.aller(self.k + 1, c); c.vue.phase = Phase::Jeu; c.vue.fiche = None; self.commencer(c); } }
    fn commencer(&mut self, c: &mut Cadre) { self.p.commencer(); c.son.niveau(0.78); self.b.air(PLATEAUX[self.k].1); self.b.suite(&[0, 2, 4], 0.11, 0.09, 0.6); }
    fn pause(&mut self, oui: bool, c: &mut Cadre) { self.p.pause(oui); c.son.niveau(if oui { 0.2 } else { 0.78 }); }
    fn avancer(&mut self, dt: f64, k: &Commandes, aspect: f64, c: &mut Cadre) {
        let jeu = c.vue.phase == Phase::Jeu; if jeu { self.p.voulu = k.pousse(); } self.p.avancer(dt, 0, aspect);
        for f in faits(&self.p) { match f.nom.as_str() { "bois" => self.b.bois(f.n(0)), "choc" => { self.b.choc(f.n(0) == 1.); c.gros("Houla !"); } "grelot" => { self.b.grelot(f.n(0) as i32); if f.n(0) as u32 == GRELOTS { c.mot("Tous les grelots !"); } } "balise" => { self.b.suite(&[0, 2, 4, 7], 0.11, 0.07, 0.8); c.mot("Repère allumé !"); } "perdu" => self.b.perdu(), "repart" => { c.son.ton(Ton { f: 200., vers: 460., dur: 0.16, vol: 0.22, attaque: 0.01, ..TON }); self.b.lame(self.b.note(4), 0.1, 0.1, 0.5); } "gagne" => { self.b.gagne(); c.gros("Bravo !"); } "fin" => self.fin(c), _ => {} } }
        let t = self.p.tableau(); if c.vue.phase == Phase::Jeu { c.vue.capsules = vec![jauge("gauche", "coeur", t[1] as u32, 3), jauge("centre", "grelot", t[2] as u32, GRELOTS)]; self.b.roule(t[5], t[6] > 0.); }
    }
    fn robot(&mut self, a: f64) { self.p.robot(a); }
}
