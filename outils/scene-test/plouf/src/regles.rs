//! Plouf sans image : la rivière et ses rangs, toujours franchissables, le bond, la langue, le vol, les dangers. Traduit de `games/plouf/jeu.js`, au pas fixe de 1/120 s, hasard à graine. La page joue les notes : `Fait::Bond` dit combien de temps dure le bond.
use scene_paf::{geo::*, horloge::De}; use std::f64::consts::PI;
/// distance d'un rang au suivant ; bord de la rivière ; cœurs au départ ; pas de calcul
pub const RANG: f64 = 4.3; pub const BORD: f64 = 4.6; pub const COEURS: i32 = 3; pub const PAS: f64 = 1. / 120.;
/* Tout dépend du niveau n : une couronne terminée ou 34 rangs parcourus. Jusqu'à 6 on apprend, ensuite rien ne plafonne avant le presque impossible */
/// durée d'un saut
pub fn rebond(n: f64) -> f64 { if n < 6.5 { 0.86 - n * 0.045 } else { (0.5675 * libm::pow(0.938, n - 6.5)).max(0.33) } }
/// plus grand écart de côté d'un rang au suivant : toujours atteignable ; rayon d'un nénuphar
pub fn ecart(n: f64) -> f64 { 3.5f64.min(1.5 + n * 0.32).min(8.2 * (rebond(n) - 0.07) + 0.55) } pub fn rayon(n: f64) -> f64 { if n < 5.5 { 1.32 - n * 0.06 } else { (0.99 - (n - 5.5) * 0.035).max(0.7) } }
/// chance d'un danger, à partir du niveau `des` où il apparaît
fn chance(n: f64, des: f64, base: f64, pente: f64, max: f64) -> f64 { if n < des { 0. } else { max.min(base + (n - des) * pente) } }
const PIEGE: f64 = 1.; const FRELON: f64 = 2.; const DERIVE: f64 = 3.; const BROCHET: f64 = 4.; const FERME: f64 = 5.;
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Genre { Feuille, Barque, Champi, Piege }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Danger { Piege, Frelon, Brochet }
/// ce qui porte la grenouille. `rose` : la feuille se referme à l'approche ; `amp` : elle va et vient ; `f` : le bond qu'elle vient d'amortir, `dip`, sa vitesse `v`
#[derive(Clone, Copy, Debug)] pub struct Appui { pub genre: Genre, pub x: f64, pub x0: f64, pub r: f64, pub r0: f64, pub rose: bool, pub amp: f64, pub w: f64, pub a: f64, pub h: f64, pub dip: f64, pub v: f64, pub pris: bool }
#[derive(Clone, Copy, Debug)] pub struct Fleur { pub x: f64, pub y: f64, pub k: usize, pub prise: bool }
/// il saute par-dessus la rivière en même temps que la grenouille : `u`, de 0 à 1
#[derive(Clone, Copy, Debug)] pub struct Poisson { pub x: f64, pub s: f64, pub u: f64, pub sorti: bool, bulle: f64 }
#[derive(Clone, Debug)] pub struct Rang { pub i: i64, pub z: f64, pub appuis: Vec<Appui>, pub fleur: Option<Fleur>, pub brochet: Option<Poisson>, pub danger: Option<Danger> }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Bete { Frelon, Luciole, Libellule, Lumiere }
/// `ton` : sa couleur, de 0 à 9 ; `fuite` : secondes depuis qu'elle s'en va
#[derive(Clone, Copy, Debug)] pub struct Volant { pub id: u32, pub genre: Bete, pub x: f64, pub y: f64, pub z: f64, x0: f64, amp: f64, pub ton: usize, pub a: f64, pub pris: bool, pub fuite: f64 }
#[derive(Clone, Copy, Debug)] pub struct Langue { pub t: f64, pub vise: Option<u32>, fait: bool, /// son bout, quand elle ne vise rien
    pub bout: V }
