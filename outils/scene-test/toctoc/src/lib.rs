//! Toc Toc : une île à construire, où vingt-deux animaux viennent frapper à la porte. Les règles sont dans `regles.rs`, la vie des habitants dans `vie.rs`, l'île dans `ile.rs` et ses éléments dans `batir.rs`, `plantes.rs`, `objets.rs`. Ici : la caméra, la lumière, la main du joueur. Le ciel, la mer, les matières et les animaux viennent du relevé (`games/toctoc/rust/`). Textes, sons, palette et sauvegarde sont à la page.
pub mod ambiances; pub mod batir; pub mod betes; pub mod chemins; pub mod effets; pub mod formes; pub mod ile; pub mod objets; pub mod plantes; pub mod regles; pub mod robot; pub mod vie; pub mod vitrines; #[cfg(target_arch = "wasm32")] pub mod web;
use ambiances::*; use betes::*; use chemins::{base, ht}; use effets::*; use formes::{PI, Tas, boule, douce, fil, mt, tore}; use ile::*; use libm::{atan2, cos, exp, floor, hypot, pow, sin}; use regles::{N, *}; use vie::{Etat, Evt}; use vivant::{N as Nd, *};
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Ecran { Accueil, Jeu, Pause, Fete }
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Outil { Poser, Gomme, Main }
/// combien dure chaque moment du jour
const DUREES: [f64; 4] = [95., 150., 90., 85.]; const NUAGE: [&str; 2] = ["#ffffff", "#8f97d0"]; const FETE: [&str; 5] = ["#ff6f91", "#ffd166", "#5fd3a6", "#6fb7ff", "#c08bff"]; const ECUME: [&str; 2] = ["#e6faff", "#bdeeff"];
/// la caméra tourne autour d'un point : angle, élévation, distance, centre, décalage de l'image ; `c` : où elle va
#[derive(Clone, Copy)] struct Place { a: f64, e: f64, d: f64, x: f64, z: f64, dx: f64, dy: f64 }
const PLACE: Place = Place { a: 0.5, e: 0.56, d: 36., x: 0., z: 0., dx: 0., dy: 0. };
/// un geste en cours : où il a commencé, ce qu'il touche, ce qu'il fait
struct Glisse { id: i32, p: [f64; 2], p0: [f64; 2], i: Option<usize>, tour: bool, pan: bool, loin: bool, bete: Option<usize>, pris: Option<usize>, trait_: Option<Trait> }
/// peindre d'un trait : ce qu'il y avait au départ, les cases déjà vues, la dernière
struct Trait { r: Case, vus: Vec<bool>, der: usize }
struct Lumiere { soleil: Nd, dome: Nd, contre: Nd, a: Moment, b: Moment, k: f64, ici: Moment, u: [R; 12], phare: Nd, phares: Vec<Nd>, faisceau: Vec<Mat>, points: Nd, minuteurs: [f64; 7] }
struct Fantome { g: Nd, formes: Vec<[usize; 3]>, cle: Option<(K, u8, u8, Ou)>, vu: bool, neuf: bool }
pub struct Partie { m: Monde, scene: usize, vie: vie::Vie, betes: Vec<Bete>, ballons: Vec<[Option<Nd>; 2]>, f_ballon: usize, f_bouee: usize, barque: Nd, loin: Loin, l: Lumiere, cam: Camera, v: Place, c: Place, fen: (f64, f64), pub ecran: Ecran, t: f64, pub h: usize, th: f64, t_fete: f64, pub ici: Ou, leger: bool, de: De, faits: Faits, ombre: u32, image: u32,
    /* la main du joueur */ pub el: K, pub outil: Outil, pub teinte: Option<u8>, pub cur: Option<usize>, pub clavier: bool, survol: Option<usize>, pris: Option<usize>, pas: usize, doigts: Vec<(i32, [f64; 2])>, glisse: Option<Glisse>, deux: Option<[f64; 4]>, avant_neuf: Option<String>, /// le carnet est ouvert : on ne montre pas où poser
    pub lecture: bool, anneau: Nd, m_anneau: Vec<Mat>, fant: Fantome }

