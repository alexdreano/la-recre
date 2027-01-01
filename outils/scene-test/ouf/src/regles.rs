//! Les règles d'Ouf, sans rien dessiner. Une tournée enchaîne les secours ; chacun se fait avec un seul outil : l'échelle, la lance ou la toile.
//! Tout se passe dans un cadre de 9 mètres sur 9, vu de face : x de -4,5 à 4,5, y de 0 (le trottoir) à 9.
use libm::{cos, exp, hypot, pow, sin, sqrt}; use std::f64::consts::PI;
pub const COEURS: i32 = 3; pub const BORD: f64 = 4.4; pub const HAUT: f64 = 8.7; pub const TOILE_Y: f64 = 1.72; pub const LANCE: [f64; 2] = [-2.15, 1.3]; pub const TAPIS: P = [-1.9, 0.95];
pub const T_ROUTE: f64 = 3.3; pub const T_ARRIVE: f64 = 1.9; pub const T_BRAVO: f64 = 2.7; pub const T_RATE: f64 = 2.5;
pub type P = [f64; 2];
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Outil { Echelle, Lance, Toile }
/// une situation : son outil, où les choses se passent (le décor relevé suit ces mesures), et ceux qu'il ne faut pas arroser
pub struct Situation { pub nom: &'static str, pub outil: Outil, pub places: &'static [P], pub gens: &'static [P] }
use Outil::*;
pub const CHAT: usize = 0; pub const BALCON: usize = 1; pub const BALLONS: usize = 2; pub const ETOILE: usize = 3; pub const OISILLONS: usize = 4; pub const BARBECUE: usize = 5; pub const GATEAU: usize = 6; pub const DRAGON: usize = 7; pub const MAISON: usize = 8; pub const FLEURS: usize = 9; pub const CHATONS: usize = 10; pub const PIANO: usize = 11; pub const DANSEUSE: usize = 12; pub const OEUFS: usize = 13; pub const LESSIVE: usize = 14;
const fn s(nom: &'static str, outil: Outil, places: &'static [P], gens: &'static [P]) -> Situation { Situation { nom, outil, places, gens } }
pub const SECOURS: [Situation; 15] = [
    s("chat", Echelle, &[[-0.1, 4.9], [2.7, 4.5], [1.3, 6.9], [3.5, 6.1], [0.1, 6.5], [1.9, 5.4]], &[]), s("balcon", Echelle, &[[0.3, 5.05], [3.1, 5.05], [0.3, 7.35], [3.1, 7.35], [3.1, 2.75], [0.3, 2.75]], &[]), s("ballons", Echelle, &[[0.6, 2.4], [2.8, 2.1], [1.7, 3.], [3.6, 2.8], [-0.2, 3.2]], &[]),
    s("etoile", Echelle, &[[1.5, 3.7], [3.5, 3.3], [0.1, 3.15], [2.6, 3.95], [3.95, 2.9]], &[]), s("oisillons", Echelle, &[[1.1, 0.75], [3.2, 0.75], [-0.1, 0.75], [2.2, 0.75], [4., 0.75]], &[]),
    s("barbecue", Lance, &[[1.5, 2.15], [3.3, 3.85], [-0.35, 1.75], [3.6, 1.7], [2.5, 1.15], [-1.2, 1.1], [2.2, 3.7], [4.1, 3.1]], &[[0.45, 1.05]]), s("gateau", Lance, &[[-0.1, 3.05], [1., 2.95], [2.2, 2.95], [3.3, 3.05], [0.45, 4.75], [1.6, 4.65], [2.75, 4.75], [1.1, 6.35], [2.1, 6.35]], &[[-1.35, 1.1]]),
    s("dragon", Lance, &[[-0.9, 1.], [0.4, 0.95], [1.6, 0.9], [2.9, 0.95], [4., 1.05], [-0.5, 2.9], [3.9, 3.1]], &[]), s("maison", Lance, &[[-0.3, 2.35], [1.75, 2.35], [3.8, 2.35], [-0.3, 4.6], [1.75, 4.6], [3.8, 4.6], [-0.3, 6.85], [1.75, 6.85], [3.8, 6.85]], &[]), s("fleurs", Lance, &[[0.2, 1.55], [2.1, 2.35], [3.9, 3.15], [-0.9, 3.3], [1., 4.75], [2.9, 5.6], [-0.7, 6.2]], &[[1.15, 1.05]]),
    s("chatons", Toile, &[[-0.3, 5.6], [1.75, 7.1], [3.6, 5.6]], &[]), s("piano", Toile, &[[1.75, 7.2]], &[]), s("danseuse", Toile, &[[1.75, 6.6]], &[]), s("oeufs", Toile, &[[1.4, 6.55]], &[]), s("lessive", Toile, &[[-0.6, 8.], [1.2, 8.3], [3., 8.]], &[]),
];
const CROCHETS: [P; 5] = [[1.2, 8.1], [-1.4, 7.7], [3.5, 7.5], [2.4, 6.7], [-0.2, 7.]]; const NID: P = [2.5, 7.25];
const PAR: [[usize; 5]; 3] = [[CHAT, BALCON, BALLONS, ETOILE, OISILLONS], [BARBECUE, GATEAU, FLEURS, MAISON, DRAGON], [CHATONS, OEUFS, PIANO, LESSIVE, DANSEUSE]];
const OBJETS: [&str; 6] = ["coussin", "vase", "fauteuil", "aquarium", "piano", "lampe"]; const LINGE: [&str; 4] = ["chemise", "culotte", "chaussette", "drap"];
fn poids(k: &str) -> f64 { match k { "coussin" => 0.5, "lampe" => 0.85, "aquarium" => 1.05, "fauteuil" => 1.15, "piano" => 1.3, _ => 1. } }
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Etat { Attend, Porte, Sauve } #[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Vol { Pret, Tombe, Pris, Terre }
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Phase { Repos, Route, Arrive, Agit, Bravo, Perdu, Fin }
/// quelqu'un ou quelque chose à sauver ; `u` : son bond d'une place à l'autre, 1 quand il est posé ; `soif` : ce qu'il lui reste à boire
#[derive(Clone, Debug)] pub struct Cible { pub x: f64, pub y: f64, pub x0: f64, pub y0: f64, pub etat: Etat, pub ph: f64, vol: f64, amp: f64, saute: Option<f64>, de: P, pub u: f64, pub ou: usize, pub rang: i32, pub soif: f64, plein: f64, pub boit: f64 }
impl Default for Cible { fn default() -> Cible { Cible { x: 0., y: 0., x0: 0., y0: 0., etat: Etat::Attend, ph: 0., vol: 0., amp: 0., saute: None, de: [0.; 2], u: 1., ou: 0, rang: 0, soif: 1., plein: 1., boit: 0. } } }
#[derive(Clone, Debug, Default)] pub struct Danger { pub g: &'static str, r: f64, cx: f64, cy: f64, ax: f64, ay: f64, w: f64, ph: f64, /// dans quel sens il passe ; 0 : il tourne sur place
    pub sens: f64, y0: f64, y1: f64, vit: f64, pub x: f64, pub y: f64, pause: f64 }
#[derive(Clone, Copy, Debug)] pub struct Feu { pub id: u32, pub x: f64, pub y: f64, i: usize, pub f: f64, pub max: f64 }
#[derive(Clone, Copy, Debug)] pub struct Gens { pub x: f64, pub y: f64, x0: f64, pub sec: f64, tremp: f64, fixe: bool }
/// ce qui tombe
#[derive(Clone, Copy, Debug)] pub struct Jet { pub k: &'static str, pub x: f64, pub y: f64, x0: f64, pub vx: f64, pub vy: f64, g: f64, pub t: f64, pub etat: Vol, pub i: usize, pub ph: f64, pub but: f64, pub roule: bool, saut: f64, /// où il a touché la toile, à côté de son milieu
    pub ec: f64 }
