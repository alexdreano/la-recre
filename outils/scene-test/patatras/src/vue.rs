//! Ce qu'on voit : le parc, l'animal, la caméra, la poussière et les pétales. Fait avancer les règles à pas fixe et tient l'image à jour ; la page n'a plus qu'à donner les touches et à jouer les sons.
use crate::{corps::*, parc::{self, moments}, plan::*, planche, regles::{touches as t_, *}}; use scene_paf::{betes::bete::{deballer, ranger}, chantier, decor::{self, Decor, Zone}, geo::*, heures::{self, teinte, Moment}, horloge::{De, Horloge}, scene::*, table::Regles}; use std::{collections::HashMap, f64::consts::PI};
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Ecran { Accueil, Jeu, Pause }

/* ── Poussière, étincelles, étoiles, pétales ── */
const N_VENT: usize = 70; const N_ECLATS: usize = 230; const TOUS: usize = N_VENT + N_ECLATS;
#[derive(Clone, Copy, Default)] struct Eclat { p: V, v: V, vie: f64, duree: f64, g: f64, frein: f64, taille: f64, forme: f64, tour: f64, vrille: f64, force: f64, gonfle: f64, c: [f32; 3] }
struct Eclats { l: Vec<Eclat>, i: usize, d: De }
impl Eclats {
    fn un(&mut self, mut e: Eclat) { e.duree = e.vie; e.tour = self.d.entre(0., 6.); let k = self.i; self.l[k] = e; self.i = (k + 1) % N_ECLATS; }
    fn poussiere(&mut self, p: V, k: f64, n: usize, v: V) { let c = teinte("#ffe9d8"); for _ in 0..n { let d = &mut self.d; let a = d.entre(0., 6.28); let (x, z) = (libm::cos(a), libm::sin(a)); let e = Eclat { p: p + V(x * 0.12, d.entre(0.03, 0.1), z * 0.12), v: V(x * d.entre(0.3, 1.2) * k + v.0 * 0.2, d.entre(0.2, 0.8) * k, z * d.entre(0.3, 1.2) * k + v.2 * 0.2), vie: d.entre(0.35, 0.7), taille: d.entre(0.16, 0.34) * (0.7 + k * 0.3), gonfle: 0.7, c, force: 0.5, frein: 2.6, ..Default::default() }; self.un(e); } }
    fn etincelles(&mut self, p: V, v: V, n: usize) { for i in 0..n { let c = teinte(["#ffb85c", "#ffe08a", "#ff8f5c"][(i + self.i) % 3]); let d = &mut self.d; let e = Eclat { p: p + V(0., 0.03, 0.), v: V(v.0 * d.entre(0.1, 0.5) + d.entre(-1., 1.), d.entre(0.4, 2.), v.2 * d.entre(0.1, 0.5) + d.entre(-1., 1.)), g: 6., vie: d.entre(0.25, 0.6), taille: d.entre(0.06, 0.13), forme: 3., c, force: 0.9, frein: 0.3, ..Default::default() }; self.un(e); } }
    fn etoiles(&mut self, p: V, n: usize) { for i in 0..n { let c = teinte(["#ffd45e", "#ff8fb1", "#8fe0d0", "#c8a8ff", "#fff0da"][i % 5]); let d = &mut self.d; let a = i as f64 / n as f64 * 6.28; let q = d.entre(1.4, 2.6); let e = Eclat { p: p + V(0., 0.5, 0.), v: V(libm::cos(a) * q, d.entre(1.2, 2.8), libm::sin(a) * q), g: 4., vie: d.entre(0.6, 1.1), taille: d.entre(0.13, 0.24), forme: 1., vrille: d.entre(-6., 6.), c, force: 0.9, frein: 1., ..Default::default() }; self.un(e); } }
    fn petales(&mut self, p: V, v: V, n: usize) { for i in 0..n { let c = teinte(["#ffb0cd", "#fff0f2", "#ffd9a0"][(i + self.i) % 3]); let d = &mut self.d; let e = Eclat { p: p + V(d.entre(-0.4, 0.4), 0.05, d.entre(-0.4, 0.4)), v: V(v.0 * 0.3 + d.entre(-0.8, 0.8), d.entre(0.6, 1.9), v.2 * 0.3 + d.entre(-0.8, 0.8)), g: 1.4, vie: d.entre(0.9, 1.7), taille: d.entre(0.07, 0.12), forme: 2., vrille: d.entre(-5., 5.), c, force: 0.9, frein: 1.4, ..Default::default() }; self.un(e); } }
    fn avancer(&mut self, dt: f64) { for e in self.l.iter_mut().filter(|e| e.vie > 0.) { e.vie -= dt; let f = libm::exp(-e.frein * dt); e.v = V(e.v.0 * f, e.v.1 * f - e.g * dt, e.v.2 * f); e.p += e.v * dt; e.tour += e.vrille * dt; } }
}
/// la réserve de points, dans la scène : place, couleur, (taille, tour), forme, force
fn poser_eclats(s: &mut Scene, d: &mut De) -> (usize, Vec<Forme>) {
    let tons = ["#ffb0cd", "#fff0f2", "#ffd9a0", "#ffc4d8"].map(teinte); let vent: Vec<(V, [f32; 3], f64)> = (0..N_VENT).map(|i| (V(d.un(), d.un(), d.un()), tons[i % 4], d.un())).collect(); let mut l: Vec<(&str, usize, Vec<f32>)> = vec![("position", 3, vec![-99.; TOUS * 3]), ("color", 3, vec![1.; TOUS * 3]), ("uv", 2, vec![0.; TOUS * 2]), ("s", 1, vec![0.; TOUS]), ("a", 1, vec![0.; TOUS])];
    for (i, (p, c, g)) in vent.iter().enumerate() { for (k, v) in [p.0, p.1, p.2].into_iter().enumerate() { l[0].2[i * 3 + k] = v as f32; l[1].2[i * 3 + k] = c[k]; } l[2].2[i * 2] = 0.05 + 0.04 * *g as f32; l[2].2[i * 2 + 1] = *g as f32; l[3].2[i] = 10.; l[4].2[i] = 0.95; }
    let attributs: HashMap<String, Attribut> = l.iter().map(|(nom, n, v)| (nom.to_string(), Attribut { n: *n, pas: *n, debut: 0, normalise: false, par_exemplaire: false, nombre: TOUS, donnees: decor::poser(&mut s.bin, "f32", &v.iter().flat_map(|x| x.to_le_bytes()).collect::<Vec<_>>()) })).collect();
    let mut m = decor::matiere("eclats", vec![], None); m.base = "propre".into(); m.transparente = true; m.profondeur = false; m.faces = "deux".into(); let o = decor::objet(&mut s.d, attributs, TOUS as u32, None, 1, m, 9., false); s.d.objets[o].genre = "points".into(); s.d.objets[o].parts[0].nombre = TOUS as u32; let g = s.d.objets[o].geometrie; for (nom, ..) in &l { s.changent.push((g, nom.to_string())); }
    (o, l.into_iter().map(|(nom, _, nombres)| Forme { geometrie: g, nom: nom.into(), nombres, change: true }).collect())
}

