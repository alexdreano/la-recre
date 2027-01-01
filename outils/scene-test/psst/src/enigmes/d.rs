//! Énigmes 16 à 20 : les blocs, puis celles qui jouent avec la page elle-même : l'ampoule, le son, l'image retournée, la patience.
use crate::{base::*, regles::*};
use libm::{atan2, hypot, sin};
use std::f64::consts::PI;
use vivant::*;

pub fn monter(c: &mut Ctx) -> Box<dyn Enigme> { match c.id { 15 => Box::new(LesBlocs::neufs(c)), 16 => Box::new(LAmpoule::neuve(c)), 17 => Box::new(LeBoucan::neuf(c)), 18 => Box::new(LaBoite::neuve(c)), _ => Box::new(LaTimide::neuve(c)) } }

/* ── 16. Ça coince ! ── */
const COULEURS: [&str; 8] = ["", "#ff9a6a", "#7fc8d8", "#f2c14e", "#b69ae8", "#8fcf8a", "#f29ab0", "#9fb4f0"];
fn bloc(q: &Bloc, p: f64) -> V { let pos = |x: f64| (x - 2.) * 0.98; let (a, b) = (pos(p + (q.n - 1) as f64 / 2.), pos(q.f as f64)); if q.couche { v(-0.45 + a, 0.18, 0.2 + b) } else { v(-0.45 + b, 0.18, 0.2 + a) } }
struct LesBlocs { m: Vec<(N, f64)>, l: usize }
impl LesBlocs {
    fn neufs(c: &mut Ctx) -> LesBlocs {
        let e = etat!(c, Blocs).clone(); let sorte = |i: usize| if i == 0 { 0 } else { 1 + (!e.b[i].couche) as usize * 2 + (e.b[i].n == 3) as usize }; let mut m = vec![(N(0), 0.); e.b.len()];
        for q in 0..5 { let l: Vec<usize> = (0..e.b.len()).filter(|i| sorte(*i) == q).collect(); let mut n = vec![c.n(&format!("m.{q}"))]; c.reserve(&mut n, l.len()); for (i, w) in l.into_iter().zip(n) { if i > 0 { let b = c.m[w].enfants[0]; let a = c.a_moi(b, i as u32); c.m.regler(a, "diffuse", &teinte(COULEURS[i % 8])); } let b = &e.b[i]; c.m[w].p = bloc(b, e.p[i] as f64); c.m[w].r.1 = 0.; m[i].0 = w; } }
        for (i, b) in e.b.iter().enumerate() { c.prise(no("b", i), m[i].0, Prise { axe: if b.couche { 'x' } else { 'z' }, unite: 0.98, ..prise(Mode::Glisse, b.n as f64 * 0.98 * 0.42).cy(0.72 * 0.6).raide() }); }
        let l = c.lueur_de(v(0., 0., 0.), 0.86, c.teinte); c.cadre = Cadre { vue: Vue { h: 7.1, y: 0.15, l: 8.2, inc: 0.84, z: 0.1, ..VUE }, ..Cadre::default() }; LesBlocs { m, l }
    }
}
impl Enigme for LesBlocs {
    fn borne(&self, c: &Ctx, id: Id) -> (i32, i32, i32) { let e = etat!(c, Blocs); let (a, b) = e.libre(&e.p, id.i()); (e.p[id.i()], a, b) }
    fn montre(&self, c: &Ctx, k: &Coup) -> V { bloc(&etat!(c, Blocs).b[k.id.i()], k.n as f64) }
    fn ev(&mut self, _: &mut Ctx, f: &Fait, _: Option<&Coup>) -> bool { if f.e == "nonBute" { self.m[f.i].1 = 0.4; } false }
    fn vivre(&mut self, c: &mut Ctx, dt: f64) {
        let e = etat!(c, Blocs).clone(); for (i, (w, b)) in self.m.iter_mut().enumerate() { let r = c.rang(no("b", i)); let tenu = r.is_some() && c.tenu == r; let g = r.map(|r| &c.prises[r]).filter(|p| tenu && !p.au_clavier).and_then(|p| p.g); if c.phase == Phase::Gagne && i == 0 { continue; } let q = bloc(&e.b[i], g.unwrap_or(e.p[i] as f64)); let k = if g.is_some() { 30. } else { 16. }; *b = (*b - dt).max(0.); let o = &mut c.m[*w]; suit(&mut o.p.0, q.0, dt, k); suit(&mut o.p.2, q.2, dt, k); o.p.1 = 0.18 + if tenu { 0.05 } else { 0. }; o.r.1 = sin(*b * 60.) * 0.03 * *b; }
        if c.phase != Phase::Gagne { let p = c.m[self.m[0].0].p; c.l(self.l).p = v(p.0, 0.72, p.2); }
    }
    fn fin(&mut self, c: &mut Ctx, k: f64, _: f64) { let x = bloc(&etat!(c, Blocs).b[0], 3.).0 + doux(0., 0.7, k) * 1.75; let o = &mut c.m[self.m[0].0]; o.p.0 = x; let z = o.p.2; c.l(self.l).p = v(x, 0.72 + doux(0.6, 1., k) * 0.8, z); }
}

