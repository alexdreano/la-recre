//! Les règles du mouvement. Aucun affichage ici : les essais rejouent exactement ces calculs pour vérifier les mondes.
//! Repère : 1 unité = 1 case ; (x, y) est le milieu des pieds du personnage.
use crate::mondes::*; use libm::{cos, exp, sin}; use std::f64::consts::TAU;
pub const PAS: f64 = 1. / 120.; pub const DEMI: f64 = 0.31; pub const HAUT: f64 = 1.08;
/* ── Réglages de la sensation ── */
/// course
pub const VMAX: f64 = 7.3; const ACC: f64 = 52.; const FREIN: f64 = 62.; const DEMI_TOUR: f64 = 95.; const ACC_AIR: f64 = 42.; const FREIN_AIR: f64 = 20.;
/// course sur la glace
struct Glace { acc: f64, frein: f64, demi_tour: f64, vmax: f64, pente: f64 } const GLACE: Glace = Glace { acc: 15., frein: 4.5, demi_tour: 17., vmax: 8.2, pente: 17. };
/// saut : 3,4 cases, moins si on relâche
const SAUT: f64 = 17.; const G: f64 = 42.5; const CHUTE: f64 = 1.22; const COUPE: f64 = 2.7; const SOMMET: f64 = 0.62; const VCHUTE: f64 = 18.5;
/// tolérances
const COYOTE: f64 = 0.1; const MEMOIRE: f64 = 0.14; const MARCHE: f64 = 0.34; const COIN: f64 = 0.3;
/// rebonds, plus hauts si on garde l'appui
const CHAMPI: f64 = 21.; const CHAMPI_HAUT: f64 = 24.6; const ENNEMI: f64 = 12.5; const ENNEMI_HAUT: f64 = 17.4;
const INTOUCHABLE: f64 = 1.7; pub const COEURS: i32 = 3;
/// hauteurs gauche et droite des cases en pente
fn pente(k: u8) -> (f64, f64) { match k { 2 => (0., 0.5), 3 => (0.5, 1.), 4 => (1., 0.5), _ => (0.5, 0.) } }
impl Monde2D {
    pub fn case(&self, x: i32, y: i32) -> u8 { if x < 0 || x >= self.l { 1 } else if y < 0 || y >= self.h { 0 } else { self.g[(y * self.l + x) as usize] } }
    /// le sol sous un point, ou -99
    pub fn appui(&self, x: f64, y: f64) -> f64 { let c = plancher(x); for r in (0..=plancher(y + 0.3)).rev() { let k = self.case(c, r); if k > 0 { let h = if k == 1 { r as f64 + 1. } else { let (a, b) = pente(k); r as f64 + a + (b - a) * (x - c as f64) }; if h <= y + 0.3 { return h; } } } -99. }
    fn glace(&self, x: i32, y: i32) -> bool { x >= 0 && x < self.l && y >= 0 && y < self.h && self.gl[(y * self.l + x) as usize] }
}
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Fin { Non, Aie, Chute, Cloche }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Ev { Saut(f64, f64), Pose(f64, f64), Mur, Tete, Boing(usize, bool), Pouic(usize, f64), Etoile(usize), Grande(usize), Lampe(usize), Reprise(usize), Aie(f64, f64), Cloche, Plouf }
#[derive(Clone, Copy, Debug, Default)] pub struct Cmd { pub dir: f64, pub saut: bool, pub bas: bool }
/// le personnage
#[derive(Clone, Copy, Debug)] pub struct Joueur { pub t: f64, pub x: f64, pub y: f64, pub vx: f64, pub vy: f64, pub sol: bool, pub pf: Option<usize>, pub pente: f64, pub sur_glace: bool, coy: f64, buf: f64, pub saut: bool, pub avant_saut: bool, pub dir: f64, pub inv: f64, pub gel: f64, pub coeurs: i32, passe: f64, pub vent: f64, pub porte: f64, /// à quel instant chaque fleur s'est ouverte
    pub lum: [Option<f64>; 4], /// une bête par bit
    pub morts: u64, /// le dernier moulinet, compté à partir de un
    pub rep: usize, pub fin: Fin }