#[derive(Clone, Copy, PartialEq, Debug)] enum Motif { Serpent, Escalier, Zigzag, Hasard }
/// ce qui vient de se passer. `Bond` : sa durée, réussi au centre, combien d'affilée, sur un champignon, et où
#[derive(Clone, Debug, PartialEq)] pub enum Fait { Bond { duree: f64, parfait: bool, serie: u32, champi: bool, x: f64, z: f64 }, Alerte(Danger), Heure, Langue, Frelon(V), Gobee(V, usize), Libellule, Lumiere(V, usize), Vol(f64), Fleur(usize, V), Couronne, Croque, Choc(V), Chute, Plouf(V), Remonte, Brochet(V), Bulles(V), Fin }
/// un retour à la surface ou la fin d'un vol : on est mené jusqu'à cet appui
#[derive(Clone, Copy, Debug)] struct Sauve { x1: f64, rang: i64, dy: f64, dp: f64 }
pub struct Jeu { pub t: f64, /// dernier rang touché (un nombre à virgule après une chute), part du bond faite, rangs qu'il franchit, sa durée et sa hauteur
    pub n: f64, pub u: f64, pub span: f64, pub duree: f64, pub h: f64, pub x: f64, pub v: f64, pub y: f64, pub z: f64, /// où le doigt demande d'aller
    pub cible: Option<f64>, pub score: f64, pub vie: i32, pub fleurs: u32, pub couronnes: u32, pub serie: u32, pub sauts: u32, pub lucioles: u32, /** hauteurs de l’appui quitté et de celui qui vient */ pub ha: f64, pub hb: f64, pub rangs: Vec<Rang>, pub betes: Vec<Volant>, pub langue: Option<Langue>, /// secondes de vol ; secondes depuis la chute
    pub vol: Option<(f64, u32)>, pub plouf: Option<f64>, py: f64, pub croquee: bool, sauve: Option<Sauve>, abri: f64, pub fini: bool, /// changements d'heure depuis le départ
    pub heure: u32, rh: f64, route: f64, semis: usize, prochaine: i64, vide: i64, lib: i64, champi: bool, motif: Option<(Motif, i64, f64, f64)>, vus: [bool; 3], suivant: u32, de: De, tirer: bool, pub faits: Vec<Fait> }
fn signe(v: f64) -> f64 { if v < 0. { -1. } else { 1. } }
impl Jeu {
    pub fn nouveau(graine: u64) -> Jeu { let mut j = Jeu { t: 0., n: 0., u: 0., span: 1., duree: rebond(0.), h: 1.5, x: 0., v: 0., y: 0.12, z: 0., cible: None, score: 0., vie: COEURS, fleurs: 0, couronnes: 0, serie: 0, sauts: 0, lucioles: 0, ha: 0.12, hb: 0.12, rangs: vec![], betes: vec![], langue: None, vol: None, plouf: None, py: 0.1, croquee: false, sauve: None, abri: 0., fini: false, heure: 0, rh: 0., route: 0., semis: 0, prochaine: 5, vide: -1, lib: 16, champi: false, motif: None, vus: [false; 3], suivant: 0, de: De::nouveau(graine), tirer: false, faits: vec![] }; for i in 0..15 { j.rang(i); } j }
    fn niveau(&self, i: f64) -> f64 { (self.couronnes as f64).max(i / 34.) }
    pub fn trouver(&self, i: i64) -> Option<&Rang> { self.rangs.iter().find(|r| r.i == i) }
    fn sort(&mut self, p: f64) -> bool { self.de.un() < p } fn pile(&mut self) -> f64 { if self.de.un() < 0.5 { -1. } else { 1. } }
    fn bete(&mut self, genre: Bete, x: f64, y: f64, z: f64, ton: usize) { let a = self.de.entre(0., 6.); self.suivant += 1; self.betes.push(Volant { id: self.suivant, genre, x, y, z, x0: x, amp: 0., ton, a, pris: false, fuite: 0. }); }

