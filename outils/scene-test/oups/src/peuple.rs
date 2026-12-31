//! Les convives : des dizaines d'animaux dessinés d'un coup, une série par espèce, de près et de loin. Les gestes sont calculés ici et appliqués par la carte graphique ; les plus proches ont une tête sculptée.
use crate::salle::*; use libm::{atan2, cos, hypot, sin}; use std::{collections::HashMap, f64::consts::PI}; use vivant::*;
pub const TAILLE: f64 = 0.36; const COUL: [&str; 10] = ["#ff6f6a", "#ffb53d", "#4fb0e0", "#4fbf8f", "#a98cf0", "#ff8fb8", "#ff8a4a", "#5a7fe8", "#e8506e", "#38b0a0"];
/// les chapeaux qu'on porte dans chaque lieu
const PAR_LIEU: [[u8; 8]; 3] = [[1, 1, 2, 5, 6, 7, 0, 0], [4, 4, 5, 6, 7, 2, 0, 0], [3, 3, 3, 6, 5, 0, 0, 3]];
/// tête (3 angles), saut, bras gauche, bras droit, bouche, œil, joie ; puis ce qu'il porte
struct Allure { a: [f64; 11], clin: f64, pas: f64, am: f64, y: f64, main: f64, chapeau: f64, tenue: f64, c: [f64; 3], tour: f64, neuf: bool }
/// iT, iG, iV, iO, puis la couleur : ce que la carte graphique lit pour chacun
#[derive(Default)] struct Lot { n: usize, v: [Vec<f32>; 5] }
struct Tete { g: N, marche: N, tete: N, e: usize, vu: bool }
pub struct Peuple { /// de près, de loin, et l'ombre de ceux de près
    series: Vec<[N; 3]>, max: usize, pres: f64, tetes: Vec<(N, N, N)>, prises: HashMap<u32, Tete>, nt: usize, allures: HashMap<u32, Allure>, lots: Vec<[Lot; 2]>, de: De }
