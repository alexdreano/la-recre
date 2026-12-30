//! La partie, sans image ni son : pas fixe, aucun hasard. La page donne l'inclinaison voulue, on rend la bille et ce qui s'est passé.
use crate::plateaux::*; use scene_paf::{geo::*, physique::*};
pub const PAS: f64 = 1. / 240.; pub const COEURS: u32 = 3;
/// poussée d'un plateau penché à fond (m/s²), vitesse au plus, freinage sur le sol et sur la glace, rapidité du plateau
const POUSSE: f64 = 4.6; const VITE: f64 = 4.6; const FREIN: f64 = 0.75; const GLISSE: f64 = 0.06; const BASCULE: f64 = 7.;
/// répit après un choc ; attente avant de repartir de la balise ; durée de l'arrivée
const REPIT: f64 = 1.4; const RETOUR: f64 = 1.1; const ARRIVEE: f64 = 1.9;
#[derive(Clone, Debug, PartialEq)] pub enum Fait { /// contre le bois : force
    Bois(f64), /// quoi (0 : décor, 1 : animal), son rang, cœurs qui restent
    Choc(u8, usize, u32), Grelot(usize, u32), Balise, Perdu, Repart, Gagne, Fin }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Phase { Roule, Perdu(f64), Gagne(f64), Fini }
pub struct Jeu { pub k: usize, pub p: &'static Plateau, pub bille: Bille, /// inclinaison, de -1 à 1 : x, z
    pub penche: P2, pub coeurs: u32, pub chocs: u32, pub pris: [bool; 5], pub balise: bool, pub repit: f64, pub phase: Phase, pub t: f64, /// l'horloge de chaque animal : elle s'arrête quand il attend
    pub heures: Vec<f64>, volumes: Vec<(Solide, Toucher)>, bois: usize, fixes: usize, pub faits: Vec<Fait> }
