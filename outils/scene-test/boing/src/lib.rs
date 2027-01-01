//! Boing : un mini-golf où la balle est un animal. Dix-huit trous en trois lieux, une étoile de plus par trou fini dans le par et par étoile attrapée, d'un à quatre joueurs.
//! Règles, déroulement, visée, caméra et mouvements ; le décor vient du relevé (`games/boing/rust/`), dessiné par `vivant`. Textes, touches, sons et sauvegarde sont à la page.
pub mod boules; pub mod effets; pub mod engins; pub mod lieux; pub mod physique; pub mod robot; pub mod trous; #[cfg(target_arch = "wasm32")] pub mod web;
use boules::*; use effets::Effets; use engins::Engin; use libm::{atan2, cos, exp, sin}; use lieux::*; use physique::{Balle, Corps, Ev, Fin, PAS, Trou, P2, P3}; use robot::{Coup, loin, meilleur, proche}; use std::{f64::consts::PI, rc::Rc}; use trous::{TAUPES, trous}; use vivant::*;
/// après neuf coups, l'animal finit à pied ; durée pour que la force monte à fond
const MAXI: u32 = 9; const MONTE: f64 = 1.25; const COULEURS: [&str; 3] = ["#7dff9a", "#ffe45c", "#ff5a5a"];
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Phase { Accueil, Survol, Vise, Frappe, Roule, Perdu, Aide, Trou, Tableau, Fin }
pub const PHASES: [&str; 10] = ["accueil", "survol", "vise", "frappe", "roule", "perdu", "aide", "trou", "tableau", "fin"];
/// un joueur : son animal, ses coups sur ce trou, ce qu'il y a gagné (1 fini, 2 dans le par, 4 étoile), et le compte de chaque trou
#[derive(Clone, Default, Debug)] pub struct Joueur { pub k: usize, pub coups: u32, pub bit: u8, pub res: [Option<(u32, u8)>; 6], place: P3 }
impl Joueur { pub fn somme(&self) -> u32 { self.res.iter().flatten().map(|r| r.0).sum() } }
#[derive(Clone, Copy, Debug)] enum Suite { Jouer(usize, usize, usize), Joueur(usize), Monter(usize), Refaire }
struct Aide { l: Vec<P2>, d: Vec<f64>, duree: f64, y0: f64, y1: f64, pas: i32 }
/// où l'animal ressort du trou, et d'où la caméra le regarde
#[derive(Clone, Copy, Default)] struct Sortie { p: P3, x: f64, z: f64, y: f64, a: f64, g: f64 }
#[derive(Clone, Copy)] struct Oeil { p: V, v: V, fov: f64, coupe: bool, net: f64 }
struct Visee { pts: N, jauge: N, maillet: N, jf: R, jc: R }
pub struct Partie {
    m: Monde, trous: Rc<Vec<Trou>>, l: Lieux, fx: Effets, boules: Vec<Boule>, vis: Visee, de: De, faits: Faits, cam: Camera, o: Oeil, leger: bool, fenetre: (f64, f64), tic: u32, tour: f64,
    n: usize, lieu: usize, piste: Vue, engin: Engin, decor: Vec<usize>, prefere: Option<usize>, pub joueurs: Vec<Joueur>, pub j: usize, pub etoiles: [u8; 18], pub coups: [u32; 18], pub gagnes: u32,
    pub ph: Phase, tp: f64, t: f64, b: Balle, acc: f64, lent: f64, evs: Vec<Ev>, corps: Vec<Corps>, pause: bool, rideau: Option<(f64, Suite)>, pub vite: bool,
    av: f64, cy: f64, f: f64, tire: Option<i32>, charge: Option<f64>, cran: i32, tourne: f64, prise: f64, vue: bool, derniere: Option<(P3, usize)>, serie: u32, route: f64, canon: f64, aide: Option<Aide>, sortie: Sortie, sorti: bool, tour0: f64, sons: Vec<(f64, usize)>, robot: Option<f64>, plan: Option<(Coup, f64)>, but: V,
}
fn bits(n: u8) -> u32 { n.count_ones() } fn v3(p: P3) -> V { V(p[0], p[1], p[2]) }
fn couleur(f: f64) -> [f64; 3] { let c = COULEURS.map(teinte); if f < 0.5 { melc(c[0], c[1], f * 2.) } else { melc(c[1], c[2], f * 2. - 1.) } }
/// les grosses machines ne doivent pas se mettre entre la caméra et la balle : x, z, rayon, hauteur
fn gros(id: &str) -> &'static [[f64; 4]] { match id { "moulin" => &[[0., -6.95, 2.4, 5.]], "arrosoir" => &[[0., -10.1, 2.4, 4.2], [0., -12.8, 1.2, 4.]], "donut" => &[[0., -8.05, 1.7, 5.2]], "grille" => &[[0., -8., 1.6, 3.]], _ => &[] } }

