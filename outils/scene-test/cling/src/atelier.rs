//! La construction : prendre un objet, le glisser, le tourner, le retourner, l'enlever, à la souris, au doigt ou au clavier ; annuler.
//! La page transmet des places en points de l'écran ; les poignées à dessiner sont dans `contour`.
use crate::{partie::*, physique::{LARG, recouvre}, pieces::*, scene::{Loupe, Rect}};
use libm::{atan2, cos, sin};
use std::{collections::HashSet, f64::consts::PI};

/// un moment de la construction, pour annuler
type Photo = (Vec<Pose>, [f64; 2], [f64; 2]);
#[derive(Clone, Copy, PartialEq)]
enum Pris { /// un objet déjà posé
    Pose(u32), /// un objet du plateau, pas encore sorti
    Neuf(Genre), /// au bac libre, la réserve et la tasse se déplacent
    Depart, But }
struct Tir { doigt: i32, x0: f64, y0: f64, touch: bool, quoi: Pris, bouge: bool, neuf: bool, retour: bool, ok: bool, dx: f64, dy: f64, x: f64, y: f64, avant: Photo }
struct Tour { doigt: i32, id: u32, a0: f64 }
#[derive(Default)]
pub struct Atelier { pub sel: Option<u32>, tir: Option<Tir>, tour: Option<Tour>, hist: Vec<Photo>, pub conseil: Option<Pose>, dernier: u32, colles: HashSet<u32>, molette: f64, clavier: f64, /// le plateau des objets, sur l'écran
    pub plateau: Rect }
impl Atelier {
    pub fn raz(&mut self) { *self = Atelier { dernier: self.dernier, plateau: self.plateau, molette: -9., clavier: -9., ..Atelier::default() }; }
    pub fn numero(&mut self) -> u32 { self.dernier += 1; self.dernier }
    pub fn peut(&self) -> bool { !self.hist.is_empty() }
    pub fn glisse(&self) -> bool { self.tour.is_some() || self.tir.as_ref().is_some_and(|t| t.bouge) }
    pub fn ok(&self) -> bool { self.tir.as_ref().is_none_or(|t| t.ok) }
    /// l'objet qu'on tient en l'air
    pub fn tenu(&self) -> Option<u32> { if self.glisse() { self.sel } else { None } }
    fn garder(&mut self, p: Photo) { self.hist.push(p); if self.hist.len() > 60 { self.hist.remove(0); } }
}
fn arrondi(v: f64) -> f64 { (v + 0.5).floor() } fn vingt(v: f64) -> f64 { arrondi(v * 20.) / 20. }
fn vers_poly(p: &Quad, x: f64, y: f64) -> f64 {
    let (mut d, mut dedans) = (1e9f64, true); for i in (0..8).step_by(2) { let (a, b, c, e) = (p[i], p[i + 1], p[(i + 2) % 8], p[(i + 3) % 8]); let (u, v) = (c - a, e - b); let t = (((x - a) * u + (y - b) * v) / (u * u + v * v)).clamp(0., 1.); if u * (y - b) - v * (x - a) < 0. { dedans = false; } d = d.min((x - a - u * t).hypot(y - b - v * t)); }
    if dedans { 0. } else { d }
}
impl Partie {
    /// un geste en cours s'arrête là, l'objet revient à sa place
    pub fn lacher_tout(&mut self) { if let Some(d) = self.at.tir.as_ref().map(|t| t.doigt).or(self.at.tour.as_ref().map(|t| t.doigt)) { self.deposer(d, 0., 0., true); } }
    fn photo(&self) -> Photo { (self.poses.clone(), self.n.depart, self.n.but) }
    pub fn noter(&mut self) { let p = self.photo(); self.at.garder(p); }
    fn rang(&self, id: u32) -> Option<usize> { self.poses.iter().position(|p| p.id == id) }
    pub fn choisie(&self) -> Option<Pose> { self.at.sel.and_then(|id| self.rang(id)).map(|i| self.poses[i]) }
    pub fn choisir(&mut self, id: Option<u32>) { if self.at.sel != id { self.at.sel = id; if id.is_some() { self.son("touche"); } } }

