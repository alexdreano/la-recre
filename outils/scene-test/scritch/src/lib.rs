//! Scritch, l'atelier de dessin : ses règles et ses mouvements. Le décor vient du relevé (`games/scritch/rust/`), la peinture est dans `encre` (ce qui est touché) et `carte` (la carte graphique). Textes, sons et dessins gardés sont à la page.
pub mod atelier; pub mod cameleon; pub mod demo; pub mod oeuvres; pub mod physique; pub mod carte; pub mod effets; pub mod encre; pub mod outils; pub mod supports; pub mod traits; mod mains; pub mod robot; #[cfg(target_arch = "wasm32")] pub mod web;
use atelier::*; use cameleon::{Cameleon, Vu}; use carte::Carte; use demo::*; use effets::{Effets, Jet, vives}; use encre::*; use libm::{cos, exp, hypot, sin}; use mains::*; use oeuvres::OEUVRES; use outils::*; use physique::{Physique, Sol, decor}; use robot::Robot; use std::{collections::VecDeque, f64::consts::PI}; use supports::{SUPPORTS, Support}; use traits::{Autour, Geste, Traits}; use vivant::*;
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Ecran { Charge, Accueil, Jeu, Pause }
type Suite = Box<dyn FnOnce(&mut Partie)>;
/// ce qui se fait l'un après l'autre quand la feuille change ; `Lire` attend le dessin gardé par la page
enum Pas { Fais(Suite), Glisse(f64, bool), Lire(usize) }
fn fais(f: impl FnOnce(&mut Partie) + 'static) -> Pas { Pas::Fais(Box::new(f)) }
/// d'où vient la feuille qu'on pose ; `Cote` : celle qu'on avait mise de côté
enum Source { Neuve, Garde(Option<Dessin>), Cote }
#[derive(Clone, Copy)] struct Anim { t: f64, d: f64, sens: f64, entree: bool }
/// une démo est en cours : ce que l'enfant retrouvera
#[derive(Clone, Copy)] struct Spectacle { avant: Option<usize>, garde: bool, outil: Outil, coul: usize, taille: usize, motif: usize, i: usize, fin: bool }
/// ce que le caméléon dit : une envie au hasard, « Tu m'avais vu ? », « On continue ? », « À toi ! »
#[derive(Clone, Copy)] pub enum Mot { Idee, Vu, Continue, AToi }
/// l'outil part tremper ; `tourne` : 1 dans l'eau, 2 dans le taille-crayon
#[derive(Clone, Copy)] struct Trempe { t: f64, d: f64, p: V, tourne: u8 }
struct Palette { g: N, anneau: N, godets: Vec<N>, tailles: Vec<N>, cols: usize }
impl Palette { const P: f64 = 0.74; fn lig(&self) -> usize { 12 / self.cols } fn l(&self) -> f64 { self.cols as f64 * Self::P + 0.26 } fn h(&self) -> f64 { self.lig() as f64 * Self::P + 0.88 } fn godet(&self, i: usize) -> [f64; 2] { [((i % self.cols) as f64 - (self.cols - 1) as f64 / 2.) * Self::P, ((i / self.cols) as f64 - (self.lig() - 1) as f64 / 2.) * Self::P - 0.31] } fn taille(&self, i: usize) -> [f64; 2] { [(i as f64 - 1.) * 0.62, self.h() / 2. - 0.36] } }
struct Oeil { g: N, n: N, e: N, x: f64, z: f64, vx: f64, vz: f64 }
struct Objets { corps: Vec<[N; 2]>, palettes: Vec<Palette>, tons: Vec<Vec<Mat>>, poils: [N; 2], eponge: N, dos: Mat, motifs: Vec<usize>, cam: N, bocal: N, eau: Mat, onde: N, m_onde: Mat, pois: N, yeux: N, yg: Vec<Oeil>, perles: N, effets: N, f: N, /// ce qu'on peut toucher, et de quel objet il s'agit
    touche: Vec<(N, usize)> }
struct Reglages { h: R, t: R, dim: R, px: R, relief: R, ft: R, vitre: R, matite: R, voile: R, adapte: R }
pub struct Partie {
    m: Monde, scene: usize, pub at: Atelier, pub enc: Encre, pub tr: Traits, ef: Effets, pub ph: Physique, cam2: Cameleon, carte: Option<Carte>, o: Objets, u: Reglages, de: De, faits: Faits, tactile: bool, pub ecran: Ecran, /// la taille de la page en points, donnée par elle ou déduite de l'image
    fen: [f64; 2], donnee: bool, densite: f64, fen0: [f64; 2],
    pub support: usize, voulu: usize, dims: [f64; 2], debout: bool, ppu: f64, brouillon: bool, x0: f64, fp: V, fe: f64, pal: usize, pal_p: V, pal_k: f64, boc_p: V, boc_k: f64, boc_t: f64, poi: f64, creux: [f64; 12], tk: [f64; 3], ech: f64,
    pub outil: Outil, pub coul: usize, coul_gardee: usize, pub taille: usize, trempe: Option<Trempe>, tour: f64, rinces: u32, presse: f64,
    file: VecDeque<Pas>, anim: Option<Anim>, effacement: Option<(f64, usize, bool)>, attend: Option<f64>, recu: Option<Option<Dessin>>, memoire: bool, plus_tard: Vec<(f64, Suite)>, cote: Option<[f64; 2]>, /// « annuler » rend la feuille d'avant
    retour: bool, demo: Option<Demo>, spect: Option<Spectacle>,
    a_sauver: f64, v_ecrite: u64, t: f64, actif: f64, dernier: f64, attente: f64, bulle: f64, bulle_xy: [f64; 2], eclair: f64, n_ombre: u32, bouge: bool, t_yeux: f64, poke: Vec<f64>, points: Vec<[f64; 3]>, gobe: Option<(V, usize)>, main: Tenue, doigts: Doigts, pub robot: Option<Robot>,
}
/// une matière connue du trait, avec tout ce dont il se sert
macro_rules! autour { ($s:ident, |$a:ident| $e:expr) => {{ let sol = $s.ph.sol; let monde = |x: f64, y: f64| sol.monde(x, y, 0.); let $a = &mut Autour { encre: &mut $s.enc, effets: &mut $s.ef, de: &mut $s.de, monde: &monde }; $e }} } pub(crate) use autour;
pub fn ouvrir(fichier: &[u8], graine: u64, leger: bool, aspect: f64) -> Result<Partie, String> {
    let m = Monde::ouvrir(fichier)?; let fiches = fiches(); let mut noeuds: Vec<N> = (0..10).map(|i| m.n(&format!("outils.{i}.g"))).collect(); noeuds.extend([m.n("taille"), m.n("cam.g")]); let ph = Physique::nouvelle(&m, &fiches, &noeuds);
    let touche = noeuds.iter().enumerate().flat_map(|(i, n)| m.descendants(*n).into_iter().filter(|n| m[*n].maille.is_some()).map(move |n| (n, i)).collect::<Vec<_>>()).collect(); let tons = (0..10).map(|i| m.liste_mats(&format!("outils.{i}.tons")).concat()).collect(); let onde = m.n("bocal.onde");
    let o = Objets { corps: (0..6).map(|i| [0, 1].map(|k| m.n(&format!("corps.{i}.{k}")))).collect(), palettes: [3, 6].iter().enumerate().map(|(i, c)| { let n = |s: &str| format!("palettes.{i}.{s}"); Palette { g: m.n(&n("g")), anneau: m.n(&n("anneau")), godets: m.liste(&n("godets")), tailles: m.liste(&n("tailles")), cols: *c } }).collect(), tons, poils: [m.n("outils.3.poils"), m.n("outils.4.poils")], eponge: noeuds[9], dos: m.mat_de(m.n("dos")), motifs: m.textures["dos"].clone(), cam: noeuds[CAMELEON], bocal: m.n("bocal.g"), eau: m.mat_de(m.n("bocal.eau")), onde, m_onde: m.mat_de(onde), pois: m.n("bocal.pois"), yeux: m.n("yeuxG"), yg: (0..2).map(|i| { let n = |s: &str| m.n(&format!("yG.{i}.{s}")); Oeil { g: n("g"), n: n("n"), e: n("e"), x: 0., z: 0., vx: 0., vz: 0. } }).collect(), perles: m.n("perles"), effets: m.n("effets"), f: m.n("F"), touche };
    let p = |n: &str| m.partage(n); let u = Reglages { h: p("eff.h"), t: p("eff.T"), dim: p("U.dim"), px: p("U.px"), relief: p("U.relief"), ft: p("U.fT"), vitre: p("U.vitre"), matite: p("U.matite"), voile: p("U.voile"), adapte: p("U.adapte") }; let z = V(0., 0., 0.); let fen = deduite(aspect);
    let mut j = Partie { scene: m.scene("lieu"), at: Atelier::nouveau(&m), cam2: Cameleon::nouveau(&m), m, enc: Encre::nouvelle(leger), tr: Traits::nouveaux(leger, &SUPPORTS[0]), ef: Effets::nouveaux(leger), ph, carte: None, o, u, de: De::nouveau(graine), faits: Faits::default(), tactile: leger, ecran: Ecran::Charge, fen, donnee: false, densite: 1., fen0: fen, support: 0, voulu: 0, dims: [8.8, 6.6], debout: false, ppu: 60., brouillon: false, x0: 0., fp: z, fe: 1., pal: 0, pal_p: z, pal_k: 1., boc_p: z, boc_k: 1., boc_t: 0., poi: 0., creux: [0.; 12], tk: [0.; 3], ech: 0., outil: Outil::Crayon, coul: 6, coul_gardee: 6, taille: 1, trempe: None, tour: 0., rinces: 0, presse: 0., file: VecDeque::new(), anim: None, effacement: None, attend: None, recu: None, memoire: false, plus_tard: vec![], cote: None, retour: false, demo: None, spect: None, a_sauver: 0., v_ecrite: 0, t: 0., actif: 0., dernier: -99., attente: 25., bulle: 0., bulle_xy: [0.; 2], eclair: 0., n_ombre: 0, bouge: true, t_yeux: 0., poke: vec![], points: vec![], gobe: None, main: Tenue::default(), doigts: Doigts::default(), robot: None };
    j.debuter(6, 0, false); Ok(j)
}
fn deduite(a: f64) -> [f64; 2] { if a < 0.92 { [390., 390. / a] } else { [800. * a, 800.] } }
impl Partie {
    /* ── Ce que la page demande ── */
    /// le départ : sa couleur et son support d'avant. `memoire` : la page sait rendre un dessin gardé (« lire »)
    pub fn debuter(&mut self, coul: usize, support: usize, memoire: bool) {
        self.memoire = memoire; self.voulu = support.min(5); self.coul_gardee = coul.min(11); self.coul = self.coul_gardee; self.support = self.voulu; self.file.clear(); self.attend = None;
        if memoire { for s in 0..6 { self.file.extend([Pas::Lire(s), fais(move |p| p.vignettes(s))]); } }
        self.file.push_back(fais(|p| { p.installer(p.voulu, Source::Neuve); p.colorier(p.coul, true); p.prendre(Outil::Crayon, true); p.demo = Some(Demo::nouvelle(0, 0., p.enc.l, p.enc.h, &mut p.tr)); let mut k = 0.; for i in 0..12 { if p.ph.main != Some(i) { let h = p.de.entre(8., 10.); p.ph.tomber(i, h, 0.1 + k * 0.05); k += 1.; } } p.fen0 = p.fen; p.ecran = Ecran::Accueil; }));
    }
    /// les autres supports, nus et avec leur dernier dessin, en petit
    fn vignettes(&mut self, s: usize) { let d = self.recu.take().flatten(); self.debout = self.fen[0] < self.fen[1] * 0.92; let [l, h] = d.as_ref().map_or(SUPPORTS[s].dims(self.debout), |d| [d.l, d.h]); self.enc.feuille(l, h, 264. / l, s); self.enc.vignette(But::Nue, 132); if let Some(d) = d { self.enc.remettre(d); } self.enc.vignette(But::Vignette, 264); }
    /// la réponse à « lire » : le dessin gardé, ou rien
    pub fn dessin(&mut self, d: Option<Dessin>) { if self.attend.is_some() { self.attend = None; self.recu = Some(d); } }
    pub fn fenetre(&mut self, l: f64, h: f64) { if l > 0. && h > 0. { self.fen = [l, h]; self.donnee = true; } } pub fn densite(&mut self, r: f64) { if r > 0. { self.densite = r; self.grain(); } }
    pub fn occupe(&self) -> bool { !self.file.is_empty() || self.anim.is_some() || self.attend.is_some() || self.effacement.is_some() } pub fn en_spectacle(&self) -> bool { self.spect.is_some() }
    pub fn commencer(&mut self, s: usize) {
        if self.ecran != Ecran::Accueil || self.occupe() { return; } self.arreter_demo(); self.finir_tout(); self.ecran = Ecran::Jeu; self.prendre(Outil::Crayon, true); self.coul = self.coul_gardee; self.teinter(); self.tr.gouttes.clear(); for (i, n) in [0., 2., 4.].iter().enumerate() { self.marimba(*n, 0.2, i as f64 * 0.09); }
        self.file.extend([Pas::Glisse(1., false), Pas::Lire(s.min(5)), fais(move |p| { let d = p.recu.take().flatten(); p.installer(s.min(5), Source::Garde(d)); }), Pas::Glisse(-1., true), fais(|p| { p.poser_son(); p.actif = 0.; p.dernier = p.t; p.apres(1.1, |p| if p.ecran == Ecran::Jeu && p.spect.is_none() && p.tr.gestes.is_empty() { let m = if p.brouillon { Mot::Continue } else { Mot::Idee }; p.proposer(m, 6.5); }); })]);
    }
    pub fn pause(&mut self, oui: bool) { match (oui, self.ecran) { (true, Ecran::Jeu) => { self.finir_tout(); self.sauver(); self.ecran = Ecran::Pause; self.doigts.la = false; } (false, Ecran::Pause) => { self.ecran = Ecran::Jeu; self.actif = 0.; } _ => {} } }
    pub fn changer(&mut self, s: usize) { if self.occupe() || s == self.support || s > 5 || self.ecran != Ecran::Jeu || self.spect.is_some() { return; } self.oublier_retour(); self.finir_tout(); self.sauver(); self.vent(0.4, 0.12); self.file.extend([Pas::Glisse(1., false), Pas::Lire(s), fais(move |p| { let d = p.recu.take().flatten(); p.installer(s, Source::Garde(d)); }), Pas::Glisse(-1., true), fais(move |p| { p.poser_son(); p.faits.dire("support", &[s as f64]); })]); }
    fn oublier_retour(&mut self) { if self.retour { self.retour = false; self.cote = None; } }
    /// une feuille neuve ; « annuler » fait revenir l'autre
    pub fn neuve(&mut self) {
        if self.occupe() || self.ecran != Ecran::Jeu || self.spect.is_some() { return; } self.finir_tout(); self.enc.valider(); self.oublier_retour(); let s = self.sup();
        if s.dims(self.debout) != self.dims { // le téléphone a tourné depuis : la nouvelle feuille prend sa forme
            self.sauver(); if self.brouillon { self.reserver(); self.retour = true; } self.vent(0.4, 0.12); self.file.extend([Pas::Glisse(1., false), fais(|p| p.installer(p.support, Source::Neuve)), Pas::Glisse(-1., true), fais(|p| { p.poser_son(); p.v_ecrite = u64::MAX; p.a_sauver = 0.6; })]); return; }
        let fin = |p: &mut Partie| { p.cacher_yeux(); p.brouillon = false; p.a_sauver = 0.6; };
        if s.id == "tableau" || s.vitre { self.faits.dire("vent", &[0.6, 0.12, if s.vitre { 300. } else { 500. }, 900.]); self.effacement = Some((0., 0, false)); self.enc.masque_neuf(); fin(self); return; }
        if s.id == "papier" { self.faits.dire("papier", &[]); } else { self.vent(0.4, 0.12); } self.file.extend([Pas::Glisse(1., false), fais(|p| { p.enc.nettoyer(); p.enc.valider(); }), Pas::Glisse(-1., true), fais(move |p| { p.poser_son(); fin(p); })]);
    }
    pub fn peut_annuler(&self) -> bool { self.enc.peut_annuler() || self.retour }
    pub fn annuler(&mut self) {
        if self.ecran != Ecran::Jeu || self.spect.is_some() { return; } if self.enc.peut_annuler() || !self.retour || self.occupe() { return self.remonter(false); }
        self.faits.dire("glisse", &[520., 380., 0.12, 0.12]); self.file.extend([Pas::Glisse(1., false), fais(|p| { p.retour = false; p.installer(p.support, Source::Cote); p.v_ecrite = u64::MAX; p.a_sauver = 0.6; }), Pas::Glisse(-1., true)]);
    }
    pub fn retablir(&mut self) { if self.ecran == Ecran::Jeu && self.spect.is_none() { self.remonter(true); } }
    fn remonter(&mut self, avant: bool) { if self.occupe() || !self.tr.gestes.is_empty() { return; } self.tr.gouttes.clear(); if if avant { self.enc.retablir() } else { self.enc.annuler() } { let (a, b) = if avant { (380., 520.) } else { (520., 380.) }; self.faits.dire("glisse", &[a, b, 0.12, 0.12]); self.a_sauver = 1.3; } }
    /// l'image à emporter arrive avec les images prêtes ; faux si ce n'est pas le moment
    pub fn photo(&mut self) -> bool { if self.occupe() || self.ecran == Ecran::Charge { return false; } self.eclair = 1.; self.choc("verre", 4., 0.4, 0.); self.marimba(7., 0.18, 0.06); self.cam2.joie = 1.4; self.cam2.danser(1.); let px = self.enc.px.map(|v| v as u32); self.enc.lire(But::Photo, px); true }
    /// la vignette du dessin en cours
    pub fn vignette(&mut self) { if !self.occupe() && self.ecran == Ecran::Jeu && self.spect.is_none() { self.finir_tout(); self.enc.vignette(But::Vignette, 264); } }
    /// garde le dessin, s'il a changé : les images arrivent avec les autres, dans l'ordre
    pub fn sauver(&mut self) { if self.spect.is_some() || matches!(self.ecran, Ecran::Charge | Ecran::Accueil) || self.enc.version == self.v_ecrite { return; } self.v_ecrite = self.enc.version; if self.brouillon { let px = self.enc.px.map(|v| v as u32); self.enc.lire(But::Couleurs, px); self.enc.lire(But::Matiere, px); } else { self.faits.dire("oublier", &[self.support as f64]); } self.enc.vignette(But::Vignette, 264); }
    fn reserver(&mut self) { self.enc.ordres.push(Ordre::Reserver); self.cote = Some(self.dims); }
    /* ── Les démos : une œuvre se peint en direct, puis l'enfant retrouve son dessin ── */
    fn arreter_demo(&mut self) { if let Some(mut d) = self.demo.take() { autour!(self, |a| d.arreter(a, &mut self.tr)); } }
    pub fn montrer(&mut self, i: usize) {
        if self.occupe() || i >= OEUVRES.len() || self.ecran == Ecran::Charge { return; } if self.ecran == Ecran::Pause { self.pause(false); } self.finir_tout(); self.arreter_demo(); self.bulle = 0.; self.a_sauver = 0.; let intro = self.ecran == Ecran::Accueil;
        if self.spect.is_none() { let garde = !intro && self.brouillon; self.oublier_retour(); if !intro { self.sauver(); } if garde { self.reserver(); } self.spect = Some(Spectacle { avant: (!intro).then_some(self.support), garde, outil: if intro { Outil::Crayon } else { self.outil }, coul: self.coul_gardee, taille: if intro { 1 } else { self.taille }, motif: self.tr.motif, i, fin: false }); }
        let s = self.spect.as_mut().unwrap(); (s.i, s.fin) = (i, false); self.ecran = Ecran::Jeu; self.tr.gouttes.clear(); self.vent(0.4, 0.12);
        self.file.extend([Pas::Glisse(1., false), fais(move |p| p.installer(OEUVRES[i].s, Source::Neuve)), Pas::Glisse(-1., true), fais(move |p| { p.poser_son(); p.faits.dire("oeuvre", &[i as f64]); p.demo = Some(Demo::nouvelle(i, 14., p.enc.l, p.enc.h, &mut p.tr)); p.actif = 0.; })]);
    }
    /// le dessin de l'enfant revient ; venu de l'accueil, il essaie le support qu'il vient de voir
    pub fn a_toi(&mut self) {
        let Some(a) = self.spect else { return }; if self.occupe() { return; } if self.ecran == Ecran::Pause { self.pause(false); } self.arreter_demo(); self.finir_tout(); self.tr.gouttes.clear(); self.vent(0.4, 0.12); let s = a.avant.unwrap_or(self.support); self.file.push_back(Pas::Glisse(1., false)); if a.avant.is_none() { self.file.push_back(Pas::Lire(s)); }
        self.file.extend([fais(move |p| { p.spect = None; p.coul = a.coul; p.taille = a.taille; p.tr.motif = a.motif; p.prendre(a.outil, true); let d = p.recu.take().flatten(); p.installer(s, if a.garde { Source::Cote } else { Source::Garde(d) }); }), Pas::Glisse(-1., true), fais(|p| { p.poser_son(); p.actif = 0.; p.dernier = p.t; p.apres(0.5, |p| if p.ecran == Ecran::Jeu && p.spect.is_none() && p.tr.gestes.is_empty() { let m = if p.brouillon { Mot::Continue } else { Mot::AToi }; p.proposer(m, 4.); }); })]);
    }
    fn applaudir(&mut self) { if let Some(s) = &mut self.spect { s.fin = true; } self.cam2.joie = 1.4; self.cam2.danser(1.); for (i, n) in [0., 2., 4., 7.].iter().enumerate() { self.marimba(*n, 0.2, i as f64 * 0.09); } let p = self.ph.cameleon().pos + V(0., 0.8, 0.); self.jet(p, 30, Jet { c: &vives(), t: 0.09, genre: 2, v: 3., haut: 4., d: 1.2, ..Default::default() }); }
    /* ── Outils, couleurs, bocal ── */
    pub fn prendre(&mut self, mut o: Outil, muet: bool) {
        if o == self.outil && !muet { if o == Outil::Tampon { return self.motif((self.tr.motif + 1) % 8); } if o != Outil::Doigt { o = Outil::Doigt; } } self.outil = o; self.ph.prendre(indice(o)); self.teinter(); if muet { return; }
        for i in 0..12 { let q = &self.ph.objets[i]; let d = hypot(q.pos.0 - q.hp.0, q.pos.2 - q.hp.2); if self.ph.main != Some(i) && d > 0.22 && d < 1.7 { self.ph.rentre(i, 0.); } } // ce qui a un peu roulé se range tout seul, ce qu'on a lancé reste où il est
        self.faits.dire("outil", &[o as u8 as f64]); if let Some(i) = indice(o) { let q = &self.ph.objets[i]; let (s, t, p) = (q.f.son, q.f.ton + 4., q.pan()); self.choc(s, t, 0.35, p); } else { self.faits.dire("goutte", &[2., 0.12]); } self.marimba((o as usize % 6) as f64, 0.1, 0.);
    }
    pub fn motif(&mut self, i: usize) { let i = i % 8; self.m.montrer(self.o.dos, "map", self.o.motifs.get(i).copied()); self.tr.motif = i; self.faits.dire("motif", &[i as f64]); self.marimba((i % 7) as f64, 0.2, 0.); self.tour = 1.; }
    fn teinter(&mut self) { let c = COULEURS[self.coul].1; for i in 0..10 { let propre = match i { 3 => self.tr.propre[0], 4 => self.tr.propre[1], _ => false }; let v = teinte(if propre { "#cfe6ea" } else { c }); for k in &self.o.tons[i] { self.m.regler(*k, "diffuse", &v); } } self.cam2.colorer(c, false); }
    pub fn colorier(&mut self, i: usize, muet: bool) {
        self.coul = i % 12; self.coul_gardee = self.coul; if !muet && indice(self.outil).is_none_or(|i| self.o.tons[i].is_empty()) { self.prendre(Outil::Crayon, true); } match self.outil { Outil::Pinceau => self.tr.propre[0] = false, Outil::Aquarelle => self.tr.propre[1] = false, _ => self.tr.propre = [false; 2] } self.teinter(); if muet { return; }
        self.creux[self.coul] = 1.; self.faits.dire("goutte", &[(self.coul % 8) as f64, 0.17]); self.faits.dire("couleur", &[self.coul as f64]); if self.trempe_t_il() { let [x, z] = self.palette().godet(self.coul); self.trempe = Some(Trempe { t: 0., d: 0.3, p: self.pal_p + V(x, 0.32, z) * self.pal_k, tourne: 0 }); }
    }
    fn trempe_t_il(&self) -> bool { matches!(self.outil, Outil::Pinceau | Outil::Aquarelle) }
    pub fn epaisseur(&mut self, i: usize) { self.taille = i % 3; self.marimba([0., 2., 4.][self.taille], 0.2, 0.); self.faits.dire("taille", &[self.taille as f64]); }
    fn eclabousse(&mut self, y: f64, n: usize, t: f64, v: f64, haut: f64, d: f64) { let p = V(self.boc_p.0, y, self.boc_p.2); self.jet(p, n, Jet { c: &["#dff6fb"], t, v, haut, genre: 3, d, ..Default::default() }); }
    pub fn rincer(&mut self) {
        self.boc_t = 1.; if !self.trempe_t_il() { self.faits.dire("goutte", &[5., 0.2]); self.faits.dire("goutte", &[2., 0.12]); self.eclabousse(1., 6, 0.07, 1., 3., 0.5); if self.de.un() < 0.35 { self.poisson(); } return; }
        let k = (self.outil == Outil::Aquarelle) as usize; if !self.tr.propre[k] { self.troubler(teinte(COULEURS[self.coul].1), 0.3); self.rinces += 1; } self.tr.propre[k] = true; if k == 0 { self.tr.rincer(&mut self.enc); } self.trempe = Some(Trempe { t: 0., d: 0.8, p: V(self.boc_p.0, 0.5, self.boc_p.2), tourne: 1 }); self.teinter(); self.faits.dire("eau", &[]); self.faits.dire("propre", &[]); self.eclabousse(1., 9, 0.07, 1.2, 3., 0.5); if self.rinces % 4 == 0 { self.apres(0.9, |p| p.poisson()); }
    }
    fn troubler(&mut self, c: [f64; 3], k: f64) { let v = self.m.lu(self.o.eau, "diffuse"); if v.len() == 3 { self.m.regler(self.o.eau, "diffuse", &melc([v[0], v[1], v[2]], c, k)); } }
    pub fn poisson(&mut self) { if self.poi > 0. { return; } self.poi = 0.001; self.boc_t = 1.; self.faits.dire("glisse", &[300., 720., 0.3, 0.14]); self.eclabousse(1., 14, 0.09, 1.6, 4.5, 0.7); self.cam2.peur = 0.8; }
    pub fn tailler(&mut self) {
        if self.outil != Outil::Crayon { self.choc("verre", -5., 0.5, 0.); let d = V(self.de.entre(-1., 1.), 6., self.de.entre(-1., 1.)); self.ph.pousser(&mut self.de, TAILLE, d, 8.); return; } let p = self.ph.objets[TAILLE].pos; self.trempe = Some(Trempe { t: 0., d: 1., p: p + V(0.35, 0.1, 0.), tourne: 2 });
        for i in 0..7 { self.apres(i as f64 * 0.12, move |p| { p.faits.dire("cric", &[(i % 3) as f64]); let q = p.ph.objets[TAILLE].pos; let c = COULEURS[p.coul].1; p.jet(V(q.0, 0.3, q.2), 3, Jet { c: &["#f0cb96", "#e6b878", c], t: 0.15, v: 1.3, haut: 2.6, genre: 1, d: 2.2, ..Default::default() }); }); } self.faits.dire("pointu", &[]);
    }
    pub fn ranger(&mut self) { self.vent(0.5, 0.12); let mut k = 0.; for i in 0..12 { if self.ph.main != Some(i) { self.ph.rentre(i, k * 0.03); k += 1.; } } }
    /// le caméléon a une envie
    pub fn proposer(&mut self, m: Mot, d: f64) { self.faits.dire("idee", &[m as u8 as f64]); self.bulle = d; }
    /// un trait donné par une liste de points, avec l'outil en main
    pub fn dicter(&mut self, pts: &[f64], v: f64) { const T: i32 = -6; if pts.len() < 2 { return; } let mut t = self.t * 1000.; if !autour!(self, |a| self.tr.debut(a, T, self.outil, self.coul, self.taille, pts[0], pts[1], t, None)) { return; } for q in pts.windows(4).step_by(2) { let d = hypot(q[2] - q[0], q[3] - q[1]); let n = (d / (v / 60.)).ceil().max(1.) as usize; for j in 1..=n { let k = j as f64 / n as f64; t += d / n as f64 / v * 1000.; self.tr.bouge(T, mel(q[0], q[2], k), mel(q[1], q[3], k), t, None); autour!(self, |a| self.tr.vivre(a, 1. / 60.)); } } autour!(self, |a| self.tr.fin(a, T, false)); self.brouillon = true; self.a_sauver = 1.3; }
    /* ── Petits outils ── */
    fn sup(&self) -> &'static Support { &SUPPORTS[self.support] } fn palette(&self) -> &Palette { &self.o.palettes[self.pal] }
    fn apres(&mut self, d: f64, f: impl FnOnce(&mut Partie) + 'static) { self.plus_tard.push((d, Box::new(f))); } fn jet(&mut self, p: V, n: usize, j: Jet) { self.ef.jet(&mut self.de, p, n, j); }
    fn choc(&mut self, son: &str, ton: f64, force: f64, pan: f64) { self.faits.dire_mot("choc", &[son], &[ton, force, pan]); } fn marimba(&mut self, n: f64, v: f64, dans: f64) { self.faits.dire("marimba", &[n, v, dans]); } fn vent(&mut self, d: f64, v: f64) { self.faits.dire("vent", &[d, v]); }
    fn cacher_yeux(&mut self) { self.m[self.o.yeux].vu = false; } fn grain(&mut self) { let h = self.at.grain(self.fen[1], self.densite); self.m.mettre(self.u.h, &[h]); }
    /* ── La feuille et ce qui l'entoure ── */
    fn installer(&mut self, s: usize, source: Source) {
        self.support = s; let sup = self.sup(); let dessin = match &source { Source::Neuve => None, Source::Garde(d) => d.as_ref().map(|d| d.l < d.h), Source::Cote => self.cote.map(|d| d[0] < d[1]) }; self.debout = self.fen[0] < self.fen[1] * 0.92; let sens = dessin.unwrap_or(self.debout); self.dims = sup.dims(sens); self.tr.regler(sup);
        for (r, v) in [(self.u.relief, sup.relief), (self.u.matite, sup.mat), (self.u.vitre, sup.vitre as u8 as f64)] { self.m.mettre(r, &[v]); } self.m.mettre(self.u.adapte, &supports::ADAPTE[sup.heure]); for (i, c) in self.o.corps.iter().enumerate() { for (k, n) in c.iter().enumerate() { self.m[*n].vu = i == s && k == sens as usize; } } self.disposer();
        let [l, h] = self.dims; let g = l.max(h); self.enc.feuille(l, h, (if self.tactile { 1500. } else { 2200. } / g).min((self.ppu * self.densite * 1.15).max(1300. / g)), s); self.m.mettre(self.u.dim, &[l, h]); self.m.mettre(self.u.px, &[2. / self.enc.px[0] as f64, 2. / self.enc.px[1] as f64]); self.enc.valider();
        match source { Source::Garde(Some(d)) => self.enc.remettre(d), Source::Cote if self.cote.take().is_some() => self.enc.ordres.push(Ordre::Reprendre), _ => {} } self.enc.oublier(); self.v_ecrite = self.enc.version; self.brouillon = dessin.is_some(); self.cacher_yeux(); if self.spect.is_none() && self.ecran != Ecran::Charge { self.faits.dire("garde", &[s as f64]); } self.at.heure(&mut self.m, sup.heure, self.ecran != Ecran::Charge);
    }
    fn hauteur(&self) -> f64 { let s = self.sup(); sin(s.pente) * (self.dims[1] / 2. + s.cadre) }
    /// la feuille là où elle est, en train de glisser ou non
    fn poser_feuille(&mut self) {
        let mut r = V(self.sup().pente, 0., 0.); self.fp.0 = self.x0; self.fp.1 = self.hauteur(); if let Some(a) = self.anim { let k = if a.entree { 1. - (1. - a.t).powi(3) } else { a.t * a.t }; let d = if a.entree { 1. - k } else { k }; self.fp.0 += a.sens * 19. * d; self.fp.1 += if a.entree { d * 1.2 } else { sin(k * PI / 2.) * 1.6 }; r.2 = d * -a.sens * 0.22; }
        let f = &mut self.m[self.o.f]; f.p = self.fp; f.r = r; f.q = None; f.taille(self.fe); let q = f.rotation(); let (p, s) = (self.palette(), self.sup()); let palette = [self.pal_p.0, self.pal_p.2, p.l() * self.pal_k / 2., p.h() * self.pal_k / 2.]; self.ph.sol = Sol { p: self.fp, q, e: self.fe, dims: self.dims, ep: s.ep, galet: s.galet, palette };
    }
    fn poser_son(&mut self) {
        let s = self.sup(); let (g, t) = if s.vitre { ("verre", -9.) } else if s.galet { ("bois", -12.) } else { (if s.pente > 0. { "bois" } else { "mou" }, -7.) }; self.choc(g, t, 0.8, 0.); // tout tressaute, et ce qui traînait rentre à sa place
        for i in 0..12 { if self.ph.main == Some(i) { continue; } let o = &self.ph.objets[i]; if hypot(o.pos.0 - o.hp.0, o.pos.2 - o.hp.2) > 0.35 { let d = self.de.un() * 0.2; self.ph.rentre(i, d); } else { let d = V(0., self.de.entre(0.7, 1.5), 0.); self.ph.pousser(&mut self.de, i, d, 0.); } } let p = V(self.fp.0, 0.05, self.fp.2 + self.dims[1] / 2.); self.jet(p, 14, Jet { c: &["#f3d8b0"], t: 0.3, v: 3., haut: 0.6, etale: 2.5, d: 0.8, ..Default::default() }); self.cam2.bondir(3.);
    }
    /// un grand coup d'éponge, ou un souffle de buée
    fn effacer(&mut self, dt: f64) {
        let Some((t, k0, fait)) = self.effacement else { return }; let s = self.sup(); let (l, h) = (self.enc.l, self.enc.h); let t = (t + dt / if s.vitre { 0.8 } else { 0.7 }).min(1.); let mut e = (t, k0, fait);
        if s.vitre { self.m.mettre(self.u.voile, &[1. - libm::pow(sin(t * PI).max(0.), 0.6)]); if t > 0.5 && !fait { e.2 = true; self.enc.nettoyer(); } } else { let k = (t * 60.) as usize; let pts: Vec<[f64; 8]> = (k0..k).map(|i| { let u = i as f64 / 15.; let n = u.floor(); let f = u - n; let x = if n % 2. == 1. { 1. - f } else { f } - 0.5; [x * l * 1.05, h / 2. - (n + 0.5) * h / 4., h / 6.4, 1., 1., 0., 0., 0.] }).collect(); e.1 = k; if !pts.is_empty() { self.enc.poser(Genre::Lisse, &pts, Fonte { mode: Some(1), eau: 0.3, ..Default::default() }); } }
        self.effacement = Some(e); if t >= 1. { self.effacement = None; if !s.vitre { self.enc.nettoyer(); } self.m.mettre(self.u.voile, &[1.]); self.enc.valider(); }
    }
    /// où est chaque chose : la table se range selon l'écran
    fn disposer(&mut self) {
        let [w, h] = self.fen; self.debout = w < h * 0.92; let debout = self.debout; let petit = !debout && h < 520.; let [l, hh] = self.dims; let sup = self.sup(); let cadre = sup.cadre; let doigt = self.tactile; let hb = if doigt { 60. } else { 70. } + if debout { 48. } else { 0. };
        let (bl, bh) = if debout { (6.1, 7.4) } else { (8.8, 6.6) }; let (vl, vh) = if debout { (6.95, 14.6) } else { (14.55, if petit { 7.35 } else { 7.9 }) }; self.ppu = self.at.cadrer(&mut self.m, self.fen, vl, vh); let cam = self.at.cam; let za = |y: f64| sur(&cam, 0., 1. - 2. * y / h, 0.).2; let xa = |x: f64| sur(&cam, 2. * x / w - 1., 0., 0.).0;
        let k = if cadre > 0. { 1.045 } else { 1. }; let e = 1f64.min(bl / (l + 2. * cadre) * k).min(bh / (hh + 2. * cadre) * k) * if sup.pente > 0. { 0.955 } else { 1. }; self.fe = e; let (ml, mr, zh, zb) = (xa(0.) + 0.4, xa(w) - 0.4, za(hb) + 0.1, za(h) - 0.5); let demi = l / 2. * e + cadre * e; let mut x0 = 0.; let z0;
        if debout { z0 = zh + bh / 2. + 0.04; } else { z0 = (za(if petit { 6. } else { hb * 0.55 }) + za(h)) / 2. - 0.06; if petit { x0 = xa(if doigt { 69. } else { 76. }) + 2.62 + demi; } } self.x0 = x0; self.fp.2 = z0;
        self.pal = debout as usize; for i in 0..2 { let g = self.o.palettes[i].g; self.m[g].vu = i == self.pal; } let (pl, ph) = (self.palette().l(), self.palette().h()); const G: [&[usize]; 8] = [&[0], &[1], &[2, 10], &[3], &[4], &[5], &[6, 7], &[8, 9]]; let dim: [[f64; 3]; 12] = std::array::from_fn(|i| self.ph.objets[i].f.dim); let mut lieux: Vec<(usize, V, Q)> = vec![]; let de = &mut self.de; let quart = PI / 2.; let ech;
        if debout {
            let zt0 = z0 + bh / 2. + 0.2; let reste = zb - zt0; let zo = zt0 + 1.2 + (reste - 5.).max(0.) * 0.25; let lx = mr - ml; let pas = (lx - 1.95) / 6.; let zp = (zb - ph / 2. + 0.05).min(zo + 1.35 + ph / 2. + (reste - 5.).max(0.) * 0.2);
            for (i, l) in G[..6].iter().enumerate() { let x = ml + pas * (i as f64 + 0.5); for (j, o) in l.iter().enumerate() { lieux.push((*o, V(x, dim[*o][1] / 2. + 0.01, zo + if l.len() > 1 { if j > 0 { -0.72 } else { 0.42 } } else { 0. }), q(0., quart + de.entre(-0.04, 0.04), 0.))); } }
            let bx = mr - 1.; for (o, x, y, z, a) in [(6, -0.42, 0.29, -0.62, 0.), (7, 0.48, 0.25, -0.62, 0.1), (8, -0.5, 0.17, 0.6, -0.1), (9, 0.4, 0.21, 0.6, 0.05)] { lieux.push((o, V(bx + x, y, zo + z), q(0., quart + a, 0.))); }
            let kp = ((lx - 1.35) / pl).min(1.); self.pal_k = kp; self.pal_p = V(ml + pl * kp / 2. + 0.02, 0., zp); let rx = (ml + pl * kp + 0.02 + mr) / 2. + 0.02; self.boc_k = 0.86; self.boc_p = V(rx, 0., zp - ph * kp / 2. + 0.42); ech = 0.84; lieux.push((CAMELEON, V(rx - 0.02, 0.42, zp + ph * kp / 2. - 0.55), q(0., -0.12, 0.)));
        } else {
            let xs = x0 - demi; let xg = if petit { xs - 1.34 } else { (ml + xs) / 2. + 0.05 }; let zt = if petit { za(14.) + 0.1 } else { zh + 0.18 }; let hp = ((zb - 0.2 - zt) / 8.).max(0.6);
            for (i, l) in G.iter().enumerate() { let z = zt + hp * (i as f64 + 0.5); for (j, &o) in l.iter().enumerate() { let x = if l.len() > 1 { match o { 2 => xg + 0.3, 10 => xg - if petit { 0.68 } else { 0.82 }, _ => xg + if j > 0 { 0.56 } else { -0.56 } } } else { xg }; let a = if o == 6 || o == 7 { 0.08 } else { 0.045 }; lieux.push((o, V(x, if o == 6 { 0.29 } else { dim[o][1] / 2. + 0.01 }, z), q(0., de.entre(-a, a), 0.))); } }
            let xr = x0 + demi; let xd = (xr + mr) / 2.; let kp = 1.12f64.min((mr - xr - 0.16) / pl).min((zb - zh) * 0.6 / ph); self.pal_k = kp; let zp = zh + ph * kp / 2. + 0.05; self.pal_p = V(xd, 0., zp); let bas = zp + ph * kp / 2.; let r = zb - bas; self.boc_k = 1.;
            if r > 3. { self.boc_p = V(xd - 0.3, 0., bas + 0.78); ech = 1.12; lieux.push((CAMELEON, V(xd - 0.1, 0.56, bas + 1.55 + (r - 1.55) / 2.), q(0., -0.3, 0.))); } else { let lg = mr - xr; let k = borne((r / 1.75).min((lg - 0.3) / 2.62), 0.55, 1.1); let e = 0.92 * k; self.boc_k = k; self.boc_p = V(xr + 0.1 + 0.62 * k, 0., bas + r * 0.5); ech = e; lieux.push((CAMELEON, V(mr - 0.06 - 0.74 * e, 0.5 * e, bas + r * 0.5), q(0., -0.25, 0.))); }
        }
        for (i, p, r) in lieux { let o = &mut self.ph.objets[i]; let g = dedans(V(p.0, 0., p.2), &self.at.murs, o.f.dim[2] / 2. + 0.06); o.hp = if o.f.dim[0] > 1.6 { p } else { V(g.0, p.1, g.2) }; o.hr = r; }
        if self.ech != ech { self.ech = ech; self.ph.objets[CAMELEON].ech = ech; self.m[self.o.cam].taille(ech); self.ph.reformer(CAMELEON); } let a = self.anim.take(); self.poser_feuille(); let murs = self.at.murs.clone(); let d = decor(&self.ph.sol, cadre, [pl, ph], self.pal_k, (self.boc_p, self.boc_k)); self.ph.placer(murs, d); self.anim = a; self.poser_feuille();
        let g = self.palette().g; let (p, k) = (self.pal_p, self.pal_k); let n = &mut self.m[g]; n.p = p; n.taille(k); let (p, k) = (self.boc_p, self.boc_k); let n = &mut self.m[self.o.bocal]; n.p = p; n.taille(k); self.main.outil = None; self.bouge = true; self.grain();
    }
    /// l'écran a changé de taille : tout se range, et une feuille encore blanche prend sa forme
    fn retailler(&mut self) -> bool {
        if self.fen == self.fen0 || self.ecran == Ecran::Charge || self.occupe() { return false; } self.fen0 = self.fen; self.finir_tout(); let avant = self.debout; self.disposer(); let tourne = self.debout != avant; let h = self.sup().heure; if let Some(s) = self.spect { if tourne { if self.ecran == Ecran::Jeu { self.montrer(s.i); } else { self.fen0 = [0.; 2]; self.debout = avant; } } }
        else if tourne && self.ecran == Ecran::Accueil { self.arreter_demo(); self.installer(self.support, Source::Neuve); self.demo = Some(Demo::nouvelle(0, 0., self.enc.l, self.enc.h, &mut self.tr)); } else if tourne && !self.brouillon { self.installer(self.support, Source::Neuve); } self.at.heure(&mut self.m, h, false); true
    }
    fn derouler(&mut self, dt: f64) {
        if let Some(t) = &mut self.attend { *t -= dt; if *t > 0. { return; } self.attend = None; self.recu = Some(None); }
        while self.anim.is_none() && self.effacement.is_none() && self.attend.is_none() { match self.file.pop_front() { None => break, Some(Pas::Fais(f)) => f(self), Some(Pas::Glisse(sens, entree)) => { self.anim = Some(Anim { t: 0., d: if entree { 0.5 } else { 0.34 }, sens, entree }); self.poser_feuille(); } Some(Pas::Lire(s)) => { self.recu = None; if self.memoire { self.faits.dire("lire", &[s as f64]); self.attend = Some(5.); } } } }
    }
    /* ── Une image ── */
    fn vivre(&mut self, dt: f64) {
        self.t += dt; self.actif += dt; let mut i = 0; while i < self.plus_tard.len() { self.plus_tard[i].0 -= dt; if self.plus_tard[i].0 <= 0. { let (_, f) = self.plus_tard.remove(i); f(self); } else { i += 1; } } let jeu = self.ecran == Ecran::Jeu; if let Some(r) = self.robot.take() { self.robot = Some(r.jouer(self, dt)); }
        if let Some(mut d) = self.demo.take() { let v = autour!(self, |a| d.vivre(a, &mut self.tr, &mut self.taille, dt)); match v { Veut::Rien => {} Veut::Tampon => { if jeu { self.faits.dire("tampon", &[]); } self.presse = 1.; } Veut::Outil(o, c) => { self.coul = c; if self.outil != o { self.prendre(o, true); } self.tr.propre = [false; 2]; self.teinter(); } } let fini = d.fini(); self.demo = Some(d); if fini && self.spect.is_some_and(|s| !s.fin) { self.applaudir(); } }
        else if jeu && self.spect.is_none() { self.clavier(dt); if self.t - self.dernier > self.attente && self.bulle <= 0. && self.actif < 20. && self.tr.gestes.is_empty() { self.attente = self.de.entre(45., 80.); self.dernier = self.t; self.proposer(Mot::Idee, 6.5); } }
        self.effacer(dt); autour!(self, |a| self.tr.vivre(a, dt)); self.enc.vivre(dt); self.ph.avancer(dt, &mut self.faits); self.tenir(dt); let mut bouge = self.ph.habiller(&mut self.m, dt); self.ef.vivre(dt); self.m.mettre(self.u.ft, &[self.t]); self.m.mettre(self.u.t, &[self.ef.temps]);
        if self.ef.change { self.ef.change = false; let f = self.m.forme_de(self.o.effets); f.sommets("position").copy_from_slice(&self.ef.places); f.sommets("color").copy_from_slice(&self.ef.teintes); f.sommets("t").copy_from_slice(&self.ef.tailles); }
        if let Some(mut a) = self.anim { a.t = (a.t + dt / a.d).min(1.); self.anim = Some(a); self.poser_feuille(); bouge = true; if a.t >= 1. { self.anim = None; self.derouler(0.); } }
        self.table(dt, &mut bouge); self.perler(); self.regarder(dt, &mut bouge); self.cameleon(dt); if self.bulle > 0. { self.bulle -= dt; let p = self.ph.cameleon().pos; let v = self.at.cam.projeter(p + V(0., 0.75 * self.ech, 0.)); self.bulle_xy = [v.0, v.1]; }
        if self.a_sauver > 0. && self.tr.gestes.is_empty() { self.a_sauver -= dt; if self.a_sauver <= 0. { if self.enc.mouille() { self.a_sauver = 1.; } else { self.sauver(); } } } self.eclair = (self.eclair - dt * 3.).max(0.);
        let v = if self.doigts.la { [self.doigts.nx, self.doigts.ny] } else { [0.; 2] }; if self.at.vivre(&mut self.m, dt, v) { bouge = true; } self.n_ombre += 1; self.bouge |= bouge || self.n_ombre % if self.tactile { 3 } else { 2 } == 0;
    }
    /// palette, bocal, poisson
    fn table(&mut self, dt: f64, bouge: &mut bool) {
        let p = &self.o.palettes[self.pal]; let [x, z] = p.godet(self.coul); let n = &mut self.m[p.anneau]; n.p = vmel(n.p, V(x, 0.37, z), 1. - exp(-dt * 14.)); for i in 0..12 { let c = &mut self.creux[i]; *c = (*c - dt * 3.).max(0.); self.m[p.godets[i]].e = V(1. + *c * 0.06, 0.3 * (1. - *c * 0.55), 1. + *c * 0.06); }
        let (brun, c) = (teinte("#5a2f1c"), teinte(COULEURS[self.coul].1)); for i in 0..3 { let v = (i == self.taille) as u8 as f64; self.tk[i] += (v - self.tk[i]) * (dt * 12.).min(1.); let k = self.tk[i]; let n = p.tailles[i]; self.m[n].e = V(1. + k * 0.25, 1. + k * 2., 1. + k * 0.25); let m = self.m.mat_de(n); self.m.regler(m, "diffuse", &melc(brun, c, k)); }
        self.boc_t = (self.boc_t - dt * 1.1).max(0.); let t = self.boc_t; self.m[self.o.onde].taille(0.4 + (1. - t) * 2.); self.m.regler(self.o.m_onde, "opacity", &[t * 0.6]); self.troubler(teinte("#bfe9f2"), 1. - exp(-dt * 0.018));
        if self.poi > 0. { self.poi += dt * 1.15; let k = self.poi; let n = &mut self.m[self.o.pois]; n.vu = k < 1.; n.p = V(cos(k * 3.1) * 0.35, 0.5 + sin(k * PI) * 2.3, 0.1); n.r = V(0., 0.3, PI / 2. - k * PI); *bouge = true; if k > 1. { self.poi = 0.; self.boc_t = 1.; self.faits.dire("goutte", &[3., 0.22]); self.eclabousse(1., 12, 0.08, 1.4, 3.5, 0.6); self.cam2.joie = 1.; } }
    }
    /// perles d'eau sur la vitre, gouttes de peinture qui descendent
    fn perler(&mut self) { let (s, d) = (self.sup(), self.dims); let l = self.m.maille(self.o.perles); let mut n = 0; for g in &self.tr.gouttes { if g.t < g.att * 0.4 || n >= l.combien() { continue; } let r = g.r * 1.15; l.poser(n, &composer(V(g.x, s.surface(g.x, -g.y, d) + r * 0.2, -g.y), [0., 0., 0., 1.], V(r, r * 0.7, r * 1.25))); l.teindre(n, teinte(g.coul.map_or("#eaf4ff", |c| COULEURS[c].1))); n += 1; } l.nombre = n; self.m[self.o.perles].vu = n > 0; }
    /// les yeux du galet suivent la main
    fn regarder(&mut self, dt: f64, bouge: &mut bool) {
        if !self.m[self.o.yeux].vu { return; } self.t_yeux += dt; let t = self.t_yeux; let g = self.doigts.local.unwrap_or([0., -3.]); for (i, y) in self.o.yg.iter_mut().enumerate() { let e = (t * 3. - i as f64 * 0.4).min(1.); let k = if e <= 0. { 0.01 } else if t > 14. { (1. - (t - 14.) * 4.).max(0.01) } else { 1. - cos(e * 9.) * exp(-e * 5.) * 0.5 * (1. - e) }; self.m[y.g].taille(k); let p = self.m[y.g].p; let (dx, dz) = (g[0] - p.0, -g[1] - p.2); let d = hypot(dx, dz).max(1e-6); let a = (d * 0.1).min(0.2); y.vx += ((dx / d * a - y.x) * 120. - y.vx * 6.) * dt; y.vz += ((dz / d * a - y.z) * 120. - y.vz * 6.) * dt; y.x = borne(y.x + y.vx * dt, -0.23, 0.23); y.z = borne(y.z + y.vz * dt, -0.23, 0.23); self.m[y.n].p = V(y.x, 0.17, y.z); self.m[y.e].p = V(y.x - 0.06, 0.255, y.z - 0.07); }
        if t > 14.3 { self.cacher_yeux(); } *bouge = true;
    }
    fn reveiller(&mut self, a: [f64; 2], b: [f64; 2]) { let (a, b) = if a[0] <= b[0] { (a, b) } else { (b, a) }; for (i, p) in [a, b].into_iter().enumerate() { let h = self.sup().surface(p[0], -p[1], self.dims); let y = &mut self.o.yg[i]; (y.x, y.z) = (0., 0.); let n = &mut self.m[y.g]; n.p = V(p[0], h + 0.02, -p[1]); n.taille(0.01); } self.m[self.o.yeux].vu = true; self.t_yeux = 0.; self.marimba(5., 0.2, 0.); self.marimba(7., 0.2, 0.12); self.cam2.peur = 1.; }
    fn cameleon(&mut self, dt: f64) {
        if self.cam2.cache > 0. { self.cam2.cache -= dt; if self.cam2.cache <= 0. { self.cam2.colorer(COULEURS[self.coul].1, true); self.cam2.bondir(4.); self.marimba(6., 0.2, 0.); self.proposer(Mot::Vu, 2.5); } } let dort = (self.actif > 28. && self.ecran == Ecran::Jeu) as u8 as f64; self.cam2.sommeil += (dort - self.cam2.sommeil) * (dt * 1.5).min(1.);
        let sol = self.ph.sol; let vise = if let Some(g) = self.tr.gestes.first() { sol.monde(g.rx, g.ry, 0.) } else if let Some([x, y]) = self.demo.as_ref().and_then(|d| d.place) { sol.monde(x, y, 0.) } else if self.doigts.la { *self.doigts.sol } else { V(sin(self.t * 0.4) * 4., 0., 3.) };
        let o = self.ph.cameleon(); let v = Vu { vise, oeil: self.at.cam.p, actif: !self.tr.gestes.is_empty(), pos: o.pos, rot: o.rot }; let (vole, calme) = (o.vole(), o.vit.long() < 0.4); if self.cam2.vivre(&mut self.m, &mut self.de, dt, v) { if let Some((p, c)) = self.gobe.take() { self.faits.dire("gobe", &[]); self.jet(p, 6, Jet { c: &[COULEURS[c].1, "#fff3cf"], t: 0.05, genre: 2, v: 1., haut: 1.5, ..Default::default() }); } }
        if !vole && self.ph.prise.is_none_or(|p| p.o != CAMELEON) { self.cam2.renv = if self.ph.debout(CAMELEON) < 0.7 && calme { self.cam2.renv + dt } else { 0. }; if self.cam2.renv > 1.1 { self.cam2.renv = 0.; self.ph.rentrer(CAMELEON, 0., 1.6, 0.5); self.faits.dire("glisse", &[260., 520., 0.25, 0.12]); } }
    }
    /// ce que la carte graphique a rendu : dessins à garder, vignettes, photos, dans l'ordre des demandes
    pub fn prete(&mut self) -> Option<Result<carte::Prete, String>> { self.carte.as_mut()?.prete() } pub fn en_lecture(&self) -> bool { self.carte.as_ref().is_some_and(|c| c.occupee()) || self.enc.ordres.iter().any(|o| matches!(o, Ordre::Lire { .. })) }
    /// rien d'infini, rien hors de la table, rien qui s'accumule
    pub fn sain(&self) -> bool { self.ph.sain() && self.tr.gestes.len() <= 8 && self.tr.gouttes.len() <= 22 && self.plus_tard.len() < 60 && self.file.len() < 12 && self.ef.places.iter().all(|v| v.is_finite()) }
}
/// son rang parmi les objets ; le doigt n'en est pas un
fn indice(o: Outil) -> Option<usize> { (o != Outil::Doigt).then_some(o as usize) }
impl Regles for Partie {
    /// `touches` : gauche 1, droite 2, haut 4, bas 8
    fn avancer(&mut self, dt: f64, touches: u32, aspect: f64) {
        if !self.donnee { let f = deduite(aspect); if (f[0] / f[1] - self.fen[0] / self.fen[1]).abs() > 1e-3 { self.fen = f; } } self.derouler(dt); let range = self.retailler(); if self.ecran == Ecran::Charge || self.ecran == Ecran::Pause && !self.occupe() && !range { return; } self.doigts.touches = touches; self.vivre(borne(dt, 0.001, 0.05));
    }
    fn monde(&mut self) -> &mut Monde { &mut self.m }
    /// ni lueurs ni couleurs poussées : elles voileraient les traits sur le papier blanc
    fn image(&self) -> Image { Image { eclat: 0., sat: 1., ..Image::nue(&self.m, self.scene, self.at.cam, self.at.expo() * (1. + self.eclair * 1.6), self.t) } }
    fn ombres(&mut self) -> bool { std::mem::take(&mut self.bouge) }
    fn peindre(&mut self, t: &mut Toile) { let c = self.carte.get_or_insert_with(|| Carte::nouvelle(t, &self.m, self.tactile)); c.eclairer(self.at.temps, self.at.nuit()); c.executer(t, &self.m, std::mem::take(&mut self.enc.ordres)); }
    fn faits(&mut self) -> String { self.faits.json() }
    /// 0 écran (charge, accueil, jeu, pause) ; 1 occupé ; 2 support ; 3 outil (10 : le doigt) ; 4 couleur ; 5 épaisseur ; 6 peut annuler ; 7 peut rétablir ; 8 œuvre montrée, ou −1 ; 9 elle est finie ; 10, 11 la bulle, de −1 à 1 ; 12 son temps ; 13 ce qui frotte (0 à 10 : outil, 11 : la vitre), ou −1 ; 14 sa vitesse ; 15 sa pression ; 16 le grain ; 17 curseur (rien, main, croix, caché) ; 18 gestes en cours ; 19 un dessin est commencé ; 20 le support de l'enfant ; 21 couleur gardée
    fn tableau(&self) -> Vec<f64> {
        let b = |v: bool| v as u8 as f64; let s = self.sup(); let g = self.tr.gestes.iter().rev().filter(|g| g.o != Outil::Tampon).max_by(|a, b| a.v.total_cmp(&b.v)).filter(|_| self.ecran != Ecran::Pause); let frotte = g.map_or(-1., |g| match g.o { Outil::Doigt if s.vitre => 11., Outil::Brosse => Outil::Craie as u8 as f64, o => o as u8 as f64 });
        vec![self.ecran as u8 as f64, b(self.occupe()), self.support as f64, self.outil as u8 as f64, self.coul as f64, self.taille as f64, b(self.peut_annuler()), b(self.enc.peut_retablir()), self.spect.map_or(-1., |s| s.i as f64), b(self.spect.is_some_and(|s| s.fin)), self.bulle_xy[0], self.bulle_xy[1], self.bulle.max(0.), frotte, g.map_or(0., |g| if g.o == Outil::Paillettes { 6. } else { g.v }), g.map_or(0., |g| g.p), s.bruit, self.curseur(), self.tr.gestes.len() as f64, b(self.brouillon), self.spect.and_then(|s| s.avant).unwrap_or(self.support) as f64, self.coul_gardee as f64]
    }
}
#[cfg(test)] mod essais;
