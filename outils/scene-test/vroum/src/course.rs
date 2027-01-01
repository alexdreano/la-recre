//! Une course entière : départ, tours, adversaires, surprises, arrivée. Aucune image : ce qui se passe est raconté dans `signaux`.
use crate::{circuits::CIRCUITS, physique::*, piste::{N, Piste, lire, tour}}; use libm::{atan2, floor, hypot}; use std::f64::consts::PI; use vivant::{De, borne};
pub const TOURS: usize = 3; pub const NB: usize = 8; /// place du joueur sur la grille (0 : devant)
const PLACE: usize = 5; const MOI: usize = 0;
/// vitesse, force des adversaires, aide au volant
pub struct Niveau { pub m: f64, talent: f64, aide: bool, malin: f64 }
pub const NIVEAUX: [Niveau; 3] = [Niveau { m: 0.8, talent: 0.87, aide: true, malin: 0.3 }, Niveau { m: 1., talent: 0.945, aide: false, malin: 0.65 }, Niveau { m: 1.17, talent: 0.985, aide: false, malin: 1. }];
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Signal { Kart(usize, Evt), Rebond(f64, f64), BallonFini(f64, f64, f64), FlaqueFinie(f64, f64, f64), Feu(usize), Partez, Canon, Tour(usize), DemiTour, Rang(usize), Arrivee(usize), Fin }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Phase { Feu, Course, Fini }
pub struct Boite { pub x: f64, pub y: f64, pub z: f64, /// absente encore tant de secondes
    pub t: f64 }
pub struct Ballon { de: usize, cible: Option<usize>, pub i: f64, d: f64, v: f64, pub t: f64, h: f64, vh: f64, pub x: f64, pub y: f64, pub z: f64 }
pub struct Flaque { de: usize, i: f64, d: f64, pub x: f64, pub y: f64, pub z: f64, pub t: f64, pub cap: f64, pub pente: f64 }
#[derive(Clone, Copy, Default)] pub struct Plot { pub ici: [f64; 3], pub p: [f64; 3], v: [f64; 3], pub a: f64, pub b: f64, wa: f64, t: f64 }
/// les touches tenues : gauche, droite, gaz, frein, dérapage ; et le téléphone, où le kart accélère tout seul
pub const GAUCHE: u32 = 1; pub const DROITE: u32 = 2; pub const GAZ: u32 = 4; pub const FREIN: u32 = 8; pub const SAUT: u32 = 16; pub const SEUL: u32 = 32;
pub struct Course { pub p: Piste, /// le premier est le joueur
    pub l: Vec<Kart>, pub niv: usize, pub t: f64, pub phase: Phase, pub tour: usize, feu: i32, pub rang: usize, pub fin: f64, finie: bool, depart: f64, avant: u32, /// le volant sous le pouce, de -1 à 1
    pub volant: f64, pub cmd: Cmd, /// le joueur aussi est conduit par la machine
    pub auto: bool, pub boites: Vec<Boite>, pub ballons: Vec<Ballon>, pub flaques: Vec<Flaque>, pub plots: Vec<Plot>, pub signaux: Vec<Signal>, pub de: De }