pub struct Vers { pub x: f64, pub z: f64, pub danger: f64 }
impl Peuple {
    pub fn nouveau(m: &mut Monde, racine: N, leger: bool, graine: u64) -> Peuple {
        let mut series = vec![]; let mut max = 40; for i in 0.. { let Some(p) = m.cherche(&format!("especes.{i}.pres")) else { break }; let l = m.n(&format!("especes.{i}.loin")); max = m.maille(p).combien();
            // l'ombre vient de la version légère, invisible à l'écran : inutile de projeter chaque brin
            let o = m.cloner(l, racine).0; let f = m[l].maille.as_ref().unwrap().forme; let f = m.formes[f].clone(); let f = m.ajouter_forme(f); let a = m.mat_de(l); let a = m.copier_mat(a); m.matieres[a.0 as usize].couleurs = false; { let g = m.maille(o); g.forme = f; for p in &mut g.parts { p.2 = a; } } m[o].ombre = true; m[o].toujours = true; for n in [p, l, o] { m[n].vu = false; } series.push([p, l, o]); }
        let tetes = (0..series.len()).map(|i| { let g = m.n(&format!("tetes.{i}.g")); m[g].vu = false; (g, m.n(&format!("tetes.{i}.marche")), m.n(&format!("tetes.{i}.tete"))) }).collect(); let lots = (0..series.len()).map(|_| [Lot::default(), Lot::default()]).collect(); Peuple { series, max, pres: if leger { 14. } else { 19. }, tetes, prises: HashMap::new(), nt: if leger { 5 } else { 10 }, allures: HashMap::new(), lots, de: De::nouveau(graine) }
    }
    pub fn vider(&mut self, m: &mut Monde) { self.allures.clear(); for (_, t) in self.prises.drain() { m.oter(t.g); } }
    fn naitre(de: &mut De, g: &Convive) -> Allure { let l = g.table.map_or(0, |t| t.l); let mut un = |n: usize| (de.un() * n as f64) as usize; let chapeau = if g.chef { 8 } else { PAR_LIEU[l][un(8)] }; let tenue = if g.chef { 0 } else if g.assis { [1, 1, 2, 2, if l == 2 { 3 } else { 0 }, 0][un(6)] } else { [2, 3, 2][un(3)] }; let c = teinte(COUL[un(10)]); Allure { a: [0., 0., 0., 0., 0.3, 0., 0.3, 0., 0.3, 1., 0.], clin: de.entre(0., 4.), pas: de.entre(0., 6.), am: 0., y: if g.assis { 0.92 } else { 0.655 * g.t }, main: 0., chapeau: chapeau as f64, tenue: tenue as f64, c, tour: de.entre(-0.12, 0.12), neuf: true } }
    /// ce que fait chacun ; tout glisse d'une pose à l'autre. `voisin` : à qui il parle
    fn pose(d: &mut Allure, de: &mut De, g: &Convive, voisin: Option<(f64, f64)>, dt: f64, h: f64, ctx: &Vers) {
        let t = h + g.ph; let k = amorti(dt, 9.); let k2 = amorti(dt, 16.); let pr = hypot(ctx.x - g.x, ctx.z - g.z); let em = g.emoi; let (mut rx, mut ry, mut rz) = (sin(t * 0.9) * 0.05, sin(t * 0.47) * 0.2, sin(t * 1.3) * 0.04); let (mut lx, mut lz, mut dx, mut dz, mut bo, mut joie, mut oeil, mut saut, mut main): (f64, f64, f64, f64, f64, bool, f64, f64, f64) = (0.28, -0.12, 0.28, -0.12, 0.28, false, 1., 0., 0.);
        if !g.assis { lx = 1.15; dx = 1.15; lz = 0.25; dz = 0.25; } let vers = |x: f64, z: f64| { let b = atan2(x - g.x, z - g.z) - g.cap; borne(atan2(sin(b), cos(b)), -1.05, 1.05) }; let bat = |f: f64| sin(t * f).max(0.); let id = g.table.map_or(0, |t| t.id) as f64;
        match g.geste {
            Geste::Mange => { let u = (t * 0.42) % 1.; main = 2.; if u < 0.35 { let p = sin(u / 0.35 * PI); dx = 0.28 - p; dz = -0.12 - p * 0.5; bo = 0.3 + p * 0.6; rx = 0.12 * p; } else { bo = 0.3 + 0.25 * sin(t * 11.).abs(); joie = u < 0.75; } }
            Geste::Trinque => { let u = (h * 0.22 + (id % 7.) / 7.) % 1.; let p = b01(sin(u * PI * 2.) * 2.2); main = 1.; dx = 0.1 - p * 0.75; dz = -0.1 + p * 0.1; joie = p > 0.5; bo = 0.4 + p * 0.5; if let Some(t) = g.table { ry = vers(t.x, t.z) * 0.5; } }
            Geste::Bavarde => { if sin(h * 0.9 + id * 2. + g.rang as f64 * PI) > 0. { bo = 0.35 + 0.5 * sin(t * 9.).abs(); lx = -0.35 + sin(t * 5.) * 0.3; dx = -0.3 + cos(t * 4.3) * 0.35; lz = 0.35; dz = 0.35; rx = sin(t * 4.) * 0.08; } else { rx = 0.06 + 0.1 * sin(t * 5.) * bat(0.8); joie = sin(t * 0.8) > 0.4; } if let Some(o) = voisin { ry = vers(o.0, o.1) * 0.75; } }
            Geste::Rit => { joie = true; bo = 0.75 + 0.3 * sin(t * 16.); rx = -0.18 + 0.12 * sin(t * 8.); saut = sin(t * 8.).abs() * 0.06; lx = 0.28 - bat(6.) * 0.5; dx = lx; }
            Geste::Dort => { rx = 0.42 + sin(t * 1.4) * 0.06; rz = 0.22; oeil = 0.08; bo = 0.25 + 0.15 * sin(t * 1.4); saut = sin(t * 1.4) * 0.02 - 0.08; }
            Geste::Reve => { rx = -0.12; ry = 0.5 * sin(t * 0.3); lx = -0.55; lz = -0.62; joie = sin(t * 0.5) > 0.3; }
            Geste::LevePatte => if g.etat == Etat::Attend { let w = 0.5 + 0.5 * sin(t * 6.); dx = -1.55 - 0.15 * w; dz = 0.15 + w * 0.5; bo = 0.6; rz = 0.1 * sin(t * 3.); saut = sin(t * 3.).abs() * 0.07; ry = vers(ctx.x, ctx.z) * 0.8; },
            Geste::Etire => { lx = -1.75 + 0.1 * sin(t * 5.); dx = lx; lz = 0.55; dz = 0.55; rx = -0.25; bo = 0.9; oeil = 0.15; }
            Geste::Ballons => { main = 3.; dx = -1.3; dz = 0.2; lx = if g.annonce || g.marche > 0. { 0.7 } else { -1.4 + 0.4 * sin(t * 7.) }; lz = 0.4; joie = !g.annonce; bo = 0.7; }
            Geste::Balle => { lx = if g.marche > 0. { -0.7 } else { 0.1 - bat(6.5) * 0.5 }; dx = lx; bo = 0.9; saut = if g.annonce { bat(6.5) * 0.3 } else { 0. }; }
            Geste::Saute => { lx = -1.5; dx = lx; lz = 0.4; dz = 0.4; joie = true; bo = 0.9; saut = sin(t * 6.).abs() * 0.45; }
            Geste::Danse => { lx = -0.35 + 0.2 * sin(t * 5.); dx = lx; lz = -0.1; dz = -0.1; joie = true; bo = 0.7; rz = 0.16 * sin(t * 5.); }
            Geste::Pousse => { lx = 0.15; dx = lx; lz = -0.1; dz = lz; bo = 0.5; }
            Geste::Chef => { main = 4.; dx = -0.6 + 0.3 * sin(t * 4.); dz = 0.1; lx = 0.4; bo = 0.5; joie = sin(t * 0.7) > 0.5; ry = vers(ctx.x, ctx.z); if pr < 7. { lx = -1.4 + 0.3 * sin(t * 8.); lz = 0.4; bo = 0.8; } }
            Geste::Debout => {}
        }
        // tout le monde suit le plateau des yeux quand il passe
        if pr < 5.5 && g.geste != Geste::Dort { ry = mel(ry, vers(ctx.x, ctx.z), 0.75); rx = mel(rx, -0.14, 0.5); if ctx.danger > 0.35 && em == Emoi::Rien { oeil = 1.25; joie = false; bo = 0.9; } else if g.look > 0.6 && g.etat == Etat::Rien && g.assis && pr < 4. { lx = -1.35 + 0.25 * sin(t * 9.); lz = 0.45; joie = true; } }
        if g.annonce && g.geste != Geste::Ballons && g.geste != Geste::Balle { lx = -1.45 + 0.25 * sin(t * 15.); dx = lx; lz = 0.4; dz = 0.4; bo = 0.9; saut = sin(t * 9.).abs() * 0.16; joie = false; }
        match em { Emoi::Surpris => { oeil = 1.3; joie = false; bo = 1.15; rx = -0.12; lx = -1.; dx = -1.; lz = -0.45; dz = -0.45; saut = 0.1; main = 0.; } Emoi::Bravo => { joie = true; bo = 0.85; let c = sin(t * 17.) * 0.5 + 0.5; lx = -0.55; dx = -0.55; lz = -0.62 + c * 0.45; dz = lz; saut = sin(t * 8.).abs() * 0.12; main = 0.; } Emoi::Rien => {} }
        if matches!(g.etat, Etat::Triste | Etat::Rate) { joie = false; oeil = 0.62; bo = 0.15; rx = 0.2; } if g.etat == Etat::Servi && em == Emoi::Rien { joie = true; } d.clin -= dt; if d.clin < -0.12 { d.clin = de.entre(1.8, 5.); } if d.clin < 0. { oeil = oeil.min(0.1); }
        let va = g.marche > 0. && !g.assis; if va { d.pas += dt * (4. + g.marche * 5.) / g.t; } d.am = mel(d.am, if va { (0.4 + g.marche * 0.5).min(1.) } else { 0. }, k); d.y = mel(d.y, if g.assis { 0.92 + (g.t - 1.) * 0.3 } else { 0.655 * g.t }, k); for (i, c) in [rx, ry, rz, saut, lx, lz, dx, dz].into_iter().enumerate() { d.a[i] = mel(d.a[i], c, if i > 2 { k2 } else { k }); } d.a[8] = mel(d.a[8], bo, k2); d.a[9] = mel(d.a[9], oeil, amorti(dt, 26.)); d.a[10] = joie as u8 as f64; d.main = main;
    }
    pub fn vivre(&mut self, m: &mut Monde, racine: N, s: &Service, dt: f64, h: f64, danger: f64, oeil: V) {
        let ctx = Vers { x: s.x, z: s.z, danger }; for l in self.lots.iter_mut().flatten() { l.n = 0; for v in &mut l.v { v.clear(); } } for t in self.prises.values_mut() { t.vu = false; } let mut places: Vec<(usize, usize, usize, M)> = vec![];
        for (i, g) in s.gens.iter().enumerate() {
            let loin = oeil.2 - g.z; if loin < -3. { continue; } let d = self.allures.entry(g.id).or_insert_with(|| Self::naitre(&mut self.de, g)); let voisin = g.table.and_then(|t| { let meme = |o: &&Convive| o.id != g.id && o.table.is_some_and(|q| q.id == t.id); s.gens[i.saturating_sub(3)..(i + 4).min(s.gens.len())].iter().find(meme).map(|o| (o.x, o.z)) }); Self::pose(d, &mut self.de, g, voisin, if loin < 45. || d.neuf { dt } else { 0. }, h, &ctx); d.neuf = false;
            let l = (loin > self.pres) as usize; let lot = &mut self.lots[g.e][l]; if lot.n >= self.max { continue; } let a = &d.a; let e = TAILLE * g.t; let place = composer(V(g.x, d.y + a[3] * e, g.z), euler(V(0., g.cap + if g.assis { d.tour } else { 0. }, 0.), *b"XYZ"), V(e, e, e)); let am = if g.assis { 0. } else { d.am }; let mut tete = false;
            if l == 0 && loin < 13. { if !self.prises.contains_key(&g.id) && self.prises.len() < self.nt { let (q, marche, t) = self.tetes[g.e]; let (n, c) = m.cloner(q, racine); m[n].vu = true; self.prises.insert(g.id, Tete { g: n, marche: c[&marche], tete: c[&t], e: g.e, vu: true }); }
                if let Some(t) = self.prises.get_mut(&g.id).filter(|t| t.e == g.e) { t.vu = true; tete = true; m[t.g].matrice = Some(place); m[t.marche].r.2 = sin(d.pas) * 0.09 * am.max(0.); m[t.marche].p.1 = sin(d.pas).abs() * 0.12 * am.max(0.); m[t.tete].p = V(0., 1.32, 0.04); m[t.tete].r = V(a[0], a[1], a[2]); let hum = if a[9] > 1.1 { Humeur::Peur } else if a[10] > 0.5 { Humeur::Joie } else if a[9] < 0.7 && a[9] > 0.3 { Humeur::Triste } else { Humeur::Calme }; if let Some(b) = m.sculpte(t.tete) { b.vivre(dt, hum, 0., 0., 0.); } } }
            places.push((g.e, l, lot.n, place)); lot.n += 1; for (v, x) in lot.v.iter_mut().zip([&[a[0], a[1], a[2], tete as u8 as f64][..], &[a[4], a[5], a[6], a[7]], &[a[8], a[9], a[10], d.pas], &[d.chapeau, d.main, d.tenue, if g.assis { -1. } else { d.am }], &d.c]) { v.extend(x.iter().map(|x| *x as f32)); }
        }
        self.prises.retain(|_, t| { if !t.vu { m.oter(t.g); } t.vu }); if self.allures.len() > s.gens.len() + 40 { let l: std::collections::HashSet<u32> = s.gens.iter().map(|g| g.id).collect(); self.allures.retain(|i, _| l.contains(i)); }
        for (e, l, i, p) in places { for n in if l == 0 { vec![self.series[e][0], self.series[e][2]] } else { vec![self.series[e][1]] } { m.maille(n).poser(i, &p); } }
        for (e, lots) in self.lots.iter().enumerate() { for (k, n) in self.series[e].into_iter().enumerate() { let l = &lots[(k == 1) as usize]; m[n].vu = l.n > 0; m.maille(n).nombre = l.n; if l.n == 0 { continue; } let f = m.forme_de(n); for (nom, v) in ["iT", "iG", "iV", "iO", "iC"].iter().zip(&l.v) { if f.attributs.contains_key(*nom) { f.serie(nom)[..v.len()].copy_from_slice(v); } } } }
    }
}
