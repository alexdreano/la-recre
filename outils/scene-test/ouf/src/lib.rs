//! Ouf : un pompier, une ville, et toutes les petites catastrophes du jour. Les règles sont dans `regles.rs` ; ici, ce qu'on voit. Le décor vient du relevé (`games/ouf/rust/`), dessiné par `vivant`. Textes et sons sont à la page.
pub mod betes; pub mod effets; pub mod regles; pub mod ville; #[cfg(target_arch = "wasm32")] pub mod web;
use betes::*; use effets::*; use libm::{cos, exp, sin}; use regles::*; use std::{collections::BTreeMap, f64::consts::PI}; use ville::*; use vivant::{De, borne, *};
/// taille du pompier ; place du camion à côté d'un secours ; ce qu'il faut remonter pour poser les pieds d'une bête par terre
const SP: f64 = 0.34; const CX: f64 = -5.; const PIEDS: f64 = 1.88;
const FETE: [&str; 6] = ["#ff6f86", "#ffd04a", "#5fc0f0", "#8fdc6a", "#ffffff", "#b48cf0"]; const AME: [&str; 3] = ["#ff5f7a", "#ff8fa8", "#ffc3d0"]; const EAU: [&str; 2] = ["#bfeaff", "#ffffff"];
const POMPIERS: [&str; 7] = ["dalmatien", "ours", "renard", "panda", "raton", "koala", "lapin"];
/// les petits et les dames, rangés par famille : leur nombre, et leur taille
const FAMILLES: [(&str, usize, f64); 4] = [("chat", 7, 0.235), ("balcon", 5, 0.3), ("ballons", 4, 0.235), ("danseuse", 2, 0.33)];
/// les touches tenues, une par bit
pub const GAUCHE: u32 = 1; pub const DROITE: u32 = 2; pub const HAUTE: u32 = 4; pub const BASSE: u32 = 8;
/// les mots qui sautent à l'image ; la page a leur texte
#[derive(Clone, Copy)] enum Mot { Ouf, OhNon, Aie, Flap, Bzzt, Glou, Hic, Brrr, He, Atchoum, Pouah, Oups }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Ecran { Accueil, Jeu, Pause, Meurt, Fin }
struct Cage { f: usize, s0: f64, b: Bete, bal: Option<Objet> }
#[derive(Clone, Copy, PartialEq)] enum Corps { Bete(usize), Objet(usize) }
/// quelqu'un ou quelque chose en scène : d'abord à sa place, puis rangé parmi les rescapés
#[derive(Clone, Copy)] struct Acteur { c: Corps, e: f64, r: f64, de: Option<V>, x0: f64, u: f64, ph: f64, fixe: bool, a: V }
impl Acteur { fn neuf(c: Corps) -> Acteur { Acteur { c, e: 0., r: 0., de: None, x0: 0., u: 0., ph: 0., fixe: false, a: V(0., 0., 0.) } } fn range(self, x0: f64, ph: f64, fixe: bool, a: V) -> Acteur { Acteur { de: None, x0, u: 0., ph, fixe, a, ..self } } }
#[derive(Clone, Copy, PartialEq)] enum Sort { Terre, Jete, Range }
struct Envol { a: Acteur, t: f64, sort: Sort, piano: bool }
struct Temoin { b: Bete, x: f64, y0: f64, s: f64, ry: f64, dort: bool, loge: bool, i: Option<usize> }
struct Lieu { g: N, betes: Vec<Temoin>, trucs: Vec<Objet>, lampes: Vec<Mat>, ailes: Vec<N>, fleurs: Vec<Fleur>, fil: Vec<N>, fumee: Option<V>, ho: f64 }
struct Camion { g: N, roues: Vec<N>, gm: Vec<Mat>, ge: Vec<Mat>, phares: Vec<Mat> }
struct Toile { g: N, creux: R, ou: R, c: f64, v: f64 }
#[derive(Clone, Copy, PartialEq)] enum Siege { Aucun, Nacelle, Fiche, Toile, Lance }
pub struct Ouf {
    m: Monde, scene: usize, ville: Ville, lieux: Vec<Lieu>, camion: Camion, echelle: N, volees: Vec<N>, nacelle: N, toile: Toile, tapis: N, lance: N, tuyau: N, jet: Arrosage, feux: Feux, fumee: Fumee, conf: Confettis, reserve: Reserve, cages: Vec<Cage>, pompiers: Vec<Bete>, qui: usize,
    pub g: Tournee, acteurs: BTreeMap<(usize, usize), Acteur>, gene: BTreeMap<(usize, usize), usize>, sauves: Vec<Acteur>, envols: Vec<Envol>,
    x0: f64, xp: f64, ici: Option<usize>, avant: Option<usize>, cx: f64, recul: f64, tour: f64, pas: f64, secoue: f64, bout: V, siege: Siege, dep: V, su: f64, dernier_feu: f64, hic: f64, fin: f64, joues: u32,
    pub ecran: Ecran, t: f64, reste: f64, de: De, cam: Camera, oeil: V, vu: V, net: bool, proche: bool, fenetre: (f64, f64), densite: f64, leger: bool, paire: bool, clavier: bool, arrose: bool, pub auto: Option<f64>, faits: Faits,
}
fn doux5(u: f64) -> f64 { u * u * u * (u * (u * 6. - 15.) + 10.) }
fn signe(x: f64) -> f64 { if x > 0. { 1. } else if x < 0. { -1. } else { 0. } }
/// où se rangent les rescapés, sur le trottoir
fn ligne(n: i32) -> [f64; 2] { [-2.45 + (n % 4) as f64 * 0.62, -0.75 - if n % 8 > 3 { 0.5 } else { 0. }] }
fn heure_de(id: usize, n: usize) -> usize { if id == ETOILE { 3 } else { n / 2 % 4 } }
fn lieu(m: &Monde, id: usize, de: &mut De) -> Lieu {
    let nom = format!("lieux.{}", SECOURS[id].nom); let p = &m.plus["lieux"][SECOURS[id].nom]; let f = |v: &serde_json::Value| v.as_f64().unwrap_or(0.);
    let betes = p["betes"].as_array().map_or(vec![], |l| l.iter().enumerate().map(|(i, b)| Temoin { b: Bete::trouver(m, &format!("{nom}.betes.{i}"), de), x: f(&b["x"]), y0: f(&b["y0"]), s: f(&b["s"]), ry: f(&b["ry"]), dort: b["dort"] == true, loge: b["loge"] == true, i: b["i"].as_u64().map(|i| i as usize) }).collect());
    let trucs = (0..).map(|i| format!("{nom}.trucs.{i}")).take_while(|t| m.cherche(&format!("{t}.g")).is_some()).map(|t| { let a = |s: &str| m.cherche(&format!("{t}.{s}.0")).is_some(); Objet::trouver(m, if a("l") { "ballons" } else if a("a") { "poussin" } else { "poule" }, &t, de) }).collect();
    let fleurs = (0..).map(|i| (i, format!("{nom}.fleurs.{i}"))).take_while(|t| m.cherche(&format!("{}.g", t.1)).is_some()).map(|(i, t)| Fleur::trouver(m, &t, i, de)).collect();
    Lieu { g: m.n(&format!("{nom}.g")), betes, trucs, lampes: m.liste_mats(&format!("{nom}.lampes")).concat(), ailes: m.liste(&format!("{nom}.ailes")), fleurs, fil: m.liste(&format!("{nom}.fil")), fumee: p["fumee"].as_array().map(|a| V(f(&a[0]), f(&a[1]), f(&a[2]))), ho: 0. }
}
pub fn ouvrir(fichier: &[u8], graine: u64, leger: bool, aspect: f64) -> Result<Ouf, String> {
    let mut m = Monde::ouvrir(fichier)?; let mut de = De::nouveau(graine); let scene = m.scene("lieu"); let racine = m.scenes[scene].racine;
    let lieux: Vec<Lieu> = (0..SECOURS.len()).map(|i| lieu(&m, i, &mut de)).collect(); for l in &lieux { for f in &l.fleurs { if let Some(p) = m[f.g].parent { m[p].vu = true; } } }
    let mut cages = vec![]; for (f, (nom, n, s0)) in FAMILLES.into_iter().enumerate() { let mut l: Vec<Bete> = (0..n).map_while(|i| m.cherche(&format!("fam.{nom}.{i}.g")).map(|_| Bete::trouver(&m, &format!("fam.{nom}.{i}"), &mut de))).collect(); let modeles = l.len(); while l.len() < n { let b = l[l.len() % modeles].copier(&mut m, racine, &mut de); l.push(b); } for (i, b) in l.into_iter().enumerate() { let bal = (f == 2).then(|| { let o = Objet::trouver(&m, "ballons", "res.ballons.0", &mut de); let o = if i > 0 { o.copier(&mut m, racine, &mut de) } else { o }; m[o.g].vu = false; o }); m[b.g].vu = false; cages.push(Cage { f, s0, b, bal }); } }
    let pompiers: Vec<Bete> = POMPIERS.iter().map(|n| Bete::trouver(&m, &format!("pomp.{n}"), &mut de)).collect(); let reserve = Reserve::trouver(&m, racine, &mut de); for o in &reserve.l { m[o.g].vu = false; }
    let camion = Camion { g: m.n("camion.g"), roues: m.liste("camion.roues"), gm: m.liste_mats("camion.gm").concat(), ge: m.liste_mats("camion.ge").concat(), phares: m.liste_mats("camion.phares").concat() }; let toile = Toile { g: m.n("toile.g"), creux: m.partage("toile.u.uCreux"), ou: m.partage("toile.u.uOu"), c: 0., v: 0. };
    let (jet, feux, fumee, conf) = (Arrosage::trouver(&mut m), Feux::trouver(&m), Fumee::trouver(&mut m), Confettis::trouver(&mut m)); let mut cam = m.camera("cam"); cam.aspect = aspect; let qui = (de.un() * 7.) as usize;
    let mut j = Ouf { ville: Ville::trouver(&m, scene), echelle: m.n("echelle.g"), volees: m.liste("echelle.vol"), nacelle: m.n("nacelle"), tapis: m.n("tapis"), lance: m.n("lance"), tuyau: m.n("tuy"), m, scene, lieux, camion, toile, jet, feux, fumee, conf, reserve, cages, pompiers, qui, g: Tournee::nouvelle(graine as i32), acteurs: BTreeMap::new(), gene: BTreeMap::new(), sauves: vec![], envols: vec![], x0: -PAS, xp: -PAS, ici: None, avant: None, cx: -PAS, recul: 0., tour: 0., pas: 0., secoue: 0., bout: V(0., 0., 0.), siege: Siege::Aucun, dep: V(0., 0., 0.), su: 1., dernier_feu: 0., hic: -9., fin: 0., joues: 0, ecran: Ecran::Accueil, t: 0., reste: 0., de, cam, oeil: V(0., 0., 0.), vu: V(0., 0., 0.), net: true, proche: true, fenetre: if aspect < 1. { (390., 844.) } else { (1350., 840.) }, densite: 1., leger, paire: false, clavier: false, arrose: false, auto: None, faits: Faits::default() };
    j.habiller(); j.remettre(); j.ville.vers(0, 0.); j.dessine(0.016); j.net = true; j.dessine(0.016); Ok(j)
}
impl Ouf {
    fn habiller(&mut self) { if self.joues > 0 { self.qui = (self.qui + 1 + (self.de.un() * 6.) as usize) % 7; } self.siege = Siege::Aucun; for (i, b) in self.pompiers.iter().enumerate() { self.m[b.g].vu = i == self.qui; } let b = &mut self.pompiers[self.qui]; b.saut = 0.; self.m[b.g].taille(SP); }
    fn moi(&mut self) -> &mut Bete { &mut self.pompiers[self.qui] }
    /* ── Ceux qui jouent un rôle : pris dans leur famille ou dans la réserve, rendus après ── */
    fn noeud(&self, c: Corps) -> N { match c { Corps::Bete(i) => self.cages[i].b.g, Corps::Objet(i) => self.reserve.l[i].g } }
    fn famille(&mut self, f: usize) -> Corps { let libre = (0..self.cages.len()).find(|i| self.cages[*i].f == f && !self.m[self.cages[*i].b.g].vu); let i = libre.unwrap_or_else(|| { let k = self.sauves.iter().position(|s| matches!(s.c, Corps::Bete(i) if self.cages[i].f == f)); match k.map(|k| self.sauves.remove(k).c) { Some(Corps::Bete(i)) => i, _ => self.cages.iter().position(|c| c.f == f).unwrap() } }); let b = &mut self.cages[i].b; b.pose = 3; b.mine = Mine::Surpris; let n = &mut self.m[b.g]; n.vu = true; n.r = V(0., 0., 0.); Corps::Bete(i) }
    fn objet(&mut self, k: &str) -> Corps { Corps::Objet(self.reserve.prendre(&mut self.m, k, &mut self.de)) }
    fn rendre(&mut self, a: Acteur) { let n = self.noeud(a.c); self.m[n].vu = false; if let Corps::Bete(i) = a.c { if let Some(b) = &self.cages[i].bal { self.m[b.g].vu = false; } } }
    /// le ballon suit celui qui s'y accroche
    fn ballon(&mut self, i: usize, e: f64, porte: Option<bool>, ph: f64) { let c = &self.cages[i]; let Some(b) = &c.bal else { return }; let (p, r) = (self.m[c.b.g].p, self.m[c.b.g].r.2); let n = &mut self.m[b.g]; n.vu = true; n.p = V(p.0 + 0.06, p.1 + 0.42, p.2 - 0.05); n.taille(0.72 * e); n.r.2 = match porte { Some(q) => -r * 0.6 + if q { 0.3 } else { 0. }, None => 0.1 }; b.vivre(&mut self.m, self.t + ph, false); }
    /// le décor du secours se pose loin devant ; celui d'avant s'en va derrière
    fn placer(&mut self) { for (i, l) in self.lieux.iter().enumerate() { let n = &mut self.m[l.g]; n.vu = Some(i) == self.ici || Some(i) == self.avant; if Some(i) == self.ici { n.p.0 = self.x0; } else if Some(i) == self.avant { n.p.0 = self.xp; } } }
    fn ranger(&mut self) { let l: Vec<Acteur> = std::mem::take(&mut self.acteurs).into_values().chain(self.sauves.drain(..)).chain(self.envols.drain(..).map(|v| v.a)).collect(); for a in l { self.rendre(a); } for (_, o) in std::mem::take(&mut self.gene) { let g = self.reserve.l[o].g; self.m[g].vu = false; } self.feux.vider(&mut self.m); }
    fn remettre(&mut self) { self.ranger(); self.fin = 0.; self.ici = None; self.avant = None; self.x0 = -PAS; self.xp = -PAS; self.g = Tournee::nouvelle((self.de.un() * 4294967296.) as u32 as i32); self.siege = Siege::Aucun; self.placer(); }
    pub fn commencer(&mut self, id: Option<usize>) { if self.joues > 0 { self.habiller(); } self.joues += 1; self.remettre(); self.ecran = Ecran::Jeu; self.reste = 0.; self.clavier = false; self.ville.vers(0, 0.); self.g.debut(id.filter(|i| *i < SECOURS.len())); self.raconter(); }
    pub fn pause(&mut self, oui: bool) { match (oui, self.ecran) { (true, Ecran::Jeu) => self.ecran = Ecran::Pause, (false, Ecran::Pause) => self.ecran = Ecran::Jeu, _ => {} } }
    /// ouvre une situation précise ; n règle la difficulté et l'heure
    pub fn secours(&mut self, id: usize, n: usize) { if self.ecran != Ecran::Jeu { self.commencer(None); } let id = id.min(SECOURS.len() - 1); self.ranger(); self.g.forcer(id, n); self.g.evts.clear(); self.avant = None; self.ici = Some(id); self.x0 = n as f64 * PAS; self.placer(); self.ville.vers(heure_de(id, n), 0.); self.xp = self.x0; self.evenement(Evt::Arrive); }
    /* ── Commandes : la souris montre, le doigt entraîne, les flèches poussent ── */
    /// un point de l'image, de −1 à 1
    pub fn viser(&mut self, x: f64, y: f64) { if self.ecran != Ecran::Jeu || self.g.m.is_none() { return; } self.clavier = false; let d = self.cam.rayon(x, y); if d.2.abs() < 1e-6 { return; } let k = (0.3 - self.cam.p.2) / d.2; if k > 0. { let p = self.cam.p + d * k; self.g.but = [p.0 - self.x0, p.1]; } }
    pub fn prend(&mut self) { self.clavier = false; if let Some(m) = &self.g.m { self.g.but = [m.me.x, m.me.y]; } }
    /// le doigt a glissé, en points de la page
    pub fn glisse(&mut self, dx: f64, dy: f64) { if self.ecran != Ecran::Jeu || self.g.m.is_none() { return; } self.clavier = false; let m = 2. * libm::tan(self.cam.fov * PI / 360.) * self.cam.p.2 / self.fenetre.1 * 1.45; let b = &mut self.g.but; b[0] = borne(b[0] + dx * m, -2.7, 4.5); b[1] = borne(b[1] - dy * m, 0.7, 8.8); }
    pub fn fenetre(&mut self, l: f64, h: f64) { if l > 0. && h > 0. { self.fenetre = (l, h); } } pub fn densite(&mut self, r: f64) { self.densite = r; }
    fn commande(&mut self, k: u32) { let Some(m) = &self.g.m else { return }; if self.g.phase != Phase::Agit { return; } let b = |t: u32| (k & t > 0) as i32 as f64; let (x, y) = (b(DROITE) - b(GAUCHE), b(HAUTE) - b(BASSE)); if x != 0. || y != 0. { self.clavier = true; } if !self.clavier { return; } let l = libm::hypot(x, y).max(1.); let p = if m.outil == Outil::Lance { 0.55 } else { 1.5 }; self.g.but = [m.me.x + x / l * p, m.me.y + y / l * p]; }
    /* ── Ce que racontent les règles ── */
    fn pop(&mut self, mot: Mot, x: f64, y: f64) { let v = self.cam.projeter(V(self.x0 + x, y, 0.3)); self.faits.dire("pop", &[mot as usize as f64, v.0, v.1]); }
    fn jaillir(&mut self, k: Confetti, x: f64, y: f64, z: f64, n: usize, c: &[&str], g: Gerbe) { let p = V(self.x0 + x, y, z); self.conf.jaillir(&mut self.m, &mut self.de, k, p, n, c, g); }
    fn souffle(&mut self, x: f64, y: f64, z: f64, b: Bouffee) { self.fumee.souffle(&mut self.de, x, y, z, b); }
    fn raconter(&mut self) { for e in std::mem::take(&mut self.g.evts) { self.evenement(e); } }
    fn evenement(&mut self, e: Evt) {
        let Some(mi) = self.g.m.clone() else { return }; let me = mi.me; let x0 = self.x0; let n = self.g.n; let k = |i: usize| mi.jets[i].k; let lourd = |i: usize| matches!(mi.jets[i].k, "piano" | "danseuse");
        match e {
            Evt::Route => { self.avant = self.ici; self.xp = self.x0; self.x0 = n as f64 * PAS; self.ici = Some(mi.id); self.placer(); self.ville.vers(heure_de(mi.id, n), T_ROUTE * 1.1); self.faits.dire("route", &[self.ville.heure() as f64]); }
            Evt::Arrive => { self.ranger(); self.faits.dire("arrive", &[mi.id as f64, rang(mi.outil) as f64]); }
            Evt::Agit => self.faits.dire("agit", &[]),
            Evt::Bravo => { self.faits.dire("bravo", &[]); self.pop(Mot::Ouf, 1.2, 5.4); self.moi().saut = 1.; for _ in 0..3 { let (x, y) = (self.de.entre(-2., 3.5), self.de.entre(4., 7.)); self.jaillir(Confetti::Grain, x, y, 0.6, 24, &FETE, Gerbe { f: 1.6, s: 0.16, g: 3., d: 2.4, ..GERBE }); } self.jaillir(Confetti::Coeur, me.x, (me.y + 1.).min(7.), 0.8, 12, &AME, Gerbe { f: 1., s: 0.32, g: -0.4, vy: 1.2, d: 2.2 }); }
            Evt::Perdu => { self.faits.dire("perdu", &[]); self.pop(Mot::OhNon, 1., 5.); self.secoue = 0.1; }
            Evt::Coeur => self.faits.dire("coeur", &[]),
            Evt::Fin => { self.fin = 0.001; self.ecran = Ecran::Meurt; self.faits.dire("meurt", &[self.g.sauves as f64]); }
            Evt::Prend(c, b) => { let c = &mi.cibles[c]; self.faits.dire("prend", &[b as f64]); self.jaillir(Confetti::Coeur, c.x, c.y + 0.4, 0.6, 4, &AME, Gerbe { s: 0.2, g: -0.3, vy: 1., d: 1.3, ..GERBE }); self.moi().saut = 0.5; }
            Evt::Pose(i, b) => {
                let a = &mi.cibles[i]; self.faits.dire("pose", &[b as f64]); let c = mi.lache[a.ou]; let et = mi.id == ETOILE; self.jaillir(if et { Confetti::Etoile } else { Confetti::Coeur }, c[0], c[1] + 0.3, 0.6, 9, if et { &["#ffe07a", "#fff3c4", "#ffb84a"] } else { &AME }, Gerbe { f: 0.9, s: 0.22, g: 1., vy: 2., d: 1.6 });
                if let Some(o) = self.acteurs.remove(&(n, i)) { let q = self.sauves.len(); let l = ligne(a.rang); let (fixe, p) = match mi.id { ETOILE => (true, V(c[0], c[1], 0.)), OISILLONS => (true, V(c[0] + ((q % 5) as f64 - 2.) * 0.2, c[1] - 0.02 + (q % 3) as f64 * 0.14, 0.12 - (q % 2) as f64 * 0.25)), _ => (false, V(l[0], self.haut(o.c, 0.3), l[1])) }; self.sauves.push(o.range(x0, q as f64, fixe, p)); }
            }
            Evt::Pique(i) => { let q = &mi.dangers[i]; self.secoue = 0.09; self.faits.dire_mot("pique", &[q.g], &[]); self.pop(match q.g { "linge" => Mot::Flap, "nuage" => Mot::Bzzt, _ => Mot::Aie }, me.x, me.y + 1.); self.moi().saut = 0.7; self.jaillir(Confetti::Grain, (me.x + q.x) / 2., (me.y + q.y) / 2., 0.6, 8, if q.g == "pigeon" { &["#c9d2ee", "#ffffff"] } else { &["#fff3c4", "#ffd04a"] }, Gerbe { s: 0.12, ..GERBE }); }
            Evt::Bondit => self.faits.dire("bondit", &[]), Evt::Encore => self.faits.dire_mot("annonce", &["chaton"], &[]), Evt::Crie(g) => self.faits.dire_mot("crie", &[g], &[]), Evt::Allume => self.faits.dire("allume", &[]),
            Evt::Eteint(x, y, b) => { self.faits.dire("eteint", &[b.max(1) as f64]); for _ in 0..5 { self.souffle(x0 + x, y, 0.2, Bouffee { t: 0.8, d: 1.3, clair: 1., vy: 1.4, o: 0.75, ..BOUFFEE }); } self.jaillir(Confetti::Grain, x, y, 0.4, 7, &EAU, Gerbe { s: 0.1, ..GERBE }); }
            Evt::Boit(i, b) => { let c = &mi.cibles[i]; self.faits.dire("boit", &[b as f64]); self.jaillir(Confetti::Etoile, c.x, c.y + 0.9, 0.5, 9, &FETE, Gerbe { s: 0.22, vy: 3., ..GERBE }); if mi.id == DRAGON { self.pop(Mot::Glou, c.x, 5.4); } }
            Evt::Mouille(i) => { let g = mi.gens[i]; self.faits.dire("mouille", &[]); let mot = [Mot::Brrr, Mot::He, Mot::Atchoum][(self.de.un() * 3.) as usize % 3]; self.pop(mot, g.x, g.y + 1.1); self.jaillir(Confetti::Grain, g.x, g.y, 0.5, 12, &EAU, Gerbe { s: 0.11, f: 1.4, ..GERBE }); }
            Evt::Hoquet => { let x = mi.cibles[0].x; self.faits.dire("hoquet", &[]); self.lieux[DRAGON].ho = 1.; if self.t - self.hic >= 3. { self.hic = self.t; self.pop(Mot::Hic, x + 0.9, 5.); } for _ in 0..3 { self.souffle(x0 + x, 3.2, 0.3, Bouffee { t: 0.6, d: 1., clair: 0.3, vy: 0.8, o: 0.7, ..BOUFFEE }); } }
            Evt::Annonce(i) => { self.faits.dire_mot("annonce", &[k(i)], &[]); if mi.id == PIANO { self.lieux[PIANO].betes[0].b.saut = 1.; } }
            Evt::Saute(i) => self.faits.dire_mot("saute", &[k(i)], &[]),
            Evt::Rebond(i, b) | Evt::Rattrape(i, b) => { let j = mi.jets[i]; let gros = lourd(i); self.faits.dire_mot("rebond", &[j.k], &[b as f64]); self.taper(j.ec, if gros { 1.3 } else { 0.9 }); self.secoue = if gros { 0.05 } else { 0. }; self.jaillir(Confetti::Etoile, j.x, TOILE_Y + 0.2, 0.8, 5, &["#ffe07a", "#ffffff"], Gerbe { s: 0.17, vy: 2.6, ..GERBE }); if j.etat == Vol::Pris { self.quitter(i, true, false); } }
            Evt::Botte(i) => { let j = mi.jets[i]; self.faits.dire("botte", &[]); self.taper(j.ec, 1.); self.pop(Mot::Pouah, j.x, 2.8); self.quitter(i, false, false); }
            Evt::BotteTerre(i) => { self.faits.dire("poum", &[]); self.quitter(i, false, true); }
            Evt::Rate(i) => { let j = mi.jets[i]; self.faits.dire_mot("rate", &[j.k], &[]); self.secoue = 0.08; self.pop(Mot::Oups, j.x, 1.5); for _ in 0..6 { let (x, vx) = (self.de.entre(-0.3, 0.3), self.de.entre(-1.4, 1.4)); self.souffle(x0 + j.x + x, 0.25, 0.3, Bouffee { t: 0.5, d: 0.9, clair: 0.8, vx, vy: 0.4, ..BOUFFEE }); } self.quitter(i, false, true); }
        }
    }
    /// à quelle hauteur poser son centre pour que ses pieds touchent le trottoir
    fn haut(&self, c: Corps, objet: f64) -> f64 { match c { Corps::Bete(i) => PIEDS * self.cages[i].s0, _ => objet } }
    fn taper(&mut self, x: f64, f: f64) { self.toile.v = 5.5 * f; self.m.mettre(self.toile.ou, &[x]); }
    /// un objet quitte le jeu : rattrapé, il file se ranger ; par terre, il boude un instant
    fn quitter(&mut self, i: usize, bon: bool, terre: bool) {
        let Some(mut a) = self.acteurs.remove(&(self.g.n, i)) else { return }; let mi = self.g.m.as_ref().unwrap(); let (j, fait) = (mi.jets[i], mi.fait);
        if terre { if j.k == "oeuf" { let p = self.m[self.noeud(a.c)].p; self.rendre(a); a.c = self.objet("poussin"); let n = self.noeud(a.c); self.m[n].p = p; } if let Corps::Bete(i) = a.c { let b = &mut self.cages[i].b; b.mine = Mine::Fache; b.pose = 1; } self.envols.push(Envol { a, t: 0., sort: Sort::Terre, piano: j.k == "piano" }); return; }
        if !bon { self.envols.push(Envol { a, t: 0., sort: Sort::Jete, piano: false }); return; }
        if j.k == "danseuse" { let p = V(ligne(1)[0], self.haut(a.c, 0.), 0.1); self.sauves.push(a.range(self.x0, 0., false, p)); return; }
        if self.sauves.len() > 7 { let v = self.sauves.remove(0); self.envols.push(Envol { a: v, t: 0.9, sort: Sort::Range, piano: false }); } let l = ligne(fait - 1); let p = V(l[0], self.haut(a.c, 0.34), l[1]); self.sauves.push(a.range(self.x0, fait as f64, false, p));
    }
    /* ── Image par image ── */
    fn dessine(&mut self, dt: f64) {
        self.t += dt; let t = self.t; let k = |v: f64| amorti(dt, v); let mi = self.g.m.clone(); let ph = self.g.phase; let gt = self.g.t; let me = mi.as_ref().map_or(Moi::default(), |m| m.me); let outil = mi.as_ref().map(|m| m.outil); let choc = mi.as_ref().map_or(0., |m| m.choc);
        let fiche = self.ecran == Ecran::Accueil; let debout = self.cam.aspect < 1.; let clos = self.ecran == Ecran::Fin || self.ecran == Ecran::Meurt && self.fin > 0.5; let route_ = ph == Phase::Route; let agit = ph == Phase::Agit; let debut = self.g.n == 0 && route_;
        // le camion et la caméra avancent d'un secours à l'autre
        let u = if route_ { b01(gt / T_ROUTE) } else { 1. }; let av = if route_ { sin(doux5(u) * PI) } else { 0. }; let cx = self.xp + (self.x0 - self.xp) * doux5(u); let vit = (cx - self.cx) / dt.max(0.001); self.cx = cx; let route = route_ && u < 0.93;
        let recul = if av < 0.01 { match outil { Some(Outil::Lance) => -1.45, Some(Outil::Toile) => -1.05, _ => 0. } } else { 0. }; let tx = if fiche { cx + 3.3 } else { self.recul = vers(self.recul, recul, 3., dt); cx + CX + av * 3.6 + self.recul };
        self.tour += (if fiche { -0.95 } else { 0. } - self.tour) * if fiche { 1. } else { k(4.) }; let tour = self.tour; let c = &mut self.m[self.camion.g]; let av0 = c.p.0; c.p.0 += (tx - av0) * if !fiche && gt < 0.8 && debut { k(5.) } else { 1. }; c.r.1 = tour; c.p.2 = if fiche { -0.2 } else { vers(c.p.2, 1.95, 5., dt) }; c.p.1 = if route { sin(t * 17.).abs() * 0.025 } else { 0. }; c.r.2 = borne(-vit * 0.002 + (av0 - c.p.0) * 0.02, -0.03, 0.03); let cp = c.p; self.rouler(t, (cp.0 - av0) / 0.4, if route_ || ph == Phase::Arrive { 1. } else { 0.35 });
        // l'échelle et sa nacelle
        let actif = matches!(ph, Phase::Arrive | Phase::Agit | Phase::Bravo | Phase::Perdu); let en_haut = outil == Some(Outil::Echelle) && actif; let base = V(cp.0 + cos(tour) * 0.75, 2.12 + cp.1, cp.2 - sin(tour) * 0.75); let mut b = V(cp.0 - 1.75 * cos(tour), 2.55, cp.2 + 1.75 * sin(tour));
        if en_haut { let q = if ph == Phase::Arrive { doux5(b01((gt - 0.35) / 1.3)) } else { 1. }; b = V(b.0 + (self.x0 + me.x - b.0) * q, b.1 + (me.y + sin(q * PI) * 0.8 - b.1) * q, b.2 + (0.5 - b.2) * q); self.bout = b; } else { self.bout = self.bout.vers(b, if route_ && u < 0.25 { k(9.) } else { 1. }); }
        let bout = self.bout; let sec = if choc > 0. && agit { sin(t * 46.) * 0.05 * choc } else { 0. }; let n = &mut self.m[self.nacelle]; n.p = V(bout.0 + sec, bout.1 - 0.8, bout.2); n.r.2 = borne(-me.vx * if en_haut { 0.035 } else { 0. }, -0.18, 0.18) + sec; n.vu = !fiche; let nx = n.p.0; self.m[self.echelle].vu = !fiche; self.tendre(base, V(bout.0 + sec, bout.1 - 0.74, bout.2 - 0.06));
        // où se tient le pompier : dans la nacelle, à la lance ou sous la toile
        let salue = fiche && sin(t * 0.8) > 0.2; let porte = mi.as_ref().is_some_and(|m| m.cibles.iter().any(|c| c.etat == Etat::Porte)); let a = self.cam.aspect;
        let (ou, p, mut ry, mut bras) = if fiche { (Siege::Fiche, V(cx + if debout { -0.35 } else { -0.75 + a * 0.98 }, 0., 2.7), if debout { 0.1 } else { -0.12 }, if salue { 0 } else { 1 }) } else if actif && outil == Some(Outil::Toile) { (Siege::Toile, V(self.x0 + me.x, 0., 0.35), borne(me.vx * 0.16, -0.9, 0.9), 0) } else if actif && outil == Some(Outil::Lance) { (Siege::Lance, V(self.x0 + LANCE[0] - 0.62, 0., 0.75), 1.15, 2) } else { let p = V(bout.0 + sec, bout.1 - 0.74, bout.2); if en_haut { (Siege::Nacelle, p, borne(me.vx * 0.15, -0.6, 0.6), if porte { 0 } else { 3 }) } else { (Siege::Nacelle, p, if route { 0.9 } else { 0. }, 1) } };
        let toile = ou == Siege::Toile; if ph == Phase::Bravo && outil != Some(Outil::Toile) { bras = 0; ry = 0.; } if ph == Phase::Perdu { bras = if outil == Some(Outil::Toile) { 0 } else { 1 }; }
        let g = self.pompiers[self.qui].g; if ou != self.siege { self.dep = self.m[g].p; self.su = if self.siege == Siege::Aucun { 1. } else { 0. }; self.siege = ou; } if self.net { self.su = 1.; } if self.su < 1. { self.su = (self.su + dt * 1.7).min(1.); } let su = self.su; let q = doux5(su);
        if toile { self.pas += me.vx.abs() * dt * 3.6; } let pas = self.pas; let d = if toile { (me.vx.abs() / 2.5).min(1.) } else { 0. }; let s = &mut self.pompiers[self.qui]; s.pose = bras; s.vivre(&mut self.m, dt, &mut self.de); let bond = s.bond; let dep = self.dep; let but = V(p.0, p.1 + PIEDS * SP, p.2);
        let o = &mut self.m[g]; o.p = dep.vers(but, q) + V(0., if su < 1. { sin(su * PI) * 1.2 } else { 0. } + bond * 0.8 + sin(pas).abs() * 0.05 * d, 0.); if su >= 1. { self.dep = o.p; } o.r = V(0., vers(o.r.1, ry, 9., dt), sin(pas) * 0.09 * d + sec * 2.); let sp = o.p;
        for (i, n) in s.pieds.iter().enumerate() { let w = pas + i as f64 * PI; let q = &mut self.m[*n].p; q.1 = -1.72 + sin(w).max(0.) * 0.55 * d; q.2 = 0.1 + cos(w) * 0.5 * d; } for n in &s.bras { let e = &mut self.m[*n].e; e.1 = vers(e.1, if bras == 0 { 1.42 } else { 1.05 }, 9., dt); }
        let calme = mi.as_ref().map_or(1., |m| m.calme); let gagne = self.g.sauves > 0; s.mine = if clos { if gagne { Mine::Content } else { Mine::Attend } } else if ph == Phase::Bravo || salue { Mine::Content } else if ph == Phase::Perdu || choc > 0.5 || agit && calme < 0.25 { Mine::Surpris } else { Mine::Attend };
        s.regard = match outil { Some(Outil::Toile) if agit => { let j = mi.as_ref().unwrap().jets.iter().filter(|j| j.etat == Vol::Tombe).min_by(|a, b| a.y.total_cmp(&b.y)); j.map_or(V(0., 3.4, 1.), |j| V(borne(j.x - me.x, -2., 2.), 2. + j.y * 0.35, 1.)) } Some(Outil::Lance) if agit => V(0., 1. + me.y * 0.45, 1.), _ => V(sin(t * 0.7) * 0.6, if en_haut { 2.4 } else { 2. }, 1.) };
        // la toile, la lance, le jet, le coussin
        let tq = if toile { if ph == Phase::Arrive { doux5(b01((gt - 0.6) / 0.7)) } else { 1. } } else { 0. }; let n = &mut self.m[self.toile.g]; n.vu = tq > 0.; if tq > 0. { n.p = V(sp.0, TOILE_Y - 0.02 + bond * 0.8 + sin(pas).abs() * 0.03 * d, 0.42); n.taille(tq * me.w * 1.03); n.r = V(0.1, 0., borne(-me.vx * 0.022, -0.16, 0.16)); } { let o = &mut self.toile; o.v += (-o.c * 190. - o.v * 7.) * dt; o.c = borne(o.c + o.v * dt, -0.35, 0.6); self.m.mettre(o.creux, &[o.c]); }
        let lq = ou == Siege::Lance && (ph != Phase::Arrive || su > 0.7); let depart = V(self.x0 + LANCE[0], LANCE[1], 0.85); self.arrose = lq && agit; let w = mi.as_ref().map_or([0., 3.], |m| m.eau); self.jet.vivre(&mut self.m, &mut self.de, self.arrose, depart, V(self.x0 + w[0], w[1], 0.05), dt, t, self.ville.nuit); self.m[self.lance].vu = lq; self.m[self.tuyau].vu = lq; if lq { self.m[self.tuyau].p.0 = self.x0 + LANCE[0]; let dir = self.jet.dir; let n = &mut self.m[self.lance]; n.p = depart + dir * -0.2; n.q = Some(regarder(n.p + dir, n.p, V(0., 1., 0.))); n.taille(1.15); }
        let coussin = en_haut && mi.as_ref().is_some_and(|m| m.lache[0] == TAPIS); let n = &mut self.m[self.tapis]; n.vu = coussin; if coussin { n.p = V(self.x0 + TAPIS[0], 0., 0.15); let e = if ph == Phase::Arrive { doux5(b01((gt - 0.5) / 0.6)) } else { 1. }; n.taille((e * (1. + 0.04 * sin(t * 4.))).max(0.001)); }
        if let Some(m) = &mi { self.cibles(m, ph, dt, nx, bond); let hum = if clos { if gagne { 1 } else { 2 } } else if ph == Phase::Bravo { 1 } else if ph == Phase::Perdu { 2 } else { 0 }; self.vie_du_lieu(m.id, (!route_).then_some(m), dt, hum); if let Some(i) = self.avant.filter(|i| *i != m.id && self.m[self.lieux[*i].g].vu) { self.vie_du_lieu(i, None, dt, 1); if u > 0.8 { let g = self.lieux[i].g; self.m[g].vu = false; for s in std::mem::take(&mut self.sauves) { self.rendre(s); } } } }
        self.rescapes(dt); let nuit = self.ville.nuit; { let feux: &[Feu] = mi.as_ref().filter(|m| m.outil == Outil::Lance && !route_).map_or(&[], |m| &m.feux); self.feux.vivre(&mut self.m, feux, w, self.x0, dt, t, nuit); }
        if let Some(m) = mi.as_ref().filter(|m| agit && !m.feux.is_empty()) { if t - self.dernier_feu > if self.leger { 0.16 } else { 0.1 } { self.dernier_feu = t; let f = m.feux[(self.de.un() * m.feux.len() as f64) as usize % m.feux.len()]; if f.f <= 0. { self.souffle(self.x0 + f.x, f.y - 0.2, 0.1, Bouffee { t: 0.45, d: 0.9, clair: 0.25, vy: 1.1, o: 0.8, ..BOUFFEE }); } else { self.souffle(self.x0 + f.x, f.y + 0.6 * f.f + 0.3, -0.1, Bouffee { t: 0.5, d: 1.5, clair: if m.mouille > 0 { 0.95 } else { 0.35 }, vy: 1.3, o: 0.42, ..BOUFFEE }); } } }
        if let Some(f) = self.ici.and_then(|i| self.lieux[i].fumee) { if self.de.un() < dt * 5. { self.souffle(self.x0 + f.0, f.1, f.2, Bouffee { t: 0.5, d: 3., clair: 0.9, vy: 0.7, o: 0.4, vx: 0.3 }); } } if route && self.de.un() < dt * 14. { self.souffle(cp.0 - 2.4, 0.4, 2.2, Bouffee { t: 0.4, d: 0.9, clair: 0.9, vx: -1., vy: 0.5, o: 0.45 }); } self.fumee.vivre(&mut self.m, dt); self.conf.vivre(&mut self.m, dt);
        // caméra
        self.secoue *= 1. - k(7.); let se = sin(t * 62.) * self.secoue; let cote = |c: f64, l: f64| if debout { c } else { l }; let (fov, but, vise);
        if fiche { fov = cote(44., 36.); let x = cx + cote(0., -0.75); but = V(x, 1.5, cote(8.2, 7.6)); vise = V(x, cote(-1.2, 1.3), 0.); } else if clos { fov = cote(44., 36.); let x = sp.0 + cote(0., -1.5); but = V(x, sp.1 + 0.5, sp.2 + cote(6.6, 5.6)); vise = V(x, sp.1 + cote(-0.9, 0.1), sp.2); }
        else { let h = (9.5 / a).max(10.5); fov = cote(44., 40.); let x = cx + 0.2 + av * 1.2; but = V(x, cote(5.2, 3.4 - av * 0.6), h / 2. / libm::tan(fov * PI / 360.) * (1. - 0.2 * av)); vise = V(x, cote(5., 4.2) - av * 1.3, 0.); }
        let jeu = self.ecran == Ecran::Jeu; let kc = if self.net { 1. } else if jeu && !route_ { k(6.) } else { k(if clos { 2.4 } else { 5. }) }; self.oeil = self.oeil.vers(but, kc); self.vu = self.vu.vers(vise, kc); if jeu && !(debut && gt < 1.2) { self.oeil.0 = but.0; self.vu.0 = vise.0; }
        self.cam.fov += (fov - self.cam.fov) * kc; self.cam.p = self.oeil + V(se, se * 0.6, 0.); self.cam.vers(self.vu); self.proche = clos || fiche; self.net = false; let ech = self.fenetre.1 * self.densite / 2. / libm::tan(self.cam.fov * PI / 360.); self.m.mettre(self.fumee.ech, &[ech]); self.ville.vivre(&mut self.m, &self.cam, ech, t, dt);
    }
    fn rouler(&mut self, t: f64, v: f64, alarme: f64) { let c = &self.camion; let m = &mut self.m; for r in &c.roues { m[*r].r.2 -= v; } let (clair, sombre) = (vivant::fois(teinte("#8fc0ff"), 2.6), teinte("#2a57c8")); for (i, (a, b)) in c.gm.iter().zip(&c.ge).enumerate() { let o = alarme * sin(t * 9. + i as f64 * PI).max(0.); m.regler(*a, "diffuse", &melc(sombre, clair, o)); m.regler(*b, "opacity", &[o * 0.75]); } for a in &c.phares { m.regler(*a, "opacity", &[0.12 + 0.5 * self.ville.nuit]); } }
    /// l'échelle : quatre volées qui coulissent l'une sur l'autre, de la tourelle à la nacelle
    fn tendre(&mut self, a: V, b: V) { let l0 = 3.2; let d = (b - a).long(); let (k, p) = ((d / l0).min(1.), (d - l0).max(0.) / 3.); let n = &mut self.m[self.echelle]; n.p = a; n.q = Some(regarder(b, a, V(0., 1., 0.))); for (i, v) in self.volees.iter().enumerate() { let n = &mut self.m[*v]; n.p.2 = i as f64 * p; n.e.2 = k; } }
    /* ── Ceux qu'on sauve, ceux qui tombent, ceux qui gênent ── */
    fn cibles(&mut self, mi: &Mission, ph: Phase, dt: f64, nacelle: f64, bond: f64) {
        let (t, x0, n, me) = (self.t, self.x0, self.g.n, mi.me); let sur_place = ph != Phase::Route; if ph == Phase::Bravo && mi.outil == Outil::Toile { return; }
        match mi.outil {
            Outil::Echelle => {
                let mut portes = 0; for (i, c) in mi.cibles.iter().enumerate() {
                    if c.etat == Etat::Sauve { continue; } let cle = (n, i); if !self.acteurs.contains_key(&cle) { let a = match mi.id { CHAT => self.famille(0), BALCON => self.famille(1), BALLONS => self.famille(2), ETOILE => self.objet("etoile"), _ => self.objet("poussin") }; self.acteurs.insert(cle, Acteur::neuf(a)); }
                    let a = self.acteurs.get_mut(&cle).unwrap(); a.e = (a.e + dt * 3.).min(1.); let e = if a.e < 1. { sin(a.e * PI * 0.5) * (1. + 0.3 * sin(a.e * PI)) } else { 1. }; let a = *a; let g = self.noeud(a.c); let bete = matches!(a.c, Corps::Bete(_)); let s0 = if let Corps::Bete(i) = a.c { self.cages[i].s0 } else { 1. }; let porte = c.etat == Etat::Porte; let o = &mut self.m[g]; o.taille(s0 * e);
                    if porte { let y = me.y + 1.12 + portes as f64 * if bete { 0.72 } else { 0.5 } + bond * 0.5; portes += 1; o.p = V(vers(o.p.0, nacelle, 18., dt), vers(o.p.1, y + if bete { 0.1 } else { 0. }, 16., dt), 0.55); if bete { o.r.2 = sin(t * 9. + c.ph) * 0.07 - me.vx * 0.03; } }
                    else { o.p = V(x0 + c.x, c.y + if bete { 0. } else { sin(t * 5. + c.ph).abs() * if mi.id == OISILLONS { 0.16 } else { 0. } } + if mi.id == BALLONS { -0.05 } else { 0. }, if mi.id == BALCON { -0.42 } else { 0.08 }); if bete { o.r.2 = if mi.id == BALLONS { sin(t * 1.6 + c.ph) * 0.14 } else { sin(t * 13. + c.ph) * 0.025 }; } else if mi.id == ETOILE { o.r.2 = sin(t * 1.3 + c.ph) * 0.3; } }
                    match a.c { Corps::Bete(i) => { let b = &mut self.cages[i].b; if porte { b.mine = Mine::Content; b.pose = 0; } else { b.mine = Mine::Surpris; b.pose = if c.u < 1. || mi.id == BALLONS { 0 } else { 3 }; b.regard = V(borne(me.x - c.x, -2., 2.), 1.9 + borne(me.y - c.y, -2., 2.), 1.); } b.vivre(&mut self.m, dt, &mut self.de); self.ballon(i, e, Some(porte), c.ph); } Corps::Objet(i) => self.reserve.l[i].vivre(&mut self.m, t, porte) }
                }
                if !sur_place { return; } if mi.id == ETOILE { for (i, l) in mi.lache.iter().enumerate() { let o = self.gene_(n, 100 + i, "crochet"); let q = &mut self.m[self.reserve.l[o].g]; q.vu = !mi.pris[i]; q.p = V(x0 + l[0], l[1], 0.); self.reserve.l[o].vivre(&mut self.m, t + i as f64, false); } }
                for (i, q) in mi.dangers.iter().enumerate() { let o = self.gene_(n, i, q.g); let b = &mut self.reserve.l[o]; b.e = (b.e + dt * 1.6).min(1.); let linge = q.g == "linge"; let g = b.g; self.m[g].p = V(x0 + q.x, q.y, if linge { 0.1 } else { 0.35 }); self.m[g].taille(b.e * if linge { 1. } else { 1.12 }); b.vivre(&mut self.m, t + b.ph, false);
                    if q.g == "abeille" || q.sens != 0. { let s = if q.sens != 0. { q.sens } else { signe(q.x - b.xa.unwrap_or(q.x)) }; let s = if s != 0. { s } else if b.sens != 0. { b.sens } else { 1. }; b.sens = s; b.xa = Some(q.x); if q.g != "chauve" { let r = &mut self.m[g].r.1; *r = vers(*r, if s > 0. { 0. } else { PI - 0.7 }, 8., dt); } } }
            }
            Outil::Toile => for (i, j) in mi.jets.iter().enumerate() {
                if !matches!(j.etat, Vol::Pret | Vol::Tombe) { continue; } let cle = (n, i); if !self.acteurs.contains_key(&cle) { let a = match j.k { "chaton" => self.famille(0), "danseuse" => self.famille(3), k => self.objet(k) }; self.acteurs.insert(cle, Acteur::neuf(a)); }
                let pr = j.etat == Vol::Pret; let a = self.acteurs.get_mut(&cle).unwrap(); a.e = (a.e + dt * 4.).min(1.); a.r += dt * if j.k == "piano" { 0.5 } else { 1.4 } * if j.i % 2 > 0 { 1. } else { -1. }; let a = *a; let g = self.noeud(a.c); let bete = matches!(a.c, Corps::Bete(_)); let danse = j.k == "danseuse"; let s = if let Corps::Bete(i) = a.c { self.cages[i].s0 } else if mi.id == OEUFS { 1. } else { 1.12 };
                let o = &mut self.m[g]; o.p = V(x0 + j.x, j.y + if bete { 0.12 } else { 0. } + if pr && !j.roule { sin(t * 16.).abs() * 0.06 } else { 0. }, if pr { if mi.id == OEUFS { -0.28 } else { -0.55 } } else { vers(o.p.2, 0.42, 3.4, dt) }); o.taille(a.e * s);
                if bete { o.r.2 = if pr { 0. } else if danse { sin(j.t * 2.) * 0.25 } else { -j.vx * 0.12 }; o.r.1 = if danse && !pr { j.t * 5. } else { 0. }; } else if mi.id == OEUFS { o.r.2 = if j.roule && pr { -j.x / 0.27 } else { a.r * 1.5 }; } else if mi.id == LESSIVE { o.r.2 = sin(j.t * 2.3 + j.ph) * 0.5; o.r.1 = sin(j.t * 1.7) * 0.5; } else { o.r.2 = if pr { sin(t * 14.) * 0.06 } else { a.r * 0.55 }; o.r.1 = a.r * 0.4; }
                match a.c { Corps::Bete(i) => { let b = &mut self.cages[i].b; b.mine = if !pr && danse { Mine::Content } else { Mine::Surpris }; b.pose = if pr { 3 } else { 0 }; b.vivre(&mut self.m, dt, &mut self.de); } Corps::Objet(i) => self.reserve.l[i].vivre(&mut self.m, t, false) }
            },
            Outil::Lance => {}
        }
    }
    fn gene_(&mut self, n: usize, i: usize, k: &str) -> usize { if let Some(o) = self.gene.get(&(n, i)) { return *o; } let o = self.reserve.prendre(&mut self.m, k, &mut self.de); self.reserve.l[o].e = 0.; self.reserve.l[o].xa = None; self.gene.insert((n, i), o); o }
    /// ceux qui sont tirés d'affaire se rangent et applaudissent ; ce qui est tombé boude, puis s'en va
    fn rescapes(&mut self, dt: f64) {
        let t = self.t; for k in 0..self.sauves.len() {
            let mut s = self.sauves[k]; s.u = (s.u + dt * 1.7).min(1.); let g = self.noeud(s.c); let bete = matches!(s.c, Corps::Bete(_)); let o = &mut self.m[g]; let de = *s.de.get_or_insert(o.p); self.sauves[k] = s; o.p = de.vers(V(s.x0 + s.a.0, s.a.1, s.a.2), doux5(s.u)); o.p.1 += sin(s.u * PI) * if s.fixe { 0.5 } else { 1.3 } + if s.u >= 1. && bete { sin(t * 5. + s.ph).abs() * 0.12 } else { 0. }; o.r.1 = vers(o.r.1, 0., 6., dt); o.r.2 = if bete { 0. } else { vers(o.r.2, 0., 6., dt) };
            match s.c { Corps::Bete(i) => { o.taille(self.cages[i].s0); let b = &mut self.cages[i].b; b.mine = Mine::Content; b.pose = 0; b.vivre(&mut self.m, dt, &mut self.de); self.ballon(i, 1., None, s.ph); } Corps::Objet(i) => { o.taille(if s.fixe { 1. } else { 0.72 }); self.reserve.l[i].vivre(&mut self.m, t, false); } }
        }
        for mut v in std::mem::take(&mut self.envols) {
            v.t += dt; let g = self.noeud(v.a.c); let o = &mut self.m[g]; match v.sort {
                Sort::Terre => { let s = if let Corps::Bete(i) = v.a.c { self.cages[i].s0 } else { 1. }; let bete = matches!(v.a.c, Corps::Bete(_)); o.p.1 = if bete { PIEDS * s } else if v.piano { 0.5 } else { 0.32 } + sin(v.t * 9.).abs() * 0.3 * exp(-v.t * 5.); o.r.2 = if bete { 0. } else { vers(o.r.2, 0.3, 8., dt) }; o.r.1 = 0.; let e = 1. - sin((v.t * 5.).min(1.) * PI).max(0.) * 0.25; let f = if v.t > 1.1 { borne((1.45 - v.t) / 0.35, 0.001, 1.) } else { 1. }; o.e = V(s * (2. - e), s * e, s) * f; match v.a.c { Corps::Bete(i) => self.cages[i].b.vivre(&mut self.m, dt, &mut self.de), Corps::Objet(i) => self.reserve.l[i].vivre(&mut self.m, t, false) } }
                Sort::Jete => { o.p.0 += dt * 3.2; o.p.1 += (4.5 - 11. * v.t) * dt; o.r.2 -= dt * 7.; } Sort::Range => o.e = o.e * borne(1. - (v.t - 0.9) * 2., 0.001, 1.),
            } if v.t > 1.45 { self.rendre(v.a); } else { self.envols.push(v); }
        }
    }
    /* ── Les témoins réagissent, les fleurs boivent, le dragon hoquette. hum : 0 attend, 1 content, 2 triste ── */
    fn vie_du_lieu(&mut self, id: usize, mi: Option<&Mission>, dt: f64, hum: u8) {
        let t = self.t; let nuit = self.ville.nuit; let (m, l) = (&mut self.m, &mut self.lieux[id]); let content = hum == 1; for o in &l.trucs { o.vivre(m, t, false); } for a in &l.lampes { m.regler(*a, "opacity", &[0.2 + nuit * 0.5]); } let dragon = id == DRAGON;
        for w in &mut l.betes {
            let gens = w.i.and_then(|i| mi.and_then(|m| m.gens.get(i))); let g = w.b.g; if w.loge && mi.is_some() { m[g].vu = gens.is_some(); if let Some(q) = gens { w.x = q.x; w.y0 = q.y - 0.46 + PIEDS * w.s; m[g].p.0 = q.x; } }
            let mut x = w.x; let mut tremp = false; if let Some(q) = gens { if !w.dort { x = q.x; } tremp = q.sec > 0.; } if let (true, Some(c)) = (dragon, mi.and_then(|m| m.cibles.first())) { x = c.x; }
            w.b.mine = if tremp { Mine::Fache } else if content { Mine::Content } else if hum == 2 { Mine::Surpris } else if w.dort { Mine::Content } else { Mine::Surpris }; w.b.pose = if tremp { 3 } else if content { 0 } else if dragon { 2 } else if w.dort { 1 } else { 3 }; let h = if content { sin(t * 8. + w.x).abs() * 0.28 } else if gens.is_some() && !w.dort && !w.loge && mi.unwrap().d >= 1. { sin(t * 12.).abs() * 0.1 } else { 0. };
            let o = &mut m[g]; o.p.0 = vers(o.p.0, x, 12., dt); o.p.1 = w.y0 + h - if w.dort && !tremp && !content { 0.06 } else { 0. }; o.r.2 = if tremp { sin(t * 44.) * 0.14 } else { 0. }; o.r.1 = vers(o.r.1, if content { 0. } else { w.ry }, 5., dt); w.b.regard = V(if w.dort || dragon { 0. } else { -1.5 }, 2.6, 1.); w.b.vivre(m, dt, &mut self.de);
        }
        if dragon { l.ho = (l.ho - dt * 2.2).max(0.); let ho = l.ho; let b = &mut l.betes[0].b; m[b.g].e = V(0.92 * (1. + ho * 0.12), 0.92 * (1. + sin(ho * PI) * 0.16), 0.92 * (1. + ho * 0.12)); for (i, a) in l.ailes.iter().enumerate() { m[*a].r.2 = if i > 0 { -1. } else { 1. } * (0.1 + sin(t * 3.) * 0.15 + ho * 0.5); } if mi.and_then(|m| m.cibles.first()).is_some_and(|c| c.boit > 0.) { b.mine = Mine::Content; b.pose = 0; } if ho > 0.4 { b.mine = Mine::Surpris; } }
        for (i, f) in l.fleurs.iter_mut().enumerate() { let p = SECOURS[FLEURS].places[i]; let c = mi.and_then(|m| m.cibles.iter().find(|c| c.x == p[0] && c.y == p[1])); f.vivre(m, dt, t + i as f64, c.map_or(0., |c| c.soif), c.is_some_and(|c| c.boit > 0.)); } for (i, d) in l.fil.iter().enumerate() { m[*d].r.2 = sin(t * 2. + i as f64) * 0.08; }
    }
    pub fn heure(&mut self, h: usize) { self.ville.vers(h % 4, 0.); }
}
fn rang(o: Outil) -> usize { match o { Outil::Echelle => 0, Outil::Lance => 1, Outil::Toile => 2 } }
impl Regles for Ouf {
    fn avancer(&mut self, dt: f64, touches: u32, aspect: f64) {
        let dt = if dt.is_finite() { dt.clamp(0., 0.05) } else { 0. }; self.cam.aspect = aspect; if self.ecran == Ecran::Pause { return; } self.reste += dt; let mut n = 0; while self.reste >= 1. / 120. - 1e-9 && n < 6 { n += 1; self.reste -= 1. / 120.; if self.ecran == Ecran::Jeu { match self.auto { Some(a) => self.g.robot(a), None => self.commande(touches) } self.g.avance(1. / 120.); self.raconter(); } }
        if self.fin > 0. { self.fin += dt; if self.fin > 1.7 && self.ecran == Ecran::Meurt { self.fin = 0.; self.ecran = Ecran::Fin; self.faits.dire("fin", &[self.g.sauves as f64]); } } self.dessine(dt);
    }
    fn monde(&mut self) -> &mut Monde { &mut self.m }
    fn image(&self) -> Image { let v = &self.ville; let d = (self.cam.p - self.vu).long(); let (net, flou) = if self.proche { ([3.4, 15., 60.], 3.6) } else { ([10., 36., 130.], 2.6) }; let mut i = Image::simple(self.scene, self.cam, net.map(|n| d + n), flou, v.eclat * 0.8, v.sat * 0.95, 1.02); i.ombre = v.ombre; i.a(self.t) }
    /// sur téléphone, les ombres sont refaites une image sur deux
    fn ombres(&mut self) -> bool { self.paire = !self.paire; self.ecran != Ecran::Pause && (!self.leger || self.paire) }
    fn faits(&mut self) -> String { self.faits.json() }
    /// sauvetages, cœurs, situation (−1 : aucune), étape (0 repos, 1 route, 2 arrivée, 3 action, 4 bravo, 5 perdu, 6 fin), fait, à faire, patience de 0 à 1, rang du secours, heure, la lance arrose, ce qu'elle touche (0 rien, 1 un feu, 2 quelqu'un qui a soif)
    fn tableau(&self) -> Vec<f64> { let g = &self.g; let m = g.m.as_ref(); let calme = if matches!(g.phase, Phase::Agit | Phase::Perdu) { m.map_or(1., |m| m.calme) } else { 1. }; vec![g.sauves as f64, g.coeurs as f64, m.map_or(-1., |m| m.id as f64), g.phase as usize as f64, m.map_or(0., |m| m.fait as f64), m.map_or(0., |m| m.total as f64), calme, g.n as f64, self.ville.heure() as f64, self.arrose as i32 as f64, m.map_or(0., |m| m.mouille as f64)] }
}
#[cfg(test)] mod essais { use super::*;
    fn joue(graine: u64, adresse: f64, aspect: f64, duree: usize) -> (Ouf, usize) { let mut j = ouvrir(include_bytes!("../../../../games/ouf/rust/leger.bin"), graine, true, aspect).unwrap(); let n0 = j.m.noeuds.len(); j.commencer(None); j.auto = Some(adresse); let mut k = 0; while j.ecran != Ecran::Fin && k < 60 * duree { j.avancer(1. / 60., 0, aspect); k += 1; if k % 10 == 0 { for n in &j.m.noeuds { assert!(n.p.long().is_finite() && n.r.long().is_finite() && n.e.long().is_finite()); } assert!(j.cam.p.long().is_finite() && j.cam.fov > 20.); let _ = j.faits(); } } let plus = j.m.noeuds.len() - n0; (j, plus) }
    #[test] fn des_tournees_entieres_se_dessinent() { let mut s = [0; 2]; for (i, a) in [0., 1.].into_iter().enumerate() { for (g, f) in [(1, 1.6), (2, 0.46)] { let (j, plus) = joue(g, a, f, 1500); eprintln!("adresse {a} : {:?}, {plus} objets de plus", j.tableau()); assert!(j.ecran == Ecran::Fin); assert!(plus < 400, "{plus} objets de plus"); s[i] += j.g.sauves; } } assert!(s[1] > s[0], "{s:?}"); }
    #[test] fn meme_graine_meme_tournee() { let (a, b) = (joue(5, 0.6, 1.6, 90).0, joue(5, 0.6, 1.6, 90).0); assert_eq!(a.tableau(), b.tableau()); assert_eq!(a.cam.p.0, b.cam.p.0); }
    #[test] fn chaque_situation_s_ouvre() { let mut j = ouvrir(include_bytes!("../../../../games/ouf/rust/leger.bin"), 3, true, 1.6).unwrap(); j.auto = Some(1.); for id in 0..SECOURS.len() { for n in [0, 9] { j.secours(id, n); for _ in 0..60 * 12 { j.avancer(1. / 60., 0, 1.6); } assert!(j.g.sauves > 0 || j.g.m.as_ref().unwrap().fait > 0 || id == DRAGON, "{}", SECOURS[id].nom); if j.ecran != Ecran::Jeu { j.commencer(None); } } } }
    #[test] fn la_souris_et_le_doigt_guident() { let mut j = ouvrir(include_bytes!("../../../../games/ouf/rust/leger.bin"), 3, true, 1.6).unwrap(); j.secours(CHAT, 0); for _ in 0..150 { j.avancer(1. / 60., 0, 1.6); } let v = j.cam.projeter(V(j.x0 + 2., 5., 0.3)); j.viser(v.0, v.1); assert!((j.g.but[0] - 2.).abs() < 1e-6 && (j.g.but[1] - 5.).abs() < 1e-6, "{:?}", j.g.but); for _ in 0..180 { j.avancer(1. / 60., 0, 1.6); } let me = j.g.m.as_ref().unwrap().me; assert!((me.x - 2.).abs() < 0.2); j.prend(); j.glisse(-100., 0.); assert!(j.g.but[0] < me.x - 0.5); let x = me.x; for _ in 0..30 { j.avancer(1. / 60., DROITE, 1.6); } assert!(j.g.m.as_ref().unwrap().me.x > x); j.pause(true); let t = j.t; j.avancer(0.1, 0, 1.6); assert_eq!(t, j.t); }
}