    /* ── La rivière : chaque rang a toujours un appui atteignable ── */
    fn rang(&mut self, i: i64) {
        let n = self.niveau(i as f64); let prec = self.route; let z = -(i as f64) * RANG; let mut r = Rang { i, z, appuis: vec![], fleur: None, brochet: None, danger: None }; if self.vide == i { r.fleur = Some(self.semer(prec, 2.9)); self.rangs.push(r); return; }
        let d = if i < 5 { 0.9 } else { ecart(n) }; let sens = if prec.abs() > 2.6 { -signe(prec) } else { self.pile() }; let saut = self.rangs.last().is_none_or(|r| !r.appuis.is_empty()) && i != self.lib && i < self.prochaine; let poisson = saut && self.sort(chance(n, BROCHET, 0.12, 0.03, 0.36)); let l = if poisson { 1.5 } else { 9. }; let x = borne(self.figure(i, prec, sens, d), prec - l, prec + l); let de = self.de.un();
        let genre = if poisson { Genre::Feuille } else if i > 8 && de < 0.1 && !self.champi { Genre::Champi } else if i > 12 && de < 0.1 + 0.4f64.min(0.12 + n * 0.07) { Genre::Barque } else { Genre::Feuille }; let derive = !poisson && self.sort(chance(n, DERIVE, 0.2, 0.06, 0.6)); let ferme = !derive && self.sort(chance(n, FERME, 0.2, 0.05, 0.4));
        let taille = match genre { Genre::Champi => 1.12, Genre::Barque => 1.1, _ => rayon(n) * self.de.entre(0.94, 1.06) }; let p0 = self.appui(n, genre, x, taille, true, derive, ferme); r.appuis.push(p0); self.champi = genre == Genre::Champi; if self.champi { self.vide = i + 1; }
        if !self.champi && self.sort(chance(n, PIEGE, 0.22, 0.05, 0.6)) { let e = self.de.entre(2.4, 3.2) + p0.amp; let y = if p0.x0 > 0. { p0.x0 - e } else { p0.x0 + e }; if y.abs() < 4.4 { let p = self.appui(n, Genre::Piege, y, 0.95, false, derive, ferme); r.appuis.push(p); r.danger = Some(Danger::Piege); } }
        else if !self.champi && i > 6 && self.sort(if n > 6. { 0.12 } else { 0.3 }) { let e = self.de.entre(3., 4.); let y = if x > 0. { x - e } else { x + e }; if y.abs() < 4.2 { let p = self.appui(n, Genre::Feuille, y, rayon(n) * 0.85, false, derive, ferme); r.appuis.push(p); } }
        // un seul danger entre deux rangs, jamais sur une fleur ; avec un brochet, la feuille reste fixe et proche : on peut toujours le contourner
        let mi = (prec + x) / 2.; let zm = z + RANG * 0.5; if poisson { let s = self.pile(); let e = self.de.entre(0.65, 1.1); let bx = if (mi + s * e).abs() > 4.3 { mi - s * e } else { mi + s * e }; r.brochet = Some(Poisson { x: bx, s: self.pile(), u: 0., sorti: false, bulle: 0. }); r.danger = Some(Danger::Brochet); }
        else if !self.champi && saut && self.sort(chance(n, FRELON, 0.25, 0.05, 0.65)) { self.bete(Bete::Frelon, mi, 1.95, zm, 0); let x0 = borne(mi + self.de.entre(-0.5, 0.5), -4., 4.); let b = self.betes.last_mut().unwrap(); b.x0 = x0; b.amp = 1.1f64.min(0.2 + n * 0.09); r.danger = Some(Danger::Frelon); }
        else if i > 5 && i % 3 == 0 { let e = self.pile() * self.de.entre(1.4, 2.4); let y = self.de.entre(1.5, 2.3); self.bete(Bete::Luciole, borne(mi + e, -4.4, 4.4), y, zm, (i % 10) as usize); }
        if i == self.lib { self.bete(Bete::Libellule, borne(mi, -2.5, 2.5), 2.7, zm, 0); self.lib = i + 30 + (self.de.un() * 12.) as i64; self.prochaine = self.prochaine.max(i + 1); }
        if i > 3 && i >= self.prochaine { let e = self.de.entre(-1., 1.) * 1.5f64.min(0.5 + n * 0.1); r.fleur = Some(self.semer(borne(mi + e, -4., 4.), 1.55)); self.prochaine = i + 4 + (self.de.un() * 3.) as i64; } self.route = x; self.rangs.push(r);
    }
    #[allow(clippy::too_many_arguments)] fn appui(&mut self, n: f64, genre: Genre, x: f64, r: f64, seul: bool, derive: bool, ferme: bool) -> Appui { let feuille = seul && genre == Genre::Feuille; let mobile = genre == Genre::Barque || feuille && derive; let amp = if mobile { self.de.entre(0.7, 1.1 + 0.7f64.min(n * 0.15)) * if genre == Genre::Barque { 1. } else { 0.8 } } else { 0. }; Appui { genre, x, x0: if amp > 0. { borne(x, -3.4, 3.4) } else { x }, r, r0: r, rose: feuille && ferme, amp, w: self.de.entre(1.3, 1.9) * (1. + 0.6f64.min((n - 4.).max(0.) * 0.06)), a: self.de.entre(0., 6.), h: match genre { Genre::Piege => 0.3, Genre::Champi => 0.76 * r, Genre::Barque => 0.3 * r, Genre::Feuille => 0.12 }, dip: 0., v: 0., pris: false } }
    /// les nénuphars dessinent des figures : serpent, escalier, zigzag, ou au hasard
    fn figure(&mut self, i: i64, prec: f64, sens: f64, d: f64) -> f64 {
        if i < 5 || self.motif.is_none_or(|m| i >= m.1) { let k = [Motif::Serpent, Motif::Escalier, Motif::Zigzag, Motif::Hasard][(self.de.un() * 4.) as usize]; self.motif = Some((k, i + 6 + (self.de.un() * 5.) as i64, sens, libm::asin(borne(prec / 3.6, -1., 1.)))); } let (k, fin, mut s, mut a) = self.motif.unwrap();
        let but = if i < 5 { prec + sens * self.de.entre(if i < 2 { 0. } else { 0.35 }, 1.) * d } else { match k { Motif::Serpent => { a += 0.62; 3.6 * libm::sin(a) } Motif::Escalier => { if (prec + s * d).abs() > 3.8 { s = -s; } prec + s * d * 0.85 } Motif::Zigzag => { s = -s; prec + s * d } Motif::Hasard => prec + sens * self.de.entre(0.35, 1.) * d } }; self.motif = Some((k, fin, s, a)); borne(borne(but, prec - d, prec + d), -3.9, 3.9)
    }
    fn semer(&mut self, x: f64, y: f64) -> Fleur { let k = self.semis % 5; self.semis += 1; Fleur { x, y, k, prise: false } }
    fn defiler(&mut self) { while self.rangs.last().unwrap().i < self.n as i64 + 15 { let i = self.rangs.last().unwrap().i + 1; self.rang(i); } let n = self.n as i64 - 3; self.rangs.retain(|r| r.i >= n); let (z, vol) = (self.z + 6., self.vol.map(|v| v.1)); self.betes.retain(|b| b.z <= z || Some(b.id) == vol); }