pub fn ouvrir(fichier: &[u8], graine: u64, leger: bool, aspect: f64) -> Result<Partie, String> {
    let mut m = Monde::ouvrir(fichier)?; let mut de = De::nouveau(graine); let trous = Rc::new(trous()); let l = Lieux::nouveaux(&m, &mut de, leger); let fx = Effets::nouveaux(&mut m, leger); let boules = (0..8).map(|k| Boule::nouvelle(&m, k, &mut de)).collect(); let vis = Visee { pts: m.n("pts"), jauge: m.n("jauge"), maillet: m.n("maillet"), jf: m.partage("jf"), jc: m.partage("jc") }; m[vis.maillet].ordre = *b"YXZ"; let mut cam = m.camera("cam"); cam.aspect = aspect; let piste = Vue::nouvelle(&m, 0); let engin = Engin::nouveau(&mut m, &trous[0], &mut de); let b = Balle::neuve(&trous[0]);
    let mut p = Partie { m, trous, l, fx, boules, vis, de, faits: Faits::default(), cam, o: Oeil { p: V(0., 5., 8.), v: V(0., 0., 0.), fov: 42., coupe: true, net: 14. }, leger, fenetre: (1280., 1280. / aspect.max(0.1)), tic: 0, tour: 0., n: 0, lieu: 0, piste, engin, decor: vec![], prefere: None, joueurs: vec![], j: 0, etoiles: [0; 18], coups: [0; 18], gagnes: 0, ph: Phase::Accueil, tp: 0., t: 1., b, acc: 0., lent: 1., evs: vec![], corps: vec![], pause: false, rideau: None, vite: false, av: 0., cy: 0., f: 0., tire: None, charge: None, cran: 0, tourne: 0., prise: 0., vue: false, derniere: None, serie: 0, route: 0., canon: 0., aide: None, sortie: Sortie::default(), sorti: false, tour0: 0., sons: vec![], robot: None, plan: None, but: V(0., 0., 0.) };
    p.t = 1.; p.monter(0); p.figurants(); p.animer(0.016); Ok(p)
}
impl Partie {
    fn tr(&self) -> Rc<Vec<Trou>> { self.trous.clone() }
    pub fn trou(&self) -> usize { self.n } pub fn balle(&self) -> &Balle { &self.b } pub fn temps(&self) -> f64 { self.t } pub fn noeuds(&self) -> usize { self.m.noeuds.len() } pub fn camera(&self) -> Camera { self.cam }
    fn phase(&mut self, p: Phase) { self.ph = p; self.tp = 0.; self.faits.dire_mot("ph", &[PHASES[p as usize]], &[]); }
    fn dire(&mut self, n: &str, l: &[f64]) { self.faits.dire(n, l); }

    /* ── Mise en place ── */
    fn melange(&mut self) -> Vec<usize> { let mut l: Vec<usize> = (0..8).collect(); for i in (1..8).rev() { let j = (self.de.un() * (i + 1) as f64) as usize; l.swap(i, j); } l }
    /// les quatre animaux de l'accueil
    fn figurants(&mut self) { let mut l = self.melange(); if let Some(k) = self.prefere { l.retain(|x| *x != k); l.insert(1, k); } for b in &mut self.boules { b.remettre(); } self.decor = l[..4].to_vec(); for k in 0..8 { self.m[self.boules[k].g].vu = self.decor.contains(&k); } }
    /// choisit l'animal du premier joueur, et l'invite à l'accueil
    pub fn animal(&mut self, nom: &str) { self.prefere = NOMS.iter().position(|n| *n == nom); if self.prefere.is_some() && self.ph == Phase::Accueil && self.joueurs.is_empty() { self.figurants(); } }
    fn monter(&mut self, n: usize) {
        let trous = self.tr(); self.n = n; self.lieu = n / 6; for k in 0..18 { let g = self.m.n(&format!("t.{k}.g")); self.m[g].vu = k == n; } self.decor.clear(); let r = self.m.scenes[self.scene()].racine; let mut l = self.fx.objets(); l.extend([self.vis.pts, self.vis.jauge, self.vis.maillet]); l.extend(self.boules.iter().map(|b| b.g)); for o in l { self.m.donner(o, r); }
        self.l.entrer(&mut self.m, self.lieu); self.piste = Vue::nouvelle(&self.m, n); self.engin = Engin::nouveau(&mut self.m, &trous[n], &mut self.de); self.fx.vider(); self.dire("lieu", &[self.lieu as f64]);
    }
    fn scene(&self) -> usize { self.m.scene(trous::LIEUX[self.lieu]) }
    /// commence un parcours, à un de ses trous, à un à quatre joueurs
    pub fn jouer(&mut self, lieu: usize, depart: usize, joueurs: usize) { self.tirer_rideau(Suite::Jouer(lieu.min(2), depart.min(5), joueurs.clamp(1, 4))); }
    fn asseoir(&mut self, nb: usize) { let mut l = self.melange(); if let Some(k) = self.prefere { l.retain(|x| *x != k); l.insert(0, k); } for b in &mut self.boules { b.remettre(); } for k in 0..8 { self.m[self.boules[k].g].vu = false; } self.joueurs = l[..nb].iter().map(|k| Joueur { k: *k, ..Default::default() }).collect(); self.j = 0; self.gagnes = 0; }
    fn tirer_rideau(&mut self, s: Suite) { if self.rideau.is_some() { return; } self.dire("rideau", &[1.]); if self.vite { self.lever(s); } else { self.rideau = Some((0.42, s)); } }
    fn lever(&mut self, s: Suite) {
        self.rideau = None; match s { Suite::Jouer(l, d, nb) => { self.asseoir(nb); self.monter(l * 6 + d); } Suite::Monter(n) => { self.j = 0; self.monter(n); } Suite::Joueur(j) => self.j = j, Suite::Refaire => {} }
        self.poser_balle(); self.survoler(); self.dire("rideau", &[0.]);
    }
    fn poser_balle(&mut self) {
        let trous = self.tr(); self.b = Balle::neuve(&trous[self.n]); self.t = self.de.entre(0., 6.); for (i, q) in self.joueurs.iter().enumerate() { let o = &mut self.boules[q.k]; o.cache = i != self.j; self.m[o.g].vu = i == self.j; o.surprise = false; } let q = &mut self.joueurs[self.j]; q.coups = 0; q.bit = 0; let o = &mut self.boules[q.k]; o.joie = false; o.debout(PI - 0.6); self.piste.pris = 0.; self.lent = 1.; self.vue = false; self.derniere = None; self.tire = None; self.charge = None; self.f = 0.; self.acc = 0.; self.evs.clear(); self.sons.clear(); self.cy = self.vers_route(); self.av = self.cy;
    }
    /// vers où regarder : le prochain point du chemin
    fn vers_route(&self) -> f64 { let tr = &self.trous[self.n]; let r = &tr.route; let [tx, tz, _] = tr.place(self.t); let (x, z) = (self.b.p[0], self.b.p[2]); let (mut m, mut k) = (1e9, 0); for i in 0..r.len() - 1 { let e = proche(r[i], r[i + 1], x, z).2; if e < m + 0.01 { m = e; k = i; } } let mut c = r[k + 1]; if (c[0] - x).hypot(c[1] - z) < 1.6 && k + 2 < r.len() { c = r[k + 2]; } if k + 2 >= r.len() || (tx - x).hypot(tz - z) < 3.5 { c = [tx, tz]; } atan2(c[0] - x, -(c[1] - z)) }
    fn survoler(&mut self) { self.o.coupe = true; self.pause = false; self.phase(Phase::Survol); }
    fn viser(&mut self) { self.phase(Phase::Vise); self.lent = 1.; self.cy = self.vers_route(); self.av = self.cy; self.f = 0.; self.tire = None; self.charge = None; self.plan = None; self.serie = 0; self.derniere = Some((self.b.p, self.b.piste)); }