    /* ── Aimantation : une extrémité vient se coller à l'extrémité voisine ── */
    fn aimanter(&self, q: Pose) -> (Pose, bool) {
        let b = bouts(&q); if b.is_empty() { return (q, false); } let (mut best, mut dx, mut dy) = ((11. / self.sc.echelle()).max(0.26), 0., 0.);
        for o in self.poses.iter().filter(|o| o.id != q.id).chain(&self.n.fixes) { for [x, y] in bouts(o) { for [u, v] in &b { let d = (x - u).hypot(y - v); if d < best { (best, dx, dy) = (d, x - u, y - v); } } } }
        if dx != 0. || dy != 0. { (Pose { x: q.x + dx, y: q.y + dy, ..q }, true) } else { (Pose { x: vingt(q.x), y: vingt(q.y), ..q }, false) }
    }
    /// la place libre la plus proche de x, y, si elle n'est pas trop loin
    fn poser(&mut self, p: Pose, x: f64, y: f64, aim: bool, loin: f64) -> Option<Pose> {
        let l = obstacles(&self.n, &self.poses, Some(p.id)); let ici = Pose { x, y, ..p }; let (v, colle) = if aim { self.aimanter(ici) } else { (ici, false) }; let mut q = caser(&v, &l); if q.is_none() && colle { q = caser(&ici, &l); }
        let q = q.filter(|q| (q.x - x).hypot(q.y - y) <= loin)?; let c = colle && (q.x - v.x).hypot(q.y - v.y) < 0.08; if c { if self.at.colles.insert(p.id) { self.son("clic"); } } else { self.at.colles.remove(&p.id); } Some(q)
    }

