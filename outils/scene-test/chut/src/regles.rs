//! Ce qui se passe pendant une nuit : le chat, le chien, les robots, les perroquets, le bruit. Rien d'affiché : ce que l'écran doit montrer d'un coup (signes, ondes, éclats, sons) est raconté dans `evts`.
use crate::nuits::*; use libm::{atan2, cos, exp, hypot, pow, sin}; use std::f64::consts::PI; use vivant::De;
/* ── Réglages faciles à retoucher ── */
pub const VIES: i32 = 3; const PAS_LOUP: f64 = 2.1; const TROT: f64 = 4.5; const CALME: f64 = 0.17; // vitesses, baisse du bruit par seconde
/// durée, vitesse et hauteur d'un bond
const BOND: (f64, f64, f64) = (0.5, 5.7, 1.);
fn fort(quoi: &str) -> f64 { match quoi { "parquet" => 0.052, "carreau" => 0.032, "latte" => 0.3, "balle" => 0.28, "canard" => 0.32, "souris" => 0.28, "xylo" => 0.36, "assiettes" => 0.55, _ => 0. } }
/// demi-angle et portée des faisceaux : chien, robot, perroquet
pub const VUES: [(f64, f64); 3] = [(0.46, 4.8), (0.42, 4.3), (0.3, 6.6)]; const CHIEN: usize = 0; const ROBOT: usize = 1; const PERROQUET: usize = 2;
pub fn ecart(a: f64, b: f64) -> f64 { let d = (b - a) % (2. * PI); if d > PI { d - 2. * PI } else if d < -PI { d + 2. * PI } else { d } }
pub fn vers(a: P2, b: P2) -> f64 { atan2(b.0 - a.0, b.1 - a.1) } pub(crate) fn part(v: f64) -> f64 { borne(v, 0., 1.) } fn k(dt: f64, v: f64) -> f64 { 1. - exp(-dt * v) }
fn tourner(a: &mut f64, but: f64, v: f64, dt: f64) -> f64 { let d = ecart(*a, but); *a += if d.abs() < v * dt { d } else { d.signum() * v * dt }; d.abs() }

pub enum Evt { Son(&'static str, Option<&'static str>, Vec<f64>), Mot(&'static str, i32), Onde(P2, f64, &'static str, f64), Eclats([f64; 3], usize, &'static [&'static str], Gerbe), Signe(usize, [f64; 3], Vol), Mange, Nuit, Fin, Lacher }
#[derive(Clone, Copy)] pub struct Gerbe { pub f: f64, pub s: f64, pub g: f64, pub d: f64 } pub const GERBE: Gerbe = Gerbe { f: 1., s: 0.05, g: 7., d: 0.7 };
#[derive(Clone, Copy)] pub struct Vol { pub taille: f64, pub vx: f64, pub vy: f64, pub duree: f64, pub zig: f64 } pub const VOL: Vol = Vol { taille: 0.55, vx: 0., vy: 0.8, duree: 1.4, zig: 0. };
/// les signes, dans l'ordre du relevé
pub const GARE: usize = 0; const VU: usize = 1; const QUOI: usize = 2; const COEUR: usize = 3; const COEUR_OR: usize = 4; const ETOILE: usize = 5; const COUAC: usize = 6; pub const DODO: usize = 7;

#[derive(Clone, Copy, PartialEq, Debug)] pub enum Corps { Sol, Saut, Boite, Pris }
/// une cachette : un carton, ou le panier
#[derive(Clone, Copy, Debug)] pub struct Boite { pub q: P2, pub panier: bool }
#[derive(Clone, Debug)] pub struct Chat { pub q: P2, pub y: f64, pub a: f64, pub v: f64, pub vit: f64, pub vir: f64, pub etat: Corps, pub t: f64, pub peur: f64, pub repos: f64, pub pose: f64, pub boite: Option<Boite>, vx: f64, vz: f64, duree: f64, h: f64, de: (P2, f64), lache: bool, dpas: f64, elan: f64, cd: f64, tampon: f64, fort: bool }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Gueule { Dort, Leve, Chasse, Cherche, Retour }
/// ce que les gardiens ont en commun : place, chemin, regard. `voir` : force du faisceau, `ouvert` : sa largeur
#[derive(Clone, Debug, Default)] pub struct Garde { pub q: P2, pub a: f64, pub v: f64, pub vu: f64, pub voir: f64, pub ouvert: f64, ch: Vec<P2>, tp: f64, t: f64, cible: P2 }
#[derive(Clone, Debug)] pub struct Chien { pub g: Garde, pub etat: Gueule, pub eveil: f64, pub oeil: f64, pub reg: f64, pub su: f64, perdu: f64, ent: bool }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Tour { Ronde, Enquete, Tourne, Chasse }
#[derive(Clone, Debug)] pub struct Robot { pub g: Garde, pub etat: Tour, i: usize, arret: f64, sir: f64, bosse: f64 }
#[derive(Clone, Debug)] pub struct Oiseau { pub g: Garde, pub a0: f64, pub crie: f64, ph: f64, sil: f64 }
#[derive(Clone, Debug)] pub struct Truc { pub q: P2, pub genre: &'static str, pub a: f64, pub vx: f64, pub vz: f64, pub t: f64, pub s: f64, pub casse: bool, pub roule: f64, /// il roule encore : sa hauteur
    pub haut: f64 }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Prise { Chien, Robot(usize), Gagne }
#[derive(Clone, Copy, PartialEq, Debug)] enum Suite { Nuit, Placer, Fin }

