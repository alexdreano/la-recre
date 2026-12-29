//! Les règles de Paf : balle, joueurs, adversaire, points. Copie fidèle de games/paf/jeu.js, sans affichage ni son : ce qui s'est passé est rendu dans `faits`.
//! Mêmes nombres (f64) et mêmes opérations dans le même ordre que le JavaScript : `rejouer` le vérifie sur des matchs entiers. Toute règle changée là-bas doit l'être ici.
pub type V3 = [f64; 3];
const X: f64 = 5.; const Z: f64 = 10.; const G: f64 = 9.8; const NET: f64 = 0.92; pub const R: f64 = 0.075; const WALL: f64 = 4.; const SIDE: f64 = 3.; const REACH: f64 = 1.55; pub const JEUX: u32 = 2;
/// un niveau : vitesse de course, fautes, précision, vitesse de balle, envie de smasher, réaction, volée, effet, place d'attente
pub struct Niveau { pub nom: &'static str, vit: f64, faute: f64, vise: f64, tir: f64, smash: f64, reac: f64, volee: bool, effet: f64, place: f64 }
pub const NIVEAUX: [Niveau; 3] = [
    Niveau { nom: "Facile", vit: 3.5, faute: 0.2, vise: 0.25, tir: 0.78, smash: 0.2, reac: 0.36, volee: false, effet: 0., place: -6.6 },
    Niveau { nom: "Moyen", vit: 4.15, faute: 0.14, vise: 0.55, tir: 0.9, smash: 0.5, reac: 0.25, volee: false, effet: 0., place: -6.35 },
    Niveau { nom: "Difficile", vit: 4.7, faute: 0.12, vise: 0.7, tir: 0.96, smash: 0.85, reac: 0.14, volee: true, effet: 0.35, place: -5.9 },
];
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Coup { Rien, Drive, Lob, Smash, Service }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Choc { Sol, Mur, Filet, Sortie }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Phase { Service, Jeu, Fini }
#[derive(Clone, Copy, PartialEq)] enum Faute { Non, Filet, Long }
/// ce qui vient de se passer, pour les bruits, la poussière et les messages
#[derive(Clone, Debug)] pub enum Fait { Frappe { coup: Coup, echange: u32, moi: bool, ou: V3 }, Choc { choc: Choc, ou: V3, force: f64 }, Point { moi: bool, jeu: bool, dit: &'static str }, Fin { gagne: bool, points: f64 } }
/// touches tenues
#[derive(Clone, Copy, Default)] pub struct Touches { pub gauche: bool, pub droite: bool, pub haut: bool, pub bas: bool }
#[derive(Clone)] pub struct Joueur { pub cote: f64, pub p: V3, pub v: V3, pub frappe: f64, pub cote_frappe: f64, pub coup: Coup, pub ou: V3, pub joie: f64, pub tampon: f64, pub voulu: Coup, pd: f64, but: Option<But>, attente: Option<f64> }
#[derive(Clone, Copy)] struct But { x: f64, z: f64, t: f64, t0: f64 }
#[derive(Clone)] pub struct Balle { pub p: V3, pub v: V3, pub fx: f64, pub tient: Option<usize>, pub dernier: usize, pub rebonds: u32, filet: bool, sortie: bool, service: bool, smash: bool }
#[derive(Clone, Copy, Default)] pub struct Repere { pub vu: bool, pub p: V3, pub u: f64 }
struct Jouable { t: f64, x: f64, y: f64, z: f64 }
pub struct Match { pub niveau: usize, pub joueurs: [Joueur; 2], pub balle: Balle, pub repere: Repere, pub points: [u32; 2], pub jeux: [u32; 2], pub sert: usize, joues: u32, pub perdus: u32, pub echange: u32, pub long: u32, pub phase: Phase, attente: f64, fini: bool, pub secousse: f64, pub temps: f64, pub terminee: bool, pub faits: Vec<Fait>, alea: Box<dyn FnMut() -> f64> }

fn signe(v: f64) -> f64 { if v > 0. { 1. } else if v < 0. { -1. } else { 0. } } // comme Math.sign : zéro reste zéro
fn ou1(v: f64) -> f64 { if v == 0. { 1. } else { v } }
fn borne(v: f64, a: f64, b: f64) -> f64 { a.max(b.min(v)) }
fn hyp(a: f64, b: f64) -> f64 { libm::hypot(a, b) }

/// un pas de la balle : le même calcul sert au jeu, au repère au sol et à l'adversaire
fn pas(p: &mut V3, v: &mut V3, fx: &mut f64, dt: f64) -> Option<Choc> {
    let z0 = p[2]; v[1] -= G * dt; v[0] += *fx * dt; for i in 0..3 { p[i] += v[i] * dt; } let mut e = None;
    if z0 * p[2] <= 0. && z0 != p[2] && p[1] < NET + R && p[0].abs() < X { p[2] = signe(if z0 == 0. { -v[2] } else { z0 }) * 0.06; v[2] *= -0.12; v[0] *= 0.3; v[1] = v[1].min(0.); *fx = 0.; e = Some(Choc::Filet); }
    if p[1] < R && v[1] < 0. { p[1] = R; v[1] *= -0.74; v[0] *= 0.86; v[2] *= 0.86; *fx = 0.; e = Some(Choc::Sol); }
    if p[0].abs() > X - R { if p[1] > if p[2].abs() > 6. { WALL } else { SIDE } { return Some(Choc::Sortie); } p[0] = signe(p[0]) * (X - R); v[0] *= -0.78; *fx = 0.; e = e.or(Some(Choc::Mur)); }
    if p[2].abs() > Z - R { if p[1] > WALL { return Some(Choc::Sortie); } p[2] = signe(p[2]) * (Z - R); v[2] *= -0.76; e = e.or(Some(Choc::Mur)); } e
}
/// vitesse pour aller de p à (x, z) au premier rebond en t secondes ; t augmente si le filet gêne
fn lancer(p: &V3, x: f64, z: f64, mut t: f64, marge: f64) -> V3 { let mut v = [0.; 3]; for _ in 0..40 { v = [(x - p[0]) / t, (R - p[1] + 0.5 * G * t * t) / t, (z - p[2]) / t]; let u = -p[2] / v[2]; if u < 0. || p[1] + v[1] * u - 0.5 * G * u * u > NET + marge { break; } t += 0.05; } v }
fn main_de(o: &Joueur) -> V3 { [o.p[0] + o.cote * 0.55 * 0.6, 0.95, o.p[2] - o.cote * 0.35] }
fn bouger(o: &mut Joueur, dx: f64, dz: f64, dt: f64, sp: f64) { let k = 1. - libm::exp(-dt * 11.); o.v[0] += (dx * sp - o.v[0]) * k; o.v[2] += (dz * sp - o.v[2]) * k; for i in 0..3 { o.p[i] += o.v[i] * dt; } o.p[0] = borne(o.p[0], -4.65, 4.65); o.p[2] = if o.cote > 0. { borne(o.p[2], 0.75, 9.6) } else { borne(o.p[2], -9.6, -0.75) }; }

impl Match {
    /// `alea` rend un nombre entre 0 et 1, à chaque tirage des règles
    pub fn nouveau(niveau: usize, alea: Box<dyn FnMut() -> f64>) -> Self {
        let j = |cote: f64| Joueur { cote, p: [0., 0., cote * 7.], v: [0.; 3], frappe: 0., cote_frappe: 0., coup: Coup::Rien, ou: [0., 1., 0.6], joie: 0., tampon: 0., voulu: Coup::Rien, pd: 9., but: None, attente: None };
        let mut m = Match { niveau, joueurs: [j(1.), j(-1.)], balle: Balle { p: [0.; 3], v: [0.; 3], fx: 0., tient: None, dernier: 0, rebonds: 0, filet: false, sortie: false, service: false, smash: false }, repere: Repere::default(), points: [0; 2], jeux: [0; 2], sert: 0, joues: 0, perdus: 0, echange: 0, long: 0, phase: Phase::Service, attente: 0., fini: false, secousse: 0., temps: 0., terminee: false, faits: vec![], alea }; m.servir(); m
    }
    fn servir(&mut self) {
        let s = self.sert; let droite = if self.joues % 2 == 0 { 1. } else { -1. }; self.echange = 0; self.attente = if s == 1 { 1.1 } else { 0. }; self.phase = Phase::Service; let c = self.joueurs[s].cote; let r = 1 - s; let cr = self.joueurs[r].cote;
        self.joueurs[s].p = [c * droite * 1.6, 0., c * 8.2]; self.joueurs[r].p = [-c * droite * 1.7, 0., cr * 7.6]; for j in &mut self.joueurs { j.v = [0.; 3]; } self.joueurs[1].but = None; self.balle = Balle { p: [0.; 3], v: [0.; 3], fx: 0., tient: Some(s), dernier: s, rebonds: 0, filet: false, sortie: false, service: false, smash: false }; self.joueurs[0].tampon = 0.;
    }
    fn point(&mut self, w: usize, dit: &'static str) {
        if self.phase == Phase::Fini { return; } self.phase = Phase::Fini; self.attente = 1.9; self.repere.vu = false; let moi = w == 0; self.long = self.long.max(self.echange); if !moi { self.perdus += 1; } self.points[w] += 1; let mut jeu = false;
        if self.points[w] > 3 { self.jeux[w] += 1; self.points = [0, 0]; self.sert = 1 - self.sert; self.joues = 0; jeu = true; } else { self.joues += 1; } self.fini = self.jeux[w] >= JEUX; self.joueurs[0].joie = if moi { 1.7 } else { -1.7 }; self.joueurs[1].joie = -self.joueurs[0].joie; self.faits.push(Fait::Point { moi, jeu, dit });
    }
    fn finir(&mut self) { self.terminee = true; let gagne = self.jeux[0] > self.jeux[1]; let l = self.long as f64 * 10.; let points = if gagne { 100f64.max((self.niveau as f64 + 1.) * 1000. - self.perdus as f64 * 50. + l) } else { self.jeux[0] as f64 * 200. + l }; self.faits.push(Fait::Fin { gagne, points }); }