    /* ── Prendre et glisser ── */
    /// l'objet sous ce point de l'écran
    pub fn sous(&self, x: f64, y: f64, touch: bool) -> Option<u32> { let [mx, my] = self.sc.vers_monde(x, y); let mut bd = if touch { 22. } else { 8. } / self.sc.echelle(); let mut b = None; for p in &self.poses { for q in emprise(p, 0.) { let d = vers_poly(&q, mx, my) - if self.at.sel == Some(p.id) { 0.06 } else { 0. }; if d < bd { bd = d; b = Some(p.id); } } } b }
    fn debut(&mut self, doigt: i32, x: f64, y: f64, touch: bool, quoi: Pris, d: [f64; 2], o: [f64; 2]) { let avant = self.photo(); self.at.tir = Some(Tir { doigt, x0: x, y0: y, touch, quoi, bouge: false, neuf: false, retour: false, ok: true, dx: d[0], dy: d[1], x: o[0], y: o[1], avant }); }
    pub fn prendre(&mut self, doigt: i32, x: f64, y: f64, touch: bool) {
        if !self.actif() || self.at.tir.is_some() || self.at.tour.is_some() { return; } let m = self.sc.vers_monde(x, y);
        if let Some(id) = self.sous(x, y, touch) { self.choisir(Some(id)); let p = self.poses[self.rang(id).unwrap()]; return self.debut(doigt, x, y, touch, Pris::Pose(id), [p.x - m[0], p.y - m[1]], [p.x, p.y]); }
        if self.n.libre { for (q, c, l) in [(Pris::Depart, self.n.depart, 0.7), (Pris::But, self.n.but, 1.1)] { if (m[0] - c[0]).abs() < l && m[1] > c[1] - 0.5 && m[1] < c[1] + 1.7 { self.debut(doigt, x, y, touch, q, [c[0] - m[0], c[1] - m[1]], [0.; 2]); return self.choisir(None); } } }
        self.choisir(None); self.tape(m);
    }
    /// vrai si l'objet du plateau peut sortir
    pub fn saisir(&mut self, k: Genre, doigt: i32, x: f64, y: f64, touch: bool) -> bool { if !self.actif() || self.at.tir.is_some() || self.at.tour.is_some() { return false; } if self.reste(k) < 1 { self.son("non"); return false; } self.debut(doigt, x, y, touch, Pris::Neuf(k), [0.; 2], [0.; 2]); true }
    /// la poignée autour de l'objet choisi
    pub fn pivoter(&mut self, doigt: i32, x: f64, y: f64) { let Some(p) = self.choisie() else { return }; if !self.actif() || self.at.tir.is_some() { return; } self.noter(); let m = self.sc.vers_monde(x, y); self.at.tour = Some(Tour { doigt, id: p.id, a0: p.a - atan2(m[1] - p.y, m[0] - p.x) * 180. / PI }); }
    fn loupe(&mut self, x: f64, touch: bool, id: u32) { if !touch { return; } let Some(i) = self.rang(id) else { return }; let (p, [w, h]) = (self.poses[i], self.sc.fenetre); let r = (w * 0.19).min(78.); self.sc.loupe = Some(Loupe { x: p.x, y: p.y, r, ex: if x > w / 2. { r + 14. } else { w - r - 14. }, ey: if h > w { 66. + r } else { r + 62. } }); }
    pub fn glisser(&mut self, doigt: i32, ex: f64, ey: f64, touch: bool) {
        if let Some(t) = self.at.tour.as_ref().filter(|t| t.doigt == doigt) { let (id, a0) = (t.id, t.a0); let m = self.sc.vers_monde(ex, ey); let Some(i) = self.rang(id) else { return }; let p = self.poses[i]; self.tourner(id, atan2(m[1] - p.y, m[0] - p.x) * 180. / PI + a0, true); return self.loupe(ex, touch, id); }
        let Some(mut t) = self.at.tir.take_if(|t| t.doigt == doigt) else { return }; let d = (ex - t.x0).hypot(ey - t.y0);
        if !t.bouge { if d < if t.touch { 9. } else { 4. } { self.at.tir = Some(t); return; } t.bouge = true; if let Pris::Neuf(k) = t.quoi { let id = self.at.numero(); self.poses.push(Pose { id, ..pose(k, 0., 0., 0., 1.) }); t.quoi = Pris::Pose(id); t.neuf = true; self.choisir(Some(id)); self.son("prend"); } }
        let lift = if t.touch { if t.neuf { 64. } else { (d * 0.7).min(64.) } } else { 0. }; let m = self.sc.vers_monde(ex, ey - lift); let (x, y) = (m[0] + t.dx, m[1] + t.dy);
        match t.quoi {
            Pris::Depart | Pris::But => {
                let b = t.quoi == Pris::But; let w = LARG / 2. - if b { 1.15 } else { 0.55 }; let c = [vingt(x.clamp(-w, w)), vingt(if b { y.clamp(0.3, 7.8) } else { y.clamp(2., 9.1) })]; let av = (self.n.depart, self.n.but); if b { self.n.but = c; } else { self.n.depart = c; }
                let (ici, autre) = if b { (place_but(&self.n), place_depart(&self.n)) } else { (place_depart(&self.n), place_but(&self.n)) }; if recouvre(&autre, &ici).is_some() || self.poses.iter().flat_map(|p| emprise(p, 0.)).any(|o| recouvre(&o, &ici).is_some()) { (self.n.depart, self.n.but) = av; } self.at.tir = Some(t); self.changer(true);
            }
            Pris::Pose(id) => {
                let Some(i) = self.rang(id) else { return }; let r = self.at.plateau; let bac = ex > r.x - 8. && ex < r.x + r.l + 8. && ey > r.y - 8. && ey < r.y + r.h + 8.; t.retour = bac && !(t.neuf && t.touch && ey - lift < r.y);
                let p = self.poses[i]; let q = if t.retour { None } else { self.poser(p, x, y, true, 1.5) }; t.ok = q.is_some(); self.poses[i] = q.unwrap_or(Pose { x, y, ..p }); let touch = t.touch; self.at.tir = Some(t); self.loupe(ex, touch, id); self.changer(false);
            }
            Pris::Neuf(_) => {}
        }
    }
    /// `annule` : le geste a été interrompu
    pub fn deposer(&mut self, doigt: i32, x: f64, y: f64, annule: bool) {
        if self.at.tour.take_if(|t| t.doigt == doigt).is_some() { self.sc.loupe = None; return self.changer(false); }
        let Some(t) = self.at.tir.take_if(|t| t.doigt == doigt) else { return }; self.sc.loupe = None;
        if !t.bouge { if !annule { match t.quoi { Pris::Neuf(k) => self.ajouter(k), Pris::Depart | Pris::But => { let m = self.sc.vers_monde(x, y); self.tape(m); } _ => {} } } return; }
        let Pris::Pose(id) = t.quoi else { self.at.garder(t.avant); return self.changer(false); }; let Some(i) = self.rang(id) else { return };
        if t.ok && !annule { self.at.garder(t.avant); let k = self.poses[i].k; self.dit_pose(k); } else if t.neuf || t.retour { self.poses.remove(i); if !t.neuf { self.at.garder(t.avant); } self.at.sel = None; self.son("range"); } else { self.poses[i].x = t.x; self.poses[i].y = t.y; self.son("non"); } self.changer(false);
    }