pub fn nouveau(m: &Monde2D) -> Joueur { Joueur { t: 0., x: m.dep.0, y: m.dep.1, vx: 0., vy: 0., sol: false, pf: None, pente: 0., sur_glace: false, coy: 0., buf: 0., saut: false, avant_saut: false, dir: 1., inv: 0., gel: 0., coeurs: COEURS, passe: 0., vent: 0., porte: 0., lum: [None; 4], morts: 0, rep: 0, fin: Fin::Non } }
/// retour au dernier point de reprise : on ne perd aucune étoile
pub fn reprise(m: &Monde2D, j: &mut Joueur) { let r = if j.rep == 0 { m.dep } else { m.reps[j.rep - 1] }; *j = Joueur { x: r.0, y: r.1, vx: 0., vy: 0., sol: true, pf: None, pente: 0., coy: 0., buf: 0., saut: false, inv: 1., gel: 0., coeurs: COEURS, passe: 0., fin: Fin::Non, dir: 1., ..*j }; }

/* ── Tout ce qui bouge suit le temps : même instant, même position ── */
/// place, et si elle est là
pub fn pos_plate(p: &Plate, t: f64, lum: &[Option<f64>; 4]) -> (f64, f64, bool) {
    match p.k {
        Sorte::Va => { let s = 0.5 - 0.5 * cos(TAU * (t / p.per + p.ph)); (p.x + p.ax * s, p.y + p.ay * s, true) }
        Sorte::Roue => { let a = TAU * (t / p.per + p.ph); (p.x + cos(a) * p.r, p.y + sin(a) * p.r, true) }
        Sorte::Lum => (p.x, p.y, lum[p.n].is_some_and(|l| t > l + 0.12 * p.rang)), _ => (p.x, p.y, true),
    }
}
/// place, sens, et pour les sauteurs où ils en sont de leur bond
#[derive(Clone, Copy, Debug)] pub struct Ou { pub x: f64, pub y: f64, pub s: f64, pub q: f64 }
pub fn pos_bete(e: &Bete, t: f64) -> Ou {
    let l = e.x1 - e.x0; if e.k == Espece::Bourdon { let a = TAU * (t / e.per + e.ph); return Ou { x: e.x0 + sin(a) * e.ax, y: e.y + sin(a * if e.ax != 0. && e.ay != 0. { 2. } else { 1. }) * e.ay, s: if cos(a) * e.ax < 0. { -1. } else { 1. }, q: 0. }; }
    let mut o = Ou { x: e.x0, y: e.y, s: 1., q: 0. }; if l >= 0.01 { let d = (t * e.v + e.ph * 2. * l) % (2. * l); o.x = if d < l { e.x0 + d } else { e.x1 - (d - l) }; o.s = if d < l { 1. } else { -1. }; }
    if e.k == Espece::Sauteur { let q = (t / 1.25 + e.ph) % 1.; o.q = q; if q > 0.3 { let u = (q - 0.3) / 0.7; o.y += 4. * 2.1 * u * (1. - u); } } o
}
pub fn souffle(z: &Vent, t: f64) -> f64 { if z.per == 0. { return 1.; } let q = (t / z.per) % 1.; (q / 0.08).min((0.6 - q) / 0.08).clamp(0., 1.) }
fn plancher(x: f64) -> i32 { x.floor() as i32 }

