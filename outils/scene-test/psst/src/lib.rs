//! Psst : le grenier aux énigmes. Cinq lueurs à délivrer par coffre ; chaque énigme est tirée au hasard.
//! Les règles sont dans `regles.rs`, le grenier dans `base.rs`, la mise en scène dans `enigmes/`, les gestes dans `mains.rs` ; ici, le déroulement. Le décor vient du relevé (`games/psst/rust/`). Titres, indices, fiches et sons sont à la page.
pub mod regles; pub mod base; pub mod enigmes; pub mod mains; #[cfg(target_arch = "wasm32")] pub mod web;
use base::*; use libm::{hypot, sin}; use mains::*; use regles::*; use std::f64::consts::PI; use vivant::*;

#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Ecran { Accueil, Jeu, Pause, Fin }
/// ce qui se passe quand le rond noir est fermé
#[derive(Clone)] enum Apres { Charger(usize, Option<Etat>, usize), RetourCoffre, Encore }
const AIRS: [&str; 4] = ["grenier", "veilleuse", "pendule", "grenier"]; const YEUX: [&str; 4] = ["#fff0c0", "#ffb8d8", "#c8d8ff", "#ffc060"];
/// ce qui réagit quand on y touche par curiosité
struct Secret { n: N, nom: &'static str, vibre: f64, vit: f64 }
/// ce qu'on garde d'une fois à l'autre ; la page l'enregistre tel quel
#[derive(Clone, Default, Debug)] pub struct Carnet { pub resolues: Vec<usize>, pub surprises: Vec<String>, pub coffres: usize, pub sac: Sac, pub boite: Option<(Vec<usize>, usize)> }
impl Carnet {
    pub fn lire(texte: &str) -> Carnet {
        let j: serde_json::Value = serde_json::from_str(texte).unwrap_or_default(); let noms = |x: &serde_json::Value| -> Vec<usize> { x.as_array().map_or(vec![], |l| l.iter().filter_map(|n| NOMS.iter().position(|m| Some(*m) == n.as_str())).collect()) };
        let s = &j["sac"]; let b = &j["boite"]; let l = noms(&b["L"]); let n = b["n"].as_u64().unwrap_or(0) as usize; let entiere = l.len() == NB && b["L"].as_array().is_some_and(|x| x.len() == NB) && n < NB;
        Carnet { resolues: noms(&j["resolues"]), surprises: j["surprises"].as_array().map_or(vec![], |l| l.iter().filter_map(|n| n.as_str().map(String::from)).collect()), coffres: j["coffres"].as_u64().unwrap_or(0) as usize, sac: Sac { autres: noms(&s["autres"]), page: noms(&s["page"]), vus: noms(&s["vus"]) }, boite: entiere.then_some((l, n)) }
    }
    pub fn ecrire(&self) -> String { let noms = |l: &[usize]| -> Vec<&str> { l.iter().map(|i| NOMS[*i]).collect() }; let mut j = serde_json::json!({ "resolues": noms(&self.resolues), "surprises": self.surprises, "coffres": self.coffres, "sac": { "autres": noms(&self.sac.autres), "page": noms(&self.sac.page), "vus": noms(&self.sac.vus) } }); if let Some((l, n)) = &self.boite { j["boite"] = serde_json::json!({ "L": noms(l), "n": n }); } j.to_string() }
    fn n(&self) -> usize { self.boite.as_ref().map_or(0, |b| b.1) }
}
pub struct Partie {
    pub c: Ctx, pub v: Option<Box<dyn Enigme>>, pub m: Mains, pub coffre: Coffre, dormeur: Option<Dormeur>, arrivee: Option<Lueur>, secrets: Vec<Secret>, scene: usize, bois: Vec<Vers>,
    pub ecran: Ecran, pub carnet: Carnet, iris: Option<(Apres, f64)>, depart: Option<Etat>, pub niveau: usize, tranquille: f64, resolus: usize, finale: bool, fini: bool, souris: f64, tapes: usize, pub demo: Option<Demo>, main: Option<(f64, f64, bool)>, muet: bool, dernier_son: bool, silence: bool, r: Graine, /// chaque énigme repart de ce tirage, pour les essais
    graine: Option<u32>, /// toujours la même énigme, pour les essais
    pub force: Option<usize>, /// joue le bon geste à ce rythme, en secondes ; négatif : personne
    pub cadence: f64, attente: f64, /// passe les ronds noirs, pour les essais
    pub presse: bool,
}
pub fn ouvrir(fichier: &[u8], graine: u64, leger: bool, aspect: f64) -> Result<Partie, String> {
    let mut m = Monde::ouvrir(fichier)?;
    // sept bois, dont le dessin est calculé une fois pour toutes sur la carte graphique, chacun par un plan à lui
    let bs = m.scene("bois"); let plan = m.camera("plan"); let bois = m.liste("plans").into_iter().enumerate().map(|(i, p)| { let racine = m.groupe(None); m.donner(p, racine); let s = Scene { racine, ..m.scenes[bs].clone() }; m.scenes.push(s); Vers { image: m.textures[&format!("bois{i}")][0], scene: m.scenes.len() - 1, camera: plan, garder: false, vide: [0., 0., 0., 1.], plat: true, cadre: None, ciseaux: None } }).collect();
    let secrets = { let s = |n: N, nom: &'static str| Secret { n, nom, vibre: 0., vit: 0. }; let mut l: Vec<Secret> = m.liste("secrets.plante").into_iter().map(|n| s(n, "plante")).collect(); l.extend((0..4).map(|i| s(m.n(&format!("flammes.{i}.f")), "bougie"))); l.push(s(m.n("secrets.bonbons"), "bonbons")); l.push(s(m.n("secrets.globe"), "globe")); l.extend(m.liste("amp").into_iter().map(|n| s(n, "guirlande"))); l.push(s(m.n("souris"), "souris")); l.push(s(m.n("abat"), "lampe")); l };
    let (coffre, mains, scene) = (Coffre::nouveau(&m), Mains::nouvelles(&m), m.scene("lieu")); let mut c = Ctx::nouveau(m, leger, graine); (c.g.l, c.g.h) = if aspect < 1. { (390., 390. / aspect) } else { (1280., 1280. / aspect) };
    let mut p = Partie { c, v: None, m: mains, coffre, dormeur: None, arrivee: None, secrets, scene, bois, ecran: Ecran::Accueil, carnet: Carnet::default(), iris: None, depart: None, niveau: 0, tranquille: 0., resolus: 0, finale: false, fini: false, souris: 20., tapes: 0, demo: None, main: None, muet: false, dernier_son: false, silence: false, r: Graine::de(graine as u32 ^ (graine >> 32) as u32), graine: None, force: None, cadence: -1., attente: 0., presse: false };
    p.accueil(); p.c.eclairer(0.016, 0., 0.); Ok(p)
}
/// une scène entière vue de face, pour le coffre
const COFFRE: Vue = Vue { l: 7.4, h: 6.2, inc: 0.36, y: 1.75, z: -0.6, ..VUE };
/// les bruits des règles, quand la mise en scène n'a pas fait le sien
fn bruit(e: &str) -> &'static str { match e { "nonOccupe" | "nonGros" | "nonVis" => "non", "nonBute" => "pose", "nonVide" => "survol", e if e.starts_with("non") => "non", "tourne" => "tourne", "net" | "juste" => "net", "molette" => "molette", "colle" => "colle", "glisse" => "glisse", "pot" => "pot", "papier" => "papier", "entiere" => "entiere", "serrure" => "serrure", "pivote" => "pivote", "axe" => "axe", "bloc" => "bloc", "planche" => "planche", "heure" => "heure", "loquet" => "loquet", "lumiere" | "allume" => "lumiere", "seme" => "seme", "siffle" => "siffle", "visse" | "clic" => "clic", "verse" | "remplit" | "arrose" => "eau", "haut" => "etoile", "trouve" => "confettis", "goutte" => "goutte", "vide" => "efface", "marche" => "marche", "trop" | "pese" => "choc", _ => "pose" } }
fn sobre(e: &str) -> bool { matches!(e, "nonOccupe" | "nonGros" | "nonVis" | "nonBute" | "nonVide") }

impl Partie {
    fn debout(&self) -> bool { self.c.g.l < self.c.g.h } fn quel(&self) -> usize { self.carnet.coffres % 4 }
    fn revenus(&self) -> [bool; 4] { std::array::from_fn(|i| i < 3 && if self.carnet.coffres < 4 { i < self.carnet.coffres } else { i != self.quel() }) }
    fn sauver(&mut self) { let j = self.carnet.ecrire(); self.c.faits.dire_mot("carnet", &[&j], &[]); } fn dit(&mut self, quoi: &str, n: &[f64]) { self.c.faits.dire(quoi, n); }
    fn surprise(&mut self, nom: &str) { if self.carnet.surprises.iter().any(|s| s == nom) { return; } self.carnet.surprises.push(nom.into()); self.sauver(); let n = self.carnet.surprises.len() as f64; self.dit("surprise", &[n]); self.c.son_a("etoile", &[8.]); }
    /* ── Passer d'une scène à l'autre : un rond qui se ferme, puis s'ouvre ── */
    fn fermer(&mut self, a: Apres) { if self.presse { self.faire_apres(a); return; } match &mut self.iris { Some(i) => i.0 = a, None => { self.iris = Some((a, 0.)); self.dit("iris", &[0.]); } } }
    fn faire_apres(&mut self, a: Apres) { match a { Apres::Charger(id, e, n) => { self.charger(id, e); self.niveau = n; } Apres::RetourCoffre => self.retour_coffre(), Apres::Encore => { self.c.phase = Phase::Sort; let q = self.quel(); self.c.ambiance(q); self.c.faits.dire_mot("air", &[AIRS[q]], &[]); self.commencer(true); } } }
    fn vider(&mut self) {
        self.m.actif = false; self.reposer(); self.eteindre(); if let Some(mut e) = self.v.take() { e.finir(&mut self.c); if let Some(j) = self.c.jour.take() { let r = self.revenus(); self.c.g.ciel(r, j * 0.92, false); } } self.c.vider(); self.dormeur = None; self.arrivee = None; self.demo = None; self.main = None; self.c.g.soleil(None, None); self.c.g.vb.roul = 0.; self.c.g.vue.roul = 0.; let g = self.coffre.g; self.c.m[g].vu = false; self.dit("mot", &[]); if self.silence { self.silence = false; self.dit("silence", &[0.]); }
    }

    /* ── Le coffre, entre deux énigmes ── */
    pub fn montrer_coffre(&mut self, n: usize, vite: bool) {
        self.vider(); self.c.ouvrir(); let q = self.quel(); let o = &mut self.c.m[self.coffre.g]; o.vu = true; o.p = v(0., 0.22, -0.3); self.coffre.ouvert = 0.; self.coffre.regard(&mut self.c.m, YEUX[q]); self.coffre.remplir(n, true); self.c.g.lumiere(LUM, vite); let r = self.revenus(); self.c.g.ciel(r, 0., vite); self.c.phase = Phase::Coffre; self.c.pt = 0.; self.dit("interlude", &[1.]);
    }
    pub fn accueil(&mut self) { let (q, n) = (self.quel(), self.carnet.n()); self.c.ambiance(q); self.c.faits.dire_mot("air", &[AIRS[q]], &[]); self.montrer_coffre(n, true); self.decaler(); self.ecran = Ecran::Accueil; self.c.phase = Phase::Accueil; self.c.faits.dire_mot("etat", &["intro"], &[]); }
    fn decaler(&mut self) { let vue = if self.debout() { Vue { l: 5.6, y: 0.1, h: 9., ..COFFRE } } else { Vue { x: -1.9, l: 9.4, h: 6.6, ..COFFRE } }; self.c.g.cadrer(vue, true); }
    /// la taille de la page, en pixels
    pub fn fenetre(&mut self, l: f64, h: f64) { if l > 0. && h > 0. && (l, h) != (self.c.g.l, self.c.g.h) { self.c.g.l = l; self.c.g.h = h; if self.ecran == Ecran::Accueil { self.decaler(); } } }
    /// le carnet gardé par le navigateur, une fois, au départ
    pub fn reprendre_carnet(&mut self, texte: &str) { self.carnet = Carnet::lire(texte); self.c.faits = Faits::default(); self.accueil(); }

    /* ── Une partie : un coffre, cinq énigmes ── */
    pub fn commencer(&mut self, neuve: bool) { if neuve || self.carnet.boite.is_none() { let l = match self.force { Some(i) => vec![i; NB], None => boite(&mut self.carnet.sac, &mut self.r) }; self.carnet.boite = Some((l, 0)); } self.sauver(); self.resolus = 0; self.finale = false; self.fini = false; self.ecran = Ecran::Jeu; self.c.faits.dire_mot("etat", &["play"], &[]); let n = self.carnet.n() as f64; self.dit("etoiles", &[n, 0.]); self.c.son("psst"); self.suivante(); }
    fn suivante(&mut self) { let (l, n) = self.carnet.boite.clone().unwrap(); self.fermer(Apres::Charger(l[n.min(NB - 1)], None, 0)); }
    /// ouvre une énigme ; `e` : son tirage, sinon au hasard
    pub fn charger(&mut self, id: usize, e: Option<Etat>) {
        self.vider(); if let Some(g) = self.graine { self.r = Graine::de(g); } self.dit("interlude", &[0.]); let e = if id == 17 && e.is_none() { Etat::Silence(Silence { voulu: !self.muet, muet: self.muet, tient: 0., bouton: false }) } else { e.unwrap_or_else(|| tirer(id, &mut self.r)) }; self.depart = Some(e.clone()); self.niveau = 0; self.tranquille = 0.; self.tapes = 0;
        let c = &mut self.c; c.monter(id); c.e = e; c.teinte = self.carnet.n() % 5; c.phase = Phase::Entree; c.pt = 0.; c.g.lumiere(LUM, true); c.g.cadrer(VUE, true); c.eclairer(0., 0., 0.); self.v = Some(enigmes::monter(&mut self.c)); self.suivre(); for i in 0..self.c.prises.len() { if self.c.prises[i].mode == Mode::Pose { let l = self.chez(i); let o = self.c.prises[i].o; self.c.m[o].p = l; } }
        let k = self.c.cadre.clone(); self.c.g.cadrer(k.vue, true); if k.lum != LUM { self.c.g.lumiere(k.lum, true); } if id == 17 { self.silence = true; self.dit("silence", &[1.]); } self.dernier_son = self.muet; self.c.phase = Phase::Entree; self.c.pt = 0.; self.c.faits.dire_mot("titre", &[NOMS[id]], &[]); self.m.actif = true;
        let mut l: Vec<(f64, Id)> = self.c.prises.iter().filter(|p| !p.discret).map(|p| (self.c.m[p.o].p.0, p.id)).collect(); l.sort_by(|a, b| a.0.total_cmp(&b.0)); for (k, (_, id)) in l.into_iter().enumerate() { self.c.attendu.push((1.1 + 0.11 * k as f64, Suite::Saut(id))); }
    }
    /// les règles décident, la scène réagit
    pub fn jouer(&mut self, c: Coup) -> Option<Fait> { if !matches!(self.c.phase, Phase::Jeu | Phase::Entree) || self.v.as_ref().is_none_or(|v| v.occupe()) { return None; } let e = self.c.e.jouer(c); self.tranquille = 0.; if self.demo.take().is_some() { self.main = None; self.m.conseil = None; } let e = e?; self.annoncer(e, Some(c)); Some(e) }
    fn annoncer(&mut self, e: Fait, c: Option<Coup>) {
        let fait = self.v.as_mut().is_some_and(|v| v.ev(&mut self.c, &e, c.as_ref())); if !fait { self.c.son(bruit(e.e)); }
        if let (true, Some(c)) = (e.non(), c) { if let Some(i) = self.c.rang(c.id) { self.c.prises[i].refus = 0.6; } let t = self.c.pt; for i in 0..self.c.lueurs.len() { if self.c.lueurs[i].f.mine == Mine::Content { self.c.lueurs[i].f.mine = Mine::Rit; self.c.attendu.push((t + 0.9, Suite::Sourit(i))); } } if !sobre(e.e) { self.c.attendu.push((t + 0.35, Suite::Rire)); } }
        if !e.non() && self.niveau >= 1 { self.dit("abrege", &[1.2]); } if self.c.e.fini() && !self.v.as_ref().is_some_and(|v| v.retarde(&e)) { self.gagner(); }
    }
    /// les gestes et les surprises que l'énigme a demandés d'elle-même
    fn suivre(&mut self) { for c in std::mem::take(&mut self.c.coups) { self.jouer(c); } for s in std::mem::take(&mut self.c.surprises) { self.surprise(s); } if std::mem::take(&mut self.c.gagne) { self.gagner(); } if let Some(j) = self.c.jour.take() { let r = self.revenus(); self.c.g.ciel(r, j * 0.92, false); } }
    pub fn gagner(&mut self) {
        if !matches!(self.c.phase, Phase::Jeu | Phase::Entree) { return; } self.c.attendu.clear(); self.lacher(true); self.c.phase = Phase::Gagne; self.c.pt = 0.; self.c.attendu.clear(); self.reposer(); self.m.actif = false; self.m.conseil = None; self.demo = None; self.main = None; self.dit("mot", &[]); for l in &mut self.c.lueurs { l.f.mine = Mine::Rit; } self.dit("interlude", &[1.]); self.resolus += 1; let id = self.c.id; if !self.carnet.resolues.contains(&id) { self.carnet.resolues.push(id); } if let Some(b) = &mut self.carnet.boite { b.1 = (b.1 + 1).min(NB); } self.sauver(); self.c.son("serrure");
    }

    /* ── Indices : une piste, puis l'explication, puis une main montre le geste ── */
    pub fn indice(&mut self) {
        if self.ecran != Ecran::Jeu || !matches!(self.c.phase, Phase::Jeu | Phase::Entree) { return; } self.c.son("indice"); self.tranquille = 0.; self.niveau = (self.niveau + 1).min(3); let k = self.c.e.conseil();
        if self.niveau < 3 { let muet = match &self.c.e { Etat::Silence(e) => e.voulu as u8 as f64, _ => 0. }; self.c.faits.dire_mot("indice", &[NOMS[self.c.id]], &[(self.niveau - 1) as f64, muet]); if self.niveau == 2 { if let Some(id) = k.map(|c| c.id).filter(|id| self.c.rang(*id).is_some()) { self.m.conseil = Some((id, None)); let t = self.c.pt; self.c.attendu.push((t + 7., Suite::FinConseil)); } } return; }
        let Some(k) = k else { return }; if k.v == Verbe::Attend { self.c.faits.dire_mot("dire", &["attends"], &[4.]); return; } self.c.faits.dire_mot("dire", &["ainsi"], &[3.]); let ici = self.c.rang(k.id).is_some(); if !ici && !matches!(k.v, Verbe::Son | Verbe::Penche) { return; } self.m.conseil = if ici { Some((k.id, if k.v == Verbe::Pose { k.ou } else { None })) } else { None }; self.demo = Some(Demo { coup: k, t: 0. });
    }
    /// recommence l'énigme en cours, avec le même tirage
    pub fn refaire(&mut self) { if self.ecran != Ecran::Jeu || matches!(self.c.phase, Phase::Gagne | Phase::Coffre) || self.depart.is_none() { return; } self.c.son("efface"); let id = self.c.id; if self.silence { self.silence = false; self.dit("silence", &[-1.]); } let e = if id == 17 { None } else { self.depart.clone() }; self.fermer(Apres::Charger(id, e, self.niveau)); }

    /* ── Les petites surprises du grenier ── */
    pub fn secret(&mut self, x: f64, y: f64) {
        if self.v.as_ref().is_some_and(|v| v.saisie()) { return; } for i in 0..self.c.lueurs.len() { let g = self.c.lueurs[i].g; let p = self.c.lieu(g); let e = self.c.g.ecran(p); if hypot(e.0 - x, e.1 - y) < 44. { self.c.lueurs[i].saute = 1.; self.tapes += 1; self.c.son("rire"); if self.tapes == 5 { self.c.lueurs[i].tourne = 1.; self.c.son("atchoum"); self.c.gerbe(p, 26, &TEINTES, Gerbe { force: 3., ..GERBE }); self.surprise("lueur"); } return; } }
        let (de, d) = (self.c.g.cam.p, self.c.g.rayon(x, y)); let mut m = 1e9; let mut b = None; for (i, s) in self.secrets.iter().enumerate() { if !self.c.m[s.n].vu { continue; } let q = self.c.lieu(s.n); self.c.m.tout_placer(s.n); let o: Vec<N> = self.c.m.descendants(s.n).into_iter().filter(|n| self.c.m[*n].maille.is_some()).collect(); let e = self.c.g.ecran(q); let l = hypot(e.0 - x, e.1 - y); let k = match self.c.m.rayon(de, d, &o, 1e9) { Some(h) => h.distance * 0.1, None => if l < 24. { 10. + l } else { 1e9 } }; if k < m { m = k; b = Some((i, q)); } }
        let Some((i, q)) = b else { let p = self.c.g.sur(x, y, 0.1); self.c.gerbe(p, 5, &["#ffe2a8"], Gerbe { force: 0.8, haut: 1.4, taille: 0.1, duree: 0.6, ..GERBE }); let f = self.c.de.entre(260., 320.); self.c.son_a("bois", &[f, 0.07]); return }; let (n, nom) = (self.secrets[i].n, self.secrets[i].nom); let s = &mut self.secrets[i]; let c = &mut self.c;
        match nom {
            "plante" => { s.vibre = 1.; c.son("atchoum"); c.gerbe(q + v(0., 1.4, 0.3), 12, &["#7cc86a", "#ff9fc0", "#ffe2a8"], Gerbe { force: 1.8, ..GERBE }); } "bougie" => { c.souffler(n); c.son("souffle"); c.gerbe(q, 6, &["#d8d0e8"], Gerbe { force: 0.3, haut: 1.6, g: -1., ..GERBE }); } "globe" => { s.vit = 14.; c.son("tourne"); } "guirlande" => { c.guirlande(); c.son("radio"); }
            "souris" => { if q.1 <= -0.3 { return; } c.son("sourit"); c.signe(COEUR, q + v(0., 0.9, 0.2), MONTE); self.souris = -0.4; } "lampe" => { s.vit = 1.; c.son("ressort"); } _ => { s.vibre = 1.2; c.son("confettis"); c.gerbe(q + v(0., 1.2, 0.2), 22, &TEINTES, Gerbe { force: 1.8, haut: 4., taille: 0.16, duree: 1.2, ..GERBE }); }
        } self.surprise(nom);
    }
    fn vivre_decor(&mut self, dt: f64) {
        self.souris -= dt; let haut = self.souris < 0. && self.souris > -4.5; let t = self.c.t; let o = &mut self.c.m[self.c.g.souris]; suit(&mut o.p.1, if haut && self.c.phase != Phase::Gagne { 0.02 } else { -0.75 }, dt, if haut { 5. } else { 12. }); o.r.1 = sin(t * 2.3) * 0.35; if self.souris < -4.5 { self.souris = self.c.de.entre(16., 34.); }
        for b in &mut self.secrets { if b.vibre > 0. { b.vibre -= dt; self.c.m[b.n].r.2 = sin(b.vibre * 26.) * 0.06 * b.vibre; } if b.vit > 0. { let globe = b.nom == "globe"; b.vit = (b.vit - dt * if globe { 6. } else { 0.7 }).max(0.); if globe { self.c.m[b.n].r.1 += b.vit * dt; } else { let n = self.c.g.tete; self.c.m[n].r.2 = sin(b.vit * 18.) * 0.08 * b.vit; } } }
    }

    /* ── Le temps qui passe ── */
    fn pas(&mut self, dt: f64) {
        self.c.t += dt; self.c.pt += dt; if let Some(i) = &mut self.iris { i.1 += dt; if i.1 > 0.45 { let a = self.iris.take().unwrap().0; self.faire_apres(a); self.dit("iris", &[1.]); } }
        let pt = self.c.pt; let mut l = std::mem::take(&mut self.c.attendu); let mut vient = vec![]; l.retain(|a| { if pt >= a.0 { vient.push(a.1); false } else { true } }); self.c.attendu = l; for a in vient { match a { Suite::Saut(id) => if let Some(i) = self.c.rang(id) { self.c.prises[i].saut = 1.; }, Suite::Sourit(i) => if self.c.phase != Phase::Gagne { if let Some(l) = self.c.lueurs.get_mut(i) { if l.f.mine == Mine::Rit { l.f.mine = Mine::Content; } } }, Suite::Rire => self.c.son("rire"), Suite::FinConseil => if self.demo.is_none() { self.m.conseil = None; }, Suite::Appel => self.appeler(), Suite::Enigme(k) => if let Some(v) = &mut self.v { v.suite(&mut self.c, k); self.suivre(); } } }
        let p = self.c.pointe; let vise = if self.c.phase != Phase::Accueil && p.la { Some(self.c.g.sur(p.x, p.y, 1.)) } else { None }; { let c = &mut self.c; self.coffre.vivre(&mut c.m, &mut c.de, dt, c.t, vise); } self.vivre_decor(dt); if self.c.phase == Phase::Entree && self.c.pt > 0.7 { self.c.phase = Phase::Jeu; }
        if matches!(self.c.phase, Phase::Jeu | Phase::Entree) && self.v.is_some() {
            if self.c.id == 17 && self.muet != self.dernier_son { self.dernier_son = self.muet; self.jouer(son(self.muet)); }
            if self.c.phase == Phase::Jeu { let vit = matches!(self.c.e, Etat::Glace(_) | Etat::Pousse(_) | Etat::Cadran(_) | Etat::Silence(_) | Etat::Patience(_)); match self.c.e.temps(dt) { Some(e) => self.annoncer(e, None), None => if vit && self.c.e.fini() { self.gagner(); } } }
            self.tranquille += dt; if self.tranquille > 13. && self.tranquille % 13. < dt && self.c.tenu.is_none() && self.c.id != 19 { let l: Vec<usize> = (0..self.c.prises.len()).filter(|i| { let p = &self.c.prises[*i]; !p.discret && self.v.as_ref().is_some_and(|v| v.si(&self.c, p.id)) }).collect(); if !l.is_empty() { let k = l[self.c.choix(l.len())]; self.c.prises[k].saut = 1.; } }
        }
        if self.v.is_some() { let gagne = self.c.phase == Phase::Gagne; let q = if gagne { self.c.g.cam.p } else { self.c.visite }; let mut l = std::mem::take(&mut self.c.lueurs); for x in &mut l { x.regarde = Some(q); x.vivre(&mut self.c.m, &mut self.c.de, dt, self.c.t); } self.c.lueurs = l; self.v.as_mut().unwrap().vivre(&mut self.c, dt); self.animer_mains(dt); self.suivre(); }
        match self.c.phase { Phase::Gagne => self.delivrer(dt), Phase::Coffre => self.avancer_coffre(dt), Phase::Finale => self.avancer_finale(dt), _ => {} } self.c.animer_effets(dt); self.main = if self.demo.is_some() { self.main_qui_montre(dt) } else { None };
    }
    fn appeler(&mut self) { let p = self.c.m[self.coffre.g].p; let e = self.c.g.ecran(p + v(0., 2.9, 1.2)); let l = self.c.g.l; self.dit("psst", &[borne(e.0 + 90., 90., l - 90.), e.1.max(90.)]); self.c.son("psst"); self.coffre.secoue = 0.35; }
    /// la prison s'ouvre, et la première lueur s'envole vers nous
    fn delivrer(&mut self, dt: f64) {
        let pt = self.c.pt; let k = b01((pt - 0.1) / 1.1); if let Some(e) = &mut self.v { e.fin(&mut self.c, k, dt); } let c = &mut self.c;
        if pt > 0.95 && !c.lueurs.is_empty() {
            let g = c.lueurs[0].g; let teintes = c.lueurs[0].i % 5; if !c.lueurs[0].vole { let p = c.lieu(g); let groupe = c.groupe.unwrap(); c.m.donner(g, groupe); c.m[g].p = p; let l = &mut c.lueurs[0]; l.vole = true; l.depart = p; c.son("vole"); c.son("gagne"); c.gerbe(p, 18, &[TEINTES[teintes], "#fff3d0"], Gerbe { force: 2., haut: 3., ..GERBE }); }
            let u = b01((pt - 0.95) / 1.9); let w = 1. - u; let a = v(c.g.vb.x, 0., c.g.vb.z); let but = a + (c.g.cam.p - a).unit() * (4.2 + u * u * 3.) + v(0., 0.2 + u * u * 3.2, 0.); let (dep, e) = (c.lueurs[0].depart, c.lueurs[0].e); let p = dep.vers(but, doux(0., 0.75, u)) + v(sin(u * 9.) * 1.1 * w * (u * 5.).min(1.), sin(u * 7.) * 0.5 * w, 0.); let o = &mut c.m[g]; o.p = p; o.taille(e * (1. + 0.5 * doux(0., 0.5, u)) * (1. - 0.4 * doux(0.7, 1., u)));
            if c.chance(dt * 26.) { c.gerbe(p, 1, &[TEINTES[teintes]], Gerbe { force: 0.4, haut: 0.4, g: 1.5, taille: 0.22, ..GERBE }); }
        } if pt > 2.9 { self.c.phase = Phase::Sort; self.fermer(Apres::RetourCoffre); }
    }
    fn retour_coffre(&mut self) { let n = self.carnet.boite.as_ref().map_or(1, |b| b.1.max(1)); self.montrer_coffre(n - 1, true); let vue = if self.debout() { Vue { l: 5.8, h: 8.4, y: 1.3, ..COFFRE } } else { COFFRE }; self.c.g.cadrer(vue, true); let mut l = self.c.lueur((n - 1) % 5, 9); l.vole = true; l.f.mine = Mine::Rit; self.c.m[l.g].p = v(-4., 5., 3.); self.arrivee = Some(l); }
    /// la lueur délivrée va se poser dans son étoile
    fn avancer_coffre(&mut self, dt: f64) {
        let pt = self.c.pt; let n = self.carnet.boite.as_ref().map_or(1, |b| b.1.max(1)); let Some(mut a) = self.arrivee.take() else { if pt > 3.3 { self.c.phase = Phase::Sort; self.suivante(); } return };
        let c = &mut self.c; let u = b01((pt - 0.3) / 1.15); let b = self.coffre.place(&mut c.m, n - 1); a.vivre(&mut c.m, &mut c.de, dt, c.t); let o = &mut c.m[a.g]; o.p = v(-3.6, 4.6, 3.4).vers(b, doux(0., 1., u)) + v(0., sin(u * PI) * 1.1, sin(u * PI) * 1.2); o.taille(1.1 * (1. - 0.75 * doux(0.6, 1., u))); if u < 1. { self.arrivee = Some(a); return; }
        c.gerbe(b, 16, &[TEINTES[a.i % 5], "#fff"], Gerbe { force: 1.6, haut: 2., ..GERBE }); c.m.oter(a.g); self.coffre.remplir(n, false); self.coffre.secoue = 0.7; self.dit("etoiles", &[n as f64, 1.]); self.c.son_a("etoile", &[4. + n as f64]); if n >= NB { self.c.phase = Phase::Finale; self.c.pt = 0.; self.finale = false; self.coffre.secoue = 1.4; self.c.faits.dire_mot("air", &["lever"], &[]); return; } self.c.attendu.push((pt + 0.55, Suite::Appel));
    }
    /// les cinq lueurs sont là : le coffre s'ouvre, et celui qui y dormait remonte au ciel
    fn avancer_finale(&mut self, dt: f64) {
        let pt = self.c.pt; let q = self.quel(); let debout = self.debout(); if pt > 0.9 && !self.finale { self.finale = true; self.c.son("coffre"); self.c.g.lumiere(Lum { cle: 0.55, hemi: 0.8, ..LUM }, false); self.c.g.cadrer(if debout { Vue { l: 6.2, h: 9.6, y: 2.3, ..COFFRE } } else { Vue { h: 7.6, y: 2.45, inc: 0.3, ..COFFRE } }, false); } if !self.finale { return; }
        if !self.fini { self.coffre.ouvert = b01((pt - 1.1) / 1.2); } if pt > 1.7 && self.dormeur.is_none() { self.dormeur = Some(self.c.dormeur(q)); self.c.gerbe(v(0., 2.2, 0.3), 40, &["#ffe2a8", "#ffb8d8", "#b8d8ff"], Gerbe { force: 3., haut: 5., taille: 0.24, duree: 1.6, ..GERBE }); }
        if let Some(d) = &mut self.dormeur {
            let c = &mut self.c; let k = doux(0., 1., b01((pt - 1.7) / 2.2)); let o = &mut c.m[d.g]; o.p = v(0., 1.5 + k * 2.5, -0.3 + k * 1.5); o.taille(0.25 + 0.75 * k); let p = o.p; d.vivre(&mut c.m, &mut c.de, dt, c.t, c.g.cam.p); if pt > 3.6 && d.f.mine == Mine::Dort { d.f.mine = Mine::Content; c.son("gagne"); }
            if pt > 4.8 && d.f.mine == Mine::Content { d.f.mine = Mine::Rit; let soleil = q == 3; let mut r = std::array::from_fn(|i| i < 3 && if self.carnet.coffres < 4 { i < self.carnet.coffres } else { i != q }); r[q] = true; c.g.ciel(r, if soleil { 1. } else { 0. }, false); c.g.lumiere(if soleil { Lum { cle: 1.1, hemi: 1.5, env: 1.4, ..LUM } } else { Lum { cle: 0.9, hemi: 1.1, ..LUM } }, false); }
            if c.chance(dt * 9.) { let e = v(c.de.entre(-1.4, 1.4), c.de.entre(-1., 1.2), 0.4); c.gerbe(p + e, 1, &["#fff3d0", "#ffd0e8"], Gerbe { force: 0.3, haut: 0.8, g: 0., taille: 0.2, duree: 1.2 }); }
        } if pt > 7.2 && self.ecran == Ecran::Jeu { self.finir(); }
    }
    fn finir(&mut self) { let q = self.quel(); self.fini = true; self.coffre.ouvert = 1.; self.carnet.coffres += 1; self.carnet.boite = None; self.sauver(); self.ecran = Ecran::Fin; let vue = if self.debout() { Vue { l: 6.4, h: 11.5, y: 0.2, ..COFFRE } } else { Vue { x: -2.2, l: 10., h: 7.8, y: 2.4, inc: 0.3, ..COFFRE } }; self.c.g.cadrer(vue, false); self.c.pt = 7.; self.c.faits.dire_mot("etat", &["end"], &[q as f64]); }
    /// un autre coffre, après la fin
    pub fn encore(&mut self) { if self.ecran == Ecran::Fin && self.iris.is_none() { self.fermer(Apres::Encore); } }
    pub fn pause(&mut self) { if self.ecran == Ecran::Jeu { self.lacher(true); self.ecran = Ecran::Pause; self.c.faits.dire_mot("etat", &["pause"], &[]); } } pub fn reprendre(&mut self) { if self.ecran == Ecran::Pause { self.ecran = Ecran::Jeu; self.c.faits.dire_mot("etat", &["play"], &[]); } }
    /// Espace, devant le coffre : passe à la suite
    pub fn presser(&mut self) { if self.c.phase == Phase::Coffre && self.c.pt > 1.8 { self.c.pt = self.c.pt.max(3.3); } }
    pub fn taire(&mut self, muet: bool) { self.muet = muet; } pub fn robot(&mut self, cadence: f64) { self.cadence = cadence; self.attente = cadence; }
    pub fn semer(&mut self, g: u32) { self.r = Graine::de(g); self.graine = Some(g); }
    /// pour les essais : ouvre une énigme tout de suite, partie lancée ou non
    pub fn essayer(&mut self, id: usize) { if self.ecran != Ecran::Jeu { if self.carnet.boite.is_none() { self.carnet.boite = Some((vec![id; NB], 0)); } self.ecran = Ecran::Jeu; self.c.faits.dire_mot("etat", &["play"], &[]); } if self.iris.take().is_some() { self.dit("iris", &[1.]); } self.charger(id, None); }
    pub fn ou_sont_elles(&mut self) -> Vec<(String, f64, f64)> { (0..self.c.prises.len()).filter(|i| self.dispo(*i)).collect::<Vec<_>>().into_iter().map(|i| { let e = self.a_l_ecran(i); (self.c.prises[i].id.to_string(), e.0, e.1) }).collect() }
    /// l'ampoule des indices est dans la page, et on peut la prendre
    pub fn dans_la_page(&self) -> bool { self.v.as_ref().is_some_and(|v| v.dans_la_page(&self.c)) }
    fn jouer_seul(&mut self, dt: f64) {
        if self.cadence < 0. { return; } match self.ecran { Ecran::Jeu if self.c.phase == Phase::Jeu => { self.attente -= dt; if self.attente >= 0. { return; } self.attente = self.cadence; let Some(c) = self.c.e.conseil() else { return }; match c.v { Verbe::Attend => {} Verbe::Son => { self.muet = !self.muet; self.dit("bouton-son", &[]); } _ => { self.jouer(c); } } } _ => {} }
    }
}
impl Regles for Partie {
    fn avancer(&mut self, dt: f64, _: u32, _: f64) { if self.ecran != Ecran::Pause { self.jouer_seul(dt); self.pas(dt); } let p = self.c.pointe; let (px, py) = if p.la { (p.x / self.c.g.l * 2. - 1., 1. - p.y / self.c.g.h * 2.) } else { (0., 0.) }; self.c.eclairer(if self.ecran == Ecran::Pause { 0. } else { dt }, px, py); }
    fn monde(&mut self) -> &mut Monde { &mut self.c.m }
    fn image(&self) -> Image { let d = self.c.g.loin; Image { ombre: teinte("#2a1452"), ..Image::simple(self.scene, self.c.g.cam, [d + 5.2, d + 9.5, d + 60.], 2.2, 0.75 * 0.8, 1.03 * 0.95, 1.) } }
    fn avant(&mut self) -> Vec<Vers> { std::mem::take(&mut self.bois) }
    fn faits(&mut self) -> String { self.c.faits.json() }
    /// écran (0 accueil, 1 jeu, 2 pause, 3 fin), phase, lueurs dans le coffre, indices demandés, énigmes résolues dans la partie, force de la musique, la main est là, sa place (deux nombres), elle appuie, curseur (0 rien, 1 main ouverte, 2 fermée), un indice s'offre, les flèches sont là, l'ampoule peut se prendre, rang de l'énigme, un objet est tenu
    fn tableau(&self) -> Vec<f64> { let f = |b: bool| b as u8 as f64; let m = self.main.unwrap_or((0., 0., false)); let musique = if self.c.phase == Phase::Finale && self.dormeur.is_none() { 0.5 } else { 1. } * self.c.cadre.musique; vec![self.ecran as u8 as f64, self.c.phase as u8 as f64, self.carnet.n() as f64, self.niveau as f64, self.resolus as f64, musique, f(self.main.is_some()), m.0, m.1, f(m.2), self.m.curseur as f64, f(self.tranquille > 40. && matches!(self.c.phase, Phase::Jeu | Phase::Entree)), f(self.v.is_some() && self.c.id == 18), f(self.dans_la_page()), self.c.id as f64, f(self.c.tenu.is_some())] }
}

#[cfg(test)] mod essais {
    use super::*;
    fn relevee() -> Vec<u8> { std::fs::read(concat!(env!("CARGO_MANIFEST_DIR"), "/../../../games/psst/rust/complet.bin")).unwrap() } const H: f64 = 1. / 30.;
    fn saine(p: &Partie, ou: &str) { for (i, n) in p.c.m.noeuds.iter().enumerate() { for x in [n.p, n.r, n.e] { assert!(x.0.is_finite() && x.1.is_finite() && x.2.is_finite(), "{ou} : objet {i}"); } } let c = p.c.g.cam.p; assert!(c.0.is_finite() && c.2.is_finite(), "{ou}"); }
    /// chaque énigme, dans ses variantes, se gagne avec les bons gestes, mise en scène comprise ; `part` partage le travail
    fn resoudre(part: usize) {
        let mut p = ouvrir(&relevee(), 3, false, 1.6).unwrap(); p.presse = true; p.commencer(true);
        for id in (0..20).filter(|i| i % 4 == part) { let l = toutes(id); let pas = l.len().div_ceil(24); let mut long: f64 = 0.; for (k, e) in l.into_iter().step_by(pas).enumerate() {
            if let Etat::Silence(e) = &e { p.taire(e.muet); } p.carnet.boite = Some((vec![id; 5], 0)); p.charger(id, Some(e)); p.robot(0.4); let mut t = 0.; while matches!(p.c.phase, Phase::Entree | Phase::Jeu) { p.avancer(H, 0, 1.6); t += H; assert!(t < 180., "{} variante {k} : jamais finie", NOMS[id]); } long = long.max(t); for _ in 0..(2.8 / H) as usize { p.avancer(H, 0, 1.6); } saine(&p, NOMS[id]); assert_eq!(p.c.phase, Phase::Gagne); if !p.c.lueurs.is_empty() { assert!(p.c.lueurs[0].vole, "{}", NOMS[id]); } p.faits();
        } println!("{:<12} {long:.0} s au plus", NOMS[id]); }
    }
    #[test] fn les_enigmes_se_gagnent_1() { resoudre(0); } #[test] fn les_enigmes_se_gagnent_2() { resoudre(1); } #[test] fn les_enigmes_se_gagnent_3() { resoudre(2); } #[test] fn les_enigmes_se_gagnent_4() { resoudre(3); }
    /// un enfant qui touche à tout, à la souris, au doigt et au clavier, puis le robot finit quand même
    #[test] fn rien_ne_casse_au_hasard() {
        for doigt in [false, true] { let mut p = ouvrir(&relevee(), 5, doigt, if doigt { 0.46 } else { 1.6 }).unwrap(); let (l, h) = (p.c.g.l, p.c.g.h); p.presse = true; p.commencer(true); let mut r = Graine::de(11); let f = [Fleche::Gauche, Fleche::Droite, Fleche::Haut, Fleche::Bas, Fleche::Espace, Fleche::Entree, Fleche::Tab]; let mut nb = 0;
            for id in 0..20 { p.carnet.boite = Some((vec![id; 5], 1)); p.charger(id, None); p.robot(-1.); for _ in 0..140 {
                match r.ent(7) { 0..=3 => { let (mut x, mut y) = (r.un() * l, h * 0.2 + r.un() * h * 0.7); if r.ent(2) == 0 && !p.c.prises.is_empty() { let o = p.c.prises[r.ent(p.c.prises.len())].o; let q = p.c.lieu(o); let e = p.c.g.ecran(q); (x, y) = (e.0, e.1 - 5.); } p.appuyer(x, y); let (a, b) = (r.un() * l, r.un() * h); for k in 1..=r.ent(8) { let u = k as f64 / 7.; p.glisser(x + (a - x) * u, y + (b - y) * u, 3., 2., false); p.avancer(H, 0, 1.6); } p.relever(r.ent(9) == 0, !doigt); } 4 | 5 => p.fleche(f[r.ent(7)], r.ent(4) == 0), _ => { if r.ent(6) == 0 { p.indice(); } else if r.ent(12) == 0 { p.refaire(); } else if r.ent(8) == 0 { p.taire(r.ent(2) == 0); } p.glisser(r.un() * l, r.un() * h, 1., 1., !doigt); } } p.avancer(H, 0, 1.6); if !matches!(p.c.phase, Phase::Jeu | Phase::Entree) { p.carnet.boite = Some((vec![id; 5], 1)); p.charger(id, None); } }
                saine(&p, NOMS[id]); p.faits(); p.relever(true, false); p.robot(0.4); let mut t = 0.; while matches!(p.c.phase, Phase::Entree | Phase::Jeu) { p.avancer(H, 0, 1.6); t += H; assert!(t < 240., "{} : bloquée après des gestes au hasard", NOMS[id]); } p.faits(); if id == 0 { nb = p.c.m.noeuds.len(); } } let fin = p.c.m.noeuds.len(); println!("objets : {nb} puis {fin}"); assert!(fin < nb + 1500, "{nb} puis {fin} objets"); }
    }
    /// quatre coffres de suite, de l'accueil au lever du soleil ; même graine, même partie ; le carnet se relit
    #[test] fn quatre_coffres_jusqu_au_soleil() {
        let jouer = |coffres: usize| { let mut p = ouvrir(&relevee(), 9, true, 0.46).unwrap(); p.robot(0.5); let mut o = String::new(); let mut t = 0.; for k in 0..coffres { if k == 0 { p.commencer(false); } else { p.encore(); } let mut d = 0.; while p.ecran != Ecran::Fin || (k > 0 && d < 1.) { p.avancer(H, 0, 0.46); d += H; assert!(d < 900., "coffre {k} : jamais ouvert"); if d > 60. && p.carnet.n() == 1 && k == 0 { let c = Carnet::lire(&p.carnet.ecrire()); assert_eq!(c.ecrire(), p.carnet.ecrire()); } o += &p.faits(); } t += d; assert_eq!(p.carnet.coffres, k + 1); saine(&p, "fin"); } println!("{coffres} coffres en {t:.0} s, {} énigmes", p.carnet.resolues.len()); (o, p.carnet.resolues.len()) };
        let (a, n) = jouer(4); assert_eq!(n, 20, "les vingt énigmes passent dans les quatre premiers coffres"); let (b, _) = jouer(1); assert!(a.starts_with(&b)); let c = Carnet::lire("n'importe quoi"); assert_eq!(c.coffres, 0);
    }
}
