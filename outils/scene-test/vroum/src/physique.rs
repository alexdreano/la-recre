//! La conduite. Tous les karts, joueur et adversaires, obéissent aux mêmes règles ; un circuit peut changer l'adhérence, la glisse et la gravité.
use crate::piste::{N, Piste, lire, tour}; use libm::{atan2, cos, exp, hypot, sin}; use std::f64::consts::PI; use vivant::{De, amorti as mou, borne};
/* ── Réglages faciles à retoucher ── */
/// vitesses en m/s, virage en radians par seconde
pub const VMAX: f64 = 26.; const ACCEL: f64 = 15.5; const FREIN: f64 = 34.; const RECUL: f64 = 8.; const ROUE: f64 = 1.5;
/// vitesse à laquelle la trajectoire rejoint le nez du kart : normale, en dérapage
const ADHERENCE: f64 = 9.5; const GLISSE: f64 = 2.7; const GRAVITE: f64 = 30.; const BOND: f64 = 5.4; const HERBE: f64 = 0.56; const TURBO: f64 = 1.36;
/// dérapage : secondes pour chaque couleur d'étincelles, durée de l'élan gagné
const ETAGES: [f64; 3] = [0.75, 1.6, 2.7]; const ELAN: [f64; 3] = [0.7, 1.25, 2.];
pub fn angle(a: f64) -> f64 { (a + PI).rem_euclid(2. * PI) - PI } fn signe(v: f64) -> f64 { if v > 0. { 1. } else if v < 0. { -1. } else { 0. } }
/// ce qui arrive à un kart : l'image et la page s'en servent
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Evt { Bond, Figure, Derive, Elan(usize), Etage(usize), Accel, Mur(f64), Choc(f64), Envol, Sol(f64), Remis, Toupie, Bulle, BullePrise(usize), Objet, Piment, Protege, Lance, Pose, Touche, Glisse, Plot }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Objet { Piment, Ballon, Confiture, Bulle }
#[derive(Clone, Copy, Default, Debug)] pub struct Cmd { /// de 0 à 1
    pub gaz: f64, pub frein: f64, /// -1 à gauche, 1 à droite
    pub dir: f64, pub saut: bool }
#[derive(Clone, Copy, Debug)] pub struct Ia { pub t: f64, pub ecart: f64, pub malin: f64, pub malin0: f64, pub repos: f64, pub attend: f64, pub reflexe: f64, tient: f64, pub d: Option<f64>, c: Cmd }
impl Ia { pub fn nouvelle(malin: f64, attend: f64) -> Ia { Ia { t: 0., ecart: 0., malin, malin0: malin, repos: 0., attend, reflexe: 0., tient: 0., d: None, c: Cmd::default() } } }
/// position, vitesse, cap, et place sur la piste (i, d) ; `k` : son pilote
#[derive(Clone, Debug, Default)] pub struct Kart { pub k: usize, pub x: f64, pub y: f64, pub z: f64, pub vx: f64, pub vy: f64, pub vz: f64, pub cap: f64, pub i: f64, pub d: f64, /// échantillons parcourus depuis la ligne
    pub prog: f64, pub sol: bool, air: f64, pub v: f64, pub lat: f64, pub wz: f64, pub braq: f64, pub derive: f64, charge: f64, pub etage: usize, pub turbo: f64, pub force: f64, pub toupie: f64, pub sens: f64, pub bulle: f64, pub herbe: bool, pub vib: bool, pub pont: bool, pub figure: f64, bloque: f64, pub envers: f64, pub talent: f64, pub talent0: f64, choc: f64, attente: bool, petit: bool, saut_avant: bool, pub pente: f64, pub devers: f64, sfp: f64, pub abri: f64, pub fini: f64, pub objet: Option<Objet>, pub futur: Option<Objet>, pub roulette: f64, pub ia: Option<Ia>, pub evts: Vec<Evt> }