impl Jeu {
    pub fn nouveau(k: usize) -> Jeu { let p = &PLATEAUX[k]; let (volumes, bois) = volumes(p); let fixes = volumes.len(); Jeu { k, p, bille: pose(p, p.depart), penche: (0., 0.), coeurs: COEURS, chocs: 0, pris: [false; 5], balise: false, repit: 0., phase: Phase::Roule, t: 0., heures: vec![0.; p.acteurs.len()], volumes, bois, fixes, faits: vec![] } }
    pub fn grelots(&self) -> u32 { self.pris.iter().filter(|p| **p).count() as u32 }
    /// arrivé, tous les grelots, aucun choc
    pub fn etoiles(&self) -> [bool; 3] { [true, self.pris.iter().all(|p| *p), self.chocs == 0] }
    pub fn pas(&mut self, voulu: P2) {
        let h = PAS; self.t += h; let but = if matches!(self.phase, Phase::Roule) { V(voulu.0, 0., voulu.1).au_plus(1.) } else { NUL }; let k = amorti(h, BASCULE); self.penche.0 += (but.0 - self.penche.0) * k; self.penche.1 += (but.2 - self.penche.1) * k; self.repit = (self.repit - h).max(0.);
        let ou = self.bille.p; for (t, a) in self.heures.iter_mut().zip(self.p.acteurs) { if !a.attend(*t, ou) { *t += h; } }
        match &mut self.phase {
            Phase::Fini => return,
            Phase::Perdu(t) => { *t += h; if *t > RETOUR { self.phase = Phase::Roule; self.coeurs = COEURS; self.repit = REPIT; self.bille = pose(self.p, if self.balise { self.p.balise } else { self.p.depart }); self.faits.push(Fait::Repart); } return; }
            Phase::Gagne(t) => { *t += h; let fini = *t > ARRIVEE; let b = &mut self.bille; let but = V(self.p.but.0, b.p.1, self.p.but.1); let d = but - b.p; b.v += d * (14. * h); b.v = b.v * (1. - 4. * h); b.pas(h, 9.81, 0.5, &self.p, &[]); if fini { self.phase = Phase::Fini; self.faits.push(Fait::Fin); } return; }
            Phase::Roule => {} }
        let glace = self.p.sur_glace(self.bille.p.0, self.bille.p.2); self.volumes.truncate(self.fixes); for (t, a) in self.heures.iter().zip(self.p.acteurs) { self.volumes.push((a.volume(&a.ou(*t)), MOU)); }
        let souffle = self.p.souffle(self.bille.p.0, self.bille.p.2); let b = &mut self.bille; b.v += V(self.penche.0, 0., self.penche.1) * (POUSSE * h) + souffle * h; let y = b.v.1; let plat = V(b.v.0, 0., b.v.2).au_plus(VITE); b.v = V(plat.0, y, plat.2); let avant = b.v; let choc = b.pas(h, 9.81, if glace { GLISSE } else { FREIN }, &self.p, &self.volumes); let ici = b.p;
        let touche = self.volumes[self.bois..].iter().position(|(q, _)| q.ecart(ici).0 < RAYON + 0.004);
        if let Some(i) = touche.filter(|_| self.repit <= 0.) { let d = self.volumes[self.bois + i].0.ecart(ici).1; let d = V(d.0, 0., d.2).unit(); b.v = d * 1.9 + avant.le_long(d) * 0.25; b.v.1 = 0.; self.repit = REPIT; self.coeurs -= 1; self.chocs += 1; let n = self.fixes - self.bois; self.faits.push(if i < n { Fait::Choc(0, i, self.coeurs) } else { Fait::Choc(1, i - n, self.coeurs) }); if self.coeurs == 0 { self.phase = Phase::Perdu(0.); self.faits.push(Fait::Perdu); return; } }
        else if let Some(c) = choc.filter(|c| c.normale.1 < 0.5 && c.force > 0.35) { if touche.is_none() { self.faits.push(Fait::Bois(c.force)); } }
        let pres = |q: P2, r: f64| (ici.0 - q.0).hypot(ici.2 - q.1) < r; for i in 0..5 { if !self.pris[i] && pres(self.p.grelots[i], 0.62) { self.pris[i] = true; self.faits.push(Fait::Grelot(i, self.grelots())); } }
        if !self.balise && pres(self.p.balise, 0.95) { self.balise = true; self.faits.push(Fait::Balise); } if pres(self.p.but, 0.7) { self.phase = Phase::Gagne(0.); self.faits.push(Fait::Gagne); }
    }
}
fn pose(p: &'static Plateau, q: P2) -> Bille { Bille::nouvelle(V(q.0, p.haut(q.0, q.1) + RAYON, q.1), RAYON) }

/// Un joueur automatique : il suit le chemin et attend les animaux. `adresse` de 0 à 1 : plus elle est basse, plus il se trompe
pub struct Robot { pub adresse: f64, i: usize, erre: V, de: scene_paf::horloge::De, n: u32, /// pas passés à attendre, puis à reculer
    attente: u32, recul: u32 }
impl Robot {
    pub fn nouveau(adresse: f64, graine: u64) -> Robot { Robot { adresse, i: 0, erre: NUL, de: scene_paf::horloge::De::nouveau(graine), n: 0, attente: 0, recul: 0 } }
    pub fn decider(&mut self, j: &Jeu) -> P2 {
        let c = j.p.chemin; let b = j.bille.p; let v = V(j.bille.v.0, 0., j.bille.v.2); let en = |q: P2| V(q.0, 0., q.1); let b = V(b.0, 0., b.2); if matches!(j.phase, Phase::Perdu(_)) { self.i = 0; return (0., 0.); }
        // après un retour ou un choc : le point du chemin le plus proche
        if self.i == 0 { self.i = (1..c.len()).min_by(|x, y| (en(c[*x]) - b).long().total_cmp(&(en(c[*y]) - b).long())).unwrap(); }
        while self.i + 1 < c.len() && ((en(c[self.i]) - b).long() < 0.45 || (en(c[self.i]) - b).dot(en(c[self.i + 1]) - en(c[self.i])) < 0. && (en(c[self.i]) - b).long() < 0.9) { self.i += 1; }
        let cible = if self.recul > 0 { self.i.saturating_sub(1) } else { self.i }; let but = en(c[cible]); let d = but - b; let dir = d.unit(); let mut vite = (1.1 + 0.9 * self.adresse).min(0.5 + d.long() * 1.8);
        // un animal va-t-il croiser la route ?
        for (t, a) in j.heures.iter().zip(j.p.acteurs) { if let Geste::Dort(..) | Geste::Danse(..) = a.geste { continue; } for k in 0..8 { let q = k as f64 * 0.16; let l = a.ou(t + q); let moi = b + dir * (vite * q).min(d.long() + 0.4); if (V(l.p.0, 0., l.p.2) - moi).long() + l.saut * 0.35 < 0.76 { let loin = (V(l.p.0, 0., l.p.2) - b).long(); vite = if loin < 0.95 && (l.p - b).dot(dir) > 0. { -0.9 } else { vite.min(0.) }; } } }
        // lui attend, l'animal aussi : on recule un peu pour le laisser passer
        if self.recul > 0 { self.recul -= 1; vite = vite.max(0.6); } else if vite <= 0. { self.attente += 1; if self.attente > 110 { self.attente = 0; self.recul = 60; } } else { self.attente = self.attente.saturating_sub(2); }
        self.n += 1; if self.n % 120 == 1 { let e = (1. - self.adresse) * 1.1; self.erre = V(self.de.entre(-e, e), 0., self.de.entre(-e, e)); }
        let q = (dir * vite - v) * 1.7 + self.erre; let q = q.au_plus(1.); (q.0, q.2)
    }
}
#[cfg(test)] mod essais { use super::*;
    fn ecart(p: &'static Plateau, x: f64, z: f64) -> f64 { let (l, _) = volumes(p); l.iter().map(|(q, _)| q.ecart(V(x, RAYON, z)).0).fold(1e9, f64::min) }
    /// le chemin peint laisse toujours passer la bille, avec de la marge
    #[test] fn le_chemin_est_large() { let mut mal = vec![]; for p in &PLATEAUX { for w in p.chemin.windows(2) { for i in 0..=20 { let u = i as f64 / 20.; let (x, z) = (mel(w[0].0, w[1].0, u), mel(w[0].1, w[1].1, u)); let e = ecart(p, x, z) - RAYON; if e < 0.2 { mal.push(format!("{} ({x:.1}, {z:.1}) : {e:.2}", p.nom)); break; } } } } assert!(mal.is_empty(), "{mal:#?}"); }
    /// grelots, balise et arche s'atteignent sans rien frôler, dormeurs compris
    #[test] fn tout_s_atteint() { for p in &PLATEAUX { let dort: Vec<Solide> = p.acteurs.iter().filter(|a| matches!(a.geste, Geste::Dort(..))).map(|a| a.volume(&a.ou(0.))).collect(); let (vols, _) = volumes(p); let libre = |x: f64, z: f64| vols.iter().map(|v| &v.0).chain(&dort).all(|q| q.ecart(V(x, RAYON, z)).0 > RAYON + 0.1);
        const N: i32 = 10; let (l, h) = (50 * 2 + 1, 100 * 2 + 1); let mut vu = vec![false; (l * h) as usize]; let id = |x: f64, z: f64| (((x * N as f64).round() as i32 + 50) + ((z * N as f64).round() as i32 + 100) * l) as usize; let mut pile = vec![id(p.depart.0, p.depart.1)]; while let Some(i) = pile.pop() { if vu[i] { continue; } let (x, z) = ((i as i32 % l - 50) as f64 / 10., (i as i32 / l - 100) as f64 / 10.); if !libre(x, z) { continue; } vu[i] = true; for (a, b) in [(0.1, 0.), (-0.1, 0.), (0., 0.1), (0., -0.1)] { if (x + a).abs() < 5. && (z + b).abs() < 10. { pile.push(id(x + a, z + b)); } } }
        for q in p.grelots.iter().chain([&p.balise, &p.but]) { let mut ok = false; for a in -3..=3 { for b in -3..=3 { ok |= vu[id(q.0 + a as f64 * 0.1, q.1 + b as f64 * 0.1)]; } } assert!(ok, "{} : {q:?} hors d'atteinte", p.nom); } } }
    /// aucun animal ne traverse le décor ni les planches
    #[test] fn les_animaux_passent() { let mut mal = vec![]; for p in &PLATEAUX { let (vols, _) = volumes(p); for a in p.acteurs { let m = (0..4000).map(|i| { let l = a.ou(i as f64 * 0.01); let q = a.volume(&l); let pts = match q { Solide::Capsule { a, b, .. } => [a, b, (a + b) * 0.5], _ => unreachable!() }; pts.iter().map(|x| vols.iter().map(|(v, _)| v.ecart(V(x.0, 0.3, x.2)).0).fold(1e9, f64::min)).fold(1e9, f64::min) - DORMEUR }).fold(1e9, f64::min); if m < 0.02 { mal.push(format!("{} {} : {m:.2}", p.nom, a.espece)); } } } assert!(mal.is_empty(), "{mal:#?}"); }
    fn jouer(k: usize, adresse: f64, g: u64) -> (Jeu, f64) { let mut j = Jeu::nouveau(k); let mut r = Robot::nouveau(adresse, g); let mut q = (0., 0.); for i in 0..240 * 480 { if i % 4 == 0 { q = r.decider(&j); } j.pas(q); j.faits.clear(); let b = j.bille.p; assert!(b.0.abs() < LARGE && b.2.abs() < LONG && b.1 > 0. && b.1 < 1.2, "{k} sortie {b:?}"); if j.phase == Phase::Fini { break; } } let t = j.t; (j, t) }
    /// un joueur habile finit sans choc ; un maladroit finit aussi, avec des chocs
    #[test] fn chaque_plateau_se_finit() { let mut mal = vec![]; for k in 0..N { for (a, max) in [(1., 0.9), (0.6, 6.), (0.2, 30.)] { let l: Vec<_> = (0..12).map(|g| jouer(k, a, g)).collect(); let finis = l.iter().filter(|x| x.0.phase == Phase::Fini).count(); let chocs = l.iter().map(|x| x.0.chocs as f64).sum::<f64>() / 12.; let t = l.iter().map(|x| x.1).sum::<f64>() / 12.; let g = l.iter().map(|x| x.0.grelots() as f64).sum::<f64>() / 12.; if finis < 12 { let j = &l.iter().find(|x| x.0.phase != Phase::Fini).unwrap().0; println!("  coincé en {:.2?}, animaux {:.1?}", j.bille.p, j.heures.iter().zip(j.p.acteurs).map(|(t, a)| a.ou(*t).p).collect::<Vec<_>>()); } println!("{} adresse {a} : {finis}/12, {t:.0} s, {chocs:.1} chocs, {g:.1} grelots", PLATEAUX[k].nom); if finis < 12 || chocs > max { mal.push((k, a, finis, chocs)); } } } assert!(mal.is_empty(), "{mal:?}"); }
    /// des touches au hasard, longtemps : rien ne se traverse, et la même suite donne la même partie
    #[test] fn rien_ne_se_traverse() { for g in 0..16u64 { let f = || { let mut de = scene_paf::horloge::De::nouveau(g); let mut j = Jeu::nouveau(g as usize % N); let mut q = (0., 0.); let mut pire = 1e9f64; for i in 0..240 * 90 { if i % 90 == 0 { q = (de.entre(-1., 1.) * 1.6, de.entre(-1., 1.) * 1.6); } j.pas(q); let b = j.bille.p; assert!(b.0.abs() < LARGE && b.2.abs() < LONG && b.1 < 1.5, "{b:?}"); if j.phase == Phase::Roule { for (v, _) in &j.volumes[..j.fixes] { pire = pire.min(v.ecart(b).0 - RAYON); } } } assert!(pire > -0.06, "{g} : {pire}"); (j.bille.p, j.chocs) }; assert_eq!(f(), f()); } }
    /// immobile, la bille n'est jamais touchée
    #[test] fn un_animal_ne_fonce_pas() { for (k, p) in PLATEAUX.iter().enumerate() { for q in p.chemin { let mut j = Jeu::nouveau(k); let libre = j.heures.iter().zip(p.acteurs).all(|(t, a)| a.volume(&a.ou(*t)).ecart(V(q.0, RAYON, q.1)).0 > RAYON + 0.3); if !libre || p.souffle(q.0, q.1).long() > 0. || (q.0 - p.but.0).hypot(q.1 - p.but.1) < 1. || p.bosses.iter().any(|b| (q.0 - b.0).hypot(q.1 - b.1) < b.2) { continue; } j.bille = pose(p, *q); for _ in 0..240 * 25 { j.pas((0., 0.)); } assert_eq!(j.chocs, 0, "{} {q:?} : {:?}", p.nom, j.faits); } } }
}
