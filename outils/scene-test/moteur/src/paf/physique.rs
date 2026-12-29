//! La balle de Paf : poids, air, rotation, et ce que chaque surface en fait. Aucun dessin, aucun hasard, aucune règle du jeu.
//! Un seul pas de temps, `PAS`, et seulement + − × ÷ √ : le même coup donne la même trajectoire sur tous les appareils.
//! Repère : x la largeur du court (±5), y la hauteur, z la longueur (±10), le filet en z = 0.
pub type V3 = [f64; 3];
pub const PAS: f64 = 1. / 240.;
pub const X: f64 = 5.;
pub const Z: f64 = 10.;
/// rayon de la balle, plus grosse qu'une vraie pour se voir de loin
pub const R: f64 = 0.075;
const G: f64 = 9.81;
/// freinage de l'air, et portance d'une balle qui tourne (effet Magnus), par mètre et par radian
const AIR: f64 = 0.011;
const MAGNUS: f64 = 0.0019;
/// sous cette vitesse, une balle ne rebondit plus : elle roule, freinée par le gazon (part perdue par seconde)
pub const REPOS: f64 = 0.55;
const ROULE: f64 = 1.6;
const TOURNE: f64 = 0.14; // part de la rotation perdue par seconde
/// haut du filet : une bande ronde, tenue par une sangle
pub const BANDE: f64 = 0.89;
const BANDE_R: f64 = 0.0375;
pub const NET: f64 = BANDE + BANDE_R;
/// verre au fond et dans les coins jusqu'à 3 m, grillage au-dessus jusqu'à 4 m ; au milieu des côtés, grillage jusqu'à 3 m ; de part et d'autre du filet, une porte
const COIN: f64 = 6.;
const PORTE: f64 = 1.;
const VERRE: f64 = 3.;
const HAUT: f64 = 4.;
const POTEAU: f64 = 0.0425;

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Surface { Sol, Verre, Grillage, Filet, Bande, Poteau, Sortie }
/// ce que la balle vient de toucher : où, dans quel sens la surface repousse, à quelle vitesse elle arrivait
#[derive(Clone, Copy, Debug)]
pub struct Contact { pub surface: Surface, pub ou: V3, pub normale: V3, pub force: f64 }
/// une balle en vol : place, vitesse, rotation (radians par seconde, autour de chaque axe)
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Vol { pub p: V3, pub v: V3, pub w: V3 }

