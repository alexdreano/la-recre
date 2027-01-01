//! Les règles de Couic, sans aucun affichage : le tofu glisse, le cuisinier annonce ses coups par des lignes, puis frappe. Ce qui se passe est raconté dans `evts`.
use libm::{hypot, pow}; use vivant::*;
/* ── Réglages faciles à retoucher ── */
/// demi-largeur jouable de la planche
pub const BORD: f64 = 5.35;
/// le couteau, le tofu, le bord de la planche
pub const ZK: f64 = -4.6; pub const ZT: f64 = 4.; pub const ZE: f64 = 6.3;
/// en dessous de cette largeur, le tofu est fini
pub const MINCE: f64 = 0.42; pub const LARGEUR: f64 = 1.6;
pub fn vitesse(t: f64) -> f64 { 1.12 + t.min(40.) * 0.024 + (t - 40.).max(0.) * 0.013 }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Coup { Un, Deux, Biais, Trio, Rafale, Mur }
use Coup::*;
/// à partir de quand, quels coups, deux couteaux ou non
pub const PALIERS: [(f64, &[Coup], bool); 7] = [(0., &[Un], false), (5., &[Un, Deux, Deux], false), (11., &[Biais, Biais, Deux, Un], false), (18., &[Trio, Biais, Deux, Trio], false), (28., &[Rafale, Trio, Biais, Deux], true), (40., &[Mur, Rafale, Trio, Biais, Deux], true), (58., &[Mur, Rafale, Mur, Trio, Rafale], true)];
fn dedans(x: f64) -> f64 { borne(x, -BORD + 0.35, BORD - 0.35) }

/// une ligne de couteau : elle s'annonce (`annonce`, de 0 à 1), le couteau tombe, et la coupe file du cuisinier vers le bord
#[derive(Clone, Debug)] pub struct Ligne { pub id: u32, pub x0: f64, pub z0: f64, pub x1: f64, pub z1: f64, pub annonce: f64, pub tombee: bool, /// la coupe avance encore
    pub vive: bool, pub p: f64, v: f64, /// ce qui reste de sa trace, quand elle est passée
    pub f: f64, age: f64, pres: f64, touche: bool, comptee: bool }
impl Ligne {
    pub fn a(&self, z: f64) -> f64 { self.x0 + (self.x1 - self.x0) * (z - self.z0) / (self.z1 - self.z0) } pub fn long(&self) -> f64 { hypot(self.x1 - self.x0, self.z1 - self.z0) }
    /// jusqu'où elle est dessinée, et sa force
    pub fn trace(&self) -> (f64, f64) { if self.vive { (self.p.min(1.02), 1.) } else { (1.02, self.f.max(0.)) } }
}
/// ce que le cuisinier prépare : `cote` 0 bras droit, 1 bras gauche
#[derive(Clone, Debug)] pub struct Acte { pub t: f64, pub duree: f64, pub gros: bool, pub cote: usize, pub tx: f64, pub lignes: Vec<Ligne> }
#[derive(Clone, Copy, Debug)] struct Prevu { duree: f64, gros: bool, coup: Coup, rang: usize, sens: f64 }
#[derive(Clone, Copy, Debug)] pub enum Evt { Palier(usize), Leve(f64, bool), Frappe { gros: bool, cote: usize, duree: f64, combien: usize }, Entaille([f64; 4]),
    /// où (monde), le morceau tombé : milieu, largeur, côté
    Coupe { x: f64, milieu: f64, l: f64, sens: f64 }, Poil(u32), Passee(f64), Meurt }