/* ── 17. Il fait tout noir : l'ampoule des indices s'attrape ── */
const DOUILLE: V = V(0., 1.86, -1.);
struct LAmpoule { s: f64, fi: N, cable: N, am: N, lx: N, ma: Vec<Mat>, mv: Vec<Mat>, l: usize, on: f64, tire: V }
impl LAmpoule {
    fn neuve(c: &mut Ctx) -> LAmpoule {
        let e = etat!(c, Ampoule).clone(); let s = if e.cote > 0 { 1. } else { -1. }; let (pr, fi, am) = (c.n("pr"), c.n("fi"), c.n("am")); let o = &mut c.m[pr]; o.p = v(s * 2.75, 0., -1.2); o.r.1 = -s * 0.25; let f = v(s * 1.6, 0., 1.55); c.m[fi].p = f; c.prise(mot("fiche"), fi, prise(Mode::Pose, 0.45).cy(0.15).haut(0.6)); c.prise(mot("ampoule"), am, prise(Mode::Pose, 0.5).cy(0.5).haut(0.9).chez(v(0., 0., 2.6)).raide());
        for (i, n) in ["poire", "oeuf", "bouchon"].into_iter().enumerate() { let o = c.n(&format!("o.{i}")); let q = [[-2.7, 1.5], [-1.35, 2.55], [1.2, 2.75]][(i + e.ordre) % 3]; c.m[o].p = v(q[0] * s, 0., q[1]); c.prise(mot(n), o, prise(Mode::Pose, 0.45).cy(0.35).haut(0.9)); }
        let l = c.lueur_de(v(-s * 2.3, 0.36, -1.35), 1., c.teinte); c.lueurs[l].f.mine = Mine::Peur; c.lueurs[l].eclat = 0.03; c.cadre = Cadre { vue: Vue { h: 7.4, y: 1., inc: 0.56, l: 8.4, ..VUE }, lum: Lum { cle: 0.05, hemi: 0.4, chaud: 0.12, env: 0.3, lune: 1., fond: 0.35 }, obstacles: vec![(0., -1., 0.95), (s * 2.75, -1.2, 0.85)], ..Cadre::default() };
        c.faits.dire("creux", &[1.]); let mut q = LAmpoule { s, fi, cable: c.n("cable"), am, lx: c.n("Lx"), ma: c.mats("mats.mA"), mv: c.mats("mats.mv"), l, on: 0., tire: f }; q.tirer(c); q
    }
    fn mur(&self) -> V { v(self.s * 2.67, 0.27, -0.72) }
    /// où se tient l'ampoule tant qu'elle est dans la page : juste derrière le bouton des indices
    fn coin(c: &Ctx) -> V { let (x, y) = c.reperes[3]; c.g.cam.p + c.g.rayon(x, y) * 9. }
    fn tirer(&mut self, c: &mut Ctx) { let s = self.s; let f = c.m[self.fi].p; let (a, b) = (v(s * 0.8, 0.1, -0.75), f + v(0., 0.16, 0.24)); let z = a.2.max(b.2); self.tire = f; c.tube(self.cable, &[a, v(mel(a.0, b.0, 0.3) - s * 0.1, 0.06, z * 0.4 + 1.05), v(mel(a.0, b.0, 0.72) + s * 0.2, (f.1 * 0.5).max(0.06), z + 0.55), b], 0.05, 40, 8); }
}
impl Enigme for LAmpoule {
    fn dans_la_page(&self, c: &Ctx) -> bool { etat!(c, Ampoule).ou == "page" && matches!(c.phase, Phase::Jeu | Phase::Entree) }
    fn cibles(&self, c: &Ctx, id: Id) -> Vec<Cible> { if id.est("fiche") { if etat!(c, Ampoule).prise { vec![] } else { vec![Cible { k: mot("mur"), p: self.mur(), r: 0.8 }] } } else { vec![Cible { k: mot("douille"), p: DOUILLE, r: 0.8 }] } }
    fn chez(&self, c: &Ctx, id: Id) -> Option<V> { let e = etat!(c, Ampoule); if id.est("fiche") { e.prise.then(|| self.mur()) } else if id.est("ampoule") { match e.ou { "douille" => Some(DOUILLE - v(0., 0.12, 0.)), "page" => Some(Self::coin(c)), _ => None } } else { None } }
    fn ev(&mut self, c: &mut Ctx, f: &Fait, _: Option<&Coup>) -> bool { if f.e == "lumiere" { c.g.lumiere(Lum { cle: 0.85, ..LUM }, false); c.gerbe(DOUILLE + v(0., 0.7, 0.), 26, &["#ffe2a8", "#ffffff"], Gerbe { force: 3., ..GERBE }); } if f.e == "nonLampe" { c.signe(if f.i == 1 { OH } else { QUOI }, DOUILLE + v(0., 1.1, 0.), MONTE); } false }
    fn vivre(&mut self, c: &mut Ctx, dt: f64) {
        let e = etat!(c, Ampoule).clone(); let page = e.ou == "page"; let tenu = c.tient(mot("ampoule")); if page && !tenu { let q = Self::coin(c); let o = &mut c.m[self.am]; o.p = q; o.r.2 = sin(c.t * 1.7) * 0.1; } let k = mel(c.m[self.am].e.0, if page && !tenu { 0.53 } else { 1. }, amorti(dt, 14.)); c.m[self.am].taille(k);
        if e.prise || c.m[self.fi].p != self.tire { self.tirer(c); } suit(&mut self.on, if e.prise && e.ou == "douille" { 1. } else { 0. }, dt, 7.); let on = self.on; c.regler(&self.ma, "emissive", &fois(teinte("#ff8f5a"), on * 1.1)); if let Some(l) = &mut c.m[self.lx].lampe { l.force = on * 46.; } c.regler(&self.mv, "emissive", &fois(teinte("#ffcf6a"), 0.35 + on * 3.5)); c.regler(&self.mv, "opacity", &[0.5 + on * 0.4]);
        let l = &mut c.lueurs[self.l]; suit(&mut l.eclat, if on > 0.5 { 1.2 } else if page || tenu { 0.06 } else { 0.03 }, dt, 4.); if on > 0.5 { l.f.mine = Mine::Rit; } let o = &mut c.m[self.am].p; if tenu && hypot(o.0 - DOUILLE.0, o.2 - DOUILLE.2) < 0.9 { o.1 = o.1.max(2.1); }
    }
    fn fin(&mut self, c: &mut Ctx, k: f64, _: f64) { let s = self.s; c.l(self.l).p = v(-s * 2.3, 0.36, -1.35).vers(v(-s * 1.5, 1.2, 0.4), doux(0.2, 1., k)); }
    fn finir(&mut self, c: &mut Ctx) { c.faits.dire("creux", &[0.]); }
}