pub struct Partie { pub demo: bool, pub m: Plan, pub n: usize, pub t: f64, pub score: i32, pub vies: i32, pub pris: usize, pub mange: Vec<bool>, pub bruit: f64, pub alarme: f64, pub vu: f64, pub danger: f64, pub lattes: Vec<(f64, bool)>, pub trucs: Vec<Truc>, pub cartons: Vec<f64>, pub c: Chat, pub ch: Chien, pub ro: Vec<Robot>, pub pe: Vec<Oiseau>, /// la scène en cours et son âge
    pub scene: Option<(Prise, f64)>, /// le rideau : âge, s'ouvre ; et ce qui suit quand il s'est fermé
    pub rideau: Option<(f64, bool)>, suite: Suite, pub evts: Vec<Evt>, /// flèches (gauche 1, droite 2, haut 4, bas 8) et joystick
    pub touches: u32, pub manette: P2, pub finie: bool, /// combien de lattes et de jouets ont fait du bruit
    pub betises: usize, calme: f64, propre: bool, de: De, robot: (u32, u32, Vec<P2>, i64) }

fn chat(q: P2, a: f64) -> Chat { Chat { q, y: 0., a, v: 0., vit: 0., vir: 0., etat: Corps::Sol, t: 0., peur: 0., repos: 0., pose: 0., boite: None, vx: 0., vz: 0., duree: 1., h: 0., de: (q, 0.), lache: true, dpas: 0., elan: 0., cd: 0., tampon: 0., fort: false } }
impl Partie {
    pub fn nouvelle(n: usize, graine: i64, de: De) -> Partie { let mut p = Partie::vide(nuit(n, graine), n, false, de); p.placer(); p.rideau = Some((0., true)); p }
    /// l'accueil : le chat devant le bocal, le chien qui dort
    pub fn vitrine(m: Plan, de: De) -> Partie { let mut p = Partie::vide(m, 0, true, de); p.c = chat((4.5, 4.2), -0.12); p }
    fn vide(m: Plan, n: usize, demo: bool, de: De) -> Partie {
        let garde = |q: P2, a: f64| Garde { q, a, ouvert: 1., ..Default::default() }; let ch = Chien { g: garde(m.chien.o.c(), m.chien.a), etat: Gueule::Dort, eveil: 0., oeil: 0., reg: 0., su: 0., perdu: 0., ent: false };
        let ro = m.robots.iter().map(|p| Robot { g: garde(p[0], vers(p[0], p[1])), etat: Tour::Ronde, i: 1, arret: 0., sir: 0., bosse: 0. }).collect(); let pe = m.perroquets.iter().map(|p| Oiseau { g: garde(p.o.c(), p.a), a0: p.a, crie: 0., ph: p.phase, sil: 0. }).collect();
        let trucs = m.jouets.iter().map(|j| Truc { q: (j.x, j.z), genre: j.genre, a: j.a, vx: 0., vz: 0., t: 9., s: 0., casse: false, roule: 0., haut: 0.02 }).collect();
        Partie { demo, n, t: 0., score: 0, vies: VIES, pris: 0, mange: vec![false; m.biscuits.len()], bruit: 0., alarme: 0., vu: 0., danger: 0., lattes: vec![(0., false); m.lattes.len()], trucs, cartons: vec![0.; m.cartons.len()], c: chat(m.panier.c(), 0.), ch, ro, pe, m, scene: None, rideau: None, suite: Suite::Nuit, evts: vec![], touches: 0, manette: (0., 0.), finie: false, betises: 0, calme: 0., propre: true, de, robot: (0, 0, vec![], -1) }
    }
    /// tout le monde à sa place : début de nuit, ou après s'être fait prendre
    pub fn placer(&mut self) {
        self.bruit = 0.; self.calme = 0.; self.alarme = 0.; self.scene = None; self.vu = 0.; self.danger = 0.; self.evts.push(Evt::Lacher); let m = &self.m; let q = m.panier.c(); self.c = Chat { etat: Corps::Boite, t: 1., boite: Some(Boite { q, panier: true }), ..chat(q, if q.0 > m.l / 2. { -0.6 } else { 0.6 }) };
        let d = &mut self.ch; d.g = Garde { q: m.chien.o.c(), a: m.chien.a, t: self.de.entre(4., 7.), ouvert: 1., ..Default::default() }; d.etat = Gueule::Dort; (d.eveil, d.oeil, d.reg, d.su, d.perdu) = (0., 0., 0., 0., 0.);
        for (r, p) in self.ro.iter_mut().zip(&m.robots) { r.g = Garde { q: p[0], a: vers(p[0], p[1]), ouvert: 1., ..Default::default() }; r.i = 1; r.etat = Tour::Ronde; r.sir = 0.; } for r in &mut self.pe { r.g.vu = 0.; r.crie = 0.; r.g.a = r.a0; r.sil = 0.; }
    }
    /// la nuit suivante ; les vies et le score restent
    fn suivante(&mut self) { let g = (self.de.un() * 1e9) as i64; let de = De::nouveau((self.de.un() * 1e12) as u64); let n = Partie { score: self.score, vies: self.vies, t: self.t, evts: std::mem::take(&mut self.evts), touches: self.touches, manette: self.manette, betises: self.betises, ..Partie::nouvelle(self.n + 1, g, de) }; *self = n; self.evts.push(Evt::Lacher); self.evts.push(Evt::Nuit); }

