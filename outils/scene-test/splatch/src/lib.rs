//! Splatch : un monde tout blanc, des boules de peinture, et chaque objet assez peint s'éveille en couleur. Quatre mondes à la suite.
//! Règles, gestes et caméra ; le décor vient du relevé (`games/splatch/rust/`), dessiné par `vivant` ; la peinture est dans `atlas.rs`. Textes et sons sont à la page.
pub mod air; pub mod atlas; pub mod monde; pub mod objets; #[cfg(target_arch = "wasm32")] pub mod web;
use air::{Air, Boule}; use atlas::*; use libm::{atan2, cos, hypot, sin}; use monde::*; use std::f64::consts::PI; use vivant::*;
pub const COUL: [&str; 7] = ["#ff2e5b", "#ff8a14", "#ffd21a", "#27c95e", "#12a8ff", "#7b4bff", "#ff6fcb"];
/// temps entre deux boules, taille des taches, part du monde à éveiller pour gagner
const CADENCE: f64 = 0.135; const RAYON: (f64, f64) = (0.82, 1.12); const ASSEZ: f64 = 0.84; /// coulures à la fois
const COULURES: usize = 44;
/// gauche, droite, haut, bas, lancer
pub const GAUCHE: u32 = 1; pub const DROITE: u32 = 2; pub const HAUT: u32 = 4; pub const BAS: u32 = 8; pub const LANCER: u32 = 16;
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Ecran { Accueil, Jeu, Pause, Fin }
struct Coulure { n: N, p: V, d: V, c: [f64; 3], r: f64, v: f64, reste: f64, cum: f64 }
/// un monde du relevé
struct Lieu { g: N, neuf: Neuf, pousses: N, ciel: [[f64; 3]; 3], rond: bool, vise: Option<f64>, loin: f64, plonge: Option<f64> }
struct Doigt { id: i32, x: f64, y: f64, t: f64 }
/// la vue : angle, sa vitesse, distance, hauteur visée, plongée, glissement de l'image
pub struct Vue { pub a: f64, pub va: f64, pub d: f64, pub y: f64, pub p: f64, pub ox: f64, pub oy: f64, pub neuf: bool }
struct Manche { i: usize, eveils: usize, but: usize, fin: f64, depuis: f64, bot: f64, tour: usize, ciel: f64, prochain: f64, vers: f64, photo: bool, n: usize, t: f64, faits: usize, scrute: f64, lum: f64, reste: Vec<usize> }
pub struct Partie { m: Monde, lieux: Vec<Lieu>, els: Vec<Elem>, /// toutes les formes à peindre, et l'objet de chacune
    formes: Vec<N>, a_qui: Vec<(usize, usize)>, air: Air, atlas: Atlas, coulures: Vec<Coulure>, g: Manche, de: De, pub ecran: Ecran, t: f64, pub vue: Vue, vise: (f64, f64), vv: (f64, f64), clavier: bool, doigts: Vec<Doigt>, bouton: f64, cour: usize, /// images à attendre avant de jouer ; u8::MAX : le monde suivant n'est pas encore là
    change: u8, cam: Camera, aspect: f64, scene: usize, soleil: N, cu: [R; 5], leger: bool, une: bool, ombres: bool, vif: bool, pub souvenir: bool, faits: Faits, auto: bool }
