//! Les règles de Paf : balle, joueurs, adversaire, points, sans affichage ni son. Ce qui s'est passé est rendu dans `faits`.
//! Tout avance par pas fixes de `TIC` : une partie est la même à 30, 60 ou 120 images par seconde. La balle elle-même est dans `physique.rs`.
//! Une frappe se prépare : la touche choisit l'instant où la raquette rencontrera la balle, sur sa trajectoire réelle (`Elan`) ; le geste a donc le temps d'arriver.
use super::physique::*;
pub use super::physique::{R, V3};
pub const TIC: f64 = 2. * PAS;
/// jusqu'où un joueur peut frapper, à plat
pub const PORTEE: f64 = 1.3;
pub const JEUX: u32 = 2;
/// une balle rapide laisse au geste au moins ce temps, et jamais plus que `ELAN`
const VIF: f64 = 0.13;
const ELAN: f64 = 0.42;
/// une touche un peu en avance compte encore, aussi longtemps
const TAMPON: f64 = 0.42;
/// place d'un joueur : assez loin du filet et des vitres pour n'y rentrer ni le ventre ni les coudes
pub const BORD_X: f64 = 4.55;
pub const BORD_FILET: f64 = 0.85;
pub const BORD_FOND: f64 = 9.45;
/// au service, distance permise à la ligne du milieu
const SERVICE: (f64, f64) = (0.45, 4.);