    /* ── Bruit ── */
    fn son(&mut self, nom: &'static str) { self.evts.push(Evt::Son(nom, None, vec![])); } fn son1(&mut self, nom: &'static str, v: f64) { self.evts.push(Evt::Son(nom, None, vec![v])); }
    fn faire(&mut self, q: f64, ou: P2, visible: f64) { if q == 0. { return; } self.bruit = (self.bruit + q).min(1.); if q > 0.08 { self.calme = 0.3; } if visible > 0.03 { self.evts.push(Evt::Onde(ou, 0.5 + visible * 6., if q > 0.4 { "#ff5a8c" } else if q > 0.2 { "#ffb347" } else if q > 0.08 { "#ffe27a" } else { "#7fd8ff" }, (0.35 + visible).min(0.9))); } self.gronder(); }
    fn gronder(&mut self) { if self.bruit >= 1. && self.alarme == 0. { self.alarme = 3.2; self.son("alarme"); for r in &mut self.ro { if r.etat == Tour::Ronde { r.etat = Tour::Enquete; r.g.cible = self.c.q; r.g.t = 6.; } } if self.ch.etat == Gueule::Dort { self.reveiller(); } } }
    pub fn cache(&self) -> bool { self.c.etat == Corps::Boite && self.c.t > 0.16 }
    fn vu_par(&self, q: P2, a: f64, (demi, portee): (f64, f64)) -> bool { let c = self.c.q; let d = dist(q, c); !self.cache() && self.c.etat != Corps::Pris && d < portee + 0.15 && (d < 0.5 || ecart(a, vers(q, c)).abs() < demi + 0.12 / d) && voit(&self.m.opaques, q, c) }