    /* ── Le bond ── */
    fn atterrir(&mut self) {
        self.n = libm::round(self.n + self.span); let (i, x) = (self.n as i64, self.x); let sauve = self.sauve.take(); let Some(k) = self.rangs.iter().position(|r| r.i == i) else { return self.tomber(0.1) }; let q = self.rangs[k].appuis.iter().enumerate().filter(|(_, p)| (p.x - x).abs() < p.r + 0.3).min_by(|a, b| (a.1.x - x).abs().total_cmp(&(b.1.x - x).abs())).map(|a| a.0);
        if q.is_none() && sauve.is_none() { return self.tomber(0.1); } if let Some(q) = q { let p = &mut self.rangs[k].appuis[q]; if p.genre == Genre::Piege && sauve.is_none() { p.pris = true; self.croquee = true; self.tomber(0.1); self.faits.push(Fait::Croque); return; } p.v = -2.6; }
        if sauve.is_some() { self.abri = self.t + 0.9; } let p = q.map(|q| self.rangs[k].appuis[q]); let parfait = p.is_some_and(|p| (p.x - x).abs() < 0.34) && sauve.is_none(); self.u = 0.; self.sauts += 1; self.ha = p.map_or(0.12, |p| p.h); self.serie = if parfait { self.serie + 1 } else { 0 }; self.score += 1. + self.serie.min(5) as f64;
        let champi = p.is_some_and(|p| p.genre == Genre::Champi); self.duree = rebond(self.niveau(self.n)) * if champi { 1.6 } else { 1. }; self.h = if champi { 3.5 } else { 1.5 }; self.span = if champi { 2. } else { 1. }; self.faits.push(Fait::Bond { duree: self.duree, parfait, serie: self.serie, champi, x, z: self.z }); if self.n - self.rh > 45. { self.changer_heure(); }
        self.defiler(); if let Some(d) = self.trouver(self.n as i64 + 3).and_then(|r| r.danger) { if !self.vus[d as usize] { self.vus[d as usize] = true; self.faits.push(Fait::Alerte(d)); } }
    }
    fn changer_heure(&mut self) { self.heure += 1; self.rh = self.n; self.faits.push(Fait::Heure); }
    fn tomber(&mut self, y: f64) { self.py = y; if let Some(l) = self.langue.take() { if !l.fait { if let Some(b) = self.betes.iter_mut().find(|b| Some(b.id) == l.vise) { b.pris = false; } } } self.plouf = Some(0.); self.ha = 0.12; self.hb = 0.12; self.serie = 0; self.vie -= 1; self.faits.push(Fait::Chute); }