/// un niveau : vitesse de course, fautes, précision, vitesse de balle, envie de smasher, réaction, volée, effet, place d'attente
pub struct Niveau { pub nom: &'static str, vit: f64, faute: f64, vise: f64, tir: f64, smash: f64, reac: f64, volee: bool, effet: f64, place: f64 }
pub const NIVEAUX: [Niveau; 3] = [
    Niveau { nom: "Facile", vit: 3.5, faute: 0.213, vise: 0.35, tir: 0.95, smash: 0.2, reac: 0.36, volee: false, effet: 0., place: -6.6 },
    Niveau { nom: "Moyen", vit: 4.15, faute: 0.192, vise: 0.55, tir: 1.1, smash: 0.5, reac: 0.25, volee: false, effet: 0.15, place: -6.35 },
    Niveau { nom: "Difficile", vit: 4.47, faute: 0.193, vise: 0.64, tir: 1.12, smash: 0.85, reac: 0.14, volee: true, effet: 0.16, place: -5.9 },
];
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Coup { Rien, Drive, Volee, Lob, Smash, Service }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Phase { Service, Jeu, Fini }
#[derive(Clone, Copy, PartialEq)] enum Faute { Non, Filet, Long }
/// ce qui vient de se passer, pour les bruits, la poussière et les messages. `force` : de 0 (à peine) à 1 (le plus fort)
#[derive(Clone, Debug)]
pub enum Fait {
    Frappe { coup: Coup, echange: u32, moi: bool, ou: V3, force: f64 },
    Contact(Contact),
    /// un geste dans le vide
    Rate { moi: bool },
    /// un pied se pose ; `force` de 0 à 1
    Pas { moi: bool, force: f64 },
    /// le service a touché la bande avant de bien tomber : on le rejoue
    Let,
    Point { moi: bool, jeu: bool, dit: &'static str },
    Fin { gagne: bool, points: f64 },
}
/// touches tenues
#[derive(Clone, Copy, Default)] pub struct Touches { pub gauche: bool, pub droite: bool, pub haut: bool, pub bas: bool }
/// un coup en route : dans `reste` secondes, la raquette touchera la balle en `ou` (dans le monde)
#[derive(Clone, Copy, Debug)] pub struct Elan { pub coup: Coup, pub ou: V3, pub reste: f64, pub duree: f64 }
#[derive(Clone)]
pub struct Joueur {
    pub cote: f64, pub p: V3, pub v: V3,
    pub elan: Option<Elan>, /// de 1 à 0 après la frappe
    pub frappe: f64, pub cote_frappe: f64, pub coup: Coup, /// où la balle a été touchée, dans le repère du joueur
    pub ou: V3, pub joie: f64, pub tampon: f64, pub voulu: Coup, but: Option<But>, attente: Option<f64>,
}
#[derive(Clone, Copy)] struct But { x: f64, z: f64, y: f64, t: f64 }
#[derive(Clone)]
pub struct Balle { pub vol: Vol, avant: V3, /// place à l'instant affiché, entre deux pas
    pub p: V3, pub tient: Option<usize>, pub dernier: usize, pub rebonds: u32, filet: bool, pub sortie: bool, service: bool, smash: bool }
#[derive(Clone, Copy, Default)] pub struct Repere { pub vu: bool, pub p: V3, pub u: f64 }
struct Jouable { t: f64, p: V3 }
pub struct Match {
    pub niveau: usize, pub joueurs: [Joueur; 2], pub balle: Balle, pub repere: Repere, pub points: [u32; 2], pub jeux: [u32; 2], pub sert: usize, joues: u32, pub perdus: u32, pub echange: u32, pub long: u32,
    pub phase: Phase, attente: f64, fini: bool, pub secousse: f64, pub temps: f64, reste: f64, pub terminee: bool, pub faits: Vec<Fait>, alea: Box<dyn FnMut() -> f64>,
}

fn signe(v: f64) -> f64 { if v > 0. { 1. } else if v < 0. { -1. } else { 0. } }
fn ou1(v: f64) -> f64 { if v == 0. { 1. } else { v } }
fn borne(v: f64, a: f64, b: f64) -> f64 { a.max(b.min(v)) }
fn hyp(a: f64, b: f64) -> f64 { (a * a + b * b).sqrt() }
fn entre(a: f64, b: f64, r: f64) -> f64 { a + r * (b - a) }
fn mel(a: V3, b: V3, t: f64) -> V3 { [entre(a[0], b[0], t), entre(a[1], b[1], t), entre(a[2], b[2], t)] }
/// la main qui tient la balle avant de servir
pub fn main_de(o: &Joueur) -> V3 { [o.p[0] - o.cote * 0.02, 0.84, o.p[2] - o.cote * 0.4] }
/// là où la balle du service est frappée : après un rebond, à la hanche
fn point_service(o: &Joueur) -> V3 { [o.p[0] + o.cote * 0.62, 0.72, o.p[2] - o.cote * 0.42] }
/// contre une vitre, ni le bras ni la raquette n'ont de place : mieux vaut laisser la balle en revenir
fn serre(p: V3) -> f64 { ((p[2].abs() - 9.15).max(0.) + (p[0].abs() - 4.65).max(0.)) * 5. }
/// ce que des jambes peuvent donner, en m/s² : courir, puis se ranger pour frapper
const COURSE: f64 = 27.;
const FENTE: f64 = 32.;
/// une course a un élan et un freinage : on n'atteint pas sa vitesse d'un coup
fn bouger(o: &mut Joueur, dx: f64, dz: f64, sp: f64) {
    const K: f64 = 0.0876; // 1 − exp(−11 × TIC)
    let (ax, az) = ((dx * sp - o.v[0]) * K, (dz * sp - o.v[2]) * K); let k = (COURSE * TIC / hyp(ax, az).max(1e-9)).min(1.); o.v[0] += ax * k; o.v[2] += az * k; avancer_corps(o);
}
fn avancer_corps(o: &mut Joueur) {
    for i in [0, 2] { o.p[i] += o.v[i] * TIC; }
    let x = borne(o.p[0], -BORD_X, BORD_X); let z = o.cote * borne(o.p[2] * o.cote, BORD_FILET, BORD_FOND);
    if x != o.p[0] { o.p[0] = x; o.v[0] = 0.; } if z != o.p[2] { o.p[2] = z; o.v[2] = 0.; }
}
/// pendant l'élan, le joueur glisse vers la place d'où il frappe bien : la balle à côté de lui, un peu devant
fn se_placer(o: &mut Joueur, vit: f64) -> bool {
    let Some(e) = o.elan else { return false };
    let (dx, dz) = a_faire(o, e.ou); let t = e.reste.max(0.06);
    // la poussée la plus douce qui l'amène là juste à temps, sans l'y arrêter net
    let (mut ax, mut az) = (3. * (dx - o.v[0] * t) / (t * t), 3. * (dz - o.v[2] * t) / (t * t)); let k = (FENTE / hyp(ax, az).max(1e-9)).min(1.); ax *= k; az *= k;
    o.v[0] += ax * TIC; o.v[2] += az * TIC; let v = hyp(o.v[0], o.v[2]); if v > vit { let k = (vit / v).max(1. - 12. * TIC); o.v[0] *= k; o.v[2] *= k; } avancer_corps(o); true
}
/// de combien se décaler pour bien frapper une balle en `ou`
fn a_faire(o: &Joueur, ou: V3) -> (f64, f64) { let c = if ou[0] > o.p[0] { 1. } else { -1. }; (ou[0] - c * 0.62 - o.p[0], ou[2] + o.cote * 0.4 - o.p[2]) }
/// le corps a-t-il le temps de s'y ranger sans bondir ?
fn a_le_temps(o: &Joueur, ou: V3, t: f64) -> bool { let (dx, dz) = a_faire(o, ou); hyp(dx - o.v[0] * t * 0.6, dz - o.v[2] * t * 0.6) < 0.08 + 3.2 * t }

impl Match {
    /// où sera ce joueur quand sa raquette touchera la balle : le geste se règle dessus, pour ne pas refaire le chemin que les jambes font déjà
    pub fn arrivee(&self, i: usize) -> V3 { let mut o = self.joueurs[i].clone(); if self.balle.tient == Some(i) { return o.p; } let vit = self.allure(i); while let Some(e) = &mut o.elan { e.reste -= TIC; if e.reste < 0.5 * TIC { break; } se_placer(&mut o, vit); } o.p }
    fn allure(&self, i: usize) -> f64 { if i == 0 { 4. } else { NIVEAUX[self.niveau].vit } }
    /// `alea` rend un nombre entre 0 et 1, à chaque tirage des règles
    pub fn nouveau(niveau: usize, alea: Box<dyn FnMut() -> f64>) -> Self {
        let j = |cote: f64| Joueur { cote, p: [0., 0., cote * 7.], v: [0.; 3], elan: None, frappe: 0., cote_frappe: 0., coup: Coup::Rien, ou: [0., 1., 0.6], joie: 0., tampon: 0., voulu: Coup::Rien, but: None, attente: None };
        let nul = Vol { p: [0.; 3], v: [0.; 3], w: [0.; 3] };
        let mut m = Match { niveau, joueurs: [j(1.), j(-1.)], balle: Balle { vol: nul, avant: [0.; 3], p: [0.; 3], tient: None, dernier: 0, rebonds: 0, filet: false, sortie: false, service: false, smash: false }, repere: Repere::default(), points: [0; 2], jeux: [0; 2], sert: 0, joues: 0, perdus: 0, echange: 0, long: 0, phase: Phase::Service, attente: 0., fini: false, secousse: 0., temps: 0., reste: 0., terminee: false, faits: vec![], alea };
        m.servir(); m
    }
    /// où chacun se tient au début du point qui vient
    fn depart(&self, i: usize) -> V3 { let droite = if self.joues % 2 == 0 { 1. } else { -1. }; let c = self.joueurs[self.sert].cote; if i == self.sert { [c * droite * 1.6, 0., c * 8.2] } else { [-c * droite * 1.7, 0., -c * 7.6] } }
    /// le point est fini : un temps pour la joie ou le dépit, puis chacun regagne sa place en courant, sans y être jeté
    fn regagner(&mut self) {
        for i in 0..2 { let q = self.depart(i); let o = &mut self.joueurs[i]; let (dx, dz) = (q[0] - o.p[0], q[2] - o.p[2]); let d = hyp(dx, dz); let temps = self.attente - 0.12;
            if self.fini || self.attente > 1.45 || d < 0.004 { bouger(o, 0., 0., 0.); } else { bouger(o, dx / d, dz / d, (d / temps.max(0.3) * 1.35).min(d * 5.).min(4.8)); } }
    }
    /// chacun est revenu : on peut servir sans déplacer personne d'un bloc
    fn en_place(&self) -> bool { (0..2).all(|i| { let (q, o) = (self.depart(i), &self.joueurs[i]); hyp(q[0] - o.p[0], q[2] - o.p[2]) < 0.05 }) }
    fn servir(&mut self) {
        let s = self.sert; let droite = if self.joues % 2 == 0 { 1. } else { -1. }; self.echange = 0; self.attente = if s == 1 { 1.1 } else { 0. }; self.phase = Phase::Service;
        let _ = droite; for i in 0..2 { self.joueurs[i].p = self.depart(i); }
        for j in &mut self.joueurs { j.v = [0.; 3]; j.elan = None; j.tampon = 0.; j.but = None; }
        let p = main_de(&self.joueurs[s]);
        self.balle = Balle { vol: Vol { p, v: [0.; 3], w: [0.; 3] }, avant: p, p, tient: Some(s), dernier: s, rebonds: 0, filet: false, sortie: false, service: false, smash: false };
    }
    fn point(&mut self, w: usize, dit: &'static str) {
        if self.phase == Phase::Fini { return; } self.phase = Phase::Fini; self.attente = 1.9; self.repere.vu = false; let moi = w == 0; self.long = self.long.max(self.echange); if !moi { self.perdus += 1; } self.points[w] += 1; let mut jeu = false;
        for j in &mut self.joueurs { j.elan = None; }
        if self.points[w] > 3 { self.jeux[w] += 1; self.points = [0, 0]; self.sert = 1 - self.sert; self.joues = 0; jeu = true; } else { self.joues += 1; }
        self.fini = self.jeux[w] >= JEUX; self.joueurs[0].joie = if moi { 1.7 } else { -1.7 }; self.joueurs[1].joie = -self.joueurs[0].joie; self.faits.push(Fait::Point { moi, jeu, dit });
    }
    fn a_rejouer(&mut self) { self.phase = Phase::Fini; self.attente = 1.2; self.repere.vu = false; for j in &mut self.joueurs { j.elan = None; } self.faits.push(Fait::Let); }
    fn finir(&mut self) {
        self.terminee = true; let gagne = self.jeux[0] > self.jeux[1]; let l = self.long as f64 * 10.;
        let points = if gagne { 100f64.max((self.niveau as f64 + 1.) * 1000. - self.perdus as f64 * 50. + l) } else { self.jeux[0] as f64 * 200. + l }; self.faits.push(Fait::Fin { gagne, points });
    }

