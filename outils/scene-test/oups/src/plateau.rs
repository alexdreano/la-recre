//! Le plateau et ses plats. Une seule idée : tout part à l'opposé de l'élan du serveur, et on rattrape un plat qui penche en allant du même côté que lui, ou en s'arrêtant.
use libm::hypot; use vivant::borne;
/// vitesse du serveur (m/s) ; plus ELAN est grand, plus il démarre et freine en douceur
pub const VMAX: f64 = 4.; pub const ELAN: f64 = 0.26;
/// rayon utile du plateau
pub const R: f64 = 0.66;
/// inclinaison : due à l'élan, due au poids mal réparti, raideur, amortissement
const PENCHE: f64 = 0.02; const CHARGE: f64 = 0.09; const RESSORT: f64 = 8.5; const AMORTI: f64 = 0.42;
/// part de l'élan que sentent les plats ; tout est amplifié plateau levé
const INERTIE: f64 = 0.35; const LEVE: f64 = 1.18;
/// secondes pour rattraper un plat qui bascule, à la première tournée
const REPIT: f64 = 0.95;
const CRIT: f64 = 0.2; const CHUTE: f64 = 0.8; const VAGUE: f64 = 0.165;
#[derive(Clone, Copy, PartialEq, Eq, Debug, Hash)] pub enum Mets { Soupe, Gateau, Melon }
pub const METS: [Mets; 3] = [Mets::Soupe, Mets::Gateau, Mets::Melon];
/// mu : adhérence ; saut : vitesse qui fait passer le rebord ; tient : poussée que le rebord retient
pub struct Sorte { pub nom: &'static str, pub r: f64, pub poids: f64, pub mu: f64, pub saut: f64, pub tient: f64, pub prix: f64 }
impl Mets { pub fn sorte(self) -> &'static Sorte { &[Sorte { nom: "soupe", r: 0.25, poids: 1., mu: 2.7, saut: 1.9, tient: 3.2, prix: 10. }, Sorte { nom: "gateau", r: 0.23, poids: 1.3, mu: 3.3, saut: 2., tient: 3.6, prix: 15. }, Sorte { nom: "melon", r: 0.17, poids: 0.9, mu: 0.3, saut: 1.1, tient: 1.3, prix: 15. }][self as usize] } }
/// x, z : sa place sur le plateau ; l, m : le penchant (gâteau) ou la vague (soupe), et sa vitesse ; vol : ce qui reste dans le bol ; bord : de 0 à 1, prêt à passer le rebord ; bascule : le temps qui reste pour le sauver
#[derive(Clone, Copy, Debug)] pub struct Plat { pub id: u32, pub k: Mets, pub x: f64, pub z: f64, pub vx: f64, pub vz: f64, pub lx: f64, pub lz: f64, pub mx: f64, pub mz: f64, pub vol: f64, pub bord: f64, pub danger: f64, pub bascule: f64, pub sauve: f64 }
#[derive(Clone, Copy, Debug)] pub enum Dit { Tinte(Mets, f64), Goutte(Plat), Vacille, Sauve, Chute(Plat) }
/// i : pente (vers le bas), w : sa vitesse ; dur : exigence ; calme : les plats qui viennent d'arriver ne craignent rien ; allure : vitesse du serveur ; apres : secondes de grâce après une glissade, si le serveur freine ; valse : de 0 à 1 pendant une glissade, les plats patinent
#[derive(Default)] pub struct Plateau { pub ix: f64, pub iz: f64, wx: f64, wz: f64, pub plats: Vec<Plat>, pub dur: f64, repit: f64, calme: f64, pub allure: f64, pub valse: f64, pub apres: f64, pub freine: bool, id: u32, pub dits: Vec<Dit> }
impl Plateau {
    pub fn nouveau() -> Plateau { Plateau { dur: 1., repit: REPIT, ..Default::default() } }
    pub fn charger(&mut self, noms: &[Mets], dur: f64) {
        self.dur = dur; self.repit = (REPIT / (0.6 + 0.4 * dur / 0.5)).max(0.55); self.calme = 1.1; let places: &[[f64; 2]] = match noms.len() { 1 => &[[0., 0.]], 2 => &[[-0.32, 0.], [0.32, 0.]], _ => &[[-0.33, 0.17], [0.33, 0.17], [0., -0.36]] };
        self.plats = noms.iter().zip(places).map(|(k, p)| { self.id += 1; Plat { id: self.id, k: *k, x: p[0], z: p[1], vx: 0., vz: 0., lx: 0., lz: 0., mx: 0., mz: 0., vol: 1., bord: 0., danger: 0., bascule: 0., sauve: 0. } }).collect();
    }
    pub fn retirer(&mut self, id: u32) -> Option<Plat> { let i = self.plats.iter().position(|p| p.id == id)?; Some(self.plats.remove(i)) }
    pub fn plat(&self, id: u32) -> Option<&Plat> { self.plats.iter().find(|p| p.id == id) }
    pub fn danger(&self) -> f64 { self.plats.iter().fold(0., |a, p| p.danger.max(a)) }
    pub fn bascule(&self) -> bool { self.plats.iter().any(|p| p.bascule > 0.) }
    /// changement brusque de vitesse du serveur ; il compte moins aux premières tournées
    pub fn choc(&mut self, dx: f64, dz: f64) { let q = borne(self.dur, 0.3, 1.3); let (dx, dz) = (dx * q, dz * q); self.wx -= dx * 0.16; self.wz -= dz * 0.16; for p in &mut self.plats { let k = if p.k == Mets::Melon { 0.4 } else { 0.3 }; p.vx -= dx * k; p.vz -= dz * k; let l = if p.k == Mets::Gateau { 0.33 } else { 0.3 }; p.mx -= dx * l; p.mz -= dz * l; } }
    pub fn avance(&mut self, dt: f64, ax: f64, az: f64, haut: f64) {
        let doux = if self.calme > 0. { 0.25 } else { 1. }; let ampli = (1. + (LEVE - 1.) * haut) * doux * borne(0.6 + 0.36 * self.dur, 0.7, 2.2); self.calme = (self.calme - dt).max(0.); let calme = hypot(ax, az) < 1.2; let (mut cx, mut cz) = (0., 0.); for p in &self.plats { let m = p.k.sorte().poids; cx += p.x * m; cz += p.z * m; }
        let w = RESSORT; let bx = -ax * PENCHE * ampli + cx * CHARGE * self.dur.min(1.); let bz = -az * PENCHE * ampli + cz * CHARGE * self.dur.min(1.);
        self.wx += ((bx - self.ix) * w * w - 2. * AMORTI * w * self.wx) * dt; self.wz += ((bz - self.iz) * w * w - 2. * AMORTI * w * self.wz) * dt; self.ix = borne(self.ix + self.wx * dt, -0.45, 0.45); self.iz = borne(self.iz + self.wz * dt, -0.45, 0.45);
        let (dur, valse) = (self.dur, self.valse); let mut i = 0; while i < self.plats.len() {
            let p = &mut self.plats[i]; let s = p.k.sorte(); let part = INERTIE * ampli * (1. + 0.7 * valse); let mu = s.mu * (1. - 0.65 * valse); let (fx, fz) = (9.8 * self.ix - ax * part, 9.8 * self.iz - az * part); let f = hypot(fx, fz); let v = hypot(p.vx, p.vz);
            // glisser ou rouler
            if v < 0.03 && f < mu { p.vx = 0.; p.vz = 0.; } else { let g = if v > 0.001 { (mu * dt).min(v) / v } else { 0. }; p.vx += fx * dt - p.vx * g; p.vz += fz * dt - p.vz * g; } if p.k == Mets::Melon { p.vx *= 1. - 1.3 * dt; p.vz *= 1. - 1.3 * dt; }
            p.x += p.vx * dt; p.z += p.vz * dt;
            // le rebord retient, puis cède
            let d = hypot(p.x, p.z); let max = R - s.r; let mut pousse = 0.;
            if d > max { let (nx, nz) = (p.x / d, p.z / d); let vn = p.vx * nx + p.vz * nz; p.x = nx * max; p.z = nz * max; if vn > 0. { if vn > 0.25 { self.dits.push(Dit::Tinte(p.k, vn)); } if vn > s.saut * (1. - 0.4 * valse) { p.bord += 0.75 * dur; } p.vx -= vn * 1.25 * nx; p.vz -= vn * 1.25 * nz; } pousse = fx * nx + fz * nz; }
            if p.bascule == 0. { p.bord = if pousse > s.tient { p.bord + (pousse - s.tient) * 0.9 * dur * dt } else { (p.bord - 1.1 * dt).max(0.) }; } p.danger = p.bord; let mut tombe = p.bord >= 1.;
            if p.k == Mets::Gateau { // droit, il se redresse ; trop penché, il bascule doucement, sauf si le serveur ne bouge presque plus
                let l = { let l = hypot(p.lx, p.lz); if l == 0. { 1e-6 } else { l } }; let c = (CRIT / dur.max(0.45)).max(0.085); let r = if l < c { 30. * l } else { 30. * c * (if calme && self.allure < 1.4 { 0.4f64 } else { -0.45 }).max(1. - 0.75 * (l - c) / c) };
                p.mx += (fx * 1.15 - r * p.lx / l - 2.6 * p.mx) * dt; p.mz += (fz * 1.15 - r * p.lz / l - 2.6 * p.mz) * dt; p.lx += p.mx * dt; p.lz += p.mz * dt; p.danger = p.danger.max(borne((l - c) / (CHUTE - c).max(0.1), 0., 1.));
                if l > CHUTE { tombe = true; p.lx *= CHUTE / l; p.lz *= CHUTE / l; let m = (p.mx * p.lx + p.mz * p.lz) / CHUTE; if m > 0. { p.mx -= m * p.lx / CHUTE; p.mz -= m * p.lz / CHUTE; } }
            } else if p.k == Mets::Soupe { // une vague qui continue après l'arrêt ; un bol à moitié vide rapporte moins, mais ne tombe pas pour ça
                p.mx += (fx - 25. * p.lx - 1.2 * p.mx) * dt; p.mz += (fz - 25. * p.lz - 1.2 * p.mz) * dt; p.lx += p.mx * dt; p.lz += p.mz * dt; let l = hypot(p.lx, p.lz); let t = l - VAGUE; if t > 0. && p.vol > 0.35 { p.vol = (p.vol - t * 2.4 * dur * dt).max(0.35); self.dits.push(Dit::Goutte(*p)); } p.danger = p.danger.max(borne(t * 5., 0., 0.6));
            }
            // sur le point de tomber : un temps de répit. S'arrêter ou aller du même côté le sauve ; continuer comme si de rien n'était, non
            if tombe && p.bascule == 0. { p.bascule = self.repit; p.sauve = 0.; self.dits.push(Dit::Vacille); }
            if p.bascule > 0. {
                let penche = p.k == Mets::Gateau && p.bord < 1.; let (nx, nz) = if penche { (p.lx, p.lz) } else { (p.x, p.z) }; let n = { let n = hypot(nx, nz); if n == 0. { 1. } else { n } }; let s = (fx * nx + fz * nz) / n; p.danger = 1.;
                if s < -0.5 { p.sauve += dt * 2.2; } else if (s < 0.9 || self.apres > 0.) && self.allure < 1.4 { p.sauve += dt; } else { p.bascule -= dt * if valse > 0. || self.apres > 0. && self.freine { 0.15 } else if s > 0.9 { 1. } else { 0.6 }; } // le temps de réagir commence surtout après la glissade
                if p.sauve > 0.45 { p.bascule = 0.; p.bord = 0.1; p.lx *= 0.35; p.lz *= 0.35; p.mx *= -0.2; p.mz *= -0.2; p.vx = -p.x * 0.8; p.vz = -p.z * 0.8; self.dits.push(Dit::Sauve); }
                else if p.bascule <= 0. { let p = *p; self.plats.remove(i); self.dits.push(Dit::Chute(p)); continue; }
            } i += 1;
        }
        for i in 0..self.plats.len() { for j in 0..i { let (a, b) = (self.plats[i], self.plats[j]); let (dx, dz) = (b.x - a.x, b.z - a.z); let d = { let d = hypot(dx, dz); if d == 0. { 0.001 } else { d } }; let e = a.k.sorte().r + b.k.sorte().r - d; if e <= 0. { continue; } let (nx, nz) = (dx / d, dz / d); let vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; let q = if vn < 0. { -vn * 0.6 } else { 0. };
            { let a = &mut self.plats[i]; a.x -= nx * e / 2.; a.z -= nz * e / 2.; a.vx -= nx * q; a.vz -= nz * q; } { let b = &mut self.plats[j]; b.x += nx * e / 2.; b.z += nz * e / 2.; b.vx += nx * q; b.vz += nz * q; } if vn < -0.3 { self.dits.push(Dit::Tinte(a.k, -vn)); } } }
    }
}