struct Camera { p: V, but: V, lacet: f64, angle: f64 }
pub struct Partie { pub jeu: Jeu, pub corps: Corps, pub ecran: Ecran, etat: Etat, horloge: Horloge, /// touches enfoncées depuis le dernier pas : un écran rapide n'en perd aucune
    gardees: u32, avant: Instant, cam: Camera, eclats: Eclats, zones: Vec<Zone>, moments: Vec<Moment>, /// 0 matin, 1 couchant, 2 soir ; `vers` : où l'on va
    heure: f64, vers: f64, z: [[f32; 4]; 2], planche: (usize, usize), decor: usize, t: f64, faits: Vec<Fait>, /// secondes depuis la dernière petite étoile d'étourdi
    orbite: f64, /// pour les photos : caméra posée à la main (œil, but, ouverture)
    pub fige: Option<(V, V, f64)> }
/// `fichier` : le parc, sa peinture, puis un animal (voir `ecrire`)
pub fn ouvrir(fichier: &[u8], graine: u64) -> Result<(Scene, Partie), String> {
    let (d, n) = Decor::lire(fichier)?.ok_or("décor absent")?; let (peinture, m) = parc::lire_peinture(&fichier[n..])?; let modele = deballer(&fichier[n + m..])?.into_iter().next().ok_or("animal absent")?; let mut de = De::nouveau(graine); let (mut s, zones) = parc::poser(&d, &peinture);
    let decor = (de.un() * 3.) as usize; let planche = planche::poser(&mut s, decor); let b = ranger(&mut s, &modele); let (o, formes) = poser_eclats(&mut s, &mut de); let _ = o; let mut etat = s.repos(); etat.attributs = formes; etat.couches[b.poils] = Some(12); let maillot = [[0.03, 0.35, 0.35], [0.87, 0.12, 0.08], [0.2, 0.14, 0.7]][(decor + 2) % 3]; for o in [b.peau, b.poils] { etat.teintes[o] = maillot; }
    let jeu = Jeu::nouveau(graine); let mut p = Partie { avant: Instant { p: jeu.p, corps: None, planche: None }, jeu, corps: Corps::nouveau(b, graine), ecran: Ecran::Accueil, etat, horloge: Horloge::nouvelle(PAS), gardees: 0, cam: Camera { p: V(DEPART.0 - 5., 2., DEPART.2), but: DEPART + V(0., 1., 0.), lacet: PI / 2., angle: 50. }, eclats: Eclats { l: vec![Eclat::default(); N_ECLATS], i: 0, d: De::nouveau(graine + 1) }, zones, moments: moments(), heure: 1., vers: 1., z: [d.zone, d.heures.as_ref().ok_or("décor sans heures")?.zone], planche, decor, t: 0., faits: vec![], orbite: 0., fige: None }; p.montrer(0., 0., 0, 16. / 9.); Ok((s, p))
}
impl Partie {
    /// 0 matin, 1 couchant, 2 soir. `vite` : tout de suite
    pub fn moment(&mut self, k: usize, vite: bool) { self.vers = k as f64; if vite { self.heure = self.vers; } }
    pub fn commencer(&mut self) { let g = (self.eclats.d.un() * 1e9) as u64; self.jeu = Jeu::nouveau(g); self.depart(); self.ecran = Ecran::Jeu; }
    /// retour au point de départ, sans perdre les points
    pub fn revenir(&mut self) { self.jeu.revenir(); self.depart(); }
    fn depart(&mut self) { self.avant = Instant { p: self.jeu.p, corps: None, planche: None }; self.corps.neuf(); self.cam.lacet = PI / 2.; }
    pub fn pause(&mut self, oui: bool) { self.ecran = if oui { Ecran::Pause } else { Ecran::Jeu }; }
    pub fn objet_planche(&self) -> usize { self.planche.0 }
    /// compte l'enchaînement en cours : avant de quitter
    pub fn encaisser(&mut self) { self.jeu.encaisser(); }
    fn instant(&self) -> Instant { Instant { p: self.jeu.p, corps: self.jeu.corps.as_ref().map(|c| c.p), planche: self.jeu.planche.map(|b| b.p) } }

