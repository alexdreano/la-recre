//! Les outils dessinent tout seuls, un trait après l'autre : à l'accueil, et pour les œuvres de la galerie.
use crate::{oeuvres::{OEUVRES, Trait}, outils::Outil, traits::{Autour, Traits}}; use libm::hypot;
/// le nom de ses gestes : aucun doigt ne porte ce numéro
pub const DEMO: i32 = -7;
pub struct Demo { oeuvre: usize, l: Vec<Trait>, i: usize, j: usize, a: f64, t: f64, attente: f64, actif: bool, dernier: Option<(Outil, usize)>, vite: f64, duree: f64, /// où est l'outil, même entre deux traits
    pub place: Option<[f64; 2]> }
/// ce qu'elle demande : prendre un outil et une couleur ; un coup de tampon
pub enum Veut { Rien, Outil(Outil, usize), Tampon }
impl Demo {
    /// `duree` : en secondes, pour toute l'œuvre ; 0 : à l'allure d'une main
    pub fn nouvelle(oeuvre: usize, duree: f64, l: f64, h: f64, traits: &mut Traits) -> Demo { let mut d = Demo { oeuvre, l: vec![], i: 0, j: 0, a: 0., t: 0., attente: 0.5, actif: true, dernier: None, vite: 1.7, duree, place: None }; d.relancer(l, h, traits); d }
    pub fn fini(&self) -> bool { self.i >= self.l.len() }
    pub fn relancer(&mut self, l: f64, h: f64, traits: &mut Traits) {
        self.l = (OEUVRES[self.oeuvre].f)(l, h); let long = |q: &Trait| q.p.windows(2).map(|p| hypot(p[1][0] - p[0][0], p[1][1] - p[0][1])).sum::<f64>(); if self.duree > 0. { let change = self.l.windows(2).filter(|q| (q[0].o, q[0].c) != (q[1].o, q[1].c)).count() as f64; self.vite = (self.l.iter().map(|q| long(q) / q.v).sum::<f64>() / (self.duree - self.l.len() as f64 * 0.026 - change * 0.1).max(3.)).max(1.7); }
        (self.i, self.j, self.a, self.attente, self.actif, self.place, self.dernier) = (0, 0, 0., 0.5, true, None, None); traits.sec = true; // chaque couche a eu le temps de sécher
    }
    pub fn vivre(&mut self, a: &mut Autour, traits: &mut Traits, taille: &mut usize, dt: f64) -> Veut {
        if !self.actif || self.fini() { self.place = None; return Veut::Rien; } self.attente -= dt; if self.attente > 0. { return Veut::Rien; } let q = &self.l[self.i]; let lent = self.duree == 0.;
        if traits.geste(DEMO).is_none() {
            if self.dernier != Some((q.o, q.c)) { self.dernier = Some((q.o, q.c)); self.attente = if lent { 0.16 } else { 0.07 }; self.place = Some(q.p[0]); return Veut::Outil(q.o, q.c); }
            *taille = q.t; if let Some(m) = q.m { traits.motif = m; } if !traits.debut(a, DEMO, q.o, q.c, q.t, q.p[0][0], q.p[0][1], self.t, None) { return Veut::Rien; } self.place = Some(q.p[0]); self.j = 0; self.a = 0.; if q.p.len() == 1 { self.attente = 0.14; traits.fin(a, DEMO, false); self.i += 1; return Veut::Tampon; }
        }
        let mut r = q.v * self.vite * dt; while r > 0. && self.j < q.p.len() - 1 { let (b, c) = (q.p[self.j], q.p[self.j + 1]); let d = hypot(c[0] - b[0], c[1] - b[1]); let s = 0.09f64.min(r).min(d - self.a); self.a += s; r -= s.max(1e-4); self.t += s / q.v * 1000.; if d > 1e-6 { let k = self.a / d; let p = [b[0] + (c[0] - b[0]) * k, b[1] + (c[1] - b[1]) * k]; traits.bouge(DEMO, p[0], p[1], self.t, None); self.place = Some(p); } if self.a >= d - 1e-5 { self.a = 0.; self.j += 1; } }
        if self.j >= q.p.len() - 1 { traits.fin(a, DEMO, false); self.i += 1; self.attente = if lent { 0.05 } else { 0. }; self.place = self.l.get(self.i).map(|n| n.p[0]); } Veut::Rien
    }
    pub fn arreter(&mut self, a: &mut Autour, traits: &mut Traits) { self.actif = false; traits.sec = false; traits.fin(a, DEMO, false); self.place = None; }
}