const RAYON: f64 = 1.02;
impl Kart {
    pub fn nouveau(k: usize) -> Kart { Kart { k, sol: true, force: 1., sens: 1., talent: 1., talent0: 1., ..Kart::default() } }
    pub fn poser(&mut self, p: &Piste, i: f64, d: f64) { let q = p.place(i, d); self.x = q.0; self.z = q.1; self.y = p.sol(i, d); self.i = tour(i); self.d = d; self.cap = p.cap(i); for v in [&mut self.vx, &mut self.vy, &mut self.vz, &mut self.v, &mut self.wz, &mut self.lat, &mut self.air, &mut self.derive, &mut self.charge, &mut self.toupie, &mut self.turbo, &mut self.bloque, &mut self.envers] { *v = 0.; } self.sol = true; self.etage = 0; self.attente = false; }
    pub fn elan(&mut self, t: f64, f: f64) { if self.turbo < t || self.force < f { self.turbo = self.turbo.max(t); self.force = f; } }
    /// le kart part en tête-à-queue, sauf si sa bulle l'a protégé
    pub fn tourner(&mut self, sens: f64) { if self.bulle > 0. { self.bulle = 0.; self.evts.push(Evt::Bulle); return; } if self.toupie > 0. || self.abri > 0. { return; } self.toupie = 1.15; self.sens = sens; self.derive = 0.; self.charge = 0.; self.etage = 0; self.turbo = 0.; self.evts.push(Evt::Toupie); }
    fn lacher(&mut self) { self.derive = 0.; self.charge = 0.; self.etage = 0; }
    /// `m` : la vitesse de la course
    pub fn avancer(&mut self, p: &Piste, c: Cmd, dt: f64, m: f64) {
        let k = self; let v = VMAX * m * k.talent; for t in [&mut k.turbo, &mut k.bulle, &mut k.abri, &mut k.choc] { *t = (*t - dt).max(0.); } if k.turbo == 0. { k.force = 1.; } let ci = p.c;
        let (mut gaz, mut frein, mut dir) = (c.gaz, c.frein, c.dir); if k.toupie > 0. { k.toupie -= dt; gaz = 0.; frein = 0.25; dir = 0.; if k.toupie <= 0. { k.toupie = 0.; k.abri = 1.6; } }
        // le volant tourne progressivement, et revient plus vite qu'il ne part
        k.braq += (dir - k.braq) * mou(dt, if dir.abs() < k.braq.abs() || dir * k.braq < 0. { 13. } else { 8. }); let (mut fx, mut fz) = (sin(k.cap), cos(k.cap)); let mut vf = k.vx * fx + k.vz * fz;
        /* saut et dérapage */
        let appui = c.saut && !k.saut_avant; k.saut_avant = c.saut; if appui && k.sol && k.toupie == 0. { k.vy = BOND * ci.gravite; k.sol = false; k.y += 0.02; k.attente = true; k.petit = true; k.evts.push(Evt::Bond); } else if appui && !k.sol && !k.petit && k.figure == 0. && k.air > 0.06 { k.figure = 1.; k.sens = if dir < -0.2 { 1. } else { -1. }; k.evts.push(Evt::Figure); } // figure en l'air après le tremplin
        if !c.saut { k.attente = false; } if k.sol && k.attente && c.saut && dir.abs() > 0.3 && vf > v * 0.42 { k.derive = signe(dir); k.charge = 0.; k.etage = 0; k.attente = false; k.evts.push(Evt::Derive); }
        if k.derive != 0. { if !c.saut || vf < v * 0.33 || k.toupie > 0. { let e = k.etage; k.lacher(); if e > 0 && k.toupie == 0. && !c.saut { k.elan(ELAN[e - 1], 1.); k.evts.push(Evt::Elan(e)); } } else if k.sol { k.charge += dt * if k.herbe { 0.4 } else { 1. } * (0.8 + 0.45 * borne(dir * k.derive, 0., 1.)); let e = ETAGES.iter().filter(|s| k.charge > **s).count(); if e > k.etage { k.etage = e; k.evts.push(Evt::Etage(e)); } } }
        /* direction : on ne tourne pas à l'arrêt, un peu moins à pleine vitesse */
        let s = vf.abs(); let prise = (s / 5.).min(1.) * (1.18 - 0.34 * (s / 26.).min(1.)); let mut w = if k.derive != 0. { k.derive * (1.02 + 0.62 * k.braq * k.derive) } else { k.braq * ROUE * prise * if vf < -0.5 { -1. } else { 1. } }; if !k.sol { w *= 0.55; } k.wz += (w - k.wz) * mou(dt, 11.); k.cap -= k.wz * dt; fx = sin(k.cap); fz = cos(k.cap);
        if k.sol {
            /* la trajectoire rejoint le nez du kart : d'autant plus lentement qu'il dérape */
            let (rx, rz) = (-fz, fx); vf = k.vx * fx + k.vz * fz; let mut vl = k.vx * rx + k.vz * rz; let g = if k.toupie > 0. { 1.2 } else { (if k.derive != 0. { GLISSE * ci.glisse } else { ADHERENCE * ci.adherence }) * if k.herbe { 0.72 } else { 1. } }; let avant = hypot(vf, vl); vl *= exp(-g * dt); let apres = hypot(vf, vl); let rend = if apres > 0.01 && vf > 0. { 1. + (avant / apres - 1.) * if k.derive != 0. { 0.93 } else { 0.86 } } else { 1. }; vf *= rend; vl *= rend;
            /* moteur, frein, herbe, élan */
            let turbo = k.turbo > 0.; let vm = v * if k.herbe && !turbo { HERBE } else { 1. } * if turbo { TURBO * k.force } else { 1. };
            if turbo { vf += (vm - vf) * mou(dt, 5.5); } else if gaz > 0. && frein == 0. { vf += if vf < vm { ACCEL * m * gaz * (1.12 - (vf / vm).powi(2) * 0.98).min(1.) * dt } else { (vm - vf) * mou(dt, if k.herbe { 2.6 } else { 1.3 }) }; } else if frein > 0. { vf = if vf > 0.3 { (vf - FREIN * frein * dt).max(0.) } else if k.toupie > 0. { 0. } else { vf + (-RECUL - vf) * mou(dt, 2.2) }; } else { vf -= vf * mou(dt, 0.75); }
            if vf.abs() > 1. || gaz > 0. { vf -= k.pente * 5.5 * dt; } k.vx = fx * vf + rx * vl; k.vz = fz * vf + rz * vl; k.lat = vl;
        } else { k.air += dt; k.vy -= GRAVITE * ci.gravite * dt; }
        k.v = vf; k.x += k.vx * dt; k.z += k.vz * dt;
        /* place sur la piste */
        let n = N as f64; let q = p.projeter(k.x, k.z, k.i, 6); let mut di = q.0 - k.i; if di > n / 2. { di -= n; } if di < -n / 2. { di += n; } k.prog += di; (k.i, k.d) = q;
        /* barrières : on glisse le long, on rebondit un peu */
        let lim = lire(if k.d > 0. { &p.droite } else { &p.gauche }, k.i) - 0.95; let a = k.d.abs() - lim;
        if a > 0. { let c0 = signe(k.d); let (nx, nz) = (-lire(&p.tz, k.i) * c0, lire(&p.tx, k.i) * c0); let vn = k.vx * nx + k.vz * nz; k.x -= nx * a; k.z -= nz * a; k.d = c0 * lim;
            if vn > 0. { let f = (1. - vn * 0.022).max(0.72); k.vx = (k.vx - nx * vn * 1.38) * f; k.vz = (k.vz - nz * vn * 1.38) * f; if vn > 3. && k.choc == 0. { k.choc = 0.3; k.evts.push(Evt::Mur(vn)); if k.derive != 0. && vn > 7. { k.lacher(); } }
                let sens = if cos(k.cap - p.cap(k.i)) > 0. { 0. } else { PI }; if k.toupie == 0. { k.cap += angle(p.cap(k.i) + sens - k.cap) * mou(dt, 5.); } } }
        /* sol et suspension */
        let h = p.sol(k.i, k.d); let large = lire(&p.large, k.i); let ec = k.d.abs(); k.pont = lire(&p.pont, k.i) > 0.5; k.herbe = k.sol && ec > large + 0.75 && !k.pont; k.vib = k.sol && !k.pont && ec > large - 0.5 && ec <= large + 0.8 && lire(&p.k, k.i).abs() > 0.011;
        let e = 0.9; let mut sf = (p.sol(k.i + e / p.pas, k.d) - p.sol(k.i - e / p.pas, k.d)) / (2. * e); let sr = (p.sol(k.i, k.d + 0.8) - p.sol(k.i, k.d - 0.8)) / 1.6;
        if k.sol { let vs = (h - k.y) / dt; if h < k.y - 0.14 - k.v.abs() * dt * 0.5 { k.sol = false; k.air = 0.; k.petit = false; k.y += k.vy * dt; k.evts.push(Evt::Envol); } else { k.y = h; k.vy = borne(vs, -9., 9.); if sf < -0.45 { sf = k.sfp; } k.sfp = sf; } }
        else { k.y += k.vy * dt; if k.y <= h && k.vy <= 0. { let imp = -k.vy; k.y = h; k.sol = true; k.vy = 0.; k.evts.push(Evt::Sol(imp)); if k.figure > 0. { k.elan(0.8, 1.); k.evts.push(Evt::Elan(1)); k.figure = 0.; } k.air = 0.; } }
        let ac = k.cap - p.cap(k.i); if k.sol { let (c1, s1) = (cos(ac), sin(ac)); k.pente = sf * c1 - sr * s1; k.devers = sr * c1 + sf * s1; } else { k.pente += (borne(k.vy / k.v.abs().max(8.), -0.4, 0.3) - k.pente) * mou(dt, 3.); k.devers *= 1. - mou(dt, 3.); }
        /* accélérateurs peints au sol */
        if k.sol { for a in &p.accels { if tour(k.i - a.i) < a.long && (k.d - a.d).abs() < a.demi + 0.5 { if k.turbo < 0.8 { k.evts.push(Evt::Accel); } k.elan(1.05, 1.); } } }
        /* contresens et blocage */
        k.envers = if cos(k.cap - p.cap(k.i)) < -0.35 && vf > 2. { k.envers + dt } else { 0. }; k.bloque = if gaz > 0.5 && frein == 0. && hypot(k.vx, k.vz) < 1.6 && k.toupie == 0. { k.bloque + dt } else { 0. };
        if k.bloque > 2. { let (i, d) = (k.i, k.d * 0.4); k.poser(p, i, d); k.y += 1.6; k.sol = false; k.petit = true; k.abri = 1.5; k.evts.push(Evt::Remis); }
    }
}
/// deux karts se touchent : ils s'écartent et échangent leur élan
pub fn heurts(l: &mut [Kart]) { for a in 0..l.len() { for b in a + 1..l.len() { let (x, y) = l.split_at_mut(b); let (a, b) = (&mut x[a], &mut y[0]); let (dx, dz) = (b.x - a.x, b.z - a.z); let r = 2. * RAYON; let l2 = dx * dx + dz * dz; if l2 > r * r || (a.y - b.y).abs() > 1.3 || l2 < 1e-6 { continue; } let l = l2.sqrt(); let (nx, nz) = (dx / l, dz / l); let e = (r - l) / 2.; a.x -= nx * e; a.z -= nz * e; b.x += nx * e; b.z += nz * e; let v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if v > 0. { let j = 0.725 * v; a.vx -= nx * j; a.vz -= nz * j; b.vx += nx * j; b.vz += nz * j; if v > 2.2 { a.evts.push(Evt::Choc(v)); b.evts.push(Evt::Choc(v)); } } } } }
/// pilote automatique : il vise un point devant lui, coupe les virages, évite ses voisins et les flaques (`gene`)
pub fn piloter(l: &mut [Kart], n: usize, p: &Piste, gene: &[(f64, f64)], dt: f64, m: f64, de: &mut De) -> Cmd {
    let mut b = l[n].ia.unwrap(); let k = &l[n]; let nf = N as f64; b.t -= dt; if b.t <= 0. { b.t = 1.5 + de.un() * 2.5; b.ecart = (de.un() * 2. - 1.) * 2.6; }
    let v = k.v.abs().max(6.); let av = p.en(5. + v * 0.42); let kk = lire(&p.k, k.i + av * 1.1); let w = lire(&p.large, k.i) - 1.7; let mut but = borne(kk * 105., -w, w) * 0.75 + b.ecart; for a in &p.accels { if tour(a.i - k.i) < p.en(32.) && b.malin > 0.35 { but = a.d; } } if tour(p.tremplin.a - k.i) < p.en(22.) { but = borne(but, -3., 3.); }
    let cote = |d: f64| if k.d >= d { 1. } else { -1. }; for (j, o) in l.iter().enumerate() { if j == n { continue; } let mut e = o.i - k.i; if e < -nf / 2. { e += nf; } if e > 0. && e < p.en(9.) && (o.d - k.d).abs() < 1.9 && o.v < k.v + 1. { but += cote(o.d) * 2.4; } } for (i, d) in gene { if tour(i - k.i) < p.en(16.) && (d - but).abs() < 1.8 && b.malin > 0.3 { but += cote(*d) * 2.6; } }
    let d0 = b.d.unwrap_or(k.d); let d = d0 + (borne(but, -w, w) - d0) * mou(dt, 2.2); b.d = Some(d); let q = p.place(k.i + av, d); let e = angle(atan2(q.0 - k.x, q.1 - k.z) - k.cap); let c = &mut b.c; c.dir = borne(-e * 2.6, -1., 1.); c.gaz = 1.; c.frein = 0.; let k6 = lire(&p.k, k.i + p.en(6.));
    if k.derive != 0. { c.saut = lire(&p.k, k.i + p.en(4.)).abs() > 0.02 && k.charge < b.tient && signe(k6) == k.derive; if -e * k.derive < -0.38 { c.saut = false; } } else if k6.abs() > 0.03 && k.sol && k.v > VMAX * m * 0.7 && b.malin > 0.3 && b.repos <= 0. && signe(c.dir) == signe(k6) && c.dir.abs() > 0.3 { c.saut = true; b.repos = 2.5; b.tient = 0.9 + de.un() * 1.1; } else if k.sol && !k.attente { c.saut = false; } b.repos = (b.repos - dt).max(0.);
    if e.abs() > 0.9 && k.v > 14. { c.gaz = 0.35; } let c = b.c; l[n].ia = Some(b); c
}