/// les côtés : cases pleines et champignons. Faux si quelque chose arrête
fn avance_x(m: &Monde2D, j: &mut Joueur, dx: f64) -> bool {
    if dx == 0. { return true; } let s = dx.signum(); let a0 = j.x + s * DEMI; let a1 = a0 + dx; let c = plancher(a1); let c0 = plancher(a0 - s * 1e-6);
    if c != c0 { for r in plancher(j.y + 0.02)..=plancher(j.y + HAUT - 0.02) {
        let k = m.case(c, r); if k == 0 { continue; } let top = r as f64 + if k == 1 { 1. } else if s > 0. { pente(k).0 } else { pente(k).1 }; let d = top - j.y; if d <= 0.001 { continue; }
        // le rebord s'attrape de justesse
        if d <= MARCHE + if j.pente != 0. { 0.1 } else { 0. } && m.case(c, r + 1) == 0 && m.case(c, r + 2) == 0 && j.vy < 6. { if j.pente != 0. && j.sol { continue; } if k == 1 { j.y = top; if j.vy < 0. { j.vy = 0.; } } continue; }
        j.x = if s > 0. { c as f64 - DEMI - 1e-4 } else { c as f64 + 1. + DEMI + 1e-4 }; return false;
    } }
    for b in &m.champis { let bord = b.x - s * b.r; let y = j.y; if y < b.y + b.h - 0.2 && y + HAUT > b.y && (a0 - bord) * s <= 1e-3 && (a1 - bord) * s > 0. { j.x = bord - s * (DEMI + 1e-3); return false; } }
    j.x += dx; true
}
struct Sol { h: f64, pf: Option<usize>, pente: f64, glace: bool }
/// la hauteur du sol touché
fn sous_pieds(m: &Monde2D, j: &Joueur, ny: f64) -> Option<Sol> {
    let mut b = Sol { h: -99., pf: None, pente: 0., glace: false }; let c = plancher(j.x); let y = j.y;
    for r in plancher(ny - 0.3)..=plancher(y + 0.4) { let k = m.case(c, r); if k < 2 { continue; } let (p, q) = pente(k); let h = r as f64 + p + (q - p) * (j.x - c as f64); if y >= h - 0.4 && ny <= h + if j.sol { 0.28 } else { 0. } { b = Sol { h, pf: None, pente: q - p, glace: m.glace(c, r) }; } }
    if b.h < -98. || !j.sol { // les cases pleines, sur toute la largeur
        for q in plancher(j.x - DEMI + 0.02)..=plancher(j.x + DEMI - 0.02) { for r in plancher(ny)..=plancher(y) { if m.case(q, r) != 1 { continue; } let h = r as f64 + 1.; if y >= h - 0.002 && ny <= h + 1e-6 && h > b.h { b = Sol { h, pf: None, pente: 0., glace: m.glace(q, r) }; } else if h == b.h && b.pente == 0. && q == c { b.glace = m.glace(q, r); } } }
    }
    if j.passe == 0. { for (i, p) in m.plates.iter().enumerate() {
        if (j.x - p.mx).abs() > p.ex { continue; } let o = pos_plate(p, j.t, &j.lum); if !o.2 || (j.x - o.0).abs() > p.w / 2. + DEMI * 0.7 { continue; } let h = o.1; let avant = pos_plate(p, j.t - PAS, &j.lum).1; let dessus = j.pf == Some(i);
        if (dessus || y >= avant - 0.03) && ny <= h + if dessus { 0.06 } else { 0. } && h > b.h { b = Sol { h, pf: Some(i), pente: 0., glace: false }; }
    } }
    (b.h > -98.).then_some(b)
}
fn blesse(j: &mut Joueur, x: f64, ev: &mut Vec<Ev>) { if j.inv > 0. { return; } j.coeurs -= 1; j.inv = INTOUCHABLE; j.gel = 0.28; j.vx = if j.x < x { -6. } else { 6. }; j.vy = 10.5; j.sol = false; j.pf = None; j.saut = false; j.coy = 0.; ev.push(Ev::Aie(j.x, j.y)); if j.coeurs <= 0 { j.fin = Fin::Aie; } }