    /* ── Le chat ── */
    /// direction, force de 0 à 1, au doigt
    fn entree(&self) -> (f64, f64, f64, bool) { let b = |k: u32| (self.touches >> k & 1) as f64; let (x, z) = (b(1) - b(0), b(3) - b(2)); let (mx, mz) = self.manette; let s = hypot(mx, mz); if x == 0. && z == 0. && s > 0.14 { return (mx / s, mz / s, part((s - 0.14) / 0.72), true); } let l = hypot(x, z); if l == 0. { (0., 0., 0., false) } else { (x / l, z / l, 1., false) } }
    pub fn bondir(&mut self) { if self.demo || self.scene.is_some() || self.rideau.is_some_and(|r| !r.1) { return; } match self.c.etat { Corps::Saut => { self.c.tampon = 0.16; return; } Corps::Pris => return, _ => {} } let i = self.entree(); if i.2 > 0. { self.c.a = atan2(i.0, i.1); } self.decoller(BOND.1, BOND.0, BOND.2); self.son("saut"); }
    fn decoller(&mut self, v: f64, t: f64, h: f64) { if self.c.etat == Corps::Boite { self.c.de.1 = self.c.y; self.c.cd = 0.5; if let Some(b) = self.c.boite.filter(|b| !b.panier) { self.son("carton"); self.secouer(b.q); } } else { self.c.de.1 = 0.; } let c = &mut self.c; c.etat = Corps::Saut; c.t = 0.; c.duree = t; c.h = h; c.vx = sin(c.a) * v; c.vz = cos(c.a) * v; c.boite = None; }
    fn secouer(&mut self, q: P2) { for (s, b) in self.cartons.iter_mut().zip(&self.m.cartons) { if b.o.c() == q { *s = 1.; } } }
    fn entrer(&mut self, b: Boite) { let c = &mut self.c; c.de = (c.q, c.y); c.etat = Corps::Boite; c.boite = Some(b); c.t = 0.; c.lache = false; c.v = 0.; if b.panier { self.evts.push(Evt::Son("pose", Some("tapis"), vec![])); } else { self.son("carton"); } if b.panier && self.pris == self.mange.len() { self.gagner(); } }
    fn gagner(&mut self) { self.scene = Some((Prise::Gagne, 0.)); self.son("ronron"); if self.propre && self.vies < VIES { self.vies += 1; } self.evts.push(Evt::Mot(if self.n % 2 == 1 { "Miam !" } else { "Ni vu, ni connu !" }, 0)); let q = self.c.q; for i in 0..6 { let u = i as f64; let (x, vx) = (self.de.entre(-0.5, 0.5), self.de.entre(-0.5, 0.5)); self.evts.push(Evt::Signe([COEUR, COEUR_OR][i % 2], [q.0 + x, 1. + u * 0.14, q.1], Vol { vx, duree: 1.6 + u * 0.1, taille: 0.5, ..VOL })); } self.evts.push(Evt::Eclats([q.0, 0.8, q.1], 26, &["#ffd257", "#ff8fc0", "#7fe3ff"], Gerbe { f: 1.3, ..GERBE })); }
    fn glisser(&mut self) { pousser(self.m.solides.iter(), &mut self.c.q, RC); }
    fn maj_chat(&mut self, dt: f64) {
        let i = self.entree(); let (ix, iz, ik, doigt) = i; let calme = self.scene.is_none(); let mut vit = 0.; self.c.cd = (self.c.cd - dt).max(0.); self.c.tampon -= dt;
        match self.c.etat {
            Corps::Boite => { let c = &mut self.c; c.t += dt / 0.24; let u = c.t.min(1.); let b = c.boite.unwrap(); if u < 1. { let ((x, z), y) = c.de; c.q = (x + (b.q.0 - x) * u, z + (b.q.1 - z) * u); c.y = y * (1. - u) + sin(u * PI) * 0.55; } else { c.q = b.q; c.y = 0.; } if ik == 0. || c.t > 2.6 { c.lache = true; } if c.lache && ik > 0.25 && u >= 1. && calme { c.a = atan2(ix, iz); self.decoller(if b.panier { 3.6 } else { 4.2 }, 0.36, 0.5); } }
            Corps::Saut => { let c = &mut self.c; c.t += dt / c.duree; let u = c.t.min(1.); if ik > 0. { let v = hypot(c.vx, c.vz); let a = atan2(c.vx, c.vz); let b = a + ecart(a, atan2(ix, iz)) * k(dt, 3.2); c.vx = sin(b) * v; c.vz = cos(b) * v; c.a = b; } c.q.0 += c.vx * dt; c.q.1 += c.vz * dt; self.glisser(); let c = &mut self.c; c.y = 4. * c.h * u * (1. - u) + c.de.1 * (1. - u); if u >= 1. { self.atterrir(); } }
            Corps::Sol => {
                // au clavier, un petit appui fait marcher à pas de loup ; en gardant la touche, le chat se met à trotter
                let c = &mut self.c; c.elan = if ik > 0. { (c.elan + dt / 0.42).min(1.) } else { 0. }; let but = if ik == 0. { 0. } else if doigt { if ik < 0.62 { PAS_LOUP * (0.45 + 0.55 * ik / 0.62) } else { PAS_LOUP + (TROT - PAS_LOUP) * part((ik - 0.62) / 0.3) } } else { PAS_LOUP + (TROT - PAS_LOUP) * part((c.elan - 0.5) * 2.) }; c.v += (but - c.v) * k(dt, if but > 0. { 16. } else { 22. }); if ik > 0. { let a = c.a; c.a += ecart(c.a, atan2(ix, iz)) * k(dt, 15.); c.vir = if dt > 0. { ecart(a, c.a) / dt } else { 0. }; } else { c.vir = 0.; }
                let av = c.q; let (dx, dz) = if ik > 0. { (ix, iz) } else { (sin(c.a), cos(c.a)) }; c.q.0 += dx * c.v * dt; c.q.1 += dz * c.v * dt; self.glisser(); let c = &mut self.c; let f = dist(c.q, av); vit = if dt > 0. { f / dt } else { 0. }; c.dpas += f; c.y = 0.;
                if c.dpas > 0.52 { c.dpas = 0.; let q = c.q; let s = self.m.sol(q.0, q.1); let e = part((vit - 2.4) / 1.8); self.evts.push(Evt::Son("pas", Some(s), vec![e])); if e > 0.05 { self.faire(fort(s) * e, q, fort(s) * e * 1.6); } if e > 0.5 && s == "tapis" { self.evts.push(Evt::Eclats([q.0, 0.08, q.1], 1, &["#fff3e0"], Gerbe { s: 0.03, f: 0.3, g: 1., d: 0.7 })); } }
                let (q, a, cd) = (self.c.q, self.c.a, self.c.cd); if cd == 0. && ik > 0. { let b = self.m.cartons.iter().map(|b| b.o.c()).find(|&b| dist(b, q) < 0.74 && ecart(a, vers(q, b)).abs() < 1.2); if let Some(q) = b { self.entrer(Boite { q, panier: false }); } else if dist(self.m.panier.c(), q) < 0.72 { self.entrer(Boite { q: self.m.panier.c(), panier: true }); } }
            }
            Corps::Pris => {}
        }
        let c = &mut self.c; c.vit = vit; c.repos = if vit > 0.1 || c.etat != Corps::Sol { 0. } else { c.repos + dt }; if self.scene.is_some() { return; } let q = self.c.q;
        for i in 0..self.mange.len() { if !self.mange[i] && dist(self.m.biscuits[i], q) < 0.62 && self.c.y < 0.9 { self.prendre(i); } }
        let bas = self.c.etat == Corps::Sol; for i in 0..self.lattes.len() { let d = bas && dans(&self.m.lattes[i].o, q.0, q.1, -0.02); if d && !self.lattes[i].1 { self.lattes[i].0 = 1.; let e = if vit > 2.6 || self.c.fort { 1. } else { 0.5 }; self.son1("grince", e); self.betises += 1; self.faire(fort("latte") * e, q, fort("latte") * e); } self.lattes[i].1 = d; } self.c.fort = false;
        for i in 0..self.trucs.len() { let j = &self.trucs[i]; if j.t > 0.55 && self.c.y < 0.3 && self.c.etat != Corps::Boite && dist(j.q, self.c.q) < if j.genre == "xylo" { 0.55 } else { 0.5 } { self.toucher(i, vit); } }
    }
    fn atterrir(&mut self) {
        let c = &mut self.c; c.y = 0.; c.etat = Corps::Sol; c.v = hypot(c.vx, c.vz) * 0.6; c.elan = 0.5; c.pose = 0.16; let (q, cd, d) = (c.q, c.cd, c.duree); let b = self.m.cartons.iter().map(|b| Boite { q: b.o.c(), panier: false }).chain([Boite { q: self.m.panier.c(), panier: true }]).find(|b| dist(b.q, q) < 0.85); if let Some(b) = b { if !(cd > 0. && d < 0.4) { return self.entrer(b); } }
        let s = self.m.sol(q.0, q.1); self.evts.push(Evt::Son("pose", Some(s), vec![])); if s != "tapis" { let v = if s == "parquet" { 0.085 } else { 0.065 }; self.faire(v, q, v); self.evts.push(Evt::Eclats([q.0, 0.06, q.1], 5, &["#cfd6ff"], Gerbe { s: 0.035, f: 0.5, g: 3., d: 0.7 })); } self.c.fort = true; if self.c.tampon > 0. { self.bondir(); }
    }
    fn prendre(&mut self, i: usize) { self.mange[i] = true; self.pris += 1; self.score += 1; let b = self.m.biscuits[i]; self.evts.push(Evt::Mange); self.son1("croc", self.pris as f64); self.evts.push(Evt::Eclats([b.0, 0.4, b.1], 14, &["#f0ad5c", "#5a2c22", "#ffd257"], Gerbe { f: 0.9, s: 0.045, ..GERBE })); self.evts.push(Evt::Onde(b, 1.3, "#ffd257", 0.7)); if self.pris == self.mange.len() { self.son("tous"); self.evts.push(Evt::Mot("Au panier !", 0)); } }
    fn toucher(&mut self, i: usize, vit: f64) { let e = if vit > 2.6 || self.c.etat == Corps::Saut { 1. } else { 0.6 }; let c = self.c.q; let j = &mut self.trucs[i]; j.t = 0.; j.s = 1.; let (g, q) = (j.genre, j.q); self.betises += 1; if g == "assiettes" { j.t = -1e9; j.casse = true; } else if g != "xylo" { let a = vers(c, q); let v = 1.6 + vit * 0.75; j.vx = sin(a) * v; j.vz = cos(a) * v; }
        self.son1(match g { "balle" => "pouet", "canard" => "coin", "souris" => "couic", "xylo" => "xylo", _ => "vaisselle" }, e); let f = fort(g) * if g == "assiettes" { 1. } else { e }; self.faire(f, q, f); if g == "assiettes" { self.evts.push(Evt::Eclats([q.0, 0.3, q.1], 30, &["#ffffff", "#8fd6ff", "#ff6f91"], Gerbe { s: 0.07, f: 1.3, d: 1.2, g: 7. })); } }

