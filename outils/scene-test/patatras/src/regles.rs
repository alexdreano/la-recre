//! Patatras sans image : rouler, sauter, tourner, glisser, tomber, compter. Traduit de `games/patatras/jeu.js`, au pas fixe de 1/120 s : c'était déjà celui du JavaScript à 60 images par seconde. Même suite de touches, même partie.
use crate::{chute::*, plan::*}; use scene_paf::{geo::*, horloge::De}; use std::f64::consts::PI;
/// pesanteur ; vitesse de pointe en poussant ; rotation en l'air ; force du saut
const G: f64 = 11.; const VMAX: f64 = 8.8; const SPIN: f64 = 7.4; const POP: f64 = 4.1; pub const PAS: f64 = 1. / 120.; pub const DEPART: V = V(-22., 0., 9.);
/// les touches, un bit chacune
pub mod touches { pub const GAUCHE: u32 = 1; pub const DROITE: u32 = 2; pub const HAUT: u32 = 4; pub const BAS: u32 = 8; pub const SAUT: u32 = 16; pub const PRISE: u32 = 32; pub const FLIP: u32 = 64; }
use touches::{BAS, DROITE, FLIP, GAUCHE, PRISE, SAUT};
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Figure { Kickflip, Heelflip, Tre, Shove }
impl Figure { pub fn nom(self) -> &'static str { ["Kickflip", "Heelflip", "360 Flip", "Pop Shove-it"][self as usize] } pub fn points(self) -> f64 { [300., 300., 600., 250.][self as usize] } /// tours dans la longueur, demi-tours à plat, durée
    pub fn geste(self) -> (f64, f64, f64) { [(1., 0., 0.46), (-1., 0., 0.46), (1., 1., 0.56), (0., 1., 0.46)][self as usize] }
    fn de(t: u32) -> Figure { if t & HAUT_ > 0 { Figure::Tre } else if t & BAS > 0 { Figure::Shove } else if t & GAUCHE > 0 { Figure::Kickflip } else if t & DROITE > 0 { Figure::Heelflip } else { Figure::Kickflip } } }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Glisse { Droite, Nez, Talon, Travers }
impl Glisse { pub fn nom(self) -> &'static str { ["50-50", "Nosegrind", "5-0", "Boardslide"][self as usize] } }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Mode { Sol, Air, Glisse, Chute }
/// un saut en cours. `courbe` : il part du bord d'une courbe, on y revient en se retournant
#[derive(Clone, Debug)] pub struct Saut { pub t: f64, pub spin: f64, pub w: f64, pub y0: f64, pub top: f64, pub flips: u32, pub prise: f64, pub haut: V, pub courbe: bool, pub vert: bool, pub f0: V, pub duree: f64, pub tour: f64, pub oll: bool, suivant: Option<Figure>, pub pris: bool }
#[derive(Clone, Copy, Debug)] pub struct Barre_ { pub r: usize, pub d: f64, pub genre: Glisse, pub t: f64, pub s: f64, pub l: f64 }
/// la planche, partie de son côté pendant une chute
#[derive(Clone, Copy, Debug)] pub struct Planche { pub p: V, pub v: V, pub lacet: f64, vl: f64, /// de 0 à 1 : elle se retourne ; `bt` : d'un demi-tour ou d'un tour
    pub tour: f64, pub bt: f64 }