    /// la raquette du joueur `i` touche la balle : elle part vers (tx, tz), tz compté depuis le filet
    fn tirer(&mut self, i: usize, coup: Coup, tx: f64, tz: f64, sp: f64, cote: f64, faute: Faute) {
        let o = &mut self.joueurs[i]; let b = &mut self.balle; b.tient = None; let p = b.vol.p; o.elan = None; o.coup = coup; o.frappe = 1.; o.cote_frappe = if p[0] > o.p[0] { 1. } else { -1. };
        o.ou = [-(p[0] - o.p[0]) * o.cote, p[1], -(p[2] - o.p[2]) * o.cote];
        let tx = borne(tx, -4.4, 4.4); let tz = borne(tz, 1.6, 9.1) * -o.cote; let (dx, dz) = (tx - p[0], tz - p[2]); let d = hyp(dx, dz);
        let (t, marge, lift) = match coup {
            Coup::Lob => (1.75, 2.1, -25.), Coup::Smash => (borne(d / (21.5 * sp), 0.3, 0.75), 0.08, 90.), Coup::Service => (0.98, 0.28, -20.),
            Coup::Volee => (borne(d / (13.4 * sp), 0.42, 1.15), 0.2, -45.), _ => (borne(d / (13.6 * sp), 0.5, 1.3), 0.26, 75.),
        };
        let w = effet(dx, dz, lift, cote); let mut v = lancer(p, w, tx, tz, t, marge);
        match faute { Faute::Non => {} Faute::Filet => v[1] = (v[1] * 0.35).min(0.8), Faute::Long => { for x in &mut v { *x *= 1.33; } v[1] += 1.6; } }
        b.vol = Vol { p, v, w }; b.dernier = i; b.rebonds = 0; b.filet = false; b.service = coup == Coup::Service; b.smash = coup == Coup::Smash; self.echange += 1; self.phase = Phase::Jeu; self.joueurs[1].but = None;
        if coup == Coup::Smash { self.secousse = 0.28; } let force = borne((norme(v) - 6.) / 18., 0.1, 1.); self.faits.push(Fait::Frappe { coup, echange: self.echange, moi: i == 0, ou: p, force });
        if i == 1 { self.viser(); } else { self.repere.vu = false; }
    }
    /// instants où la balle sera jouable de ce côté, jusqu'à `max` secondes : après un rebond, ou avant pour une volée
    fn jouables(&self, cote: f64, volee: bool, max: f64) -> Vec<Jouable> {
        let mut b = self.balle.vol; let (mut n, mut r) = (self.balle.rebonds, vec![]);
        for k in 1..=(max / TIC) as u32 {
            let mut bas = false; for _ in 0..2 { if let Some(c) = b.avancer() { if c.surface == Surface::Sortie { return r; } bas |= c.surface == Surface::Sol; } }
            let s = signe(b.p[2]); if bas && s == cote { n += 1; if n > 1 { break; } }
            if n > 0 && s == -cote { break; } // revenue de l'autre côté après son rebond : trop tard
            if s == cote && b.p[1] > 0.25 && b.p[1] < 2.6 && (n == 1 || volee && n == 0) { r.push(Jouable { t: k as f64 * TIC, p: b.p }); }
        } r
    }
    fn viser(&mut self) {
        let me = self.joueurs[0].p; let l = self.jouables(1., false, 3.6); let cout = |q: &Jouable| (q.p[1] - 0.95).abs() * 1.2 + (hyp(q.p[0] - me[0], q.p[2] - me[2]) - PORTEE * 0.6 - q.t * 5.6).max(0.) * 3. + q.t * 0.25;
        match premier(&l, cout) { None => self.repere.vu = false, Some(c) => self.repere = Repere { vu: true, p: [c.p[0], 0.02, c.p[2]], u: c.t } }
    }
    /// touche de frappe : sert, ou prépare le coup dès que la balle sera à portée
    pub fn frapper(&mut self, coup: Coup, _t: Touches) {
        if self.balle.tient == Some(0) { if self.joueurs[0].elan.is_none() { let o = &mut self.joueurs[0]; o.elan = Some(Elan { coup: Coup::Service, ou: point_service(o), reste: 0.46, duree: 0.46 }); } }
        else if self.joueurs[0].elan.is_none() { self.joueurs[0].voulu = coup; self.joueurs[0].tampon = TAMPON; }
    }
    /// cherche où la raquette peut rencontrer la balle, d'ici la fin du tampon
    fn preparer(&mut self) {
        let b = &self.balle; let me = &self.joueurs[0]; if self.phase != Phase::Jeu || b.dernier == 0 { return; }
        let l = self.jouables(1., !b.service, me.tampon.max(VIF + 2. * TIC)); let c = premier(&l, |q| { let d = hyp(q.p[0] - me.p[0] - me.v[0] * q.t * 0.5, q.p[2] - me.p[2] - me.v[2] * q.t * 0.5); if q.t < VIF || d > PORTEE || !a_le_temps(me, q.p, q.t) { 1e9 } else { (d - 0.7).abs() * 1.2 + (q.p[1] - 1.).abs() * 0.5 + q.t * 0.4 + serre(q.p) } });
        let Some(q) = c.filter(|q| q.t >= VIF && a_le_temps(me, q.p, q.t) && hyp(q.p[0] - me.p[0], q.p[2] - me.p[2]) < PORTEE + 0.6 && hyp(q.p[0] - me.p[0] - me.v[0] * q.t * 0.5, q.p[2] - me.p[2] - me.v[2] * q.t * 0.5) <= PORTEE) else { return };
        let coup = if me.voulu == Coup::Lob { Coup::Lob } else if q.p[1] > 1.6 && me.p[2] < 7.8 { Coup::Smash } else if b.rebonds == 0 && self.sans_rebond(q.t) { Coup::Volee } else { Coup::Drive };
        let e = Elan { coup, ou: q.p, reste: q.t, duree: q.t }; let o = &mut self.joueurs[0]; o.elan = Some(e); o.tampon = 0.;
    }
    fn sans_rebond(&self, t: f64) -> bool { let mut b = self.balle.vol; for _ in 0..(t / PAS) as u32 { if b.avancer().is_some_and(|c| c.surface == Surface::Sol) { return false; } } true }
    fn ma_frappe(&mut self, coup: Coup, t: Touches) {
        let dx = t.droite as i32 as f64 - t.gauche as i32 as f64; let me = &self.joueurs[0];
        if coup == Coup::Service { let s = -signe(ou1(me.p[0])); return self.tirer(0, coup, s * (2.5 + dx * s * 1.7), 5.4, 1., 0., Faute::Non); }
        let b = self.balle.vol.p; let d = hyp(b[0] - me.p[0], b[2] - me.p[2]); if d > PORTEE + 0.25 { self.joueurs[0].elan = None; self.faits.push(Fait::Rate { moi: true }); return; }
        let q = 1. - (d / PORTEE).min(1.) * 0.35; let tx = if dx != 0. { dx * 3.9 } else { borne(-self.joueurs[1].p[0] * 0.45, -2., 2.) };
        let tz = match coup { Coup::Lob => 8.6, Coup::Smash => if t.bas { 4. } else { 6.6 }, _ => if t.haut { 8.4 } else if t.bas { 3. } else { 7.2 } }; let j = (1. - q) * 1.6;
        let (a, c) = (entre(-j, j, (self.alea)()), entre(-j, j, (self.alea)())); self.tirer(0, coup, tx + a, tz + c * 0.5, if coup == Coup::Smash { 1. } else { 0.9 + q * 0.16 }, dx * 25., Faute::Non);
    }
    fn adversaire(&mut self) {
        let f = &NIVEAUX[self.niveau];
        if self.balle.tient == Some(1) { if self.joueurs[1].elan.is_none() { self.attente -= TIC; if self.attente <= 0. { let o = &mut self.joueurs[1]; o.elan = Some(Elan { coup: Coup::Service, ou: point_service(o), reste: 0.46, duree: 0.46 }); } } return; }
        if self.balle.dernier == 0 && self.phase == Phase::Jeu {
            if self.joueurs[1].but.is_none() {
                let a = self.joueurs[1].attente.unwrap_or(f.reac) - TIC; self.joueurs[1].attente = Some(a); if a > 0. { return bouger(&mut self.joueurs[1], 0., 0., 0.); } self.joueurs[1].attente = None;
                let l = self.jouables(-1., f.volee && !self.balle.service, 3.6); let o = self.joueurs[1].p; let haute = (self.alea)() < f.smash;
                let c = premier(&l, |q| (hyp(q.p[0] - o[0], q.p[2] - o[2]) - 0.7 - q.t * f.vit * 0.92).max(0.) * 8. + (q.p[1] - if q.p[1] > 1.6 && q.p[2].abs() < 6. && haute { 2.1 } else { 1. }).abs() + q.t * 0.12 + if q.t < 0.12 { 9. } else { 0. } + serre(q.p));
                self.joueurs[1].but = Some(match c { None => But { x: o[0], z: o[2], y: 9., t: 9. }, Some(q) => But { x: q.p[0], z: q.p[2], y: q.p[1], t: q.t } });
            }
            let mut g = self.joueurs[1].but.unwrap(); g.t -= TIC; self.joueurs[1].but = Some(g); let o = &mut self.joueurs[1];
            if o.elan.is_none() && g.y < 9. && g.t <= ELAN && g.t > 0. && hyp(g.x - o.p[0], g.z - o.p[2]) - g.t * f.vit < 1.35 { self.choisir(g); }
            let o = &mut self.joueurs[1]; if se_placer(o, f.vit) { return; }
            let c = if g.x > o.p[0] { 0.55 } else { -0.55 }; let (dx, dz) = (g.x - c - o.p[0], g.z - 0.35 - o.p[2]); let d = hyp(dx, dz); let (ux, uz) = if d > 0.08 { (dx / d, dz / d) } else { (0., 0.) }; bouger(o, ux, uz, f.vit.min(d * 7.));
        } else { let o = &mut self.joueurs[1]; let hx = borne(self.balle.vol.p[0] * 0.3, -1.6, 1.6); let (dx, dz) = (hx - o.p[0], f.place - o.p[2]); let d = hyp(dx, dz); let (ux, uz) = if d > 0.1 { (dx / d, dz / d) } else { (0., 0.) }; bouger(o, ux, uz, (f.vit * 0.75).min(d * 4.)); o.but = None; }
    }
    /// l'adversaire décide de son coup avant de le jouer : son geste l'annonce
    fn choisir(&mut self, g: But) {
        let f = &NIVEAUX[self.niveau]; let moi = self.joueurs[0].p; let a = &mut self.alea;
        let coup = if g.y > 1.6 && g.z.abs() < 7. && a() < f.smash.max(0.35) { Coup::Smash } else if a() < if moi[2] < 4. { 0.5 } else { 0.12 } { Coup::Lob } else { Coup::Drive };
        let coup = if coup == Coup::Drive && self.balle.rebonds == 0 && self.sans_rebond(g.t) { Coup::Volee } else { coup }; self.joueurs[1].elan = Some(Elan { coup, ou: [g.x, g.y, g.z], reste: g.t + TIC, duree: g.t + TIC }); // le pas en cours sera décompté avec l'élan
    }
    fn sa_frappe(&mut self, coup: Coup) {
        let f = &NIVEAUX[self.niveau];
        if coup == Coup::Service { let x = -signe(ou1(self.joueurs[1].p[0])) * entre(1.4, 3.8, (self.alea)()); let z = entre(4.6, 6., (self.alea)()); return self.tirer(1, coup, x, z, f.tir, 0., Faute::Non); }
        let b = &self.balle; let o = &self.joueurs[1]; let d = hyp(b.vol.p[0] - o.p[0], b.vol.p[2] - o.p[2]); if d > PORTEE + 0.1 { let o = &mut self.joueurs[1]; o.elan = None; self.faits.push(Fait::Rate { moi: false }); return; }
        let l = norme(b.vol.v); let dur = borne(d / PORTEE, 0., 1.) * 0.6 + borne(l / 16., 0., 1.) * 0.6 + if b.smash { 0.7 } else { 0. }; let moi = self.joueurs[0].p; let a = &mut self.alea;
        let rate = a() < f.faute * (0.45 + dur); let loin = if moi[0] > 0. { -1. } else { 1. }; let tx = if a() < f.vise { loin * entre(2.3, 4., a()) } else { entre(-2.4, 2.4, a()) };
        let tz = match coup { Coup::Smash => entre(5., 7., a()), Coup::Lob => 8.5, _ => entre(5.6, 8.6, a()) }; let sp = f.tir * entre(0.92, 1.05, a()); let faute = if rate { if a() < 0.55 { Faute::Filet } else { Faute::Long } } else { Faute::Non };
        let cote = if matches!(coup, Coup::Drive | Coup::Volee) && a() < f.effet { loin * 190. } else { 0. }; self.tirer(1, coup, tx, tz, sp, cote, faute);
    }