    /* ── La langue ── */
    /// ce qu'elle attraperait maintenant : un frelon d'abord, sinon le plus près
    pub fn portee(&self) -> Option<&Volant> { let d = |b: &Volant| (b.x - self.x).hypot(b.z - self.z); self.betes.iter().filter(|b| !b.pris && b.fuite == 0. && b.z < self.z + 1.2 && b.z > self.z - 5.6 && (b.x - self.x).abs() < 4.2).min_by(|a, b| (b.genre == Bete::Frelon).cmp(&(a.genre == Bete::Frelon)).then(d(a).total_cmp(&d(b)))) }
    pub fn langue(&mut self) { self.tirer = true; }
    fn darder(&mut self) { if self.langue.is_some() || self.plouf.is_some() { return; } let vise = self.portee().map(|b| b.id); if let Some(b) = self.betes.iter_mut().find(|b| Some(b.id) == vise) { b.pris = true; } self.langue = Some(Langue { t: 0., vise, fait: false, bout: V(self.x, self.y + 0.9, self.z - 2.2) }); self.faits.push(Fait::Langue); }
    fn gober(&mut self, id: u32) {
        let Some(k) = self.betes.iter().position(|b| b.id == id) else { return }; let b = self.betes[k]; let ou = V(b.x, b.y, b.z); if b.genre == Bete::Libellule { self.lucioles += 1; return self.envoler(id); } self.betes.remove(k); if b.genre == Bete::Frelon { self.score += 5.; self.faits.push(Fait::Frelon(ou)); } else { self.lucioles += 1; self.score += 3.; self.faits.push(Fait::Gobee(ou, b.ton)); }
    }
    /* ── Accrochée à la libellule, elle survole la rivière en suivant une traînée de lumières ── */
    fn envoler(&mut self, id: u32) { self.vol = Some((0., id)); self.ha = 0.12; self.hb = 0.12; self.sauve = None; let z = self.z - 7.; let s = self.de.entre(0., 6.); for i in 0..20 { self.bete(Bete::Lumiere, 3.3 * libm::sin(s + i as f64 * 0.33), 3.1, z - i as f64 * 1.9, i * 2 % 10); } self.faits.push(Fait::Libellule); }
    fn voler(&mut self, dt: f64) {
        let (mut t, id) = self.vol.unwrap(); t += dt; self.vol = Some((t, id)); let rang = |z: f64| libm::floor(-z / RANG + 1e-6); let n0 = rang(self.z); self.z -= dt * RANG / 0.56; self.y += (2.35 + libm::sin(t * 3.) * 0.15 - self.y) * amorti(dt, 5.); self.u = 0.; self.score += dt * 2.; let n = rang(self.z); let (x, z) = (self.x, self.z);
        let (pris, reste): (Vec<_>, Vec<_>) = self.betes.drain(..).partition(|b| b.genre == Bete::Lumiere && (b.z - z).abs() < 0.6 && (b.x - x).abs() < 1.15); self.betes = reste; for b in pris { self.score += 2.; self.faits.push(Fait::Lumiere(V(b.x, b.y, b.z), b.ton)); }
        if n != n0 { self.n = n; self.defiler(); self.faits.push(Fait::Vol(0.56)); if n - self.rh > 45. { self.changer_heure(); } if t > 5. { self.z = -n * RANG; if let Some(b) = self.betes.iter_mut().find(|b| b.id == id) { b.fuite = 1.; } self.vol = None; self.betes.retain(|b| b.genre != Bete::Lumiere); let dy = self.y - 0.12; self.mener(0.95, 0.5, dy, 2.); } }
    }
    /// le prochain bond mène à coup sûr sur le premier appui devant
    fn mener(&mut self, duree: f64, h: f64, dy: f64, dp: f64) { let r = self.rangs.iter().find(|r| r.i as f64 > self.n && !r.appuis.is_empty()).expect("rivière sans suite").i; self.span = r as f64 - self.n; self.u = 0.; self.duree = duree; self.h = h; self.sauve = Some(Sauve { x1: self.x, rang: r, dy, dp }); }
    fn cueillir(&mut self, k: usize) { let r = &mut self.rangs[k]; let z = r.z + RANG / 2.; let f = r.fleur.as_mut().unwrap(); f.prise = true; let (q, ou) = (f.k, V(f.x, f.y, z)); self.score += 5.; self.fleurs = self.fleurs % 5 + 1; self.faits.push(Fait::Fleur(q, ou)); if self.fleurs == 5 { self.couronnes += 1; self.score += 25.; self.vie = COEURS.min(self.vie + 1); self.changer_heure(); self.faits.push(Fait::Couronne); } }