#[derive(Clone, Debug, Default)] pub struct Combo { pub pts: f64, pub n: u32, pub t: f64 }
/// ce qui vient de se passer : la page en fait des sons et des mots, le dessin de la poussière et des étoiles
#[derive(Clone, Debug, PartialEq)] pub enum Fait { Saut(f64), Envol, Pose(f64), Pousse, Accroche(bool), Saisie, Flip, Choc(f64), Chute(u32), Rebond(f64), Planche, Debout, Figure { nom: String, n: u32 }, Gagne { n: u32, pts: f64 }, Perdu, Retour }
pub struct Jeu { pub m: Mode, pub p: V, pub v: V, pub f: V, pub n: V, /// orientation du corps, sans la planche ; en reculant (`sw`), l'animal tourne le dos
    pub off: f64, pub sw: bool, pub vire: f64, pub crouch: f64, pub land: f64, pub pousse: bool, pub push: f64, depuis: f64, pub a: Option<Saut>, pub g: Option<Barre_>, pub flip: Option<(Figure, f64)>, pub bail: f64, sur: V, sur_f: V, sur_t: f64, sans: f64, pub corps: Option<Chute>, pub planche: Option<Planche>, pub leve: f64, dernier_choc: f64, pub score: f64, pub combo: Option<Combo>, pub faits: Vec<Fait>, touches: u32, de: De, pub temps: f64, /// ses articulations au moment de tomber : données par le dessin
    pub pose: Points }
fn repli(a: f64) -> f64 { libm::atan2(libm::sin(a), libm::cos(a)) } fn plat(v: V) -> V { V(v.0, 0., v.2) }
/// une pose debout, si le dessin n'en donne pas : sert aux robots
pub fn debout(p: V, f: V) -> Points { let c = HAUT.croix(f).unit(); let q = |x: f64, y: f64, z: f64| p + c * x + HAUT * y + f * z; [q(0., 0.46, 0.06), q(0., 0.46, -0.06), q(0.02, 0.74, 0.1), q(0.02, 0.74, -0.1), q(0., 1.06, 0.), q(-0.03, 0.3, 0.14), q(-0.03, 0.3, -0.15), q(0., 0.16, 0.21), q(0., 0.16, -0.25), q(-0.02, 0.6, 0.22), q(-0.02, 0.6, -0.22), q(-0.05, 0.5, 0.3), q(-0.05, 0.5, -0.3)] }
impl Jeu {
    pub fn nouveau(graine: u64) -> Jeu { let f = V(1., 0., 0.); Jeu { m: Mode::Sol, p: DEPART, v: NUL, f, n: HAUT, off: 0., sw: false, vire: 0., crouch: 0., land: 0., pousse: false, push: 0.95, depuis: 9., a: None, g: None, flip: None, bail: 0., sur: DEPART, sur_f: f, sur_t: 0., sans: 0., corps: None, planche: None, leve: 0., dernier_choc: -1., score: 0., combo: None, faits: vec![], touches: 0, de: De::nouveau(graine), temps: 0., pose: debout(DEPART, f) } }
    fn tient(&self, t: u32) -> bool { self.touches & t > 0 } fn cote(&self) -> f64 { self.tient(GAUCHE) as u8 as f64 - self.tient(DROITE) as u8 as f64 }
    /// un pas de 1/120 s, avec les touches tenues
    pub fn pas(&mut self, t: u32) {
        let avant = self.touches; self.touches = t; self.temps += PAS; self.depuis += PAS; if avant & SAUT > 0 && t & SAUT == 0 { self.depuis = PAS; }
        if t & FLIP > 0 && avant & FLIP == 0 && self.m == Mode::Air { let f = Figure::de(t); if self.flip.is_some() { if let Some(a) = &mut self.a { a.suivant = Some(f); } } else { self.lancer(f); } }
        match self.m { Mode::Sol => self.sol(PAS), Mode::Air => self.air(PAS), Mode::Glisse => self.glisse(PAS), Mode::Chute => self.chute(PAS) }
        self.land = (self.land - PAS * 2.4).max(0.); if self.m != Mode::Chute { self.off -= borne(self.off, -PAS * 8., PAS * 8.); } if self.m == Mode::Sol && self.pousse { let q = self.push; self.push = (q + PAS * 1.25) % 1.; if q < 0.22 && self.push >= 0.22 { self.faits.push(Fait::Pousse); } } else { self.push = 0.95; }
    }
    pub fn revenir(&mut self) { self.combo = None; self.a = None; self.g = None; self.flip = None; self.corps = None; self.planche = None; self.leve = 0.; self.sur = DEPART; self.sur_f = V(1., 0., 0.); self.m = Mode::Sol; self.p = V(DEPART.0, haut(DEPART.0, DEPART.2), DEPART.2); self.v = NUL; self.f = self.sur_f; self.n = HAUT; self.off = 0.; self.sw = false; self.crouch = 0.; self.vire = 0.; self.land = 0.; self.faits.push(Fait::Retour); }

