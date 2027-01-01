//! Le déroulement : on joue un pas, les règles racontent ce qui s'est passé, et chaque chose se montre à son heure. La page reçoit des faits (sons, mots, cadeaux à choisir) et tient les textes.
use crate::{decor::{COTE, lieu}, effets::*, regles::*, scene::*}; use serde_json::{Value, json}; use vivant::*;
type Acte = Box<dyn FnOnce(&mut Voyage)>;
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Ecran { Accueil, Jeu, Pause, Fin }
struct Choix { k: Nom, l: Vec<Nom>, t: f64 }
pub struct Voyage { pub s: Plateau, pub p: Partie, pub ecran: Ecran, neuve: bool, pub gagne: bool, pub t: f64, libre: f64, occupe: bool, attente: Vec<(f64, Acte)>, /// une touche gardée pour la fin du pas en cours
    file: Option<Option<usize>>, chemin: Vec<usize>, deja: bool, choix: Option<Choix>, survol: Option<usize>, clavier: bool, m: Vec<Option<Nom>>, plaques: Vec<usize>, faits: Faits, de: De, /// joue tout seul, avec cette adresse
    pub robot: Option<f64> }
pub fn ouvrir(fichier: &[u8], graine: u64, leger: bool, aspect: f64) -> Result<Voyage, String> { let mut s = Plateau::nouveau(fichier, graine, leger)?; s.cam.aspect = aspect; let mut v = Voyage { s, p: Partie::nouvelle(1, "renard", 0), ecran: Ecran::Accueil, neuve: true, gagne: false, t: 0., libre: 0., occupe: false, attente: vec![], file: None, chemin: vec![], deja: false, choix: None, survol: None, clavier: !leger, m: vec![], plaques: vec![], faits: Faits::default(), de: De::nouveau(graine ^ 77), robot: None }; v.accueil(None, 1 + graine % 1_000_000, ANIMAUX[graine as usize % 9], 0); Ok(v) }
/// la partie gardée par la page, si elle tient debout
pub fn lire(texte: &str) -> Option<Resume> {
    let g: Value = serde_json::from_str(texte).ok()?; let e = |k: &str| g[k].as_f64().filter(|v| v.is_finite()).map(|v| v as i32); let connus: Vec<Nom> = CADEAUX.iter().map(|c| c.k).collect(); let n = e("n").filter(|n| *n >= 0)?;
    Some(Resume { graine: g["graine"].as_f64()?.max(0.) as u64, animal: nom_de(&ANIMAUX, g["animal"].as_str()?)?, n: n as usize, typ: nom_de(&TYPES, g["type"].as_str().unwrap_or("simple")).unwrap_or("simple"), dons: Dons(g["dons"].as_array()?.iter().filter_map(|d| Some((nom_de(&connus, d[0].as_str()?)?, d[1].as_f64()? as i32))).filter(|d| d.1 > 0).collect()), max: e("max").filter(|v| *v > 0)?, lampions: e("lampions").unwrap_or(0), passees: e("passees").unwrap_or(n), reserve: e("reserve").unwrap_or(0), connus: g["connus"].as_array()?.iter().filter_map(|k| nom_de(&connus, k.as_str()?)).collect(), flamme: e("flamme").filter(|v| *v > 0)? })
}
const FETE: [&str; 3] = ["#ffb050", "#ff7a3a", "#fff0a0"]; const JOIE: [&str; 3] = ["#ffe27a", "#ffffff", "#ffb0d8"];
impl Voyage {
    fn apres(&mut self, t: f64, f: impl FnOnce(&mut Voyage) + 'static) { self.attente.push((self.t + t, Box::new(f))); }
    fn son(&mut self, k: &str) { self.faits.dire_mot("son", &[k], &[]); } fn son_n(&mut self, k: &str, n: f64) { self.faits.dire_mot("son", &[k], &[n]); }
    fn pop(&mut self, k: &str) { self.faits.dire_mot("pop", &[k], &[]); } fn aider(&mut self, k: &str) { self.faits.dire_mot("aider", &[k], &[]); } fn sert(&mut self, k: &str) { self.faits.dire_mot("sert", &[k], &[]); }
    fn ou(&self, i: usize) -> V { lieu(i, self.p.c.h) }
    /// un nombre ou une image qui s'envole d'une case, ou du héros
    fn nombre(&mut self, genre: &str, image: &str, n: i32, i: Option<usize>) { let q = i.map_or(V(self.s.heros.x, 0., self.s.heros.z), |i| self.ou(i)); let [x, y] = self.s.ecran(q.0, 1.3, q.2); self.faits.dire_mot("nombre", &[genre, image], &[n as f64, x, y]); }
    fn bord(&mut self, tout: bool) { self.faits.dire("bord", &[tout as i32 as f64]); } fn rythmer(&mut self) { self.faits.dire("rythme", &[]); }
    fn gerbe(&mut self, i: usize, c: &[&'static str]) { let q = self.ou(i); self.s.gerbe(q.0, 0.7, q.2, 26, c, 3.4, Gerbe { f: ETOILE, t: Some(0.2), lum: 1.6 }); }

    /* ── Avancer d'un pas ── */
    pub fn menaces(&self) -> Vec<Option<Nom>> { self.p.c.menaces(self.p.i) }
    fn annoncer(&mut self) {
        let p = &self.p; self.m = if p.fini.is_some() { vec![None; p.c.sol.len()] } else { self.menaces() }; let g = (p.c.gardien.is_some() && p.fini.is_none()).then(|| p.c.tour_(p.c.t + 1)); let mut a: Vec<(usize, Nom)> = self.m.iter().enumerate().filter_map(|(i, k)| k.map(|k| (i, k))).collect(); let vus: Vec<Nom> = a.iter().filter(|x| p.c.vu[x.0]).map(|x| x.1).collect();
        if g.as_ref().is_some_and(|g| g.tire) && p.animal != "souris" && p.don("cape") == 0 { if let Some(i) = p.c.emporte(p.i, 0) { a.retain(|x| x.0 != i); a.push((i, "tire")); } } self.s.alerter(&a, Some(&self.p.c)); if let Some(g) = g { self.s.prevenir(g.quoi().is_some(), g.tire); } self.rythmer(); if !vus.is_empty() { self.aider("danger"); if vus.contains(&"vent") { self.son("gonfle"); } } self.tracer();
    }
    pub fn agir(&mut self, d: Option<usize>) {
        if self.ecran != Ecran::Jeu || self.occupe || self.choix.is_some() { return; } if self.t < self.libre { self.file = Some(d); return; } self.file = None; self.faits.dire("agit", &[]);
        self.p.jouer(d); if let Some(Ev::Bute(d)) = self.p.ev.first() { let d = *d; self.oublier(); self.libre = self.t + self.s.buter(d); self.son("bute"); return; } let ev = self.p.ev.clone(); self.montrer(&ev, d);
    }
    fn oublier(&mut self) { self.chemin.clear(); self.deja = false; }
    fn montrer(&mut self, ev: &[Ev], d: Option<usize>) {
        let (mut t, mut douleur, mut neuf) = (0f64, false, false); let h = self.p.c.h;
        for e in ev { match e {
            Ev::Pas(de, p, prix, offert) => {
                t = self.s.marcher(*de, p, d.unwrap(), h); self.son_n("pas", *prix as f64); if p.glisse > 0 { self.son("glisse"); } if p.bond { let i = p.par[p.par.len().saturating_sub(2)]; self.apres((t - 0.42).max(0.05), move |v| { v.son("bond"); v.s.rebond(i); }); self.apres(t, |v| v.son("retombe")); }
                if p.saut { let k = if self.p.don("plume") > 0 { "plume" } else { self.p.animal }; self.sert(k); self.son("bond"); } if *prix > 1 { self.nombre("prix", "", -prix, Some(*de)); } if let Some(k) = offert { self.nombre("offert", k, 0, Some(*de)); self.sert(k); }
                let eau = self.p.c.sol[p.a] == b'~'; if self.p.don("nuage") > 0 && eau { self.sert("nuage"); self.s.heros.nuage = 1.; } else { self.apres(t, |v| v.s.heros.nuage = 0.); } if self.p.animal == "loutre" && eau { self.sert("loutre"); }
            }
            Ev::Attend(_, k) => { self.son("attend"); t = 0.16; if let Some(k) = k { self.nombre("offert", k, 0, None); self.sert(k); } } _ => {}
        } }
        let q = (t * 0.72).max(0.02);
        for e in ev.iter().cloned() { match e {
            Ev::Vu(l) => { let objets: Vec<Genre> = l.iter().filter_map(|i| self.p.c.objets.en(*i)).map(|o| o.k).collect(); self.apres(q * 0.5, move |v| { let i = v.p.i; v.s.eclairer(&l, Some(i), false); }); if objets.iter().any(|k| *k != Genre::Arche) { neuf = true; if objets.contains(&Genre::Lampion) { self.aider("lampion"); } } }
            Ev::Plus(n, k, i) => self.apres(q + if k == "lampion" { 0.15 } else { 0. }, move |v| { if k != "lampion" { v.son("plus"); } let k = if cadeau(k).is_some() || ANIMAUX.contains(&k) { k } else if k == "lampion" && v.p.don("allumettes") > 0 { "allumettes" } else if k == "braise" && v.p.don("buche") > 0 { "buche" } else { "" }; v.nombre("plus", k, n, Some(i)); if !k.is_empty() { v.sert(k); } }),
            Ev::Lampion(i, n) => { neuf = true; self.apres(q, move |v| { v.s.allumer(i); v.s.heros.joie = 0.55; v.son_n("lampion", n as f64); let o = v.ou(i); v.s.gerbe(o.0, 1., o.2, 26, &["#ffd76a", "#ff9a5a", "#fff3c0", "#ff8ad0"], 3.4, Gerbe { lum: 1.8, ..GERBE }); v.s.un(o.0, 1., o.2, Grain { v: 0.7, t: 3.4, c: "#ffb060", a: 0.7, gr: 1.4, ..GRAIN }); if n == 3 { v.pop("allume"); v.aider("arche"); } }); }
            Ev::Braise(i) => { neuf = true; self.apres(q, move |v| { v.s.prendre(i); v.s.heros.joie = 0.5; v.son("braise"); let o = v.ou(i); v.s.gerbe(o.0, 0.4, o.2, 22, &FETE, 3., Gerbe { lum: 2., ..GERBE }); }); }
            Ev::Coffre(i) => { self.apres(q, move |v| { v.s.ouvrir(i); v.son("coffre"); let o = v.ou(i); v.s.gerbe(o.0, 0.6, o.2, 24, &["#ffd76a", "#fff3c0", "#8fe0ff"], 3.4, Gerbe { f: ETOILE, lum: 1.6, t: Some(0.22) }); }); self.occupe = true; self.apres(t + 0.75, |v| { v.occupe = false; v.proposer("coffre"); }); }
            Ev::Hibou(_) => { self.apres(q, |v| v.son("hibou")); self.occupe = true; self.apres(t + 0.35, |v| { v.occupe = false; v.proposer("hibou"); }); }
            Ev::Poussin(i) => { neuf = true; self.apres(q, move |v| { v.s.adopter(i, h); v.s.heros.joie = 0.6; v.son("poussin"); v.pop("vite"); v.gerbe(i, &JOIE[..2]); }); }
            Ev::Perdu(i) => self.apres(q + 0.5, move |v| { v.s.perdre(i, h); v.son_n("poussin", 1.); v.pop("peur"); }),
            Ev::Nid(i) => { neuf = true; self.apres(q, move |v| { v.s.nicher(); v.s.allumer(i); v.s.heros.joie = 0.9; v.son_n("lampion", 3.); v.son("poussin"); v.pop("chaud"); v.gerbe(i, &["#ffe27a", "#ffffff", "#ff9ac4"]); }); self.apres(q + 1.9, |v| v.aider("arche")); }
            Ev::File(_, i) => self.apres(q * 0.4, move |v| v.s.filer(i, h)),
            Ev::Attrape(i) => { neuf = true; self.apres(q, move |v| { v.s.attraper(); v.s.heros.joie = 0.9; v.son_n("lampion", 3.); v.pop("attrapee"); v.gerbe(i, &JOIE); }); self.apres(q + 1.9, |v| v.aider("arche")); }
            Ev::Pousse(de, a, d) => { self.apres(t + 0.1, move |v| v.s.emporter(de, a, d, h)); t += 0.3; self.oublier(); }
            Ev::Gardien(n, k, tire) => self.apres(q, move |v| { v.s.envois(&v.p.c); let g = v.p.c.gardien.unwrap_or(""); if matches!(k, Some("regard" | "ronfle")) || tire || g != "hibou" && g != "ours" && n % v.p.c.rythme() == 1 { v.s.gardien(tire); v.son_n(g, tire as i32 as f64); } }),
            Ev::Ronce(i) => self.apres(q * 0.6, move |v| { v.s.arracher(i, h); v.son("ronce"); }),
            Ev::Souffle(k) => self.apres(q, move |v| { let c = &v.p.c; v.s.souffler(k, c); let e = c.etres[k]; if c.couloir(e.i, e.d).iter().any(|i| c.vu[*i]) { v.son("vent"); } }),
            Ev::Bouge(k, _) => { let i = self.p.c.etres[k].i; self.apres(q * 0.4, move |v| v.s.bouger(k, i, false, h)); } Ev::Envole(k, _) => self.apres(q + 0.45, move |v| { let i = v.p.c.etres[k].i; v.s.bouger(k, i, true, h); v.son("papillon"); }),
            Ev::Goutte(i) => { self.apres((q - 0.1).max(0.), move |v| v.s.goutte(i, h, false)); if self.p.c.vu[i] { self.apres(q + 0.26, move |v| { v.s.goutte(i, h, true); if ecart(v.p.i, i) < 3. { v.son("goutte"); } }); } }
            Ev::Coup(k, n) => { douleur = true; self.apres(q + 0.2, move |v| { v.nombre("moins", "", -n, None); v.s.secouer(); v.son(match k { "pluie" | "goutte" | "vague" => "pluie", "papillon" => "papillon", _ => "touche" }); v.faits.dire("rouge", &[]); let f = v.s.feu; v.s.un(f.0, f.1, f.2, Grain { v: 1., t: 0.5, vy: 0.8, c: "#cfd4ff", a: 0.5, gr: 2., ..GRAIN }); }); }
            Ev::Pare(k) => self.apres(q + 0.2, move |v| { v.nombre("pare", k, 0, None); v.son("pare"); v.sert(k); }),
            Ev::Secours => self.apres(q + 0.5, |v| { v.pop("secours"); v.son("secours"); v.s.heros.joie = 0.9; let (x, z) = (v.s.heros.x, v.s.heros.z); v.s.gerbe(x, 0.9, z, 40, &FETE, 4.4, Gerbe { lum: 2., ..GERBE }); }),
            Ev::Eteinte => { self.occupe = true; self.apres(t + 0.25, |v| { v.s.heros.fb = 0.; v.s.heros.triste = true; v.son("eteint"); let f = v.s.feu; for _ in 0..9 { let vy = 0.5 + v.de.un() * 0.5; let vx = (v.de.un() - 0.5) * 0.4; v.s.un(f.0, f.1, f.2, Grain { v: 2., t: 0.35, vy, vx, c: "#cfd4ff", a: 0.55, gr: 2.4, on: 0.3, ..GRAIN }); } v.s.mode = Mode::Pres; }); self.apres(t + 2.1, Voyage::finir); }
            Ev::Sortie(i) => { self.occupe = true; self.apres(t, move |v| { v.s.eclat(i); v.s.heros.joie = 1.; v.son("sortie"); if v.p.c.gardien.is_some() { v.s.contenter(); v.son("merci"); v.pop("salue"); } let (x, z) = (v.s.heros.x, v.s.heros.z); v.s.gerbe(x, 0.9, z, 34, &["#ffe08a", "#ffffff", "#ffb0d8"], 3.8, Gerbe { lum: 1.7, ..GERBE }); }); self.apres(t + 0.75, |v| v.proposer("sortie")); }
            Ev::Lune(_) => { self.occupe = true; self.gagne = true; self.apres(t + 0.1, |v| { v.s.mode = Mode::Lune; v.s.allumer_lune(); v.son("lune"); v.s.heros.joie = 4.; v.pop("lune"); }); for k in 0..9 { self.apres(t + 0.4 + k as f64 * 0.35, |v| { let x = v.s.heros.x + (v.de.un() - 0.5) * 5.; let y = 2. + v.de.un() * 2.; let z = v.s.heros.z - 1.5; v.s.gerbe(x, y, z, 26, &["#ffe08a", "#ffffff", "#ffb0d8", "#9fe0ff"], 3.6, Gerbe { f: ETOILE, t: Some(0.24), lum: 1.5 }); }); } self.apres(t + 4.2, |v| v.proposer("lune")); }
            Ev::Froid(_) | Ev::Bocal(_) | Ev::Bute(_) | Ev::Pas(..) | Ev::Attend(..) => {}
        } }
        self.libre = self.t + t; if douleur || neuf || self.p.fini.is_some() || self.p.pause.is_some() { self.oublier(); }
        self.apres(q, |v| { let p = &v.p; let (fini, pause, f) = (p.fini.is_some(), p.pause.is_some(), p.flamme); if !fini { v.s.heros.fb = f as f64 / p.max as f64; } v.bord(false); v.rythmer(); if !fini && !pause { v.annoncer(); } else { v.s.alerter(&[], None); v.s.tracer(&[]); } if f <= 5 && f > 0 && !fini { v.son("faible"); } });
    }

    /* ── Montrer le chemin et le suivre ── */
    fn route(&self, i: usize) -> Vec<usize> {
        let p = &self.p; let r = p.c.depuis(p.i, &p.dons, |i| p.c.vu[i] || p.c.objets.en(i).is_some_and(|o| o.k == Genre::Arche), |a, de| if de == p.i && self.m.get(a).is_some_and(|m| m.is_some()) { 6. } else { 0. });
        if r.d[i] <= 1e8 { return r.route(i); } let mut m = (1e9, None); for (q, d) in r.d.iter().enumerate() { if *d < 1e8 && q != p.i { let e = ecart(q, i) * 10. + d; if e < m.0 { m = (e, Some(q)); } } } m.1.map_or(vec![], |b| r.route(b))
    }
    fn tracer(&mut self) {
        let mut l: Vec<[f64; 3]> = vec![]; if self.ecran == Ecran::Jeu && self.choix.is_none() && !self.occupe { let p = &self.p; if let Some(s) = self.survol.filter(|s| *s != p.i && !self.clavier) { let mut i = p.i; for d in self.route(s) { let Some(t) = p.c.pas(i, d) else { break }; for q in &t.par { let o = self.ou(*q); l.push([o.0, o.2, 0.7]); } i = t.a; } if let Some(d) = l.last_mut() { d[2] = 1.5; } } else { for (d, v) in DIRS.iter().enumerate() { if p.c.pas(p.i, d).is_some() { let o = self.ou(p.i); l.push([o.0 + v.0 as f64 * COTE * 0.62, o.2 + v.1 as f64 * COTE * 0.62, 0.55]); } } } } self.s.tracer(&l);
    }
    pub fn aller(&mut self, i: usize) { if i >= self.p.c.sol.len() || self.ecran != Ecran::Jeu || self.choix.is_some() || self.occupe { return; } self.clavier = false; self.oublier(); if i == self.p.i { self.agir(None); return; } self.chemin = self.route(i); if self.chemin.is_empty() { self.son("bute"); } }
    fn suivre(&mut self) {
        if self.t < self.libre || self.occupe || self.choix.is_some() || self.ecran != Ecran::Jeu { return; } if let Some(d) = self.file { self.oublier(); self.agir(d); return; } let Some(d) = self.chemin.first().copied() else { return };
        let m = |i: usize| self.m.get(i).is_some_and(|m| m.is_some()); match self.p.c.pas(self.p.i, d) { Some(p) if !(self.deja && m(p.a) && !m(self.p.i)) => {} _ => { self.oublier(); return; } } self.chemin.remove(0); self.deja = true; self.agir(Some(d));
    }
    /// une touche ou un geste du doigt ; `repete` : la touche est restée enfoncée. Attendre ne change pas la façon de montrer le chemin
    pub fn touche(&mut self, d: Option<usize>, repete: bool) { if repete && self.t < self.libre { return; } if !repete { self.oublier(); } if d.is_some() { self.clavier = true; } self.agir(d); }
    /// la souris passe au-dessus d'un point de l'écran, de 0 à 1, ou s'en va
    pub fn survoler(&mut self, ou: Option<[f64; 2]>) { let i = ou.and_then(|[x, y]| self.s.case_sous(x, y, self.p.c.h)); if ou.is_some() { self.clavier = false; } if i != self.survol || ou.is_none() { self.survol = i; if self.ecran == Ecran::Jeu { self.tracer(); } } }
    pub fn toucher(&mut self, x: f64, y: f64, souris: bool) { if let Some(i) = self.s.case_sous(x, y, self.p.c.h) { self.aller(i); } if !souris { self.survol = None; } }

    /* ── Choisir un cadeau ── */
    pub fn proposer(&mut self, k: Nom) {
        self.oublier(); self.file = None; let sel = k == "coffre" || k == "hibou"; let l = if sel { self.p.offre(3, 7) } else { let n = self.p.cartes(); self.p.offre(n, 0) }; self.s.tracer(&[]);
        if l.is_empty() { if sel { self.p.pause = None; self.annoncer(); return; } self.pop("aucun"); self.son("non"); self.apres(1.1, Voyage::passer); return; } let mut mots = vec![k]; mots.extend(&l); self.faits.dire_mot("choix", &mots, &[]); self.son("choix"); self.choix = Some(Choix { k, l, t: self.t });
    }
    pub fn choisir(&mut self, i: usize) {
        let Some(c) = &self.choix else { return }; if self.t < c.t + 0.25 { return; } let k = c.k; let Some(carte) = c.l.get(i).copied() else { return }; if k == "hibou" && self.p.flamme <= TROC { self.son("non"); return; } self.faits.dire("pris", &[i as f64]); self.son("cadeau"); self.choix = None; self.occupe = true; if k == "hibou" { self.p.troquer(carte); } else { self.p.prendre(carte); } let ev = self.p.ev.clone();
        self.apres(0.5, move |v| { v.faits.dire("fermer", &[]); v.bord(false); v.s.heros.joie = 0.7; v.s.heros.fb = v.p.flamme as f64 / v.p.max as f64; if k == "sortie" || k == "lune" { v.passer(); } else { v.occupe = false; if let Some(Ev::Vu(l)) = ev.iter().find(|e| matches!(e, Ev::Vu(_))) { let i = v.p.i; v.s.eclairer(l, Some(i), false); } v.annoncer(); } });
    }
    pub fn refuser(&mut self) { if self.choix.as_ref().is_none_or(|c| c.k != "hibou") { return; } self.choix = None; self.p.pause = None; self.faits.dire("fermer", &[]); self.son("attend"); self.annoncer(); }
    // d'une clairière à l'autre, derrière un voile de brume
    fn passer(&mut self) { self.occupe = true; self.faits.dire("passe", &[self.p.allumes as f64, self.p.passees as f64]); self.apres(0.6, |v| { v.p.suivante(); v.faits.dire("garder", &[]); v.entrer(); }); }
    fn entrer(&mut self) {
        self.attente.clear(); self.oublier(); self.file = None; self.choix = None; self.m.clear(); self.s.charger(&self.p); self.s.mode = Mode::Jeu; self.s.viser(&self.p, true); let f = self.p.flamme as f64 / self.p.max as f64; self.s.heros.f = f; self.s.heros.fb = f; self.occupe = true;
        let arches: Vec<(usize, Nom)> = self.p.c.objets.l.iter().filter(|o| o.1.k == Genre::Arche && !o.1.vers.is_empty()).map(|o| (o.0, o.1.vers)).collect(); self.plaques = arches.iter().map(|a| a.0).collect(); self.faits.dire_mot("entrer", &arches.iter().map(|a| a.1).collect::<Vec<_>>(), &[]);
        let k = self.p.n % PAR_MONDE; self.apres(0.08, |v| v.faits.dire("clair", &[])); if k == 0 { self.apres(0.3, |v| { v.pop("monde"); v.son("arrive"); }); }
        if let Some(g) = self.p.c.gardien { self.apres(0.4, move |v| { v.pop("gardien"); v.son(g); }); self.s.mode = Mode::Gardien; self.s.viser(&self.p, true); self.apres(2.6, |v| v.s.mode = Mode::Jeu); } else if MISSIONS.contains(&self.p.c.typ) { self.apres(if k > 0 { 0.3 } else { 2.4 }, |v| { v.pop("mission"); v.son("arrive"); }); }
        let mut t = 0.7; for e in self.p.ev.clone() { match e { Ev::Froid(n) => self.apres(t, move |v| v.nombre("froid", "", -n, None)), Ev::Plus(n, k, _) => self.apres(t, move |v| v.nombre("plus", if cadeau(k).is_some() { k } else { "" }, n, None)), _ => continue } t += 0.5; }
        self.apres(if self.p.c.gardien.is_some() { 2.7 } else { 0.6 }, |v| { v.occupe = false; v.annoncer(); if v.p.n == 0 { v.aider("pas"); } });
    }

    /* ── Les écrans ── */
    /// l'accueil montre la partie gardée, ou la prochaine
    pub fn accueil(&mut self, garde: Option<Resume>, graine: u64, animal: Nom, total: i32) { self.attente.clear(); self.neuve = garde.is_none(); self.p = garde.map_or_else(|| Partie::nouvelle(graine, animal, total), Partie::reprise); self.gagne = false; self.occupe = false; self.choix = None; self.plaques.clear(); self.s.charger(&self.p); let p = &self.p; let l: Vec<usize> = (0..p.c.sol.len()).filter(|i| ecart(*i, p.i) < 3.4).collect(); self.s.eclairer(&l, None, true); self.s.mode = Mode::Pres; self.s.viser(&self.p, true); self.s.heros.f = 1.; self.s.heros.fb = 1.; self.ecran = Ecran::Accueil; }
    /// commence la partie montrée à l'accueil
    pub fn commencer(&mut self, total: i32) { let p = if self.neuve { Partie::nouvelle(self.p.graine, self.p.animal, total) } else { Partie::reprise(self.p.resume()) }; self.lancer(p); }
    pub fn lancer(&mut self, p: Partie) { self.gagne = false; self.p = p; self.ecran = Ecran::Jeu; self.libre = self.t; self.entrer(); }
    pub fn pause(&mut self, oui: bool) { match (oui, self.ecran) { (true, Ecran::Jeu) => self.ecran = Ecran::Pause, (false, Ecran::Pause) => self.ecran = Ecran::Jeu, _ => {} } }
    fn finir(&mut self) { self.attente.clear(); self.plaques.clear(); self.ecran = Ecran::Fin; self.faits.dire("fin", &[]); }
    fn jouer_seul(&mut self, adresse: f64) {
        if let Some(c) = &self.choix { if self.t < c.t + 0.3 { return; } if c.k == "hibou" && self.p.flamme < 10 { self.refuser(); } else { let m = meilleur(&c.l); let i = c.l.iter().position(|k| Some(*k) == m).unwrap(); self.choisir(i); } }
        else if !self.occupe && self.t >= self.libre && !self.attente.iter().any(|a| a.0 < self.t + 0.3) { let d = robot(&mut self.p, adresse, &mut || self.de.un()); self.agir(d); }
    }
    /// ce que la page affiche de la partie
    pub fn partie(&self) -> String { let p = &self.p; let c = &p.c; json!({ "graine": p.graine, "animal": p.animal, "n": p.n, "type": c.typ, "dons": p.dons.0, "max": p.max, "lampions": p.lampions, "passees": p.passees, "reserve": p.reserve, "flamme": p.flamme, "allumes": p.allumes, "i": p.i, "neuf": self.neuve, "gagne": self.gagne, "monde": c.monde, "nuit": c.nuit, "gel": gel(c.nuit), "gardien": c.gardien, "rythme": c.rythme(), "t": c.t, "h": c.h }).to_string() }
    /// de quoi reprendre : l'ordre des cadeaux compte
    pub fn garde(&self) -> String { let r = self.p.resume(); let dons: Vec<String> = r.dons.0.iter().map(|(k, n)| format!("\"{k}\":{n}")).collect(); format!("{{\"graine\":{},\"animal\":\"{}\",\"n\":{},\"type\":\"{}\",\"dons\":{{{}}},\"max\":{},\"lampions\":{},\"passees\":{},\"reserve\":{},\"connus\":{},\"flamme\":{}}}", r.graine, r.animal, r.n, r.typ, dons.join(","), r.max, r.lampions, r.passees, r.reserve, json!(r.connus), r.flamme) }
}
impl Regles for Voyage {
    fn avancer(&mut self, dt: f64, _: u32, aspect: f64) {
        self.s.cam.aspect = aspect; if self.ecran == Ecran::Pause { return; } let dt = if dt.is_finite() { dt.clamp(0., 0.05) } else { 0. }; if self.ecran == Ecran::Jeu { if let Some(a) = self.robot { self.jouer_seul(a); } } self.t += dt;
        while let Some(k) = self.attente.iter().position(|a| a.0 <= self.t) { let (_, f) = self.attente.remove(k); f(self); } if self.ecran == Ecran::Jeu { self.suivre(); } self.s.avancer(dt, &self.p); if std::mem::take(&mut self.s.piou) && self.ecran == Ecran::Jeu { self.son("piou"); }
    }
    fn monde(&mut self) -> &mut Monde { &mut self.s.m } fn image(&self) -> Image { self.s.image() } fn ombres(&mut self) -> bool { self.s.ombres() } fn faits(&mut self) -> String { self.faits.json() }
    /// temps, prêt pour un pas (0 ou 1), puis pour chaque panneau d'arche : x et y à l'écran de 0 à 1, tout près
    fn tableau(&self) -> Vec<f64> { let mut l = vec![self.t, (self.t >= self.libre) as i32 as f64]; for i in &self.plaques { let o = self.ou(*i); let [x, y] = self.s.ecran(o.0, 2., o.2); l.extend([x, y, (ecart(self.p.i, *i) < 2.3 || self.survol == Some(*i)) as i32 as f64]); } l }
}
#[cfg(test)] mod essais {
    use super::*; use vivant::Regles;
    fn ouvre(graine: u64, aspect: f64) -> Voyage { ouvrir(include_bytes!("../../../../games/pfiou/rust/leger.bin"), graine, true, aspect).unwrap() }
    /// des robots jouent des parties entières, scène comprise : rien ne se bloque, rien ne part à l'infini, rien ne s'accumule
    #[test] fn des_parties_entieres_se_dessinent() {
        let mut lunes = 0; let mut faits: std::collections::BTreeMap<String, usize> = Default::default();
        for (k, animal) in ANIMAUX.into_iter().enumerate() {
            let mut v = ouvre(k as u64 + 1, if k % 2 == 0 { 1.7 } else { 0.46 }); let n0 = v.s.m.noeuds.len(); v.lancer(Partie::nouvelle(40 + k as u64, animal, 400)); v.robot = Some(1.); let mut n = 0; let mut fige = 0; let mut avant = (0, 0, 0);
            while v.ecran == Ecran::Jeu && n < 30 * 900 { v.avancer(1. / 30., 0, v.s.cam.aspect); n += 1; let ici = (v.p.n, v.p.pas, v.choix.is_some() as i32); if ici == avant { fige += 1; } else { fige = 0; avant = ici; } assert!(fige < 30 * 12, "{animal} : bloqué, clairière {} ({})", v.p.n, v.p.c.typ); let h = &v.s.heros; assert!(h.x.is_finite() && h.z.is_finite() && v.s.cam.p.0.is_finite()); for f in serde_json::from_str::<Vec<Value>>(&v.faits()).unwrap() { *faits.entry(f[0].as_str().unwrap().into()).or_default() += 1; } }
            if v.gagne || v.p.n >= 12 { lunes += 1; } let plus = v.s.m.noeuds.len() - n0; eprintln!("{animal} : {} clairières en {} s, {plus} objets de plus, {} formes", v.p.passees, n / 30, v.s.m.formes.len()); assert!(plus < 900);
        } eprintln!("{lunes} lunes sur 9, {faits:?}"); for k in ["son", "bord", "entrer", "choix", "pris", "fermer", "passe", "garder", "nombre", "pop", "aider", "fin", "rouge"] { assert!(faits.contains_key(k), "jamais de « {k} »"); }
    }
    #[test] fn une_partie_gardee_se_relit() {
        let mut v = ouvre(3, 1.6); v.lancer(Partie::nouvelle(12, "raton", 90)); v.robot = Some(0.9); for _ in 0..30 * 90 { v.avancer(1. / 30., 0, 1.6); } let g: Value = serde_json::from_str(&v.garde()).unwrap(); let mut h = g.clone(); h["dons"] = g["dons"].as_object().unwrap().iter().map(|(k, n)| json!([k, n])).collect(); let r = Partie::reprise(lire(&h.to_string()).unwrap()); assert_eq!((r.n, r.flamme, r.graine, r.animal), (v.p.n, r.flamme, 12, "raton")); assert_eq!(r.c.sol.len(), v.p.c.sol.len()); assert!(lire("").is_none() && lire("{}").is_none() && lire(r#"{"n":2,"flamme":0}"#).is_none());
    }
    #[test] fn on_joue_au_clavier_au_doigt_et_a_la_souris() {
        let mut v = ouvre(3, 1.6); v.lancer(Partie::nouvelle(12, "renard", 0)); let avance = |v: &mut Voyage, s: f64| for _ in 0..(s * 60.) as usize { v.avancer(1. / 60., 0, 1.6); }; avance(&mut v, 3.); let d = (0..4).find(|d| v.p.c.pas(v.p.i, *d).is_some()).unwrap(); let i = v.p.i; v.touche(Some(d), false); avance(&mut v, 1.); assert_ne!(v.p.i, i); let pas = v.p.pas; v.touche(None, false); avance(&mut v, 1.); assert_eq!(v.p.pas, pas + 1);
        let q = v.ou(i); let [x, y] = v.s.ecran(q.0, 0.12, q.2); v.survoler(Some([x, y])); assert_eq!(v.survol, Some(i)); v.toucher(x, y, true); avance(&mut v, 3.); assert_eq!(v.p.i, i); v.pause(true); let t = v.t; avance(&mut v, 1.); assert_eq!(v.t, t); v.pause(false); avance(&mut v, 0.1); assert!(v.t > t);
    }
}