/* ── 18. Quel boucan ! ── */
struct LeBoucan { w: N, pl: N, pv: N, re: N, cw: N, l: usize, note: f64, saut: f64, k: Option<f64>, z: f64 }
impl LeBoucan {
    fn neuf(c: &mut Ctx) -> LeBoucan {
        let (w, cw, cu) = (c.n("w"), c.n("cw"), c.n("cu")); c.prise(mot("gramophone"), w, prise(Mode::Touche, 1.3).cy(1.).raide()); c.prise(mot("coquille"), cw, prise(Mode::Touche, 1.).cy(0.7)); let l = c.lueur_de(v(1.35, 0.5, 1.05), 0.82, c.teinte); c.prise(mot("coussin"), cu, prise(Mode::Pose, 0.6).cy(0.25).haut(1.4));
        c.cadre = Cadre { vue: Vue { h: 7.2, y: 1., inc: 0.55, l: 8., ..VUE }, obstacles: vec![(-1.75, -0.9, 1.35), (1.75, 0.5, 1.1)], ..Cadre::default() }; LeBoucan { w, pl: c.n("pl"), pv: c.n("pv"), re: c.n("re"), cw, l, note: 0., saut: 0., k: None, z: 0. }
    }
}
impl Enigme for LeBoucan {
    fn cibles(&self, _: &Ctx, id: Id) -> Vec<Cible> { if id.est("coussin") { vec![Cible { k: mot("pavillon"), p: v(-2.2, 2.2, 0.1), r: 0.95 }] } else { vec![] } }
    fn ev(&mut self, c: &mut Ctx, f: &Fait, _: Option<&Coup>) -> bool {
        match f.e { "nonBouton" => { self.saut = 1.; c.son("ressort"); let p = c.m.du_monde(self.w, v(0.8, 1.2, 1.2)); c.signe(QUOI, p, MONTE); } "nonToc" => { c.son_a("bois", &[300., 0.16]); c.apres(0.15, 0); let q = etat!(c, Silence).voulu; c.lueurs[self.l].saute = if q { 0. } else { 0.4 }; } "nonCoussin" => c.apres(0.3, 1), "chut" | "musique" => c.gerbe(v(-2.2, 2.4, 0.2), 10, &["#ffe2a8"], GERBE), _ => return false } true
    }
    fn suite(&mut self, c: &mut Ctx, k: u32) { if k == 0 { c.son_a("bois", &[300., 0.16]); } else { c.son("pouet"); c.gerbe(v(-2., 2.4, 0.4), 12, &["#c8d8ff", "#ffffff"], Gerbe { force: 2.6, ..GERBE }); } }
    fn vivre(&mut self, c: &mut Ctx, dt: f64) {
        let e = etat!(c, Silence).clone(); let t = c.t; let joue = !e.muet; let u = b01(e.tient / 2.2); let calme = e.muet == e.voulu; if joue { c.m[self.pl].r.1 += dt * 3.4; } let p = if joue { sin(t * 8.) } else { 0. }; c.m[self.pv].e = v(1. + p * 0.025, 1., 1. + p * 0.025);
        if joue { self.note -= dt; if self.note < 0. { self.note = 0.26; let k = c.choix(2) * 5 + c.choix(5); let (vx, vy) = (c.de.entre(0.5, 1.6), c.de.entre(0.3, 0.9)); let p = c.m.du_monde(self.w, v(-1.1, 2.7, 0.9)); c.signe(NOTE + k, p, Monte { vx, vy, zig: 0.2, taille: 0.7, duree: 1.6 }); } } self.saut = (self.saut - dt).max(0.); c.m[self.re].e.2 = 1. + sin(self.saut * 30.) * 1.4 * self.saut + self.saut; if c.phase == Phase::Gagne { return; }
        let b = if e.voulu { if calme { u } else { 0. } } else { 0.35 + if calme { u * 0.6 } else { 0. } }; c.lueurs[self.l].f.mine = if e.voulu { if calme && u > 0.5 { Mine::Content } else { Mine::Peur } } else if calme && u > 0.4 { Mine::Content } else { Mine::Dort }; let k = mel(self.k.unwrap_or(b), b, amorti(dt, 6.)); self.k = Some(k); let p = v(mel(1.24, 1., k), mel(0.44, 0.5, k), mel(1., 1.75, k)); let l = c.l(self.l); l.p = p; l.taille(mel(0.52, 0.92, k));
        if !e.voulu && !calme { self.z -= dt; if self.z < 0. { self.z = 1.1; c.signe(DODO, p + v(0.2, 0.7, 0.2), Monte { vx: 0.25, vy: 0.5, zig: 0.1, taille: 0.5, duree: 1.7 }); } } c.m[self.cw].r.2 = if e.voulu && !calme { sin(t * 30.) * 0.012 } else { 0. };
    }
    fn fin(&mut self, c: &mut Ctx, k: f64, _: f64) { let l = c.l(self.l); l.p.1 = 0.5 + doux(0., 1., k) * 0.8; l.taille(1.); }
}

