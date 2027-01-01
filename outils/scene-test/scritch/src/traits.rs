//! Le trait : les points du doigt, du stylet ou de la souris deviennent une courbe lisse et continue, puis la matière de l'outil.
use crate::{effets::*, encre::*, outils::{Outil, COULEURS}, supports::Support}; use libm::{cos, exp, hypot, sin}; use vivant::{De, V, borne, teinte};
pub const TAILLES: [f64; 3] = [0.55, 1., 1.95]; const BLANC: usize = 11;
/// rayon en unités, écart entre deux points en rayons, recette ; aucune : ce sont des poils
fn reglage(o: Outil) -> (f64, f64, Option<Genre>) { use Outil::*; match o { Crayon => (0.06, 0.3, Some(Genre::Crayon)), Feutre => (0.095, 0.22, Some(Genre::Feutre)), Craie => (0.15, 0.26, Some(Genre::Craie)), Gomme => (0.27, 0.22, Some(Genre::Gomme)), Eponge => (0.52, 0.16, Some(Genre::Eponge)), Aquarelle => (0.2, 0.28, Some(Genre::Eau)), Paillettes => (0.42, 0.5, Some(Genre::Paillette)), Tampon => (0.55, 1e9, Some(Genre::Tampon)), Brosse => (0.8, 0.35, Some(Genre::Goutte)), Pinceau => (0.17, 0.5, None), Doigt => (0.2, 0.34, None) } }
#[derive(Clone, Debug)] pub struct Geste { pub id: i32, pub o: Outil, pub coul: usize, pub taille: usize, pub r: f64, rang: usize, pub x: f64, pub y: f64, /// là où est vraiment le doigt
    pub rx: f64, pub ry: f64, appui: [f64; 3], milieu: [f64; 2], pub p: f64, pub v: f64, d: [f64; 2], reste: f64, pub longueur: f64, sortie: Vec<[f64; 6]>, pub age: f64, immobile: f64, graine: f64, charge: f64, neuf: bool, dern: [f64; 2], taper: f64, poils: [f64; 2], vide: bool }
impl Geste { /// à peine posé : un point
    pub fn fini(&self) -> bool { self.longueur < 0.16 && self.age < 0.42 } }
/// une goutte qui descend ; sans couleur : de l'eau
#[derive(Clone, Copy, Debug)] pub struct Goutte { pub x: f64, pub y: f64, v: f64, pub r: f64, pub coul: Option<usize>, pub t: f64, pub att: f64, phase: f64 }
/// ce dont un trait se sert
pub struct Autour<'a> { pub encre: &'a mut Encre, pub effets: &'a mut Effets, pub de: &'a mut De, pub monde: &'a dyn Fn(f64, f64) -> V }
pub struct Traits { pub gestes: Vec<Geste>, pub gouttes: Vec<Goutte>, libres: Vec<usize>, pub sup: &'static Support, /// pinceau, aquarelle : rincés, sans couleur
    pub propre: [bool; 2], pub motif: usize, /// chaque couche a eu le temps de sécher : les couleurs restent franches
    pub sec: bool, tactile: bool }
