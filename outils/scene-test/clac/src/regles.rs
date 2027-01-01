//! Les règles, sans aucun affichage : un match (cartes reçues, choix, places, étoiles), les chamailleries entre deux équipes, et le joueur automatique. Tout avance à pas fixe et ne dépend que de la graine.
use crate::{cartes::*, dorees::*};
pub const MAIN: usize = 3; pub const CHOIX: usize = 2; pub const VICTOIRES: u32 = 3; pub const ETOILES: usize = 3; pub const PAQUET: usize = 6;
pub const PV: [f64; 3] = [1., 1.65, 2.6]; pub const F: [f64; 3] = [1., 1.5, 2.25]; const POUV: [f64; 3] = [1., 1.55, 2.4];
pub const PAS: f64 = 1. / 30.; pub const CONTACT: f64 = 0.24; pub const TIR: f64 = 0.42; const FATIGUE: f64 = 14.; const REVANCHE: f64 = 0.03; const AIDE: f64 = 0.04;
/// les surprises : moments en secondes, puis leur force
const MIETTES: [f64; 2] = [6., 0.22]; const NOISETTES: [f64; 3] = [3., 3.6, 0.11]; const MANEGE: f64 = 5.; const GLACE: f64 = 0.68; const DODO: f64 = 3.; const PIMENT: [f64; 2] = [8., 1.8];
/// la Grande Coupe ; l'adversaire annonce son coup de pouce une seconde avant
const COUPE: [f64; 3] = [0.86, 0.9, 0.94]; const COUPES: f64 = 0.006; const SIGNE: f64 = 0.9;
/// la place suivante, sur le manège
pub const TOURNE: [usize; 6] = [1, 2, 5, 0, 3, 4];

/// le même tirage que la version JavaScript du jeu : à graine égale, même match
#[derive(Clone, Debug)] pub struct Sort(u32);
impl Sort {
    pub fn nouveau(g: u32) -> Sort { Sort(g.max(1)) }
    pub fn un(&mut self) -> f64 { self.0 = self.0.wrapping_add(0x6d2b_79f5); let a = self.0; let mut t = (a ^ (a >> 15)).wrapping_mul(1 | a); t = t.wrapping_add((t ^ (t >> 7)).wrapping_mul(61 | t)) ^ t; (t ^ (t >> 14)) as f64 / 4294967296. }
    pub fn rang(&mut self, n: usize) -> usize { (self.un() * n as f64) as usize }
    pub fn melange<T>(&mut self, mut l: Vec<T>) -> Vec<T> { for i in (1..l.len()).rev() { let j = self.rang(i + 1); l.swap(i, j); } l }
}
/* ── Une équipe : six places, 0 à 2 devant, 3 à 5 derrière ── */
/// et : étoiles, de 1 à 3 ; or : 0, ou le pouvoir doré choisi, 1 ou 2
#[derive(Clone, Copy, PartialEq, Debug)] pub struct Posee { pub id: usize, pub et: usize, pub or: usize }
pub type Equipe = [Option<Posee>; 6];
/// pour chaque famille : combien de cartes, et le palier atteint
pub fn familles(e: &Equipe) -> [(usize, usize); 4] { let mut n = [0; 4]; for u in e.iter().flatten() { n[CARTES[u.id].fam] += 1; } n.map(|k| (k, PALIERS.iter().filter(|p| k >= **p).count())) }
pub fn trouver(e: &Equipe, id: usize) -> Option<usize> { e.iter().position(|u| u.is_some_and(|u| u.id == id)) }
/// la place libre conseillée : dans la bonne rangée, le milieu d'abord
pub fn place(e: &Equipe, id: usize) -> Option<usize> { let r = if CARTES[id].pl > 0 { [3, 5, 4, 1, 0, 2] } else { [1, 0, 2, 4, 3, 5] }; r.into_iter().find(|i| e[*i].is_none()) }