    /* ── Commandes ── */
    /// toucher, cliquer ou Espace en dehors de la visée ; vrai si cela a servi
    pub fn agir(&mut self) -> bool { if self.pause || self.rideau.is_some() { return false; } match self.ph { Phase::Survol if self.tp > 0.25 => self.viser(), Phase::Roule if self.b.canon.is_some() => self.feu(), Phase::Trou if self.tp > 1.5 => self.suite(), Phase::Tableau => self.suite(), _ => return false } true }
    fn peut_viser(&self) -> bool { self.ph == Phase::Vise && !self.pause && self.rideau.is_none() }
    /// prend la balle pour tirer en arrière
    pub fn saisir(&mut self) { if self.peut_viser() { self.tire = Some(0); self.charge = None; } }
    /// de combien on a tiré, en points d'écran
    pub fn tendre(&mut self, dx: f64, dy: f64) { let Some(cran) = self.tire else { return }; if !self.peut_viser() { return; } let dy = dy * 1.15; let d = dx.hypot(dy); let taille = (self.fenetre.0.min(self.fenetre.1) * 0.36).max(150.); self.f = b01((d - 10.) / taille); if d > 12. { self.av = self.cy + atan2(-dx, dy); } let c = (self.f * 10.) as i32; if c != cran { if c > cran { self.dire("cran", &[c as f64]); } self.tire = Some(c); } }
    /// `oui` : le doigt s'est levé ; faux : le geste est abandonné
    pub fn lacher(&mut self, oui: bool) { if self.tire.take().is_none() { return; } if oui && self.f > 0.045 && self.peut_viser() { self.frapper(self.av, self.f); } else { self.f = 0.; } }
    /// la barre d'espace : tenue, la force monte et descend ; lâchée, le coup part
    pub fn charger(&mut self, bas: bool) { if bas { if self.peut_viser() && self.tire.is_none() { self.charge = Some(0.); } } else if self.charge.take().is_some() { if self.f > 0.02 && self.peut_viser() { self.frapper(self.av, self.f.max(0.05)); } else { self.f = 0.; } } }
    /// à deux doigts ou au bouton droit : tourner autour de la balle
    pub fn prendre_vue(&mut self) { self.tire = None; if self.ph == Phase::Vise { self.f = 0.; } self.prise = self.cy; } pub fn tourner_vue(&mut self, dx: f64) { if self.ph != Phase::Frappe { self.cy = self.prise + dx * 0.006; self.av = self.cy; } }
    /// voir tout le trou, ou revenir
    pub fn basculer(&mut self) -> bool { if self.peut_viser() { self.vue = !self.vue; self.dire("clic", &[]); } self.vue }
    pub fn pause(&mut self, oui: bool) { self.pause = oui; self.tire = None; self.charge = None; if oui && self.ph == Phase::Vise { self.f = 0.; } }
    pub fn recommencer(&mut self) { if !self.joueurs.is_empty() { self.pause = false; self.tirer_rideau(Suite::Refaire); } }
    /// revient à l'écran du choix ; la partie s'arrête là
    pub fn quitter(&mut self) { self.pause = false; self.tire = None; self.charge = None; self.phase(Phase::Accueil); }
    pub fn sauvegarde(&mut self, etoiles: &[u8], coups: &[u32]) { for (a, b) in self.etoiles.iter_mut().zip(etoiles) { *a = b & 7; } for (a, b) in self.coups.iter_mut().zip(coups) { *a = *b; } }
    pub fn robot(&mut self, adresse: f64) { self.robot = (adresse >= 0.).then_some(adresse); self.plan = None; }
    pub fn fenetre(&mut self, l: f64, h: f64) { if l > 0. && h > 0. { self.fenetre = (l, h); } } pub fn points(&mut self, h: f64) { self.l.hauteur(&mut self.m, h); }
    pub fn tenir(&mut self, a: f64, f: f64) { self.av = a; self.f = f; } pub fn commencer_visee(&mut self) { self.viser(); self.o.coupe = true; } pub fn cap(&self) -> f64 { self.av }
    pub fn frapper(&mut self, a: f64, f: f64) { self.av = a; self.f = f; self.phase(Phase::Frappe); self.vue = false; self.tire = None; self.charge = None; }
    fn bo(&mut self) -> &mut Boule { let k = self.joueurs[self.j].k; &mut self.boules[k] }
    fn partir(&mut self) { let (a, f) = (self.av, self.f); self.b.frappe(a, f); self.bo().tape(0.5 + f * 0.5); self.dire("poc", &[f]); self.joueurs[self.j].coups += 1; let p = &REGLAGES[self.lieu].poudre; self.fx.gerbe(&mut self.m, &mut self.de, v3(self.b.p), 0.4 + f, p, (-sin(a) * 0.5, cos(a) * 0.5)); self.phase(Phase::Roule); self.route = 0.; self.f = 0.; }
    fn feu(&mut self) { if self.b.canon.is_none() { return; } let trous = self.tr(); self.b.feu(&trous[self.n], self.t); self.dire("feu", &[]); self.engin.entendre(&Ev { t: "feu", f: 0., id: 0, genre: "" }); self.fx.confettis(&mut self.m, &mut self.de, v3(self.b.p) + V(0., 0.3, 0.), 60, 0.8); }

