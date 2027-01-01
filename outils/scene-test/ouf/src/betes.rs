//! Les animaux et les objets : leurs gestes, leurs mines, et ce qui bouge en eux.
use libm::{cos, sin}; use std::f64::consts::PI; use vivant::*;
pub fn vers(a: f64, b: f64, k: f64, dt: f64) -> f64 { a + (b - a) * amorti(dt, k) }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Mine { Attend, Content, Fache, Surpris }
/// bras levés, le long du corps, tendus devant, grands ouverts
const POSE: [[f64; 2]; 4] = [[0., 0.], [-2.35, 0.], [-1., 1.35], [-0.75, 0.]];
#[derive(Clone)] pub struct Bete { pub g: N, tete: N, yeux: N, joie: N, sour: N, bouche: N, pub bras: Vec<N>, pub pieds: Vec<N>, queue: N, oy: Vec<N>, sr: Vec<N>, sculpte: Option<N>, pub mine: Mine, pub pose: usize, pub saut: f64, pub bond: f64, t: f64, bo: f64, clin: f64, pub regard: V }
impl Bete {
    pub fn trouver(m: &Monde, nom: &str, de: &mut De) -> Bete { let n = |a: &str| m.n(&format!("{nom}.{a}")); let l = |a: &str| m.liste(&format!("{nom}.{a}")); let tete = n("tete"); Bete { g: n("g"), tete, yeux: n("yeux"), joie: n("joie"), sour: n("sour"), bouche: n("bouche"), bras: l("bras"), pieds: l("pieds"), queue: n("queue"), oy: l("oy"), sr: l("sr"), sculpte: m.descendants(tete).into_iter().find(|n| m[*n].sculpte.is_some()), mine: Mine::Attend, pose: 1, saut: 0., bond: 0., t: de.entre(0., 9.), bo: 0.3, clin: 2., regard: V(0., 1.9, 1.) } }
    pub fn copier(&self, m: &mut Monde, racine: N, de: &mut De) -> Bete { let (g, c) = m.cloner(self.g, racine); let l = |v: &[N]| v.iter().map(|n| c[n]).collect(); Bete { g, tete: c[&self.tete], yeux: c[&self.yeux], joie: c[&self.joie], sour: c[&self.sour], bouche: c[&self.bouche], bras: l(&self.bras), pieds: l(&self.pieds), queue: c[&self.queue], oy: l(&self.oy), sr: l(&self.sr), sculpte: self.sculpte.map(|n| c[&n]), t: de.entre(0., 9.), ..self.clone() } }
    pub fn vivre(&mut self, m: &mut Monde, dt: f64, de: &mut De) {
        self.t += dt; let t = self.t; self.saut = (self.saut - dt * 1.4).max(0.); self.bond = sin(self.saut * PI * 3.).abs() * 0.28 * (self.saut * 2.).min(1.); let (con, fa, su) = (self.mine == Mine::Content, self.mine == Mine::Fache, self.mine == Mine::Surpris);
        self.bo = vers(self.bo, if con { 0.95 } else if su { 1.15 } else if fa { 0.2 } else { 0.32 + 0.06 * sin(t * 2.) }, 18., dt); m[self.bouche].e = V(if su { 0.7 } else { 1. }, self.bo.max(0.12), 1.);
        self.clin -= dt; if self.clin < -0.13 { self.clin = de.entre(1.6, 4.5); } m[self.yeux].vu = !con; m[self.joie].vu = con; let fe = if self.clin < 0. { 0.12 } else if su { 1.25 } else { 1. }; for o in &self.oy { let e = &mut m[*o].e; e.1 = vers(e.1, fe, 26., dt); }
        m[self.sour].vu = fa || su; for (i, c) in self.sr.iter().enumerate() { let s = i as f64 * 2. - 1.; m[*c].r.2 = PI / 2. + s * if fa { 0.45 } else { -0.3 }; m[*c].p.1 = 0.06 + if su { 0.4 } else { 0.29 }; }
        let (rx, ry) = (borne((1.9 - self.regard.1) * 0.22, -0.45, 0.42), borne(self.regard.0 * 0.16, -0.5, 0.5)); let h = &mut m[self.tete]; h.r.0 = vers(h.r.0, rx, 7., dt); h.r.1 = vers(h.r.1, ry, 9., dt); h.r.2 = sin(t * 1.7) * 0.05 + if con { sin(t * 9.) * 0.1 } else { 0. }; h.p.1 = 1.32 + sin(t * 2.2) * 0.02;
        if let Some(k) = self.sculpte.and_then(|n| m[n].sculpte) { m.sculptes[k].vivre(dt, match self.mine { Mine::Content => Humeur::Joie, Mine::Fache => Humeur::Effort, Mine::Surpris => Humeur::Peur, Mine::Attend => Humeur::Calme }, 0., if self.saut > 0. { 0.4 } else { 0. }, 0.); }
        let p = POSE[self.pose]; for (i, q) in self.bras.iter().enumerate() { let s = i as f64 * 2. - 1.; let r = &mut m[*q].r; r.2 = vers(r.2, s * p[0] + if con && self.pose == 0 { sin(t * 11.) * 0.22 } else { 0. }, 10., dt); r.0 = vers(r.0, p[1] + sin(t * 2.2 + s) * 0.03, 10., dt); } m[self.queue].r.1 = sin(t * if con { 9. } else { 2.4 }) * 0.35;
    }
}
/// une chose qu'on sauve, qui tombe ou qui gêne. Selon sa sorte : ses ailes ou ses ballons (`a`), ses yeux, une partie à part, une matière qui luit
#[derive(Clone)] pub struct Objet { pub k: &'static str, pub g: N, a: Vec<N>, ax: Vec<f64>, oy: Vec<N>, part: Option<N>, mat: Option<Mat>, pub ph: f64, t0: f64, pub e: f64, pub sens: f64, pub xa: Option<f64> }
impl Objet {
    pub fn trouver(m: &Monde, k: &'static str, nom: &str, de: &mut De) -> Objet { let l = |a: &str| m.liste(&format!("{nom}.{a}")); let a = if k == "ballons" { l("l") } else { l("a") }; let part = ["p", "e", "corps"].iter().find_map(|a| m.cherche(&format!("{nom}.{a}"))); let mat = match k { "etoile" => Some(m.mats(&format!("{nom}.e"))[0]), "crochet" => Some(m.mats(&format!("{nom}.m"))[0]), _ => None }; Objet { k, g: m.n(&format!("{nom}.g")), ax: a.iter().map(|n| m[*n].p.0).collect(), a, oy: l("oy"), part, mat, ph: de.entre(0., 6.), t0: de.entre(0., 9.), e: 0., sens: 0., xa: None } }
    pub fn copier(&self, m: &mut Monde, racine: N, de: &mut De) -> Objet { let (g, c) = m.cloner(self.g, racine); let l = |v: &[N]| v.iter().map(|n| c[n]).collect(); Objet { g, a: l(&self.a), oy: l(&self.oy), part: self.part.map(|n| c[&n]), ph: de.entre(0., 6.), t0: de.entre(0., 9.), ..self.clone() } }
    pub fn vivre(&self, m: &mut Monde, t: f64, porte: bool) {
        let c = if (t + self.t0) % 3.4 < 0.13 { 0.12 } else { 1. }; for o in &self.oy { m[*o].e.1 = c; } let cote = |i: usize| if i > 0 { 1. } else { -1. };
        match self.k {
            "poussin" => for (i, a) in self.a.iter().enumerate() { m[*a].r.2 = cote(i) * (0.25 + sin(t * if porte { 16. } else { 9. } + self.ph).abs() * 0.8); },
            "poule" => m[self.g].r.2 = sin(t * 7.) * 0.06,
            "aquarium" => { let p = &mut m[self.part.unwrap()]; p.p = V(sin(t * 3.) * 0.1, -0.05 + sin(t * 5.) * 0.05, 0.02); p.r.1 = if cos(t * 3.) > 0. { 0. } else { PI }; }
            "etoile" => m.regler(self.mat.unwrap(), "opacity", &[0.5 + 0.12 * sin(t * 3. + self.ph)]),
            "crochet" => { m[self.g].taille(1. + 0.08 * sin(t * 4.)); m.regler(self.mat.unwrap(), "opacity", &[0.7 + 0.3 * sin(t * 4.)]); }
            "ballons" => for (i, b) in self.a.iter().enumerate() { let f = i as f64; m[*b].r.2 = sin(t * 1.7 + f) * 0.09; m[*b].p.0 = self.ax[i] + sin(t * 1.3 + f * 2.) * 0.03; },
            "abeille" => for (i, a) in self.a.iter().enumerate() { m[*a].r.0 = cote(i) * (0.35 + sin(t * 70.) * 0.55); },
            "pigeon" => { for (i, a) in self.a.iter().enumerate() { m[*a].r.0 = -cote(i) * sin(t * 15.) * 0.85; } m[self.part.unwrap()].p.1 = -sin(t * 15.) * 0.03; }
            "chauve" => for (i, a) in self.a.iter().enumerate() { m[*a].r.1 = cote(i) * sin(t * 13.) * 0.8; },
            "nuage" => { let e = &mut m[self.part.unwrap()]; e.vu = t % 1.6 < 0.5; e.p.0 = sin((t / 1.6).floor() * 5.) * 0.35; m[self.g].e = V(1. + 0.03 * sin(t * 3.), 1. - 0.03 * sin(t * 3.), 1.); }
            _ => {}
        }
    }
}
/// une réserve : on prend un objet, on le rend ; caché, il est libre. Quand tout est pris, on en copie un
pub struct Reserve { pub l: Vec<Objet>, racine: N }
const SORTES: [&str; 20] = ["poussin", "oeuf", "botte", "coussin", "vase", "lampe", "fauteuil", "aquarium", "piano", "chemise", "culotte", "chaussette", "drap", "etoile", "crochet", "abeille", "pigeon", "chauve", "nuage", "linge"];
impl Reserve {
    pub fn trouver(m: &Monde, racine: N, de: &mut De) -> Reserve { let mut l = vec![]; for k in SORTES { for i in 0.. { let nom = format!("res.{k}.{i}"); if m.cherche(&format!("{nom}.g")).is_none() { break; } l.push(Objet::trouver(m, k, &nom, de)); } } Reserve { l, racine } }
    pub fn prendre(&mut self, m: &mut Monde, k: &str, de: &mut De) -> usize { let i = self.l.iter().position(|o| o.k == k && !m[o.g].vu).unwrap_or_else(|| { let i = self.l.iter().position(|o| o.k == k).unwrap(); let o = self.l[i].clone().copier(m, self.racine, de); self.l.push(o); self.l.len() - 1 }); let o = &mut m[self.l[i].g]; o.vu = true; o.taille(1.); o.r = V(0., 0., 0.); i }
}
/// la fleur géante : elle se redresse en buvant, puis s'ouvre
pub struct Fleur { pub g: N, s: Vec<N>, t: N, q: Vec<N>, oy: Vec<N>, i: usize, o: f64, t0: f64 }
impl Fleur {
    pub fn trouver(m: &Monde, nom: &str, i: usize, de: &mut De) -> Fleur { Fleur { g: m.n(&format!("{nom}.g")), s: m.liste(&format!("{nom}.S")), t: m.n(&format!("{nom}.t")), q: m.liste(&format!("{nom}.q")), oy: m.liste(&format!("{nom}.oy")), i, o: 0., t0: de.entre(0., 9.) } }
    pub fn vivre(&mut self, m: &mut Monde, dt: f64, t: f64, soif: f64, boit: bool) {
        self.o += (1. - soif - self.o) * (1. - libm::pow(0.88, dt * 60.)); let o = self.o; let pli = libm::pow((1. - o).max(0.), 1.2) * 0.5; let cote = if self.i % 2 > 0 { 1. } else { -1. };
        for (k, s) in self.s.iter().enumerate() { m[*s].r.2 = cote * pli * if k > 1 { 1. } else { 0.35 } + sin(t * 2. + k as f64 * 0.6 + self.i as f64) * 0.02; m[*s].e = V(1., if k > 0 { 1. } else { 0.72 + 0.38 * o }, 1.); } m[self.t].taille(0.75 + 0.6 * o); for q in &self.q { m[*q].r.0 = (1. - o) * 1.25; } let c = if (t + self.t0) % 3.4 < 0.13 { 0.12 } else { 1. }; for y in &self.oy { m[*y].e.1 = c; } m[self.g].p.0 = if boit { sin(t * 50.) * 0.012 } else { 0. };
    }
}
