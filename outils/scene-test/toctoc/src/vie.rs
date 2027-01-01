//! La vie de l'île. Un visiteur attend au large, les nouveaux frappent à la porte, puis chacun se promène, joue, jardine, dort et rend visite aux autres.
//! La journée d'un animal est une suite d'étapes qui attendent l'image suivante (`pas(c).await`) : rien d'asynchrone, juste une façon de l'écrire dans l'ordre où elle se vit.
use crate::{batir::Bouge, betes::Geste::{self, *}, chemins::{Chemins, base as sol, case_n, lieu, noeud}, effets::{Effets, GR, Grain, dessin}, formes::{PI, douce, melo}, ile::{Vue, chute, droit, mou, onde}, regles::{COTES, HABITANTS, Ile, K, Logis, Manque, N, NN}};
use libm::{atan2, cos, floor, hypot, pow, sin}; use std::{cell::{Cell, RefCell}, collections::HashMap, future::Future, pin::Pin, rc::Rc, task::{Context, Poll, Waker}}; use vivant::{De, V};
const CONF: [&str; 6] = ["#ff6f91", "#ffd166", "#5fd3a6", "#6fb7ff", "#c08bff", "#ff9a4d"]; const ECUME: [&str; 3] = ["#e6faff", "#bdeeff", "#ffffff"]; const ETAGE: f64 = crate::batir::HETAGE;
/// la place exacte de chacun près des objets : x, z, hauteur, cap, geste
fn jeux(k: K) -> &'static [([f64; 4], Geste)] { match k {
    K::Balancoire => &[([0., 0., 0., 0.], Assis)], K::Toboggan => &[([0., -1., 0., 0.], Glisse)], K::Trampoline => &[([-0.28, 0., 0.38, 0.6], Joie), ([0.3, 0.1, 0.38, -0.6], Joie)], K::Banc => &[([-0.3, 0.58, 0.36, PI], Mange), ([0.3, 0.58, 0.36, PI], Mange), ([-0.3, -0.58, 0.36, 0.], Mange), ([0.3, -0.58, 0.36, 0.], Mange)], K::Feu => &[([0.63, 0.345, 0.2, 4.2], Assis), ([-0.62, 0.37, 0.2, 2.1], Assis), ([-0.01, -0.72, 0.2, 0.], Assis)],
    K::Kiosque => &[([0., 0.15, 0.22, 0.], Danse), ([-0.3, 0.5, 0.22, 0.5], Danse), ([0.35, 0.35, 0.22, -0.5], Danse)], K::Potager => &[([0., 0.3, 0., 2.4], Jardine), ([0.4, -0.3, 0., -1.], Jardine)], K::Ballon => &[([0., 0., 0.3, 0.], Salue)], K::Bateau => &[([0., -0.1, 0.3, 0.], Assis)], K::Puits => &[([0., 1.12, 0., PI], Joie), ([1.12, 0., 0., -PI / 2.], Joie)], K::Fleurs => &[([0.2, 0.2, 0., 1.], Joie), ([-0.4, 0.1, 0., 1.], Danse)],
    K::Arbre => &[([0.5, 0.62, 0., 0.4], Dort), ([-0.6, 0.5, 0., -0.4], Assis)], K::Sapin => &[([0.55, 0.6, 0., 0.4], Assis)], K::Fruitier => &[([0.5, 0.62, 0., 0.3], Mange), ([-0.5, 0.62, 0., -0.3], Mange)], K::Ruche => &[([0., 0.95, 0., PI], Mange)], K::Champignon => &[([0.6, 0.5, 0., -2.], Pense)], K::Lanterne => &[([-0.5, 0.4, 0., 2.], Pense)], K::Moulin => &[([0.2, 1.25, 0., PI], Pense)], K::Phare => &[([0.5, 1.1, 0., PI], Pense)], _ => &[] } }
fn duree(k: K) -> f64 { match k { K::Balancoire => 11., K::Trampoline => 8., K::Banc => 12., K::Feu => 16., K::Kiosque | K::Ballon | K::Bateau | K::Arbre => 13., K::Potager => 9., K::Sapin => 8., K::Fruitier => 7., K::Champignon | K::Lanterne => 4., K::Fleurs | K::Ruche | K::Moulin | K::Phare => 5., _ => 6. } }
const NAGEURS: [&str; 9] = ["canard", "grenouille", "flamant", "loutre", "castor", "pingouin", "ourson", "macareux", "tortue"];

/// un habitant, ou le visiteur
#[derive(Clone, Default)] pub struct Etre { pub la: bool, pub neuf: bool, pub x: f64, pub y: f64, pub z: f64, pub cap: f64, pub but: Option<f64>, pub cache: bool, pub place: Option<(usize, usize)>, objet: Option<(usize, Bouge)>, dehors: u32, dernier: (usize, K), pub chez: bool, pub arrive: bool, pub visite: bool, /// installé sur l'île
    pub installe: bool, pub pench: f64, veille: bool, sur: f64, attendu: f64, att2: f64, /// ballon rouge, bouée
    pub ballon: bool, pub bouee: bool, pub geste: Geste, pub vit: f64, pub regard: f64, pub ph: f64, pub hauteur: f64 }
