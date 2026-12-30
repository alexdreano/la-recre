//! Le vol, sans image : l'avion perd doucement de la hauteur, l'air chaud et les anneaux le prolongent. Au pas fixe de `PAS`, avec un hasard à graine : même suite de commandes, même partie partout. Copie des règles de `games/zou/jeu.js` : changer les deux.
use crate::voyage::*; use scene_paf::geo::*; use std::{f64::consts::PI, sync::Arc};
pub const PAS: f64 = 1. / 120.;
/// réglages du vol, les mêmes que `REG` dans jeu.js. `FREIN` : maison, village, mer
pub const DEPART: f64 = 12.; pub const PESE: f64 = 10.; pub const FREIN: [f64; 3] = [0.0062, 0.0043, 0.0043]; pub const PLANE: f64 = -0.082; pub const MONTE: f64 = 0.52; pub const PIQUE: f64 = 0.66; pub const ROULIS: f64 = 0.98; pub const VIRE: f64 = 1.3; pub const VMIN: f64 = 5.; pub const VMAX: f64 = 23.; pub const COURANT: f64 = 22.; pub const ANNEAU: f64 = 1.9; pub const COUP: f64 = 2.; pub const VIES: u32 = 3;
/// les points de l'avion qui touchent, et leur rayon
pub const POINTS: [(V, f64); 5] = [(V(0., 0., -1.2), 0.1), (V(0.8, 0.16, 0.75), 0.1), (V(-0.8, 0.16, 0.75), 0.1), (V(0., -0.2, 0.8), 0.12), (V(0., 0., 0.), 0.2)];
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Mode { Vol, /// il tourbillonne et tombe comme une feuille
    Choc, /// une rafale le ramasse et le remet sur la route
    Souffle }
/// ce qui vient d'arriver : la page en fait des sons, `vue.rs` des papiers et des gouttes
#[derive(Clone, Debug)] pub enum Fait { Courant, Rafale, Frotte(f64, V, V), Choc(V, V), Plouf(V), /// (place, série, numéro)
    Anneau(V, u32, usize), Manque, /// (lieu, étape) : l'avion y entre
    Lieu(usize, usize), Vie, Releve(V), Fin }
#[derive(Clone)] pub struct Jeu { pub t: f64, pub p: V, pub v: f64, pub cap: f64, pub tang: f64, pub roul: f64, vr: f64, vt: f64, /// l'élan que donne l'air
    pub e: V, pub ix: f64, pub iy: f64, pub mode: Mode, pub mt: f64, pub vie: u32, pub bonus: f64, pub anneaux: u32, pub serie: u32, pub lieu: usize, pub etape: usize, pub tour: usize, pub h: usize, abri: f64, frot: f64, bruit: f64, pub charge: f64, pub dist: f64, pub prise: f64, bord: bool, c: V, pub eau: bool, pose: bool, depuis: (V, f64, f64, f64), pub fini: bool, pub faits: Vec<Fait> }