    /* ── Déplacement des gardiens ── */
    fn aller(m: &Plan, q: &mut Garde, but: P2, v: f64, dt: f64, rot: f64) -> f64 {
        q.tp -= dt; if q.tp <= 0. || q.ch.is_empty() { q.tp = 0.22; q.ch = m.ronde.chemin(q.q, but, |_| 0.); } if q.ch.is_empty() { q.v += (0. - q.v) * 0.2; return dist(q.q, but); } let p = viser(&m.ronde, q.q, &mut q.ch); let d = dist(q.q, p); let e = tourner(&mut q.a, vers(q.q, p), rot, dt); let f = if e > 0.9 { 0.12 } else if e > 0.4 { 0.6 } else { 1. }; q.v += (v * f - q.v) * k(dt, 9.); let l = d.min(q.v * dt); let w = if d == 0. { 1. } else { d }; q.q.0 += (p.0 - q.q.0) / w * l; q.q.1 += (p.1 - q.q.1) / w * l; if d < 0.12 { q.ch.remove(0); } dist(q.q, but)
    }
    fn signe(&mut self, s: usize, q: P2, y: f64, v: Vol) { self.evts.push(Evt::Signe(s, [q.0, y, q.1], v)); }
    fn reveiller(&mut self) { let c = self.c.q; let q = &mut self.ch; q.etat = Gueule::Leve; q.g.t = 0.75; q.su = 1.; q.g.cible = c; q.oeil = 0.; let p = q.g.q; self.son("plop"); self.son("ouaf"); self.signe(GARE, p, 1.7, Vol { taille: 0.8, duree: 0.9, ..VOL }); self.evts.push(Evt::Eclats([p.0, 0.8, p.1], 8, &["#bfe9ff"], Gerbe { s: 0.04, ..GERBE })); }
    fn attraper(&mut self, par: Prise) { if self.scene.is_some() { return; } self.scene = Some((par, 0.)); self.vies -= 1; self.propre = false; self.c.etat = Corps::Pris; self.alarme = 0.; self.son("miaou"); let chien = par == Prise::Chien; self.evts.push(Evt::Mot(if chien { "Slurp !" } else { "Bip bip !" }, 0)); self.son(if chien { "slurp" } else { "manege" }); let q = self.c.q; self.evts.push(Evt::Eclats([q.0, 0.6, q.1], 16, &["#ffffff", "#ffd257", "#ff8fc0"], Gerbe { f: 1.2, ..GERBE })); }
    pub fn portee(&self) -> f64 { 1.5 + self.bruit * 6. }
    fn maj_chien(&mut self, dt: f64) -> bool {
        let c = self.c.q; let d = dist(self.ch.g.q, c); let dur = self.m.r.dur; let cache = self.cache(); let entend = !cache && d < self.portee(); self.ch.su = (self.ch.su - dt * 1.6).max(0.); self.ch.g.voir = 0.; let mut vu = false;
        match self.ch.etat {
            Gueule::Dort => {
                let q = &mut self.ch; q.g.v = 0.; q.eveil = part(q.eveil + if entend { dt / 0.42 } else { -dt / 0.8 }); if q.eveil >= 1. { self.reveiller(); return false; } if entend && !self.ch.ent { self.son("hum"); } self.ch.ent = entend;
                if self.m.r.oeil { let q = &mut self.ch; q.g.t -= dt; let duree = 3.6 + dur; if q.g.t < 1.1 && q.g.t > 0. { q.g.voir = 0.25 * if sin(q.g.t * 22.) > 0. { 1. } else { 0.3 }; q.g.ouvert = 0.3; q.oeil = 0.3; q.reg = -0.75; } else if q.g.t <= 0. { let u = -q.g.t / duree; q.oeil = 1.; q.reg = -cos(u * PI * 2.) * 0.75; q.g.voir = 1.; q.g.ouvert = 1.; if u > 1. { q.g.t = self.de.entre(5., 8.) - dur * 2.; q.oeil = 0.; } let (p, a) = (self.ch.g.q, self.ch.g.a + self.ch.reg); vu = self.vu_par(p, a, VUES[CHIEN]); } else { q.oeil = 0.; q.reg *= 0.95; } }
                let g = &mut self.ch.g; g.vu = part(g.vu + if vu { dt / (0.55 - dur * 0.15) } else { -dt / 0.5 }); if g.vu >= 1. { g.vu = 0.; self.reveiller(); }
            }
            Gueule::Leve => { let q = &mut self.ch; q.g.t -= dt; q.eveil = 1.; q.reg = 0.; let a = vers(q.g.q, c); tourner(&mut q.g.a, a, 6., dt); if q.g.t <= 0. { q.etat = Gueule::Chasse; q.perdu = 0.; q.g.t = 0.; } }
            Gueule::Chasse => {
                self.ch.g.t += dt; vu = self.vu_par(self.ch.g.q, self.ch.g.a, (1.5, 7.5)) || (self.ch.g.t < 0.6 && !cache); let q = &mut self.ch; if vu { q.g.cible = c; q.perdu = 0.; } else { q.perdu += dt; } q.g.voir = 1.; q.g.ouvert = 1.; q.reg = 0.; q.g.vu = if vu { 1. } else { 0.4 }; let but = q.g.cible; let r = Partie::aller(&self.m, &mut q.g, but, 3.75 + dur * 0.75, dt, 7.);
                if !cache && d < 0.95 && self.c.y < 0.75 { self.attraper(Prise::Chien); return false; } if self.ch.perdu > 0.35 && (r < 1.65 || self.ch.perdu > 3.5) { self.ch.etat = Gueule::Cherche; self.ch.g.t = 2.; let p = self.ch.g.q; self.signe(QUOI, p, 1.7, Vol { taille: 0.75, ..VOL }); self.son("hum"); }
            }
            Gueule::Cherche => {
                let q = &mut self.ch; q.g.t -= dt; q.g.v *= 0.85; q.reg = sin(q.g.t * 4.) * 0.8; q.g.voir = 0.9; q.g.ouvert = 1.; vu = self.vu_par(self.ch.g.q, self.ch.g.a + self.ch.reg, VUES[CHIEN]); let q = &mut self.ch; q.g.vu = part(q.g.vu + if vu { dt / 0.3 } else { -dt });
                if q.g.vu >= 1. { q.etat = Gueule::Chasse; q.g.t = 0.; q.g.cible = c; q.perdu = 0.; let p = q.g.q; self.son("ouaf"); self.signe(GARE, p, 1.7, Vol { taille: 0.8, duree: 0.9, ..VOL }); } else if !cache && d < 0.9 { self.attraper(Prise::Chien); return false; } let q = &mut self.ch; if q.g.t <= 0. && q.etat == Gueule::Cherche { q.etat = Gueule::Retour; q.g.vu = 0.; q.g.ch.clear(); q.eveil = 0.; }
            }
            Gueule::Retour => { let (lit, la) = (self.m.chien.o.c(), self.m.chien.a); let q = &mut self.ch; q.reg = 0.; q.g.vu = 0.; let r = Partie::aller(&self.m, &mut q.g, lit, 2.3, dt, 5.); q.eveil = part(q.eveil + if !cache && d < 1.3 { dt / 0.3 } else { -dt }); if q.eveil >= 1. { self.reveiller(); return false; } if r < 0.45 { q.g.q.0 += (lit.0 - q.g.q.0) * dt * 6.; q.g.q.1 += (lit.1 - q.g.q.1) * dt * 6.; q.g.v = 0.; tourner(&mut q.g.a, la, 5., dt); if r < 0.08 { q.etat = Gueule::Dort; q.g.t = self.de.entre(4., 7.); q.eveil = 0.; } } }
        } vu
    }
    fn maj_robot(&mut self, i: usize, dt: f64) -> bool {
        let c = self.c.q; let dur = self.m.r.dur; let cache = self.cache(); let vu = self.vu_par(self.ro[i].g.q, self.ro[i].g.a, VUES[ROBOT]); let r = &mut self.ro[i]; let d = dist(r.g.q, c); r.g.voir = 1.; r.g.ouvert = 1.;
        match r.etat {
            Tour::Ronde => if r.arret > 0. { r.arret -= dt; r.g.v *= 0.8; } else if vu { r.g.v *= 0.9; let a = vers(r.g.q, c); tourner(&mut r.g.a, a, 1.5, dt); } else { let pts = &self.m.robots[i]; if Partie::aller(&self.m, &mut r.g, pts[r.i], 1.45 + dur * 0.7, dt, 2.1) < 0.3 { r.i = (r.i + 1) % pts.len(); r.g.ch.clear(); r.arret = 0.35; } },
            Tour::Enquete => { r.g.t -= dt; let but = r.g.cible; if Partie::aller(&self.m, &mut r.g, but, 2.6, dt, 4.) < 0.5 || r.g.t < 0. { r.etat = Tour::Tourne; r.g.t = 1.6; } }
            Tour::Tourne => { r.g.t -= dt; r.g.v *= 0.85; r.g.a += dt * 3.6; if r.g.t < 0. { r.etat = Tour::Ronde; r.g.ch.clear(); } }
            Tour::Chasse => { let v = self.vu_par(self.ro[i].g.q, self.ro[i].g.a, (1.1, 5.6)); let r = &mut self.ro[i]; r.g.ouvert = 1.15; if v { r.g.cible = c; r.g.t = 1.5; } else { r.g.t -= dt; } let but = r.g.cible; let e = Partie::aller(&self.m, &mut r.g, but, 3. + dur * 0.8, dt, 5.5); r.sir -= dt; let crie = r.sir < 0.; if crie { r.sir = 0.36; } self.bruit = (self.bruit + dt * 0.3).min(1.); self.calme = 0.2; self.gronder(); if crie { self.son1("sirene", part(1.3 - d / 9.)); } let r = &mut self.ro[i]; if r.g.t < 0. || (cache && e < 0.9) { r.etat = Tour::Tourne; r.g.t = 1.2; r.g.vu = 0.; let p = r.g.q; self.signe(QUOI, p, 1., Vol { taille: 0.7, ..VOL }); } }
        }
        let r = &mut self.ro[i]; r.g.vu = if r.etat == Tour::Chasse { 1. } else { part(r.g.vu + if vu { dt / (0.78 - dur * 0.36) } else { -dt / 0.7 }) }; if r.g.vu >= 1. && r.etat != Tour::Chasse { r.etat = Tour::Chasse; r.g.t = 1.5; r.g.cible = c; r.g.ch.clear(); let p = r.g.q; self.son("bip"); self.signe(VU, p, 1., Vol { taille: 0.8, duree: 0.9, ..VOL }); }
        let r = &mut self.ro[i]; r.bosse = (r.bosse - dt).max(0.); if !cache && d < 0.84 && self.c.y < 0.4 { if r.etat == Tour::Chasse || vu && r.g.vu > 0.3 { self.attraper(Prise::Robot(i)); } else { // touché sans avoir rien vu : il sursaute et se retourne
            let p = r.g.q; let a = vers(p, c); self.c.q = (p.0 + sin(a) * 0.86, p.1 + cos(a) * 0.86); self.glisser(); if self.ro[i].bosse == 0. { self.ro[i].bosse = 1.2; self.son("bip"); self.faire(0.2, p, 0.2); self.signe(GARE, p, 1., Vol { taille: 0.7, duree: 0.8, ..VOL }); } } }
        let c = self.c.q; let r = &mut self.ro[i]; if r.bosse > 0. && r.etat == Tour::Ronde { r.arret = 0.2; let a = vers(r.g.q, c); tourner(&mut r.g.a, a, 3.2, dt); } vu
    }
    fn maj_perroquet(&mut self, i: usize, dt: f64) -> bool {
        let dur = self.m.r.dur; let c = self.c.q; let bal = self.m.perroquets[i].bal; let vu = self.vu_par(self.pe[i].g.q, self.pe[i].g.a, VUES[PERROQUET]); let q = &mut self.pe[i]; let p = q.g.q;
        if q.crie > 0. { q.crie -= dt; tourner(&mut q.g.a, vers(p, c), 2.5, dt); if vu { q.crie = q.crie.max(0.3); self.bruit = (self.bruit + dt * 0.55).min(1.); self.calme = 0.3; self.gronder(); } let q = &mut self.pe[i]; q.sil -= dt; if q.sil < 0. { q.sil = 0.62; self.son("couac"); self.evts.push(Evt::Onde(p, 3.6, "#ff5a8c", 0.7)); let vx = self.de.entre(-0.6, 0.6); self.signe(COUAC, p, 2.3, Vol { taille: 1.1, vx, duree: 1., ..VOL }); } }
        else { if !vu { q.ph += dt * (0.62 + dur * 0.25); } let s = sin(q.ph); let but = q.a0 + s.signum() * pow(s.abs(), 0.7) * bal; tourner(&mut q.g.a, but, 1.6, dt); }
        let q = &mut self.pe[i]; q.g.vu = part(q.g.vu + if vu { dt / (0.6 - dur * 0.18) } else { -dt / 0.6 }); q.g.voir = 1.; q.g.ouvert = 1.; if q.g.vu >= 1. && q.crie <= 0. { q.crie = 1.3; q.sil = 0.; self.faire(0.3, p, 0.3); } vu
    }