/// `part` : depuis quand il s'en va ; `prise` : l'habitant qu'il amène est descendu
pub struct Visiteur { pub id: usize, pub x: f64, pub z: f64, pub cap: f64, pub t: f64, r: f64, pub part: f64, pub manque: Vec<Manque>, pub barque: (bool, V, V) }
pub struct Envie { pub a: usize, pub k: K, t: f64 }
#[derive(Clone, Copy)] pub struct Toc { pub a: usize, pub i: usize, pub e: usize, t: f64, ouvre: bool, n: u32 }
#[derive(Clone, Copy)] struct Chez { k: Logis, i: usize, e: usize, d: usize, n: Option<usize>, x: f64, y: f64, z: f64, cx: f64, cz: f64 }
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Evt { Arrive(usize), Toc(usize), Bienvenue(usize), Coeur(usize) }
type Tache = Pin<Box<dyn Future<Output = ()>>>;
/// ce que tous partagent : l'île, ses chemins, ce qu'on en voit, les effets
pub struct Etat { pub ile: Ile, pub ch: Chemins, pub vue: Vue, pub fx: Effets, pub gens: Vec<usize>, pub etres: Vec<Etre>, pub visiteur: Option<Visiteur>, pub envie: Option<Envie>, pub toc: Option<Toc>, pris: HashMap<(usize, usize), usize>, pub t: f64, pub de: De, pub soir: f64, /// l'angle de la caméra, l'écran debout
    pub va: f64, pub debout: bool, pub leger: bool, file: Vec<(usize, Tache)>, pub portes: Vec<(usize, f64)>, attente: f64, t_envie: f64, t_vis: f64, pub vitrine: bool, dernier: Option<usize>, ntoc: u32, pub evts: Vec<Evt>, pub bruits: Vec<(&'static str, usize)> }
pub struct Commun { e: RefCell<Etat>, dt: Cell<f64> } pub type C = Rc<Commun>;
impl Commun { pub fn e(&self) -> std::cell::RefMut<'_, Etat> { self.e.borrow_mut() } }
pub fn ecart(a: f64, b: f64) -> f64 { let d = (a - b) % (2. * PI); if d > PI { d - 2. * PI } else if d < -PI { d + 2. * PI } else { d } }
fn un<T: Copy>(de: &mut De, l: &[T]) -> T { l[((de.un() * l.len() as f64) as usize).min(l.len() - 1)] }
fn centre(i: usize) -> [f64; 2] { [(i % N) as f64 * 2. - N as f64 + 1., (i / N) as f64 * 2. - N as f64 + 1.] }

impl Etat {
    pub fn nouveau(ile: Ile, vue: Vue, fx: Effets, graine: u64, leger: bool) -> Etat { Etat { ile, ch: Chemins::default(), vue, fx, gens: vec![], etres: vec![Etre::default(); HABITANTS.len()], visiteur: None, envie: None, toc: None, pris: HashMap::new(), t: 0., de: De::nouveau(graine), soir: 0., va: 0.5, debout: false, leger, file: vec![], portes: vec![], attente: 0., t_envie: 14., t_vis: 1.5, vitrine: false, dernier: None, ntoc: 0, evts: vec![], bruits: vec![] } }
    fn h(&mut self) -> f64 { self.de.un() } fn nuit(&self) -> bool { self.soir > 0.8 } fn base(&self, i: usize) -> f64 { sol(&self.ile.c[i]) }
    fn bruit(&mut self, n: &'static str, a: usize) { self.bruits.push((n, a)); }
    pub fn place(&self, a: usize) -> [f64; 2] { let a = &self.etres[a]; onde(a.x, a.z) }
    fn vers(&mut self, a: usize, x: f64, z: f64) { let [p, q] = onde(x, z); let [c, d] = self.place(a); self.etres[a].but = Some(atan2(p - c, q - d)); }
    fn lacher(&mut self, a: usize) { if let Some(p) = self.etres[a].place.take() { self.pris.remove(&p); } if let Some((i, q)) = self.etres[a].objet.take() && let Some(v) = self.vue.vivant(i, q) { v.actif = false; } }
    fn mettre(&mut self, a: usize, g: Geste) { self.etres[a].geste = g; } fn va_a(&mut self, a: usize, x: f64, z: f64, y: f64) { let a = &mut self.etres[a]; a.x = x; a.z = z; a.y = y; } fn ou(&self, a: usize) -> (f64, f64, f64) { let a = &self.etres[a]; (a.x, a.z, a.y) }
    fn libre_ici(&self, a: usize) -> Option<usize> { noeud(self.etres[a].x, self.etres[a].z).filter(|n| self.ch.libre(*n)) }
    fn pres(&self, x: f64, z: f64, r: f64) -> Option<usize> { self.ch.pres(x, z, r, |_| true) }
    fn pres_y(&self, x: f64, z: f64, r: f64, y: f64, e: f64) -> Option<usize> { self.ch.pres(x, z, r, |n| (self.ch.y(n) - y).abs() < e) }
    fn vers_point(&self, x: f64, z: f64, y: f64, r: f64) -> Option<usize> { self.pres_y(x, z, r, y, 0.9).or_else(|| self.pres(x, z, 6.)) }
    fn coeur(&mut self, a: usize, n: usize) { let [p, q] = self.place(a); let y = self.etres[a].y + self.etres[a].hauteur; self.fx.coeurs(V(p, y, q), n); }
    /// interrompt ce qu'il faisait
    fn pense(&mut self, a: usize, t: impl Future<Output = ()> + 'static) { self.lacher(a); let x = &mut self.etres[a]; x.ballon = false; x.bouee = false; self.file.push((a, Box::pin(t))); }
    /// devant la porte
    fn seuil(&self, i: usize) -> Option<Chez> { let e = self.ile.entree(i)?; let d = self.ile.porte(e)?; let [cx, cz] = centre(e); let (dx, dz) = (COTES[d][0] as f64, COTES[d][1] as f64); let y = self.base(e); let n = self.pres_y(cx + dx * 1.3, cz + dz * 1.3, 1.6, y, 1.05); Some(Chez { k: Logis::Maison, i, e, d, n, x: cx + dx * 1.18, z: cz + dz * 1.18, y, cx, cz }) }
    fn logis(&self, a: usize) -> Option<Chez> {
        let l = self.ile.gens.iter().find(|g| g.id == a)?.l; if l < 0 { return None; } let i = l as usize; let [cx, cz] = centre(i); let k = HABITANTS[a].logis; let y = self.base(i); let c = Chez { k, i, e: i, d: 0, n: None, x: cx, y, z: cz, cx, cz };
        match k { Logis::Maison => self.seuil(i), Logis::Phare => Some(Chez { z: cz + 1.15, n: self.pres_y(cx, cz + 1.3, 1.9, y, 1.05), ..c }), Logis::Arbre => Some(Chez { x: cx + 0.45, z: cz + 0.6, n: self.pres(cx + 0.5, cz + 0.66, 1.4), ..c }), Logis::Eau => Some(Chez { y: y - 0.19, n: self.pres(cx, cz, 3.2), ..c }), Logis::Terrier => Some(Chez { n: self.pres(cx, cz, 1.4), ..c }) }
    }
    fn plouf(&mut self, a: usize) { let [p, q] = self.place(a); let y = self.etres[a].y; self.fx.gerbe(V(p, y + 0.25, q), 12, &ECUME, 2.4); self.bruit("plouf", a); }
    fn zzz(&mut self, a: usize) { let e = &self.etres[a]; let (mut x, mut z, mut y) = (e.x, e.z, e.y + e.hauteur * 0.9); if e.cache && let Some(l) = self.logis(a) { x = l.cx; z = l.cz; let c = self.ile.c[l.i]; y = l.y + if c.k == K::Maison { c.n as f64 * ETAGE + 0.9 } else if l.k == Logis::Phare { 3.8 } else { 0.4 }; } let [p, q] = onde(x, z); self.fx.un(V(p, y, q), "#ffffff", Grain { v: V(0.22, 0.5, 0.), vie: 2.4, t: 0.34, f: dessin::Z, on: 0.25, fr: 0., gr: 0.5, ..GR }); }
    fn libre_jeu(&self, k: K, i: usize) -> Option<usize> { (0..jeux(k).len()).find(|p| !self.pris.contains_key(&(i, *p))) }
    fn accoste(&self, i: usize) -> bool { let [x, z] = centre(i); self.pres(x, z, 1.9).is_some() }
    /// le bord le plus commode pour débarquer
    fn quai(&self, a: usize, l: Option<Chez>) -> Option<usize> { let (x, z) = l.map_or((0., 0.), |l| (l.x, l.z)); let (ax, az, _) = self.ou(a); let (mut m, mut best) = (None, 1e9); for i in 0..NN { let c = self.ile.c[i]; if c.h == 0 && c.k != K::Chemin || c.h > 1 { continue; } if !(0..4).any(|d| self.ile.voisin(i, d).is_none_or(|j| { let c = self.ile.c[j]; c.h == 0 && c.k == K::Rien })) { continue; } let [p, q] = centre(i); let Some(n) = self.pres(p, q, 0.9) else { continue }; let s = hypot(p - ax, q - az) * 0.8 + hypot(p - x, q - z); if s < best { best = s; m = Some(n); } } m.or(l.and_then(|l| l.n)) }
    fn bienvenue(&mut self, a: usize) { let [p, q] = self.place(a); let y = self.etres[a].y; let n = if self.leger { 26 } else { 44 }; self.fx.gerbe(V(p, y + 1., q), n, &CONF, 4.4); self.coeur(a, 7); self.evts.push(Evt::Bienvenue(a)); }
    fn nouveau_la(&mut self, id: usize) { let cap = self.h() * 6.; let ph = self.h() * 6.; self.etres[id] = Etre { la: true, neuf: true, cap, ph, hauteur: self.etres[id].hauteur, ..Etre::default() }; }
    fn frapper(&mut self, a: usize, l: Chez) -> u32 { self.ntoc += 1; self.toc = Some(Toc { a, i: l.i, e: l.e, t: 0., ouvre: false, n: self.ntoc }); self.ntoc }
}

/* ── Les gestes ── */
struct Attend(bool); impl Future for Attend { type Output = (); fn poll(mut self: Pin<&mut Self>, _: &mut Context) -> Poll<()> { if self.0 { Poll::Ready(()) } else { self.0 = true; Poll::Pending } } }
/// attend l'image suivante ; rend sa durée
async fn pas(c: &C) -> f64 { Attend(false).await; c.dt.get() }
async fn attendre(c: &C, mut s: f64) { while s > 0. { s -= pas(c).await; } }
/// un bond d'un point à un autre
async fn bond(c: &C, a: usize, x: f64, z: f64, y: f64, h: f64, d: f64) { let (x0, z0, y0, g) = { let mut e = c.e(); let (x0, z0, y0) = e.ou(a); if hypot(x - x0, z - z0) > 0.05 { e.vers(a, x, z); } let g = e.etres[a].geste; e.mettre(a, Saut); (x0, z0, y0, g) }; let mut t = 0.; while t < d { t = (t + pas(c).await).min(d); let u = t / d; c.e().va_a(a, melo(x0, x, u), melo(z0, z, u), melo(y0, y, u) + 4. * h * u * (1. - u)); } c.e().mettre(a, if g == Marche { Marche } else { Repos }); }
/// un vol au bout d'un ballon rouge, quand aucun chemin ne mène au but
async fn voler(c: &C, a: usize, x: f64, z: f64, y: f64) { let (x0, z0, y0) = { let mut e = c.e(); e.mettre(a, Porte); e.etres[a].ballon = true; e.bruit("ballon", a); e.vers(a, x, z); e.ou(a) }; let l = hypot(x - x0, z - z0); let (d, h) = (1.8 + l / 3.4, 2.2 + l * 0.16 + (y - y0).max(0.) * 0.5); let mut t = 0.; while t < d { t = (t + pas(c).await).min(d); let u = t / d; let k = douce(0., 1., u); c.e().va_a(a, melo(x0, x, k), melo(z0, z, k), melo(y0, y, k) + h * pow(sin(PI * u).max(0.), 0.8)); } let mut e = c.e(); e.etres[a].ballon = false; e.mettre(a, Repos); let [p, q] = e.place(a); let y = e.etres[a].y; e.fx.poussiere(V(p, y, q), 0.3, 5, "#fff4e2"); }
/// jusqu'au nœud `n`
async fn marcher(c: &C, a: usize, n: usize, v: f64) -> bool {
    let (l, jx, jz) = { let mut e = c.e(); let (x, z, y) = e.ou(a); let d = noeud(x, z).filter(|d| e.ch.libre(*d) && (e.ch.y(*d) - y).abs() <= 0.4).or_else(|| e.pres_y(x, z, 2.2, y, 0.5)); let l = d.and_then(|d| e.ch.trouver(d, n)); let (p, q) = ((e.h() - 0.5) * 0.22, (e.h() - 0.5) * 0.22); (l, p, q) };
    let Some(l) = l else { let [x, z] = lieu(n); let y = c.e().ch.y(n); voler(c, a, x, z, y).await; return true };
    for k in 0..l.len() {
        let [mut x, mut z] = lieu(l[k]); if k < l.len() - 1 { x += jx; z += jz; } let (libre, y, dy, barriere) = { let e = c.e(); let y = e.ch.y(l[k]); (e.ch.libre(l[k]), y, y - e.etres[a].y, e.ile.c[case_n(l[k])].k == K::Barriere && k > 0 && e.ile.c[case_n(l[k - 1])].k != K::Barriere) }; if !libre { return false; } if dy.abs() > 0.12 { bond(c, a, x, z, y, 0.22 + dy.max(0.) * 0.35, 0.34).await; continue; } if barriere { bond(c, a, x, z, y, 0.55, 0.42).await; continue; }
        { let e = &mut c.e().etres[a]; e.geste = Marche; e.vit = v; } let mut garde = 0.; loop { let (dx, dz, l) = { let mut e = c.e(); let (p, q, _) = e.ou(a); let (dx, dz) = (x - p, z - q); let l = hypot(dx, dz); if l < 0.06 { break; } e.vers(a, x, z); (dx, dz, l) }; let dt = pas(c).await; { let e = &mut c.e().etres[a]; let p = l.min(v * dt * (1.2 - ecart(e.but.unwrap_or(e.cap), e.cap).abs() * 0.5).clamp(0.25, 1.)); e.x += dx / l * p; e.z += dz / l * p; e.y = y; } garde += dt; if garde > 6. { break; } }
    } c.e().mettre(a, Repos); true
}
async fn glisser(c: &C, a: usize, x: f64, z: f64, d: f64) { let (x0, z0, y) = { let mut e = c.e(); let o = e.ou(a); if hypot(x - o.0, z - o.1) > 0.08 { e.vers(a, x, z); } e.mettre(a, Marche); e.etres[a].vit = 1.; o }; let mut t = 0.; while t < d { t = (t + pas(c).await).min(d); c.e().va_a(a, melo(x0, x, t / d), melo(z0, z, t / d), y); } c.e().mettre(a, Repos); }
async fn rejoindre(c: &C, a: usize, l: Chez, v: f64) { match l.n { Some(n) => { marcher(c, a, n, v).await; } None => voler(c, a, l.x, l.z, l.y).await } }
/* ── Rentrer chez soi, en sortir ── */
async fn entrer(c: &C, a: usize, v: f64) -> bool {
    let l = c.e().logis(a); let Some(l) = l else { return false }; c.e().etres[a].but = None; rejoindre(c, a, l, v).await;
    match l.k {
        Logis::Maison => { let (x, z, y) = c.e().ou(a); if (y - l.y).abs() > 0.1 || hypot(x - l.x, z - l.z) > 0.5 { bond(c, a, l.x, l.z, l.y, 0.3, 0.42).await; } { let mut e = c.e(); e.vers(a, l.cx, l.cz); e.portes.push((l.e, 1.6)); e.bruit("porte", a); } attendre(c, 0.4).await; let d = COTES[l.d]; glisser(c, a, l.cx + d[0] as f64 * 0.62, l.cz + d[1] as f64 * 0.62, 0.55).await; c.e().etres[a].cache = true; }
        Logis::Phare => { c.e().vers(a, l.cx, l.cz); glisser(c, a, l.cx, l.cz + 0.5, 0.7).await; c.e().etres[a].cache = true; } Logis::Eau => { bond(c, a, l.x, l.z, l.y, 0.7, 0.55).await; let mut e = c.e(); e.plouf(a); e.mettre(a, Nage); }
        Logis::Terrier => { bond(c, a, l.x, l.z, l.y, 0.4, 0.42).await; let mut t = 0.; while t < 0.8 { t += pas(c).await; let mut e = c.e(); e.etres[a].y = l.y - t * 1.3; let [p, q] = e.place(a); if e.h() < 0.3 { e.fx.poussiere(V(p, l.y, q), 0.3, 2, "#b98a5e"); } } c.e().etres[a].cache = true; } Logis::Arbre => glisser(c, a, l.x, l.z, 0.5).await,
    } c.e().etres[a].chez = true; true
}
async fn sortir(c: &C, a: usize) {
    if !c.e().etres[a].chez { return; } c.e().etres[a].chez = false; let l = c.e().logis(a); let Some(l) = l else { c.e().etres[a].cache = false; return };
    match l.k {
        Logis::Maison => { { let mut e = c.e(); e.portes.push((l.e, 1.5)); e.bruit("porte", a); let d = COTES[l.d]; e.va_a(a, l.cx + d[0] as f64 * 0.6, l.cz + d[1] as f64 * 0.6, l.y); e.vers(a, l.x, l.z); let x = &mut e.etres[a]; x.cap = x.but.unwrap(); } attendre(c, 0.4).await; c.e().etres[a].cache = false; glisser(c, a, l.x, l.z, 0.5).await; }
        Logis::Phare => { { let mut e = c.e(); e.etres[a].cache = false; e.va_a(a, l.cx, l.cz + 0.5, l.y); } glisser(c, a, l.x, l.z, 0.5).await; }
        Logis::Terrier => { { let mut e = c.e(); let y = e.etres[a].y; e.va_a(a, l.x, l.z, y); e.etres[a].cache = false; } let mut t = 0.; while t < 0.5 { t += pas(c).await; let mut e = c.e(); e.etres[a].y = l.y - 1. + t * 2.; let [p, q] = e.place(a); if e.h() < 0.4 { e.fx.poussiere(V(p, l.y, q), 0.3, 2, "#b98a5e"); } } c.e().etres[a].y = l.y; }
        Logis::Eau => { c.e().etres[a].bouee = false; if let Some(n) = l.n { let [x, z] = lieu(n); let y = c.e().ch.y(n); bond(c, a, x, z, y, 0.8, 0.5).await; } } Logis::Arbre => {}
    }
}
async fn dormir(c: &C, a: usize, mut s: f64) { c.e().mettre(a, Dort); let mut z = 0.; while s > 0. { let dt = pas(c).await; s -= dt; z -= dt; if z < 0. { z = 1.7; c.e().zzz(a); } } c.e().mettre(a, Repos); }

/* ── Jouer ── */
async fn jouer(c: &C, a: usize, i: usize, k: K) {
    let p = c.e().libre_jeu(k, i); let Some(p) = p else { return }; { let mut e = c.e(); e.etres[a].place = Some((i, p)); e.pris.insert((i, p), a); } let ([dx, dz, dy, cap], ge) = jeux(k)[p]; let [cx, cz] = centre(i); let (x, z) = (cx + dx, cz + dz); let (bi, y, n, du) = { let mut e = c.e(); let b = e.base(i); let y = if k == K::Bateau && e.ile.c[i].h == 0 { -0.1 } else { b } + dy; let n = e.vers_point(x, z, b, 3.4); let d = duree(k) * (0.8 + e.h() * 0.5); (b, y, n, d) }; let Some(n) = n else { return }; marcher(c, a, n, 1.35).await;
    let v = match k { K::Balancoire => Some(Bouge::Balancoire), K::Ballon => Some(Bouge::Ballon), _ => None }; let mut t = 0.;
    if k == K::Toboggan {
        for r in 0..3 {
            let m = c.e().vers_point(cx, cz - 1.25, bi, 1.9); if r > 0 && let Some(m) = m { marcher(c, a, m, 1.9).await; } bond(c, a, cx, cz - 0.95, bi, 0.15, 0.2).await; { let mut e = c.e(); e.vers(a, cx, cz); e.mettre(a, Marche); e.etres[a].vit = 1.4; } t = 0.; while t < 1.1 { t += pas(c).await; let u = (t / 1.1f64).min(1.); let mut e = c.e(); let q = &mut e.etres[a]; q.y = bi + 1.28 * u; q.z = cz - 0.95 + 0.5 * u; } c.e().mettre(a, Glisse); attendre(c, 0.35).await; c.e().bruit("glisse", a);
            t = 0.; while t < 0.85 { t += pas(c).await; let u = (t / 0.85f64).min(1.); let k = u * u; let mut e = c.e(); let q = &mut e.etres[a]; q.z = cz - 0.2 + 1.12 * k; q.y = bi + 0.14 + 1.17 * pow(1. - k, 1.25); } let y = { let e = c.e(); noeud(cx, cz + 1.35).filter(|n| e.ch.libre(*n)).map_or(bi, |n| e.ch.y(n)) }; bond(c, a, cx, cz + 1.35, y, 0.3, 0.34).await;
            let w = { let e = c.e(); if e.libre_ici(a).is_none() { let (x, z, y) = e.ou(a); e.vers_point(x, z, y, 3.4).map(|w| (lieu(w), e.ch.y(w))) } else { None } }; if let Some(([q, s], y)) = w { bond(c, a, q, s, y, 0.4, 0.42).await; } { let mut e = c.e(); e.mettre(a, Joie); e.coeur(a, 2); } attendre(c, 0.9).await;
        } return;
    }
    let (px, pz, py) = c.e().ou(a); if hypot(x - px, z - pz) > 0.12 || (y - py).abs() > 0.1 { bond(c, a, x, z, y, 0.35 + (y - py).max(0.) * 0.4, 0.42).await; }
    { let mut e = c.e(); let [wx, wz] = onde(x + sin(cap), z + cos(cap)); let [ax, az] = e.place(a); e.etres[a].but = Some(atan2(wx - ax, wz - az)); e.mettre(a, ge); if let Some(q) = v && let Some(o) = e.vue.vivant(i, q) { o.actif = true; e.etres[a].objet = Some((i, q)); } if k == K::Ballon { e.bruit("ballon", a); } if k == K::Bateau { e.bruit("clapot", a); } } let mut s = 0.;
    while t < du {
        let dt = pas(c).await; t += dt; s += dt; let mut e = c.e(); let e = &mut *e; let vivant = v.and_then(|q| e.vue.vivant(i, q)).map(|o| (o.angle, o.vol, o.p.1)); let [q, w] = e.place(a); let (h, haut) = (e.etres[a].y, e.etres[a].hauteur);
        match k {
            K::Balancoire => if let Some((g, ..)) = vivant { let b = e.base(i); let o = &mut e.etres[a]; o.y = b + 1.75 - 1.22 * cos(g) - 0.02; o.z = cz - sin(g) * 1.22; o.pench = g; },
            K::Trampoline => { let u = (t * 1.25 + p as f64 * 0.5) % 1.; let h = 4. * u * (1. - u); e.etres[a].y = y + h * 1.15; e.mettre(a, if h > 0.25 { Joie } else { Repos }); if u < 0.1 && s > 0.4 { s = 0.; e.bruit("boing", a); e.vue.bondir(i, 0.16, 0., 0.); } }
            K::Ballon => if let Some((_, vol, y)) = vivant { e.etres[a].y = y + vol + 0.24; }, K::Bateau => e.etres[a].y = y + sin(e.t * 1.3 + i as f64) * 0.035,
            K::Kiosque if s > 0.55 => { s = 0.; let (r1, r2) = (e.h(), e.h()); let col = un(&mut e.de, &CONF); e.fx.un(V(q + r1 - 0.5, h + haut + 0.2, w), col, Grain { v: V(r2 - 0.5, 0.8, 0.), vie: 1.5, t: 0.3, f: dessin::NOTE, on: 0.5, fr: 0.3, ..GR }); }
            K::Puits if s > 0.5 => { s = 0.; e.fx.gerbe(V(q, h + 0.7, w), 4, &ECUME[..2], 1.6); } K::Potager if s > 0.7 => { s = 0.; e.fx.poussiere(V(q, h, w), 0.25, 2, "#c49a6c"); }
            K::Fleurs if s > 0.8 => { s = 0.; let r = e.h(); let col = un(&mut e.de, &CONF); e.fx.un(V(q + (r - 0.5) * 0.6, h + 0.5, w), col, Grain { v: V(0., 0.6, 0.), vie: 1.6, t: 0.16, f: dessin::PETALE, vr: 2., on: 0.6, ..GR }); }
            K::Kiosque | K::Puits | K::Potager | K::Fleurs => {} _ if ge == Dort => if s > 1.7 { s = 0.; e.zzz(a); }, K::Feu if s > 4. => { s = 0.; let g = un(&mut e.de, &[Assis, Assis, Mange]); e.mettre(a, g); } _ => {}
        }
    }
    { let mut e = c.e(); e.etres[a].pench = 0.; e.etres[a].objet = None; if let Some(q) = v && let Some(o) = e.vue.vivant(i, q) { o.actif = false; } } if k == K::Ballon { loop { let o = c.e().vue.vivant(i, Bouge::Ballon).map(|o| (o.vol, o.p.1)); let Some((vol, _)) = o else { break }; if vol <= 0.3 { break; } pas(c).await; let mut e = c.e(); if let Some((v, y)) = e.vue.vivant(i, Bouge::Ballon).map(|o| (o.vol, o.p.1)) { e.etres[a].y = y + v + 0.24; } } }
    let m = { let e = c.e(); e.vers_point(x, z, e.base(i), 3.4).filter(|m| (y - e.ch.y(*m)).abs() > 0.1 || e.libre_ici(a).is_none()).map(|m| (lieu(m), e.ch.y(m))) }; if let Some(([q, s], y)) = m { bond(c, a, q, s, y, 0.35, 0.4).await; } let r = { let mut e = c.e(); e.lacher(a); e.mettre(a, Repos); e.h() }; if r < 0.5 { { let mut e = c.e(); e.mettre(a, Joie); e.coeur(a, 2); } attendre(c, 0.8).await; c.e().mettre(a, Repos); }
}
async fn nager(c: &C, a: usize, i: usize, s: f64) {
    let [cx, cz] = centre(i); let n = c.e().pres(cx, cz, 3.2); if let Some(n) = n { marcher(c, a, n, 1.35).await; } let y = c.e().base(i) - 0.19; if !c.e().etres[a].chez { bond(c, a, cx, cz, y, 0.7, 0.55).await; c.e().plouf(a); } c.e().mettre(a, Nage); let (mut ici, mut t) = (i, 0.);
    while t < s { let (x, z) = { let mut e = c.e(); let l: Vec<usize> = (0..4).filter_map(|d| e.ile.voisin(ici, d)).filter(|j| { let v = e.ile.c[*j]; v.s && v.h == e.ile.c[i].h && v.k == K::Rien }).collect(); if !l.is_empty() && e.h() < 0.7 { ici = un(&mut e.de, &l); } let [ox, oz] = centre(ici); (ox + (e.h() - 0.5) * 0.8, oz + (e.h() - 0.5) * 0.8) }; let mut q = 0.;
        loop { let (px, pz, _) = c.e().ou(a); if hypot(x - px, z - pz) <= 0.08 || q >= 5. { break; } let dt = pas(c).await; t += dt; q += dt; let mut e = c.e(); e.vers(a, x, z); let (px, pz, _) = e.ou(a); let l = hypot(x - px, z - pz).max(1e-6); let p = l.min(dt * 0.55); e.va_a(a, px + (x - px) / l * p, pz + (z - pz) / l * p, y); if e.h() < dt * 2. { let [g, f] = e.place(a); e.fx.un(V(g, y + 0.22, f), "#ffffff", Grain { t: 0.3, gr: 1.8, a: 0.35, fr: 0., ..GR }); } } t += 0.01; let r = c.e().h(); attendre(c, r).await; t += 0.5; }
    let m = { let e = c.e(); let (x, z, _) = e.ou(a); e.pres(x, z, 3.4).map(|m| (lieu(m), e.ch.y(m))) }; if let Some(([q, w], y)) = m { bond(c, a, q, w, y, 0.8, 0.55).await; } c.e().mettre(a, Repos);
}
/// deux amis se retrouvent
async fn saluer(c: &C, a: usize, o: usize) { { let mut e = c.e(); let (x, z, _) = e.ou(o); e.vers(a, x, z); e.mettre(a, Salue); } attendre(c, 1.1).await; let d = { let mut e = c.e(); let g = un(&mut e.de, &[Joie, Danse, Repos]); e.mettre(a, g); e.coeur(a, 2); 1.2 + e.h() * 1.5 }; attendre(c, d).await; c.e().mettre(a, Repos); }
async fn visiter(c: &C, a: usize) {
    let o = { let mut e = c.e(); let l: Vec<usize> = e.gens.iter().copied().filter(|o| { let q = &e.etres[*o]; *o != a && !q.arrive && q.attendu == 0. && (q.chez && HABITANTS[*o].logis == Logis::Maison || !q.cache && q.place.is_none() && !q.chez) }).collect(); if l.is_empty() { None } else { let o = un(&mut e.de, &l); Some((o, e.etres[o].chez)) } }; let Some((o, chez)) = o else { return };
    if chez {
        let s = c.e().logis(o).and_then(|s| s.n.map(|n| (s, n))); let Some((s, n)) = s else { return }; marcher(c, a, n, 1.35).await; if !c.e().etres[o].chez { return; } { let mut e = c.e(); e.vers(a, s.cx, s.cz); e.mettre(a, Frappe); e.bruit("toc", a); } attendre(c, 1.5).await; c.e().mettre(a, Repos); if !c.e().etres[o].chez { return; }
        { let d = c.clone(); c.e().pense(o, async move { let c = &d; sortir(c, o).await; saluer(c, o, a).await; let m = { let mut e = c.e(); if e.h() < 0.5 { let (x, z, _) = e.ou(o); let (p, q) = (e.h() * 2. - 1., e.h() * 2. - 1.); e.pres(x + p, z + q, 2.) } else { None } }; if let Some(m) = m { marcher(c, o, m, 1.35).await; } }); } attendre(c, 1.2).await; saluer(c, a, o).await;
    } else {
        let m = { let mut e = c.e(); e.etres[o].attendu = 6.; let (x, z, y) = e.ou(o); let m = e.pres_y(x + 0.7, z + 0.4, 1.8, y, 0.3); if m.is_none() { e.etres[o].attendu = 0.; } m }; let Some(m) = m else { return }; marcher(c, a, m, 1.6).await; let ok = { let e = c.e(); let ((x, z, _), (p, q, _)) = (e.ou(a), e.ou(o)); hypot(x - p, z - q) < 2.4 && !e.etres[o].cache && e.etres[o].place.is_none() }; if ok { { let d = c.clone(); c.e().pense(o, async move { saluer(&d, o, a).await }); } saluer(c, a, o).await; } c.e().etres[o].attendu = 0.;
    }
}
async fn flaner(c: &C, a: usize, r: f64) {
    for _ in 0..8 { let n = { let mut e = c.e(); let (x, z, _) = e.ou(a); let b = N as f64; let (p, q) = ((e.h() - 0.5) * 2. * r, (e.h() - 0.5) * 2. * r); let hz = e.h(); e.pres((x + p).clamp(-b, b), (z + q).clamp(-b, b), 1.2).filter(|n| (e.ile.c[case_n(*n)].k == K::Chemin || hz < 0.4) && e.libre_ici(a).is_none_or(|d| e.ch.trouver(d, *n).is_some())) }; if let Some(n) = n { let v = 1.1 + c.e().h() * 0.4; marcher(c, a, n, v).await; break; } }
    let d = { let mut e = c.e(); let g = un(&mut e.de, &[Repos, Repos, Pense, Danse]); e.mettre(a, g); 1. + e.h() * 2.5 }; attendre(c, d).await; c.e().mettre(a, Repos);
}
/* ── La journée de chacun ── */
async fn cerveau(c: C, a: usize) {
    let c = &c; let h = || c.e().h(); let r = h() * 1.5; attendre(c, r).await; let b = &HABITANTS[a]; loop {
        let (eveil, dehors, chez) = { let e = c.e(); let x = &e.etres[a]; (e.nuit() == b.nuit || e.nuit() && x.veille, x.dehors, x.chez) }; // les animaux de nuit dorment le jour
        if !eveil && !(b.nuit && dehors < 2 && h() < 0.5) {
            if !chez && !entrer(c, a, 1.35).await { let d = 14. + h() * 10.; dormir(c, a, d).await; continue; } if b.logis == Logis::Eau { let mut e = c.e(); e.mettre(a, Dort); if let Some(l) = e.logis(a) { e.etres[a].y = l.y; } } let d = 9. + h() * 12.; dormir(c, a, d).await; let v = h() < 0.25; c.e().etres[a].veille = v; if b.nuit && h() < 0.4 { c.e().etres[a].dehors = 0; } continue;
        }
        { let mut e = c.e(); e.etres[a].dehors += 1; if e.etres[a].veille { let v = e.h() < 0.6; e.etres[a].veille = v; } } if chez && b.logis != Logis::Eau { if h() < 0.25 { let d = 2. + h() * 4.; attendre(c, d).await; } sortir(c, a).await; }
        let (r, w, eaux) = { let mut e = c.e(); let r = e.h(); let nuit = e.nuit(); let mut w: Vec<(usize, K, f64)> = vec![]; for i in 0..NN { let q = e.ile.c[i]; let k = q.k; if jeux(k).is_empty() || e.libre_jeu(k, i).is_none() || k == K::Fruitier && q.n < 2 || k == K::Bateau && !e.accoste(i) { continue; } let mut p = match k { K::Balancoire | K::Toboggan | K::Trampoline | K::Ballon => 6., K::Banc => 4., K::Feu => if nuit { 9. } else { 2. }, K::Kiosque => 5., K::Potager => 1.2, K::Bateau | K::Puits => 3., K::Fleurs | K::Arbre => 0.5, K::Sapin | K::Lanterne => 0.3, K::Fruitier => 1., K::Ruche | K::Moulin | K::Phare => 1.5, K::Champignon => 0.4, _ => 0.5 }; if b.aime.contains(&k) { p *= 2.4; } if b.veut.iter().any(|v| v.0 == k) { p *= 1.8; } if e.etres[a].dernier == (i, k) { p *= 0.05; } let [x, z] = centre(i); let (px, pz, _) = e.ou(a); p /= 1. + hypot(x - px, z - pz) * 0.12; w.push((i, k, p)); } let eaux: Vec<usize> = if NAGEURS.contains(&b.nom) { (0..NN).filter(|i| e.ile.c[*i].s && e.ile.c[*i].k == K::Rien).collect() } else { vec![] }; (r, w, eaux) };
        if c.e().etres[a].chez && b.logis == Logis::Eau { let l = c.e().logis(a); if let Some(l) = l && (h() < 0.5 || l.n.is_none()) { c.e().mettre(a, Nage); let d = 8. + h() * 6.; nager(c, a, l.i, d).await; c.e().etres[a].chez = false; continue; } sortir(c, a).await; }
        let (plusieurs, loge) = { let e = c.e(); (e.gens.len() > 1, e.ile.gens.iter().any(|g| g.id == a && g.l >= 0)) };
        if !eaux.is_empty() && r < 0.22 { let i = un(&mut c.e().de, &eaux); let d = 9. + h() * 8.; nager(c, a, i, d).await; } else if r < 0.36 && plusieurs { visiter(c, a).await; } else if r < 0.46 || w.is_empty() { flaner(c, a, 5.).await; } else if r < 0.5 && loge { entrer(c, a, 1.35).await; let d = 3. + h() * 4.; attendre(c, d).await; }
        else { let mut s = w.iter().map(|w| w.2).sum::<f64>() * h(); let q = w.iter().find(|w| { s -= w.2; s < 0. }).or(w.last()).copied().unwrap(); c.e().etres[a].dernier = (q.0, q.1); jouer(c, a, q.0, q.1).await; } let d = 0.3 + h() * 0.8; attendre(c, d).await;
    }
}

/* ── Toc toc ! Un nouvel habitant arrive ── */
/// il frappe, et attend qu'on ouvre ; au bout d'un moment, la porte s'ouvre toute seule
async fn frapper(c: &C, a: usize, l: Chez, patience: f64, secoue: bool) { let n = { let mut e = c.e(); e.vers(a, l.cx, l.cz); e.mettre(a, Frappe); let n = e.frapper(a, l); if secoue { e.evts.push(Evt::Toc(a)); } n }; let (mut s, mut t) = (0., 0.); loop { let ouvre = c.e().toc.is_none_or(|q| q.n != n || q.ouvre); if ouvre || t >= patience { break; } let dt = pas(c).await; t += dt; s -= dt; let mut e = c.e(); if let Some(q) = &mut e.toc && q.n == n { q.t = t; } if s < 0. { s = 2.1; e.bruit("toctoc", a); if secoue && e.ile.c[l.i].k != K::Maison { e.vue.bondir(l.i, 0.25, 0., 0.); } } } let mut e = c.e(); if e.toc.is_some_and(|q| q.n == n) { e.toc = None; } }
async fn arrivee(c: C, a: usize, bateau: bool) {
    let c = &c; if !bateau {
        c.e().etres[a].cache = true; attendre(c, 0.25).await; let (x0, z0, x, z, y1) = { let mut e = c.e(); let l = e.logis(a); let (cx, cz) = l.map_or((0., 0.), |l| (l.x, l.z)); let an = e.va + (e.h() - 0.5) * 1.2; let r = 15.; let (x0, z0) = (cx + sin(an) * r * 0.55, cz + cos(an) * r * 0.55); e.va_a(a, x0, z0, 7.5); let q = &mut e.etres[a]; q.cache = false; q.geste = Porte; q.ballon = true; e.bruit("ballon", a); let n = e.quai(a, l); let [x, z] = n.map_or([cx, cz], lieu); let y1 = n.map_or(0., |n| e.ch.y(n)); e.vers(a, x, z); let q = &mut e.etres[a]; q.cap = q.but.unwrap(); (x0, z0, x, z, y1) };
        let mut t = 0.; while t < 3.2 { t += pas(c).await; let u = (t / 3.2f64).min(1.); let k = douce(0., 1., u); c.e().va_a(a, melo(x0, x, k), melo(z0, z, k), melo(7.5, y1, pow(u, 1.5))); } let mut e = c.e(); e.etres[a].ballon = false; let [p, q] = e.place(a); let y = e.etres[a].y; e.fx.poussiere(V(p, y, q), 0.3, 6, "#fff4e2"); e.mettre(a, Repos);
    } else {
        { let mut e = c.e(); e.mettre(a, Joie); e.coeur(a, 4); } attendre(c, 0.7).await; let q = { let e = c.e(); let l = e.logis(a); e.quai(a, l).map(|n| (lieu(n), e.ch.y(n))) };
        if let Some(([x, z], y)) = q { let [mx, mz] = onde(x, z); let (sx, sz) = { let mut e = c.e(); e.mettre(a, Salue); e.visiteur.as_ref().map_or((mx, mz), |b| (b.x, b.z)) }; let l = hypot(mx - sx, mz - sz).max(1e-3); let d = (l / 5.5).max(1.2); let k = (1. - 1.3 / l).max(0.); let (ex, ez) = (melo(sx, mx, k), melo(sz, mz, k)); let mut t = 0.; while t < d { t += pas(c).await; let k = douce(0., 1., (t / d).min(1.)); let mut e = c.e(); let e = &mut *e; if let Some(b) = &mut e.visiteur { b.x = melo(sx, ex, k); b.z = melo(sz, ez, k); b.cap = atan2(mx - sx, mz - sz); let q = &mut e.etres[a]; [q.x, q.z] = droit(b.x, b.z); q.y = b.barque.1.1 + 0.34; q.but = Some(b.cap); } } bond(c, a, x, z, y, 0.8, 0.55).await; let mut e = c.e(); let [p, q] = e.place(a); let y = e.etres[a].y; e.fx.poussiere(V(p, y, q), 0.3, 6, "#fff4e2"); } if let Some(b) = &mut c.e().visiteur { b.part = 1.; }
    }
    let l = c.e().logis(a); let Some(l) = l else { let mut e = c.e(); e.etres[a].arrive = false; e.bienvenue(a); return }; // sans logis, il campe
    rejoindre(c, a, l, 2.5).await; let (x, z, y) = c.e().ou(a); if l.k == Logis::Maison && ((y - l.y).abs() > 0.1 || hypot(x - l.x, z - l.z) > 0.45) { bond(c, a, l.x, l.z, l.y, 0.3, 0.42).await; } frapper(c, a, l, 7., true).await;
    { let mut e = c.e(); e.mettre(a, Joie); if l.k == Logis::Maison { e.portes.push((l.e, 3.4)); e.vue.bondir(l.e, 0.5, 0., 0.); } else { e.vue.bondir(l.i, 0.6, 0., 0.); } e.etres[a].arrive = false; e.bienvenue(a); } attendre(c, 1.5).await; entrer(c, a, 1.2).await; attendre(c, 1.6).await;
}
/// sa maison a disparu pendant qu'il frappait : il recommence ailleurs
async fn arrivee_suite(c: C, a: usize) { let c = &c; attendre(c, 0.4).await; let perdu = c.e().libre_ici(a).is_none(); if perdu { refuge(c, a, false).await; } let l = c.e().logis(a); let Some(l) = l else { let mut e = c.e(); e.etres[a].arrive = false; e.bienvenue(a); return }; rejoindre(c, a, l, 2.5).await; frapper(c, a, l, 5., false).await; { let mut e = c.e(); e.mettre(a, Joie); if l.k == Logis::Maison { e.portes.push((l.e, 3.4)); } e.etres[a].arrive = false; e.bienvenue(a); } attendre(c, 1.4).await; }
async fn content(c: &C, a: usize, x: f64, z: f64, fort: bool) { { let mut e = c.e(); e.vers(a, x, z); e.mettre(a, Joie); if fort || e.h() < 0.5 { e.coeur(a, 2); } } attendre(c, if fort { 2.2 } else { 1.1 }).await; c.e().mettre(a, Repos); attendre(c, 0.3).await; }
/// plus de sol sous les pieds : il saute à côté, s'envole, ou flotte sur sa bouée
async fn refuge(c: &C, a: usize, etait: bool) {
    if etait { c.e().etres[a].cache = false; } let (x, z, y) = c.e().ou(a); let ici = { let e = c.e(); e.libre_ici(a).map(|n| e.ch.y(n)) }; if let Some(y0) = ici { if (y - y0).abs() > 0.05 { bond(c, a, x, z, y0, 0.5, 0.42).await; } c.e().mettre(a, Joie); attendre(c, 0.8).await; c.e().mettre(a, Repos); return; }
    let l = |r: f64| { let e = c.e(); e.pres(x, z, r).map(|n| (lieu(n), e.ch.y(n))) }; if let Some(([p, q], y)) = l(3.2) { bond(c, a, p, q, y, 0.9, 0.5).await; c.e().mettre(a, Pense); attendre(c, 0.7).await; c.e().mettre(a, Repos); return; } if let Some(([p, q], y)) = l(30.) { voler(c, a, p, q, y).await; return; }
    { let e = &mut c.e().etres[a]; e.bouee = true; e.y = 0.; e.geste = Nage; } while l(30.).is_none() { pas(c).await; let mut e = c.e(); let t = e.t; let x = &mut e.etres[a]; x.y = 0.02 + sin(t * 1.5 + x.ph) * 0.04; } c.e().etres[a].bouee = false;
}

/// la vie de l'île, une image après l'autre
pub struct Vie { pub c: C, taches: Vec<Option<Tache>> }
impl Vie {
    pub fn nouvelle(e: Etat) -> Vie { let n = e.etres.len(); Vie { c: Rc::new(Commun { e: RefCell::new(e), dt: Cell::new(0.) }), taches: (0..n).map(|_| None).collect() } }
    fn reprendre(&mut self) { let l = std::mem::take(&mut self.c.e().file); for (a, t) in l { self.taches[a] = Some(t); } }
    /// une autre île ; `demo` : celle de l'accueil, sans visiteur
    pub fn charger(&mut self, demo: bool) {
        for t in &mut self.taches { *t = None; } let mut e = self.c.e(); let e = &mut *e; e.file.clear(); for x in &mut e.etres { x.la = false; x.ballon = false; x.bouee = false; } e.visiteur = None; e.gens.clear(); e.pris.clear(); e.portes.clear(); e.envie = None; e.toc = None; e.t_envie = 30.; e.t_vis = 1.2; e.attente = 0.5; e.vitrine = demo; e.dernier = None; e.evts.clear(); e.ch.lire(&e.ile);
        for g in e.ile.gens.iter().map(|g| g.id).collect::<Vec<_>>() { e.nouveau_la(g); e.etres[g].installe = true; e.gens.push(g); let i = ((e.h() * NN as f64) as usize).min(NN - 1); let [x, z] = centre(i); if let Some(n) = e.pres(x, z, 9.) { let [x, z] = lieu(n); let y = e.ch.y(n); e.va_a(g, x, z, y); } self.taches[g] = Some(Box::pin(cerveau(self.c.clone(), g))); }
    }
    /// l'île a changé : on relit les chemins, on reloge, ceux qui n'ont plus de sol sous les pieds sautent à côté
    pub fn change(&mut self, l: &[usize], pose: Option<K>) {
        { let mut e = self.c.e(); let e = &mut *e; e.ch.lire(&e.ile); e.ile.loger(); e.attente = 1.1; let gens = e.gens.clone(); for a in gens {
            let x = e.etres[a].clone(); let ici = noeud(x.x, x.z).map(case_n); let lg = e.ile.gens.iter().find(|g| g.id == a).map_or(-1, |g| g.l); let touche = ici.is_some_and(|c| l.contains(&c)) || x.place.is_some_and(|p| l.contains(&p.0)) || x.chez && lg >= 0 && l.contains(&(lg as usize));
            if x.arrive { if let Some(q) = e.toc && q.a == a && (l.contains(&q.i) || e.logis(a).is_none()) { e.toc = None; let c = self.c.clone(); e.pense(a, arrivee_suite(c, a)); } continue; }
            if !touche { if pose.is_some() && !x.cache && x.place.is_none() && !x.chez && x.geste != Dort && ici.is_some() { let [p, q] = centre(l[0]); if hypot(p - x.x, q - x.z) < 5. && x.sur <= 0. { e.etres[a].sur = 5.; let c = self.c.clone(); e.pense(a, async move { content(&c, a, p, q, false).await }); } } continue; }
            let etait = x.chez && x.cache; e.etres[a].chez = false; let c = self.c.clone(); e.pense(a, async move { refuge(&c, a, etait).await });
        }
        if let (Some(v), Some(k)) = (&e.envie, pose) && v.k == k { let a = v.a; e.envie = None; e.t_envie = 22. + e.h() * 20.; e.ile.coeurs += 1; let x = &e.etres[a]; if !x.arrive { if !x.cache && x.place.is_none() && !x.chez { let [p, q] = centre(l[0]); let c = self.c.clone(); e.pense(a, async move { content(&c, a, p, q, true).await }); } e.coeur(a, 9); } e.bruit("coeur", a); e.evts.push(Evt::Coeur(a)); } }
        self.reprendre();
    }
    pub fn caresser(&mut self, a: usize) { { let mut e = self.c.e(); if e.toc.is_some_and(|q| q.a == a) { e.toc.as_mut().unwrap().ouvre = true; return; } e.bruit("animal", a); e.coeur(a, 4); let x = &mut e.etres[a]; if x.visite { x.geste = Joie; x.att2 = 1.4; return; } if x.arrive || x.place.is_some() || x.chez { return; } let c = self.c.clone(); e.pense(a, async move { let g = { let mut e = c.e(); let va = e.va; e.etres[a].but = Some(va); un(&mut e.de, &[Salue, Joie, Danse]) }; c.e().mettre(a, g); attendre(&c, 1.9).await; c.e().mettre(a, Repos); }); } self.reprendre(); }
    pub fn ouvrir_porte(&mut self) -> bool { match &mut self.c.e().toc { Some(q) => { q.ouvre = true; true } None => false } }
    pub fn fete(&mut self) { { let mut e = self.c.e(); for a in e.gens.clone() { let x = &e.etres[a]; if x.cache || x.place.is_some() || x.arrive { continue; } let c = self.c.clone(); e.pense(a, async move { let d = { let mut e = c.e(); e.mettre(a, Joie); e.coeur(a, 4); 3. + e.h() * 2. }; attendre(&c, d).await; c.e().mettre(a, Danse); attendre(&c, 5.).await; }); } } self.reprendre(); }
    fn accueillir(&mut self, h: usize, bateau: bool) { let mut e = self.c.e(); if !e.ile.accueillir(h) { return; } if !bateau { e.nouveau_la(h); } let x = &mut e.etres[h]; x.visite = false; x.installe = true; x.arrive = true; e.gens.push(h); self.taches[h] = Some(Box::pin(arrivee(self.c.clone(), h, bateau))); e.evts.push(Evt::Arrive(h)); }
    /* ── Le visiteur au large ── */
    fn visite(&mut self, dt: f64) {
        let mut arrive = None; { let mut e = self.c.e(); let e = &mut *e; let t = e.t; let mut parti = false; if let Some(v) = &mut e.visiteur {
            v.t += dt; let a = &mut e.etres[v.id]; if v.part > 0. { v.part += dt; let l = hypot(v.x, v.z).max(1e-6); v.x += v.x / l * dt * 3.2; v.z += v.z / l * dt * 3.2; v.cap = atan2(v.x, v.z); parti = v.part > 5.; }
            else if !a.arrive { // il longe la côte pour rester en vue
                let an = e.va + if e.debout { 0.2 } else { 0.92 }; let d = [sin(an), cos(an)]; let mut r = 14.2; while r > 6. { let [x, z] = droit(d[0] * (r - 2.1), d[1] * (r - 2.1)); let q = |v: f64| floor(v / 2. + N as f64 / 2.) as i32; if e.ile.ou(q(x), q(z)).is_some_and(|c| c.h > 0 || c.k != K::Rien) { break; } r -= 0.4; } r = r.min(14.); let (a0, r0) = (atan2(v.x, v.z), hypot(v.x, v.z)); let a1 = a0 + ecart(an, a0).clamp(-dt * 0.55, dt * 0.55); let r1 = r0 + (r - r0).clamp(-dt * 2.4, dt * 2.4); let (nx, nz) = (sin(a1) * r1, cos(a1) * r1); if hypot(nx - v.x, nz - v.z) > dt * 0.12 { v.cap += ecart(atan2(nx - v.x, nz - v.z), v.cap) * mou(dt, 3.); } v.x = nx; v.z = nz; a.but = Some(e.va); }
            let y = chute(hypot(v.x, v.z)) + sin(t * 1.3) * 0.05; v.barque = (true, V(v.x, y, v.z), V(sin(t * 0.9) * 0.05, v.cap, sin(t * 1.1) * 0.07)); if !a.installe { [a.x, a.z] = droit(v.x, v.z); a.y = y + 0.36; }
            if v.part == 0. && !a.arrive { v.r -= dt; if v.r < 0. { v.r = 0.5; let s = e.ile.compter(); v.manque = e.ile.manque(v.id, &s); if v.manque.is_empty() { if e.toc.is_none() && !e.gens.iter().any(|g| *g != v.id && e.etres[*g].arrive) { arrive = Some(v.id); } } if arrive.is_none() && v.t > 110. && e.ile.absents().len() > 1 { v.part = 0.01; } } }
        } else if !e.vitrine { e.t_vis -= dt; if e.t_vis < 0. { e.t_vis = 3.; let sauf: Vec<usize> = if e.ile.absents().len() > 1 { e.dernier.into_iter().collect() } else { vec![] }; if let Some(h) = e.ile.espoir(&sauf).or_else(|| e.ile.espoir(&[])) { let an = e.va + 0.9; let manque = e.ile.manque(h, &e.ile.compter()); e.visiteur = Some(Visiteur { id: h, x: sin(an) * 20., z: cos(an) * 20., cap: an + PI, t: 0., r: 0., part: 0., manque, barque: (false, V(0., 0., 0.), V(0., 0., 0.)) }); e.nouveau_la(h); self.taches[h] = None; let a = &mut e.etres[h]; a.geste = Assis; a.visite = true; e.dernier = Some(h); } } }
        if parti { let v = e.visiteur.take().unwrap(); if !e.etres[v.id].installe { e.etres[v.id].la = false; } e.t_vis = 2.5; } } if let Some(h) = arrive { self.accueillir(h, true); }
    }
    /// une bulle demande un élément de plus
    fn envies(&mut self, dt: f64) { let mut e = self.c.e(); let e = &mut *e; if let Some(v) = &mut e.envie { v.t -= dt; if v.t < 0. || !e.gens.contains(&v.a) { e.envie = None; e.t_envie = 26. + e.de.un() * 20.; } return; } if e.vitrine { return; } e.t_envie -= dt; if e.t_envie > 0. { return; } e.t_envie = 6.; let l: Vec<usize> = e.gens.iter().copied().filter(|a| !e.etres[*a].arrive && !e.etres[*a].cache).collect(); if l.is_empty() { return; } let a = un(&mut e.de, &l); let k = un(&mut e.de, &HABITANTS[a].aime); e.envie = Some(Envie { a, k, t: 45. }); e.bruit("envie", a); }
    pub fn avancer(&mut self, dt: f64) {
        self.c.e().t += dt; self.c.dt.set(dt); self.visite(dt); self.envies(dt); let pret = { let mut e = self.c.e(); let e = &mut *e; if e.vitrine { None } else { e.attente -= dt; if e.attente < 0. { e.attente = 0.8; if e.gens.iter().any(|g| e.etres[*g].arrive) { None } else { let v = e.visiteur.as_ref().map(|v| v.id); e.ile.prets().into_iter().find(|h| Some(*h) != v) } } else { None } } }; if let Some(h) = pret { self.accueillir(h, false); }
        let l: Vec<usize> = { let e = self.c.e(); let mut l = e.gens.clone(); if let Some(v) = &e.visiteur && !e.etres[v.id].installe { l.push(v.id); } l }; let mut cx = Context::from_waker(Waker::noop());
        for a in l {
            let vit = { let mut e = self.c.e(); let t = e.t; let x = &mut e.etres[a]; x.sur -= dt; if x.attendu > 0. { x.attendu = (x.attendu - dt).max(0.); } if x.visite { if x.att2 > 0. { x.att2 -= dt; } else { x.geste = if (t + 1.) % 7. < 1.6 { Salue } else { Assis }; } false } else { !(x.attendu > 0. && x.place.is_none() && !x.arrive && !x.chez && x.geste == Repos) } };
            if vit && let Some(mut t) = self.taches[a].take() { let fini = t.as_mut().poll(&mut cx).is_ready(); self.taches[a] = Some(if fini { Box::pin(cerveau(self.c.clone(), a)) } else { t }); self.reprendre(); }
            let mut e = self.c.e(); let t = e.t; let x = &mut e.etres[a]; if let Some(b) = x.but { x.cap += ecart(b, x.cap) * mou(dt, 9.); } if x.cache { continue; } x.regard = if matches!(x.geste, Repos | Assis) && sin(t * 0.6 + x.ph * 3.) > 0.3 { sin(x.ph + t * 0.3) * 0.5 } else { 0. };
        }
    }
    /// tous rendus : la fin de la partie
    pub fn arreter(&mut self) { for t in &mut self.taches { *t = None; } self.c.e().file.clear(); }
}
impl Drop for Vie { fn drop(&mut self) { self.arreter(); } }