impl Traits {
    pub fn nouveaux(tactile: bool, sup: &'static Support) -> Traits { Traits { gestes: vec![], gouttes: vec![], libres: vec![7, 6, 5, 4, 3, 2, 1, 0], sup, propre: [false; 2], motif: 0, sec: false, tactile } }
    pub fn regler(&mut self, sup: &'static Support) { self.sup = sup; self.gouttes.clear(); }
    pub fn geste(&self, id: i32) -> Option<&Geste> { self.gestes.iter().find(|g| g.id == id) }
    /// comment chaque outil se fond dans le support
    fn fonte(&self, o: Outil, coul: usize) -> Fonte {
        let (s, blanc, c) = (self.sup, coul == BLANC, teinte(COULEURS[coul].1)); let cv = |v: f64| v.max(s.couvre); let f = Fonte { c, ..Default::default() }; let eau = 0.8;
        match o {
            Outil::Crayon => Fonte { mode: Some(0), couvre: if blanc { 0.9 } else { cv(0.34) }, matiere: [-1., 0., 0.8, 0.4], ..f }, Outil::Feutre => Fonte { mode: Some(0), couvre: if blanc { 0.94 } else { cv(0.03) }, matiere: [-1., 0., 0., 0.8], boit: 0.06 + s.buvard, ..f }, Outil::Craie => Fonte { mode: Some(0), couvre: 0.93, matiere: [0.13, 0., 1., 0.6], ..f }, Outil::Gomme => Fonte { mode: Some(1), force: 0.92, ..f },
            Outil::Eponge => if s.vitre { Fonte { mode: Some(1), force: 0.9, ..f } } else { Fonte { mode: Some(1), force: 0.86, eau: if s.boire > 0. || s.coule > 0. { 0.3 } else { 0.2 }, ..f } },
            Outil::Aquarelle => { let p = if self.propre[1] || blanc { 0. } else { 1. }; if s.vitre { Fonte { mode: Some(0), force: 0., eau, pig: 0.75 * p, ..f } } else if s.couvre > 0.8 { Fonte { mode: Some(1), force: 0.55, eau: 0.7, ..f } } else { Fonte { eau, pig: 0.62 * p, ..f } } }
            Outil::Paillettes => Fonte { mode: Some(2), ..f }, Outil::Tampon => Fonte { mode: Some(0), couvre: if blanc { 0.95 } else { cv(0.12) }, matiere: [-1., 0.25, 0., 0.8], ..f }, Outil::Brosse => Fonte { mode: Some(0), couvre: 0.97, matiere: [0.5, 1., 0., 1.], ..f }, _ => f,
        }
    }
    /// `t` : en millisecondes, dans la même horloge que `bouge` ; `p` : pression d'un stylet
    #[allow(clippy::too_many_arguments)] pub fn debut(&mut self, a: &mut Autour, id: i32, o: Outil, coul: usize, taille: usize, x: f64, y: f64, t: f64, p: Option<f64>) -> bool {
        if self.geste(id).is_some() { return false; } let Some(rang) = self.libres.pop() else { return false }; if self.gestes.is_empty() { a.encre.debut(); } let k = reglage(o);
        let mut g = Geste { id, o, coul, taille, r: k.0 * if o == Outil::Tampon { [0.7, 1., 1.5][taille] } else { TAILLES[taille] }, rang, x, y, rx: x, ry: y, appui: [x, y, t], milieu: [x, y], p: p.unwrap_or(0.62), v: 0., d: [1., 0.], reste: 0., longueur: 0., sortie: vec![], age: 0., immobile: 0., graine: a.de.un(), charge: 1., neuf: true, dern: [x, y], taper: 0., poils: [1., 0.], vide: o == Outil::Doigt || self.propre[0] };
        if k.2.is_none() { if g.vide { a.encre.charger(rang, [1.; 3], 0., 1., true); } else { a.encre.charger(rang, teinte(COULEURS[coul].1), 1., if self.sec { 1. } else { 0.84 }, false); } } if o == Outil::Tampon { let q = a.de.entre(-0.22, 0.22); g.d = [cos(q), sin(q)]; } emettre(&mut g, x, y); self.gestes.push(g); true
    }
    /// un nouveau point d'appui ; sans stylet, la pression vient de la vitesse
    pub fn bouge(&mut self, id: i32, x: f64, y: f64, t: f64, p: Option<f64>) {
        let Some(g) = self.gestes.iter_mut().find(|g| g.id == id) else { return }; if !(x.is_finite() && y.is_finite()) { return; } let d = hypot(x - g.rx, y - g.ry); if d < 0.004 { return; } let dt = (t - g.appui[2]).max(1.) / 1000.; g.v += (d / dt - g.v) * (dt * 30.).min(1.); (g.rx, g.ry) = (x, y); g.immobile = 0.;
        let but = p.unwrap_or_else(|| borne(1.02 - g.v / 34., 0.3, 1.)); g.p += (but - g.p) * if p.is_none() { 0.22 } else { 0.6 }; g.x += (x - g.x) * 0.82; g.y += (y - g.y) * 0.82; let (c, m) = ([g.appui[0], g.appui[1]], [(g.appui[0] + g.x) / 2., (g.appui[1] + g.y) / 2.]); courbe(g, c, m); g.milieu = m; g.appui = [g.x, g.y, t];
    }
    pub fn fin(&mut self, a: &mut Autour, id: i32, annule: bool) -> Option<Geste> { let i = self.gestes.iter().position(|g| g.id == id)?; let mut g = self.gestes.remove(i); if !annule { let (c, b) = ([g.appui[0], g.appui[1]], [g.rx, g.ry]); courbe(&mut g, c, b); } self.verser(a, &mut g); self.libres.push(g.rang); Some(g) }
    /// ce qui attend devient de la matière
    fn verser(&mut self, a: &mut Autour, g: &mut Geste) {
        if g.sortie.is_empty() { return; } let l = std::mem::take(&mut g.sortie); let (o, r, n) = (g.o, g.r, l.len() as f64); let s = self.sup; let der = l[l.len() - 1]; let k = reglage(o); let lent = if self.sec { 0.5 } else { 1. };
        if k.2.is_none() {
            let saut = (n / if self.tactile { 20. } else { 42. }).max(1.); if o == Outil::Doigt && s.vitre { let q: Vec<_> = l.iter().map(|p| [p[0], p[1], r * 0.86, 1., 1., 0., 0., 0.]).collect(); a.encre.poser(Genre::Lisse, &q, Fonte { mode: Some(0), force: 0., ..Default::default() }); }
            let mut i = 0.; while i < n { let p = l[(((i + saut).floor() - 1.) as usize).min(l.len() - 1)]; let (mut tx, mut ty) = (p[3], p[4]); if !g.neuf { let ps = tx * g.poils[0] + ty * g.poils[1]; let k = if ps < -0.3 { 1. } else { 0.45 }; tx = g.poils[0] + (tx - g.poils[0]) * k; ty = g.poils[1] + (ty - g.poils[1]) * k; let n = hypot(tx, ty); let n = if n > 0. { n } else { 1. }; tx /= n; ty /= n; } g.taper = (g.taper + 0.13).min(1.);
                let q = r * if o == Outil::Doigt { 1. } else { (0.62 + 0.5 * p[2]) * (0.72 + 0.28 * g.taper) }; let d = hypot(p[0] - g.dern[0], p[1] - g.dern[1]); let use_ = d / (13. + r * 34.) * lent; g.charge = (g.charge - use_).max(0.);
                let c = Coup { rang: g.rang, a: g.dern, b: [p[0], p[1]], t: [tx, ty], r: q, prend: if self.sec { 0.035 } else { 0.2 }, perte: use_, poudre: 0., vide: false, force: 1. }; a.encre.brosser(if g.vide { Coup { vide: true, poudre: 1., prend: if o == Outil::Doigt { 0.34 } else { 0.5 }, perte: 0.02, force: 0.8, ..c } } else { c }); g.poils = [tx, ty]; g.neuf = false; g.dern = [p[0], p[1]]; i += saut; }
            a.encre.frais = 40.; if !g.vide && s.coule > 0. && !self.sec && g.charge > 0.55 && g.v < 9. && a.de.un() < n * 0.006 * s.coule { let (x, r) = (g.dern[0] + a.de.entre(-0.5, 0.5) * r, a.de.entre(0.035, 0.06)); self.goutter(a.de, x, g.dern[1] - g.r * 0.5, Some(g.coul), r); }
        } else if o == Outil::Brosse {
            let mut pts = vec![]; for p in &l { let n = 5. + a.de.un() * 9.; for _ in 0..n.ceil() as usize { let q = a.de.un() * 6.283; let e = r * (-libm::log(1. - a.de.un() * 0.97)).sqrt() * 0.62; let t = 0.014 + 0.12 * libm::pow(a.de.un(), 7.) * (0.6 + g.taille as f64 * 0.5); pts.push([p[0] + cos(q) * e + p[3] * p[5] * 0.012, p[1] + sin(q) * e + p[4] * p[5] * 0.012, t, 1., 1., 0., a.de.un(), 0.]); } }
            a.encre.poser(Genre::Goutte, &pts, self.fonte(o, g.coul)); a.encre.frais = 40.; if s.coule > 0. { for p in &pts { if p[2] > 0.075 && a.de.un() < if self.sec { 0.12 } else { 0.5 } { self.goutter(a.de, p[0], p[1], Some(g.coul), p[2] * 0.5); } } }
        } else {
            let pts: Vec<[f64; 8]> = l.iter().map(|p| { let q = r * match o { Outil::Crayon => 0.8 + 0.5 * p[2], Outil::Feutre => 0.92 + 0.14 * p[2], Outil::Craie => 0.75 + 0.4 * p[2], Outil::Aquarelle => 0.6 + 0.75 * p[2], _ => 1. }; [p[0], p[1], q, p[2], p[3], p[4], g.graine + if o == Outil::Paillettes { a.de.un() } else { 0. }, self.motif as f64] }).collect(); a.encre.poser(k.2.unwrap(), &pts, self.fonte(o, g.coul));
            if s.coule > 0. && (o == Outil::Eponge || o == Outil::Aquarelle && s.vitre) && a.de.un() < n * 0.02 { let (x, q) = (der[0] + a.de.entre(-0.6, 0.6) * r, a.de.entre(0.03, 0.05)); self.goutter(a.de, x, der[1] - r * 0.6, (o == Outil::Aquarelle && !self.propre[1]).then_some(g.coul), q); }
        }
        if s.vitre && a.de.un() < n * 0.012 && o != Outil::Feutre && o != Outil::Crayon && (k.2.is_some() || g.vide) { let (x, q) = (der[0] + a.de.entre(-0.6, 0.6) * r, a.de.entre(0.028, 0.055)); self.goutter(a.de, x, der[1] - r * 0.7, None, q); }
        let w = (a.monde)(der[0], der[1]); let c = COULEURS[g.coul].1; match o {
            Outil::Craie if a.de.un() < 0.55 => a.effets.jet(a.de, w, 1, Jet { c: &[c], t: 0.16, d: 1., v: 0.35, haut: 0.35, ..Default::default() }), Outil::Gomme if a.de.un() < n * 0.22 => a.effets.jet(a.de, w, 1, Jet { c: &["#f2789f", "#e9a3ba", "#fbeee2"], t: 0.05, d: 2.2, v: 1.1, haut: 1.4, genre: 1, sol: w.1 + 0.01, ..Default::default() }),
            Outil::Paillettes => a.effets.jet(a.de, V(w.0, w.1 + 0.55, w.2), 5, Jet { c: &[c, "#fff3cf"], t: 0.045, d: 0.5, v: 0.8, haut: 0.1, genre: 2, etale: r * 0.6, sol: w.1 + 0.01 }), Outil::Brosse if a.de.un() < 0.8 => a.effets.jet(a.de, w, 2, Jet { c: &[c], t: 0.055, d: 0.45, v: 2.4, haut: 2.6, genre: 3, etale: 0.3, ..Default::default() }), _ => {}
        }
    }
    pub fn goutter(&mut self, de: &mut De, x: f64, y: f64, coul: Option<usize>, r: f64) { if self.gouttes.len() < 22 { self.gouttes.push(Goutte { x, y, v: 0., r, coul, t: 0., att: de.un() * 0.7, phase: de.un() * 9. }); } }
    fn couler(&mut self, encre: &mut Encre, dt: f64) {
        let s = self.sup; let mut i = self.gouttes.len(); while i > 0 { i -= 1; let g = &mut self.gouttes[i]; g.t += dt; if g.t < g.att { continue; } let k = sin(g.t * 1.7 + g.phase) + sin(g.t * 0.6 + g.phase * 2.); g.v += (if k > -0.4 { s.coule * (0.7 + g.r * 24.) } else { 0. } - g.v) * (dt * 3.).min(1.); let d = g.v * dt; g.y -= d; g.x += sin(g.y * 5. + g.phase) * d * 0.12; g.r -= d * if g.coul.is_some() { 0.012 } else { 0.0075 }; let g = *g; if g.r < 0.016 || g.y < -encre.h / 2. || g.t > 14. { self.gouttes.remove(i); continue; }
            if d > 0.0005 { let n = (d / (g.r * 0.5)).ceil().max(1.) as usize; let pts: Vec<_> = (0..n).map(|j| [g.x, g.y + d * j as f64 / n as f64, g.r * if g.coul.is_some() { 1. } else { 0.9 }, 1., 1., 0., g.phase, 0.]).collect(); match g.coul { Some(c) => encre.poser(Genre::Goutte, &pts, Fonte { mode: Some(0), c: teinte(COULEURS[c].1), couvre: 0.97, matiere: [0.55, 1., 0., 1.], ..Default::default() }), None => encre.poser(Genre::Lisse, &pts, if s.vitre { Fonte { mode: Some(0), force: 0., ..Default::default() } } else { Fonte { mode: Some(1), force: 0.35, ..Default::default() } }) } } }
    }
    pub fn rincer(&mut self, encre: &mut Encre) { for i in 0..8 { encre.charger(i, [1.; 3], 0., 1., true); } }
    pub fn vivre(&mut self, a: &mut Autour, dt: f64) {
        for i in 0..self.gestes.len() { let mut g = self.gestes[i].clone(); g.age += dt; g.immobile += dt; if g.immobile > 0.05 { g.v *= exp(-dt * 14.); }
            if g.immobile > 0.12 { if g.o == Outil::Feutre && self.sup.buvard > 0.04 { let k = 1. + self.sup.buvard * 3.4 * (1. - exp(-(g.immobile - 0.12) * 0.8)); a.encre.poser(Genre::Feutre, &[[g.x, g.y, g.r * k, 1., 1., 0., 0., 0.]], self.fonte(Outil::Feutre, g.coul)); } else if matches!(g.o, Outil::Brosse | Outil::Paillettes) || g.o == Outil::Aquarelle && g.immobile % 0.3 < dt { if g.o == Outil::Aquarelle { a.encre.masque_neuf(); } let (x, y) = (g.x, g.y); emettre(&mut g, x, y); } } self.verser(a, &mut g); self.gestes[i] = g; }
        self.couler(a.encre, dt);
    }
}
fn emettre(g: &mut Geste, x: f64, y: f64) { g.sortie.push([x, y, g.p, g.d[0], g.d[1], g.v]); }
/// une courbe douce du dernier milieu à b, tirée vers c, marchée à pas réguliers
fn courbe(g: &mut Geste, c: [f64; 2], b: [f64; 2]) {
    let a = g.milieu; let l = hypot(c[0] - a[0], c[1] - a[1]) + hypot(b[0] - c[0], b[1] - c[1]); if l < 1e-5 { return; } let pas = (g.r * reglage(g.o).1).max(0.006); let n = borne((l / pas * 2.).ceil() + 2., 2., 80.) as usize; let (mut px, mut py) = (a[0], a[1]);
    for i in 1..=n { let t = i as f64 / n as f64; let u = 1. - t; let f = |k: usize| u * u * a[k] + 2. * u * t * c[k] + t * t * b[k]; let (x, y) = (f(0), f(1)); let d = hypot(x - px, y - py); if d < 1e-6 { continue; } let (dx, dy) = ((x - px) / d, (y - py) / d); if g.o != Outil::Tampon { g.d = [dx, dy]; } let mut s = pas - g.reste; while s <= d { emettre(g, px + dx * s, py + dy * s); s += pas; } g.reste = d - (s - pas); g.longueur += d; (px, py) = (x, y); }
}