/* ── Un match : le premier à trois manches ── */
#[derive(Clone, Copy, PartialEq, Debug)] pub struct Pose { pub id: usize, pub ou: usize, pub etoile: bool }
#[derive(Clone, Debug)] pub struct Match { pub table: Table, pub surprise: Table, pub gel: Vec<usize>, pub dorees: [usize; 24], pub paquets: [Vec<usize>; 2], pub ruse: f64, pub muscle: f64, pub eq: [Equipe; 2], pub v: [u32; 2], pub manche: u32, pub main: Vec<Option<usize>>, pub pris: usize, pub relance: bool, r: Sort, ra: Sort, rt: Sort }
impl Match {
    pub fn nouveau(paquet: &[usize], adv: &[usize], ruse: f64, muscle: f64, graine: u32, table: Table, dorees: [usize; 24]) -> Match { Match { rt: Sort::nouveau(graine ^ 0x2f6e_2b1), r: Sort::nouveau(graine), ra: Sort::nouveau(graine ^ 0x5bd1_e995), table, surprise: if table == Table::Filou { Table::Rien } else { table }, gel: vec![], dorees, paquets: [paquet.to_vec(), adv.to_vec()], ruse, muscle, eq: [[None; 6]; 2], v: [0; 2], manche: 0, main: vec![], pris: 0, relance: true } }
    fn tirer(&mut self, i: usize, sauf: &[usize]) -> Vec<usize> { let l: Vec<usize> = self.paquets[i].iter().copied().filter(|id| trouver(&self.eq[i], *id).is_none_or(|k| self.eq[i][k].unwrap().et < ETOILES)).collect(); let (v, n): (Vec<usize>, Vec<usize>) = l.into_iter().partition(|id| sauf.contains(id)); let r = if i == 0 { &mut self.r } else { &mut self.ra }; let mut n = r.melange(n); n.extend(r.melange(v)); n.truncate(MAIN); n }
    /// nouvelle manche : l'adversaire choisit d'abord, à découvert
    pub fn ouvrir(&mut self) -> Vec<Pose> {
        self.manche += 1; if self.table == Table::Filou { let l = MELANGE.into_iter().filter(|x| *x != self.surprise).collect(); self.surprise = self.rt.melange(l)[0]; } self.gel = if self.surprise == Table::Glace { let a = self.rt.rang(3); vec![a, 3 + self.rt.rang(3)] } else { vec![] };
        self.pris = 0; self.relance = true; self.main = self.tirer(0, &[]).into_iter().map(Some).collect(); let mut m = self.tirer(1, &[]); let mut l = vec![]; for _ in 0..CHOIX { let tout: Vec<Option<usize>> = m.iter().copied().map(Some).collect(); let Some(id) = conseil(&self.eq[1], &tout, self.ruse, &mut self.ra) else { break }; l.push(self.poser(1, id, None)); m.retain(|x| *x != id); } if self.ruse > 0.4 && self.surprise != Table::Confiture { ranger(&mut self.eq[1]); } l
    }
    pub fn poser(&mut self, i: usize, id: usize, ou: Option<usize>) -> Pose { let e = &mut self.eq[i]; if let Some(k) = trouver(e, id) { let u = e[k].as_mut().unwrap(); u.et = (u.et + 1).min(ETOILES); return Pose { id, ou: k, etoile: true }; } let ou = ou.filter(|o| e[*o].is_none()).or_else(|| place(e, id)).unwrap(); e[ou] = Some(Posee { id, et: 1, or: if i == 0 { self.dorees[id] } else { 0 } }); Pose { id, ou, etoile: false } }
    pub fn reste(&self) -> usize { (CHOIX - self.pris).min(self.main.iter().flatten().count()) }
    pub fn prendre(&mut self, j: usize, ou: Option<usize>) -> Option<Pose> { let id = self.main.get(j).copied().flatten()?; if self.reste() == 0 { return None; } self.main[j] = None; self.pris += 1; Some(self.poser(0, id, ou)) }
    pub fn relancer(&mut self) -> bool { if !self.relance || self.pris > 0 { return false; } self.relance = false; let l: Vec<usize> = self.main.iter().flatten().copied().collect(); self.main = self.tirer(0, &l).into_iter().map(Some).collect(); true }
    pub fn echanger(&mut self, a: usize, b: usize) -> bool { let e = &mut self.eq[0]; if a == b || e[a].is_none() || self.surprise == Table::Confiture { return false; } e.swap(a, b); true }
    /// auto : l'adresse du joueur automatique qui donne ton coup de pouce ; sans elle, c'est à toi de le faire
    pub fn combat(&mut self, auto: Option<f64>) -> Combat { let g = (self.r.un() * 1e9) as u32; Combat::nouveau(&self.eq, [1., self.muscle], g, self.surprise, &self.gel, [auto, Some(self.ruse).filter(|r| *r > 0.)]) }
    pub fn finir(&mut self, g: usize) -> bool { self.v[g] += 1; self.v[g] >= VICTOIRES }
    pub fn gagnant(&self) -> Option<usize> { self.v.iter().position(|v| *v >= VICTOIRES) }
}
/// force d'un adversaire : elle grandit à chaque revanche ; après des défaites de suite, il se relâche un peu
pub fn muscle(j: usize, battu: u32, defaites: u32) -> f64 { JOUEURS[j].muscle * (1. + REVANCHE * battu as f64) * (1. - AIDE * defaites.min(3) as f64) }
/// la Grande Coupe : trois joueurs déjà battus, tirés au hasard, à battre à la suite
pub fn tirer_coupe(battus: &[usize], r: &mut Sort) -> Vec<usize> { let mut l = r.melange(battus.to_vec()); l.truncate(3); l }
pub fn muscle_coupe(n: usize, gagnees: u32, ratees: u32) -> f64 { COUPE[n] * (1. + COUPES * gagnees.min(10) as f64) * (1. - AIDE * ratees.min(3) as f64) }

