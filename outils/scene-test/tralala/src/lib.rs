//! Tralala : les notes arrivent sur les quatre lames d'un grand marimba, on les joue en rythme. Un morceau au hasard à chaque partie, et on ne perd jamais.
//! Le décor vient du relevé (`games/tralala/rust/`), dessiné par `vivant`. Textes et sons sont à la page : elle donne l'heure de la musique (`horloge`), le moteur dit quoi jouer (`faits`).
pub mod bete; pub mod decors; pub mod gestes; pub mod morceaux; pub mod scene; #[cfg(target_arch = "wasm32")] pub mod web;
use bete::*; use gestes::Gestes; use libm::{floor, sin}; use morceaux::*; use scene::*; use std::f64::consts::PI; use vivant::*;
/* ── Réglages faciles à retoucher ── */
/// secondes de vol d'une note, tolérance, tolérance d'un « parfait »
const APPROCHE: f64 = 1.75; const LARGEUR: f64 = 0.17; const PARFAIT: f64 = 0.065; const ZF: f64 = LONG - 4.2; const VIT: f64 = ZF / APPROCHE;
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Ecran { Accueil, Jeu, Pause, Fin }
/// ce qu'une note devient pendant la partie ; `la` : quand le robot lâche ; `sort` : son tirage ; `rp` : le prochain coup d'un roulement
#[derive(Clone, Default, Debug)] struct Sort { fait: bool, tient: bool, perdu: bool, objet: Option<usize>, la: f64, sort: Option<f64>, rp: usize }
#[derive(Clone, Copy)] struct Vue { p: V, a: V, f: f64 }
pub struct Partie {
    m: Monde, s: Podium, bete: Musicien, gestes: Gestes, morceau: Morceau, suivant: usize, sac: Vec<usize>, force: Option<usize>, impose: Option<usize>, neuf: bool, notes: Vec<Note>, etat: Vec<Sort>,
    /// l'instant du morceau ; `heure` : celui que donne la musique, s'il y en a une
    pub t: f64, heure: Option<f64>, pub points: f64, affiche: f64, pub serie: u32, pub max: u32, pub ok: u32, i: usize, section: Option<usize>, elan: f64, bouh: f64, bat: f64, temps: f64,
    pub ecran: Ecran, cam: Camera, vue: Option<Vue>, tactile: bool, de: De, faits: Faits, /// part des notes que joue le robot ; négatif : pas de robot
    pub robot: f64, fenetre: f64, densite: f64,
}
pub fn ouvrir(fichier: &[u8], graine: u64, leger: bool, aspect: f64) -> Result<Partie, String> {
    let mut m = Monde::ouvrir(fichier)?; let mut de = De::nouveau(graine); let s = Podium::nouveau(&mut m, leger, (de.un() * 1e12) as u64); let bete = Musicien::nouveau(&m); let cam = m.camera("cam");
    let mut p = Partie { s, bete, gestes: Gestes::nouveau(), morceau: Morceau::nouveau(0), suivant: 0, sac: vec![], force: None, impose: None, neuf: false, notes: vec![], etat: vec![], t: 0., heure: None, points: 0., affiche: 0., serie: 0, max: 0, ok: 0, i: 0, section: None, elan: 0., bouh: -9., bat: -99., temps: 0., ecran: Ecran::Accueil, cam, vue: None, tactile: leger, de, faits: Faits::default(), robot: -1., fenetre: 840., densite: 1., m }; p.cam.aspect = aspect; p.accueillir("", "", "", ""); p.animer(0.); Ok(p)
}
impl Partie {
    /// le morceau et l'animal du jour, jamais deux fois les mêmes de suite : `dernier` et `vieux` sont ceux d'avant ; `morceau` et `animal` les imposent
    pub fn accueillir(&mut self, morceau: &str, dernier: &str, animal: &str, vieux: &str) { self.faits = Faits::default(); self.sac.clear(); self.force = rang(morceau); self.impose = ESPECES.iter().position(|e| *e == animal); let i = self.tirer(rang(dernier)); self.morceau = Morceau::nouveau(i); self.s.ambiance(&mut self.m, i, true); self.inviter(ESPECES.iter().position(|e| *e == vieux)); self.faits.dire_mot("morceau", &[self.morceau.id], &[]); }
    fn tirer(&mut self, avant: Option<usize>) -> usize { if let Some(i) = self.force { return i; } if self.sac.is_empty() { self.sac = (0..MORCEAUX).collect(); for i in (1..MORCEAUX).rev() { let j = ((self.de.un() * (i + 1) as f64) as usize).min(i); self.sac.swap(i, j); } if self.sac.last().copied() == avant { self.sac.reverse(); } } self.sac.pop().unwrap() }
    fn inviter(&mut self, avant: Option<usize>) { let l: Vec<usize> = (0..ESPECES.len()).filter(|i| Some(*i) != avant).collect(); let i = self.impose.unwrap_or_else(|| l[((self.de.un() * l.len() as f64) as usize).min(l.len() - 1)]); let t = self.de.entre(0., 9.); self.bete.entre(&mut self.m, i, t); self.faits.dire_mot("animal", &[ESPECES[i]], &[]); }
    /// une partie : le même morceau si on recommence, le suivant après la fin
    pub fn commencer(&mut self) {
        if self.neuf { self.neuf = false; self.morceau = Morceau::nouveau(self.suivant); self.s.ambiance(&mut self.m, self.suivant, false); let q = self.bete.qui; self.inviter(Some(q)); } self.ranger(); self.notes = self.morceau.partition(); self.etat = vec![Sort::default(); self.notes.len()]; self.gestes.morceau(&self.notes);
        (self.t, self.heure, self.points, self.affiche, self.serie, self.max, self.ok, self.i, self.section, self.elan, self.bouh, self.bat) = (-3., None, 0., 0., 0, 0, 0, 0, None, 0., -9., -99.); self.ecran = Ecran::Jeu; for v in 0..4 { self.s.appui(v, false); }
        let mut l: Vec<i32> = self.notes.iter().flat_map(|n| std::iter::once(n.n).chain(n.suite.iter().map(|s| s.1))).collect(); l.sort(); l.dedup(); self.faits.dire("lames", &l.iter().map(|n| *n as f64).collect::<Vec<_>>()); let m = &self.morceau; self.faits.dire_mot("debut", &[m.id, m.nom], &[m.t[4], m.duree]);
    }
    pub fn pause(&mut self, oui: bool) { match (oui, self.ecran) { (true, Ecran::Jeu) => { if let Some(h) = self.heure.take() { self.t = h; } self.ecran = Ecran::Pause; self.lacher(); } (false, Ecran::Pause) => self.ecran = Ecran::Jeu, _ => {} } }
    /// où en est la musique, dans le temps du morceau ; sans elle, le temps suit celui des images
    pub fn horloge(&mut self, t: Option<f64>) { self.heure = t.filter(|t| t.is_finite()); }
    /// la hauteur de la page en points, et ses pixels par point : la taille des étincelles en dépend
    pub fn fenetre(&mut self, h: f64) { if h > 0. { self.fenetre = h; } } pub fn densite(&mut self, d: f64) { if d > 0. { self.densite = d; } }
    fn ranger(&mut self) { for e in &mut self.etat { if let Some(o) = e.objet.take() { self.s.rendre(&mut self.m, o); } } }
    /* ── Jeu ── */
    fn mult(&self) -> u32 { (1 + self.serie / 10).min(4) }
    /// la basse de l'accord du moment
    fn grave(&self) -> f64 { let b = self.morceau.accord(self.morceau.pas_a(self.t.max(0.))).basse; (48 + if b > 6 { b - 12 } else { b }) as f64 }
    fn gagne(&mut self, i: usize, juste: bool) {
        let n = &self.notes[i]; let v = n.v; let e = &mut self.etat[i]; e.fait = true; e.tient = n.tenue > 0.; self.ok += 1; self.serie += 1; self.max = self.max.max(self.serie); self.points += if juste { 100. } else { 70. } * self.mult() as f64; let n = &self.notes[i];
        self.faits.dire("note", &[n.n as f64, n.v as f64, if juste { 1. } else { 0.82 } * if n.deux { 0.6 } else { 1. }]); for s in &n.suite { self.faits.dire("suite", &[s.1 as f64, n.v as f64, s.0]); }
        self.s.touche(&mut self.m, v, juste, self.elan > 0.8); self.gestes.joue(i, n, self.t, &mut self.s.marimba); self.bete.frappe(0.7); if juste { self.bete.rire(0.35); } self.bete.chante(if juste { 1. } else { 0.6 }); if let Some(o) = self.etat[i].objet { let g = self.s.jeton(o).g; self.m[g].vu = false; }
        if self.serie % 25 == 0 { let a = self.morceau.accord(self.notes[i].pas); let l: Vec<f64> = std::iter::once(self.serie as f64).chain(a.sons().iter().map(|s| *s as f64)).collect(); self.faits.dire("bravo", &l); self.s.fete(&mut self.m, 0.6); self.bete.sauter(); }
    }
    fn rate(&mut self, i: usize) { let e = &mut self.etat[i]; e.fait = true; e.perdu = true; let s = std::mem::take(&mut self.serie); if !self.notes[i].deux && self.t - self.bouh > 0.5 { self.bouh = self.t; let g = self.grave(); self.faits.dire("rate", &[g]); } if s > 2 || self.de.un() < 0.4 { self.bete.oups(); } }
    /// un doigt sur la piste `v`, à l'instant `t` de la musique
    pub fn appuyer(&mut self, v: usize, t: Option<f64>) {
        if v > 3 { return; } self.s.appui(v, true); if self.ecran != Ecran::Jeu { return; } let t = t.filter(|t| t.is_finite()).or(self.heure).unwrap_or(self.t); let (mut b, mut d) = (None, LARGEUR); for i in self.i..self.notes.len() { let n = &self.notes[i]; if n.t > t + 0.3 { break; } let e = (n.t - t).abs(); if !self.etat[i].fait && n.v == v && e < d { b = Some(i); d = e; } }
        match b { Some(i) => self.gagne(i, d < PARFAIT), None => { let g = self.grave() + 12.; self.faits.dire("vide", &[g]); } }
    }
    pub fn relacher(&mut self, v: usize) { if v > 3 { return; } self.s.appui(v, false); let t = self.t; for (n, e) in self.notes.iter().zip(&mut self.etat) { if e.tient && n.v == v { e.tient = false; if n.t + n.tenue - t > 0.25 { e.perdu = true; } } } }
    fn lacher(&mut self) { for v in 0..4 { self.relacher(v); } }
    /// le robot : il joue juste, une part des notes
    fn jouer(&mut self) { let t = self.heure.unwrap_or(self.t); let part = self.robot; for i in self.i..self.notes.len() { if self.notes[i].t > t + 0.02 { break; } if !self.etat[i].fait { let u = match self.etat[i].sort { Some(u) => u, None => { let u = self.de.un(); self.etat[i].sort = Some(u); u } }; if u < part { self.appuyer(self.notes[i].v, None); self.etat[i].la = self.t + (self.notes[i].tenue + 0.02).max(0.1); } } } for i in 0..self.notes.len() { if self.etat[i].la > 0. && self.t >= self.etat[i].la { self.etat[i].la = 0.; self.relacher(self.notes[i].v); } } }
    fn mesurer(&mut self, dt: f64) {
        // l'horloge du son avance par petits sauts : l'image la suit en douceur
        self.t = match self.heure { Some(r) => { let l = self.t + dt; if (l - r).abs() > 0.05 { r } else { l + (r - l) * 0.12 } } None => self.t + dt }; let t = self.t; let mult = self.mult() as f64;
        for i in self.i..self.notes.len() {
            let (nt, v, tenue) = { let n = &self.notes[i]; (n.t, n.v, n.tenue) }; if nt > t + 0.1 { break; } if !self.etat[i].fait && t - nt > LARGEUR { self.rate(i); }
            if self.etat[i].tient { self.points += dt * 120. * mult; self.s.tenir(v); self.rouler(i); if t >= nt + tenue { self.etat[i].tient = false; let x = self.s.x(v); self.s.onde(&mut self.m, x, 0., PISTES[v], 1.15, 0.4, 0.36, v); self.s.confetti(&mut self.m, V(x, 0.4, 0.), "#fff1b8", V(0., 7., -1.), 1.4, 0.1); } }
        }
        while self.i < self.etat.len() && { let e = &self.etat[self.i]; e.fait && !e.tient && e.objet.is_none() } { self.i += 1; }
        let b = floor(self.morceau.battement(t) / 4.).max(0.) as usize; if t > 0. && let Some(b) = self.morceau.mesures.get(b).copied() && Some(b.k) != self.section { let avant = b.debut.checked_sub(1).map(|i| self.morceau.mesures[i].style); if self.section.is_some() && b.style == Style::Fete && avant != Some(Style::Fete) { self.s.fete(&mut self.m, 0.5); self.bete.sauter(); } self.section = Some(b.k); }
        self.elan += ((self.serie as f64 / 30.).min(1.) - self.elan) * amorti(dt, 3.); if t > self.morceau.duree + 0.4 { return self.finir(); } self.affiche += (self.points - self.affiche) * amorti(dt, 12.);
    }
    fn finir(&mut self) { self.ecran = Ecran::Fin; self.heure = None; self.lacher(); self.s.fete(&mut self.m, 1.4); self.bete.sauter(); self.neuf = true; let i = rang(self.morceau.id); self.suivant = self.tirer(i); let id = Morceau::nouveau(self.suivant).id; self.faits.dire_mot("suivant", &[id], &[]); let p = self.ok as f64 / self.notes.len() as f64; let e = if p > 0.9 { 3. } else if p > 0.65 { 2. } else { 1. }; let a = self.morceau.accord(self.morceau.pas - 1); self.faits.dire("fin", &[self.points, e, a.pc as f64]); }
    /// une note tenue : un roulement de maillets, calé sur les doubles croches, tant que l'enfant garde le doigt
    fn rouler(&mut self, i: usize) { if self.heure.is_none() { return; } let (m, n, e) = (&self.morceau, &self.notes[i], &mut self.etat[i]); if e.rp == 0 { e.rp = (n.pas + 1).max(m.pas_a(self.t) + 1); } while m.t[e.rp] < self.t + 0.1 && m.t[e.rp] < n.t + n.tenue - 0.02 { let u = (m.t[e.rp] - n.t) / n.tenue; self.faits.dire("roule", &[n.n as f64, n.v as f64, 0.26 + 0.2 * sin(u * PI), m.t[e.rp]]); e.rp += 1; } }
    /// les notes à l'écran : elles jaillissent du marimba et glissent jusqu'aux cibles
    fn glisser(&mut self, dt: f64) {
        let t = self.t; let grand = self.s.grand; for i in self.i..self.notes.len() {
            let n = &self.notes[i]; let d = n.t - t; if d > APPROCHE { break; } let fin = n.t + n.tenue - t; let e = &mut self.etat[i]; if e.fait && !e.perdu && !e.tient || fin < -0.35 { if let Some(o) = e.objet.take() { self.s.rendre(&mut self.m, o); e.fait = true; } continue; }
            let o = *e.objet.get_or_insert_with(|| self.s.prendre(&mut self.m, n.v)); let x = self.s.x(n.v); let u = 1. - d / APPROCHE; let k = (u * 5.).min(1.); let z = if e.tient { 0. } else { -d * VIT }; let q = k - 1.; let r = 1. + 2.2 * q * q * q + 1.2 * q * q; let p = if e.perdu { (1. - (t - n.t - if n.tenue > 0. { 0. } else { LARGEUR }) * 5.).max(0.) } else { 1. }; let i = i as f64;
            let j = self.s.jeton(o); let g = &mut self.m[j.g]; g.vu = !e.tient && (!e.fait || e.perdu); g.p = V(x, 0.22 + (1. - k) * 2.6 + 0.05 * sin(self.temps * 5. + i), z); g.r = V(0.36 - (1. - k) * 1.2, 0., sin(self.temps * 2.4 + i * 1.7) * 0.06); g.taille((grand * r * if e.perdu { 0.8 * p + 0.001 } else { 1. }).max(0.001));
            if n.tenue > 0. && p > 0. { let l = (fin * VIT).min(ZF) + z; let q = &mut self.m[j.t]; q.vu = l > 0.05 && !(e.perdu && n.t < t - 0.3); q.p = V(x, if z > -0.9 && z < 0.9 || e.tient { 0.33 } else { 0.06 }, z); q.e = V(0.5 * grand, 1., l.max(0.01)); j.on += (e.tient as i32 as f64 - j.on) * amorti(dt, 14.); let (a, on) = (j.trait_, j.on); self.m.regler(a, "l", &[l.max(0.01)]); self.m.regler(a, "on", &[on]); } else { self.m[j.t].vu = false; }
        }
    }
    /* ── Chaque image ── */
    fn animer(&mut self, dt: f64) {
        self.temps += dt; let jeu = matches!(self.ecran, Ecran::Jeu | Ecran::Pause); let fin = self.ecran == Ecran::Fin; let bt = if jeu { self.morceau.battement(self.t) } else { self.temps * 1.7 }; let n = floor(bt); if n != self.bat { self.bat = n; if !jeu || self.t > -0.1 { self.s.temps((n as i64).rem_euclid(4) == 0); } } if jeu { self.glisser(dt); } else { self.ranger(); }
        let en = if jeu { self.elan } else if fin { 0.9 } else { 0.5 }; let etat = &self.etat; let cibles = self.gestes.vivre(dt, jeu.then_some(self.t), |i| etat[i].tient, &mut self.s.marimba, &mut self.de); self.bete.vivre(&mut self.m, dt, bt, en, &cibles, jeu);
        let m = &self.morceau; let pas = if jeu { let k = (n.max(0.) as usize) * 4; m.t[m.pas.min(k + 4)] - m.t[(m.pas - 4).min(k)] } else { 0.5 }; let pas = if pas > 0. { pas } else { m.t[4] }; self.s.pixels = self.fenetre * self.densite; self.filmer(dt, bt, jeu); let p = self.cam.p; self.s.vivre(&mut self.m, dt, bt, if jeu { self.elan } else if fin { 0.8 } else { 0.3 }, pas * VIT, p);
    }
    fn filmer(&mut self, dt: f64, bt: f64, jeu: bool) {
        let t = self.temps; let a = self.cam.aspect; let por = (1.7 - a).max(0.); let doigt = self.tactile; let b = if a < 1. { if jeu { Vue { p: V(0., if doigt { 8. } else { 7. }, if doigt { 11.6 } else { 9.5 }), a: V(0., 2.7, -8.), f: if doigt { 66. } else { 58. } } } else { Vue { p: V(sin(t * 0.25) * 0.4, 4.6, 2.5), a: V(0., 2.6, -16.8), f: 56. } } } else { match self.ecran { Ecran::Accueil => Vue { p: V(-2.1 + sin(t * 0.25) * 0.4, 4.3, -3.6 + por * 4.), a: V(-2.1, 5., -16.8), f: 48. }, Ecran::Fin => Vue { p: V(-2.2 + sin(t * 0.3) * 0.5, 3.4, -4.2 + por * 4.), a: V(-2.2, 5.2, -16.8), f: 48. }, _ => Vue { p: V(sin(bt * PI / 8.) * 0.12, if doigt { 5. } else { 5.3 }, if doigt { 7.4 } else { 8.2 }), a: V(0., if doigt { 1.75 } else { 1.5 }, -8.), f: 52. } } };
        let k = amorti(dt, 3.2); let q = self.vue.get_or_insert(b); q.p = q.p.vers(b.p, k); q.a = q.a.vers(b.a, k); q.f += (b.f - q.f) * k; self.cam.p = q.p; self.cam.fov = q.f - if jeu { self.s.coup * 0.35 } else { 0. }; self.cam.vers(q.a);
    }
}
impl Regles for Partie {
    // écran tourné en pause : la caméra se replace d'un coup
    fn avancer(&mut self, dt: f64, _: u32, aspect: f64) { let dt = if dt.is_finite() { dt.clamp(0., 0.05) } else { 0. }; let tourne = self.cam.aspect != aspect; self.cam.aspect = aspect; if self.ecran == Ecran::Pause { return self.filmer(if tourne { 9. } else { dt }, 0., true); } if self.ecran == Ecran::Jeu { if self.robot >= 0. { self.jouer(); } self.mesurer(dt); } self.animer(dt); }
    fn monde(&mut self) -> &mut Monde { &mut self.m }
    fn image(&self) -> Image { let mut i = Image::simple(self.s.id, self.cam, [36., 61., 217.], 2.6, 0.72 * 0.8, 1.1 * 0.95, 1.).a(self.temps); i.ombre = self.s.ombre(); i }
    fn faits(&mut self) -> String { self.faits.json() }
    /// points affichés, série, multiplicateur, part du morceau qui reste, élan ; x et y des quatre touches, de 0 à 1 ; les trois bords entre les pistes ; puis pour les essais : instant, points, réussies, en tout, plus longue série
    fn tableau(&self) -> Vec<f64> { let mut l = vec![self.affiche, self.serie as f64, self.mult() as f64, 1. - b01(self.t / self.morceau.duree), self.elan]; for v in 0..4 { let q = self.cam.projeter(V(self.s.x(v), 0., 0.95)); l.extend([q.0 * 0.5 + 0.5, 0.5 - q.1 * 0.5]); } for x in [-1., 0., 1.] { l.push(self.cam.projeter(V(x * self.s.large, 0.1, 0.)).0 * 0.5 + 0.5); } l.extend([self.t, self.points, self.ok as f64, self.notes.len() as f64, self.max as f64]); l }
}
#[cfg(test)] mod essais { use super::*;
    fn partie(graine: u64, morceau: &str, part: f64, aspect: f64) -> Partie { let mut p = ouvrir(include_bytes!("../../../../games/tralala/rust/leger.bin"), graine, true, aspect).unwrap(); p.accueillir(morceau, "", "", ""); p.commencer(); p.robot = part; p }
    fn finir(p: &mut Partie, a: f64) -> usize { let mut k = 0; while p.ecran != Ecran::Fin && k < 60 * 240 { p.avancer(1. / 60., 0, a); k += 1; for v in p.tableau() { assert!(v.is_finite()); } } for n in 0..p.m.noeuds.len() { let o = &p.m.noeuds[n]; assert!(o.p.long().is_finite() && o.rotation().iter().all(|v| v.is_finite()), "objet {n}"); } k }
    #[test] fn chaque_morceau_se_joue_jusqu_au_bout() { std::thread::scope(|s| { for id in ["ode", "cancan", "roi", "lune", "huit"] { s.spawn(move || { let mut p = partie(1, id, 1., 1.6); let n0 = p.m.noeuds.len(); let k = finir(&mut p, 1.6); eprintln!("{id} : {} s, {} points, {}/{}, série {}, {} objets de plus", k / 60, p.points.round(), p.ok, p.notes.len(), p.max, p.m.noeuds.len() - n0); assert!(p.ecran == Ecran::Fin && p.ok as usize == p.notes.len() && p.max == p.ok); let n1 = p.m.noeuds.len(); assert!(n1 < n0 + 80); p.commencer(); finir(&mut p, 0.5); assert!(p.m.noeuds.len() < n0 + 140); }); } }); }
    #[test] fn la_meme_graine_rejoue_la_meme_partie() { let t = |g| { let mut p = partie(g, "", 0.7, 0.5); finir(&mut p, 0.5); (p.morceau.id, p.bete.qui, p.points, p.ok, p.max) }; let (a, b, c) = (t(5), t(5), t(6)); assert_eq!(a, b); assert_ne!(a, c); assert!(a.3 > 30); }
    #[test] fn sans_jouer_on_finit_quand_meme() { let mut p = partie(3, "cancan", -1., 1.6); finir(&mut p, 1.6); assert!(p.ecran == Ecran::Fin && p.points == 0.); let f = p.faits(); assert!(f.contains("\"rate\"") && f.contains("[\"fin\",0.0,1.0")); }
    #[test] fn un_appui_compte_a_l_heure_de_la_musique() { let mut p = partie(2, "lune", -1., 1.6); let (t, v) = (p.notes[0].t, p.notes[0].v); p.horloge(Some(t - 0.3)); p.avancer(0., 0, 1.6); p.appuyer(v, Some(t - 0.3)); assert_eq!(p.ok, 0); p.appuyer(v, Some(t - 0.1)); assert_eq!((p.ok, p.points), (1, 70.)); p.pause(true); let avant = p.t; for _ in 0..60 { p.avancer(1. / 60., 0, 1.6); } assert_eq!(p.t, avant); p.pause(false); p.horloge(None); p.avancer(1. / 60., 0, 1.6); assert!(p.t > avant); }
    #[test] fn jamais_deux_fois_de_suite() { let mut p = partie(9, "", -1., 1.6); let (mut m, mut b) = (p.morceau.id, p.bete.qui); for _ in 0..25 { p.t = p.morceau.duree + 1.; p.finir(); p.commencer(); assert!(p.morceau.id != m && p.bete.qui != b); (m, b) = (p.morceau.id, p.bete.qui); } }
}