/// un pas de temps
pub fn pas(m: &Monde2D, j: &mut Joueur, cmd: Cmd, pris: &mut [bool], ev: &mut Vec<Ev>) {
    let dt = PAS; j.t += dt; if j.fin != Fin::Non { return; } let appui = cmd.saut && !j.avant_saut; j.avant_saut = cmd.saut;
    j.buf = if appui { MEMOIRE } else { (j.buf - dt).max(0.) }; j.coy = if j.sol { COYOTE } else { (j.coy - dt).max(0.) }; j.inv = (j.inv - dt).max(0.); j.gel = (j.gel - dt).max(0.); j.passe = (j.passe - dt).max(0.);
    let d = if j.gel > 0. { 0. } else { cmd.dir }; if d != 0. { j.dir = d; }
    /* portée par une plateforme */
    let (mut pvx, mut pvy) = (0., 0.); if let Some(i) = j.pf { let p = &m.plates[i]; let a = pos_plate(p, j.t, &j.lum); let b = pos_plate(p, j.t - dt, &j.lum); if !a.2 { j.pf = None; j.sol = false; } else { pvx = (a.0 - b.0) / dt; pvy = (a.1 - b.1) / dt; avance_x(m, j, a.0 - b.0); j.y = a.1; } }
    /* vent */
    let (mut vent, mut porte) = (0., 0f64); for z in &m.vents { if j.x > z.x && j.x < z.x + z.w && j.y + 0.5 > z.y && j.y < z.y + z.h { let f = souffle(z, j.t); vent += z.fx * f; if z.fy != 0. { let q = z.fy * f * ((z.y + z.h - j.y) / 1.6).clamp(0., 1.); porte = porte.max(if q == 0. { 0.001 } else { q }); } } } j.vent = vent; j.porte = porte;
    /* course */
    let g = j.sol && j.sur_glace; let but = d * if g { GLACE.vmax } else { VMAX } + vent * if j.sol { 0.55 } else { 1. };
    if j.gel == 0. && g && j.pente != 0. { j.vx -= j.pente * GLACE.pente * dt; } let v = j.vx; // la pente glacée entraîne
    if j.gel == 0. {
        let mut a = if g { if d == 0. { GLACE.frein } else if v * d < 0. { GLACE.demi_tour } else { GLACE.acc } } else if j.sol { if d == 0. { FREIN } else if v * d < 0. { DEMI_TOUR } else { ACC } } else if d == 0. { FREIN_AIR + if vent != 0. { 20. } else { 0. } } else { ACC_AIR * if v * d < 0. { 1.35 } else { 1. } };
        if d != 0. && v * d > but.abs() && (g || !j.sol) { a = if g { 1.5 } else { 2. }; } // l'élan de la glace se garde
        j.vx += (but - j.vx).min(a * dt).max(-a * dt); j.vx = j.vx.clamp(-12.5, 12.5);
    }
    /* saut */
    if cmd.bas && j.pf.is_some() && j.sol && j.passe == 0. { j.passe = 0.22; j.sol = false; j.pf = None; j.coy = 0.; j.vy = -2.; }
    if j.buf > 0. && j.coy > 0. && j.gel == 0. { j.vy = SAUT + (pvy * 0.5f64).max(0.); j.vx += pvx; j.sol = false; j.pf = None; j.pente = 0.; j.coy = 0.; j.buf = 0.; j.saut = true; ev.push(Ev::Saut(j.x, j.y)); } else if j.sol && j.pf.is_none() { j.vy = 0.; }
    /* pesanteur */
    if !j.sol { if porte > 0. { j.vy += (porte - j.vy) * (1. - exp(-dt * 5.5)); j.saut = false; } else { let mut q = G; if j.vy > 0. && j.saut && !cmd.saut { q *= COUPE; } else if j.vy.abs() < 2.4 && cmd.saut { q *= SOMMET; } else if j.vy < 0. { q *= CHUTE; } j.vy = (j.vy - q * dt).max(-VCHUTE); } }
    /* déplacement : les côtés, puis le haut et le bas */
    let dx = j.vx * dt; if !avance_x(m, j, dx) { if j.vx.abs() > 5. && j.sol { ev.push(Ev::Mur); } j.vx = 0.; }
    let y0 = j.y; let mut ny = j.y + if j.sol { -0.004 } else { j.vy * dt };
    if j.vy > 0. && !j.sol {
        let r = plancher(ny + HAUT); let (qa, qb) = (plancher(j.x - DEMI + 0.02), plancher(j.x + DEMI - 0.02)); let (mut ba, mut bb) = (m.case(qa, r) != 0, m.case(qb, r) != 0);
        if ba || bb { // le coin d'un plafond se contourne
            if !(ba && bb) && qa != qb { let e = if ba { qa as f64 + 1. - (j.x - DEMI) } else { j.x + DEMI - qb as f64 }; if e < COIN { j.x += if ba { e + 0.001 } else { -e - 0.001 }; ba = false; bb = false; } }
            if ba || bb { ny = r as f64 - HAUT - 0.001; j.vy = 0.; ev.push(Ev::Tete); }
        } j.y = ny; j.sol = false;
    } else if let Some(s) = sous_pieds(m, j, ny) { let v = j.vy; j.y = s.h; if !j.sol { ev.push(Ev::Pose(j.x, -v)); } j.sol = true; j.vy = 0.; j.pf = s.pf; j.pente = s.pente; j.sur_glace = s.glace; j.saut = false; }
    else { if j.sol && j.pf.is_none() { j.vy = 0.; } j.y = ny; j.sol = false; j.pf = None; j.pente = 0.; }
    /* champignons */
    if j.vy <= 0. { for (i, b) in m.champis.iter().enumerate() { let h = b.y + b.h; if (j.x - b.x).abs() < b.r + DEMI * 0.8 && j.y <= h && y0 >= h - 0.22 { let fort = cmd.saut || j.buf > 0.; j.y = h; j.vy = if fort { CHAMPI_HAUT } else { CHAMPI }; j.sol = false; j.pf = None; j.coy = 0.; j.buf = 0.; j.saut = false; ev.push(Ev::Boing(i, fort)); break; } } }
    /* adversaires */
    for (i, e) in m.betes.iter().enumerate() {
        if (j.x - e.mx).abs() > e.ex || j.morts >> i & 1 == 1 { continue; } let o = pos_bete(e, j.t); let dx = (j.x - o.x).abs(); let b = o.y; if dx > e.r + DEMI || j.y > b + e.h || j.y + HAUT < b { continue; }
        if e.k != Espece::Bogue && (j.vy < 0. || j.sol && e.k == Espece::Sauteur) && y0 > b + e.h * 0.42 { let fort = cmd.saut || j.buf > 0.; j.morts |= 1 << i; j.vy = if fort { ENNEMI_HAUT } else { ENNEMI }; j.y = j.y.max(b + e.h * 0.7); j.sol = false; j.pf = None; j.saut = false; j.coy = 0.; j.buf = 0.; ev.push(Ev::Pouic(i, o.x)); }
        else if dx < e.r * 0.8 + DEMI * 0.7 && j.y < b + e.h * 0.8 && j.y + HAUT * 0.85 > b { blesse(j, o.x, ev); }
    }
    for &(x, y, w) in &m.ronces { if j.x + DEMI * 0.6 > x + 0.15 && j.x - DEMI * 0.6 < x + w - 0.15 && j.y < y + 0.55 && j.y + HAUT > y { blesse(j, x + w / 2., ev); } }
    /* étoiles, fleurs-lanternes, reprises, cloche */
    for (i, e) in m.etoiles.iter().enumerate() { if pris[i] || (e.x - j.x).abs() > 1.2 { continue; } let r = if e.grande.is_some() { 0.85 } else { 0.62 }; let dy = ((e.y - j.y - HAUT / 2.).abs() - 0.35).max(0.); if (e.x - j.x) * (e.x - j.x) + dy * dy < r * r { pris[i] = true; ev.push(if e.grande.is_some() { Ev::Grande(i) } else { Ev::Etoile(i) }); } }
    for &(x, y, n) in &m.fleurs { if j.lum[n].is_none() && (x - j.x).abs() < 0.8 && (y - j.y - 0.5).abs() < 1.2 { j.lum[n] = Some(j.t); ev.push(Ev::Lampe(n)); } }
    for i in j.rep..m.reps.len() { let r = m.reps[i]; if (r.0 - j.x).abs() < 0.7 && j.y > r.1 - 1. && j.y < r.1 + 5. { j.rep = i + 1; j.coeurs = COEURS; ev.push(Ev::Reprise(i)); } }
    if (j.x - m.cloche.0).abs() < 0.9 && j.y < m.cloche.1 + 6. { j.fin = Fin::Cloche; ev.push(Ev::Cloche); }
    if j.y < m.bas[plancher(j.x).clamp(0, m.l - 1) as usize] { j.fin = Fin::Chute; ev.push(Ev::Plouf); }
}