    /* ── Ce qui arrive à la balle ── */
    fn evenements(&mut self) {
        let trous = self.tr(); let tr = &trous[self.n]; let p = v3(self.b.p); let h = |y: f64| p + V(0., y, 0.); for e in std::mem::take(&mut self.evs) {
            self.engin.entendre(&e); let f = e.f; macro_rules! eclat { ($y:expr, $c:expr, $n:expr, $f:expr) => { self.fx.eclat(&mut self.m, &mut self.de, h($y), &$c, $n, $f) } }
            match e.t {
                "bord" => { self.dire("bord", &[f]); if f > 2. { self.bo().tape((f * 0.07).min(1.)); } if f > 5. { eclat!(0.3, ["#fff4c4", "#ffffff"], 6, 0.6); } }
                "sol" => { self.dire("sol", &[f]); self.bo().tape((f * 0.13).min(1.1)); self.fx.gerbe(&mut self.m, &mut self.de, p, (f * 0.1).min(1.), &REGLAGES[self.lieu].poudre, (0., 0.)); }
                "choc" => { self.faits.dire_mot("choc", &[e.genre], &[f]); self.bo().tape((f * 0.1).min(1.)); eclat!(0.3, ["#fff4c4", "#ffd0dc"], 7, 0.7); }
                "boing" => { self.dire("boing", &[self.serie as f64]); self.serie += 1; self.bo().tape(1.); eclat!(0.4, ["#ffe07a", "#ff9fc0", "#9fe8ff"], 12, 1.); self.fx.rond(&mut self.m, p, "#fff6d0", 1.1); }
                "elan" => { self.dire("elan", &[]); eclat!(0.3, ["#ffe07a", "#ffffff"], 10, 1.); }
                "entre" => { self.faits.dire_mot("entre", &[e.genre], &[]); if e.genre == "porte" { eclat!(0.5, ["#ffffff", "#ffd45c", "#ff9ae0"], 22, 1.); } }
                "sort" | "lance" => { self.dire("sort", &[1.]); eclat!(0.3, ["#ffffff", "#ffe07a"], 14, 1.); } "recule" => self.dire("leche", &[]),
                "canon" => { self.dire("canon", &[]); self.canon = 0.; } "leche" => { self.dire("trop", &[]); self.bo().tape(0.6); } "trou" => self.dire("dedans", &[]),
                "eau" => { let c = self.lieu == 1; self.dire("eau", &[c as i32 as f64]); let q = V(p.0, tr.eau.unwrap_or(p.1), p.2); self.fx.plouf(&mut self.m, &mut self.de, q, if c { &["#7a3f22", "#5a2814", "#a8683c"] } else { &["#8fe6ff", "#d6f8ff", "#ffffff"] }); self.fx.rond(&mut self.m, q, if c { "#c98f56" } else { "#ffffff" }, 1.6); }
                "dehors" => self.dire("dehors", &[]), _ => {}
            }
        }
    }
    fn perdu(&mut self) { let eau = self.b.finie == Fin::Eau; self.phase(Phase::Perdu); self.dire("perdu", &[eau as i32 as f64]); }
    fn revenir(&mut self) { let trous = self.tr(); let (p, k) = self.derniere.unwrap_or((self.b.p, 0)); let c = &trous[self.n].pistes[k]; let mut x = p[0]; let mut v = 0.; if let Some(f) = c.bouge { let (a, b) = (f(self.t)[0], f(self.t + 0.05)[0]); if let Some(physique::Forme::Rect(cx, ..)) = c.forme.first() { x = cx + a; } v = (b - a) * 20.; } let mut b = Balle::a([x, p[1] + 1.5, p[2]]); b.sol = false; b.v[0] = v; self.b = b; self.dire("saute", &[]); self.bo().surprise = false; self.phase(Phase::Roule); }
    /// après neuf coups, l'animal se débrouille à pied : personne ne reste bloqué
    fn aider(&mut self) { self.phase(Phase::Aide); let tr = &self.trous[self.n]; let [tx, tz, ty] = tr.place(self.t); let r = &tr.route; let (x, z) = (self.b.p[0], self.b.p[2]); let (mut m, mut k) = (1e9, 0); for i in 0..r.len() - 1 { let e = proche(r[i], r[i + 1], x, z).2; if e < m { m = e; k = i; } } let mut l = vec![[x, z]]; l.extend((k + 1..r.len() - 1).map(|i| r[i])); l.push([tx, tz]); let mut d = vec![0.]; for q in l.windows(2) { d.push(d[d.len() - 1] + (q[1][0] - q[0][0]).hypot(q[1][1] - q[0][1])); } let duree = (d[d.len() - 1] / 5.).clamp(1., 3.4); self.aide = Some(Aide { l, d, duree, y0: self.b.p[1], y1: ty, pas: -1 }); }
    fn reussi(&mut self, aide: bool) {
        self.phase(Phase::Trou); self.lent = 1.; let trous = self.tr(); let tr = &trous[self.n]; let q = &mut self.joueurs[self.j]; let c = q.coups; if aide { q.coups += 1; } q.bit |= 1 | if !aide && c <= tr.par { 2 } else { 0 }; let bit = q.bit; q.res[self.n % 6] = Some((q.coups, bit)); self.bo().surprise = false; let niv = if aide { 0 } else if c == 1 { 2 } else { (c <= tr.par) as u32 };
        if self.joueurs.len() == 1 { let avant = bits(self.etoiles[self.n]); self.etoiles[self.n] |= bit; self.gagnes += bits(self.etoiles[self.n]) - avant; if !aide && (self.coups[self.n] == 0 || c < self.coups[self.n]) { self.coups[self.n] = c; } }
        let [x, z, y] = tr.place(self.t); let (mut bx, mut bz) = (0., 1.); for i in 0..12 { let a = atan2(-sin(self.cy), cos(self.cy)) + (if i % 2 > 0 { 1. } else { -1. }) * (i as f64 / 2.).ceil() * 0.5; if tr.pistes[tr.pistes.len() - 1].contour(x + sin(a) * 1.15, z + cos(a) * 1.15) < -0.45 { bx = sin(a); bz = cos(a); break; } }
        let mut s = Sortie { p: [x, y, z], x: x + bx * 1.15, z: z + bz * 1.15, a: atan2(bx, bz), y: 0., g: 0. }; s.y = tr.sol_sous(s.x, y + 0.6, s.z, self.t).1; if s.y < -99. { s.y = y; }
        // la caméra de la fête cherche un côté sans taupe, flan ni machine devant elle
        let mut l: Vec<P3> = gros(tr.id).iter().map(|q| [q[0], q[1], q[2]]).collect(); if tr.id == "taupes" { l.extend(TAUPES.map(|q| [q[0], q[1], 0.8])); } else { self.corps.clear(); (tr.corps)(self.t, &mut self.corps); l.extend(self.corps.iter().filter(|c| c.boing > 0.).map(|c| [c.a[0], c.a[1], 0.8])); }
        let mut note = 1e9; for g in [0f64, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6] { let mut m = g.abs() * 0.5; for q in &l { for i in 0..9 { let k = 0.9 + i as f64 * 0.5; m += (q[2] + 0.45 - (s.x + sin(s.a + g + 0.2) * k - q[0]).hypot(s.z + cos(s.a + g + 0.2) * k - q[1])).max(0.); } } if m < note { note = m; s.g = g; } }
        self.sortie = s; self.sorti = false; self.dire("reussi", &[aide as i32 as f64, c as f64, tr.par as f64, bit as f64, niv as f64]);
    }
    fn suite(&mut self) { if self.rideau.is_some() || !matches!(self.ph, Phase::Trou | Phase::Tableau) { return; } let nb = self.joueurs.len(); if self.ph == Phase::Trou && nb > 1 && self.j == nb - 1 { self.phase(Phase::Tableau); return; } if self.j + 1 < nb && self.ph == Phase::Trou { return self.tirer_rideau(Suite::Joueur(self.j + 1)); } if self.n % 6 == 5 { return self.finir(); } self.tirer_rideau(Suite::Monter(self.n + 1)); }
    /// les joueurs, du moins de coups au plus
    pub fn rang(&self) -> Vec<usize> { let mut l: Vec<usize> = (0..self.joueurs.len()).collect(); l.sort_by_key(|i| self.joueurs[*i].somme()); l }
    fn finir(&mut self) {
        self.phase(Phase::Fin); self.tour0 = self.tour; let s = self.sortie; self.fx.confettis(&mut self.m, &mut self.de, V(s.x, s.y + 1., s.z), 140, 1.);
        if self.joueurs.len() > 1 { for (i, k) in self.rang().into_iter().enumerate() { let q = &mut self.joueurs[k]; let f = i as f64; q.place = [s.x + if i > 0 { (if i % 2 > 0 { 1. } else { -1. }) * (f / 2.).ceil() * 0.95 } else { 0. }, s.y, s.z + if i > 0 { 0.25 } else { 0. }]; let o = &mut self.boules[q.k]; o.cache = false; o.joie = i == 0; } }
        self.dire("fin", &[]);
    }