pub struct Partie { pub t: f64, pub x: f64, pub v: f64, pub palier: Option<usize>, pub gauche: f64, pub droite: f64, pub acte: Option<Acte>, pub lignes: Vec<Ligne>, file: Vec<Prevu>, attente: f64, pub cote: usize, pub sauf: f64, pub serie: u32, pub poils: u32, pub coupes: u32, pub danger: bool, pub evts: Vec<Evt>, de: De, n: u32 }
impl Partie {
    pub fn nouvelle(graine: u64) -> Partie { Partie { t: 0., x: 0., v: 0., palier: None, gauche: -LARGEUR / 2., droite: LARGEUR / 2., acte: None, lignes: vec![], file: vec![], attente: 1.1, cote: 0, sauf: 0., serie: 0, poils: 0, coupes: 0, danger: false, evts: vec![], de: De::nouveau(graine), n: 0 } }
    pub fn largeur(&self) -> f64 { self.droite - self.gauche } pub fn grammes(&self) -> f64 { (self.largeur() / LARGEUR * 40.).round().max(0.) * 10. } pub fn deux(&self) -> bool { self.palier.is_some_and(|p| PALIERS[p].2) } pub fn finie(&self) -> bool { self.largeur() < MINCE }
    /// `sens` : −1 à gauche, 1 à droite
    pub fn avance(&mut self, dt: f64, sens: f64) {
        self.t += dt; let avant = self.palier; while let Some(p) = PALIERS.get(self.palier.map_or(0, |p| p + 1)) { if self.t < p.0 { break; } self.palier = Some(self.palier.map_or(0, |p| p + 1)); } if self.palier != avant { self.evts.push(Evt::Palier(self.palier.unwrap())); }
        self.v += (sens * 9.6 - self.v) * amorti(dt, if sens != 0. { 14. } else { 11. }); self.x += self.v * dt; let lim = BORD - self.largeur() / 2. + 0.3; if self.x.abs() > lim { self.x = self.x.signum() * lim; self.v *= -0.25; } self.sauf -= dt;
        if let Some(a) = &mut self.acte { a.t += dt; let k = (a.t / a.duree).min(1.); for l in &mut a.lignes { l.annonce = k; l.age += dt; } if k >= 1. { self.frapper(); } } else { self.attente -= dt; if self.attente <= 0. { self.prevoir(); } }
        self.filer(dt);
    }
    /* ── Le cuisinier : approche, levée, frappe ── */
    fn vise(&mut self) -> f64 { let (a, b) = (self.de.un(), self.de.entre(-0.35, 0.35)); dedans(self.x + self.v * 0.16 * a + b) }
    fn prevoir(&mut self) {
        let l = PALIERS[self.palier.unwrap_or(0)].1; let coup = l[((self.de.un() * l.len() as f64) as usize).min(l.len() - 1)]; let w = 0.8 / vitesse(self.t); let p = |duree: f64, rang: usize| Prevu { duree, gros: coup == Mur, coup, rang, sens: 0. };
        self.file = match coup { Un | Biais => vec![p(w, 0)], Deux => vec![p(w, 0), p(w * 0.62, 1)], Trio => vec![p(w * 1.12, 0)], Mur => vec![p(w * 1.5, 0)], Rafale => { let sens = if self.x > 0. { -1. } else { 1. }; (0..5).map(|i| Prevu { sens, ..p(if i > 0 { w * 0.36 } else { w }, i) }).collect() } }; self.file.reverse(); self.suivre();
    }
    /// les lignes d'un coup : x au départ, x à la hauteur du tofu
    fn tracer(&mut self, q: Prevu) -> Vec<(f64, f64)> { match q.coup {
        Un | Deux => { let a = self.vise(); vec![(a, a)] }
        Biais => { let a = self.vise(); let s = if self.de.un() < 0.5 { -1. } else { 1. } * self.de.entre(2.5, 5.5); vec![(dedans(a + s), dedans(a))] }
        Trio => { let a = self.vise(); let g = self.de.entre(2.3, 2.9); [-1., 0., 1.].iter().map(|i| (dedans(a * 0.6), a + i * g)).filter(|l| l.1.abs() < 6.2).collect() }
        Rafale => { let a = if q.rang == 4 { self.vise() } else { dedans(q.sens * (-4.6 + q.rang as f64 * 2.1) + self.de.entre(-0.3, 0.3)) }; vec![(a, a)] }
        Mur => { let trou = dedans(self.x + if self.de.un() < 0.5 { -1. } else { 1. } * self.de.entre(1.6, 3.4)); (0..=7).map(|i| -5.6 + i as f64 * 1.6).filter(|x| (x - trou).abs() > 1.25).map(|x| (x * 0.55, x)).collect() }
    } }
    fn suivre(&mut self) {
        let Some(q) = self.file.pop() else { self.acte = None; self.attente = 0.62 / pow(vitesse(self.t), 1.5); return }; let l = self.tracer(q); self.cote = if self.deux() { 1 - self.cote } else { 0 }; let k = l.iter().map(|l| l.0).sum::<f64>() / l.len() as f64;
        let lignes = l.iter().map(|&(x0, x1)| { self.n += 1; Ligne { id: self.n, x0, z0: ZK, x1: x0 + (x1 - x0) * (ZE - ZK) / (ZT - ZK), z1: ZE, annonce: 0., tombee: false, vive: false, p: 0., v: 0., f: 0., age: 0., pres: 9., touche: false, comptee: false } }).collect();
        self.acte = Some(Acte { t: 0., duree: q.duree, gros: q.gros, cote: self.cote, tx: k - if self.cote == 1 { -1.77 } else { 1.77 }, lignes }); self.evts.push(Evt::Leve(q.duree, q.gros));
    }
    fn frapper(&mut self) {
        let a = self.acte.take().unwrap(); let duree = 1.2 / vitesse(self.t); self.evts.push(Evt::Frappe { gros: a.gros, cote: a.cote, duree, combien: a.lignes.len() });
        for mut l in a.lignes { l.tombee = true; l.vive = true; l.v = 1. / duree / ((ZT - ZK) / (ZE - ZK)); self.evts.push(Evt::Entaille([l.x0, l.z0, l.x1, l.z1])); self.lignes.push(l); } self.suivre();
    }
    /* ── Les coupes filent sur la planche ── */
    fn filer(&mut self, dt: f64) {
        self.danger = false; let hw = self.largeur() / 2.; let mut l = std::mem::take(&mut self.lignes);
        for s in &mut l {
            if !s.vive { s.f -= dt * 1.6; continue; } s.p += s.v * dt; s.age += dt; let z = ZK + (ZE - ZK) * s.p; if z < ZT && z > -3. && (s.a(ZT) - self.x).abs() < hw + 0.5 { self.danger = true; }
            if z > ZT - 0.6 && z < ZT + 0.5 { let lx = s.a(z) - self.x; s.pres = s.pres.min(lx.abs() - hw); if lx.abs() < hw - 0.015 && self.sauf <= 0. { s.pres = 9.; s.touche = true; self.couper(lx); if self.finie() { self.lignes = l; self.acte = None; self.evts.push(Evt::Meurt); return; } } }
            else if z >= ZT + 0.5 && !s.comptee { s.comptee = true; if !s.touche && s.pres < 0.17 && self.sauf <= 0. { self.poils += 1; self.serie += 1; self.evts.push(Evt::Poil(self.serie)); } }
            if s.p >= 1. { s.vive = false; s.f = 1.; self.evts.push(Evt::Passee(s.x1)); }
        }
        l.retain(|s| s.vive || s.f > 0.); self.lignes = l;
    }
    /// coupe à cette distance du milieu ; le plus grand morceau reste
    fn couper(&mut self, lx: f64) {
        let (c, w, vieux) = ((self.gauche + self.droite) / 2., self.largeur(), self.x); let x = borne(lx, -w / 2. + 0.14, w / 2. - 0.14); let (l, milieu, sens) = if x > 0. { self.droite = c + x; (w / 2. - x, (x + w / 2.) / 2., 1.) } else { self.gauche = c + x; (x + w / 2., (x - w / 2.) / 2., -1.) };
        self.x += (self.gauche + self.droite) / 2. - c; self.coupes += 1; self.serie = 0; self.sauf = 0.9; self.evts.push(Evt::Coupe { x: vieux + lx, milieu: vieux + milieu, l, sens });
    }
    /// à la fin, les lignes s'effacent
    pub fn effacer(&mut self, dt: f64) { for s in &mut self.lignes { s.f = if s.vive { 1. } else { s.f } - dt * 1.6; s.vive = false; } self.lignes.retain(|s| s.f > 0.); }
    /* ── Un robot : `adresse` de 0 (ne bouge pas) à 1 ── */
    /// il voit une ligne d'autant plus tard qu'il est maladroit, va à la place libre la plus proche, et ne passe pas devant une coupe qui arrive
    pub fn robot(&self, adresse: f64) -> f64 {
        if adresse <= 0. { return 0.; } let retard = 0.08 + (1. - adresse) * 0.9; let hw = self.largeur() / 2.; let mut l = vec![]; let (mut g, mut d) = (-BORD + hw - 0.25, BORD - hw + 0.25);
        for s in &self.lignes { let z = ZK + (ZE - ZK) * s.p; if !s.vive || z >= ZT + 0.5 || s.age < retard { continue; } let c = s.a(ZT); l.push(c); if z > ZT - 2.6 && (c - self.x).abs() > hw { if c < self.x { g = g.max(c + hw + 0.05); } else { d = d.min(c - hw - 0.05); } } } if let Some(a) = &self.acte { l.extend(a.lignes.iter().filter(|s| s.age >= retard).map(|s| s.a(ZT))); }
        let libre = |x: f64| l.iter().map(|c| (c - x).abs() - hw - 0.16).fold(9f64, f64::min); let ici = self.x + self.v / 11.; if libre(ici) > 0. { return 0.; } let places = || (0..=80).map(|i| mel(g, d.max(g), i as f64 / 80.)); let but = places().filter(|x| libre(*x) > 0.03).min_by(|a, b| (a - self.x).abs().total_cmp(&(b - self.x).abs())).unwrap_or_else(|| places().max_by(|a, b| libre(*a).total_cmp(&libre(*b))).unwrap()); if (but - ici).abs() < 0.06 { 0. } else { (but - ici).signum() }
    }
}
#[cfg(test)] mod essais { use super::*;
    fn jouer(graine: u64, adresse: f64) -> Partie { let mut p = Partie::nouvelle(graine); while !p.finie() && p.t < 300. { let s = p.robot(adresse); p.avance(1. / 60., s); assert!(p.x.abs() <= BORD + 0.3 && p.largeur() <= LARGEUR + 1e-9); if !p.finie() { p.evts.clear(); } } p }
    /// l'adresse paie, et personne ne tient toujours
    #[test] fn des_robots_jouent() { let mut avant = 0.; for a in [0., 0.3, 0.5, 0.7, 0.85, 1.] { let l: Vec<Partie> = (0..120).map(|g| jouer(g, a)).collect(); let mut t: Vec<f64> = l.iter().map(|p| p.t).collect(); t.sort_by(f64::total_cmp); eprintln!("adresse {a} : {:.1} s (de {:.1} à {:.1}), {:.1} coupes, {:.1} au poil", t[60], t[6], t[113], l.iter().map(|p| p.coupes as f64).sum::<f64>() / 120., l.iter().map(|p| p.poils as f64).sum::<f64>() / 120.); assert!(t[60] >= avant); avant = t[60]; assert!(t[60] > 2.5); } }
    /// un mur laisse toujours un passage assez large pour un tofu entier
    #[test] fn un_mur_a_un_trou() { for g in 0..400 { let mut p = Partie::nouvelle(g); p.palier = Some(6); p.x = p.de.entre(-4.8, 4.8); let l = p.tracer(Prevu { duree: 1., gros: true, coup: Mur, rang: 0, sens: 0. }); let lim = BORD - 0.8 + 0.3; assert!((0..200).map(|i| -lim + 2. * lim * i as f64 / 199.).any(|x| l.iter().all(|c| (c.1 - x).abs() > 0.8)), "{g}"); } }
}