    /* ── Les dangers ── */
    fn dangers(&mut self, dt: f64) {
        for b in &mut self.betes { b.a += dt; if b.fuite > 0. { b.fuite += dt; b.y += dt * 4.; b.z -= dt * 12.; } else if b.genre == Bete::Frelon && !b.pris { b.x = borne(b.x0 + libm::sin(b.a * 1.9) * b.amp, -4.4, 4.4); } } self.betes.retain(|b| b.fuite <= 3.); let (z, vol, t) = (self.z, self.vol.is_some(), self.t);
        for r in &mut self.rangs { for p in &mut r.appuis { if p.amp > 0. { p.x = borne(p.x0 + libm::sin(t * p.w + p.a) * p.amp, -4.3, 4.3); } if p.rose { p.r = p.r0 * (1.22 - 0.5 * b01((3.2 + (r.z - z) / RANG) / 2.2)); } p.v += (-p.dip * 90. - p.v * 7.) * dt; p.dip += p.v * dt; }
            if let Some(f) = &mut r.brochet { let h = (z - r.z) / RANG; f.u = if vol { 0. } else { b01(1. - h) }; let ou = V(f.x, 0.1, r.z + RANG / 2.); if h < 3. && h > 1. { f.bulle -= dt; if f.bulle <= 0. { f.bulle = 0.4; self.faits.push(Fait::Bulles(ou)); } } if f.u > 0.12 && !f.sorti { f.sorti = true; self.faits.push(Fait::Brochet(ou)); } } }
    }
    fn touche(&mut self) -> bool {
        if self.sauve.is_some() || self.vol.is_some() || self.t < self.abri { return false; } let (x0, y0, z0) = (self.x, self.y + 0.55, self.z); let pres = |x: f64, y: f64, z: f64, l: f64| (x - x0).abs() < l && (y - y0).abs() < 0.85 && (z - z0).abs() < 0.5; if let Some(b) = self.betes.iter_mut().find(|b| b.genre == Bete::Frelon && !b.pris && b.fuite == 0. && pres(b.x, b.y, b.z, 0.7)) { b.fuite = 0.001; return true; }
        self.rangs.iter().any(|r| r.brochet.is_some_and(|f| f.u > 0.3 && f.u < 0.7 && pres(f.x, 1.9, r.z + RANG / 2., 0.8)))
    }