    /* ── Tourner, retourner, enlever ── */
    /// `doux` : à la main, l'angle s'accroche tous les quinze degrés
    pub fn tourner(&mut self, id: u32, a: f64, doux: bool) {
        let Some(i) = self.rang(id) else { return }; let p = self.poses[i]; if p.k.droit() { return; } let mut a = (a + 180.).rem_euclid(360.) - 180.;
        if doux { let q = arrondi(a / 15.) * 15.; a = if (a - q).abs() < 2.2 { q } else { arrondi(a) }; if a == p.a { return; } if a == q { self.son("clic"); } } if let Some(q) = self.poser(Pose { a, ..p }, p.x, p.y, false, 0.7) { self.poses[i] = q; self.changer(false); }
    }
    pub fn retourner(&mut self, id: u32) { let Some(i) = self.rang(id) else { return }; let p = self.poses[i]; if !p.k.flip() || !self.actif() { return; } if let Some(q) = self.poser(Pose { m: -p.m, a: -p.a, ..p }, p.x, p.y, false, 1.2) { self.noter(); self.poses[i] = q; self.son("clic"); } else { self.son("non"); } self.sc.oublier(id); self.changer(false); }
    pub fn enlever(&mut self, id: u32) { let Some(i) = self.rang(id) else { return }; self.noter(); self.poses.remove(i); self.at.sel = None; self.son("range"); self.changer(false); }
    pub fn vider(&mut self) { if self.actif() && !self.poses.is_empty() { self.noter(); self.poses.clear(); self.at.sel = None; self.son("range"); self.changer(false); } }
    /// pose l'objet à la première place libre, du milieu vers les bords
    pub fn ajouter(&mut self, k: Genre) {
        if !self.actif() { return; } if self.reste(k) < 1 { return self.son("non"); } let p = Pose { id: self.at.numero(), ..pose(k, 0., 5., 0., 1.) };
        let q = (0..90).find_map(|i| { let (a, r) = (i as f64 * 2.4, 0.42 * (i as f64).sqrt()); self.poser(p, cos(a) * r * 1.1, 5.4 + sin(a) * r, false, 0.6) }); let Some(q) = q else { return self.son("non") }; self.noter(); self.poses.push(q); self.dit_pose(k); self.changer(false); self.choisir(Some(q.id));
    }
    /// les boutons autour de l'objet : g et d le tournent, f le retourne, x l'enlève ; `premier` : le bouton vient d'être touché
    pub fn outil(&mut self, k: char, premier: bool) { let Some(p) = self.choisie().filter(|_| self.actif()) else { return }; match k { 'f' => self.retourner(p.id), 'x' => self.enlever(p.id), _ => { if premier { self.noter(); } let d = if premier { 3. } else { 1. }; self.tourner(p.id, p.a + if k == 'g' { d } else { -d }, false); } } }
    /// la molette tourne l'objet tenu, choisi ou survolé
    pub fn molette(&mut self, x: f64, y: f64, sens: f64, fin: bool) {
        if !self.actif() { return; } let tenu = self.at.tir.as_ref().and_then(|t| if let Pris::Pose(id) = t.quoi { Some(id) } else { None }); let Some(id) = tenu.or(self.at.sel).or_else(|| self.sous(x, y, false)) else { return }; let Some(i) = self.rang(id) else { return };
        if self.t - self.at.molette > 0.5 { self.noter(); } self.at.molette = self.t; self.choisir(Some(id)); let a = arrondi(self.poses[i].a); self.tourner(id, a - sens * if fin { 1. } else { 3. }, false);
    }