pub fn dot(a: V3, b: V3) -> f64 { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
pub fn croix(a: V3, b: V3) -> V3 { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
fn plus(a: V3, b: V3, k: f64) -> V3 { [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k] }
pub fn norme(a: V3) -> f64 { dot(a, a).sqrt() }

/// rebond : part de la vitesse rendue (au plus lent, et ce qu'on perd par m/s), frottement
struct Matiere { rend: f64, perd: f64, frotte: f64 }
fn matiere(s: Surface) -> Matiere {
    match s {
        // le gazon rend bien et freine un peu : une balle liftée y accélère, une balle coupée s'y arrête
        Surface::Sol => Matiere { rend: 0.8, perd: 0.009, frotte: 0.24 },
        // le verre rend presque tout et glisse : le rebond est net, la rotation survit
        Surface::Verre => Matiere { rend: 0.84, perd: 0.006, frotte: 0.07 },
        // le grillage est mou et accroche : la balle en tombe, un peu de travers
        Surface::Grillage => Matiere { rend: 0.5, perd: 0.004, frotte: 0.55 },
        Surface::Bande => Matiere { rend: 0.42, perd: 0.01, frotte: 0.4 },
        Surface::Poteau => Matiere { rend: 0.7, perd: 0.01, frotte: 0.2 },
        Surface::Filet | Surface::Sortie => Matiere { rend: 0.08, perd: 0., frotte: 0.5 },
    }
}

impl Vol {
    /// un choc contre une surface de normale `n` : elle renvoie, frotte, et change la rotation. Balle creuse : inertie 2/3 m r²
    fn choc(&mut self, s: Surface, n: V3) -> Contact {
        let m = matiere(s);
        let vn = dot(self.v, n);
        let rend = (m.rend + m.perd * vn).max(0.35 * m.rend); // vn est négatif : plus vite, moins de rebond
        let pousse = -(1. + rend) * vn;
        self.v = plus(self.v, n, pousse);
        // glissement au point de contact : vitesse du centre, plus la rotation
        let bras = [-n[0] * R, -n[1] * R, -n[2] * R];
        let c = croix(self.w, bras);
        let mut g = [self.v[0] + c[0], self.v[1] + c[1], self.v[2] + c[2]];
        g = plus(g, n, -dot(g, n));
        let l = norme(g);
        if l > 1e-9 {
            // soit la balle finit par rouler (0,4 du glissement), soit elle patine, freinée par le poids du choc
            let j = (0.4 * l).min(m.frotte * pousse);
            let f = [-g[0] / l * j, -g[1] / l * j, -g[2] / l * j];
            self.v = plus(self.v, f, 1.);
            self.w = plus(self.w, croix(bras, f), 1.5 / (R * R));
        }
        Contact { surface: s, ou: plus(self.p, n, -R), normale: n, force: -vn }
    }
    /// posée sur le gazon : elle tourne juste comme elle avance, et s'arrête. `force` nulle : ce n'est pas un choc
    fn rouler(&mut self, dt: f64) -> Contact {
        let k = 1. - ROULE * dt;
        self.v = [self.v[0] * k, 0., self.v[2] * k];
        self.w = [self.v[2] / R, self.w[1] * k, -self.v[0] / R];
        Contact { surface: Surface::Sol, ou: [self.p[0], 0., self.p[2]], normale: [0., 1., 0.], force: 0. }
    }
    /// un pas dans l'air, sans rien toucher
    pub fn voler(&mut self, dt: f64) {
        let l = norme(self.v);
        let m = croix(self.w, self.v);
        for i in 0..3 { self.v[i] += (m[i] * MAGNUS - self.v[i] * l * AIR) * dt; }
        self.v[1] -= G * dt;
        for i in 0..3 { self.p[i] += self.v[i] * dt; self.w[i] *= 1. - TOURNE * dt; }
    }
    /// un pas de `PAS` secondes. Rend ce qui a été touché ; `Sortie` : elle vient de quitter la cage
    pub fn avancer(&mut self) -> Option<Contact> {
        // une balle rapide avance par petits bouts, plus courts que son rayon : elle ne saute par-dessus rien
        let n = ((norme(self.v) * PAS / 0.03) as u32 + 1).min(12);
        let mut e = None;
        for _ in 0..n {
            let c = self.bout(PAS / n as f64);
            if c.is_some() { e = c; }
            if e.is_some_and(|c| c.surface == Surface::Sortie) { break; }
        }
        e
    }
    fn bout(&mut self, dt: f64) -> Option<Contact> {
        let avant = self.p;
        self.voler(dt);
        let dedans = avant[0].abs() <= X + R && avant[2].abs() <= Z + R;
        let mut e = None;
        if self.p[1] < R && self.v[1] < 0. { self.p[1] = R; e = Some(if self.v[1] > -REPOS { self.rouler(dt) } else { self.choc(Surface::Sol, [0., 1., 0.]) }); }
        if self.p[0].abs() < X + R { e = self.filet(avant).or(e); }
        if let Some(c) = self.poteaux() { e = Some(c); }
        for (a, b, bord) in [(0, 2, X), (2, 0, Z)] {
            let s = if avant[a] < 0. { -1. } else { 1. };
            let cote = if avant[a] * s < bord { -1. } else { 1. }; // de quel côté du mur elle est
            if (self.p[a] * s - bord) * cote > R || self.p[b].abs() > if a == 0 { Z } else { X } { continue; }
            let Some(surface) = mur(a, self.p[1], self.p[2]) else { continue };
            self.p[a] = s * (bord + cote * R);
            if self.v[a] * s * cote >= 0. { continue; }
            let mut n = [0.; 3];
            n[a] = s * cote;
            if surface == Surface::Grillage { n = maille(n, a, self.p); }
            e = Some(self.choc(surface, n));
        }
        if dedans && (self.p[0].abs() > X + R || self.p[2].abs() > Z + R) { return Some(Contact { surface: Surface::Sortie, ou: self.p, normale: [0.; 3], force: 0. }); }
        e
    }
    fn filet(&mut self, avant: V3) -> Option<Contact> {
        // la bande du haut : un cylindre. Elle dévie, freine, ou laisse rouler la balle de l'autre côté
        let (dy, dz) = (self.p[1] - BANDE, self.p[2]);
        let d = (dy * dy + dz * dz).sqrt();
        if d < R + BANDE_R && dy > -0.03 {
            let n = if d > 1e-6 { [0., dy / d, dz / d] } else { [0., 1., 0.] };
            self.p[1] = BANDE + n[1] * (R + BANDE_R);
            self.p[2] = n[2] * (R + BANDE_R);
            if dot(self.v, n) < 0. { return Some(self.choc(Surface::Bande, n)); }
            return None;
        }
        // les mailles : elles retiennent la balle, qui retombe de son côté
        let s = if avant[2] < 0. { -1. } else { 1. };
        if self.p[1] < BANDE && self.p[2] * s < R {
            self.p[2] = s * R;
            if self.v[2] * s < 0. {
                let force = self.v[2].abs();
                self.v = [self.v[0] * 0.35, self.v[1] * 0.6, s * (force * 0.09).min(0.9)];
                for w in &mut self.w { *w *= 0.3; }
                return Some(Contact { surface: Surface::Filet, ou: [self.p[0], self.p[1], 0.], normale: [0., 0., s], force });
            }
        }
        None
    }
    /// les montants de la porte et ceux du filet
    fn poteaux(&mut self) -> Option<Contact> {
        if (self.p[0].abs() - X).abs() > 0.3 || self.p[2].abs() > PORTE + 0.3 { return None; }
        let sx = if self.p[0] < 0. { -1. } else { 1. };
        for (x, z, r, h) in [(X + 0.03, 0., 0.075, 1.1), (X, PORTE, POTEAU, VERRE), (X, -PORTE, POTEAU, VERRE)] {
            let (dx, dz) = (self.p[0] - sx * x, self.p[2] - z);
            let d = (dx * dx + dz * dz).sqrt();
            if self.p[1] > h || d >= R + r || d < 1e-6 { continue; }
            let n = [dx / d, 0., dz / d];
            self.p[0] = sx * x + n[0] * (R + r);
            self.p[2] = z + n[2] * (R + r);
            if dot(self.v, n) < 0. { return Some(self.choc(Surface::Poteau, n)); }
        }
        None
    }
}
/// ce qu'il y a dans le mur (`axe` 0 : les côtés, 2 : le fond) à cette hauteur ; rien au-dessus, ni dans la porte
fn mur(axe: usize, y: f64, z: f64) -> Option<Surface> {
    let coin = axe == 2 || z.abs() > COIN;
    if y > if coin { HAUT } else { VERRE } || axe == 0 && z.abs() < PORTE { None } else if coin && y < VERRE { Some(Surface::Verre) } else { Some(Surface::Grillage) }
}
/// une maille n'est jamais bien droite : la normale penche un peu, toujours pareil au même endroit
fn maille(n: V3, axe: usize, p: V3) -> V3 {
    let (u, v) = ((p[2 - axe] * 9.).floor() as i64, (p[1] * 9.).floor() as i64);
    let h = |a: i64, b: i64| (((u * a + v * b).wrapping_mul(2654435761) >> 7).rem_euclid(1009)) as f64 / 1008. * 2. - 1.;
    let mut r = n;
    r[2 - axe] += 0.13 * h(127, 311);
    r[1] += 0.1 * h(269, 183);
    let l = norme(r);
    r.map(|x| x / l)
}

/// rotation d'une balle partant dans la direction (dx, dz) : `lift` la fait plonger puis accélérer au rebond (négatif : coupée), `cote` la dévie
pub fn effet(dx: f64, dz: f64, lift: f64, cote: f64) -> V3 {
    let l = (dx * dx + dz * dz).sqrt().max(1e-9);
    [dz / l * lift, cote, -dx / l * lift]
}
/// la vitesse qui envoie la balle de `p` à (x, z), au premier rebond, en `t` secondes environ. L'air et la rotation comptent ; `t` augmente si elle ne passe pas `marge` au-dessus du filet
pub fn lancer(p: V3, w: V3, x: f64, z: f64, mut t: f64, marge: f64) -> V3 {
    let dt = 2. * PAS;
    let mut v = [0.; 3];
    for _ in 0..40 {
        v = [(x - p[0]) / t, (R - p[1] + 0.5 * G * t * t) / t, (z - p[2]) / t];
        let mut filet = f64::MAX;
        for _ in 0..7 {
            let mut b = Vol { p, v, w };
            let mut n = 0;
            filet = f64::MAX;
            while b.p[1] > R || b.v[1] > 0. {
                let a = b.p;
                b.voler(dt);
                n += 1;
                if a[2] * b.p[2] <= 0. && a[2] != b.p[2] { filet = b.p[1]; }
                if n > 1200 { break; }
            }
            let vu = n as f64 * dt;
            v[0] += (x - b.p[0]) / vu;
            v[2] += (z - b.p[2]) / vu;
            v[1] += (t - vu) * G * 0.5;
        }
        if filet > NET + marge { break; }
        t += 0.05;
    }
    v
}