/* ── L'explorateur : chaque état proche n'est développé qu'une fois, les plus prometteurs d'abord. Sert aux essais, et au joueur automatique ── */
pub const GESTES: [(f64, bool); 6] = [(1., true), (1., false), (0., true), (0., false), (-1., true), (-1., false)]; /// pas de temps par geste
pub const TENU: usize = 10;
pub struct Trouve { pub fini: bool, pub loin: f64, pub etats: usize, /// les gestes, à tenir `TENU` pas chacun
    pub plan: Vec<u8>, pub duree: f64 }
/// `but` : seulement atteindre la cloche ; sinon, attraper les étoiles de la zone
pub fn explorer(m: &Monde2D, but: bool, max: usize, depuis: usize, pris: &mut [bool], zone: (f64, f64)) -> Trouve {
    let mut j0 = nouveau(m); if depuis > 0 { (j0.x, j0.y) = m.reps[depuis - 1]; j0.rep = depuis; } let mut vus = std::collections::HashSet::new(); let mut tas: Vec<Vec<u32>> = vec![]; let mut bas = 0; let mut ev = vec![]; let (mut loin, mut n) = (0f64, 0); let mut fini = None;
    let note = |j: &Joueur| ((j.t * if but { 0.35 } else { 1. } + if but { (m.cloche.0 - j.x).max(0.) / 6. } else { 0. }) * 10.).floor().max(0.) as usize; let reste: Vec<usize> = if but { vec![] } else { (0..m.etoiles.len()).filter(|i| m.etoiles[*i].x > zone.0 && m.etoiles[*i].x < zone.1).collect() };
    let rond = |x: f64| (x + 0.5).floor() as i32; let cle = |j: &Joueur| { let temps = m.plates.iter().any(|p| matches!(p.k, Sorte::Va | Sorte::Roue) && (p.mx - j.x).abs() < p.ex + 4.) || but && m.betes.iter().any(|e| (e.mx - j.x).abs() < e.ex + 2.) || m.vents.iter().any(|z| z.per > 0. && j.x > z.x && j.x < z.x + z.w); (plancher(j.x * 2.), plancher(j.y * 2.), rond(j.vx / 3.6), rond(j.vy / 5.), j.avant_saut as u8 + j.saut as u8 * 2, if temps { 1 + plancher(j.t * 2.5) % 12 } else { 0 }, j.lum.iter().flatten().count()) };
    let met = |tas: &mut Vec<Vec<u32>>, bas: &mut usize, j: &Joueur, i: usize| { let f = note(j); if tas.len() <= f { tas.resize(f + 1, vec![]); } tas[f].push(i as u32); *bas = (*bas).min(f); }; met(&mut tas, &mut bas, &j0, 0); let mut copie: Vec<(Joueur, u32, u8)> = vec![(j0, u32::MAX, 0)];
    'tout: while n < max { while bas < tas.len() && tas[bas].is_empty() { bas += 1; } if bas >= tas.len() || !but && n % 500 == 0 && reste.iter().all(|i| pris[*i]) { break; } let q = tas[bas].pop().unwrap(); n += 1; let base = copie[q as usize].0;
        for (a, g) in GESTES.iter().enumerate() { let mut j = base; for _ in 0..TENU { if j.fin != Fin::Non { break; } pas(m, &mut j, Cmd { dir: g.0, saut: g.1, bas: false }, pris, &mut ev); } ev.clear(); if j.inv > 0. || j.x < zone.0 || j.x > zone.1 { continue; } if j.fin == Fin::Cloche { if fini.is_none() { fini = Some((j.t, q, a as u8)); } if but { break 'tout; } continue; } if j.fin != Fin::Non || !vus.insert(cle(&j)) { continue; } loin = loin.max(j.x); met(&mut tas, &mut bas, &j, copie.len()); copie.push((j, q, a as u8)); } }
    let mut plan = vec![]; if let Some((_, mut q, a)) = fini { plan.push(a); while copie[q as usize].1 != u32::MAX { plan.push(copie[q as usize].2); q = copie[q as usize].1; } plan.reverse(); } Trouve { fini: fini.is_some(), loin, etats: n, plan, duree: fini.map_or(0., |f| f.0) }
}