    /* ── Enchaînements ── */
    fn figure(&mut self, nom: impl Into<String>, pts: f64) { let c = self.combo.get_or_insert_default(); c.n += 1; c.pts += pts; c.t = 0.; let n = c.n; self.faits.push(Fait::Figure { nom: nom.into(), n }); }
    /// compte l'enchaînement en cours
    pub fn encaisser(&mut self) { if let Some(c) = self.combo.take() { let v = c.pts * c.n as f64; self.score += v; self.faits.push(Fait::Gagne { n: c.n, pts: v }); } }

    /* ── Sauts ── */
    fn vol(&mut self, up: V) -> &mut Saut { self.m = Mode::Air; self.g = None; self.a.insert(Saut { t: 0., spin: 0., w: 0., y0: self.p.1, top: self.p.1, flips: 0, prise: 0., haut: up, courbe: false, vert: false, f0: self.f, duree: 0., tour: 1., oll: false, suivant: None, pris: false }) }
    fn ollie(&mut self) { let c = self.crouch; self.depuis = 9.; self.v += self.n.vers(HAUT, 0.6).unit() * (POP + c * 1.1); self.crouch = 0.; let n = self.n; self.vol(n).oll = true; self.p.1 += 0.02; self.sans = 0.12; self.faits.push(Fait::Saut(c)); }
    /// décollage au bord d'une courbe
    fn bord(&mut self, tr: Courbe) {
        let saute = self.tient(SAUT) || self.depuis < 0.29; let o = tr.vers; let al = V(-o.2, 0., o.0); let s = self.v.long(); let va = self.v.dot(al);
        if tr.bowl && !saute { self.v = o * (s * 0.7).max(3.) + al * (va * 0.7); self.v.1 = 1.7; self.p += o * 0.12; self.p.1 = 0.1; self.vol(HAUT); self.sans = 0.3; return; }
        let (f0, n) = (self.f, self.n); let vy = borne(self.v.1 + if saute { 2.3 + self.crouch } else { 0.4 }, 2.4, 8.6); self.v = al * borne(va * 0.7, -3., 3.) - o * 0.42; self.v.1 = vy; self.crouch = 0.; self.depuis = 9.; self.p = self.p - o * 0.05;
        let a = self.vol(n); a.courbe = true; a.vert = true; a.f0 = f0; a.duree = 2. * vy / G + 0.06; a.tour = if va > 0. { -1. } else { 1. }; a.oll = saute; self.sans = 0.3; self.faits.push(Fait::Envol);
    }
    fn lancer(&mut self, f: Figure) { self.flip = Some((f, 0.)); if let Some(a) = &mut self.a { a.suivant = None; } self.faits.push(Fait::Flip); }