/* ── Le joueur automatique : ce que vaut une carte pour cette équipe ── */
pub fn valeur(e: &Equipe, id: usize) -> f64 { let c = &CARTES[id]; let n = e.iter().flatten().count() as f64; if let Some(k) = trouver(e, id) { return if e[k].unwrap().et == 1 { 1.12 + 0.07 * (n - 1.) } else { 1.25 + 0.06 * (n - 1.) }; } let fa = familles(e)[c.fam].0; let dev = e[..3].iter().flatten().count(); let mut v = 1. + match fa { 1 => 0.32, 3 => 0.45, 2 => 0.12, _ => 0. }; v += if c.pl == 0 { match dev { 0 => 0.4, 1 => 0.15, _ => -0.05 } } else if dev > 0 { 0.1 } else { -0.1 }; v }
pub fn conseil(e: &Equipe, main: &[Option<usize>], ruse: f64, r: &mut Sort) -> Option<usize> { let mut b = None; let mut m = -9.; for id in main.iter().flatten() { let v = valeur(e, *id) * ruse + r.un() * (1.05 - ruse) * 1.4; if v > m { m = v; b = Some(*id); } } b }
/// chacun dans sa rangée, tant qu'il y a de la place
pub fn ranger(e: &mut Equipe) { let mut l: Vec<Posee> = e.iter().flatten().copied().collect(); l.sort_by(|a, b| CARTES[b.id].pv.total_cmp(&CARTES[a.id].pv)); *e = [None; 6]; for p in 0..2 { for u in l.iter().filter(|u| CARTES[u.id].pl == p) { let k = place(e, u.id).unwrap(); e[k] = Some(*u); } } }