    /* ── Clavier ── */
    /// vrai si la touche a servi
    pub fn touche(&mut self, c: &str, maj: bool, alt: bool, repete: bool) -> bool {
        if !self.actif() { return false; } let d = match c { "ArrowLeft" => Some([-1., 0.]), "ArrowRight" => Some([1., 0.]), "ArrowUp" => Some([0., 1.]), "ArrowDown" => Some([0., -1.]), _ => None };
        if c == "Tab" { let l = self.poses.len(); if l > 0 { let i = self.at.sel.and_then(|id| self.rang(id)); let j = match (i, maj) { (Some(i), true) => (i + l - 1) % l, (None, true) => l - 1, (Some(i), false) => (i + 1) % l, (None, false) => 0 }; let id = self.poses[j].id; self.choisir(Some(id)); } return true; }
        if d.is_some() && self.at.sel.is_none() && !self.poses.is_empty() { let id = self.poses[0].id; self.choisir(Some(id)); return true; } let Some(p) = self.choisie() else { return false };
        let noter = |s: &mut Self| { if s.t - s.at.clavier > 0.5 { s.noter(); } s.at.clavier = s.t; };
        if let Some([dx, dy]) = d {
            noter(self); if maj { self.tourner(p.id, arrondi(p.a) - (dx - dy) * 2., false); return true; } let pas = if alt { 0.02 } else { 0.1 }; let i = self.rang(p.id).unwrap();
            for k in 1..40 { let k = k as f64 * pas; if let Some(q) = self.poser(p, p.x + dx * k, p.y + dy * k, false, 0.5) && (q.x - p.x) * dx + (q.y - p.y) * dy > pas * 0.4 { self.poses[i] = q; break; } } self.changer(false); return true;
        }
        if c == "KeyQ" || c == "KeyE" { noter(self); self.tourner(p.id, arrondi(p.a) + if c == "KeyQ" { 2. } else { -2. }, false); return true; } if repete { return false; }
        match c { "KeyF" => self.retourner(p.id), "Delete" | "Backspace" => self.enlever(p.id), "Escape" => self.choisir(None), _ => return false } true
    }
    pub fn annuler(&mut self) { if !self.actif() || self.at.glisse() { return; } let Some((p, depart, but)) = self.at.hist.pop() else { return self.son("non") }; self.poses = p; if self.n.libre { self.n.depart = depart; self.n.but = but; } self.at.sel = None; self.son("range"); self.changer(true); }

    /// ce que la page dessine par-dessus : [anneau montré, boutons montrés, milieu x y, rayon, poignée x y, tourne, se retourne, boutons x y], puis huit nombres par contour du coup de pouce
    pub fn contour(&self) -> Vec<f64> {
        if self.ecran != Ecran::Jeu || self.phase != Phase::Pose { return vec![]; } let mut l = vec![0.; 11]; let vrai = |b: bool| b as i32 as f64;
        if let Some(p) = self.choisie() {
            let (e, [x, y], [w, h]) = (self.sc.echelle(), self.sc.vers_ecran(p.x, p.y), self.sc.fenetre); let mut r = 0.6f64; for q in emprise(&Pose { x: 0., y: 0., ..p }, 0.) { for q in q.chunks(2) { r = r.max(q[0].hypot(q[1])); } } let r = ((r + 0.3) * e).max(46.);
            // la poignée se met du côté où elle tient dans l'écran
            let a = -p.a * PI / 180.; let tient = |a: f64| { let (x, y) = (x + cos(a) * r, y + sin(a) * r); x > 26. && x < w - 26. && y > 76. && y < h - 26. }; let a = a + if self.at.tour.is_some() { self.cote.get() } else { let d = [0., PI, -PI / 2., PI / 2.].into_iter().find(|d| tient(a + d)).unwrap_or(0.); self.cote.set(d); d };
            let n = 4 - if p.k.droit() { 2 } else { 0 } - if p.k.flip() { 0 } else { 1 }; let l1 = n as f64 * 50. + 6.; let by = if y + r + 64. < h - if h > w { self.at.plateau.h + 80. } else { 6. } { y + r + 14. } else { y - r - 64. }; let on = !self.at.tir.as_ref().is_some_and(|t| t.bouge);
            l = vec![1., vrai(on), x, y, r, x + cos(a) * r, y + sin(a) * r, vrai(!p.k.droit()), vrai(p.k.flip()), (x - l1 / 2.).min(w - l1 - 8.).max(8.), by.max(58.)];
        }
        if let Some(p) = &self.at.conseil { for q in emprise(p, 0.) { for q in q.chunks(2) { l.extend(self.sc.vers_ecran(q[0], q[1])); } } } for v in &mut l { *v = (*v * 10.).round() / 10.; } l
    }
}