    /* ── Chocs ── */
    /// on glisse le long d'un obstacle si le choc est doux ; rend sa force
    fn choc(&mut self, q: &mut V, y: f64, dt: f64) -> f64 { let mut fort = 0f64; for _ in 0..2 { let Some(m) = obstacle(V(q.0, y, q.2), self.v, 0.3) else { break }; let v = self.v.0 * m.0 + self.v.2 * m.2; fort = fort.max(v); *q = *q - m * (v * dt); self.v = self.v - m * (v * 1.25); } q.0 = borne(q.0, -LIM.0, LIM.0); q.2 = borne(q.2, -LIM.1, LIM.1); if fort > 1.2 { self.faits.push(Fait::Choc(fort)); } fort }
    /// `mot` : 0 à 3 au hasard, 4 le flip n'était pas fini, 5 mal réceptionné
    fn tomber(&mut self, mot: Option<u32>) {
        if self.m == Mode::Chute { return; } let v = self.v; let de = &mut self.de; self.m = Mode::Chute; self.bail = 0.; self.leve = 0.; self.dernier_choc = -1.; self.flip = None; self.g = None; self.a = None; self.corps = Some(Chute::nouvelle(self.pose, v, de)); let mut bv = v * de.entre(0.75, 1.1) + V(de.entre(-0.8, 0.8), 0., de.entre(-0.8, 0.8)); bv.1 = (v.1 * 0.3 + de.entre(1., 2.)).max(1.2);
        self.planche = Some(Planche { p: self.p, v: bv, lacet: 0., vl: de.entre(2., 5.) * if de.un() < 0.5 { -1. } else { 1. }, tour: 0., bt: if de.un() < 0.55 { PI } else { 2. * PI } }); if self.combo.take().is_some() { self.faits.push(Fait::Perdu); } let m = mot.unwrap_or((de.un() * 4.) as u32); self.faits.push(Fait::Chute(m));
    }

    /* ── Au sol ── */
    fn sol(&mut self, dt: f64) {
        let p0 = self.p; self.n = normale(p0.0, p0.2); let n = self.n; let mut s = self.v.long(); let plate = n.1 > 0.93; let tr = courbe(p0.0, p0.2); self.v += (V(0., -G, 0.) + n * (G * n.1)) * dt; self.vire += (self.cote() - self.vire) * amorti(dt, 9.);
        self.pousse = self.tient(HAUT_) && plate && !self.tient(SAUT) && s < VMAX; if self.tient(HAUT_) && plate && s < VMAX { self.v += self.f * (if self.tient(SAUT) { 2. } else { 6.6 } * (1. - s / (VMAX + 2.)) * dt); }
        if self.tient(BAS) && plate { self.v = self.v * libm::exp(-dt * 2.6); } else if tr.is_none() { self.v = self.v * libm::exp(-dt * if self.tient(HAUT_) { 0.04 } else { 0.16 }); }
        s = self.v.long(); let taux = self.vire * (3. - (s / 9.).min(1.) * 1.2) * if tr.is_some() { 0.7 } else { 1. } * dt;
        if s > 0.4 { self.v = Rot::axe(n, taux) * self.v; let t = self.v.unit(); if t.dot(self.f) < -0.2 { self.off = repli(self.off + PI); } self.f = t; } else { self.f = (Rot::axe(n, taux * 0.8) * self.f).le_long(n).unit(); if plate && s < 0.12 && !self.tient(HAUT_) { self.v = NUL; } }
        self.crouch = if self.tient(SAUT) { (self.crouch + dt * 3.).min(1.) } else { (self.crouch - dt * 6.).max(0.) }; if self.depuis < 0.0375 && !(tr.is_some() && self.v.1 > 2.) { return self.ollie(); }
        let mut q = p0 + self.v * dt; let fort = self.choc(&mut q, p0.1, dt); if fort > 5. { return self.tomber(None); } if fort > 0. { s = self.v.long(); let c = self.v.dot(self.f); if s > 0.4 { if c < -0.2 * s { self.off = repli(self.off + PI); } self.f = self.v.unit(); } }
        let h = haut(q.0, q.2); let monte = h - p0.1; let d = (q.0 - p0.0).hypot(q.2 - p0.2); let tb = courbe(q.0, q.2); if let Some(t) = tr { if tb.is_none() && self.v.1 > 0.2 && t.hors(q.0, q.2) { return self.bord(t); } }
        if monte > if tr.is_some() || tb.is_some() { 4.6 } else { 1.3 } * d + 0.06 { if s > 5. { return self.tomber(None); } self.v = self.v * -0.3; self.faits.push(Fait::Choc(3.)); return; }
        let by = p0.1 + self.v.1 * dt - 0.5 * G * dt * dt; if h < by - 0.012 && tb.is_none() { self.p = V(q.0, by.max(h), q.2); self.vol(n); return; }
        self.p = V(q.0, h, q.2); let n2 = normale(q.0, q.2); s = self.v.long(); self.v = self.v.le_long(n2); if s > 0.01 && self.v.dot(self.v) > 1e-6 { self.v = self.v.unit() * s; } self.n = n2;
        if plate && tr.is_none() && self.p.0.abs() < LIM.0 - 6. && self.p.2.abs() < LIM.1 - 4. && s > 1.5 && haut(self.p.0, self.p.2) == 0. { self.sur_t += dt; if self.sur_t > 0.7 { self.sur_t = 0.; self.sur = self.p; self.sur_f = self.f; } }
        if let Some(c) = &mut self.combo { c.t += dt; if c.t > 0.75 { self.encaisser(); } }
    }