    /// un pas de 1/120 s. `cote` : −1 à gauche, 1 à droite, 0 sinon ; `cible` compte alors
    pub fn pas(&mut self, cote: f64) {
        if self.fini { return; } let dt = PAS; self.t += dt; self.dangers(dt); if std::mem::take(&mut self.tirer) { self.darder(); } if let Some(mut l) = self.langue { l.t += dt; let avant = l.fait; if l.vise.is_some() && l.t >= 0.1 { l.fait = true; } self.langue = if l.t > 0.24 { None } else { Some(l) }; if l.fait && !avant { self.gober(l.vise.unwrap()); } }
        if let Some(a) = self.plouf { // dans l'eau, puis retour sur le nénuphar suivant
            let eau = ((self.py + 0.17) / 14.).sqrt(); let b = a + dt; self.plouf = Some(b); self.z -= dt * 1.2; self.y = self.py - b * b * 14.; if a < eau && b >= eau { self.faits.push(Fait::Plouf(V(self.x, 0.1, self.z))); }
            if b > eau + 0.71 { self.plouf = None; self.croquee = false; self.n = -self.z / RANG; if self.vie <= 0 { self.fini = true; self.faits.push(Fait::Fin); return; } self.v = 0.; self.mener(1.15, 2.6, -0.9, 6.); self.faits.push(Fait::Remonte); } return; }
        if let Some(s) = self.sauve { let x = self.trouver(s.rang).map_or(self.x, |r| r.appuis[0].x); self.x = s.x1 + (x - s.x1) * (self.u * 1.05).min(1.); }
        else { let but = if cote != 0. { cote * 8.2 } else { self.cible.map_or(0., |c| borne((c - self.x) * 13., -13., 13.)) }; self.v += (but - self.v) * amorti(dt, if self.cible.is_some() && cote == 0. { 26. } else { 15. }); self.x += self.v * dt; if self.x.abs() > BORD { self.x = signe(self.x) * BORD; self.v = 0.; } }
        if self.vol.is_some() { return self.voler(dt); } let u0 = self.u; self.u += dt / self.duree; let u = self.u.min(1.); let x = self.x; let vise = self.trouver(libm::round(self.n + self.span) as i64).and_then(|r| r.appuis.iter().find(|p| (p.x - x).abs() < p.r + 0.3)).map_or(0.12, |p| p.h); self.hb += (vise - self.hb) * amorti(dt, 14.); self.y = self.ha + (self.hb - self.ha) * u + 4. * self.h * u * (1. - u) + self.sauve.map_or(0., |s| s.dy * libm::pow(1. - u, s.dp)); let z0 = -(self.n + u0 * self.span) * RANG; self.z = -(self.n + u * self.span) * RANG; let z = self.z;
        while let Some(k) = self.rangs.iter().position(|r| r.fleur.is_some_and(|f| { let zf = r.z + RANG / 2.; !f.prise && z0 >= zf - 0.45 && z <= zf + 0.45 && (x - f.x).abs() < 0.95 })) { self.cueillir(k); }
        if self.touche() { let y = self.y; let ou = V(self.x, y + 0.5, self.z); self.tomber(y); self.faits.push(Fait::Choc(ou)); return; } if self.u >= 1. { self.atterrir(); }
    }
}
/// une partie reste-t-elle possible ? Le pire écart d'un rang au suivant, en part de ce que la grenouille peut parcourir pendant le bond
pub fn pire(j: &Jeu) -> f64 { j.rangs.windows(2).filter(|w| w[0].i >= 5 && !w[0].appuis.is_empty() && !w[1].appuis.is_empty()).map(|w| { let (a, b) = (&w[0].appuis[0], &w[1].appuis[0]); let n = j.niveau(w[0].i as f64); let d = (b.x0 - a.x0).abs() - b.r0 * if b.rose { 0.72 } else { 1. } - 0.3; d.max(0.) / (8.2 * (rebond(n) - 0.07)) }).fold(0., f64::max) }
pub const TOUR: f64 = 2. * PI;