/// la teinte d'une peinture, très claire : le lavis de l'éveil
fn lavis(c: usize, l: f64) -> [f64; 3] { objets::hsl(objets::ton(brute(COUL[c])), 0.95, l).map(|v| if v <= 0.04045 { v / 12.92 } else { libm::pow((v + 0.055) / 1.055, 2.4) }) }
pub fn ouvrir(fichier: &[u8], graine: u64, leger: bool) -> Result<Partie, String> {
    let m = Monde::ouvrir(fichier)?; let mut de = De::nouveau(graine); let n = m.plus["mondes"].as_array().ok_or("relevé sans mondes")?.len();
    let lieux: Vec<Lieu> = (0..n).map(|i| { let d = &m.plus["mondes"][i]; let g = m.n(&format!("mondes.{i}.G")); Lieu { g, neuf: Neuf::de(&m, g), pousses: m.n(&format!("mondes.{i}.pousse")), ciel: std::array::from_fn(|k| brute(d["ciel"][k].as_str().unwrap_or("#ffffff"))), rond: d["rond"].as_f64().unwrap_or(0.) > 0. || d["rond"].as_bool().unwrap_or(false), vise: d["vise"].as_f64(), loin: d["loin"].as_f64().unwrap_or(1.), plonge: d["plonge"].as_f64() } }).collect();
    let cu = ["uH", "uM", "uB", "uK", "uR"].map(|u| m.partage(&format!("cu.{u}"))); let (cam, scene, soleil) = (m.camera("cam"), m.scene("lieu"), m.n("soleil")); let air = Air::neuf(&m, lieux[0].pousses); let atlas = Atlas::neuf(&m);
    let g = Manche { i: 0, eveils: 0, but: 1, fin: 0., depuis: 0., bot: 0., tour: 0, ciel: 0., prochain: 0., vers: 0., photo: false, n: 0, t: 0., faits: 0, scrute: 0., lum: 0., reste: vec![] }; let de2 = De::nouveau(de.un().to_bits());
    let mut p = Partie { m, lieux, els: vec![], formes: vec![], a_qui: vec![], air, atlas, coulures: vec![], g, de: de2, ecran: Ecran::Accueil, t: 0., vue: Vue { a: 0., va: 0., d: 40., y: 1., p: 0.4, ox: 0., oy: 0., neuf: true }, vise: (0.5, 0.48), vv: (0., 0.), clavier: false, doigts: vec![], bouton: 0., cour: 7, change: 0, cam, aspect: 1.6, scene, soleil, cu, leger, une: false, ombres: true, vif: false, souvenir: false, faits: Faits::default(), auto: false }; p.charger(0); p.change = 0; p.animer(0.); Ok(p)
}
impl Partie {
    /* ── Mondes ── */
    /// ouvre un monde, tout blanc
    pub fn charger(&mut self, i: usize) {
        let i = i.min(self.lieux.len() - 1); let vieux = self.g.i; let m = &mut self.m; let l = &self.lieux[vieux]; l.neuf.remettre(m); for (k, l) in self.lieux.iter().enumerate() { m[l.g].vu = k == i; m[l.pousses].vu = k == i; }
        self.air.vider(m, self.lieux[vieux].pousses); self.air.vider(m, self.lieux[i].pousses); self.coulures.clear(); self.els = lire(m, i, &mut self.de); self.formes.clear(); self.a_qui.clear(); let mut l = vec![]; for (e, x) in self.els.iter().enumerate() { for (k, q) in x.pieces.iter().enumerate() { self.formes.push(q.n); self.a_qui.push((e, k)); l.push((q.n, x.mince)); } } self.atlas.charger(m, l);
        let c = self.lieux[i].ciel; for k in 0..3 { m.mettre(self.cu[k], &c[k]); } let g = &mut self.g; *g = Manche { i, but: (self.els.len() as f64 * ASSEZ).ceil() as usize, eveils: 0, fin: 0., depuis: 0., bot: 0., tour: 0, ciel: 0., prochain: 0., vers: 0., photo: false, n: 0, t: g.t, faits: g.faits, scrute: g.scrute, lum: -0.25, reste: vec![] };
        self.vue.a = -0.25; self.vue.va = 0.; self.vue.neuf = true; self.change = 2; self.lumiere(); self.faits.dire("monde", &[i as f64, self.g.but as f64]);
    }
    pub fn commencer(&mut self) { self.g.t = 0.; self.g.faits = 0; self.perdu(); self.vise = (0.5, 0.48); self.ecran = Ecran::Jeu; if self.g.i != 0 || self.g.n > 0 || self.els.iter().any(|e| e.choc != 0. || e.eveille) { self.charger(0); } self.change = 0; }
    pub fn pause(&mut self, oui: bool) { match (oui, self.ecran) { (true, Ecran::Jeu) => { self.ecran = Ecran::Pause; self.perdu(); } (false, Ecran::Pause) => self.ecran = Ecran::Jeu, _ => {} } }
    /// le monde est fini : 1 si un autre attend (à ouvrir avec `charger`), 2 si c'était le dernier ; 4 en plus si sa photo reste à prendre ; 0 si c'est trop tôt
    pub fn suivant(&mut self) -> u32 { if self.g.fin < 1.6 || self.change > 0 { return 0; } let photo = if std::mem::replace(&mut self.g.photo, true) { 0 } else { 4 }; self.perdu(); if self.g.i + 1 < self.lieux.len() { self.change = u8::MAX; photo | 1 } else { self.ecran = Ecran::Fin; photo | 2 } }
    /* ── Couleurs ── */
    pub fn choisir(&mut self, i: i32) { self.cour = i.rem_euclid(8) as usize; }
    fn couleur(&mut self) -> usize { if self.cour < 7 { return self.cour; } self.g.tour += 1; (self.g.tour - 1) % 7 }
    /* ── Viser et lancer. x et y : de 0 à 1, depuis le haut à gauche de l'image ── */
    /// la souris ou le doigt vise ; `bouton` : une flèche du bord est tenue (−1 à 1)
    pub fn viser(&mut self, x: f64, y: f64) { self.clavier = false; self.vise = (x, y); } pub fn tourner(&mut self, v: f64) { self.bouton = v; }
    /// un doigt se pose ; `seul` : le premier
    pub fn toucher(&mut self, id: i32, x: f64, y: f64, seul: bool) { if self.ecran != Ecran::Jeu || self.g.fin > 0. || self.change > 0 { return; } self.viser(x, y); if seul { self.doigts.clear(); } self.doigts.retain(|d| d.id != id); self.doigts.push(Doigt { id, x, y, t: CADENCE * 1.5 }); self.lancer(x, y, None); }
    pub fn glisser(&mut self, id: i32, x: f64, y: f64) { if let Some(d) = self.doigts.iter_mut().find(|d| d.id == id) { (d.x, d.y) = (x, y); } } pub fn lacher(&mut self, id: i32) { self.doigts.retain(|d| d.id != id); }
    /// l'écran a perdu les doigts
    pub fn perdu(&mut self) { self.doigts.clear(); self.bouton = 0.; }
    fn sous(&self, x: f64, y: f64) -> (V, Option<(Touche, usize)>) { let d = self.cam.rayon(x * 2. - 1., 1. - y * 2.); (d, self.m.rayon(self.cam.p, d, &self.formes, f64::MAX).map(|h| (h, self.a_qui[self.formes.iter().position(|n| *n == h.n).unwrap()].0))) }
    /// la boule suit le point touché, même s'il bouge
    pub fn lancer(&mut self, x: f64, y: f64, c: Option<usize>) {
        let ci = c.unwrap_or_else(|| self.couleur()) % 7; let (d, h) = self.sous(x, y); let dep = point(&self.cam.place(), V((x - 0.5) * 1.6, -2.6, -7.)); let mut b = Boule { p: dep, d: V(0., 0., 1.), dep, t: 0., ci, r: 0.3, dur: 0.75, cible: None, fin: self.cam.p + d * 44. + V(0., -6., 0.) };
        if let Some((h, e)) = h { b.cible = Some((e, h.n.0 as usize, point(&inverse(&self.m[h.n].monde), h.point), h.normale)); b.dur = 0.2 + h.distance * 0.0062; } self.air.boules.push(b); self.g.n += 1; self.dire("lance", &[]);
    }
    /// raconte à la page, pendant une partie seulement
    fn dire(&mut self, nom: &str, n: &[f64]) { if self.ecran == Ecran::Jeu { self.faits.dire(nom, n); } }
    fn voler(&mut self, dt: f64) {
        let mut i = self.air.boules.len(); while i > 0 { i -= 1; let de = &mut self.de; let b = &mut self.air.boules[i]; b.t += dt / b.dur; let u = b.t.min(1.); let a = b.p; let but = match b.cible { Some((_, n, l, _)) => point(&self.m[N(n as u32)].monde, l), None => b.fin }; b.p = b.dep + (but - b.dep) * u; b.p.1 += 4. * u * (1. - u) * 1.35; b.d = b.p - a; if b.d.dot(b.d) < 1e-6 { b.d = V(0., 0., -1.); } b.r = 0.2 + 0.1 * u; let (p, ci, fini) = (b.p, b.ci, b.t >= 1.);
            if de.un() < 0.55 { let v = V(de.entre(-0.4, 0.4), de.entre(-0.6, 0.2), de.entre(-0.4, 0.4)); self.air.goutte(p, v, teinte(COUL[ci]), 0.055, 0.35, -5., 0.); } if fini { let b = self.air.boules.remove(i); if let Some((e, n, _, nl)) = b.cible { self.eclabousser(e, N(n as u32), nl, b.ci, but); } } }
    }
    fn eclabousser(&mut self, e: usize, forme: N, nl: V, ci: usize, p: V) {
        let place = self.m[forme].monde; let n = diriger(&place, nl); let de = &mut self.de; let r = de.entre(RAYON.0, RAYON.1) * if de.un() < 0.12 { 1.18 } else { 1. }; let c = brute(COUL[ci]); self.atlas.poser(Jet::Tache(p, n, r), c); let el = &mut self.els[e]; el.vc += 2.1 / (el.rayon * 0.6).max(0.8); el.bouge = true; let (eveille, sol) = (el.eveille, el.sol); if self.ecran == Ecran::Jeu { self.faits.dire("tache", &[ci as f64, eveille as i32 as f64]); }
        let tg = if n.1.abs() > 0.9 { V(1., 0., 0.) } else { V(0., 1., 0.) }.croix(n).unit(); let bi = n.croix(tg); let de = &mut self.de;
        for _ in 0..11 { let (a, s, k) = (de.entre(0., 6.28), de.entre(1.2, 3.6), de.entre(0.6, 2.4)); let v = n * k + (tg * cos(a) + bi * sin(a)) * s + V(0., 1.2, 0.); let (g, vie) = (de.entre(0.04, 0.1), de.entre(0.35, 0.7)); self.air.goutte(p, v, teinte(COUL[ci]), g, vie, -11., 0.); }
        // coulures : sur ce qui penche, la peinture descend lentement
        if n.1 < 0.86 && n.1 > -0.75 { for _ in 0..2 + (de.un() * 3.) as usize { if self.coulures.len() >= COULURES { break; } let x = de.entre(-0.62, 0.62) * r; let q = p + tg * x + bi * (de.entre(-0.1, 0.1) * r); self.coulures.push(Coulure { n: forme, p: q, d: n, c, r: de.entre(0.05, 0.095), v: de.entre(0.7, 1.5), reste: r * de.entre(0.55, 0.95) * (1. - (x * x / r / r).min(0.9)).sqrt() + de.entre(0.1, 1.), cum: 0. }); } }
        if sol { for _ in 0..3 { let a = p + tg * self.de.entre(-0.75, 0.75) + bi * self.de.entre(-0.75, 0.75) + n; if let Some(h) = self.m.rayon(a, -n, &[forme], 2.) { let b = diriger(&place, h.normale); if b.1 > 0.3 || self.lieux[self.g.i].rond { self.air.pousser(&mut self.m, h.point, b, teinte(COUL[(ci + 3) % 7]), &mut self.de); } } } }
        self.couvrir(p, n, r, ci);
    }
    /// quels points de contrôle cette tache recouvre-t-elle ?
    fn couvrir(&mut self, p: V, n: V, r: f64, ci: usize) {
        for i in 0..self.els.len() { let e = &mut self.els[i]; if e.eveille || (e.centre - p).long() > r + e.rayon + 0.5 { continue; } let mut neuf = 0; for q in &mut e.pieces { let w = self.m[q.n].monde; let inv = inverse(&w); let a = point(&inv, p); let l = libm::pow(r * 0.8 / echelle(&w), 2.); let b = diriger(&inv, n); for o in &mut q.pts { if o.ok { continue; } let d = o.p - a; if d.dot(d) < l && (e.mince || o.n.dot(b) > -0.1) { o.ok = true; neuf += 1; } } }
            if neuf == 0 { continue; } match e.coups.iter_mut().find(|c| c.0 == ci) { Some(c) => c.1 += neuf, None => e.coups.push((ci, neuf)) } e.fait += neuf; if e.fait as f64 / e.total as f64 >= e.seuil { self.eveiller(i, p); } }
    }
    pub fn eveiller(&mut self, i: usize, p: V) {
        let e = &mut self.els[i]; if e.eveille { return; } let de = &mut self.de; e.eveille = true; e.appel = 0.; let mut l = e.coups.clone(); l.sort_by_key(|c| std::cmp::Reverse(c.1)); let c = l.first().map_or_else(|| (de.un() * 7.) as usize, |c| c.0); let d = l.get(1).map_or((c + 1) % 7, |c| c.0);
        e.lueur = 0.; e.front = 0.; for a in &e.mat { self.m.regler(*a, "uAppel", &[0.]); self.m.regler(*a, "uLave", &lavis(c, 0.74)); self.m.regler(*a, "uLave2", &lavis(d, 0.8)); self.m.regler(*a, "uFO", &[p.0, p.1, p.2]); self.m.regler(*a, "uFR", &[0.]); } e.vc -= 2.4; let (centre, ampleur, sorte) = (e.centre, e.rayon * if e.sol { 0.3 } else { 0.6 }, e.sorte.clone()); self.g.depuis = 0.; self.g.eveils += 1; self.faits.dire_mot("eveil", &[&sorte], &[self.g.eveils as f64, c as f64, (self.g.fin > 0.) as i32 as f64]);
        for i in 0..if self.g.fin > 0. { 10 } else { 26 } { let de = &mut self.de; let (a, h) = (de.entre(0., 6.28), de.entre(-0.2, 1.)); let k = (1. - h * h).sqrt(); let s = de.entre(2., 4.6); let u = V(cos(a) * k, h, sin(a) * k); let (r, vie) = (de.entre(0.06, 0.13), de.entre(0.6, 1.2)); self.air.goutte(centre + u * ampleur, u * s + V(0., 2., 0.), teinte(COUL[if l.len() > 1 && i % 2 > 0 { d } else { c }]), r, vie, -6., 0.); }
        if self.g.fin == 0. && self.g.eveils >= self.g.but { self.gagner(); }
    }
    /// assez de couleur : ce qui restait blanc s'éveille en cascade, et tout le monde fait la fête
    fn gagner(&mut self) { self.g.fin = 0.001; if self.ecran == Ecran::Jeu { self.g.faits = self.g.i + 1; self.perdu(); } self.dire("gagne", &[self.g.faits as f64]); self.g.reste = (0..self.els.len()).filter(|i| !self.els[*i].eveille).collect(); }
    fn couler(&mut self, dt: f64) {
        let (m, atlas) = (&self.m, &mut self.atlas); self.coulures.retain_mut(|c| {
            c.cum += c.v * dt * borne(c.reste * 2.2, 0.12, 1.); if c.cum < 0.055 { return true; } let l = std::mem::take(&mut c.cum); c.reste -= l; if c.reste <= 0. { return false; } let a = V(0., -1., 0.) + c.d * c.d.1; if a.long() < 0.25 { return false; }
            let Some(h) = m.rayon(c.p + a.unit() * l + c.d * 0.22, -c.d, &[c.n], 0.55) else { return false }; atlas.poser(Jet::Trait(c.p, h.point, c.r * if c.reste < 0.12 { 1.25 } else { 1. } + 0.035, c.n), c.c); c.p = h.point; c.d = ((c.d + diriger(&m[c.n].monde, h.normale)) * 0.5).unit(); true
        });
    }
    /* ── Robot : colorie tout seul derrière la fiche de départ, et sert aux essais ── */
    pub fn robot(&mut self) -> bool {
        let l: Vec<usize> = (0..self.els.len()).filter(|i| !self.els[*i].eveille).collect(); if l.is_empty() { return false; } for _ in 0..14 {
            let de = &mut self.de; let i = l[(de.un() * l.len() as f64) as usize]; let e = &self.els[i]; let q = &e.pieces[(de.un() * e.pieces.len() as f64) as usize]; if q.pts.is_empty() { continue; } let o = &q.pts[(de.un() * q.pts.len() as f64) as usize]; if o.ok { continue; } let w = self.m[q.n].monde; let b = point(&w, o.p); if diriger(&w, o.n).dot((self.cam.p - b).unit()) < 0.2 { continue; } let v = self.cam.projeter(b); if v.0.abs() > 0.97 || v.1.abs() > 0.95 { continue; }
            let (x, y) = ((v.0 + 1.) / 2., (1. - v.1) / 2.); if self.sous(x, y).1.is_none_or(|h| h.1 != i) { continue; } self.lancer(x, y, None); return true;
        } false
    }
    /// avance sans attendre ; `cadence` : boules lancées par le robot chaque seconde
    pub fn sim(&mut self, s: f64, cadence: f64, aspect: f64) { let mut r = 0.; let mut i = 0.; self.auto = true; while i < s * 60. && self.ecran != Ecran::Pause { r += cadence / 60.; if r >= 1. && self.g.fin == 0. { r -= 1.; self.bouton = if self.robot() { 0. } else { 1. }; } self.avancer(1. / 60., 0, aspect); i += 1.; } self.auto = false; self.bouton = 0.; }
    /* ── Une image ── */
    fn regles(&mut self, dt: f64, touches: u32) {
        let mut tv = self.bouton; if self.g.fin == 0. && self.change == 0 {
            self.g.t += dt; let k = |a: u32, b: u32| (touches & a > 0) as i32 as f64 - (touches & b > 0) as i32 as f64; let (dx, dy, a) = (k(DROITE, GAUCHE), k(BAS, HAUT), self.aspect); let q = amorti(dt, 11.); self.vv.0 += (dx * 1.05 * (1. / a).min(1.) - self.vv.0) * q; self.vv.1 += (dy * 1.05 * a.min(1.) - self.vv.1) * q; if dx != 0. || dy != 0. || touches & LANCER > 0 { self.clavier = true; }
            if self.clavier { let v = &mut self.vise; v.0 += self.vv.0 * dt; v.1 += self.vv.1 * dt; if v.0 > 0.88 { v.0 = 0.88; if dx > 0. { tv = 1.; } } if v.0 < 0.12 { v.0 = 0.12; if dx < 0. { tv = -1.; } } v.1 = borne(v.1, 0.1, 0.9); }
            self.g.prochain -= dt; if touches & LANCER > 0 && self.g.prochain <= 0. { self.lancer(self.vise.0, self.vise.1, None); self.g.prochain = CADENCE; } for i in 0..self.doigts.len() { let d = &mut self.doigts[i]; d.t -= dt; if d.t <= 0. { d.t = CADENCE; let (x, y) = (d.x, d.y); self.lancer(x, y, None); } } self.g.depuis += dt; self.appeler(dt);
        }
        let v = &mut self.vue; v.va += (tv * 1.55 - v.va) * amorti(dt, 7.); v.a += v.va * dt;
    }
    /// les derniers coins blancs se signalent : l'objet frémit et ses parties blanches luisent ; hors de vue, la flèche du bon côté bat
    fn appeler(&mut self, dt: f64) {
        self.g.scrute -= dt; if self.g.scrute >= 0. { return; } self.g.scrute = 0.4; self.g.vers = 0.; let a = self.vue.a; let ecart = |e: &Elem| { let d = e.angle - a; atan2(sin(d), cos(d)) }; for e in &mut self.els { e.sig = false; } if self.g.depuis <= 7. && self.g.eveils as f64 <= self.g.but as f64 * 0.6 { return; }
        let els = &mut self.els; let blancs: Vec<usize> = (0..els.len()).filter(|i| !els[*i].eveille).collect(); let reste: Vec<usize> = blancs.iter().copied().filter(|i| !els[*i].sol).collect(); let mut vus: Vec<usize> = reste.iter().copied().filter(|i| { let e = &els[*i]; ecart(e).abs() < 1.15 || hypot(e.centre.0, e.centre.2) < 2. }).collect(); let part = |i: &usize| els[*i].fait as f64 / els[*i].total.max(1) as f64; vus.sort_by(|a, b| part(b).total_cmp(&part(a))); for i in vus.iter().take(3) { els[*i].sig = true; }
        if vus.is_empty() { let l = if reste.is_empty() { &blancs } else { &reste }; if let Some(i) = l.iter().copied().min_by(|a, b| ecart(&els[*a]).abs().total_cmp(&ecart(&els[*b]).abs())) { if els[i].sol { els[i].sig = true; } else { self.g.vers = ecart(&els[i]).signum(); } } }
    }
    fn lumiere(&mut self) { let a = self.vue.a - 0.75; self.g.lum = self.vue.a; self.m[self.soleil].p = V(sin(a) * 17., 20., cos(a) * 17.); self.air.sale = true; }
    fn animer(&mut self, dt: f64) {
        self.t += dt; let (t, attente, fini) = (self.t, self.ecran == Ecran::Accueil, self.ecran == Ecran::Fin); let k = |v: f64| amorti(dt, v); if attente { self.vue.a += dt * 0.1; if !self.auto { self.g.bot -= dt; if self.g.bot < 0. && self.g.fin == 0. { self.g.bot = 0.42; self.robot(); } } } if fini || self.g.fin > 0. { self.vue.a += dt * 0.24 * b01(if fini { 1. } else { self.g.fin - 2.4 }); }
        if self.g.fin > 0. { let a = self.g.fin; self.g.fin += dt; let f = self.g.fin; if !self.g.reste.is_empty() && (a / 0.13).floor() != (f / 0.13).floor() { let i = self.g.reste.remove(0); let p = if self.els[i].sol { V(0., 0., 0.) } else { self.els[i].centre }; self.eveiller(i, p); }
            if (f < 7. || fini) && self.de.un() < dt * 5. { let de = &mut self.de; let (a, r) = (de.entre(0., 6.28), de.entre(2., 8.)); let q = V(cos(a) * r, de.entre(3., 8.), sin(a) * r); let c = teinte(COUL[(de.un() * 7.) as usize]); for _ in 0..16 { let (h, b) = (self.de.entre(-1., 1.), self.de.entre(0., 6.28)); let s = 2.6 * (1. - h * h).sqrt(); self.air.goutte(q, V(cos(b) * s, h * 2.6 + 1., sin(b) * s), c, 0.085, 1.1, -3., 0.); } } if !self.g.photo && f > 2.3 && self.ecran == Ecran::Jeu { self.g.photo = true; self.dire("photo", &[self.g.i as f64]); } }
        let mut vif = false; for e in &mut self.els { if e.eveille && e.front < 900. { e.front += dt * if e.sol { 11. } else { 6.5 }; if e.front > 26. { e.front = 999.; } for a in &e.mat { self.m.regler(*a, "uFR", &[e.front]); } } let sig = e.sig && !e.eveille; let s = if sig { sin(t * 5.2).max(0.) } else { 0. }; e.appel += (s * 0.07 - e.appel) * k(12.); let l = e.lueur; e.lueur += (if sig { 0.35 + s * 0.65 } else { 0. } - l) * k(10.); if e.lueur != l { for a in &e.mat { self.m.regler(*a, "uAppel", &[e.lueur]); } } e.avancer(&mut self.m, dt, &mut self.air, &mut self.de); vif |= e.vif(); }
        self.m.tout_placer(self.lieux[self.g.i].g); self.voler(dt); self.couler(dt); let but = b01(self.g.eveils as f64 / self.g.but as f64); self.g.ciel += (if self.g.fin > 0. { 1. } else { but * but * 0.62 } - self.g.ciel) * k(1.6); self.m.mettre(self.cu[3], &[self.g.ciel]); self.cadrer(dt); if (self.vue.a - self.g.lum).abs() > 0.004 { self.lumiere(); }
        self.air.avancer(&mut self.m, dt); self.atlas.avancer(&self.m, &mut self.de); if vif { self.une = !self.une; } if std::mem::take(&mut self.air.sale) || vif && (!self.leger || self.une) { self.ombres = true; } self.vif = vif; if let Some(d) = self.doigts.first() { self.vise = (d.x, d.y); }
    }
    /// le monde tourne sur lui-même, la lumière reste avec nous
    fn cadrer(&mut self, dt: f64) {
        let l = &self.lieux[self.g.i]; let debout = self.aspect < 1.; let fiche = self.ecran != Ecran::Jeu && self.ecran != Ecran::Pause; let fete = if self.g.fin > 0. { b01((self.g.fin - 0.8) / 2.) } else { 0. }; let dv = match (debout, fiche) { (true, true) => 48., (true, _) => 41. + 6. * fete, (_, true) => 33., _ => 28.5 + 2.5 * fete }; let pv = l.plonge.unwrap_or(if debout { 0.56 } else { 0.42 - 0.06 * fete }); let yv = l.vise.unwrap_or(1.15) - if fiche || debout { 0. } else { 0.35 };
        let ox = if fiche && !debout { -0.2 } else { 0. }; let oy = match (fiche, debout) { (true, true) => if self.ecran == Ecran::Fin { 0.29 } else { 0.2 }, (_, true) => 0.01, _ => 0. }; let v = &mut self.vue; let q = if std::mem::take(&mut v.neuf) { 1. } else { amorti(dt, 3.) }; v.d += (dv * l.loin - v.d) * q; v.p += (pv - v.p) * q; v.y += (yv - v.y) * q; v.ox += (ox - v.ox) * q; v.oy += (oy - v.oy) * q; self.placer();
    }
    pub fn placer(&mut self) { let v = &self.vue; let c = &mut self.cam; c.aspect = self.aspect; c.decale = [v.ox, v.oy]; c.p = V(sin(v.a) * cos(v.p) * v.d, v.y + sin(v.p) * v.d, cos(v.a) * cos(v.p) * v.d); c.vers(V(0., v.y, 0.)); }
    /// photo souvenir : le même cadrage pour tous, quel que soit l'écran ; la page garde les quatre tiers du milieu
    fn vue_souvenir(&self) -> Camera { let l = &self.lieux[self.g.i]; let (p, d, y, a) = (0.34, 29. * l.loin, l.vise.unwrap_or(1.2), self.vue.a); let mut c = self.cam; c.decale = [0.; 2]; c.p = V(sin(a) * cos(p) * d, y + sin(p) * d, cos(a) * cos(p) * d); c.vers(V(0., y, 0.)); if c.aspect < 4. / 3. { c.fov = 2. * libm::atan(libm::tan(c.fov * PI / 360.) * 4. / 3. / c.aspect) * 180. / PI; } c }
    /// objets du monde, éveillés, coulures, gouttes, boules, pousses, triangles à peindre
    pub fn compte(&self) -> Vec<usize> { let mut l = vec![self.els.len(), self.els.iter().filter(|e| e.eveille).count(), self.coulures.len()]; l.extend(self.air.combien()); l.push(self.atlas.attend()); l }
    pub fn els(&self) -> &[Elem] { &self.els }
    pub fn mondes(&self) -> usize { self.lieux.len() }
}
impl Regles for Partie {
    fn avancer(&mut self, dt: f64, touches: u32, aspect: f64) { let dt = if dt.is_finite() { dt.clamp(0., 0.04) } else { 0. }; if aspect != self.aspect { if (aspect < 1.) != (self.aspect < 1.) { self.vue.neuf = true; } self.aspect = aspect; self.m.mettre(self.cu[4], &[aspect, 1.]); } if self.ecran == Ecran::Pause { self.placer(); return; } if self.ecran == Ecran::Jeu { self.regles(dt, touches); } self.animer(dt); if self.change < u8::MAX { self.change = self.change.saturating_sub(1); } }
    fn monde(&mut self) -> &mut Monde { &mut self.m }
    fn image(&self) -> Image { Image::nue(&self.m, self.scene, if self.souvenir { self.vue_souvenir() } else { self.cam }, 1., self.t) }
    fn ombres(&mut self) -> bool { std::mem::take(&mut self.ombres) }
    fn peindre(&mut self, t: &mut Toile) { self.atlas.peindre(t, &self.m); }
    fn faits(&mut self) -> String { self.faits.json() }
    /// monde, éveils, but, objets, lancers, temps, fin, mondes faits, mire x et y (0 à 1), couleur prise (7 : arc-en-ciel), prochaine couleur de l'arc-en-ciel, côté à regarder, change-t-on de monde, angle, distance, plongée, hauteur
    fn tableau(&self) -> Vec<f64> { let (g, v) = (&self.g, &self.vue); vec![g.i as f64, g.eveils as f64, g.but as f64, self.els.len() as f64, g.n as f64, g.t, g.fin, g.faits as f64, self.vise.0, self.vise.1, self.cour as f64, (g.tour % 7) as f64, g.vers, (self.change > 0) as i32 as f64, v.a, v.d, v.p, v.y] }
}
#[cfg(test)] mod essais;