    /* ── En l'air ── */
    fn air(&mut self, dt: f64) {
        let mut a = self.a.take().expect("en l'air sans saut"); a.t += dt; self.v.1 -= G * dt; let mut q = self.p + self.v * dt; let y = q.1; if self.choc(&mut q, y, dt) > 4. { return self.tomber(None); } self.crouch = 0.; self.sans -= dt;
        // rotation : libre tant qu'on tient la flèche, aimantée vers le demi-tour le plus proche sinon
        let w = self.cote(); if w != 0. && a.t > 0.05 { a.w += (w * SPIN - a.w) * amorti(dt, 14.); } else { let but = libm::floor((a.spin + a.w * 0.06) / PI + 0.5) * PI; a.w += (borne((but - a.spin) * 11., -SPIN, SPIN) - a.w) * amorti(dt, 20.); } a.spin += a.w * dt; a.top = a.top.max(self.p.1);
        let mut fini = None; if let Some((f, t)) = &mut self.flip { *t += dt / f.geste().2; if *t >= 1. { fini = Some(*f); } } if let Some(f) = fini { self.figure(f.nom(), f.points()); a.flips += 1; self.flip = None; if let Some(s) = a.suivant.take() { self.flip = Some((s, 0.)); self.faits.push(Fait::Flip); } }
        if self.tient(PRISE) && self.flip.is_none() && a.t > 0.12 { a.prise += dt; if !a.pris { a.pris = true; self.faits.push(Fait::Saisie); } }
        if self.sans <= 0. && self.v.1 < 1.2 { for (i, r) in plan().rails.iter().enumerate() { let (x, z) = (q.0 - r.a.0, q.2 - r.a.2); let t = x * r.ux + z * r.uz; let y = r.a.1 + r.p * t; if t > -0.1 && t < r.l + 0.1 && (x * r.uz - z * r.ux).abs() < r.larg && (q.1 - y).abs() < 0.3 && (self.v.0 * r.ux + self.v.2 * r.uz).abs() > 1.2 { self.a = Some(a); if self.flip.is_some_and(|f| f.1 < 0.6) { return self.tomber(None); } return self.accrocher(i, t); } } }
        let h = haut(q.0, q.2); if q.1 > h { self.p = q; self.a = Some(a); return; } self.a = Some(a); if h - self.p.1 > 0.3 && courbe(q.0, q.2).is_none() { return self.tomber(None); } self.atterrir(V(q.0, h, q.2));
    }
    /// garde le demi-tour fait en l'air ; ce qui reste se rattrape au sol
    fn finir_tour(&mut self) { let spin = self.a.as_ref().map_or(0., |a| a.spin); let k = libm::floor(spin / PI + 0.5); if k != 0. { self.off = repli(spin - k * PI); if k as i64 & 1 != 0 { self.sw = !self.sw; } } else { self.off = spin; } }
    fn compter_saut(&mut self) {
        let Some(a) = self.a.clone() else { return }; let mut flips = a.flips; let deg = libm::floor(a.spin / PI + 0.5).abs() * 180.; if let Some((f, _)) = self.flip.take() { self.figure(f.nom(), f.points()); flips += 1; } if a.prise > 0.22 { self.figure(if a.courbe { "Method" } else { "Indy" }, 150. + a.prise * 400.); } if deg > 0. { self.figure(format!("{deg}"), deg * 1.6); }
        let hi = a.top - a.y0; if a.vert && hi > 0.7 { self.figure(format!("Air {hi:.1} m").replace('.', ","), hi * 160.); } else if a.oll && flips == 0 && deg == 0. && !a.vert && a.t > 0.3 { self.figure("Ollie", 60.); }
    }
    fn atterrir(&mut self, q: V) {
        let spin = self.a.as_ref().map_or(0., |a| a.spin); let err = (spin - libm::floor(spin / PI + 0.5) * PI).abs(); if self.flip.is_some_and(|f| f.1 < 0.62) { self.p = q; return self.tomber(Some(4)); } if err > 1.15 { self.p = q; return self.tomber(Some(5)); }
        self.compter_saut(); self.p = q; self.n = normale(q.0, q.2); let n = self.n; let imp = -self.v.dot(n); let s0 = self.v.0.hypot(self.v.2); self.v = self.v.le_long(n); if self.v.long() < s0 * 0.6 { self.v = self.v.unit() * (s0 * 0.6).max(0.1); } self.finir_tour(); if self.v.long() > 0.3 { self.f = self.v.unit(); } self.m = Mode::Sol; self.land = borne(imp / 7., 0.25, 1.); self.a = None; if let Some(c) = &mut self.combo { c.t = 0.; } self.faits.push(Fait::Pose(self.land));
    }