    pub fn avancer(&mut self, dt: f64) {
        if self.demo || self.finie { return; } self.t += dt;
        if let Some((t, ouvre)) = &mut self.rideau { *t += dt; if !*ouvre && *t > 0.55 { self.rideau = Some((0., true)); match self.suite { Suite::Nuit => self.suivante(), Suite::Placer => self.placer(), Suite::Fin => { self.finie = true; self.rideau = None; self.evts.push(Evt::Fin); return; } } } else if *ouvre && *t > 0.7 { self.rideau = None; } if self.rideau.is_some_and(|r| !r.1) { return; } }
        if let Some((s, t)) = &mut self.scene { *t += dt; let (s, t) = (*s, *t); let fermer = self.rideau.is_none(); if s == Prise::Gagne { self.maj_chat(dt); if t > 1.9 && fermer { self.rideau = Some((0., false)); self.suite = Suite::Nuit; } } else { self.sceance(s, t, dt); if t > 2.1 && fermer { self.rideau = Some((0., false)); self.suite = if self.vies > 0 { Suite::Placer } else { Suite::Fin }; } } self.objets(dt); return; }
        self.maj_chat(dt); self.objets(dt); if self.scene.is_some() { return; } let mut vu = 0f64; if self.maj_chien(dt) { vu = self.ch.g.vu.max(0.2); } for i in 0..self.ro.len() { if self.scene.is_some() { return; } if self.maj_robot(i, dt) { vu = vu.max(self.ro[i].g.vu).max(0.2); } } for i in 0..self.pe.len() { if self.maj_perroquet(i, dt) { vu = vu.max(self.pe[i].g.vu).max(0.2); } } if self.scene.is_some() { return; }
        self.vu += (vu - self.vu) * k(dt, 9.); let pour = matches!(self.ch.etat, Gueule::Chasse | Gueule::Leve) || self.ro.iter().any(|q| q.etat == Tour::Chasse); self.danger += (if pour { 1. } else { self.bruit.min(0.7) } - self.danger) * k(dt, if pour { 9. } else { 1.6 }); self.c.peur += (if pour && !self.cache() { 1. } else if vu > 0. { 0.6 } else { 0. } - self.c.peur) * k(dt, 8.);
        if self.alarme > 0. { self.alarme -= dt; if self.alarme <= 0. { self.alarme = 0.; self.bruit = 0.55; } } else { self.calme -= dt; if self.calme <= 0. { self.bruit = (self.bruit - dt * CALME).max(0.); } }
    }
    fn objets(&mut self, dt: f64) {
        for j in &mut self.trucs { j.t += dt; j.s = (j.s - dt * 2.4).max(0.); let v = hypot(j.vx, j.vz); if v > 0.04 { let av = j.q; let p = (av.0 + j.vx * dt, av.1 + j.vz * dt); j.q = p; pousser(self.m.solides.iter(), &mut j.q, 0.26); if (j.q.0 - p.0).abs() > 1e-4 { j.vx *= -0.6; } if (j.q.1 - p.1).abs() > 1e-4 { j.vz *= -0.6; } let f = exp(-dt * if j.genre == "balle" { 1.1 } else { 2.6 }); j.vx *= f; j.vz *= f; j.haut = 0.02 + sin(j.t * 9.).abs() * (v * 0.06).min(0.3); if j.genre == "balle" { j.roule += v * dt * 4.; } j.a = atan2(j.q.0 - av.0, j.q.1 - av.1); } else { j.vx = 0.; j.vz = 0.; } }
        for l in &mut self.lattes { l.0 = (l.0 - dt * 2.6).max(0.); } for b in &mut self.cartons { *b = (*b - dt * 3.).max(0.); }
    }
    /// pris ! Le chien le débarbouille, le robot l'emmène faire un tour de manège
    fn sceance(&mut self, s: Prise, t: f64, dt: f64) {
        let e = k(dt, 8.); self.bruit = (self.bruit - dt * 0.8).max(0.); self.vu *= 0.9; self.danger *= 0.96; let c = &mut self.c;
        if let Prise::Robot(i) = s { let q = &mut self.ro[i].g; q.v = 0.; c.q.0 += (q.q.0 - c.q.0) * e; c.q.1 += (q.q.1 - c.q.1) * e; c.y += (0.4 - c.y) * e; q.a += dt * (2. + t * 5.); c.a = q.a + 0.3; if t % 0.3 < dt { let (x, vx) = (self.de.entre(-0.5, 0.5), self.de.entre(-1., 1.)); let p = (self.c.q.0 + x, self.c.q.1); self.signe(ETOILE, p, 1.2, Vol { vx, taille: 0.45, ..VOL }); } }
        else { let q = &mut self.ch; let a = vers(q.g.q, c.q); tourner(&mut q.g.a, a, 9., dt); q.g.v = 0.; q.reg = sin(t * 9.) * 0.12; if dist(q.g.q, c.q) < 1.22 { q.g.q.0 -= sin(a) * dt * 1.2; q.g.q.1 -= cos(a) * dt * 1.2; } c.a = a + PI; c.y *= 0.8; if t % 0.36 < dt { let (x, vx) = (self.de.entre(-0.4, 0.4), self.de.entre(-0.4, 0.4)); let p = (self.c.q.0 + x, self.c.q.1); self.signe(COEUR, p, 1., Vol { vx, taille: 0.5, ..VOL }); } }
    }