    fn tirer(&mut self, i: usize, coup: Coup, tx: f64, tz: f64, sp: f64, faute: Faute) {
        let o = &mut self.joueurs[i]; let b = &mut self.balle; if b.tient.is_some() { b.p = main_de(o); b.tient = None; } let p = b.p; o.coup = coup; o.frappe = 1.; o.cote_frappe = if p[0] > o.p[0] { 1. } else { -1. }; o.ou = [-(p[0] - o.p[0]) * o.cote, p[1], -(p[2] - o.p[2]) * o.cote];
        let tx = borne(tx, -4.5, 4.5); let tz = borne(tz, 1.6, 9.2) * -o.cote; let d = hyp(tx - p[0], tz - p[2]); let mut v = match coup { Coup::Lob => lancer(&p, tx, tz, 1.95, 2.2), Coup::Smash => lancer(&p, tx, tz, borne(d / (23. * sp), 0.3, 0.7), 0.1), Coup::Service => lancer(&p, tx, tz, 0.95, 0.3), _ => lancer(&p, tx, tz, borne(d / (14.2 * sp), 0.5, 1.25), 0.28) };
        match faute { Faute::Non => {} Faute::Filet => v[1] = (v[1] * 0.35).min(0.8), Faute::Long => { for x in &mut v { *x *= 1.33; } v[1] += 1.6; } }
        b.v = v; b.fx = 0.; b.dernier = i; b.rebonds = 0; b.service = coup == Coup::Service; b.smash = coup == Coup::Smash; self.echange += 1; self.phase = Phase::Jeu; self.joueurs[1].but = None; if coup == Coup::Smash { self.secousse = 0.28; } self.faits.push(Fait::Frappe { coup, echange: self.echange, moi: i == 0, ou: p }); if i == 1 { self.viser(); } else { self.repere.vu = false; }
    }
    /// instants où la balle sera jouable de ce côté
    fn jouables(&self, cote: f64, volee: bool) -> Vec<Jouable> {
        let (mut p, mut v, mut fx) = (self.balle.p, self.balle.v, self.balle.fx); let (mut n, mut t, mut r) = (self.balle.rebonds, 0., vec![]); while t < 3.6 { let e = pas(&mut p, &mut v, &mut fx, 1. / 60.); let s = signe(p[2]); if e == Some(Choc::Sortie) { break; } if e == Some(Choc::Sol) && s == cote { n += 1; if n > 1 { break; } } if s == cote && p[1] > 0.3 && p[1] < 2.5 && (n == 1 || volee && n == 0 && p[2].abs() < 5.) { r.push(Jouable { t, x: p[0], y: p[1], z: p[2] }); } t += 1. / 60.; } r
    }
    fn viser(&mut self) {
        let me = self.joueurs[0].p; let l = self.jouables(1., false); let cout = |q: &Jouable| (q.y - 0.95).abs() * 1.2 + (hyp(q.x - me[0], q.z - me[2]) - REACH * 0.6 - q.t * 5.6).max(0.) * 3. + q.t * 0.25;
        match premier(&l, cout) { None => self.repere.vu = false, Some(c) => self.repere = Repere { vu: true, p: [c.x, 0.02, c.z], u: c.t } }
    }
    /// touche de frappe : sert, ou prépare le coup pour les prochains instants
    pub fn frapper(&mut self, coup: Coup, t: Touches) { if self.balle.tient == Some(0) { self.ma_frappe(Coup::Service, t); } else { self.joueurs[0].voulu = coup; self.joueurs[0].tampon = 0.42; } }
    fn ma_frappe(&mut self, coup: Coup, t: Touches) -> bool {
        let dx = t.droite as i32 as f64 - t.gauche as i32 as f64; let b = &self.balle; let me = &self.joueurs[0]; if b.tient == Some(0) { let s = -signe(ou1(me.p[0])); self.tirer(0, Coup::Service, s * (2.5 + dx * s * 1.7), 5.4, 1., Faute::Non); return false; }
        if b.dernier == 0 || b.service && b.rebonds == 0 { return false; } let d = hyp(b.p[0] - me.p[0], b.p[2] - me.p[2]); if d > REACH || b.p[1] > 2.75 { return false; }
        let q = 1. - d / REACH * 0.35; let mut k = coup; let tx = if dx != 0. { dx * 3.9 } else { borne(-self.joueurs[1].p[0] * 0.45, -2., 2.) }; let mut tz = if t.haut { 8.6 } else if t.bas { 3. } else { 7.2 }; if k != Coup::Lob && b.p[1] > 1.65 && me.p[2] < 7.5 { k = Coup::Smash; tz = if t.bas { 4. } else { 6.6 }; } if k == Coup::Lob { tz = 8.7; } let j = (1. - q) * 1.6;
        let (a, c) = (entre(-j, j, (self.alea)()), entre(-j, j, (self.alea)())); self.tirer(0, if k == Coup::Rien { Coup::Drive } else { k }, tx + a, tz + c * 0.5, if k == Coup::Smash { 1. } else { 0.9 + q * 0.16 }, Faute::Non); true
    }
    fn adversaire(&mut self, dt: f64) {
        let f = &NIVEAUX[self.niveau]; if self.balle.tient == Some(1) { self.attente -= dt; if self.attente <= 0. { let x = -signe(ou1(self.joueurs[1].p[0])) * entre(1.4, 3.8, (self.alea)()); let z = entre(4.6, 6., (self.alea)()); self.tirer(1, Coup::Service, x, z, f.tir, Faute::Non); } return; }
        if self.balle.dernier == 0 && self.phase == Phase::Jeu {
            if self.joueurs[1].but.is_none() {
                let a = self.joueurs[1].attente.unwrap_or(f.reac) - dt; self.joueurs[1].attente = Some(a); if a > 0. { return bouger(&mut self.joueurs[1], 0., 0., dt, 0.); } self.joueurs[1].attente = None; let l = self.jouables(-1., f.volee && !self.balle.service); let o = self.joueurs[1].p; let alea = &mut self.alea;
                let c = premier(&l, |q| (hyp(q.x - o[0], q.z - o[2]) - 0.7 - q.t * f.vit * 0.92).max(0.) * 8. + (q.y - if q.y > 1.7 && q.z.abs() < 6. && alea() < f.smash { 2.1 } else { 1. }).abs() + q.t * 0.12); self.joueurs[1].but = Some(match c { None => But { x: o[0], z: o[2], t: 9., t0: 0. }, Some(q) => But { x: q.x, z: q.z, t: q.t, t0: 0. } });
            }
            let mut g = self.joueurs[1].but.unwrap(); g.t0 += dt; self.joueurs[1].but = Some(g); let o = &mut self.joueurs[1]; let dx = g.x - o.p[0] - if g.x > o.p[0] { 0.45 } else { -0.45 }; let dz = g.z - 0.35 - o.p[2]; let d = hyp(dx, dz); let (ux, uz) = if d > 0.08 { (dx / d, dz / d) } else { (0., 0.) }; bouger(o, ux, uz, dt, f.vit.min(d * 7.));
            if g.t0 >= g.t && (!self.balle.service || self.balle.rebonds > 0) { let b = &self.balle; let dd = hyp(b.p[0] - o.p[0], b.p[2] - o.p[2]); if dd < 1.5 && b.p[1] < 2.75 { self.sa_frappe(dd); } else if g.t0 > g.t + 0.1 { g.t = 9.; o.but = Some(g); } }
        } else { let o = &mut self.joueurs[1]; let hx = borne(self.balle.p[0] * 0.3, -1.6, 1.6); let (dx, dz) = (hx - o.p[0], f.place - o.p[2]); let d = hyp(dx, dz); let (ux, uz) = if d > 0.1 { (dx / d, dz / d) } else { (0., 0.) }; bouger(o, ux, uz, dt, (f.vit * 0.75).min(d * 4.)); o.but = None; }
    }
    fn sa_frappe(&mut self, d: f64) {
        let f = &NIVEAUX[self.niveau]; let b = &self.balle; let l = (b.v[0] * b.v[0] + b.v[1] * b.v[1] + b.v[2] * b.v[2]).sqrt(); let dur = borne(d / 1.5, 0., 1.) * 0.6 + borne(l / 16., 0., 1.) * 0.6 + if b.smash { 0.7 } else { 0. }; let (haut, me, oz) = (b.p[1], self.joueurs[0].p, self.joueurs[1].p[2]); let a = &mut self.alea;
        let rate = a() < f.faute * (0.45 + dur); let loin = if me[0] > 0. { -1. } else { 1. }; let mut k = Coup::Drive; let tx = if a() < f.vise { loin * entre(2.3, 4., a()) } else { entre(-2.4, 2.4, a()) }; let mut tz = entre(5.6, 8.6, a());
        if haut > 1.65 && oz.abs() < 7. && a() < f.smash { k = Coup::Smash; tz = entre(5., 7., a()); } else if a() < if me[2] < 4. { 0.5 } else { 0.12 } { k = Coup::Lob; tz = 8.6; }
        let sp = f.tir * entre(0.92, 1.05, a()); let faute = if rate { if a() < 0.55 { Faute::Filet } else { Faute::Long } } else { Faute::Non }; self.tirer(1, k, tx, tz, sp, faute);
        if k == Coup::Drive && !rate && (self.alea)() < f.effet { let b = &mut self.balle; let e = loin * 5.5; let t = if b.v[2] != 0. { (tz - b.p[2]) / b.v[2] } else { 0.8 }.abs(); b.fx = e; b.v[0] -= e * t * 0.5; self.viser(); }
    }
    /// avance d'une image
    pub fn avancer(&mut self, brut: f64, t: Touches) {
        let dt = brut.min(0.04); self.temps += dt; self.faits.clear(); if !self.terminee { self.regles(dt, t); } for j in &mut self.joueurs { j.frappe = (j.frappe - dt * 2.6).max(0.); j.joie -= signe(j.joie) * j.joie.abs().min(dt); }
    }
    fn regles(&mut self, dt: f64, t: Touches) {
        let dx = t.droite as i32 as f64 - t.gauche as i32 as f64; let dz = t.bas as i32 as f64 - t.haut as i32 as f64; let l = ou1(hyp(dx, dz)); let bouge = dx != 0. || dz != 0.;
        if self.balle.tient != Some(0) { let (mut ax, mut az, mut sp) = (dx / l, dz / l, if bouge { 6. } else { 0. }); if self.phase == Phase::Jeu && self.balle.dernier == 1 && self.repere.vu { let me = &self.joueurs[0]; let mx = self.repere.p[0] - me.p[0]; let mz = self.repere.p[2] + 0.3 - me.p[2]; let md = hyp(mx, mz); let ox = if mx > 0. { -0.4 } else { 0.4 }; if md < 1.7 && sp == 0. && md > 0.5 { ax = (mx + ox) / md; az = mz / md; sp = 2.6; } } bouger(&mut self.joueurs[0], ax, az, dt, sp); } else { self.joueurs[0].v = [0.; 3]; }
        if self.joueurs[0].tampon > 0. { self.joueurs[0].tampon -= dt; let me = &self.joueurs[0]; let dd = hyp(self.balle.p[0] - me.p[0], self.balle.p[2] - me.p[2]); if self.phase == Phase::Jeu && self.balle.dernier == 1 && dd < REACH && (dd < 0.95 || dd > me.pd || me.tampon < 0.1) && self.ma_frappe(self.joueurs[0].voulu, t) { self.joueurs[0].tampon = 0.; } self.joueurs[0].pd = dd; } else { self.joueurs[0].pd = 9.; }
        if self.phase != Phase::Fini { self.adversaire(dt); } else { bouger(&mut self.joueurs[1], 0., 0., dt, 0.); self.attente -= dt; if self.attente <= 0. { return if self.fini { self.finir() } else { self.servir() }; } }
        if let Some(i) = self.balle.tient { self.balle.p = main_de(&self.joueurs[i]); self.balle.p[1] = 0.55 + libm::sin(self.temps * 5.).abs() * 0.5; }
        else if !self.balle.sortie { for _ in 0..2 {
            let b = &mut self.balle; let e = pas(&mut b.p, &mut b.v, &mut b.fx, dt / 2.); let s = if b.p[2] > 0. { 0 } else { 1 }; let vif = self.phase == Phase::Jeu; let (d, a) = (b.dernier, 1 - b.dernier); if let Some(c) = e { self.faits.push(Fait::Choc { choc: c, ou: b.p, force: b.v[1] }); }
            match e { Some(Choc::Sol) if vif => { if s == d { let n = b.filet; self.point(a, if n { "Filet !" } else { "Faute !" }); } else { b.rebonds += 1; if b.rebonds == 2 { let m = b.smash; self.point(d, if m { "Smash gagnant !" } else { "Deux rebonds !" }); } } }
                Some(Choc::Mur) if vif => { if s == d { self.point(a, "Faute !"); } else if b.rebonds == 0 { self.point(a, "Dehors !"); } } Some(Choc::Filet) => b.filet = true, Some(Choc::Sortie) => { b.sortie = true; let n = b.rebonds; if vif { if n > 0 { self.point(d, "Par-dessus la vitre !"); } else { self.point(a, "Dehors !"); } } break; } _ => {} }
        } }
        if self.balle.sortie { let b = &mut self.balle; b.v[1] -= G * dt; for i in 0..3 { b.p[i] += b.v[i] * dt; } if b.p[1] < R { b.p[1] = R; for x in &mut b.v { *x *= 0.5; } b.v[1] = b.v[1].abs(); } }
        if self.repere.vu { self.repere.u -= dt; if self.repere.u < -0.35 || self.phase != Phase::Jeu { self.repere.vu = false; } }
    }
}
fn entre(a: f64, b: f64, r: f64) -> f64 { a + r * (b - a) }
/// le moins cher, le premier en cas d'égalité, chaque coût calculé une seule fois et dans l'ordre
fn premier(l: &[Jouable], mut cout: impl FnMut(&Jouable) -> f64) -> Option<&Jouable> { let mut r: Option<(f64, &Jouable)> = None; for q in l { let c = cout(q); if r.is_none_or(|(m, _)| c < m) { r = Some((c, q)); } } r.map(|x| x.1) }