    /// tout placer pour l'image ; `a` : entre le dernier pas et le suivant
    fn montrer(&mut self, dt: f64, a: f64, touches: u32, aspect: f64) {
        self.t += dt; let (b, c) = (self.avant, self.instant()); let entre = |x: V, y: V| if (y - x).long() > 0.6 { y } else { x.vers(y, a) }; let ici = Instant { p: entre(b.p, c.p), corps: c.corps.map(|q| b.corps.map_or(q, |p| std::array::from_fn(|i| entre(p[i], q[i])))), planche: c.planche.map(|q| b.planche.map_or(q, |p| entre(p, q))) };
        self.corps.animer(dt, &self.jeu, &ici, touches, self.ecran == Ecran::Accueil); self.jeu.pose = self.corps.points; self.effets(dt, touches); self.camera(dt, ici.p, aspect);
        let e = &mut self.etat; e.temps = self.t as f32; let d = { let d = (self.vers - self.heure).rem_euclid(3.); if d > 1.5 { d - 3. } else { d } }; let pas = dt / 1.6; self.heure = if d.abs() <= pas { self.vers } else { self.heure + pas * d.signum() }.rem_euclid(3.); let centre = V(ici.p.0, haut(ici.p.0, ici.p.2).max(ici.p.1 - 1.5), ici.p.2); e.jour = Some(Box::new(heures::jour(&self.moments, self.heure, centre, 5., self.z[0], self.z[1])));
        e.matrices[self.planche.0] = self.corps.planche.m4(); e.uniformes = vec![(self.planche.1, planche::reglages(self.corps.roues, self.decor))]; // plus l'animal est petit à l'écran, moins sa fourrure a besoin de couches
        let grand = e.projection[5] as f64 / (ici.p + V(0., 0.6, 0.) - V(e.oeil[0] as f64, e.oeil[1] as f64, e.oeil[2] as f64)).long().max(0.5); let couches = borne(2. + 14. * grand, 6., 12.).round() as u32; e.couches[self.corps.b.poils] = Some(couches); e.os[self.corps.b.squelette] = self.corps.matrices(couches); e.net = Some((self.cam.p - ici.p).long() as f32 + 16.); decor::cacher(e, &self.zones, 400.); e.clair = 16.;
    }
    fn effets(&mut self, dt: f64, touches: u32) {
        let (p, v, sol) = (self.jeu.p, self.jeu.v, self.jeu.m == Mode::Sol); let faits = std::mem::take(&mut self.jeu.faits); let f = &mut self.eclats;
        for x in &faits { match x { Fait::Saut(_) => f.poussiere(p, 0.6, 5, NUL), Fait::Pose(k) => f.poussiere(p, 0.6 + k * 0.7, 4 + (k * 9.) as usize, NUL), Fait::Pousse => f.poussiere(p - self.jeu.f * 0.2, 0.35, 2, NUL), Fait::Chute(_) => { f.poussiere(p, 1.3, 14, v); f.petales(p, v, 8); } Fait::Rebond(_) => f.poussiere(V(p.0, haut(p.0, p.2), p.2), 0.8, 5, NUL), Fait::Gagne { pts, .. } if *pts >= 500. => { self.corps.joie = if *pts >= 1500. { 1.7 } else { 1.1 }; f.etoiles(p, 16.min(6 + (pts / 300.) as usize)); } _ => {} } } self.faits.extend(faits);
        if self.ecran == Ecran::Jeu { if self.jeu.m == Mode::Glisse && f.d.un() < dt * if self.jeu.g.is_some_and(|g| plan().rails[g.r].libre) { 80. } else { 40. } { f.etincelles(p, v, 1); } let s = v.long(); if sol && s > 5. && f.d.un() < dt * 2.2 { f.petales(p, v, 2); } if sol && touches & t_::BAS > 0 && s > 2. && f.d.un() < dt * 30. { f.poussiere(p, 0.5, 1, v); }
            if self.corps.humeur == Humeur::Etourdi { self.orbite -= dt; if self.orbite <= 0. { self.orbite = 0.13; let a = self.t * 6.; let (x, z) = (libm::cos(a), libm::sin(a)); let c = teinte(["#ffd45e", "#ff9fc0", "#9fe8d8"][(self.t * 7.) as usize % 3]); f.un(Eclat { p: self.corps.tete() + V(x * 0.36, 0.3, z * 0.36), v: V(-z * 0.8, 0.1, x * 0.8), vie: 0.5, taille: 0.14, forme: 1., vrille: 3., c, force: 0.95, frein: 0.5, ..Default::default() }); } } }
        // le jet du bassin
        if (V(self.cam.p.0, 0., self.cam.p.2) - V(ILOTS[0].x, 0., ILOTS[0].z)).long() < 34. && dt > 0. { let i = &ILOTS[0]; let c = teinte("#dff4ff"); let n = (dt * 90. + f.d.un()) as usize; for _ in 0..n { let d = &mut f.d; let a = d.entre(0., 6.28); let q = d.entre(0.25, 0.75); let y = d.entre(1.5, 2.1); f.un(Eclat { p: V(i.x, 2.2, i.z), v: V(libm::cos(a) * q, y, libm::sin(a) * q), g: 7., vie: 0.95, taille: 0.07, forme: 4., c, force: 0.8, ..Default::default() }); } }
        f.avancer(dt); let l = &mut self.etat.attributs; for (i, e) in f.l.iter().enumerate() { let k = i + N_VENT; if e.vie <= 0. { l[4].nombres[k] = 0.; l[0].nombres[k * 3 + 1] = -99.; continue; } let u = b01(e.vie / e.duree); for (q, v) in [e.p.0, e.p.1, e.p.2].into_iter().enumerate() { l[0].nombres[k * 3 + q] = v as f32; l[1].nombres[k * 3 + q] = e.c[q]; } l[2].nombres[k * 2] = (e.taille * if e.gonfle > 0. { 1. + (1. - u) * e.gonfle * 2. } else { (u * 3.).min(1.) }) as f32; l[2].nombres[k * 2 + 1] = e.tour as f32; l[3].nombres[k] = e.forme as f32; l[4].nombres[k] = (e.force * (u * 2.2).min(1.)) as f32; }
    }
    /// derrière et de côté, du côté du ventre : on voit la route et le visage. Debout, plus de côté encore
    fn camera(&mut self, dt: f64, p: V, aspect: f64) {
        let j = &self.jeu; let c = &mut self.cam; let k = |v: f64| amorti(dt, v); let debout = aspect < 1.; let (oeil, but, vite, angle); let t = self.t;
        if self.ecran == Ecran::Accueil { let a = libm::sin(t * 0.2) * 0.3 - 0.1; let l = if debout { 0. } else { (0.62 * aspect).min(1.1) }; but = V(p.0 - l, if debout { 0.3 } else { 0.7 }, p.2); oeil = V(but.0 + libm::sin(a) * 2.7, 0.86, p.2 + libm::cos(a) * 2.9); vite = 3.; angle = if debout { 58. } else { 42. }; }
        else {
            let s = j.v.long(); let tombe = j.m == Mode::Chute; let (hx, hz) = if tombe { (0., 0.) } else { (j.f.0, j.f.2) }; let hl = hx.hypot(hz); if j.m != Mode::Air && hl > 0.22 { let e = libm::atan2(hx, hz) - c.lacet; c.lacet += libm::atan2(libm::sin(e), libm::cos(e)) * k(if j.m == Mode::Glisse { 2. } else { 3.4 }); }
            let vert = j.a.as_ref().filter(|a| a.vert); let hi = vert.map_or(0., |a| b01((p.1 - a.y0.max(0.)) / 3.)); let loin = 2.35 + if tombe { 1.1 } else { s * 0.02 } + hi * 1.9; let cote = if j.m == Mode::Glisse { 0. } else { (if debout { 0.62 } else { 0.42 }) * loin * (1. - hi) }; let (sx, sz) = (libm::sin(c.lacet), libm::cos(c.lacet));
            let mut o = V(p.0 - sx * loin - sz * cote, p.1 + 1.15 - hi * 0.9, p.2 - sz * loin + sx * cote); if j.m == Mode::Glisse { o += V(-sz * 1.6, -0.3, sx * 1.6); } let av = if vert.is_some() { 0. } else { let m = if debout { 0.8 } else { 1.3 }; if j.m == Mode::Air || hl < 0.22 { m } else { m * b01((hx * sx + hz * sz) / hl) } };
            but = V(p.0 + sx * av, p.1 + 0.74, p.2 + sz * av); angle = if debout { 61. } else { 50. } + s * 1.1; o.0 = borne(o.0, -LIM.0, LIM.0); o.2 = borne(o.2, -LIM.1, LIM.1); o.1 = o.1.max(haut(o.0, o.2) + 0.7); oeil = o; vite = 7.;
        }
        let sec = t < 0.3; let e = if sec { 1. } else { k(vite) }; c.p.0 += (oeil.0 - c.p.0) * e; c.p.2 += (oeil.2 - c.p.2) * e; c.p.1 += (oeil.1 - c.p.1) * if sec { 1. } else { k(vite * 0.75) }; let jeu = self.ecran != Ecran::Accueil;
        if jeu { let (x, z) = (c.p.0 - p.0, c.p.2 - p.2); let l = x.hypot(z).max(1e-6); if l < 2.05 { c.p.0 = borne(p.0 + x / l * 2.05, -LIM.0, LIM.0); c.p.2 = borne(p.2 + z / l * 2.05, -LIM.1, LIM.1); } } // elle recule si l'animal revient vers elle
        for i in &ILOTS { let (x, z) = (c.p.0 - i.x, c.p.2 - i.z); let l = x.hypot(z).max(1e-6); let m = i.r + 0.55; if l < m { c.p.0 = i.x + x / l * m; c.p.2 = i.z + z / l * m; } } // jamais dans un massif
        let (a, b) = if sec { (1., 1.) } else { (k(14.), k(10.)) }; c.but.0 += (but.0 - c.but.0) * a; c.but.1 += (but.1 - c.but.1) * b; c.but.2 += (but.2 - c.but.2) * a; if jeu { c.but.1 = borne(c.but.1, but.1 - 0.45, but.1 + 0.6); c.p.1 = c.p.1.min(oeil.1 + 0.9); } c.p.1 = c.p.1.max(haut(c.p.0, c.p.2) + 0.35); c.angle += (angle - c.angle) * if sec { 1. } else { k(4.) };
        let (o, b, a) = self.fige.unwrap_or((c.p, c.but, c.angle)); (self.etat.vue, self.etat.projection) = chantier::regarder(o, b, a, aspect); self.etat.projection[10] = -(900. + 0.12) / (900. - 0.12); self.etat.projection[14] = -2. * 900. * 0.12 / (900. - 0.12); self.etat.pres = 0.12; self.etat.oeil = [o.0 as f32, o.1 as f32, o.2 as f32];
    }
}
impl Regles for Partie {
    fn avancer(&mut self, dt: f64, touches: u32, aspect: f64) {
        self.faits.clear(); if self.ecran == Ecran::Pause { return self.montrer(0., 1., touches, aspect); } let mut a = 1.; let dt = dt.clamp(0., 0.05);
        if self.ecran == Ecran::Jeu { let mut h = self.horloge; self.gardees |= touches; a = h.avancer(dt, |_| { self.avant = self.instant(); let t = touches | self.gardees; self.gardees = 0; self.jeu.pas(t); }); self.horloge = h; } self.montrer(dt, a, touches, aspect);
    }
    fn etat(&self) -> &Etat { &self.etat }
    /// une liste de [nom, nombres ou mots…]
    fn faits(&self) -> String { use serde_json::json; serde_json::Value::from(self.faits.iter().map(|f| match f { Fait::Saut(c) => json!(["saut", c]), Fait::Envol => json!(["envol"]), Fait::Pose(k) => json!(["pose", k]), Fait::Pousse => json!(["pousse"]), Fait::Accroche(b) => json!(["accroche", b]), Fait::Saisie => json!(["saisie"]), Fait::Flip => json!(["flip"]), Fait::Choc(f) => json!(["choc", f]), Fait::Chute(m) => json!(["chute", m]), Fait::Rebond(f) => json!(["rebond", f]), Fait::Planche => json!(["planche"]), Fait::Debout => json!(["debout"]), Fait::Figure { nom, n } => json!(["figure", nom, n]), Fait::Gagne { n, pts } => json!(["gagne", n, pts]), Fait::Perdu => json!(["perdu"]), Fait::Retour => json!(["retour"]) }).collect::<Vec<_>>()).to_string() }
    /// mode (0 sol, 1 air, 2 barre, 3 chute), points, points et nombre de figures de l'enchaînement, vitesse, place (x, y, z), pente (1 : plat), hauteur du sol, élan du saut
    fn tableau(&self) -> Vec<f64> { let j = &self.jeu; let c = j.combo.clone().unwrap_or_default(); vec![j.m as u8 as f64, j.score, c.pts, c.n as f64, j.v.long(), j.p.0, j.p.1, j.p.2, j.n.1, haut(j.p.0, j.p.2), j.crouch] }
}