    /* ── Sur une barre ── */
    fn accrocher(&mut self, i: usize, t: f64) {
        let r = plan().rails[i]; let d = if self.v.0 * r.ux + self.v.2 * r.uz < 0. { -1. } else { 1. }; let k = self.touches; let genre = if k & HAUT_ > 0 { Glisse::Nez } else if k & BAS > 0 { Glisse::Talon } else if k & (GAUCHE | DROITE) > 0 { Glisse::Travers } else { Glisse::Droite }; self.compter_saut(); self.finir_tour(); self.off = repli(self.off);
        self.m = Mode::Glisse; let g = Barre_ { r: i, d, genre, t: borne(t, 0., r.l), s: borne(self.v.0.hypot(self.v.2), 4.6, 9.), l: 0. }; self.g = Some(g); self.p = sur_rail(&g); self.f = V(d * r.ux, 0., d * r.uz); self.v = self.f * g.s; self.a = None; self.n = HAUT; self.figure(genre.nom(), 100.); self.faits.push(Fait::Accroche(!r.libre));
    }
    fn glisse(&mut self, dt: f64) {
        let mut g = self.g.expect("sur une barre"); let r = plan().rails[g.r]; g.s = borne(g.s - dt * (0.5 + g.d * r.p * 6.), 4., 10.); g.t += g.d * g.s * dt; self.p = sur_rail(&g); g.l += g.s * dt; self.v = V(g.d * g.s * r.ux, 0., g.d * g.s * r.uz); self.g = Some(g); if let Some(c) = &mut self.combo { c.pts += g.s * dt * 110.; c.t = 0.; } if self.tient(SAUT) { self.crouch = (self.crouch + dt * 3.).min(1.); }
        let bout = g.t < 0. || g.t > r.l; if bout || self.depuis < 0.0375 { self.m = Mode::Sol; self.g = None; if !bout { self.ollie(); } else { let n = self.n; self.vol(n); self.v.1 = 1.3; self.sans = 0.3; } }
    }