    /// avance d'une image, en autant de pas fixes qu'il faut
    pub fn avancer(&mut self, brut: f64, t: Touches) {
        self.faits.clear(); self.reste += brut.min(0.05);
        while self.reste >= TIC && !self.terminee { self.reste -= TIC; self.tic(t); }
        let k = self.reste / TIC; self.balle.p = mel(self.balle.avant, self.balle.vol.p, k.min(1.));
    }
    fn tic(&mut self, t: Touches) {
        self.temps += TIC; self.balle.avant = self.balle.vol.p; self.regles(t);
        for j in &mut self.joueurs { j.frappe = (j.frappe - TIC * 2.1).max(0.); j.joie -= signe(j.joie) * j.joie.abs().min(TIC); }
    }
    fn regles(&mut self, t: Touches) {
        let dx = t.droite as i32 as f64 - t.gauche as i32 as f64; let dz = t.bas as i32 as f64 - t.haut as i32 as f64; let l = ou1(hyp(dx, dz)); let bouge = dx != 0. || dz != 0.;
        if self.joueurs[0].tampon > 0. && self.joueurs[0].elan.is_none() { self.preparer(); self.joueurs[0].tampon -= TIC; }
        if self.balle.tient == Some(0) { self.au_service(if self.joueurs[0].elan.is_none() { dx } else { 0. }); } else if self.phase == Phase::Fini {}
        else if !se_placer(&mut self.joueurs[0], 4.) {
            let (mut ax, mut az, mut sp) = (dx / l, dz / l, if bouge { 6. } else { 0. });
            // tout près du cercle et sans rien toucher : il s'y met tout seul
            if self.phase == Phase::Jeu && self.balle.dernier == 1 && self.repere.vu && !bouge { let me = &self.joueurs[0]; let mx = self.repere.p[0] - me.p[0]; let mz = self.repere.p[2] + 0.3 - me.p[2]; let md = hyp(mx, mz); if md < 1.7 && md > 0.6 { ax = (mx + if mx > 0. { -0.5 } else { 0.5 }) / md; az = mz / md; sp = 2.6; } }
            bouger(&mut self.joueurs[0], ax, az, sp);
        }
        if self.phase != Phase::Fini { self.adversaire(); } else { self.regagner(); self.attente -= TIC; if self.attente <= 0. && (self.fini || self.attente < -2.5 || self.en_place()) { return if self.fini { self.finir() } else { self.servir() }; } }
        self.voler();
        for i in 0..2 { if let Some(e) = &mut self.joueurs[i].elan { e.reste -= TIC; if e.reste < 0.5 * TIC { let c = e.coup; if i == 0 { self.ma_frappe(c, t); } else { self.sa_frappe(c); } } } }
        if self.repere.vu { self.repere.u -= TIC; if self.repere.u < -0.35 || self.phase != Phase::Jeu { self.repere.vu = false; } }
    }
    /// avant de servir, on choisit sa place : de côté seulement, entre la ligne du milieu et la vitre
    /// pour les essais : l'adversaire vient de me rendre une balle haute, à smasher
    pub fn balle_haute(&mut self) { if self.phase != Phase::Jeu { return; } let o = &mut self.joueurs[0]; o.p[2] = o.p[2].min(6.); o.elan = None; let m = o.p; let p = [m[0] + 0.45, 3.2, m[2] - 2.4]; self.balle = Balle { vol: Vol { p, v: [0., 2.2, 2.6], w: [0.; 3] }, avant: p, p, tient: None, dernier: 1, rebonds: 0, filet: false, sortie: false, service: false, smash: false }; }
    fn au_service(&mut self, dx: f64) {
        let c = signe(ou1(self.depart(0)[0])); let o = &mut self.joueurs[0]; bouger(o, dx, 0., 2.6);
        let x = c * borne(o.p[0] * c, SERVICE.0, SERVICE.1); if x != o.p[0] { o.p[0] = x; o.v[0] = 0.; }
    }
    fn voler(&mut self) {
        if let Some(i) = self.balle.tient {
            // en main, elle saute doucement ; au service elle est lâchée, rebondit une fois et monte à la raquette
            let o = &self.joueurs[i]; let m = main_de(o);
            self.balle.vol.p = match o.elan { None => { let c = (self.temps * 1.35).fract() * 2. - 1.; [m[0], R + (m[1] - R) * (1. - c * c), m[2]] }
                Some(e) => { let u = 1. - e.reste / e.duree; let y = if u < 0.5 { let k = u * 2.; R + (m[1] - R) * (1. - k * k) } else { let k = 2. - u * 2.; R + (e.ou[1] - R) * (1. - k * k) }; [entre(m[0], e.ou[0], u), y, entre(m[2], e.ou[2], u)] } };
            return;
        }
        for _ in 0..2 {
            let b = &mut self.balle; let c = b.vol.avancer(); let s = if b.vol.p[2] > 0. { 0 } else { 1 }; let vif = self.phase == Phase::Jeu; let (d, a) = (b.dernier, 1 - b.dernier); let Some(c) = c else { continue }; if c.force > REPOS || c.surface == Surface::Sortie { self.faits.push(Fait::Contact(c)); }
            match c.surface {
                // déjà tombée une fois en face puis revenue d'elle-même par-dessus le filet : l'autre devait la jouer, le point est gagné
                Surface::Sol | Surface::Verre | Surface::Grillage | Surface::Poteau if vif && !b.sortie && s == d && b.rebonds > 0 => self.point(d, "Retour gagnant !"),
                // un filet touché en plein échange ne compte pas ; au service, si la balle tombe bien, on rejoue
                Surface::Sol if vif && !b.sortie && s != d && b.service && b.filet && b.rebonds == 0 => self.a_rejouer(),
                Surface::Sol if vif && !b.sortie => { if s == d { let n = b.filet; self.point(a, if n { "Filet !" } else { "Faute !" }); } else { b.rebonds += 1; if b.rebonds == 2 { let m = b.smash; self.point(d, if m { "Smash gagnant !" } else { "Deux rebonds !" }); } } }
                Surface::Verre | Surface::Grillage | Surface::Poteau if vif => { if s == d { /* on peut s'aider de sa propre vitre, pas du grillage */ if c.surface != Surface::Verre { self.point(a, "Faute !"); } } else if b.rebonds == 0 { self.point(a, "Dehors !"); } }
                Surface::Filet | Surface::Bande => b.filet = true,
                Surface::Sortie => { b.sortie = true; let n = b.rebonds; if vif { if n > 0 { self.point(d, "Par-dessus la vitre !"); } else { self.point(a, "Dehors !"); } } } _ => {}
            }
        }
    }
}
/// le moins cher, le premier en cas d'égalité
fn premier(l: &[Jouable], mut cout: impl FnMut(&Jouable) -> f64) -> Option<&Jouable> { let mut r: Option<(f64, &Jouable)> = None; for q in l { let c = cout(q); if r.is_none_or(|(m, _)| c < m) { r = Some((c, q)); } } r.map(|x| x.1) }