/* ── 19. Sens dessus dessous ── */
const PENTE: f64 = 0.84; fn trou(c: usize) -> V { v(((c % 5) as f64 - 2.) * PENTE, (2. - (c / 5) as f64) * PENTE, 0.2) }
struct LaBoite { tr: N, bi: N, l: usize, v: f64, r: f64, ac: f64, a0: Option<f64>, fini: bool }
impl LaBoite {
    fn neuve(c: &mut Ctx) -> LaBoite {
        let e = etat!(c, Penche).clone(); let u = PENTE; let mut l = [vec![], vec![]]; for k in 0..25 { let q = trou(k); if k % 5 < 4 && !e.l.passe(k, k + 1) { l[1].push(v(q.0 + u / 2., q.1 - (u + 0.1) / 2., 0.2)); } if k < 20 && !e.l.passe(k, k + 5) { l[0].push(v(q.0, q.1 - u / 2. - 0.05, 0.2)); } } for (d, l) in l.iter().enumerate() { let mut n = c.liste(&format!("murs.{d}")); c.reserve(&mut n, l.len()); for (n, p) in n.iter().zip(l) { c.m[*n].p = *p; } }
        let (g, tr, bi) = (c.n("g"), c.n("tr"), c.n("bi")); let b = trou(e.but); c.m[tr].p = v(b.0, b.1, 0.115); c.m[bi].p = trou(e.bille); let l = c.lueur_de(v(b.0, b.1 - 0.02, 0.2), 0.5, c.teinte); let n = c.lueurs[l].g; c.m.donner(n, g); c.cadre = Cadre { vue: Vue { l: 6.6, h: 6.6, inc: 0.3, y: 2.55, z: 0.4, x: 0., roul: 0. }, ..Cadre::default() }; LaBoite { tr, bi, l, v: 0., r: 0., ac: 0., a0: None, fini: false }
    }
}
impl Enigme for LaBoite {
    fn saisie(&self) -> bool { true } fn saisir(&mut self, c: &mut Ctx, x: f64, y: f64) -> bool { self.a0 = Some(atan2(y - c.g.h / 2., x - c.g.l / 2.)); self.ac = 0.; true } fn relacher(&mut self, _: &mut Ctx) { self.a0 = None; self.ac = 0.; }
    fn trainer(&mut self, c: &mut Ctx, x: f64, y: f64) { let Some(a0) = self.a0 else { return }; let a = atan2(y - c.g.h / 2., x - c.g.l / 2.); self.ac += ecart(a0, a); self.a0 = Some(a); if self.ac.abs() > 0.75 { let s = self.ac.signum(); c.coups.push(penche(s as i32)); self.ac = -s * 0.55; } }
    fn fleche(&mut self, c: &mut Ctx, f: Fleche) -> bool { match f { Fleche::Droite => c.coups.push(penche(1)), Fleche::Gauche => c.coups.push(penche(-1)), Fleche::Haut | Fleche::Bas | Fleche::Espace => {} _ => return false } true }
    fn ev(&mut self, c: &mut Ctx, _: &Fait, _: Option<&Coup>) -> bool { c.son("porte"); self.v = 0.; self.r = 0.22; self.fini = c.e.fini(); if self.fini { c.apres(0.75, 0); } true } fn occupe(&self) -> bool { self.fini }
    fn retarde(&self, _: &Fait) -> bool { true } fn suite(&mut self, c: &mut Ctx, _: u32) { c.gagne = true; }
    fn vivre(&mut self, c: &mut Ctx, dt: f64) {
        let (tours, k, but) = { let e = etat!(c, Penche); (e.tours as f64, e.c, e.but) }; c.g.vb.roul = -tours * PI / 2. - if self.a0.is_some() { self.ac * 0.35 } else { 0. }; self.r -= dt; let mut b = trou(k); if k == but { b.2 = 0.05; }
        if self.r < 0. { let d = b - c.m[self.bi].p; let l = d.long(); if l > 0.004 { self.v += dt * 26.; let m = l.min(self.v * dt); let o = &mut c.m[self.bi]; o.p = o.p + d.unit() * m; o.r.2 -= m * 3.5; if m >= l - 0.001 { if self.v > 2. { c.son_a("choc", &[if k == but { 9. } else { 3. }]); let p = c.lieu(self.bi); c.gerbe(p, 4, &["#ffe2a8"], Gerbe { force: 0.8, haut: 0.6, taille: 0.12, ..GERBE }); } self.v = 0.; } } else { self.v = 0.; } } suit(&mut c.l(self.l).r.2, tours * PI / 2., dt, 6.); c.m[self.tr].r.2 = c.t * 0.3;
    }
    fn fin(&mut self, c: &mut Ctx, k: f64, _: f64) { let l = c.l(self.l); l.p.2 = 0.2 + doux(0., 1., k) * 1.4; l.taille(0.5 + 0.5 * k); c.lueurs[self.l].e = 1.; c.m[self.bi].vu = k < 0.5; if k > 0.5 { let t = 2. * PI; c.g.vb.roul = (c.g.vb.roul / t).round() * t; } }
}