    /* ── À chaque instant ── */
    fn vivre(&mut self, dt: f64, touches: u32) {
        if let Some((t, s)) = self.rideau { if t - dt <= 0. { self.lever(s); } else { self.rideau = Some((t - dt, s)); } return; }
        for s in &mut self.sons { s.0 -= dt; } while let Some(i) = self.sons.iter().position(|s| s.0 <= 0.) { let s = self.sons.remove(i); self.dire("bilan", &[s.1 as f64]); }
        if self.pause || matches!(self.ph, Phase::Accueil | Phase::Fin) { self.tp += dt; if !self.pause { self.t += dt; } return; } self.tp += dt; let trous = self.tr(); let tr = &trous[self.n]; let auto = self.robot;
        if self.ph == Phase::Vise {
            let s = (touches >> 1 & 1) as f64 - (touches & 1) as f64; self.tourne = if s != 0. { (self.tourne + dt * 2.4).min(1.5) } else { 0.25 }; if s != 0. { self.av += s * self.tourne * dt; if self.tire.is_none() { self.cy += (self.av - self.cy) * amorti(dt, 5.); } }
            if let Some(c) = &mut self.charge { *c += dt; let u = *c / MONTE % 2.; self.f = if u < 1. { u } else { 2. - u }; let c = (self.f * 10.) as i32; if c != self.cran { self.cran = c; self.dire("cran", &[c as f64]); } }
            if let Some(adresse) = auto { match self.plan { None => { let de = &mut self.de; let c = meilleur(tr, &self.b, self.t, &mut || de.un(), 140); self.plan = Some((c.unwrap_or(Coup { a: self.vers_route(), f: 0.4, w: 0.2, tir: 1. }), self.t)); } Some((c, t0)) if self.t >= t0 + c.w => { let k = (1. - adresse) * 0.5; self.av = c.a + (self.de.un() - 0.5) * k; self.f = (c.f * (1. + (self.de.un() - 0.5) * k * 1.6)).clamp(0.05, 1.); self.partir(); } _ => {} } }
        }
        if self.ph == Phase::Survol && self.tp > if auto.is_some() { 0.1 } else { 3.1 } { self.viser(); } if self.ph == Phase::Frappe && self.tp > 0.13 { self.partir(); }
        if matches!(self.ph, Phase::Vise | Phase::Frappe | Phase::Roule) {
            // ralenti quand la balle arrive au trou
            let [tx, tz, ty] = tr.place(self.t); let b = &self.b; let (dx, dz) = (tx - b.p[0], tz - b.p[2]); let d = dx.hypot(dz); let v = b.v[0].hypot(b.v[2]); let va = (b.v[0] * dx + b.v[2] * dz) / if d * v == 0. { 1. } else { d * v }; let roule = self.ph == Phase::Roule; let pres = roule && d < 1.9 && (b.p[1] - ty).abs() < 0.5 && (va > 0.82 && v > 0.5 && v < 7.5 || b.dans_trou); self.lent += (if pres { 0.38 } else { 1. } - self.lent) * amorti(dt, if pres { 14. } else { 5. });
            self.acc += dt * self.lent; while self.acc >= PAS && self.b.finie == Fin::Non { self.acc -= PAS; self.b.pas(tr, self.t, Some(&mut self.evs), &mut self.corps); self.t += PAS; if roule && self.joueurs[self.j].bit & 4 == 0 && loin(self.b.p, tr.etoile) < 0.75 { self.joueurs[self.j].bit |= 4; self.piste.pris = 0.001; self.dire("etoile", &[]); let e = tr.etoile; self.fx.eclat(&mut self.m, &mut self.de, V(e[0], e[1] + 0.5, e[2]), &["#ffe07a", "#ffc531", "#ffffff"], 26, 1.2); } }
            self.evenements(); self.route += dt; if roule && self.b.canon.is_some() { self.canon += dt; if self.canon > match (auto, self.plan) { (Some(_), Some(p)) => p.0.tir, (Some(_), None) => 2., _ => 14. } { self.feu(); } } if roule && self.route > 16. && self.b.sol { self.b.v[0] *= 0.97; self.b.v[2] *= 0.97; } // jamais d'attente sans fin
            match self.b.finie { Fin::Trou => self.reussi(false), Fin::Non => if roule && self.tp > 0.35 && self.b.au_repos() { if self.joueurs[self.j].coups >= MAXI { self.aider() } else { self.viser() } }, _ => self.perdu() }
        } else { self.t += dt; self.acc = 0.; }
        if self.ph == Phase::Perdu { if self.b.finie == Fin::Dehors { self.b.v[1] -= 15. * dt; for i in 0..3 { self.b.p[i] += self.b.v[i] * dt; } } else { self.b.p[1] -= dt * 2.; } if self.tp > 1.15 { self.revenir(); } }
        if self.ph == Phase::Aide && let Some(a) = &mut self.aide { let u = b01(self.tp / a.duree); let s = u * a.d[a.d.len() - 1]; let mut i = 1; while i < a.d.len() - 1 && a.d[i] < s { i += 1; } let e = a.d[i] - a.d[i - 1]; let k = b01((s - a.d[i - 1]) / if e == 0. { 1. } else { e }); let (x, z) = (mel(a.l[i - 1][0], a.l[i][0], k), mel(a.l[i - 1][1], a.l[i][1], k)); let (g, h) = tr.sol_sous(x, 9., z, self.t); let q = self.tp * 3.2; let y = if g.is_some() && h < a.y0.max(a.y1) + 1.5 { h } else { mel(a.y0, a.y1, u) }; let b = &mut self.b.p; b[0] = x; b[2] = z; b[1] += (y + sin(q * PI).abs() * 0.55 - b[1]) * (dt * 18.).min(1.); let saute = q as i32 != a.pas; a.pas = q as i32; if saute { self.dire("saute", &[]); } if u >= 1. { self.reussi(true); } }
        if self.ph == Phase::Trou {
            let s = self.sortie; let u = b01((self.tp - 0.3) / 0.55); let q = &self.joueurs[self.j]; let (c, bit) = q.res[self.n % 6].unwrap_or((0, 0)); if u > 0. && !self.sorti { self.sorti = true; self.dire("saute", &[]); self.fx.confettis(&mut self.m, &mut self.de, V(s.p[0], s.p[1] + 0.3, s.p[2]), if c == 1 { 170 } else if c <= tr.par { 110 } else { 55 }, 1.); self.fx.rond(&mut self.m, v3(s.p), "#ffffff", 1.3); for i in 0..3 { if bit & 1 << i > 0 { self.sons.push((0.25 + i as f64 * 0.28, i)); } } }
            self.b.p = [mel(s.p[0], s.x, u), mel(s.p[1] - 0.75 * (1. - u), s.y, u) + sin(u * PI) * 1.35, mel(s.p[2], s.z, u)]; self.b.v = [0.; 3]; self.b.sol = u >= 1.; self.b.rel = 0.; if u >= 1. && !self.bo().joie { let o = self.bo(); o.joie = true; o.tape(1.); } let dernier = self.joueurs.len() > 1 && self.j == self.joueurs.len() - 1; if self.tp > if auto.is_some() { 0.9 } else if dernier { 3.2 } else { 4. } { self.suite(); }
        }
        if self.ph == Phase::Tableau && self.tp > 0. && auto.is_some() { self.suite(); }
    }