impl Course {
    pub fn nouvelle(circuit: usize, niv: usize, graine: u64) -> Course {
        let p = Piste::nouvelle(&CIRCUITS[circuit]); let mut de = De::nouveau(graine); let mut o: Vec<usize> = (0..NB).collect(); melanger(&mut o, &mut de); let l = o.into_iter().enumerate().map(|(n, k)| { let mut a = Kart::nouveau(k); if n > 0 { a.ia = Some(Ia::nouvelle(de.entre(0.4, 1.), 3.)); } a }).collect(); // les pilotes sont tirés au sort
        let mut c = Course { p, l, niv, t: -3.6, phase: Phase::Feu, tour: 0, feu: -1, rang: PLACE + 1, fin: 0., finie: false, depart: 0., avant: 0, volant: 0., cmd: Cmd::default(), auto: false, boites: vec![], ballons: vec![], flaques: vec![], plots: vec![], signaux: vec![], de }; c.garnir(); c.ranger(); c
    }
    pub fn changer(&mut self, circuit: usize) { self.p = Piste::nouvelle(&CIRCUITS[circuit]); self.garnir(); self.ranger(); }
    fn garnir(&mut self) {
        let p = &self.p; self.boites = p.c.bulles.iter().flat_map(|b| { let i = p.pres(b.0, b.1) as f64; let n = b.2; (0..n as usize).map(move |k| { let d = (k as f64 - (n - 1.) / 2.) * 2.55; let q = p.place(i, d); Boite { x: q.0, y: p.sol(i, d) + 1.05, z: q.1, t: 0. } }) }).collect();
        self.plots = p.c.plots.iter().flat_map(|q| { let i0 = p.pres(q.0, q.1); (0..3).map(move |k| { let i = tour((i0 + k * 4) as f64); let s = if lire(&p.k, i) < 0. { -1. } else { 1. }; let d = s * (lire(&p.large, i) + 1.7); let q = p.place(i, d); let ici = [q.0, p.sol(i, d), q.1]; Plot { ici, p: ici, ..Plot::default() } }) }).collect();
    }
    /// tout le monde sur la grille
    pub fn ranger(&mut self) {
        self.t = -3.6; self.phase = Phase::Feu; self.tour = 0; self.feu = -1; self.rang = PLACE + 1; self.fin = 0.; self.finie = false; self.depart = 0.; self.avant = 0; self.cmd = Cmd::default(); self.ballons.clear(); self.flaques.clear(); self.signaux.clear(); for b in &mut self.boites { b.t = 0.; } for q in &mut self.plots { *q = Plot { ici: q.ici, p: q.ici, ..Plot::default() }; }
        let f = &NIVEAUX[self.niv]; let mut ordre: Vec<usize> = (1..NB).collect(); melanger(&mut ordre, &mut self.de); ordre.insert(PLACE, MOI);
        for (n, a) in ordre.into_iter().enumerate() { let (i, d) = self.p.grille(n); let k = &mut self.l[a]; k.poser(&self.p, i, d); k.prog = -self.p.en(5. + n as f64 * 3.1); k.fini = 0.; k.objet = None; k.futur = None; k.roulette = 0.; k.bulle = 0.; k.abri = 0.; k.braq = 0.; k.figure = 0.; k.evts.clear(); k.talent0 = if a == MOI { 1. } else { f.talent + (NB - 1 - n) as f64 * 0.007 }; k.talent = k.talent0; let de = &mut self.de; if let Some(b) = &mut k.ia { b.d = None; b.ecart = d * 0.5; b.t = de.entre(0.5, 2.); b.attend = de.entre(2., 5.); b.reflexe = de.entre(0.02, 0.3); b.malin = b.malin0 * f.malin; } }
    }
    pub fn moi(&self) -> &Kart { &self.l[MOI] }
    pub fn classement(&self) -> Vec<usize> { let mut o: Vec<usize> = (0..NB).collect(); o.sort_by(|a, b| { let (a, b) = (&self.l[*a], &self.l[*b]); match (a.fini > 0., b.fini > 0.) { (true, true) => a.fini.total_cmp(&b.fini), (true, false) => std::cmp::Ordering::Less, (false, true) => std::cmp::Ordering::Greater, _ => b.prog.total_cmp(&a.prog) } }); o }
    fn place_de(&self, n: usize) -> usize { self.classement().iter().position(|a| *a == n).unwrap() + 1 }
    /// la surprise du joueur
    pub fn lancer(&mut self) { if self.phase == Phase::Course && self.l[MOI].roulette == 0. { self.utiliser(MOI); } }
    fn commandes(&mut self, touches: u32) -> Cmd {
        let a = |t: u32| touches & t != 0; let g = a(DROITE) as i32 - a(GAUCHE) as i32; let x = self.volant; let mut dir = if g != 0 { g as f64 } else if x.abs() < 0.1 { 0. } else { x.signum() * ((x.abs() - 0.1) * 1.35).min(1.) }; let frein = a(FREIN); let gaz = a(GAZ) || a(SEUL) && !frein; let (p, k) = (&self.p, &self.l[MOI]);
        if NIVEAUX[self.niv].aide && k.v > 6. && k.derive == 0. { let w = lire(&p.large, k.i); let q = p.place(k.i + p.en(6. + k.v * 0.5), borne(k.d, -w * 0.4, w * 0.4)); let e = -angle(atan2(q.0 - k.x, q.1 - k.z) - k.cap); dir = borne(dir + borne(e * 1.6, -0.75, 0.75) * if dir != 0. { 0.35 } else { 0.8 }, -1., 1.); } // niveau doux : la route guide un peu le volant
        Cmd { gaz: gaz as i32 as f64, frein: frein as i32 as f64, dir, saut: a(SAUT) }
    }
    pub fn avancer(&mut self, dt: f64, touches: u32) {
        self.t += dt; let m = NIVEAUX[self.niv].m; let neuves = touches & !self.avant; self.avant = touches;
        if self.phase == Phase::Feu {
            if neuves & GAZ != 0 || touches & SEUL != 0 && neuves & SAUT != 0 { self.depart = self.t; } self.cmd = Cmd::default();
            let f = floor(self.t + 3.) as i32; if f != self.feu && (0..3).contains(&f) { self.feu = f; self.signaux.push(Signal::Feu(f as usize)); } for k in &mut self.l { k.pente = (self.p.sol(k.i + 1., k.d) - self.p.sol(k.i - 1., k.d)) / (2. * self.p.pas); }
            if self.t >= 0. { self.phase = Phase::Course; self.signaux.push(Signal::Partez); let c = 0.3 * NIVEAUX[self.niv].malin; for k in &mut self.l[1..] { if self.de.un() < c { k.elan(0.7, 1.); } } if self.depart > -0.75 && self.depart < -0.02 { self.l[MOI].elan(1.1, 1.); self.signaux.push(Signal::Canon); } } return;
        }
        let n = (dt * 100.).ceil().max(1.); let h = dt / n; for _ in 0..n as usize {
            let gene: Vec<(f64, f64)> = self.flaques.iter().map(|f| (f.i, f.d)).collect(); let (pm, fm) = (self.l[MOI].prog, self.l[MOI].fini > 0.);
            for a in 0..NB { let auto = a != MOI || self.l[a].fini > 0. || self.auto; if auto { let t = self.t; let k = &mut self.l[a]; if k.ia.is_none() { k.ia = Some(Ia::nouvelle(0.7, 1.)); } if a != MOI || !self.auto { let e = borne((pm - k.prog) / self.p.en(70.), -1., 1.); k.talent = k.talent0 * (1. + if fm || k.fini > 0. { -0.02 } else { e * if e > 0. { 0.055 } else { 0.075 } }); }
                    let mut c = piloter(&mut self.l, a, &self.p, &gene, h, m, &mut self.de); if a != MOI && t < self.l[a].ia.unwrap().reflexe { c.gaz = 0.; } self.l[a].avancer(&self.p, c, h, m); } else { let c = self.commandes(touches); self.cmd = c; self.l[a].avancer(&self.p, c, h, m); } }
            heurts(&mut self.l); self.objets(h);
        }
        for a in 0..NB { // surprises des adversaires, arrivées
            if self.l[a].fini == 0. && self.l[a].objet.is_some() && (a != MOI || self.auto) { let niv = self.niv; let att = self.de.entre(2., 6.); let b = self.l[a].ia.as_mut().unwrap(); b.attend -= dt; if b.attend <= 0. { b.attend = att; let cible = self.devant(a, 1e9); let k = &mut self.l[a]; if k.objet == Some(Objet::Ballon) && (cible.is_none() || cible == Some(MOI) && niv == 0) { k.objet = Some(Objet::Confiture); } if !(k.objet == Some(Objet::Piment) && lire(&self.p.k, k.i + 20.).abs() > 0.025) { self.utiliser(a); } } }
            let k = &mut self.l[a]; if k.fini == 0. && k.prog >= (TOURS * N) as f64 { k.fini = self.t; }
        }
        for a in 0..NB { for e in std::mem::take(&mut self.l[a].evts) { self.signaux.push(Signal::Kart(a, e)); } }
        let k = &self.l[MOI]; if k.fini == 0. { let t = borne(floor(k.prog / N as f64), 0., (TOURS - 1) as f64) as usize; if t > self.tour { self.tour = t; self.signaux.push(Signal::Tour(t)); } if k.envers > 1. { self.signaux.push(Signal::DemiTour); } }
        else if self.phase == Phase::Course { self.phase = Phase::Fini; self.fin = self.t; let r = self.place_de(MOI); self.rang = r; self.signaux.push(Signal::Arrivee(r)); let k = &mut self.l[MOI]; k.objet = None; k.derive = 0.; }
        if self.phase == Phase::Fini && !self.finie && self.t - self.fin > 2.6 { self.finie = true; self.signaux.push(Signal::Fin); } let r = self.place_de(MOI); if r != self.rang && self.phase == Phase::Course { self.rang = r; self.signaux.push(Signal::Rang(r)); }
    }
    /* ── Surprises ── */
    /// le kart juste devant, à moins de tant de mètres
    fn devant(&self, a: usize, loin: f64) -> Option<usize> { let p0 = self.l[a].prog; (0..NB).filter(|b| self.l[*b].prog > p0 && self.l[*b].prog - p0 < self.p.en(loin)).min_by(|x, y| self.l[*x].prog.total_cmp(&self.l[*y].prog)) }
    fn tirer(&mut self, rang: usize) -> Objet { let u = rang as f64 / (NB - 1) as f64; let l = [(Objet::Piment, 0.12 + u * 0.55), (Objet::Ballon, 0.1 + if rang > 0 { 0.3 * (1. - (u - 0.5).abs()) } else { 0. }), (Objet::Confiture, 0.42 * (1. - u)), (Objet::Bulle, 0.34 * (1. - u * 0.6))]; let mut r = self.de.un() * l.iter().map(|a| a.1).sum::<f64>(); for (o, p) in l { r -= p; if r <= 0. { return o; } } Objet::Piment }
    fn utiliser(&mut self, a: usize) {
        let cible = self.devant(a, 95.); let p = &self.p; let k = &mut self.l[a]; if k.toupie > 0. { return; } let Some(o) = k.objet.take() else { return };
        match o { Objet::Piment => { k.elan(1.9, 1.1); k.evts.push(Evt::Piment); } Objet::Bulle => { k.bulle = 9.; k.evts.push(Evt::Protege); }
            Objet::Ballon => { let i = k.i + p.en(2.6); let q = p.place(i, k.d); self.ballons.push(Ballon { de: a, cible, i, d: k.d, v: k.v.max(24.) + 15., t: 0., h: 0.8, vh: 4., x: q.0, y: p.sol(i, k.d) + 0.8, z: q.1 }); k.evts.push(Evt::Lance); }
            Objet::Confiture => { let i = tour(k.i - p.en(3.)); let q = p.place(i, k.d); self.flaques.push(Flaque { de: a, i, d: k.d, x: q.0, y: p.sol(i, k.d) + 0.02, z: q.1, t: 0., cap: k.cap, pente: k.pente }); k.evts.push(Evt::Pose); if self.flaques.len() > 9 { self.flaques.remove(0); } } }
    }
    fn objets(&mut self, dt: f64) {
        for n in 0..self.boites.len() { let b = &mut self.boites[n]; if b.t > 0. { b.t -= dt; continue; } let (x, y, z) = (b.x, b.y, b.z); let Some(a) = self.l.iter().position(|k| (k.x - x).abs() < 1.7 && (k.z - z).abs() < 1.7 && (k.y + 0.9 - y).abs() < 1.7 && hypot(k.x - x, k.z - z) < 1.6) else { continue }; b.t = 4.5; let k = &mut self.l[a]; k.evts.push(Evt::BullePrise(n)); if k.objet.is_none() && k.roulette == 0. { let p0 = k.prog; k.roulette = 1.15; let r = self.l.iter().filter(|o| o.prog > p0).count(); let o = self.tirer(r); self.l[a].futur = Some(o); } }
        for k in &mut self.l { if k.roulette > 0. { k.roulette -= dt; if k.roulette <= 0. { k.roulette = 0.; k.objet = k.futur; k.evts.push(Evt::Objet); } } }
        let (p, l, de, s) = (&self.p, &mut self.l, &mut self.de, &mut self.signaux); let nf = N as f64; let mut sens = || if de.un() < 0.5 { 1. } else { -1. };
        self.ballons.retain_mut(|b| {
            b.t += dt; b.i += b.v * dt / p.pas / (1. - b.d * lire(&p.k, b.i)).max(0.6); if let Some(c) = b.cible { let c = &l[c]; let mut e = c.i - tour(b.i); if e < -nf / 2. { e += nf; } b.d += borne((c.d - b.d) * 5., -9., 9.) * dt * if e.abs() < p.en(45.) { 1. } else { 0.35 }; } else { b.d -= b.d * dt * 0.5; } b.vh -= 26. * dt; b.h += b.vh * dt; if b.h < 0.62 { b.h = 0.62; b.vh = 6.2; s.push(Signal::Rebond(b.x, b.z)); }
            (b.x, b.z) = p.place(b.i, b.d); b.y = p.sol(tour(b.i), b.d) + b.h; let mut fin = b.t > 6.; for (a, k) in l.iter_mut().enumerate() { if (a != b.de || b.t > 0.8) && hypot(k.x - b.x, k.z - b.z) < 1.55 && (k.y - b.y).abs() < 2.4 { k.tourner(sens()); k.evts.push(Evt::Touche); fin = true; break; } } if fin { s.push(Signal::BallonFini(b.x, b.y, b.z)); } !fin });
        self.flaques.retain_mut(|f| { f.t += dt; let mut fin = f.t > 45.; for (a, k) in l.iter_mut().enumerate() { if k.sol && (a != f.de || f.t > 1.) && hypot(k.x - f.x, k.z - f.z) < 1.7 { k.tourner(sens()); k.evts.push(Evt::Glisse); fin = true; break; } } if fin { s.push(Signal::FlaqueFinie(f.x, f.y, f.z)); } !fin });
        for q in &mut self.plots {
            if q.t == 0. { for k in l.iter_mut() { if hypot(k.x - q.p[0], k.z - q.p[2]) < 1.15 && (k.y - q.p[1]).abs() < 1. { q.t = 0.001; q.v = [k.vx * 1.15 + de.entre(-3., 3.), 4. + hypot(k.vx, k.vz) * 0.22, k.vz * 1.15 + de.entre(-3., 3.)]; q.wa = de.entre(7., 13.); q.b = atan2(k.vx, k.vz); k.evts.push(Evt::Plot); break; } } continue; }
            q.t += dt; q.v[1] -= 26. * dt; for e in 0..3 { q.p[e] += q.v[e] * dt; } q.a += q.wa * dt; let y0 = q.ici[1] + 0.2; if q.p[1] < y0 && q.v[1] < 0. { q.p[1] = y0; q.v[1] *= -0.42; q.v[0] *= 0.6; q.v[2] *= 0.6; q.wa *= 0.6; if q.v[1].abs() < 1. { q.v[1] = 0.; q.v[0] *= 0.9; q.v[2] *= 0.9; q.wa = 0.; q.a += (PI / 2. - q.a % (2. * PI)) * 0.2; } } if q.t > 7. { *q = Plot { ici: q.ici, p: q.ici, b: q.b, ..Plot::default() }; }
        }
    }
    /// pilote d'essai : avance d'un coup jusqu'à l'arrivée, sans image
    pub fn courir(&mut self, secondes: f64) -> f64 { self.auto = true; let mut t = 0.; while t < secondes && self.l[MOI].fini == 0. { self.avancer(1. / 60., 0); self.signaux.clear(); t += 1. / 60.; } self.l[MOI].fini }
}
fn melanger(l: &mut [usize], de: &mut De) { for i in (1..l.len()).rev() { l.swap(i, (de.un() * (i + 1) as f64) as usize); } }
#[cfg(test)] mod essais { use super::*;
    #[test] fn tous_les_circuits_se_courent() {
        for c in 0..5 { for niv in 0..3 { let (mut temps, mut rangs, mut toupies, mut remis, mut sorties) = (vec![], vec![], 0, 0, 0); for g in 0..4 { let mut j = Course::nouvelle(c, niv, 100 + g); j.auto = true; let mut t = 0.; let mut ecoule = [false; 30];
            while t < 400. && j.l.iter().any(|k| k.fini == 0.) { j.avancer(1. / 60., 0); t += 1. / 60.; for s in std::mem::take(&mut j.signaux) { match s { Signal::Kart(_, Evt::Toupie) => toupies += 1, Signal::Kart(_, Evt::Remis) => remis += 1, Signal::Kart(_, Evt::BullePrise(n)) => ecoule[n] = true, _ => {} } }
                for k in &j.l { assert!(k.x.is_finite() && k.y.is_finite() && k.v.is_finite() && k.cap.is_finite()); let lim = lire(if k.d > 0. { &j.p.droite } else { &j.p.gauche }, k.i); if k.d.abs() > lim + 0.3 { sorties += 1; } assert!(k.y > j.p.sol(k.i, k.d) - 0.05, "sous la route"); } assert!(j.flaques.len() < 10 && j.ballons.len() < 30); }
            assert!(j.l.iter().all(|k| k.fini > 0.), "{} {niv} {g} : quelqu'un n'arrive pas", CIRCUITS[c].id); temps.push(j.l[0].fini); rangs.push(j.place_de(0)); }
            let m = temps.iter().sum::<f64>() / 4.; eprintln!("{:9} {niv} : {m:.1} s, rangs {rangs:?}, {toupies} toupies, {remis} remis, {sorties} sorties", CIRCUITS[c].id); assert_eq!(sorties, 0); assert!(remis < 12); } }
    }
    #[test] fn meme_graine_meme_course() { let f = |g| { let mut c = Course::nouvelle(2, 1, g); c.courir(300.) }; assert_eq!(f(5), f(5)); assert_ne!(f(5), f(6)); }
    /// le joueur sans la machine : tenir l'accélérateur sans tourner n'emmène pas loin, freiner arrête, reculer marche
    #[test] fn les_commandes_repondent() {
        let mut c = Course::nouvelle(0, 1, 3); while c.phase == Phase::Feu { c.avancer(1. / 60., 0); } for _ in 0..120 { c.avancer(1. / 60., GAZ); } assert!(c.moi().v > 15.); let cap = c.moi().cap; for _ in 0..30 { c.avancer(1. / 60., GAZ | DROITE); } assert!(angle(c.moi().cap - cap) < -0.2); for _ in 0..120 { c.avancer(1. / 60., FREIN); } assert!(c.moi().v < 0.);
        // le départ canon : appuyer juste avant le vert
        let mut c = Course::nouvelle(0, 1, 3); while c.phase == Phase::Feu { let t = if c.t > -0.4 { GAZ } else { 0 }; c.avancer(1. / 60., t); } assert!(c.signaux.contains(&Signal::Canon)); assert!(c.moi().turbo > 1.);
       
    }
}