    /* ── Par terre ── */
    fn chute(&mut self, dt: f64) {
        self.bail += dt; let mut c = self.corps.take().expect("chute sans corps"); let mut b = self.planche.expect("chute sans planche"); if self.leve == 0. { let choc = c.pas(dt); if choc > 1.6 && self.bail - self.dernier_choc > 0.14 { self.dernier_choc = self.bail; self.faits.push(Fait::Rebond(choc)); } self.p = self.p.vers(c.centre - V(0., 0.2, 0.), amorti(dt, 9.)); }
        b.v.1 -= G * dt; b.p += b.v * dt; let h = haut(b.p.0, b.p.2); if b.p.0.abs() > LIM.0 { b.p.0 = b.p.0.signum() * LIM.0; b.v.0 *= -0.4; } if b.p.2.abs() > LIM.1 { b.p.2 = b.p.2.signum() * LIM.1; b.v.2 *= -0.4; } for i in &ILOTS { let (x, z) = (b.p.0 - i.x, b.p.2 - i.z); let l = x.hypot(z).max(1e-9); let r = i.r + 0.2; if l < r { b.p.0 = i.x + x / l * r; b.p.2 = i.z + z / l * r; b.v.0 *= -0.4; b.v.2 *= -0.4; } }
        if h - b.p.1 > 0.35 { b.p = b.p - b.v * dt; b.v.0 *= -0.4; b.v.2 *= -0.4; } else if b.p.1 <= h { if b.v.1 < -1.5 { self.faits.push(Fait::Planche); } b.p.1 = h; b.v.1 = if b.v.1 < -1. { -b.v.1 * 0.32 } else { 0. }; let k = libm::exp(-dt * if b.bt > 4. { 0.7 } else { 3.4 }); b.v.0 *= k; b.v.2 *= k; b.vl *= libm::exp(-dt * 3.); if b.v.1 == 0. { let n = normale(b.p.0, b.p.2); b.v += n * (G * dt * n.1 * 0.8); b.v.1 = 0.; } } b.tour = (b.tour + dt * 1.9).min(1.); b.lacet += b.vl * dt; self.planche = Some(b); let calme = c.calme; self.corps = Some(c);
        if self.leve == 0. && self.bail > 1.25 && (calme > 0.35 || self.bail > 2.8) { self.relever(); } if self.leve > 0. { self.leve += dt / 0.8; if self.leve >= 1. { self.leve = 0.; self.corps = None; self.planche = None; self.m = Mode::Sol; } }
    }
    /// sur place si le sol le permet, sinon au dernier endroit sûr
    fn relever(&mut self) {
        let mut c = self.corps.take().unwrap(); let (x, z) = (borne(c.centre.0, -LIM.0 + 1., LIM.0 - 1.), borne(c.centre.2, -LIM.1 + 1., LIM.1 - 1.)); let h0 = haut(x, z); let bon = |a: f64, b: f64| courbe(a, b).is_none() && !ILOTS.iter().any(|i| (a - i.x).hypot(b - i.z) < i.r + 0.3) && normale(a, b).1 > 0.92 && (haut(a, b) - h0).abs() < 0.3; let mut f = plat(self.f);
        if bon(x, z) && bon(x + 0.5, z) && bon(x - 0.5, z) && bon(x, z + 0.5) && bon(x, z - 0.5) { self.p = V(x, h0, z); } else { self.p = V(self.sur.0, haut(self.sur.0, self.sur.2), self.sur.2); f = plat(self.sur_f); c.deplacer(self.p); if let Some(b) = &mut self.planche { b.p = self.p; } self.faits.push(Fait::Retour); }
        if f.dot(f) < 0.01 { f = V(1., 0., 0.); } self.v = NUL; self.f = f.unit(); self.n = normale(self.p.0, self.p.2); self.off = 0.; self.crouch = 0.; self.vire = 0.; self.land = 0.; self.sw = false; self.pousse = false; self.leve = 0.001; self.corps = Some(c); self.faits.push(Fait::Debout);
    }
}
const HAUT_: u32 = touches::HAUT;
pub fn sur_rail(g: &Barre_) -> V { let r = &plan().rails[g.r]; V(r.a.0 + r.ux * g.t, r.a.1 + r.p * g.t, r.a.2 + r.uz * g.t) }