    /* ── Image ── */
    fn cadrer(&mut self, dt: f64) {
        let trous = self.tr(); let tr = &trous[self.n]; let gros = gros(tr.id); let debout = self.cam.aspect < 1.; let c = |a: f64, b: f64| if debout { a } else { b }; let p = self.b.p; let (mut d, mut h, mut a, mut fov, mut k) = (c(7.2, 5.9), c(6., 3.9), c(2.6, 2.7), c(54., 43.), 3.2); let [tx, tz, ty] = tr.place(self.t); let (v, mut pos); let tour = self.tour;
        match self.ph {
            Phase::Accueil => { let m = c(0., 1.15); let g = -0.06 + 0.1 * sin(tour * 0.12); fov = c(46., 38.); v = V(-m, c(-0.35, 0.5), -2.6); pos = V(v.0 + sin(g) * 4.3 + m * 0.15, c(2., 1.35), v.2 + cos(g) * c(5.6, 4.3)); k = 2.; }
            Phase::Survol => { let u = doux(0.35, 2.9, self.tp); let r = &tr.route; let mut l = vec![[tx, tz]]; l.extend(r[1..r.len() - 1].iter().rev()); l.push(tr.depart); let s = u * (l.len() - 1) as f64; let i = (l.len() - 2).min(s as usize); let w = s - i as f64; let (x, z) = (mel(l[i][0], l[i + 1][0], w), mel(l[i][1], l[i + 1][1], w)); let o = (1. - u) * 0.55; let g = self.cy * doux(0.7, 1., u); let (e, q, a) = (mel(c(9.5, 7.6), d, u), mel(c(6.4, 4.4), h, u), a * doux(0.5, 1., u)); let y = mel(ty, p[1], u); v = V(x + sin(g) * a, y + 0.3, z - cos(g) * a); pos = V(x - sin(g - o) * e, y + q, z + cos(g - o) * e); k = 9.; fov += 2. * (1. - u); }
            Phase::Trou | Phase::Tableau | Phase::Fin => { let s = self.sortie; let fin = self.ph == Phase::Fin; let t = if fin { tour - self.tour0 } else { self.tp } * 0.22; let g = s.a + s.g + 0.35 - 0.5 * sin(t); let e = c(5.4, if fin { 4.6 } else { 3.7 }); let cote = if fin && !debout { 1.15 } else { 0. }; let bas = if debout { if fin { -0.95 } else { 0.1 } } else if self.ph == Phase::Trou { if self.fenetre.1 < 480. { 0.95 } else { 0.66 } } else { 0.35 }; v = V(s.x - cos(g) * cote, s.y + bas, s.z + sin(g) * cote); pos = V(v.0 + sin(g) * e, s.y + 1.5 + c(0.5, 0.), v.2 + cos(g) * e); fov = c(50., 40.); k = 3.; }
            Phase::Vise if self.vue => { let l = (tx - p[0]).hypot(tz - p[2]); let w = atan2(tx - p[0], -(tz - p[2])); let e = (l * c(0.62, 0.75)).max(6.) + 2.; v = V((tx + p[0]) / 2., (p[1] + ty) / 2., (tz + p[2]) / 2.); pos = V(v.0 - sin(w) * e * 0.72, e * c(1.5, 0.95) + 1., v.2 + cos(w) * e * 0.72); if self.tire.is_none() && self.charge.is_none() { self.cy += atan2(sin(w - self.cy), cos(w - self.cy)) * (dt * 4.).min(1.); } k = 4.; }
            _ => {
                let b = &self.b; let g = self.cy; if b.canon.is_some() { d = c(8.5, 7.); h = c(7., 5.2); a = 7.; } else if b.rail.is_some() || b.attend > 0. { d += 2.2; h += 1.8; } else if self.lent < 0.8 { d *= 0.7; h *= 0.68; a = 0.6; k = 5.; } else if self.ph == Phase::Roule { let v = v3(b.v).long(); d += (v * 0.13).min(2.); h += (v * 0.1).min(1.4); k = 4.4; } if self.charge.is_some() || self.tire.is_some() { d += self.f * 0.7; h += self.f * 0.4; }
                let d0 = d; for &[x, z, r, _] in gros { for _ in 0..12 { if d <= 2.4 { break; } let (qx, qz) = (p[0] - sin(g) * d, p[2] + cos(g) * d); if proche([qx, qz], [p[0], p[2]], x, z).2 < r + 0.5 && (p[0] - x).hypot(p[2] - z) > r * 0.8 { d *= 0.88; h = h.max(3.4 + (5.9 - d) * 0.5); } } }
                a *= d / d0; if self.ph == Phase::Perdu { v = V(p[0], p[1].max(self.derniere.map_or(0., |d| d.0[1]) - 2.), p[2]); pos = self.o.p; } else { v = V(p[0] + sin(g) * a, p[1] + 0.35, p[2] - cos(g) * a); pos = V(p[0] - sin(g) * d, p[1] + h, p[2] + cos(g) * d); }
            }
        }
        let o = &mut self.o; if self.ph != Phase::Accueil { for &[x, z, r, h] in gros { if (pos.0 - x).hypot(pos.2 - z).min((o.p.0 - x).hypot(o.p.2 - z)) < r + 0.9 { pos.1 = pos.1.max(h + 0.9); } } }
        if o.coupe { o.p = pos; o.v = v; o.fov = fov; o.coupe = false; o.net = (pos - v).long(); } let q = 1. - exp(-dt * k); o.p = o.p.vers(pos, q); o.v = o.v.vers(v, 1. - exp(-dt * k * 1.35)); o.fov += (fov - o.fov) * q; self.cam.p = o.p; self.cam.fov = o.fov; self.cam.vers(o.v); self.but = v;
    }
    /// maillet, pointillés, jauge
    fn montrer_visee(&mut self) {
        let trous = self.tr(); let tr = &trous[self.n]; let (tour, f, av, p) = (self.tour, self.f, self.av, self.b.p); let partie = self.ph != Phase::Accueil; let vise = partie && self.ph == Phase::Vise && !self.pause && self.robot.is_none() && self.rideau.is_none(); let tend = vise && f > 0.02; let Visee { pts, jauge, maillet, jf, jc } = self.vis; let m = &mut self.m;
        let frappe = self.ph == Phase::Frappe; let suit = self.ph == Phase::Roule && self.tp < 0.3 && self.b.canon.is_none(); let o = &mut m[maillet]; o.vu = tend || frappe || suit; if o.vu { let r = if frappe { mel(0.62 + f * 0.95, 0.4, b01(self.tp / 0.13).powi(2)) } else if suit { 0.4 + self.tp * 1.5 } else { 0.62 + f * 0.95 }; let q = if suit { self.derniere.map_or(p, |d| d.0) } else { p }; o.p = V(q[0] - sin(av) * r, q[1] + 0.06 + if tend { f * 0.12 } else { 0. } + if suit { self.tp * 2. } else { 0. }, q[2] + cos(av) * r); o.r = V(if tend { f * 0.3 } else { 0. }, -av, 0.); o.taille(if suit { (1. - self.tp / 0.3).max(0.01) } else { (f * 12.).min(1.) }); }
        let o = &mut m[jauge]; o.vu = vise && self.b.sol; if o.vu { o.p = V(p[0], p[1] + 0.1, p[2]); o.r.1 = -av; o.taille(1. + 0.04 * sin(tour * 4.)); m.mettre(jf, &[f]); m.mettre(jc, &couleur(f)); }
        m[pts].vu = vise; if !vise { return; } let maxi = m.maille(pts).combien(); let mut n = 0; let mut poser = |p: P3, k: f64, c: [f64; 3]| { let l = m.maille(pts); l.poser(n, &composer(v3(p), [0., 0., 0., 1.], V(k, k, k))); l.teindre(n, c); n += 1; n };
        if tend {
            let mut q = self.b.clone(); let mut e = vec![]; q.frappe(av, f); let c = couleur(f); let (mut l, mut but, mut reb, mut t, mut av) = (0., 0.75, 0, self.t, q.p); let lim = 2.4 + f * 5.6; let mut m = 0; for _ in 0..260 { if m >= maxi || l >= lim { break; } q.pas(tr, t, Some(&mut e), &mut self.corps); t += PAS; l += loin(q.p, av); av = q.p; if q.finie != Fin::Non || q.rail.is_some() || q.canon.is_some() || q.attend > 0. { break; } if e.iter().any(|k| matches!(k.t, "bord" | "choc" | "boing")) { reb += 1; if reb > 1 { break; } } e.clear(); if l >= but { but += 0.36; let u = 1. - l / lim; m = poser([av[0], av[1] + 0.16, av[2]], (0.55 + 0.75 * u) * (1. + 0.18 * sin(tour * 9. - m as f64 * 0.8)), c); } }
        } else { for i in 0..4 { let u = (tour * 0.9 + i as f64 / 4.) % 1.; let l = 0.85 + u * 1.3; let (x, z) = (p[0] + sin(av) * l, p[2] - cos(av) * l); let y = tr.sol_sous(x, p[1] + 0.3, z, self.t).1; poser([x, if y < -90. { p[1] } else { y } + 0.16, z], sin(u * PI) * 0.95 + 0.01, [1.; 3]); } }
        m.maille(pts).nombre = n;
    }
    fn animer(&mut self, dt: f64) {
        self.cadrer(dt); let trous = self.tr(); let tr = &trous[self.n]; let [tx, tz, _] = tr.place(self.t); let partie = !self.joueurs.is_empty(); let p = self.b.p; let proche = partie && (p[0] - tx).hypot(p[2] - tz) < 2.6 && !matches!(self.ph, Phase::Accueil | Phase::Survol); self.piste.vivre(&mut self.m, tr, self.t, dt, proche); let suit = self.ph == Phase::Roule; self.engin.vivre(&mut self.m, tr, self.t, dt, suit.then_some(&self.b)); let tour = self.tour;
        if self.ph == Phase::Accueil { for (i, k) in self.decor.iter().enumerate() { let (x, z) = ([-0.78, 0.02, 0.86, 0.36][i], -2.6 + [-0.1, 0.35, 0.05, -0.95][i]); let o = &mut self.boules[*k]; o.joie = (tour * 0.45 + i as f64 * 0.9) % 3.6 < 1.1; o.vivre(&mut self.m, &mut self.de, &Balle::a([x, tr.pistes[0].haut(x, z), z]), dt, Tenue { regard: -0.12 - x * 0.15, ..Default::default() }); } }
        else if self.ph == Phase::Fin && self.joueurs.len() > 1 { for q in &self.joueurs { self.boules[q.k].vivre(&mut self.m, &mut self.de, &Balle::a(q.place), dt, Tenue { regard: self.sortie.a + 0.2, ..Default::default() }); } }
        else if partie {
            let cote = atan2(self.o.p.0 - p[0], self.o.p.2 - p[2]); let fete = matches!(self.ph, Phase::Trou | Phase::Tableau | Phase::Fin); let tend = self.ph == Phase::Vise && self.f > 0.03 || self.ph == Phase::Frappe; let b = &self.b; let dans = b.rail.as_ref().is_some_and(|r| tr.id == "arrosoir" || physique::canon(tr, r.i).is_some()) || tr.id == "grille" && b.attend > 0. || b.canon.is_some() || self.ph == Phase::Perdu && b.finie == Fin::Eau && self.tp > 0.15; let surprise = b.rail.is_some() || !b.sol && self.ph == Phase::Roule || self.ph == Phase::Perdu || b.attend > 0.; let k = self.joueurs[self.j].k; let o = &mut self.boules[k]; o.surprise = surprise;
            o.vivre(&mut self.m, &mut self.de, b, dt * self.lent, Tenue { regard: if fete { cote } else if tend { PI - self.av } else { cote + 0.55 + 0.5 * sin(tour * 0.7) }, vise: if tend { self.f } else { 0. }, dir: self.av, fixe: fete }); self.m[o.g].vu = !dans;
        }
        self.montrer_visee(); self.fx.vivre(&mut self.m, dt); let vise = if matches!(self.ph, Phase::Accueil | Phase::Survol) { self.but } else { v3(self.b.p) }; self.o.net += ((self.o.p - vise).long() + 1.2 - self.o.net) * amorti(dt, 3.); self.l.vivre(&mut self.m, &mut self.de, self.lieu, self.n, tour, dt, vise);
    }
    /// joueurs, étoiles et coups, pour les fiches et la sauvegarde
    pub fn fiche(&self) -> String { serde_json::json!({ "n": self.n, "lieu": self.lieu, "j": self.j, "gagnes": self.gagnes, "etoiles": self.etoiles, "coups": self.coups, "rang": self.rang(), "joueurs": self.joueurs.iter().map(|q| serde_json::json!({ "i": q.k, "coups": q.coups, "bit": q.bit, "somme": q.somme(), "res": q.res.map(|r| r.map(|(c, bit)| serde_json::json!({ "c": c, "bit": bit }))) })).collect::<Vec<_>>() }).to_string() }
}
impl Regles for Partie {
    /// touches : 1 gauche, 2 droite
    fn avancer(&mut self, dt: f64, touches: u32, aspect: f64) { if aspect > 0. { self.cam.aspect = aspect; } self.tour += dt; self.vivre(dt, touches); self.animer(dt); }
    fn monde(&mut self) -> &mut Monde { &mut self.m }
    fn image(&self) -> Image { let r = &REGLAGES[self.lieu]; let n = self.o.net; let mut i = Image::simple(self.scene(), self.cam, [n + 8., n + 24., n + 90.], r.flou, r.eclat * 0.8, r.sat * 0.95, r.expo).a(self.tour); i.ombre = teinte(r.ombre); i }
    fn ombres(&mut self) -> bool { self.tic += 1; !self.leger || self.tic % 2 == 1 }
    fn faits(&mut self) -> String { self.faits.json() }
    /// phase, trou, coups, par, gagné sur ce trou, joueur, nombre de joueurs, force, vue d'ensemble, vitesse au sol (pour le bruit), rideau, temps du trou, puis la balle à l'écran (de -1 à 1)
    fn tableau(&self) -> Vec<f64> { let q = self.joueurs.get(self.j); let b = &self.b; let e = self.cam.projeter(V(b.p[0], b.p[1] + 0.3, b.p[2])); let roule = if matches!(self.ph, Phase::Vise | Phase::Frappe | Phase::Roule) && !self.pause && self.rideau.is_none() && b.sol && b.finie == Fin::Non { b.rel } else { 0. }; vec![self.ph as usize as f64, self.n as f64, q.map_or(0., |q| q.coups as f64), self.trous[self.n].par as f64, q.map_or(0., |q| q.bit as f64), self.j as f64, self.joueurs.len() as f64, self.f, self.vue as i32 as f64, roule, self.rideau.is_some() as i32 as f64, self.t, e.0, e.1] }
}