pub fn tangue(tang: f64, cap: f64, roul: f64) -> Rot { Rot::y(-cap) * Rot::x(tang) * Rot::z(-roul) }
fn tour_simple(a: f64) -> f64 { libm::atan2(libm::sin(a), libm::cos(a)) }
/// ce que donne le manche : un peu mou au centre
pub fn manche(v: f64) -> f64 { v.signum() * libm::pow((v.abs() - 0.1).max(0.) / 0.9, 1.25) }
impl Jeu {
    pub fn nouveau() -> Jeu { Jeu { t: 0., p: V(0., 8.6, -5.), v: DEPART, cap: 0., tang: 0.02, roul: 0., vr: 0., vt: 0., e: NUL, ix: 0., iy: 0., mode: Mode::Vol, mt: 0., vie: VIES, bonus: 0., anneaux: 0, serie: 0, lieu: 0, etape: 0, tour: 0, h: 0, abri: 0., frot: 0., bruit: -9., charge: 0., dist: 0., prise: 0., bord: false, c: NUL, eau: false, pose: false, depuis: (NUL, 0., 0., 0.), fini: false, faits: vec![] } }
    pub fn points(&self) -> f64 { self.dist.floor() + self.bonus }
    /// vers où il va
    pub fn devant(&self) -> V { V(libm::sin(self.cap) * libm::cos(self.tang), libm::sin(self.tang), -libm::cos(self.cap) * libm::cos(self.tang)) }
    pub fn roulis_vif(&self) -> f64 { self.vr }
    /// (x, y) : ce que demande le joueur, de −1 à 1 ; `doigt` : il vient d'un manche, plus vif que les flèches
    pub fn pas(&mut self, m: &mut Monde, (x, y): (f64, f64), doigt: bool) {
        if self.fini { return; } let dt = PAS; self.t += dt; let avant = self.p; match self.mode { Mode::Vol => { let k = amorti(dt, if doigt { 12. } else { 6.5 }); self.ix += (x - self.ix) * k; self.iy += (y - self.iy) * k; self.voler(m, dt); self.contacts(m, dt); } Mode::Choc => self.choc(m, dt), Mode::Souffle => self.souffler(m, dt) } if self.fini { return; }
        self.passer(m, avant); self.dist = self.dist.max(-self.p.2 - 5.); m.avancer(self.p.2); let c = m.lieu(self.p.2); let (lieu, etape, tour, h) = (c.lieu, c.etape, c.tour, c.h); self.tour = tour; self.h = h; self.lieu = lieu;
        if etape != self.etape { self.etape = etape; self.faits.push(Fait::Lieu(lieu, etape)); if self.vie < VIES && (tour == 0 || lieu == 0 && tour != 3 && tour < 5) { self.vie += 1; self.faits.push(Fait::Vie); } }
    }
    fn voler(&mut self, m: &mut Monde, dt: f64) {
        let (ix, iy) = (self.ix, self.iy); let libre = 1. - (ix.abs() * 1.6).min(1.);
        // roulis : ressort amorti ; sans commande, l'avion se remet doucement dans l'axe
        let freine = if ix * self.cap > 0. { 1. - doux(0.62, 1.05, self.cap.abs()) } else { 1. }; let rb = ix * ROULIS * freine + borne(-self.cap * 0.95, -0.42, 0.42) * libre; self.vr += ((rb - self.roul) * 46. - self.vr * 10.5) * dt; self.roul += self.vr * dt; self.cap = borne(self.cap + libm::tan(borne(self.roul, -1.1, 1.1)) * VIRE * (12. / self.v.max(7.)).sqrt() * dt, -1.15, 1.15);
        // tangage : trop lent, l'avion ne porte plus et pique du nez
        let porte = doux(VMIN + 0.4, 9., self.v); let tb = if iy > 0. { iy * MONTE * porte } else { iy * PIQUE } + PLANE * (1. - iy.abs()) - (1. - porte) * 0.42; self.vt += ((tb - self.tang) * 34. - self.vt * 9.5) * dt; self.tang += self.vt * dt;
        let v = self.v; self.v = borne(v + (-PESE * libm::sin(self.tang) - FREIN[self.lieu] * (1. + (self.tour as f64).min(6.) * 0.17) * v * v - ix.abs() * 0.4 - (v - 14.5).max(0.) * if self.lieu > 0 { 0.16 } else { 0.34 }) * dt, 4., VMAX);
        // l'élan donné par l'air s'éteint doucement
        let mut prise = 0f64; let p = self.p; for s in m.ici.iter_mut().flat_map(|c| &mut c.courants) { let w = &s.c; let t = (p.1 - w.p.1) / w.h; let mut pris = false; if t > -0.12 && t < 1.05 { let u = b01(t); let (dx, dz) = (p.0 - w.p.0 - w.dx * u, p.2 - w.p.2 - w.dz * u); let d = (dx * dx + dz * dz).sqrt(); let r = w.r * (0.95 + 0.3 * u); if d < r { let f = (1. - doux(r * 0.55, r, d) * 0.6) * (1. - doux(0.8, 1.05, t)); self.e.1 += COURANT * f * dt; self.e.0 += w.dx / w.h * COURANT * f * dt * 0.5; prise = prise.max(f); pris = true; if !s.vu { s.vu = true; self.faits.push(Fait::Courant); } } } s.prise = if pris { 1. } else { (s.prise - dt * 1.2).max(0.) }; }
        self.prise += (prise - self.prise) * amorti(dt, 6.); self.v += prise * 1.5 * dt; let k = libm::exp(-dt * 1.15); self.e.0 *= k; self.e.1 = (self.e.1 * k).min(13.);
        // tout près d'un anneau, l'air aide un peu à viser juste
        for a in m.ici.iter().flat_map(|c| &c.anneaux) { let dz = self.p.2 - a.p.2; if a.vu != Vu::Non || !(0. ..=9.).contains(&dz) { continue; } let (dx, dy) = (a.p.0 - self.p.0, a.p.1 - self.p.1); let d = (dx * dx + dy * dy).sqrt(); if d > 0.3 && d < a.r * 1.7 { self.p.0 += dx / d * 1.1 * dt; self.p.1 += dy / d * 1.1 * dt; } }
        // l'air file par les portes et entraîne l'avion vers l'ouverture : beaucoup au premier tour, moins ensuite
        if self.lieu == 0 { let z1 = m.lieu(self.p.2).z1; let dz = self.p.2 - z1; if dz > 0. && dz < 17. { let a = m.route(z1); let k = if self.tour > 0 { 0.5 } else { 1. } * doux(17., 9., dz); let f = |d: f64| d.signum() * ((d.abs() - 1.8).max(0.) * 1.9).min(5.) * k * dt; self.p.0 += f(a.0 - self.p.0); self.p.1 += f(a.1 - self.p.1); } }
        // le vent des bords ramène vers le large
        let dep = self.p.0.abs() - BORDS[self.lieu]; if dep > 0. { self.e.0 -= self.p.0.signum() * (dep / 9.).min(1.6) * 34. * dt; if dep > 2. && !self.bord { self.bord = true; self.faits.push(Fait::Rafale); } } else if dep < -6. { self.bord = false; }
        let d = self.devant(); self.p = V(self.p.0 + (d.0 * self.v + self.e.0) * dt, self.p.1 + (d.1 * self.v + self.e.1) * dt, self.p.2 + d.2 * self.v * dt); self.charge += (self.roul.abs() * 0.6 + self.vt.max(0.) * 0.3 + self.prise * 0.7 - self.charge) * amorti(dt, 8.);
    }
    fn contacts(&mut self, m: &Monde, dt: f64) {
        if self.abri > 0. { self.abri -= dt; return; } self.frot = (self.frot - dt * 0.8).max(0.); let q = tangue(self.tang, self.cap, self.roul);
        for (a, r) in POINTS { let o = self.p + q * a; if o.1 < MER + 0.12 && m.lieu(o.2).lieu > 0 { self.eau = true; self.faits.push(Fait::Plouf(self.p)); return self.heurter(HAUT, true); }
            let Some((d, n)) = m.touche(o, r) else { continue }; let mut va = self.devant(); let face = va.dot(n); self.p += n * (r - d); if face < -0.62 || self.frot > 0.9 || self.v < 5.2 { return self.heurter(n, false); } if face > -0.02 { if n.1 < 0. { self.e.1 *= 0.5; } continue; }
            // on frôle : l'avion glisse le long de l'obstacle et perd un peu d'allure
            self.frot += 0.12 - face * 0.35; self.v *= 1. + face * 0.32; va = (va + n * (-face * 1.25)).unit(); self.cap = borne(libm::atan2(va.0, -va.2), -1.15, 1.15); self.tang = libm::asin(borne(va.1, -0.95, 0.95)); self.vt = 0.; self.vr += if a.0 != 0. { a.0.signum() } else { n.0 } * -face * 5.; self.e.0 += n.0 * 2.5; if n.1 < -0.4 { self.e.1 = self.e.1.min(0.); } if self.t - self.bruit > 0.12 { self.bruit = self.t; self.faits.push(Fait::Frotte(-face, o, n)); } }
    }
    fn heurter(&mut self, n: V, eau: bool) { self.mode = Mode::Choc; self.mt = 0.; self.serie = 0; self.vie -= 1; let d = self.devant(); let k = if eau { 0.12 } else { 0.42 } * self.v; let f = d.dot(n); self.c = (d - n * (f * 1.6)) * k; self.c.1 = if eau { 1.6 } else { self.c.1 + 2. }; self.e.0 = 0.; self.e.1 = 0.; if !eau { self.faits.push(Fait::Choc(self.p, n)); } }
    fn choc(&mut self, m: &Monde, dt: f64) {
        self.mt += dt; let k = |v: f64| amorti(dt, v); if self.eau { self.p.0 += self.c.0 * dt; self.p.2 += self.c.2 * dt; self.p.1 += (MER + 0.1 + libm::sin(self.t * 3.) * 0.06 - self.p.1) * k(5.); self.roul += (0.12 * libm::sin(self.t * 2.) - self.roul) * k(4.); self.tang += (0.05 - self.tang) * k(5.); self.c.0 *= 1. - dt * 2.; self.c.2 *= 1. - dt * 2.; }
        else { let f = libm::exp(-dt * 1.4); self.c = V(self.c.0 * f, (self.c.1 - 11. * dt).max(-6.), self.c.2 * f); self.p += self.c * dt; if !self.pose { self.roul += dt * 9.; self.tang += (0.5 * libm::sin(self.mt * 9.) - self.tang) * k(6.); }
            if let Some((d, n)) = m.touche(self.p, 0.42) { self.p += n * (0.42 - d); let v = self.c.dot(n); if v < 0. { self.c += n * (-v * 1.3); } if n.1 > 0.5 { self.pose = true; self.roul = tour_simple(self.roul) * (1. - k(14.)); self.tang *= 1. - k(14.); } } if self.p.1 < MER + 0.1 && m.lieu(self.p.2).lieu > 0 { self.eau = true; self.faits.push(Fait::Plouf(self.p)); } }
        if self.vie == 0 { if self.mt > 1.5 { self.fini = true; self.faits.push(Fait::Fin); } } else if self.mt > 0.95 { self.mode = Mode::Souffle; self.mt = 0.; self.pose = false; self.eau = false; self.depuis = (self.p, tour_simple(self.roul), self.tang, self.cap); self.faits.push(Fait::Releve(self.p)); }
    }
    fn souffler(&mut self, m: &Monde, dt: f64) {
        self.mt += dt; let u = (self.mt / 1.55).min(1.); let e = u * u * (3. - 2. * u); let (p, r0, t0, w0) = self.depuis; let z = p.2 + 3. - e * 20.; let k = doux(0., 0.5, u); let (a, b) = (m.route(z), m.route(z - 1.5)); self.p = V(mel(p.0, a.0, k), mel(p.1, a.1, k) + libm::sin(k * PI) * 0.8, mel(p.2, z, k)); let (w, t) = (libm::atan2(b.0 - a.0, 1.5), libm::atan2(b.1 - a.1, 1.5)); self.cap = mel(w0, w, k); self.tang = mel(t0, t, k); self.roul = r0 * (1. - k) + libm::sin(u * PI) * 0.5;
        if u >= 1. { self.mode = Mode::Vol; self.v = 13.; self.vr = 0.; self.vt = 0.; self.abri = 0.25; self.e = V(0., 1.5, 0.); self.ix = 0.; self.iy = 0.; }
    }
    /// anneaux franchis ou manqués
    fn passer(&mut self, m: &mut Monde, o: V) {
        for a in m.ici.iter_mut().flat_map(|c| &mut c.anneaux) { if a.vu != Vu::Non { a.t += PAS; continue; } if self.p.2 > a.p.2 { continue; } if o.2 < a.p.2 { a.vu = Vu::Manque; continue; } let u = (o.2 - a.p.2) / (o.2 - self.p.2).max(1e-3); let q = o.vers(self.p, u); let (dx, dy) = (q.0 - a.p.0, q.1 - a.p.1);
            if self.mode != Mode::Choc && (dx * dx + dy * dy).sqrt() < a.r + 0.55 { a.vu = Vu::Oui; self.anneaux += 1; self.serie += 1; self.bonus += 10. * self.serie.min(5) as f64; self.v = (self.v + ANNEAU).min(VMAX); self.e.1 += COUP; self.faits.push(Fait::Anneau(a.p, self.serie, a.num)); } else { a.vu = Vu::Manque; if self.mode == Mode::Vol && self.serie > 0 { self.serie = 0; self.faits.push(Fait::Manque); } } }
    }
}
/// une partie neuve : le vol et son monde
pub fn partie(plans: &Arc<Vec<Plan>>, graine: u64) -> (Jeu, Monde) { (Jeu::nouveau(), Monde::nouveau(plans.clone(), graine)) }
