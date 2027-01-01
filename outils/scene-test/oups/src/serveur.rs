//! Le serveur : il se dandine, penche dans son élan, s'inquiète pour son plateau.
use std::f64::consts::PI; use vivant::*;
pub const SERVEURS: [&str; 6] = ["pingouin", "raton", "renard", "chat", "panda", "koala"]; pub const TAILLE: f64 = 0.245;
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Hum { Attend, Content, Surpris }
pub struct Serveur { pub nom: usize, pub g: N, tete: N, pub bras: Vec<N>, pub pieds: Vec<N>, pub queue: N, yeux: N, joie: N, sour: N, bouche: N, pub hum: Hum, t: f64, clin: f64, bo: f64, pub regard: V }
impl Serveur {
    pub fn nouveau(m: &mut Monde, nom: usize, t: f64) -> Serveur { let x = |s: &str| format!("serveurs.{}.{s}", SERVEURS[nom]); let g = m.n(&x("g")); m[g].vu = true; m[g].taille(TAILLE); Serveur { nom, g, tete: m.n(&x("tete")), bras: m.liste(&x("bras")), pieds: m.liste(&x("pieds")), queue: m.n(&x("queue")), yeux: m.n(&x("yeux")), joie: m.n(&x("joie")), sour: m.n(&x("sour")), bouche: m.n(&x("bouche")), hum: Hum::Attend, t, clin: 2., bo: 0.3, regard: V(0., 1.9, 1.) } }
    pub fn vivre(&mut self, m: &mut Monde, de: &mut De, dt: f64) {
        self.t += dt; let t = self.t; let (con, sur) = (self.hum == Hum::Content, self.hum == Hum::Surpris); let but = if con { 0.95 } else if sur { 1.15 } else { 0.32 + 0.06 * libm::sin(t * 2.) }; self.bo += (but - self.bo) * amorti(dt, 18.); m[self.bouche].e = V(if sur { 0.7 } else { 1. }, self.bo.max(0.12), 1.); self.clin -= dt; if self.clin < -0.13 { self.clin = de.entre(1.6, 4.5); } m[self.yeux].vu = !con; m[self.joie].vu = con; let fe = if self.clin < 0. { 0.12 } else if sur { 1.25 } else { 1. }; for o in m[self.yeux].enfants.clone() { let y = m[o].e.1; m[o].e.1 += (fe - y) * amorti(dt, 26.); }
        m[self.sour].vu = sur; for c in m[self.sour].enfants.clone() { let s = if m[c].p.0 > 0. { 1. } else { -1. }; m[c].r.2 = PI / 2. - s * 0.3; m[c].p.1 = 0.06 + if sur { 0.4 } else { 0.29 }; }
        let rx = borne((1.9 - self.regard.1) * 0.22, -0.45, 0.42); let ry = borne(self.regard.0 * 0.16, -0.5, 0.5); let q = &mut m[self.tete]; q.r.0 += (rx - q.r.0) * amorti(dt, 7.); q.r.1 += (ry - q.r.1) * amorti(dt, 9.); q.r.2 = libm::sin(t * 1.7) * 0.05 + if con { libm::sin(t * 9.) * 0.1 } else { 0. }; q.p.1 = 1.32 + libm::sin(t * 2.2) * 0.02; if let Some(s) = m.sculpte(self.tete) { s.vivre(dt, if con { Humeur::Joie } else if sur { Humeur::Peur } else { Humeur::Calme }, 0., 0., 0.); }
    }
}
