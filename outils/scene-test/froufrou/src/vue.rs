//! Ce que montre la caméra : on s'approche de ce qu'on habille, le doigt fait tourner la poupée, monte et descend.
use vivant::*;
fn vers(a: f64, b: f64, k: f64) -> f64 { a + (b - a) * k }
/// ce que la page garde pour elle : la poupée reste au milieu de ce que les fiches laissent libre
#[derive(Clone, Copy, Debug)] pub struct Libre { pub cote: f64, pub bas: f64, pub large: f64, pub pres: f64 }
#[derive(Clone, Copy, Debug, Default)] struct Oeil { y: f64, d: f64, cote: f64, bas: f64, penche: f64 }
pub struct Vue { ici: Oeil, but: Oeil, large: f64, pres: f64, /// la taille de la page, en points
    pub l: f64, pub h: f64, elan: f64, vise: Option<f64>, tenu: bool, vu: f64, t: f64 }
/// hauteur visée et distance, selon ce qu'on habille
pub fn cadre(k: &str) -> [f64; 2] { match k { "corps" => [1., 4.9], "visage" => [1.66, 1.55], "cheveux" => [1.58, 2.25], "haut" => [1.26, 2.6], "bas" => [0.72, 3.3], "ensemble" => [0.96, 4.6], "collants" => [0.52, 2.9], "chaussures" => [0.20, 1.75], "collier" => [1.40, 1.55], "boucles" => [1.62, 1.35], "tete" => [1.72, 2.1], "lunettes" => [1.64, 1.4], "dos" => [1.12, 4.3], "mains" => [0.98, 3.5], _ => [1.03, 4.9] } }
const TOUR: f64 = 6.2832;
impl Vue {
    pub fn nouvelle(aspect: f64) -> Vue { let o = Oeil { y: 1.03, d: 4.9, penche: 0.06, ..Default::default() }; Vue { ici: o, but: o, large: 1., pres: 1., l: aspect * 800., h: 800., elan: 0., vise: None, tenu: false, vu: -9., t: 0. } }
    /// se rapproche de ce qu'on habille
    pub fn viser(&mut self, k: &str) { [self.but.y, self.but.d] = cadre(k); self.but.penche = match k { "chaussures" => 0.32, "boucles" => 0.02, _ => 0.06 }; }
    /// comme `viser`, en tournant la poupée du bon côté
    pub fn ouvrir(&mut self, k: &str, ry: f64) { self.viser(k); let face = libm::round(ry / TOUR) * TOUR; if k == "boucles" { self.vise = Some(-0.75); } else if k == "dos" { self.vise = Some(2.55); } else if (ry % 6.283).abs() > 0.02 { self.vise = Some(face + if k == "chaussures" { -0.45 } else { 0. }); } else if k == "chaussures" { self.vise = Some(-0.45); } }
    pub fn placer(&mut self, v: Libre) { self.but.cote = v.cote; self.but.bas = v.bas; self.large = v.large; self.pres = v.pres; }
    /// y va tout de suite, sans glisser
    pub fn sauter(&mut self) { self.ici = self.but; }
    /// un cadrage exact, pour regarder de près
    pub fn fixer(&mut self, c: [f64; 2], penche: f64, large: f64) { self.but = Oeil { y: c[0], d: c[1], penche, ..Default::default() }; self.ici = self.but; (self.large, self.pres, self.elan, self.vise) = (large, 1., 0., None); }
    /// un huitième de tour
    pub fn tourner(&mut self, s: f64, ry: f64) { self.vise = Some(self.vise.unwrap_or(ry) + s * 0.7854); }
    pub fn virevolter(&mut self, ry: f64) { self.vise = Some(ry + TOUR); } pub fn triompher(&mut self, ry: f64) { self.vise = Some(libm::round(ry / TOUR) * TOUR + 2. * TOUR); } pub fn face(&mut self, ry: f64) { self.vise = Some(libm::round(ry / TOUR) * TOUR); } pub fn calmer(&mut self) { self.vise = None; self.elan = 0.; }
    pub fn approcher(&mut self, s: f64) { let b = &mut self.but; b.d = (b.d * s).clamp(1.15, 5.6); if b.d > 4.2 { b.y = vers(b.y, 1.03, 0.7); } else if s < 1. && b.y > 0.6 && b.y < 1.4 { b.y = vers(b.y, 1.4, ((1. - s) * 2.6).min(1.)); } }
    pub fn saisir(&mut self) { self.tenu = true; self.vise = None; self.elan = 0.; } pub fn lacher(&mut self) { self.tenu = false; }
    /// le doigt a glissé de dx et dy points
    pub fn glisser(&mut self, dx: f64, dy: f64, doigt: bool, ry: &mut f64) { *ry += dx * if doigt { 0.012 } else { 0.009 }; self.elan = vers(self.elan, dx * 0.5, 0.5); let b = &mut self.but; if b.d < 3.6 { b.y = (b.y + dy * 0.0011 * b.d).clamp(0.15, 1.75); } else { b.penche = (b.penche + dy * 0.002).clamp(-0.12, 0.4); } }
    /// la souris bouge : la poupée la suit des yeux un moment
    pub fn cote(&self) -> f64 { self.ici.cote }
    pub fn regarder(&mut self) { self.vu = self.t; } pub fn oublie(&self) -> bool { self.t - self.vu > 2.6 }
    pub fn vivre(&mut self, dt: f64, accueil: bool, ry: &mut f64) {
        self.t += dt; let k = 1. - libm::exp(-dt * 5.5); let (a, b) = (&mut self.ici, &self.but); for (x, y) in [(&mut a.y, b.y), (&mut a.d, b.d), (&mut a.cote, b.cote), (&mut a.bas, b.bas), (&mut a.penche, b.penche)] { *x = vers(*x, y, k); }
        if self.tenu { return; } if let Some(v) = self.vise { *ry = vers(*ry, v, k * 0.8); if (*ry - v).abs() < 0.01 { self.vise = None; } } else { *ry += self.elan * dt; self.elan *= libm::exp(-dt * 3.2); } if accueil { *ry = libm::sin(self.t * 0.35) * 0.35; }
    }
    /// place la caméra ; rend sa distance à la poupée. `taille` : l'échelle de la poupée, `sol` : la hauteur où elle se tient
    pub fn poser(&self, c: &mut Camera, taille: f64, sol: f64) -> f64 { let o = &self.ici; let y = o.y * taille + sol; let d = o.d * if o.d > 3. { self.large * taille } else { self.pres }; c.p = V(0., (y + libm::sin(o.penche) * d).max(0.16), libm::cos(o.penche) * d); c.vers(V(0., y, 0.)); c.decale = [o.cote / self.l.max(1.), o.bas / self.h.max(1.)]; d }
}
/// le cadre d'une photo d'album
pub fn photo(c: &mut Camera, taille: f64, sol: f64) -> f64 { c.p = V(0., 1.18 + sol, 5.15 * taille.max(1.)); c.vers(V(0., taille + sol, 0.)); c.decale = [0.; 2]; 5.15 }