    /* ── Joueur automatique : prudent, il se cache quand on le poursuit ── */
    pub fn pilote(&mut self) {
        self.manette = (0., 0.); if self.demo || self.scene.is_some() || self.rideau.is_some() { return; } let c = self.c.q; let chasse = matches!(self.ch.etat, Gueule::Leve | Gueule::Chasse | Gueule::Cherche) || self.ro.iter().any(|q| q.etat != Tour::Ronde) || self.vu > 0.3;
        if self.c.etat == Corps::Boite && self.c.t >= 1. { let att = self.robot.0 + 1; if chasse || self.bruit > 0.2 || self.ch.etat != Gueule::Dort { return; } self.robot.0 = att; if att < 20 { return; } } self.robot.0 = 0;
        let m = &self.m; let g = &m.grille; let but = if chasse { m.cartons.iter().map(|b| b.o.c()).chain([m.panier.c()]).min_by(|a, b| dist(*a, c).total_cmp(&dist(*b, c))) } else if self.pris == self.mange.len() { Some(m.panier.c()) } else { None };
        let cout = |i: usize| { let p = g.point(i); let mut n = 0.; if dist(p, self.ch.g.q) < 2.4 + if chasse { 0. } else { self.bruit * 3. } { n += 14.; } for l in &m.lattes { if dans(&l.o, p.0, p.1, 0.15) { n += 9.; } } for j in &self.trucs { if !j.casse && dist(j.q, p) < 0.75 { n += 12.; } } for r in &self.ro { let e = dist(r.g.q, p); if e < 1.6 { n += 14.; } else if e < 4.6 && ecart(r.g.a, vers(r.g.q, p)).abs() < 0.65 { n += 8.; } } for r in &self.pe { if dist(r.g.q, p) < 6.8 && ecart(r.g.a, vers(r.g.q, p)).abs() < 0.45 && voit(&m.opaques, r.g.q, p) { n += 6.; } } if but.is_none() { for b in &m.cartons { if dist(b.o.c(), p) < 0.8 { n += 6.; } } } n };
        self.robot.1 += 1; if self.robot.1 % 8 == 1 || self.robot.2.is_empty() || self.robot.3 != m.graine { let i = g.proche(c.0, c.1); let cible = but.unwrap_or_else(|| { let (d, _) = g.depuis(i, cout); let u = |b: P2| d[g.proche(b.0, b.1)]; m.biscuits.iter().zip(&self.mange).filter(|b| !b.1).map(|b| *b.0).min_by(|a, b| u(*a).total_cmp(&u(*b))).unwrap() }); let mut l = g.chemin(c, cible, cout); l.push(cible); self.robot.2 = l; self.robot.3 = m.graine; }
        let l = &mut self.robot.2; while l.len() > 1 && dist(l[0], c) < 0.3 { l.remove(0); } let p = l[0]; let d = dist(p, c); let d = if d == 0. { 1. } else { d }; let danger = !chasse && (self.ro.iter().any(|r| { let e = dist(r.g.q, c); e < 5. && e > 1.7 && ecart(r.g.a, vers(r.g.q, p)).abs() < 0.62 && voit(&m.opaques, r.g.q, p) }) || self.pe.iter().any(|r| dist(r.g.q, p) < 6.8 && ecart(r.g.a, vers(r.g.q, p)).abs() < 0.42 && voit(&m.opaques, r.g.q, p))); if danger && self.vu <= 0.05 { return; }
        let v = if chasse { 1. } else if self.bruit > 0.22 || dist(self.ch.g.q, c) < 3.6 { 0.55 } else { 1. }; let saute = m.lattes.iter().any(|l| !dans(&l.o, c.0, c.1, 0.1) && dans(&l.o, c.0 + (p.0 - c.0) / d * 0.8, c.1 + (p.1 - c.1) / d * 0.8, 0.)); self.manette = ((p.0 - c.0) / d * v, (p.1 - c.1) / d * v); if saute && self.c.etat == Corps::Sol { self.bondir(); }
    }
}