#[derive(Clone, Copy, Debug, Default)] pub struct Moi { pub x: f64, pub y: f64, pub vx: f64, pub vy: f64, /// demi-largeur de la toile
    pub w: f64 }
#[derive(Clone, Debug)] pub struct Mission { pub id: usize, pub d: f64, v: f64, pub outil: Outil, pub cibles: Vec<Cible>, pub dangers: Vec<Danger>, pub gens: Vec<Gens>, pub feux: Vec<Feu>, pub jets: Vec<Jet>, pub fait: i32, pub total: i32, pub calme: f64, pub duree: f64, t: f64, pub me: Moi, pub choc: f64, reste: i32, att: f64, vm: f64, pub lache: Vec<P>, pub pris: Vec<bool>, pub eau: P, places: Vec<(P, bool)>, max: usize, pas: f64, pub mouille: u8, hoquet: f64, g: f64, der: f64, danse: usize, no: u32 }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Evt { Route, Arrive, Agit, Bravo, Perdu, Coeur, Fin, /// la cible, et combien il en porte
    Prend(usize, usize), Pose(usize, i32), Pique(usize), Bondit, Encore, Crie(&'static str), Allume, Eteint(f64, f64, i32), Boit(usize, i32), Mouille(usize), Hoquet, Annonce(usize), Saute(usize), Rebond(usize, i32), Rattrape(usize, i32), Botte(usize), BotteTerre(usize), Rate(usize) }
fn borne(v: f64, a: f64, b: f64) -> f64 { v.min(b).max(a) }
pub struct De(i32);
impl De { pub fn un(&mut self) -> f64 { self.0 = self.0.wrapping_add(0x6D2B79F5); let g = self.0; let u = |v: i32, n: u32| ((v as u32) >> n) as i32; let mut t = (g ^ u(g, 15)).wrapping_mul(1 | g); t = t.wrapping_add((t ^ u(t, 7)).wrapping_mul(61 | t)) ^ t; ((t ^ u(t, 14)) as u32) as f64 / 4294967296. } fn entre(&mut self, a: f64, b: f64) -> f64 { a + self.un() * (b - a) } fn tire<T: Copy>(&mut self, l: &[T]) -> T { l[(self.un() * l.len() as f64) as usize] } fn melange<T: Copy>(&mut self, l: &[T]) -> Vec<T> { let mut l = l.to_vec(); for i in (1..l.len()).rev() { let j = (self.un() * (i + 1) as f64) as usize; l.swap(i, j); } l } }
pub struct Tournee { pub n: usize, pub sauves: i32, pub coeurs: i32, serie: i32, pub phase: Phase, pub t: f64, pub m: Option<Mission>, pub but: P, pub evts: Vec<Evt>, sacs: [Option<Vec<usize>>; 3], der: [Option<usize>; 3], ordre: Vec<usize>, r: P, de: De }
fn rang(o: Outil) -> usize { match o { Echelle => 0, Lance => 1, Toile => 2 } }
fn libre(m: &Mission, q: &P) -> bool { !m.cibles.iter().any(|c| c.etat == Etat::Attend && hypot(c.x0 - q[0], c.y0 - q[1]) < 0.3) }
/// vitesse de côté pour tomber en `but` : on calcule la durée de la chute
fn viser(o: &mut Jet, but: f64) { let h = o.y - TOILE_Y; let t = (o.vy + sqrt((o.vy * o.vy + 2. * o.g * h).max(0.))) / o.g; o.vx = (but - o.x) / t.max(0.2); }
impl Tournee {
    pub fn nouvelle(graine: i32) -> Tournee { Tournee { n: 0, sauves: 0, coeurs: COEURS, serie: 0, phase: Phase::Repos, t: 0., m: None, but: [0., 4.], evts: vec![], sacs: [None, None, None], der: [None; 3], ordre: vec![], r: [0., 3.], de: De(graine) } }
    /// chaque trio de secours emploie les trois outils ; une situation ne revient qu'après toutes les autres du même outil
    fn choisir(&mut self, n: usize) -> usize {
        if n.is_multiple_of(3) { self.ordre = if n > 0 { self.de.melange(&[0, 1, 2]) } else { vec![0, 2, 1] }; if self.m.as_ref().is_some_and(|m| rang(m.outil) == self.ordre[0]) { self.ordre.reverse(); } }
        let o = self.ordre[n % 3]; if self.sacs[o].as_ref().is_none_or(|l| l.is_empty()) { let mut l = if self.sacs[o].is_some() { self.de.melange(&PAR[o]) } else { let mut l = vec![PAR[o][0]]; l.extend(self.de.melange(&PAR[o][1..])); l }; if Some(l[0]) == self.der[o] { l.rotate_left(1); } self.sacs[o] = Some(l); }
        let r = self.sacs[o].as_mut().unwrap().remove(0); self.der[o] = Some(r); r
    }
    /* ── Préparer un secours : d monte d'un point toutes les deux ou trois interventions, sans plafond ── */
    fn preparer(&mut self, id: usize, n: usize) -> Mission {
        let s = &SECOURS[id]; let p = s.places; let d = n as f64 / 2.; let v = 1. + 0.11 * pow(d, 0.92); let k = |a: f64, b: f64, m: usize| m.min((a + b * d).floor() as usize); const INF: usize = 99; let pl = self.de.melange(p);
        let mut m = Mission { id, d, v, outil: s.outil, cibles: vec![], dangers: vec![], gens: vec![], feux: vec![], jets: vec![], fait: 0, total: 1, calme: 1., duree: 20., t: 0., me: Moi { w: 0.9, ..Moi::default() }, choc: 0., reste: 0, att: 0., vm: 0., lache: vec![], pris: vec![], eau: [0., 3.], places: vec![], max: 0, pas: 0., mouille: 0, hoquet: 0., g: 0., der: 0., danse: 1, no: 0 };
        match s.outil {
            Echelle => {
                (m.me.x, m.me.y) = (-2.4, 2.7); let t = match id { OISILLONS => k(3., 1., INF), ETOILE => k(2., 0.6, 5), _ => k(3., 0.8, INF) }; let nb = t.min(if id == OISILLONS { 5 } else { 3 }); let l: &[P] = if n < 1 { p } else { &pl };
                for q in l.iter().take(nb) { let c = self.cible(&m, *q); m.cibles.push(c); } m.total = t as i32; m.reste = (t - nb) as i32; m.att = 1.; m.vm = 3.2 * pow(v, 0.4); m.lache = match id { OISILLONS => vec![NID], ETOILE => CROCHETS[..t].to_vec(), _ => vec![TAPIS] }; m.pris = vec![false; m.lache.len()];
                if id == CHAT && d >= 2. { for (i, c) in m.cibles.iter_mut().enumerate() { c.saute = Some(3.5 + i as f64 * 1.3); } }
                let nb = k(0.1, match id { CHAT => 0.36, ETOILE => 0.4, BALLONS => 0.62, _ => 0.5 }, 5); let genre: &[&'static str] = match id { CHAT => &["abeille"], BALCON => &["linge", "linge", "pigeon"], BALLONS => &["pigeon", "nuage"], ETOILE => &["nuage", "chauve"], _ => &["abeille", "pigeon"] };
                for i in 0..nb { let g = genre[i % genre.len()]; let q = i as f64 / nb.max(1) as f64; let sens = if i % 2 > 0 { -1. } else { 1. }; let base = Danger { g, x: 99., y: 5., ..Danger::default() }; m.dangers.push(match g {
                    "abeille" => { let ax = self.de.entre(1.1, 1.6); let ay = self.de.entre(0.5, 0.9); Danger { r: 0.28, cx: [0.6, -0.9, 2.4, 1.5, -1.2, 3.][i], cy: [3.4, 5.4, 3.3, 5.9, 3.2, 5.2][i], ax, ay, w: sens * 1.15 * v, ph: q * 6., ..base } }
                    "linge" => Danger { r: 0.46, cx: [1.7, -1.1][i % 2], cy: [6.1, 4.3, 3.8, 7.2][i % 4], ax: 0.9, ay: 0.3, w: 1.25 * v, ph: q * 6., ..base },
                    "nuage" => Danger { r: 0.68, cx: 0., cy: [5.6, 4.8, 6.4][i % 3], ax: 3., ay: 0.3, w: 0.55 * v, ph: q * 6. + 2., ..base },
                    _ => Danger { r: 0.36, sens, y0: self.de.entre(3.8, 6.8), vit: 2.1 * v, pause: 1.5 + i as f64 * 1.7, ..base },
                }); }
                m.duree = (9. + t as f64 * match id { OISILLONS => 4.6, ETOILE => 7.5, _ => 5. }) / (1. + 0.04 * d) + 2.;
            }
            Lance => {
                (m.me.x, m.me.y) = (0., 3.); m.places = p.iter().map(|q| (*q, false)).collect(); m.gens = s.gens.iter().map(|q| Gens { x: q[0], y: q[1], x0: q[0], sec: 0., tremp: 0., fixe: false }).collect(); m.max = k(2., 0.55, p.len() - 1); m.pas = (2.1 / v).max(0.5); m.att = 1.2;
                if id == FLEURS { let nb = k(3., 0.7, p.len()); for q in self.de.melange(&p[..nb]) { m.cibles.push(Cible { x: q[0], y: q[1], plein: 1.7 + 0.07 * d, ..Cible::default() }); } m.total = nb as i32; m.duree = 6. + nb as f64 * (3.3 + 0.02 * d); }
                else if id == DRAGON { m.cibles.push(Cible { x: 1.6, y: 3.3, x0: 1.6, plein: 5. + 0.3 * d, amp: (0.5 + 0.3 * d).min(1.7), ..Cible::default() }); m.total = 1; m.reste = 99; m.hoquet = 2.2; m.duree = 19. + 1.6 * d; }
                else { let g = id == GATEAU; let total = if g { k(8., 1.7, INF) } else { k(5., 1.15, INF) }; m.total = total as i32; m.reste = m.total; let nb = total.min(if g { p.len() } else { 2 }); if g { m.max = p.len(); } let tous: Vec<usize> = (0..p.len()).collect(); for i in 0..nb { let j = if n < 3 && id == BARBECUE { i } else { self.de.melange(&tous)[i] }; self.allumer(&mut m, j, 0.1); } m.duree = 6. + m.total as f64 * (if g { 1.55 } else { 2.2 }) / (1. + 0.1 * d); }
                if id == MAISON { let tous: Vec<usize> = (0..p.len()).collect(); let l: Vec<usize> = self.de.melange(&tous).into_iter().filter(|i| !m.places[*i].1).take(k(1., 0.34, 3)).collect(); for i in &l { m.places[*i].1 = true; m.gens.push(Gens { x: p[*i][0], y: p[*i][1], x0: p[*i][0], sec: 0., tremp: 0., fixe: true }); } m.max = m.max.min(p.len() - l.len()); }
            }
            Toile => {
                m.me = Moi { x: 0., y: TOILE_Y, w: (0.98 - 0.035 * d).max(0.52), ..Moi::default() }; m.g = (if id == DANSEUSE { 4.6 } else { 3. }) * pow(v, if id == CHATONS || id == PIANO { 1.45 } else { 1.15 }); m.total = match id { CHATONS => k(3., 1.05, INF), OEUFS => k(4., 0.9, INF), LESSIVE => k(4., 1.15, INF), _ => k(4., 1.05, INF) } as i32; m.pas = ((if id == LESSIVE { 1.75 } else { 2.25 }) / v).max(0.5); m.att = 0.7; m.duree = 11. + m.total as f64 * m.pas * 1.75; m.danse = if d >= 4. { 2 } else { 1 };
            }
        }
        self.but = [m.me.x, m.me.y]; m
    }
    fn cible(&mut self, m: &Mission, p: P) -> Cible { let c = Cible { x: p[0], y: p[1], x0: p[0], y0: p[1], ph: self.de.un() * 6., ..Cible::default() }; if m.id == BALLONS { Cible { vol: 0.3 * m.v, amp: (0.5 + m.d * 0.14).min(1.5), ..c } } else { c } }
    fn allumer(&mut self, m: &mut Mission, i: usize, att: f64) { let (p, pris) = m.places[i]; if pris { return; } m.places[i].1 = true; m.reste -= 1; m.no += 1; m.feux.push(Feu { id: m.no, x: p[0], y: p[1], i, f: -att, max: if m.id == GATEAU { 0.6 } else { 1.15 } }); if self.phase == Phase::Agit { self.evts.push(Evt::Allume); } }
    /// un objet part : on sait d'avance où il tombera, pour que ce soit toujours rattrapable
    fn lancer(&mut self, m: &mut Mission) {
        let p = self.de.tire(SECOURS[m.id].places); let id = m.id; let k = match id { PIANO => if m.jets.is_empty() { "coussin" } else { self.de.tire(&OBJETS) }, LESSIVE => self.de.tire(&LINGE), OEUFS => if m.d >= 0.9 && self.de.un() < (0.16 + 0.03 * m.d).min(0.36) { "botte" } else { "oeuf" }, DANSEUSE => "danseuse", _ => "chaton" };
        let mut o = Jet { k, x: p[0], y: p[1], x0: p[0], vx: 0., vy: 0., g: m.g * poids(k), t: if id == CHATONS { -0.8 } else { -0.55 }, etat: Vol::Pret, i: m.jets.len() + 1, ph: self.de.un() * 6., but: 0., roule: false, saut: 0., ec: 0. };
        let portee = (3.2 * m.pas + 0.07 * m.d).min(4.6); let but = borne(m.der + self.de.entre(-1., 1.) * portee, -2.4, 3.9); o.but = if (but - m.der).abs() < 0.7 { borne(m.der + if m.der > 0.3 { -1.4 } else { 1.4 }, -2.4, 3.9) } else { but };
        if id == OEUFS { let c = if self.de.un() < 0.5 { -1. } else { 1. }; o.x = 1.4 + c * 0.5; o.x0 = o.x; o.but = if c < 0. { self.de.entre(-2.3, -0.9) } else { self.de.entre(3.7, 4.1) }; if self.de.un() < 0.5 { o.but = self.de.entre(0.1, 2.8); } o.roule = true; o.t = 0.; }
        m.der = o.but; if id == CHATONS { o.saut = 2.1; } if id == DANSEUSE { o.saut = 1.5; } m.jets.push(o); self.evts.push(Evt::Annonce(m.jets.len() - 1));
    }
    /// un pas d'un secours ; vrai quand tout le monde est tiré d'affaire
    fn agir(&mut self, m: &mut Mission, dt: f64) -> bool {
        m.t += dt; m.choc = (m.choc - dt).max(0.); m.calme -= dt / m.duree; let gagner = |c: &mut f64, v: f64| *c = (*c + v).min(1.);
        match m.outil {
            Echelle => {
                self.but = [borne(self.but[0], -BORD + 0.4, BORD), borne(self.but[1], 1.15, HAUT)]; let b = self.but; let me = &mut m.me;
                if m.choc < 1. { let (mut x, mut y) = ((b[0] - me.x) * 7., (b[1] - me.y) * 7.); let l = hypot(x, y); if l > m.vm { x *= m.vm / l; y *= m.vm / l; } let a = 1. - exp(-dt * 11.); me.vx += (x - me.vx) * a; me.vy += (y - me.vy) * a; } else { me.vx *= 1. - dt * 3.; me.vy *= 1. - dt * 3.; } me.x = borne(me.x + me.vx * dt, -BORD + 0.4, BORD); me.y = borne(me.y + me.vy * dt, 1.15, HAUT); let me = *me;
                let mut porte: Vec<usize> = (0..m.cibles.len()).filter(|i| m.cibles[*i].etat == Etat::Porte).collect(); let la = m.cibles.iter().filter(|c| c.etat == Etat::Attend).count();
                if m.reste > 0 && la < 3 { m.att -= dt; if m.att < 0. { let l: Vec<P> = SECOURS[m.id].places.iter().copied().filter(|p| hypot(p[0] - me.x, p[1] - me.y) > 1.4 && libre(m, p)).collect(); if !l.is_empty() { let p = self.de.tire(&l); let c = self.cible(m, p); m.reste -= 1; m.att = 1.; m.cibles.push(c); self.evts.push(Evt::Encore); } } }
                for i in 0..m.cibles.len() {
                    if m.cibles[i].etat != Etat::Attend { continue; } let (t, v) = (m.t, m.v); let c = &mut m.cibles[i]; if c.vol > 0. { c.y = (c.y + c.vol * dt).min(HAUT - 0.9); c.x = borne(c.x0 + sin(t * 0.9 * v + c.ph) * c.amp, -1.4, 4.1); }
                    if let Some(s) = &mut c.saute { *s -= dt; if *s < 0. { *s = 4.5 / sqrt(v); let l: Vec<P> = SECOURS[m.id].places.iter().copied().filter(|p| libre(m, p)).collect(); if !l.is_empty() { let p = self.de.tire(&l); let c = &mut m.cibles[i]; c.de = [c.x, c.y]; c.x0 = p[0]; c.y0 = p[1]; c.u = 0.; self.evts.push(Evt::Bondit); } } }
                    let c = &mut m.cibles[i]; if c.u < 1. { c.u = (c.u + dt * 1.9).min(1.); c.x = c.de[0] + (c.x0 - c.de[0]) * c.u; c.y = c.de[1] + (c.y0 - c.de[1]) * c.u + sin(c.u * PI) * 0.8; }
                    if porte.len() < 2 && hypot(c.x - me.x, (c.y - me.y - 0.15) * 0.9) < 0.7 { c.etat = Etat::Porte; porte.push(i); gagner(&mut m.calme, 0.06); self.evts.push(Evt::Prend(i, porte.len())); }
                }
                if !porte.is_empty() { for i in 0..m.lache.len() { let l = m.lache[i]; if m.pris[i] || hypot(l[0] - me.x, l[1] - me.y) > 0.95 { continue; } let nb = if m.id == ETOILE { 1 } else { porte.len() }; for j in porte.drain(..nb) { let c = &mut m.cibles[j]; c.etat = Etat::Sauve; c.ou = i; c.rang = m.fait; m.fait += 1; self.evts.push(Evt::Pose(j, m.fait)); } if m.id == ETOILE { m.pris[i] = true; } break; } }
                for i in 0..m.dangers.len() {
                    let q = &mut m.dangers[i]; if q.vit > 0. { if q.pause > 0. { q.pause -= dt; if q.pause <= 0. { q.x = -q.sens * 7.5; q.y1 = borne(me.y + self.de.entre(-1., 1.), 3., 7.6); self.evts.push(Evt::Crie(q.g)); } } else { q.x += q.sens * q.vit * dt; q.y = q.y1 + sin(m.t * 3. + q.y0) * 0.3; if q.x.abs() > 8. { q.x = 99.; q.pause = self.de.entre(1.5, 3.) / m.v; } } }
                    else { let a = m.t * q.w + q.ph; q.x = q.cx + sin(a) * q.ax; q.y = if q.g == "linge" { q.cy - 0.25 * cos(a * 2.) } else { q.cy + sin(a * if q.g == "nuage" { 1.7 } else { 2. }) * q.ay }; }
                    let l = hypot(q.x - me.x, q.y - me.y); if m.choc <= 0. && l < q.r + 0.42 { let k = if l > 0. { l } else { 1. }; m.choc = 1.25; m.me.vx = (me.x - q.x) / k * 4.6; m.me.vy = (me.y - q.y) / k * 4.6; m.calme -= 0.13; self.evts.push(Evt::Pique(i)); }
                }
                m.fait >= m.total
            }
            Lance => {
                self.but = [borne(self.but[0], -1.5, BORD), borne(self.but[1], 0.7, HAUT)]; let a = 1. - exp(-dt * 13.); let (x, y) = (self.but[0] - m.me.x, self.but[1] - m.me.y); let l = hypot(x, y); let mx = 13. * dt; m.me.vx = 0.; m.me.vy = 0.; let k = (mx / if l * a > 0. { l * a } else { 1. }).min(1.) * a; m.me.x += x * k; m.me.y += y * k; let e = 1. - exp(-dt * 9.); m.eau[0] += (m.me.x - m.eau[0]) * e; m.eau[1] += (m.me.y - m.eau[1]) * e; let w = m.eau; let touche = |x: f64, y: f64, r: f64| hypot(x - w[0], y - w[1]) < r;
                m.mouille = 0; let mut morts = vec![]; for f in &mut m.feux { if f.f <= 0. { f.f += dt; if f.f > 0. { f.f = 0.25; } continue; } f.f = f.max.min(f.f + dt * (if f.f < f.max * 0.75 { 0.42 } else { 0.09 }) * sqrt(m.v)); if touche(f.x, f.y, 0.66) { f.f -= dt * if m.id == GATEAU { 1.9 } else { 1.45 }; m.mouille = 1; if f.f <= 0. { morts.push(f.id); m.places[f.i].1 = false; if m.id != DRAGON { m.fait += 1; } gagner(&mut m.calme, 0.03); self.evts.push(Evt::Eteint(f.x, f.y, m.fait)); } } }
                m.feux.retain(|f| !morts.contains(&f.id)); let vifs = m.feux.len(); m.calme -= if m.id == DRAGON { vifs as f64 * 0.006 * dt } else { vifs as f64 * 0.0009 * m.d * dt };
                for i in 0..m.cibles.len() { let c = &mut m.cibles[i]; if c.amp > 0. { c.x = c.x0 + sin(m.t * 0.75 * m.v) * c.amp; } if c.etat != Etat::Attend { continue; } if touche(c.x, c.y, 0.78) { c.soif -= dt / c.plein; m.mouille = 2; c.boit = 0.2; if c.soif <= 0. { c.soif = 0.; c.etat = Etat::Sauve; m.fait += 1; self.evts.push(Evt::Boit(i, m.fait)); } } else { c.boit = (c.boit - dt).max(0.); c.soif = (c.soif + dt * 0.025 * m.v).min(1.); } }
                for (i, g) in m.gens.iter_mut().enumerate() { if !g.fixe && m.d >= 1. && m.id == BARBECUE { g.x = g.x0 + sin(m.t * 1.1 * m.v) * 1.5 + 0.6; } g.sec = (g.sec - dt).max(0.); if g.sec == 0. && touche(g.x, g.y, 0.5) { g.tremp += dt; if g.tremp > 0.28 { g.sec = 1.8; g.tremp = 0.; m.calme -= 0.08; self.evts.push(Evt::Mouille(i)); } } else { g.tremp = (g.tremp - dt).max(0.); } }
                let vides = |m: &Mission| (0..m.places.len()).filter(|i| !m.places[*i].1).collect::<Vec<_>>();
                if m.id == DRAGON { if m.cibles[0].etat == Etat::Attend { m.hoquet -= dt; if m.hoquet < 0. { m.hoquet = (2.9 / m.v).max(1.1); let l = vides(m); self.evts.push(Evt::Hoquet); if !l.is_empty() && vifs < m.max + 1 { let i = self.de.tire(&l); self.allumer(m, i, 0.55); } } } return m.cibles[0].etat == Etat::Sauve && m.feux.is_empty(); }
                if m.id == FLEURS { return m.fait >= m.total; }
                if m.reste > 0 && vifs < m.max { m.att -= dt; if m.att < 0. || vifs == 0 { m.att = m.pas; let l = vides(m); if !l.is_empty() { let i = self.de.tire(&l); self.allumer(m, i, 0.85); } } }
                m.fait >= m.total
            }
            Toile => {
                self.but = [borne(self.but[0], -2.5, BORD), TOILE_Y]; let vx = borne((self.but[0] - m.me.x) * 11., -8.6, 8.6); m.me.vx += (vx - m.me.vx) * (1. - exp(-dt * 16.)); m.me.x = borne(m.me.x + m.me.vx * dt, -2.5, BORD);
                let en_l_air = |o: &&Jet| matches!(o.etat, Vol::Pret | Vol::Tombe); let dehors = m.jets.iter().filter(en_l_air).count(); let bons = m.jets.iter().filter(en_l_air).filter(|o| o.k != "botte").count() as i32; m.att -= dt;
                if m.id == DANSEUSE { if dehors < m.danse && m.att < 0. { self.lancer(m); m.att = 1.3; } } else if m.att < 0. && (m.fait + bons < m.total || m.fait < m.total && dehors == 0) { self.lancer(m); m.att = m.pas; }
                for i in 0..m.jets.len() {
                    let me = m.me; let o = &mut m.jets[i]; if !matches!(o.etat, Vol::Pret | Vol::Tombe) { continue; } o.t += dt;
                    if o.etat == Vol::Pret { if o.roule { let e = o.but - o.x; o.x += (if e > 0. { 1. } else if e < 0. { -1. } else { 0. }) * 2.1 * sqrt(m.v) * dt; if (o.but - o.x).abs() < 0.06 { o.etat = Vol::Tombe; o.x = o.but; o.vy = 0.7; self.evts.push(Evt::Saute(i)); } } else if o.t >= 0. { o.etat = Vol::Tombe; o.vy = o.saut; let b = o.but; viser(o, b); self.evts.push(Evt::Saute(i)); } continue; }
                    let av = o.y; if m.id == LESSIVE { let vt = 1.75 * pow(m.v, 1.25); o.vy += (-vt - o.vy) * dt * 3.; o.y += o.vy * dt; let u = borne((8. - o.y) / 5., 0., 1.); o.x = borne(o.x0 + (o.but - o.x0) * u + sin(o.t * 2.3 + o.ph) * (1.15 - 0.5 * u), -2.5, BORD); } else { o.vy -= o.g * dt; o.y += o.vy * dt; o.x += o.vx * dt; }
                    if o.vy < 0. && av >= TOILE_Y && o.y < TOILE_Y && (o.x - me.x).abs() < me.w + 0.12 { o.ec = o.x - me.x;
                        if o.k == "botte" { o.etat = Vol::Pris; m.calme -= 0.16; self.evts.push(Evt::Botte(i)); }
                        else if o.k == "danseuse" { m.fait += 1; o.y = TOILE_Y; o.vy = sqrt(2. * o.g * self.de.entre(3.4, 5.2)); let q = 2. * o.vy / o.g; let but = borne(o.x + self.de.entre(-1., 1.) * (q * 4.4).min(5.), -2.4, 3.9); let x = o.x; viser(o, if (but - x).abs() < 1. { borne(x + if x > 0. { -1.6 } else { 1.6 }, -2.4, 3.9) } else { but }); gagner(&mut m.calme, 0.025); self.evts.push(Evt::Rebond(i, m.fait)); if m.fait >= m.total { o.etat = Vol::Pris; } }
                        else { o.etat = Vol::Pris; m.fait += 1; gagner(&mut m.calme, 0.025); self.evts.push(Evt::Rattrape(i, m.fait)); } }
                    else if o.y < 0.35 { o.y = 0.35; o.etat = Vol::Terre; if o.k == "botte" { self.evts.push(Evt::BotteTerre(i)); } else { m.calme -= 0.27; m.att = m.att.max(0.5); self.evts.push(Evt::Rate(i)); } }
                }
                m.fait >= m.total
            }
        }
    }
    fn passer(&mut self, p: Phase) { self.phase = p; self.t = 0.; self.evts.push(match p { Phase::Route => Evt::Route, Phase::Arrive => Evt::Arrive, Phase::Agit => Evt::Agit, Phase::Bravo => Evt::Bravo, Phase::Perdu => Evt::Perdu, _ => Evt::Fin }); }
    pub fn debut(&mut self, id: Option<usize>) { let id = id.unwrap_or_else(|| self.choisir(0)); self.m = Some(self.preparer(id, 0)); self.passer(Phase::Route); }
    /// ouvre tout de suite une situation, à la difficulté du n-ième secours
    pub fn forcer(&mut self, id: usize, n: usize) { self.n = n; self.m = Some(self.preparer(id, n)); if self.ordre.is_empty() { self.ordre = vec![0, 2, 1]; } self.passer(Phase::Arrive); }
    pub fn avance(&mut self, dt: f64) {
        self.t += dt; if self.m.is_none() { return; }
        match self.phase {
            Phase::Agit => { let mut m = self.m.take().unwrap(); let fini = self.agir(&mut m, dt); if !fini { m.calme = m.calme.max(0.); } let calme = m.calme; self.m = Some(m); if fini { self.sauves += 1; self.serie += 1; self.passer(Phase::Bravo); if self.serie % 5 == 0 && self.coeurs < COEURS { self.coeurs += 1; self.evts.push(Evt::Coeur); } } else if calme <= 0. { self.coeurs -= 1; self.serie = 0; self.passer(Phase::Perdu); } }
            Phase::Arrive => if self.t > T_ARRIVE { self.passer(Phase::Agit); },
            Phase::Bravo | Phase::Perdu => if self.t > if self.phase == Phase::Bravo { T_BRAVO } else { T_RATE } { if self.coeurs <= 0 { self.passer(Phase::Fin); return; } self.n += 1; let id = self.choisir(self.n); self.m = Some(self.preparer(id, self.n)); self.passer(Phase::Route); },
            Phase::Route => if self.t > T_ROUTE { self.passer(Phase::Arrive); }, _ => {}
        }
    }
    /// un joueur automatique : adresse de 0 (maladroit) à 1
    pub fn robot(&mut self, a: f64) {
        if self.phase != Phase::Agit { return; } let Some(m) = &self.m else { return }; let me = m.me; let (mut x, mut y) = (me.x, me.y); let loin = |p: &P| hypot(p[0] - me.x, p[1] - me.y);
        fn pres<T: Copy>(l: &[T], f: impl Fn(&T) -> f64) -> Option<T> { let mut r = *l.first()?; for o in l { if f(o) < f(&r) { r = *o; } } Some(r) } let ou = |e: Etat| m.cibles.iter().filter(|c| c.etat == e).map(|c| [c.x, c.y]).collect::<Vec<P>>();
        match m.outil {
            Echelle => { let (p, att) = (ou(Etat::Porte), ou(Etat::Attend)); let c = if !p.is_empty() && (att.is_empty() || p.len() > 1 || m.id == ETOILE) { let l: Vec<P> = m.lache.iter().zip(&m.pris).filter(|l| !*l.1).map(|l| *l.0).collect(); pres(&l, loin) } else { pres(&att, loin) }; if let Some(c) = c { [x, y] = c; } let s = 1.4 + a; let l = hypot(x - me.x, y - me.y); if l > s { x = me.x + (x - me.x) * s / l; y = me.y + (y - me.y) * s / l; }
                for q in &m.dangers { let (dx, dy) = (me.x - q.x, me.y - q.y); let e = hypot(dx, dy); if e < 1.7 && self.de.un() < 0.3 + a { let k = (1.7 - e) * 1.6 * a; let e = e.max(1e-9); x += (dx / e - dy / e * 0.7) * k; y += (dy / e + dx / e * 0.7) * k; } } }
            Lance => { let mut l: Vec<P> = m.feux.iter().filter(|f| f.f > 0.).map(|f| [f.x, f.y]).collect(); l.extend(ou(Etat::Attend)); if let Some(c) = pres(&l, loin) { [x, y] = c; } }
            Toile => { let l: Vec<Jet> = m.jets.iter().copied().filter(|o| matches!(o.etat, Vol::Pret | Vol::Tombe) && o.k != "botte").collect(); if let Some(o) = pres(&l, |o| if o.etat == Vol::Pret { 99. } else if o.vy > 0. { 30. + o.y } else { o.y }) { x = if m.id == LESSIVE { o.x + (o.but - o.x) * 0.25 } else if o.vy > 0. || o.y > 5.5 && a < 0.5 { o.x } else { o.x + o.vx * ((o.vy + sqrt((o.vy * o.vy + 2. * o.g * (o.y - TOILE_Y)).max(0.))) / o.g).max(0.) }; } }
        }
        // une main : un temps de réaction, un geste pas trop vif
        self.r[0] += (x - self.r[0]) * 0.11; self.r[1] += (y - self.r[1]) * 0.11; let x = self.r[0] + (1. - a) * sin(self.t * 2.1 + self.n as f64) * 0.75; let y = self.r[1] + (1. - a) * cos(self.t * 1.7) * 0.6; let (dx, dy) = (x - self.but[0], y - self.but[1]); let l = hypot(dx, dy); let mx = 0.03 + a * 0.11; let k = if l > mx { mx / l } else { 1. }; self.but[0] += dx * k; self.but[1] += dy * k;
    }
}