/* ── 20. Ne touche à rien ── */
struct LaTimide { po: N, pe: N, bo: N, ca: N, cl: N, l: usize, ou: f64, sou: f64, b: f64, c: f64, a: f64, k: f64, dit: bool }
impl LaTimide {
    fn neuve(c: &mut Ctx) -> LaTimide {
        let o = etat!(c, Patience).ordre; let (pe, ca, cl) = (c.n("pe"), c.n("ca"), c.n("cl")); let l = c.lueur_de(v(0., 0.62, -0.85), 0.85, c.teinte); for (i, (n, k, r)) in [("bouton", pe, 0.75), ("canard", ca, 0.6), ("cloche", cl, 0.6)].into_iter().enumerate() { let q = [[-2.3, 1.6], [0., 2.3], [2.3, 1.6]][(i + 1 + o) % 3]; c.m[k].p = v(q[0], 0., q[1]); c.prise(mot(n), k, prise(Mode::Touche, r).cy(0.35)); }
        c.cadre = Cadre { vue: Vue { h: 7., y: 0.95, inc: 0.52, l: 7.8, ..VUE }, ..Cadre::default() }; LaTimide { po: c.n("po"), pe, bo: c.n("bo"), ca: c.n("canard"), cl, l, ou: 0., sou: 0., b: 0., c: 0., a: 0., k: 0., dit: false }
    }
}
impl Enigme for LaTimide {
    fn souris_bouge(&mut self, c: &mut Ctx, x: f64, y: f64) { self.sou += hypot(x, y); if self.sou > 900. { self.sou = 0.; if c.phase == Phase::Jeu { c.coups.push(touche(mot("rien"))); } } }
    fn ev(&mut self, c: &mut Ctx, f: &Fait, k: Option<&Coup>) -> bool {
        match k.map_or("", |k| k.id.0) { "bouton" => { self.b = 1.; c.son("confettis"); let p = c.m[self.pe].p; c.gerbe(p + v(0., 0.8, 0.), 44, &TEINTES, Gerbe { force: 3., haut: 5.5, duree: 1.6, taille: 0.22, ..GERBE }); } "canard" => { self.c = 1.; c.son("coin"); } "cloche" => { self.a = 1.; c.son_a("cloche", &[9., 0.16]); } _ => {} } if f.bien { c.son("claque"); c.signe(OH, v(0., 2.1, 0.25), MONTE); } true
    }
    fn vivre(&mut self, c: &mut Ctx, dt: f64) {
        let t = c.t; let gagne = c.phase == Phase::Gagne; self.sou = (self.sou - dt * 420.).max(0.); let q = if gagne { 9. } else { etat!(c, Patience).calme }; let b = if q < 1.6 { 0. } else if q < 3.4 { 0.35 } else { 1.75 }; let k = if b < self.ou { 22. } else { 3.2 }; suit(&mut self.ou, b, dt, k); c.m[self.po].r.1 = -self.ou;
        self.b = (self.b - dt * 2.5).max(0.); c.m[self.bo].p.1 = -sin(self.b * PI) * 0.16; self.c = (self.c - dt).max(0.); c.m[self.ca].p.1 = sin(self.c * 12.).abs() * 0.25 * self.c; self.a = (self.a - dt).max(0.); c.m[self.cl].r.2 = sin(self.a * 30.) * 0.1 * self.a; if gagne { return; }
        let k = if q < 3. { 0. } else { doux(3., 6.6, q) * (1. + 0.03 * sin(t * 5.)) }; self.k = mel(self.k, k, amorti(dt, if k < self.k { 18. } else { 4. })); let k = self.k; c.lueurs[self.l].f.mine = if q < 5.4 { Mine::Peur } else { Mine::Content }; let l = c.l(self.l); l.p = v(sin(t * 2.) * 0.03, 0.62 + sin(k * PI * 3.).abs() * 0.12, -0.9 + k * 1.5); l.taille(0.8 + k * 0.15); if q > 1.8 && !self.dit { self.dit = true; c.son("porte"); } if q < 0.2 { self.dit = false; }
    }
    fn fin(&mut self, c: &mut Ctx, k: f64, _: f64) { c.l(self.l).p.1 = 0.62 + doux(0., 1., k) * 0.7; }
}