/* ── Les chamailleries ── */
/// ce qui se passe, pour l'image et le son ; u celui qui agit, v celui qui reçoit (leur rang dans `Combat::u`)
#[derive(Clone, PartialEq, Debug)] pub enum Evt { Touche { u: Option<usize>, v: usize, n: f64, abri: bool, coup: Coup }, Releve { v: usize }, Dodo { v: usize }, Fin { i: usize }, Soin { v: usize, n: f64 }, Abri { v: usize }, Fige { v: usize, s: f64, dodo: bool }, Dore { v: usize }, Pouce { u: usize }, Pouvoir { u: usize, p: Pouvoir, v: Vec<usize> }, Signe { v: usize }, Miettes, Piment, Noisette { v: usize, d: f64 }, Tourne, Frappe { u: usize, v: usize, tir: Option<&'static str>, d: f64 }, Force { v: usize } }
/// comment le coup est donné : de loin, par un pouvoir, très fort, en se piquant
#[derive(Clone, Copy, PartialEq, Debug)] pub struct Coup { pub tir: bool, pub p: bool, pub gros: bool, pub pique: bool }
pub const COUP: Coup = Coup { tir: false, p: false, gros: false, pique: false }; pub const FORT: Coup = Coup { p: true, ..COUP };
#[derive(Clone, Debug)] pub struct Combattant { pub i: usize, pub ou: usize, pub col: usize, pub der: bool, pub id: usize, pub et: usize, pub pv: f64, pub max: f64, pub f: f64, pub f0: f64, pub o: Option<Doree>, pub or: usize, pub vit: f64, pub soigne: f64, pub k: f64, pub kp: f64, pub t: f64, pub charge: u32, pub abri: f64, pub fige: f64, pub lent: f64, pub lent_k: f64, pub elan: f64, pub elan_k: f64, pub vies: u32, figes: i32, pub ko: bool, pub occupe: f64 }
impl Combattant { pub fn c(&self) -> &'static Carte { &CARTES[self.id] } }
type Suite = Box<dyn FnOnce(&mut Combat)>;
pub struct Combat { pub table: Table, pub gel: Vec<usize>, ruses: [Option<f64>; 2], pub pouce: [u32; 2], pub feu: f64, tic: u32, debut: bool, rp: Sort, moment: [f64; 2], signe: [Option<(usize, f64)>; 2], r: Sort, pub t: f64, pub ev: Vec<Evt>, file: Vec<(f64, Suite)>, pub fini: bool, pub gagnant: usize, pub u: Vec<Combattant>, pub fam: [[(usize, usize); 4]; 2], repos: f64 }
fn rond(x: f64) -> f64 { (x + 0.5).floor() }
impl Combat {
    pub fn nouveau(eqs: &[Equipe; 2], muscles: [f64; 2], graine: u32, table: Table, gel: &[usize], ruses: [Option<f64>; 2]) -> Combat {
        let mut rp = Sort::nouveau(graine ^ 0x007a_31c5); let moment = [2.5 + rp.un() * 5., 2.5 + rp.un() * 5.]; let mut r = Sort::nouveau(graine); let fam = [familles(&eqs[0]), familles(&eqs[1])]; let mut u = vec![];
        for (i, e) in eqs.iter().enumerate() { let b = |f: usize| match fam[i][f].1 { 0 => 0., k => BONUS[f][k - 1] }; for (ou, e) in e.iter().enumerate() { let Some(e) = e else { continue }; let c = &CARTES[e.id]; let (s, m) = (e.et - 1, muscles[i]); let pv = rond(c.pv * PV[s] * m * (1. + b(FORET))); let o = (e.or > 0).then(|| doree(e.id, e.or)); u.push(Combattant { i, ou, col: ou % 3, der: ou > 2, id: e.id, et: e.et, pv, max: pv, f: c.f * F[s] * m * (1. + b(SOLEIL)), f0: c.f * F[s] * m, o, or: e.or, vit: (1. + b(FERME)) * if gel.contains(&ou) { GLACE } else { 1. }, soigne: b(EAU), k: POUV[s], kp: POUV[s] * m, t: c.cad * (0.55 + 0.4 * r.un()), charge: 0, abri: 0., fige: 0., lent: 0., lent_k: 0., elan: 0., elan_k: 0., vies: if c.p == Pouvoir::Vies { o.and_then(|o| o.vies).unwrap_or(1) } else { 0 }, figes: 0, ko: false, occupe: 0. }); } }
        let mut c = Combat { table, gel: gel.to_vec(), ruses, pouce: [1; 2], feu: 1., tic: 0, debut: true, rp, moment, signe: [None; 2], r, t: 0., ev: vec![], file: vec![], fini: false, gagnant: 0, u, fam, repos: 0. };
        if table == Table::Dodo { for n in 0..c.u.len() { if c.u[n].ou != 1 { c.u[n].fige = DODO; c.dire(Evt::Fige { v: n, s: DODO, dodo: true }); } } } c
    }
    pub fn camp(&self, i: usize) -> Vec<usize> { (0..self.u.len()).filter(|n| self.u[*n].i == i && !self.u[*n].ko).collect() }
    /// qui viser : la rangée de devant d'abord, le plus en face ; la girafe préfère le fond
    pub fn cible(&self, u: usize) -> Option<usize> { let a = &self.u[u]; let fond = a.c().p == Pouvoir::Loin; let mut b = None; let mut m = 1e9; for (n, v) in self.u.iter().enumerate() { if v.i != a.i && !v.ko { let d = v.col.abs_diff(a.col) as f64 + if v.der == fond { 0. } else { 10. } + (v.col as f64 - 1.) * 0.01; if d < m { m = d; b = Some(n); } } } b }
    /// plus ça dure, plus les coups comptent et moins on se repose : une chamaillerie finit toujours
    pub fn usure(&self) -> f64 { let x = (self.t - FATIGUE).max(0.); x * 0.12 + x * x * 0.02 }
    pub fn dire(&mut self, e: Evt) { self.ev.push(e); }
    pub fn apres(&mut self, d: f64, f: impl FnOnce(&mut Combat) + 'static) { let t = self.t + d; let k = self.file.partition_point(|x| x.0 <= t); self.file.insert(k, (t, Box::new(f))); }
    pub fn touche(&mut self, u: Option<usize>, v: usize, n: f64, o: Coup) {
        if self.u[v].ko || self.fini { return; } let n = n * ((1. + self.usure()) * self.feu); let mut p = n; let b = &mut self.u[v]; let a = b.abri.min(p); b.abri -= a; p -= a; b.pv -= p; self.dire(Evt::Touche { u, v, n: rond(n), abri: a > 0. && p <= 0., coup: o });
        if let Some(u) = u.filter(|u| !o.pique && !self.u[*u].ko) { let b = &self.u[v]; if b.c().p == Pouvoir::Epines && (self.u[u].c().tir.is_none() || b.o.is_some_and(|o| o.loin)) { let n = b.f * b.c().k[0] * 1.6; self.touche(Some(v), u, n, Coup { pique: true, ..COUP }); } }
        if self.u[v].pv <= 0. { let b = &mut self.u[v]; if b.vies > 0 { b.vies -= 1; b.pv = rond(b.max * (b.c().k[0] * (0.85 + 0.15 * b.et as f64)).min(0.9)); self.dire(Evt::Releve { v }); self.plus(v, Quand::Releve, None, &[]); return; } b.pv = 0.; b.ko = true; let i = b.i; self.dire(Evt::Dodo { v }); self.plus(v, Quand::Dodo, None, &[]); if self.camp(i).is_empty() { self.fini = true; self.gagnant = 1 - i; self.file.clear(); self.dire(Evt::Fin { i: 1 - i }); } }
    }
    pub fn soin(&mut self, v: usize, n: f64) { if self.u[v].ko || self.fini { return; } let n = n / (1. + self.usure()); let b = &mut self.u[v]; let a = (b.max - b.pv).min(n); b.pv += a; self.dire(Evt::Soin { v, n: rond(n) }); }
    pub fn protege(&mut self, v: usize, n: f64) { if self.u[v].ko || self.fini { return; } let n = n / (1. + self.usure()); let b = &mut self.u[v]; b.abri = b.max.min(b.abri + n); self.dire(Evt::Abri { v }); }
    pub fn figer(&mut self, v: usize, s: f64) { if self.u[v].ko || self.fini { return; } let s = s * (0.75f64.powi(self.u[v].figes) / (1. + self.usure())); let b = &mut self.u[v]; b.figes += 1; b.fige = b.fige.max(s); self.dire(Evt::Fige { v, s, dodo: false }); }
    /// le pouvoir en plus d'une carte dorée
    fn plus(&mut self, u: usize, quand: Quand, v: Option<usize>, l: &[usize]) { if self.u[u].o.is_none_or(|o| o.quand != Some(quand)) { return; } if let Some(v) = v.or_else(|| self.cible(u)) { self.effet(u, v, l); self.dire(Evt::Dore { v: u }); } }
    /// le coup de pouce : une fois par manche, une figurine se réveille et lance son pouvoir tout de suite
    pub fn donner(&mut self, n: usize) -> bool { if self.fini || self.u.get(n).is_none_or(|u| u.ko || self.pouce[u.i] == 0) { return false; } let u = &mut self.u[n]; u.fige = 0.; u.lent = 0.; self.pouce[u.i] -= 1; self.dire(Evt::Pouce { u: n }); let v = self.cible(n); self.lancer(n, v); true }
    fn lancer(&mut self, u: usize, v: Option<usize>) { let Some(v) = v else { return }; self.u[u].occupe = 0.55; let k = self.u[u].o.and_then(|o| o.k).unwrap_or(self.u[u].c().k); let l = self.pouvoir(u, v, k); self.dire(Evt::Pouvoir { u, p: self.u[u].c().p, v: l.clone() }); self.plus(u, Quand::Pouvoir, Some(v), &l); }
    /// les coups de pouce des joueurs automatiques : un signe, puis le pouvoir
    fn aider(&mut self, i: usize) { let Some(ruse) = self.ruses[i] else { return }; if self.pouce[i] == 0 || self.t < self.moment[i] { return; } if let Some((n, t)) = self.signe[i].filter(|s| !self.u[s.0].ko) { if self.t >= t { self.donner(n); } return; } let n = self.conseil_pouce(i, ruse); self.signe[i] = Some((n, self.t + SIGNE)); self.dire(Evt::Signe { v: n }); }
    /// la surprise de la table, la même pour les deux camps
    fn surprendre(&mut self) {
        let t = self.t; match self.table {
            Table::Miettes => if t >= MIETTES[0] && self.tic == 0 { self.tic = 1; self.dire(Evt::Miettes); for u in 0..self.u.len() { let n = self.u[u].max * MIETTES[1]; self.soin(u, n); } }, Table::Piment => if t >= PIMENT[0] && self.tic == 0 { self.tic = 1; self.feu = PIMENT[1]; self.dire(Evt::Piment); },
            Table::Noisettes => if t >= NOISETTES[0] + NOISETTES[1] * self.tic as f64 { self.tic += 1; for i in 0..2 { let m = self.camp(i).into_iter().filter(|n| self.u[*n].col == 1).min_by_key(|n| self.u[*n].der); if let Some(m) = m { self.dire(Evt::Noisette { v: m, d: 0.7 }); self.apres(0.7, move |c| { let n = c.u[m].max * NOISETTES[2]; c.touche(None, m, n, FORT); }); } } },
            Table::Manege => if t >= MANEGE * (self.tic + 1) as f64 { self.tic += 1; for u in &mut self.u { u.ou = TOURNE[u.ou]; u.col = u.ou % 3; u.der = u.ou > 2; } self.dire(Evt::Tourne); }, _ => {}
        }
    }
    pub fn pas(&mut self) {
        let dt = PAS; if self.fini { return; } self.t += dt; if self.debut { self.debut = false; for u in 0..self.u.len() { self.plus(u, Quand::Debut, None, &[]); } } self.surprendre(); self.aider(0); self.aider(1); while self.file.first().is_some_and(|f| f.0 <= self.t) { let f = self.file.remove(0).1; f(self); if self.fini { return; } }
        self.repos += dt; if self.repos >= 1. { self.repos -= 1.; let us = 1. + self.usure(); for u in &mut self.u { if !u.ko && u.soigne > 0. && u.pv < u.max { u.pv = u.max.min(u.pv + u.max * u.soigne / us); } } }
        for n in 0..self.u.len() { let u = &mut self.u[n]; if u.ko { continue; } if u.fige > 0. { u.fige -= dt; continue; } if u.lent > 0. { u.lent -= dt; } if u.elan > 0. { u.elan -= dt; } if u.occupe > 0. { u.occupe -= dt; continue; } u.t -= dt * u.vit * if u.elan > 0. { 1. + u.elan_k } else { 1. } * if u.lent > 0. { 1. - u.lent_k } else { 1. }; if u.t <= 0. { self.agir(n); } }
    }
    fn agir(&mut self, u: usize) { let Some(v) = self.cible(u) else { return }; let a = &mut self.u[u]; let c = a.c(); a.t += c.cad; if c.n > 0 && a.charge >= c.n { a.charge = 0; self.lancer(u, Some(v)); return; } a.charge += 1; let d = if c.tir.is_some() { TIR } else { CONTACT }; a.occupe = d; self.dire(Evt::Frappe { u, v, tir: c.tir, d }); self.apres(d, move |x| { let n = x.u[u].f; x.touche(Some(u), v, n, Coup { tir: c.tir.is_some(), ..COUP }); if !x.fini { x.plus(u, Quand::Coup, Some(v), &[]); } }); }
    /// à qui donner son coup de pouce : un malin aide celui dont le pouvoir tombe le mieux, les autres au hasard
    pub fn conseil_pouce(&mut self, i: usize, ruse: f64) -> usize { let l = self.camp(i); let las = 1. - l.iter().map(|n| self.u[*n].pv / self.u[*n].max).fold(f64::INFINITY, f64::min); let mut b = l[0]; let mut m = -9.; for n in l { let u = &self.u[n]; let c = u.c(); let v = match c.role { Role::Attaque => 1.3, Role::Defense => 0.5 + las, Role::Soutien => las * 3.2, Role::Blocage => 1.5 } * u.k + if u.fige > 0.5 { 0.6 } else { 0. } - if c.n > 0 && u.charge >= c.n { 0.5 } else { 0. }; let w = v * ruse + self.rp.un() * (1.1 - ruse) * 3.; if w > m { m = w; b = n; } } b }
    fn plus_fatigue(&self, i: usize) -> usize { let p = |n: usize| self.u[n].pv / self.u[n].max; self.camp(i).into_iter().reduce(|a, b| if p(b) < p(a) { b } else { a }).unwrap() }
    fn costaud(&self, i: usize) -> usize { let p = |n: usize| self.u[n].f / self.u[n].c().cad; self.camp(i).into_iter().reduce(|a, b| if p(b) > p(a) { b } else { a }).unwrap() }
    pub fn devant(&self, i: usize) -> Vec<usize> { let l = self.camp(i); let d: Vec<usize> = l.iter().copied().filter(|n| !self.u[*n].der).collect(); if d.is_empty() { l } else { d } }
    /// tape, avec la force qu'elle aura à ce moment-là
    fn cogne(&mut self, d: f64, u: usize, w: usize, k: f64, o: Coup) { self.apres(d, move |c| { let n = c.u[u].f * k; c.touche(Some(u), w, n, o); }); }
    /// chaque pouvoir rend la liste de ceux qu'il touche, pour la mise en scène. Épines, loin et vies n'agissent ici que sur un coup de pouce : leur force de tous les jours est ailleurs
    fn pouvoir(&mut self, u: usize, v: usize, k: [f64; 3]) -> Vec<usize> {
        use Pouvoir::*; let (moi, toi) = (self.u[u].i, self.u[v].i); let et = self.u[u].et as f64; let kp = self.u[u].kp; let long = 0.8 + 0.2 * et;
        match self.u[u].c().p {
            Epines => { let l = self.devant(toi); for (j, w) in l.iter().enumerate() { self.cogne(0.35 + j as f64 * 0.08, u, *w, 1.7, FORT); } l }
            Loin => { let t = self.camp(toi); let d: Vec<usize> = t.iter().copied().filter(|w| self.u[*w].der).collect(); let l = if d.is_empty() { t } else { d }; for (j, w) in l.iter().enumerate() { self.cogne(0.42 + j as f64 * 0.08, u, *w, 1.6, FORT); } l }
            Vies => { self.u[u].vies = self.u[u].vies.max(1); self.cogne(0.42, u, v, 2.2, FORT); vec![v] }
            Pluie => { let l = self.devant(toi); for (j, w) in l.iter().enumerate() { self.cogne(0.45 + j as f64 * 0.1, u, *w, k[0], FORT); } l }
            Rebond => { let mut l = vec![v]; let a = self.camp(toi).into_iter().filter(|w| *w != v).collect(); l.extend(self.r.melange(a)); l.truncate(k[1] as usize); for (j, w) in l.iter().enumerate() { self.cogne(0.3 + j as f64 * 0.22, u, *w, k[0], FORT); } l }
            Soin => { let w = self.plus_fatigue(moi); self.apres(0.4, move |c| c.soin(w, k[0] * kp)); vec![w] }
            Serie => { for j in 0..k[1] as usize { self.apres(0.2 + j as f64 * 0.15, move |c| { let w = if c.u[v].ko { c.cible(u).unwrap_or(v) } else { v }; let n = c.u[u].f * k[0]; c.touche(Some(u), w, n, FORT); }); } vec![v] }
            Peau => { self.apres(0.42, move |c| { let n = c.u[u].f * k[0]; c.touche(Some(u), v, n, FORT); c.figer(v, k[1]); }); vec![v] }
            Chipe => { let w = self.costaud(toi); self.apres(0.42, move |c| { let n = c.u[w].f * k[0]; c.u[w].f -= n; let a = &mut c.u[u]; a.f += n.min(a.f * 0.8); let n = a.f; c.touche(Some(u), w, n, FORT); c.dire(Evt::Force { v: u }); }); vec![w] }
            Carapace => { self.apres(0.25, move |c| c.protege(u, k[0] * kp)); vec![u] }
            Ruse => { let w = self.plus_fatigue(toi); self.cogne(0.4, u, w, k[0], FORT); vec![w] }
            Gouter => { self.apres(0.4, move |c| c.soin(u, k[0] * kp)); vec![u] }
            Barrage => { let l = self.devant(moi); let m = l.clone(); self.apres(0.35, move |c| for w in m { c.protege(w, k[0] * kp); }); l }
            Bond => { self.cogne(0.5, u, v, k[0], Coup { gros: true, ..FORT }); vec![v] }
            Berce => { self.apres(0.4, move |c| { let n = c.u[u].f; c.touche(Some(u), v, n, FORT); c.figer(v, k[0] * long); }); vec![v] }
            Vague => { let l: Vec<usize> = self.camp(toi).into_iter().filter(|w| self.u[*w].col == self.u[v].col).collect(); for w in &l { let d = 0.4 + if self.u[*w].der { 0.15 } else { 0. }; self.cogne(d, u, *w, k[0], FORT); } l }
            Hou => { let w = self.costaud(toi); self.apres(0.4, move |c| { let n = c.u[u].f; c.touche(Some(u), w, n, FORT); c.figer(w, k[0] * long); }); vec![w] }
            Glisse => { let l = self.devant(toi); for (j, w) in l.iter().copied().enumerate() { self.apres(0.35 + j as f64 * 0.08, move |c| { let n = c.u[u].f * k[0]; c.touche(Some(u), w, n, FORT); c.u[w].lent = k[2]; c.u[w].lent_k = k[1]; }); } l }
            Calin => { self.apres(0.45, move |c| { let n = c.u[u].f * k[0]; c.touche(Some(u), v, n, Coup { gros: true, ..FORT }); c.figer(v, k[1]); }); vec![v] }
            Danse => { let l = self.camp(moi); let m = l.clone(); self.apres(0.35, move |c| for w in m { c.u[w].elan = k[1]; c.u[w].elan_k = k[0] * (0.75 + 0.25 * et); }); l }
            Lait => { let l = self.camp(moi); let m = l.clone(); self.apres(0.4, move |c| for w in m { c.soin(w, k[0] * kp); }); l }
            Sieste => { self.apres(0.5, move |c| { let a = &mut c.u[u]; a.f += a.f0 * k[0]; c.soin(u, k[1] * kp); c.dire(Evt::Force { v: u }); }); vec![u] }
            Abri => { let l = self.camp(moi); let m = l.clone(); self.apres(0.35, move |c| for w in m { c.protege(w, k[0] * kp); }); l }
            Trompe => { let l = self.devant(toi); for (j, w) in l.iter().copied().enumerate() { self.apres(0.4 + j as f64 * 0.07, move |c| { let n = c.u[u].f * k[0]; c.touche(Some(u), w, n, FORT); c.figer(w, k[1]); }); } l }
        }
    }
}
/// un paquet que le robot compose avec ce qu'il possède : pour les essais et le bouton « Idée »
pub fn composer(cartes: &[usize], r: &mut Sort) -> Vec<usize> { let mut b = vec![]; let mut m = -1.; for _ in 0..60 { let mut p = r.melange(cartes.to_vec()); p.truncate(PAQUET); let mut n = [0; 4]; let mut av = 0f64; for id in &p { n[CARTES[*id].fam] += 1; av += (CARTES[*id].pl == 0) as u8 as f64; } let s = n.iter().map(|k| match k { 0 | 1 => 0., 2 | 3 => 2., _ => 5. }).sum::<f64>() - (av - 3.).abs() * 1.5 + r.un(); if s > m { m = s; b = p; } } b }
#[cfg(test)] mod essais { use super::*;
    /// le même match, à graine égale, que la version JavaScript dont ces règles viennent : `reference.txt` garde l'empreinte de 300 matchs (événements, forces et énergies au bit près)
    #[test] fn comme_en_javascript() {
        const T: [Table; 10] = [Table::Rien, Table::Miettes, Table::Noisettes, Table::Manege, Table::Confiture, Table::Glace, Table::Cachette, Table::Dodo, Table::Piment, Table::Filou]; let tout: Vec<usize> = (0..24).collect(); let mut faux = vec![];
        for (g, l) in (1u32..).zip(include_str!("reference.txt").lines()) {
            let mut h = 2166136261u32; let mut met = |x: f64| for b in x.to_be_bytes() { h = (h ^ b as u32).wrapping_mul(16777619); }; let mut q = Sort::nouveau(g * 77); let (a, b) = (composer(&tout, &mut q), composer(&tout, &mut q)); let mut or = [0; 24]; if g % 3 > 0 { for (i, o) in or.iter_mut().enumerate() { *o = (i * 7 + g as usize) % 3; } }
            let mut m = Match::nouveau(&a, &b, [0., 0.3, 0.6, 1.][g as usize % 4], 0.8 + (g % 5) as f64 * 0.1, g * 1234567, T[g as usize % 10], or); let mut ra = Sort::nouveau(g + 1); let mut n = 0;
            while m.gagnant().is_none() {
                m.ouvrir(); if g % 7 == 0 { m.relancer(); } while m.reste() > 0 { let id = conseil(&m.eq[0], &m.main, 0.7, &mut ra); let j = m.main.iter().position(|x| *x == id).unwrap(); m.prendre(j, None); } if g % 2 > 0 && m.surprise != Table::Confiture { ranger(&mut m.eq[0]); }
                let mut c = m.combat(if g % 5 > 0 { Some(0.7) } else { None }); while !c.fini { c.pas(); } n += c.ev.len(); let o = |u: Option<usize>| u.map_or(-1., |u| u as f64);
                for e in &c.ev { let (q, v, u, x) = match e { Evt::Touche { u, v, n, .. } => (0, o(Some(*v)), o(*u), *n), Evt::Releve { v } => (1, o(Some(*v)), -1., 0.), Evt::Dodo { v } => (2, o(Some(*v)), -1., 0.), Evt::Fin { i } => (3, *i as f64, -1., 0.), Evt::Soin { v, n } => (4, o(Some(*v)), -1., *n), Evt::Abri { v } => (5, o(Some(*v)), -1., 0.), Evt::Fige { v, s, .. } => (6, o(Some(*v)), -1., *s), Evt::Dore { v } => (7, o(Some(*v)), -1., 0.), Evt::Pouce { u } => (8, -1., o(Some(*u)), 0.), Evt::Pouvoir { u, .. } => (9, -1., o(Some(*u)), 0.), Evt::Signe { v } => (10, o(Some(*v)), -1., 0.), Evt::Miettes => (11, -1., -1., 0.), Evt::Piment => (12, -1., -1., 0.), Evt::Noisette { v, .. } => (13, o(Some(*v)), -1., 0.), Evt::Tourne => (14, -1., -1., 0.), Evt::Frappe { u, v, .. } => (15, o(Some(*v)), o(Some(*u)), 0.), Evt::Force { v } => (16, o(Some(*v)), -1., 0.) }; met(q as f64); met(v); met(u); met(x); }
                for u in &c.u { met(u.pv); met(u.f); } met(c.t); m.finir(c.gagnant);
            }
            if l != format!("{h} {n}") { faux.push((g, l.to_string(), n)); }
        }
        assert!(faux.is_empty(), "{} matchs sur 300 diffèrent : {:?}", faux.len(), &faux[..faux.len().min(12)]);
    }
}