pub fn ouvrir(fichier: &[u8], graine: u64, leger: bool, aspect: f64) -> Result<Partie, String> {
    let mut m = Monde::ouvrir(fichier)?; let mut de = De::nouveau(graine); let scene = m.scene("lieu"); let racine = m.scenes[scene].racine; let vue = Vue::nouvelle(&mut m, racine, leger); let mats = vue.mats; { let i = m.n("ile"); m.oter(i); } let loin = Loin::nouveau(&mut m, racine);
    let forme = |m: &mut Monde, t: &Tas| { let mut f = Forme::default(); verser(&mut f, &[&Gel::tas(t, LIBRE)], false); m.ajouter_forme(f) };
    let mut t = Tas::default(); t.met(&boule(20), mt::EMAIL, "#ff5a5f", 0., 0.62, 0., formes::O { s: V(0.34, 0.4, 0.34), ..formes::D }); t.met(&fil(&[[0., 0.22, 0.], [0.02, 0., 0.], [0., -0.3, 0.]], 0.009, 6, 4), mt::PEINT, "#ffffff", 0., 0., 0., formes::D); t.met(&boule(8), mt::EMAIL, "#e23c48", 0., 0.215, 0., formes::O { s: formes::e(0.04), ..formes::D }); let f_ballon = forme(&mut m, &t);
    let mut t = Tas::default(); let (r, w) = (formes::c("#ff6a5f"), formes::c("#fffaf0")); t.met_fn(&tore(0.33, 0.1, 26, 10), mt::TISSU, "#fff", 0., 0., 0., formes::O { rx: PI / 2., ..formes::D }, |q, p, _| *q = if floor((atan2(p.2, p.0) / PI + 1.) * 4.) as i32 % 2 == 1 { r } else { w }); let f_bouee = forme(&mut m, &t);
    let mut f = Forme::default(); verser(&mut f, &[&voilier(Ou::Pre, 0)], false); let f = m.ajouter_forme(f); let barque = m.objet(f, mats[0], racine); m[barque].taille(1.35); m[barque].ombre = true; m[barque].vu = false;
    let betes: Vec<Bete> = (0..HABITANTS.len()).map(|i| Bete::de(&m, i, &mut de)).collect(); for b in &betes { m[b.g].ordre = *b"YXZ"; m[b.g].vu = false; }
    let points = m.n("points"); let np = m.forme_de(points).sommets("t").len() / 3; let anneau = m.n("anneau"); m[anneau].vu = false; let g = m.groupe(Some(racine)); let a = moment(Ou::Pre, 1);
    let u = ["U.uHaut", "U.uBas", "U.uSol", "U.uTerre", "U.uSoir", "U.uAstre", "EAU.uMer1", "EAU.uMer2", "UC.uNuage", "UC.uEt", "UC.uAu", "U.uT"].map(|n| m.partage(n)); let l = Lumiere { soleil: m.n("sol"), dome: m.n("hemi"), contre: m.n("contre"), a, b: a, k: 1., ici: a, u, phare: m.n("phare"), phares: vec![], faisceau: m.mats("m.faisceau"), points, minuteurs: [0.; 7] };
    let mut e = Etat::nouveau(Ile::vide(Ou::Pre), vue, Effets::nouveau(np, graine ^ 77), graine ^ 991, leger); for (x, b) in e.etres.iter_mut().zip(&betes) { x.hauteur = b.hauteur; } let cam = m.camera("cam"); let m_anneau = m.mats("m.anneau");
    let mut p = Partie { m, scene, vie: vie::Vie::nouvelle(e), ballons: vec![[None; 2]; betes.len()], betes, f_ballon, f_bouee, barque, loin, l, cam, v: PLACE, c: PLACE, fen: if aspect < 1. { (390., 844.) } else { (1280., 800.) }, ecran: Ecran::Accueil, t: 0., h: 1, th: 0., t_fete: 0., ici: Ou::Pre, leger, de, faits: Faits::default(), ombre: 2, image: 0, el: K::Maison, outil: Outil::Poser, teinte: None, cur: None, clavier: false, survol: None, pris: None, pas: 0, doigts: vec![], glisse: None, deux: None, avant_neuf: None, lecture: false, anneau, m_anneau, fant: Fantome { g, formes: vec![], cle: None, vu: false, neuf: false } };
    p.cam.aspect = aspect; p.accueil(Ou::Pre); p.cadrer(true); for _ in 0..12 { p.vivre(1. / 30.); } Ok(p)
}
impl Partie {
    fn debout(&self) -> bool { self.fen.0 < self.fen.1 }
    pub fn e(&self) -> std::cell::RefMut<'_, Etat> { self.vie.c.e() }
    fn dire(&mut self, n: &str) { self.faits.dire_mot("son", &[n], &[]); }
    /* ── Ouvrir une île ── */
    fn montrer_ile(&mut self, i: Ile, demo: bool) { self.ici = i.id; { let mut e = self.vie.c.e(); let e = &mut *e; e.ile = i; e.vue.charger(&mut self.m, &e.ile); e.fx.vider(); self.loin.charger(&mut self.m, self.ici, e.vue.mats, self.leger); } self.vie.charger(demo); self.pris = None; self.glisse = None; self.doigts.clear(); self.deux = None; self.cacher(); self.ombre = 2; }
    /// le village de l'accueil : rien n'y est gardé
    pub fn accueil(&mut self, id: Ou) { self.ecran = Ecran::Accueil; self.avant_neuf = None; let mut i = vitrines::vitrine(id); let mut l: Vec<(f64, usize)> = habitants_de(id).map(|h| (self.de.un(), h)).collect(); l.sort_by(|a, b| a.0.total_cmp(&b.0)); for (_, h) in l.into_iter().take(if self.leger { 9 } else { 13 }) { i.accueillir(h); } self.montrer_ile(i, true); self.regler([1, 1, 2, 3][id as usize], true); self.cadrer(false); }
    /// l'île gardée, ou une île neuve ; vrai si le texte était bon
    pub fn jouer(&mut self, id: Ou, garde: &str) -> bool { let i = Ile::lire(garde, id); let ok = i.is_some(); self.avant_neuf = None; self.montrer_ile(i.unwrap_or_else(|| Ile::neuve(id)), false); let h = if !ok || self.h != 3 { 1 } else { self.h }; self.regler(h, true); self.ecran = Ecran::Jeu; self.t_fete = 0.; let (d, e) = self.cadrer(false); self.c.d = d; self.c.e = e; self.c.x = 0.; self.c.z = 0.; if !self.clavier { self.cur = None; } ok }
    pub fn recommencer(&mut self) { let t = self.e().ile.ecrire(); let id = self.ici; self.montrer_ile(Ile::neuve(id), false); self.avant_neuf = Some(t); self.ecran = Ecran::Jeu; }
    /// le village de l'accueil avec `n` habitants, pour les photos
    pub fn village(&mut self, id: Ou, n: usize) { self.jouer(id, ""); let mut i = vitrines::vitrine(id); for h in habitants_de(id).take(n) { i.accueillir(h); } self.montrer_ile(i, false); }
    pub fn montrer_ecran(&mut self, e: Ecran) { let avant = self.ecran; self.ecran = e; match e { Ecran::Pause => { self.lever(true); self.doigts.clear(); self.deux = None; } Ecran::Fete => { self.vie.fete(); self.cadrer(false); } Ecran::Jeu if avant == Ecran::Fete => { let (d, h) = self.cadrer(false); self.c.d = d; self.c.e = h; } _ => {} } }
    pub fn regler(&mut self, h: usize, net: bool) { self.h = h % 4; self.th = 0.; let b = moment(self.ici, self.h); let l = &mut self.l; l.a = if net { b } else { l.ici }; l.b = b; l.k = if net { 1. } else { 0. }; self.eclairer(l_k(net)); self.faits.dire("heure", &[self.h as f64]); }
    /* ── Lumière et caméra ── */
    fn eclairer(&mut self, t: f64) {
        let k = self.l.a.vers(&self.l.b, t); self.l.ici = k; self.vie.c.e().soir = k.soir; let m = &mut self.m; let u = self.l.u; let x = |v: V| [v.0, v.1, v.2]; m.mettre(u[0], &k.haut); m.mettre(u[1], &k.bas); m.mettre(u[2], &fois(k.sol, (0.35 + k.force / 5.).min(1.))); m.mettre(u[3], &k.terre); m.mettre(u[4], &[k.soir]); m.mettre(u[5], &x(k.astre)); m.mettre(u[6], &k.mer[0]); m.mettre(u[7], &k.mer[1]); m.mettre(u[8], &k.nuage); m.mettre(u[9], &[k.etoiles]); m.mettre(u[10], &[k.aurore]); for a in &self.l.faisceau { m.regler(*a, "f", &[k.soir]); }
        if let Some(b) = &mut m.scenes[self.scene].brume { b.0 = k.bas; } { let s = &mut m[self.l.soleil]; s.p = k.astre * 38.; let s = s.lampe.as_mut().unwrap(); s.couleur = k.sol; s.force = k.force; } { let d = m[self.l.dome].lampe.as_mut().unwrap(); d.couleur = melc(k.haut, [1.; 3], 0.45); d.sol = k.terre; d.force = k.ambi * 0.95; } let c = &mut m[self.l.contre]; c.p = V(-k.astre.0, 0.35, -k.astre.2 - 0.3); let c = c.lampe.as_mut().unwrap(); c.couleur = melc(k.haut, k.bas, 0.5); c.force = 0.55; self.ombre = 2;
    }
    fn poser_camera(&mut self) { let v = self.v; let (h, r) = (sin(v.e) * v.d, cos(v.e) * v.d); let c = &mut self.cam; c.aspect = self.fen.0 / self.fen.1.max(1.); c.fov = if self.fen.0 < self.fen.1 { 36. } else { 30. }; c.p = V(v.x + sin(v.a) * r, 0.6 + h, v.z + cos(v.a) * r); c.vers(V(v.x, 0.6, v.z)); c.decale = [v.dx, v.dy]; if let Some(b) = &mut self.m.scenes[self.scene].brume { b.1 = v.d + 18.; b.2 = v.d + 105.; } }
    /// la vue d'ensemble : distance et hauteur
    fn cadrer(&mut self, net: bool) -> (f64, f64) { let d = self.debout(); let c = &mut self.c; if matches!(self.ecran, Ecran::Jeu | Ecran::Pause) { c.dx = 0.; c.dy = if d { 0.045 } else { 0.035 }; } else { c.d = if d { 60. } else { 41. }; c.e = if d { 0.6 } else { 0.5 }; c.dx = if d { 0. } else { -0.17 }; c.dy = if d { 0.2 } else { 0. }; c.x = 0.; c.z = 0.; } if net { self.v = self.c; self.poser_camera(); } if d { (59., 0.74) } else { (if self.fen.1 < 480. { 34. } else { 36. }, 0.6) } }
    /// la taille de la page, en points
    pub fn fenetre(&mut self, l: f64, h: f64) { if l > 0. && h > 0. && self.fen != (l, h) { self.fen = (l, h); self.cadrer(true); if self.ecran == Ecran::Jeu { self.c.d = self.c.d.max(11.); } } }
    fn suivre(&mut self, dt: f64) { let k = mou(dt, 7.); let (v, c) = (&mut self.v, self.c); for (a, b) in [(&mut v.a, c.a), (&mut v.e, c.e), (&mut v.d, c.d), (&mut v.x, c.x), (&mut v.z, c.z), (&mut v.dx, c.dx), (&mut v.dy, c.dy)] { *a += (b - *a) * k; } if (c.dx - v.dx).abs() + (c.dy - v.dy).abs() < 0.001 { v.dx = c.dx; v.dy = c.dy; } self.poser_camera(); }
    /// place la caméra d'un coup : angle, élévation, distance, centre (photos et essais)
    pub fn placer(&mut self, a: f64, e: f64, d: f64, x: f64, z: f64) { let c = &mut self.c; (c.a, c.e, c.d, c.x, c.z) = (a, e, d, x, z); self.v = self.c; self.poser_camera(); }
    pub fn tourner(&mut self, a: f64) { self.c.a += a; } fn zoomer(&mut self, k: f64) { self.c.d = (self.c.d * k).clamp(11., if self.debout() { 74. } else { 50. }); }
    fn panner(&mut self, dx: f64, dy: f64) { let v = self.v; let k = v.d / self.fen.1 * 0.62; let (s, c) = (sin(v.a), cos(v.a)); let (a, b) = (-dx * k, -dy * k / sin(v.e).max(0.4)); self.centrer(self.c.x + a * c + b * s, self.c.z - a * s + b * c); }
    fn centrer(&mut self, x: f64, z: f64) { self.c.x = x.clamp(-10., 10.); self.c.z = z.clamp(-10., 10.); }
    fn ecran_de(&self, x: f64, y: f64, z: f64) -> [f64; 3] { let v = self.cam.projeter(V(x, y, z)); [(v.0 + 1.) / 2. * self.fen.0, (1. - v.1) / 2. * self.fen.1, v.2] }
    /// la case sous le doigt : on suit le rayon jusqu'à toucher le sol ou un bâtiment
    pub fn viser(&self, px: f64, py: f64) -> Option<usize> {
        let o = self.cam.p; let d = self.cam.rayon(px / self.fen.0 * 2. - 1., 1. - py / self.fen.1 * 2.); if d.1 > -0.02 { return None; } let mut t = ((o.1 - 10.) / -d.1).max(0.); let fin = o.1 / -d.1; let e = self.e(); while t < fin { let (x, y, z) = (o.0 + d.0 * t, o.1 + d.1 * t, o.2 + d.2 * t); t += 0.12; let Some(i) = case_de(x, z) else { continue }; let c = &e.ile.c[i]; let mut h = if c.h > 0 { ht(c.h) } else { 0. };
            if let Some(q) = match c.k { K::Maison => Some(c.n as f64 * batir::HETAGE + 0.75), K::Moulin => Some(3.1), K::Phare => Some(3.9), K::Kiosque => Some(2.), K::Ballon => Some(1.), _ => None } { let [a, b] = droit(x, z); let f = |v: f64| ((v / 2. + N as f64 / 2.) % 1.) * 2. - 1.; if f(a).abs().max(f(b).abs()) < if c.k == K::Maison { 0.85 } else { 0.7 } { h = base(c) + q; } } if y <= h { return Some(i); } }
        case_de(o.0 + d.0 * fin, o.2 + d.2 * fin)
    }
    /* ── Fumées, jets d'eau, abeilles, lucioles, neige, feuilles, faisceaux du phare ── */
    fn animer(&mut self, dt: f64) {
        let t = self.t; let mut e = self.vie.c.e(); let e = &mut *e; let soir = e.soir; let mi = &mut self.l.minuteurs; let mut tous = |i: usize, r: f64| { mi[i] += dt; if mi[i] > r { mi[i] %= r; true } else { false } }; let d = &mut self.de; let fx = &mut e.fx; let l = &e.vue.cases;
        if tous(0, 0.22) { for (v, s) in l.iter().flat_map(|x| &x.fumees) { if d.un() < 0.75 { let [a, b] = onde(v.0, v.2); let g = Grain { v: V(0.16 + d.un() * 0.12, 0.55 + d.un() * 0.25, 0.), vie: 2.6, t: 0.24 * s, a: 0.5, fr: 0.2, gr: 2.6, on: 0.1, ..GR }; fx.un(V(a + (d.un() - 0.5) * 0.08, v.1, b), NUAGE[(soir > 0.7) as usize], g); } } }
        if tous(1, 0.045) { for v in l.iter().flat_map(|x| &x.jets) { let [a, b] = onde(v.0, v.2); let g = d.un() * 6.3; let q = 0.75 + d.un() * 0.25; let g = Grain { v: V(cos(g) * q, 1.7 + d.un() * 0.5, sin(g) * q), g: 6.5, vie: 0.72, t: 0.09 + d.un() * 0.06, f: dessin::PLEIN, a: 0.85, fr: 0.1, ..GR }; fx.un(V(a, v.1, b), "#e2f8ff", g); } }
        if tous(2, 0.3) && soir < 0.6 { for v in l.iter().flat_map(|x| &x.abeilles) { let [a, b] = onde(v.0, v.2); let g = d.un() * 6.3; let o = Grain { vie: 2.4, t: 0.085, f: dessin::PLEIN, on: 1.4, v: V((d.un() - 0.5) * 0.6, 0.1, (d.un() - 0.5) * 0.6), fr: 0.1, ..GR }; fx.un(V(a + cos(g) * 0.7, v.1 + d.un() * 0.8, b + sin(g) * 0.7), "#ffb52e", o); } }
        if soir > 0.8 && tous(3, if self.leger { 0.3 } else { 0.16 }) { let x = &l[((d.un() * NN as f64) as usize).min(NN - 1)]; if x.c.h > 0 && x.c.k != K::Maison { let [a, b] = onde(x.cx + d.un() - 0.5, x.cz + d.un() - 0.5); let y = ht(x.c.h) + 0.3 + d.un() * 1.3; fx.un(V(a, y, b), "#d8ff7a", Grain { vie: 4., t: 0.13, lum: 2.4, on: 0.5, v: V(0., 0.06, 0.), cli: true, ..GR }); } }
        let rond = |d: &mut De, r: f64, y: f64| { let a = d.un() * 6.3; let r = r * d.un().sqrt(); V(cos(a) * r, y, sin(a) * r) }; let p = dessin::PETALE; match self.ici {
            Ou::Neige if tous(4, if self.leger { 0.07 } else { 0.035 }) => { let v = rond(d, 15., 8.); let t = 0.07 + d.un() * 0.07; fx.un(v, "#ffffff", Grain { v: V(0.2, -0.95, 0.), vie: 7.5, t, f: dessin::PLEIN, a: 0.9, fr: 0., on: 0.5, ..GR }); } Ou::Automne if tous(5, 0.4) => { let v = rond(d, 12., 6.); let c = ["#f0702e", "#ffb03a", "#d13a30"][((d.un() * 3.) as usize).min(2)]; let r = d.un() * 6.; fx.un(v, c, Grain { v: V(0.5, -0.7, 0.), vie: 7., t: 0.2, f: p, fr: 0., on: 1.2, vr: 1.6, r, ..GR }); } Ou::Pre if tous(6, 0.55) => { let v = rond(d, 12., 5.); let r = d.un() * 6.; fx.un(v, "#ffd0e2", Grain { v: V(0.7, -0.5, 0.), vie: 8., t: 0.12, f: p, fr: 0., on: 1., vr: 1.2, r, ..GR }); } _ => {}
        }
        let ph: Vec<V> = l.iter().flat_map(|x| x.phares.iter().copied()).collect(); let m = &mut self.m; let racine = m.scenes[self.scene].racine; while self.l.phares.len() < ph.len() { let (n, _) = m.cloner(self.l.phare, racine); self.l.phares.push(n); } for (k, n) in self.l.phares.iter().enumerate() { let o = &mut m[*n]; o.vu = k < ph.len() && soir > 0.1; if o.vu { let [a, b] = onde(ph[k].0, ph[k].2); o.p = V(a, ph[k].1, b); o.r.1 = t * 0.5 + k as f64; } } self.loin.avancer(m, dt, t, soir);
    }
    /* ── Une image ── */
    fn vivre(&mut self, dt: f64) {
        self.t += dt; let t = self.t; self.m.mettre(self.l.u[11], &[t]); if self.ecran == Ecran::Accueil { self.c.a += dt * 0.05; } if self.ecran == Ecran::Jeu { self.th += dt; if self.th > DUREES[self.h] { self.regler(self.h + 1, false); } if self.t_fete > 0. { self.t_fete -= dt; if self.t_fete <= 0. { self.faits.dire("complet", &[]); } } }
        if self.ecran == Ecran::Fete && self.de.un() < dt * 2.2 { let d = &mut self.de; let (a, r) = (d.un() * 6.3, d.un() * 9.); let q = [dessin::PLEIN, dessin::ETOILE, dessin::COEUR][((d.un() * 3.) as usize).min(2)]; let y = 6. + d.un() * 3.; self.vie.c.e().fx.gerbe_de(V(cos(a) * r, y, sin(a) * r), 26, &FETE, 4.5, q, Some(0.28), 7.); }
        { let mut e = self.vie.c.e(); e.va = self.v.a; e.debout = self.fen.0 < self.fen.1; } self.vie.avancer(dt); self.raconter();
        if self.l.k < 1. { self.l.k = (self.l.k + dt / 2.6).min(1.); self.eclairer(douce(0., 1., self.l.k)); } self.suivre(dt);
        { let mut e = self.vie.c.e(); let e = &mut *e; for (i, d) in std::mem::take(&mut e.portes) { e.vue.ouvrir(&mut self.m, &e.ile, i, d); } if e.vue.avancer(&mut self.m, &e.ile, dt, t) { self.ombre = self.ombre.max(1); } }
        self.animer(dt); { let mut e = self.vie.c.e(); e.fx.avancer(&mut self.m, self.l.points, dt); } self.peupler(dt); self.apercu(dt);
    }
    /// les animaux, là où leur vie les a menés
    fn peupler(&mut self, dt: f64) {
        let mut e = self.vie.c.e(); let e = &mut *e; let m = &mut self.m; let t = e.t; let mat = e.vue.mats[0]; let d = self.v.d; let n = if self.leger { [0, 1, 2, 3] } else { [2, 3, 4, 6] }[if d > 44. { 0 } else if d > 30. { 1 } else if d > 20. { 2 } else { 3 }];
        for (i, b) in self.betes.iter_mut().enumerate() {
            let x = &mut e.etres[i]; if std::mem::take(&mut x.neuf) { b.remettre(m, &mut self.de); b.ph = x.ph; } let vu = x.la && !x.cache; m[b.g].vu = vu; if !vu { continue; } let [a, c] = onde(x.x, x.z); let g = &mut m[b.g]; g.p = V(a, x.y, c); g.r = V(-x.pench, x.cap, 0.); b.couches(m, n); b.poser(m, dt, t, Tenue { geste: x.geste, vit: x.vit, regard: [x.regard, 0.] }, &mut self.de);
            for (k, (oui, f, y)) in [(x.ballon, self.f_ballon, b.hauteur / b.taille + 0.28), (x.bouee, self.f_bouee, 0.12)].into_iter().enumerate() { if oui && self.ballons[i][k].is_none() { let n = m.objet(f, mat, b.g); m[n].p.1 = y; m[n].ombre = k == 0; self.ballons[i][k] = Some(n); } if let Some(n) = self.ballons[i][k] { m[n].vu = oui; } }
        }
        let o = &mut m[self.barque]; match &e.visiteur { Some(v) => { (o.vu, o.p, o.r) = v.barque; } None => o.vu = false }
    }
    fn raconter(&mut self) {
        let (evts, bruits, gens) = { let mut e = self.vie.c.e(); (std::mem::take(&mut e.evts), std::mem::take(&mut e.bruits), e.gens.len()) }; for (n, a) in bruits { self.faits.dire_mot("bruit", &[n, HABITANTS[a].nom], &[]); }
        for x in evts { match x { Evt::Arrive(_) => self.dire("arrive"), Evt::Toc(a) => if self.c.d < 24. && !self.clavier { let [x, z] = self.e().place(a); if hypot(x - self.c.x, z - self.c.z) > 7. { self.centrer(x, z); } }, Evt::Bienvenue(a) => { self.faits.dire_mot("bienvenue", &[HABITANTS[a].nom], &[]); if gens >= 22 { self.t_fete = 4.2; } } Evt::Coeur(_) => {} } }
    }
    /* ── Aperçu : l'objet flotte au-dessus de la case, un liseré montre où il ira ── */
    fn cacher(&mut self) { self.vider_fantome(); self.fant.cle = None; self.m[self.anneau].vu = false; }
    fn vider_fantome(&mut self) { for n in self.m[self.fant.g].enfants.clone() { self.m.oter(n); } self.fant.vu = false; }
    fn tracer(&mut self, i: usize, y: f64) { let (cx, cz) = ((i % N) as f64 * 2. - N as f64 + 1., (i / N) as f64 * 2. - N as f64 + 1.); let p = self.m.forme_de(self.anneau).sommets("position"); for k in 0..=32 { let a = k as f64 / 32. * 2. * PI; let (c, s) = (cos(a), sin(a)); let n = pow(pow(c.abs(), 5.) + pow(s.abs(), 5.), -0.2); for (q, r) in [(0, 0.93), (1, 0.81)] { let [x, z] = onde(cx + c * n * r, cz + s * n * r); let o = (k * 2 + q) * 3; p[o] = x as f32; p[o + 1] = (y + 0.05) as f32; p[o + 2] = z as f32; } } }
    fn teinte_de(&self, i: usize) -> u8 { if let Some(t) = self.teinte { return t; } let e = self.e(); let c = &e.ile.c[i]; if c.k == self.el { return c.c; } if self.el == K::Maison { for d in 0..4 { if let Some(j) = e.ile.voisin(i, d) && e.ile.c[j].k == K::Maison && (i * 7 + self.pas) % 3 == 0 { return e.ile.c[j].c; } } } ((i * 5 + self.pas * 7 + i / N) % 6) as u8 }
    fn apercu(&mut self, dt: f64) {
        let traine = self.glisse.as_ref().is_some_and(|g| g.pris.is_some()); let peint = self.glisse.as_ref().is_some_and(|g| g.trait_.is_some()); let i = if self.ecran != Ecran::Jeu || self.lecture { None } else if self.clavier { self.cur } else if traine || self.pris.is_some() || !self.leger { self.survol } else { None };
        let Some(i) = i.filter(|_| self.glisse.is_none() || traine || peint) else { self.m[self.anneau].vu = false; self.m[self.fant.g].vu = false; return };
        let (c, porte, ok, k, n, t) = { let t0 = self.teinte_de(i); let e = self.e(); let c = e.ile.c[i]; let porte = self.pris.map(|p| e.ile.c[p]); let k = match (porte, self.outil) { (Some(p), _) => p.k, (_, Outil::Poser) => self.el, _ => K::Rien }; let n = porte.map_or(if k != K::Maison && c.k == k && k.max() > 0 && k != K::Rien { (c.n + 1).min(k.max()) } else { 1 }, |p| p.n); let t = porte.map_or(if k != K::Rien { t0 } else { 0 }, |p| p.c); let ok = porte.is_some() || match self.outil { Outil::Gomme => e.ile.sans(i).is_some(), Outil::Main => c.k != K::Rien, Outil::Poser => e.ile.apres(i, self.el, t).is_some() }; (c, porte.is_some(), ok, k, n, t) };
        let y = if c.h > 0 { ht(c.h) } else if c.k != K::Rien { base(&c) } else { 0.06 }; self.tracer(i, y); self.m[self.anneau].vu = true; let col = teinte(if self.outil == Outil::Gomme && !porte { "#ff8a8a" } else if ok { "#ffffff" } else { "#ffb8a0" }); let op = 0.62 + 0.3 * sin(self.t * 5.); for a in &self.m_anneau { self.m.regler(*a, "diffuse", &col); self.m.regler(*a, "opacity", &[op]); }
        let cle = (k, n, t, self.ici); if self.fant.cle != Some(cle) { self.vider_fantome(); self.fant.cle = Some(cle); if k != K::Rien { let mats = self.e().vue.mats; for (r, (g, gel, p, ry)) in maquette(k, n, t, self.ici).into_iter().enumerate() { if self.fant.formes.len() <= r { self.fant.formes.push([usize::MAX; 3]); } let q = g as usize; if self.fant.formes[r][q] == usize::MAX { self.fant.formes[r][q] = self.m.ajouter_forme(Forme::default()); } let f = self.fant.formes[r][q]; verser(&mut self.m.formes[f], &[&gel], g == Genre::Feuille); let o = self.m.objet(f, mats[q], self.fant.g); self.m[o].p = p; self.m[o].r.1 = ry; } self.fant.vu = true; self.fant.neuf = true; } }
        if self.fant.vu { let [cx, cz] = { let a = (i % N) as f64 * 2. - N as f64 + 1.; let b = (i / N) as f64 * 2. - N as f64 + 1.; onde(a, b) }; let haut = if k == K::Terre { y + 0.5 } else { y + if c.k == K::Maison { c.n as f64 * batir::HETAGE + if k == K::Maison { 0.55 } else { 1. } } else if !matches!(c.k, K::Rien | K::Chemin | K::Fleurs | K::Potager) { 1.5 } else { 0.55 } } + sin(self.t * 3.) * 0.07; let q = if std::mem::take(&mut self.fant.neuf) { 1. } else { mou(dt, 18.) }; let g = &mut self.m[self.fant.g]; g.p = g.p.vers(V(cx, haut, cz), q); g.taille(if k == K::Maison { 0.74 } else { 0.82 }); g.vu = ok && !peint; }
    }
    /* ── Agir sur une case ── */
    fn ici_(&self, i: usize) -> [f64; 2] { onde((i % N) as f64 * 2. - N as f64 + 1., (i / N) as f64 * 2. - N as f64 + 1.) }
    fn change(&mut self, l: &[usize], pose: Option<K>) { { let mut e = self.vie.c.e(); let e = &mut *e; e.vue.maj(&mut self.m, &e.ile, l, true); } self.ombre = 2; self.vie.change(l, pose); self.raconter(); self.faits.dire("change", &[]); }
    pub fn poser(&mut self, i: usize) -> bool {
        let t = self.teinte_de(i); let el = self.el; let (c0, ok) = { let mut e = self.e(); let c0 = e.ile.c[i]; (c0, e.ile.poser(i, el, t)) }; if !ok { self.dire("non"); self.e().vue.bondir(i, 0.3, 0., 0.); return false; } self.avant_neuf = None; self.change(&[i], Some(el)); let [x, z] = self.ici_(i); let fin = self.leger; let mut e = self.vie.c.e(); let e = &mut *e; let c = e.ile.c[i]; let y = base(&c); let neuf = c.k != c0.k || c.n != c0.n;
        match el {
            K::Terre => { e.vue.bondir(NN + i, 0.7, 0., 0.); e.fx.poussiere(V(x, ht(c.h), z), 1., 10, "#e8cfa0"); if c0.h == 0 { e.fx.gerbe(V(x, 0.2, z), 12, &ECUME, 2.6); } } K::Eau => { e.vue.bondir(NN + i, 0.5, 0., 0.); e.fx.gerbe(V(x, y + 0.1, z), 16, &["#e6faff", "#a8e8ff", "#ffffff"], 3.); }
            _ => { e.vue.bondir(i, 1., 0., if neuf && c0.k != el { 1. } else { 0. }); let yp = if c.k == K::Maison && c0.k == K::Maison { y + (c.n as f64 - 1.) * batir::HETAGE } else { y }; e.fx.poussiere(V(x, yp, z), 0.9, if fin { 10 } else { 16 }, "#fff4e2"); if matches!(el, K::Fleurs | K::Fruitier | K::Potager) { e.fx.gerbe_de(V(x, y + 0.6, z), 8, &plantes::FLEURS, 2.4, dessin::PETALE, Some(0.16), 2.); } if el == K::Bateau || matches!(el, K::Maison | K::Chemin) && e.ile.mouille(i) { e.fx.gerbe(V(x, 0.3, z), 12, &ECUME, 2.4); } }
        } self.faits.dire_mot("pose", &[el.nom()], &[c.n as f64]); self.pas += 1; true
    }
    pub fn enlever(&mut self, i: usize, muet: bool) -> bool { if !self.e().ile.enlever(i) { if !muet { self.dire("non"); } return false; } self.avant_neuf = None; self.change(&[i], None); let [x, z] = self.ici_(i); { let mut e = self.e(); let c = e.ile.c[i]; e.vue.bondir(if c.k != K::Rien { i } else { NN + i }, 0.5, 0., 0.); e.fx.poussiere(V(x, base(&c).max(0.1), z), 0.8, 12, "#fff4e2"); } self.dire("enleve"); true }
    fn bouger_objet(&mut self, a: usize, b: usize) -> bool { if !self.e().ile.deplacer(a, b) { return false; } self.avant_neuf = None; self.change(&[a, b], None); let [x, z] = self.ici_(b); let c = { let mut e = self.e(); e.vue.bondir(b, 1., 0., 1.); if e.ile.c[a].k != K::Rien { e.vue.bondir(a, 0.8, 0., 0.); } let c = e.ile.c[b]; e.fx.poussiere(V(x, base(&c), z), 0.9, 14, "#fff4e2"); c }; self.faits.dire_mot("pose", &[c.k.nom()], &[c.n as f64]); true }
    pub fn annuler(&mut self) { if let Some(t) = self.avant_neuf.take() { if let Some(i) = Ile::lire(&t, self.ici) { self.montrer_ile(i, false); self.dire("annule"); self.faits.dire("change", &[]); } return; } let l = self.e().ile.annuler(); let Some(l) = l else { self.dire("non"); return }; self.change(&l, None); { let mut e = self.e(); for i in &l { e.vue.bondir(*i, 0.5, 0., 0.); e.vue.bondir(NN + i, 0.25, 0., 0.); } } self.dire("annule"); }
    pub fn annulable(&self) -> bool { self.avant_neuf.is_some() || self.e().ile.annulable() }
    /// ce qu'on tient : un élément et sa couleur (aucune : mélangées), la gomme ou la main
    pub fn prendre(&mut self, el: K, outil: Outil, t: Option<u8>) { if self.outil != outil || self.el != el { self.pris = None; } self.el = el; self.outil = outil; self.teinte = t; self.fant.cle = None; }
    /* ── Souris et doigts ── */
    fn toucher(&self, px: f64, py: f64) -> Option<usize> { let (mut m, mut best) = (None, 1e9); let e = self.e(); let v = e.visiteur.as_ref().map(|v| v.id).filter(|v| !e.etres[*v].arrive && !e.gens.contains(v)); for a in e.gens.iter().copied().chain(v) { let x = &e.etres[a]; if x.cache { continue; } let [p, q] = e.place(a); let s = self.ecran_de(p, x.y + x.hauteur * 0.5, q); let h = self.ecran_de(p, x.y + x.hauteur, q)[1]; let r = ((s[1] - h).abs() * 1.25).max(if self.leger { 24. } else { 16. }); let d = hypot(px - s[0], py - s[1]); if s[2] < 1. && d < r && d < best { best = d; m = Some(a); } } m }
    /// `bouton` : celui de la souris ; `maj` : la touche majuscule
    pub fn appuyer(&mut self, id: i32, x: f64, y: f64, bouton: i32, maj: bool) {
        if self.ecran != Ecran::Jeu { return; } self.poser_doigt(id, x, y); self.clavier = false; if self.doigts.len() == 2 { self.lever(true); self.deux = Some(self.pince()); return; } if self.doigts.len() > 2 { return; } let i = self.viser(x, y); self.survol = i; let bete = if bouton == 0 { self.toucher(x, y) } else { None }; let mut g = Glisse { id, p: [x, y], p0: [x, y], i, tour: bouton == 2 || bouton == 1, pan: bouton == 1 || maj, loin: false, bete, pris: None, trait_: None };
        if !g.tour && !g.pan && bete.is_none() && self.outil == Outil::Main && self.pris.is_none() && let Some(i) = i.filter(|i| self.e().ile.c[*i].k != K::Rien) { g.pris = Some(i); self.pris = Some(i); self.fant.cle = None; self.dire("prend"); self.e().vue.bondir(i, 0.5, 0., 0.); } self.glisse = Some(g);
    }
    /// un doigt posé sur une bulle de la page compte pour pincer et tourner
    pub fn poser_doigt(&mut self, id: i32, x: f64, y: f64) { match self.doigts.iter_mut().find(|d| d.0 == id) { Some(d) => d.1 = [x, y], None => self.doigts.push((id, [x, y])) } } pub fn combien_de_doigts(&self) -> usize { self.doigts.len() }
    fn pince(&self) -> [f64; 4] { let (a, b) = (self.doigts[0].1, self.doigts[1].1); [hypot(a[0] - b[0], a[1] - b[1]), atan2(a[1] - b[1], a[0] - b[0]), (a[0] + b[0]) / 2., (a[1] + b[1]) / 2.] }
    pub fn bouger(&mut self, id: i32, x: f64, y: f64, souris: bool, remue: bool) {
        if let Some(d) = self.doigts.iter_mut().find(|d| d.0 == id) { d.1 = [x, y]; } if let Some(v) = self.deux && self.doigts.len() >= 2 { let n = self.pince(); self.zoomer(v[0] / n[0].max(20.)); self.c.a += vie::ecart(n[1], v[1]); self.panner(n[2] - v[2], n[3] - v[3]); self.deux = Some(n); return; }
        let Some(mut g) = self.glisse.take() else { if souris && self.ecran == Ecran::Jeu { if remue { self.clavier = false; } self.survol = self.viser(x, y); } return }; if g.id != id { self.glisse = Some(g); return; } let (dx, dy) = (x - g.p[0], y - g.p[1]); g.p = [x, y];
        if !g.loin && hypot(x - g.p0[0], y - g.p0[1]) > if souris { 6. } else { 11. } { g.loin = true; if !g.tour && !g.pan && g.pris.is_none() && g.bete.is_none() && let Some(i) = g.i && (self.outil == Outil::Poser && self.el.trait_() || self.outil == Outil::Gomme) { let r = { let mut e = self.e(); e.ile.debut(); e.ile.c[i] }; let mut t = Trait { r, vus: vec![false; NN], der: i }; self.peindre(&mut t, i); g.trait_ = Some(t); } }
        if g.pris.is_some() { self.survol = self.viser(x, y); } else if g.loin { if let Some(t) = &mut g.trait_ { let v = self.viser(x, y); self.survol = v; if let Some(v) = v { self.relier(t, v); } } else if g.pan { self.panner(dx, dy); } else { self.c.a -= dx * 0.0062; self.c.e = (self.c.e + dy * 0.0042).clamp(0.2, 1.35); } } self.glisse = Some(g);
    }
    /// un doigt rapide saute des cases : on les remplit
    fn relier(&mut self, t: &mut Trait, v: usize) { let (mut x, mut z) = ((t.der % N) as i32, (t.der / N) as i32); let (bx, bz) = ((v % N) as i32, (v / N) as i32); let mut k = 0; while (x != bx || z != bz) && k < 24 { k += 1; if (bx - x).abs() > (bz - z).abs() { x += (bx - x).signum(); } else { z += (bz - z).signum(); } self.peindre(t, z as usize * N + x as usize); } }
    fn peindre(&mut self, t: &mut Trait, i: usize) { t.der = i; if std::mem::replace(&mut t.vus[i], true) { return; } let r = t.r; let c = self.e().ile.c[i]; if self.outil == Outil::Gomme { if c.k == r.k && (r.k != K::Rien || c.h == r.h && c.s == r.s) && self.e().ile.sans(i).is_some() { self.enlever(i, true); } return; } let el = self.el; if match el { K::Terre => c.h != r.h || c.s != r.s, K::Eau => c.h != r.h, _ => c.k != K::Rien && c.k != el && c.k.max() > 0 } { return; } let q = self.teinte_de(i); let ok = self.e().ile.apres(i, el, q).is_some(); if ok { self.poser(i); } }
    fn lever(&mut self, annule: bool) {
        let Some(g) = self.glisse.take() else { return }; if g.trait_.is_some() { self.e().ile.fin(); self.faits.dire("outils", &[]); return; } if annule { if g.pris.is_some() { self.pris = None; } return; } if let Some(p) = g.pris { let v = self.viser(g.p[0], g.p[1]); if g.loin || v != Some(p) { if let Some(v) = v { self.bouger_objet(p, v); } self.pris = None; } self.fant.cle = None; return; } if g.loin || g.tour || g.pan { return; } if let Some(a) = g.bete { self.caresser(a); return; }
        if self.outil == Outil::Main { if let (Some(p), Some(i)) = (self.pris, g.i) { self.bouger_objet(p, i); self.pris = None; self.fant.cle = None; } return; } let e = self.e().toc.map(|q| q.e); if e.is_some() && g.i == e && self.outil != Outil::Gomme { self.vie.ouvrir_porte(); return; } let Some(i) = g.i else { return }; if self.outil == Outil::Gomme { self.enlever(i, false); } else { self.poser(i); }
    }
    pub fn lacher(&mut self, id: i32, annule: bool, souris: bool) { self.doigts.retain(|d| d.0 != id); if self.deux.is_some() { if self.doigts.len() < 2 { self.deux = None; } return; } if self.glisse.as_ref().is_some_and(|g| g.id == id) { self.lever(annule); } if !souris && self.pris.is_none() { self.survol = None; } }
    /// la souris est sortie de l'image
    pub fn sortir(&mut self) { if self.glisse.is_none() { self.survol = None; } } pub fn molette(&mut self, dy: f64, pince: bool) { if self.ecran == Ecran::Jeu { self.zoomer(exp(dy.clamp(-120., 120.) * if pince { 0.012 } else { 0.0016 })); } }
    /* ── Clavier ── */
    pub fn curseur(&mut self, dx: f64, dz: f64) { if !self.clavier || self.cur.is_none() { self.clavier = true; if self.cur.is_none() { self.cur = Some(5 * N + 5); } self.survol = None; return; } let q = formes::arrondi(self.c.a / (PI / 2.)) * PI / 2.; let (c, s) = (formes::arrondi(cos(q)), formes::arrondi(sin(q))); let i = self.cur.unwrap(); let b = N as f64 - 1.; let x = ((i % N) as f64 + dx * c + dz * s).clamp(0., b); let z = ((i / N) as f64 - dx * s + dz * c).clamp(0., b); let i = z as usize * N + x as usize; self.cur = Some(i); if self.c.d < 30. { let [a, b] = self.ici_(i); self.centrer(a, b); } self.dire("touche"); }
    /// Espace : agit sur la case du curseur
    pub fn valider(&mut self) { let Some(i) = self.cur.filter(|_| self.clavier) else { return self.curseur(0., 0.) }; if let Some(p) = self.pris.take() { if p != i { self.bouger_objet(p, i); } self.fant.cle = None; } else { match self.outil { Outil::Main => { self.porter(); } Outil::Gomme => { self.enlever(i, false); } Outil::Poser => { self.poser(i); } } } }
    fn porter(&mut self) { let i = self.cur.unwrap(); if self.e().ile.c[i].k != K::Rien { self.pris = Some(i); self.fant.cle = None; self.dire("prend"); } else { self.dire("non"); } }
    /// efface sous le curseur ; faux si le clavier ne sert pas
    pub fn effacer_ici(&mut self) -> bool { let Some(i) = self.cur.filter(|_| self.clavier) else { return false }; self.enlever(i, false); true }
    /// prend sous le curseur, ou repose ; faux s'il n'y a rien à faire
    pub fn porter_ici(&mut self) -> bool { if self.relacher() { return true; } let ok = self.clavier && self.cur.is_some_and(|i| self.e().ile.c[i].k != K::Rien); if ok { self.porter(); } ok }
    pub fn relacher(&mut self) -> bool { let r = self.pris.take().is_some(); if r { self.fant.cle = None; } r }
    /* ── Les habitants ── */
    fn caresser(&mut self, a: usize) { self.vie.caresser(a); self.raconter(); } pub fn ouvrir_porte(&mut self) -> bool { self.vie.ouvrir_porte() }
    /// va voir un habitant, choisi dans le carnet
    pub fn voir(&mut self, a: usize) { let (p, cache) = { let e = self.e(); if !e.gens.contains(&a) { return; } let cache = e.etres[a].cache; let l = e.ile.gens.iter().find(|g| g.id == a).map_or(-1, |g| g.l); (if cache && l >= 0 { self.ici_(l as usize) } else { e.place(a) }, cache) }; self.centrer(p[0], p[1]); self.c.d = 17.; if !cache { self.caresser(a); } }
    /// le robot des essais : une pose de plus vers le prochain habitant
    pub fn construire(&mut self) -> bool { let q = robot::suivant(&self.e().ile); let Some((i, k)) = q else { return false }; let garde = (self.el, self.outil); self.el = k; self.outil = Outil::Poser; let ok = self.poser(i); (self.el, self.outil) = garde; ok }
    fn mot(q: &Manque) -> &'static str { if q.logis && q.k == K::Terre { "terrier" } else { q.k.nom() } }
    /// ce que veut un animal, en JSON : [["maison", 2, 1], …], combien il en faut, combien il y en a
    fn souhaits(l: &[Manque]) -> serde_json::Value { l.iter().map(|q| serde_json::json!([Self::mot(q), q.n, q.a])).collect() }
    /// les bulles à montrer : [genre, animal, x, y, visible, ce qu'il veut]
    pub fn bulles(&self) -> String {
        let e = self.e(); let mut l = vec![]; let mut un = |g: &str, a: usize, h: f64, v: serde_json::Value| { let [x, z] = e.place(a); let q = &e.etres[a]; let s = self.ecran_de(x, q.y + q.hauteur + h, z); l.push(serde_json::json!([g, HABITANTS[a].nom, s[0], s[1], s[2] < 1., v])); };
        if let Some(v) = &e.visiteur && v.part == 0. && !e.etres[v.id].arrive && v.t > 1.2 && !v.manque.is_empty() { un("veut", v.id, 0.35, Self::souhaits(&v.manque)); } if let Some(q) = e.toc { un("toc", q.a, 0.3, serde_json::Value::Null); } if let Some(v) = &e.envie && !e.etres[v.a].cache && !e.etres[v.a].arrive { un("envie", v.a, 0.25, v.k.nom().into()); } serde_json::Value::Array(l).to_string()
    }
    /// le carnet : pour chaque animal de cette île, [nom, déjà là, ce qui lui manque]
    pub fn carnet(&self) -> String { let e = self.e(); let s = e.ile.compter(); habitants_de(self.ici).map(|h| { let la = e.ile.ici(h); serde_json::json!([HABITANTS[h].nom, la, if la { serde_json::json!([]) } else { Self::souhaits(&e.ile.manque(h, &s)) }]) }).collect::<serde_json::Value>().to_string() }
    pub fn ecrire(&self) -> String { self.e().ile.ecrire() }
}
fn l_k(net: bool) -> f64 { if net { 1. } else { 0. } }
impl Regles for Partie {
    /// `touches` : tourner 1 et 2, approcher 4, éloigner 8
    fn avancer(&mut self, dt: f64, touches: u32, aspect: f64) {
        let dt = if dt.is_finite() { dt.clamp(0., 0.05) } else { 0. }; if self.ecran == Ecran::Pause { return; } if (self.fen.0 / self.fen.1 - aspect).abs() > 0.02 && cfg!(not(target_arch = "wasm32")) { let h = self.fen.1; self.fenetre(h * aspect, h); }
        if self.ecran == Ecran::Jeu { if touches & 1 > 0 { self.c.a += dt * 1.7; } if touches & 2 > 0 { self.c.a -= dt * 1.7; } if touches & 4 > 0 { self.zoomer(1. - dt * 1.3); } if touches & 8 > 0 { self.zoomer(1. + dt * 1.3); } } self.vivre(dt);
    }
    fn monde(&mut self) -> &mut Monde { &mut self.m }
    fn image(&self) -> Image { let k = &self.l.ici; let d = self.v.d; let n = d + if self.debout() { 17. } else { 13. }; let mut i = Image::simple(self.scene, self.cam, [n, n + 16., d + 70.], 3.4, k.eclat * 0.8, k.sat * 0.95, k.expo); i.ombre = k.ombre; i.temps = self.t; i }
    fn ombres(&mut self) -> bool { self.image += 1; if self.ombre > 0 { self.ombre -= 1; return true; } self.image % 2 == 0 }
    fn faits(&mut self) -> String { self.faits.json() }
    /// habitants, île, moment, peut-on annuler, écran, case du curseur, visiteur (son rang) ou −1, on frappe, habitants en tout sur l'île
    fn tableau(&self) -> Vec<f64> { let e = self.e(); vec![e.gens.len() as f64, self.ici as usize as f64, self.h as f64, (self.avant_neuf.is_some() || e.ile.annulable()) as u8 as f64, self.ecran as usize as f64, self.cur.map_or(-1., |c| c as f64), e.visiteur.as_ref().map_or(-1., |v| v.id as f64), e.toc.is_some() as u8 as f64] }
}
