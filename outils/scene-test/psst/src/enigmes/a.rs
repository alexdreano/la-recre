//! Énigmes 1 à 5 : l'ombre, l'aimant, la glace, les miroirs, l'oiseau.
use crate::{base::*, regles::*};
use libm::{atan2, hypot, sin};
use std::f64::consts::PI;
use vivant::*;

pub fn monter(c: &mut Ctx) -> Box<dyn Enigme> { match c.id { 0 => Box::new(LOmbre::neuve(c)), 1 => Box::new(LAimant::neuf(c)), 2 => Box::new(LaGlace::neuve(c)), 3 => Box::new(LesMiroirs::neufs(c)), _ => Box::new(LOiseau::neuf(c)) } }

/* ── 1. L'ombre bavarde ── */
fn chiffre(n: i32) -> &'static [u8] { match n { 3 => b"111001111001111", 4 => b"101101111001001", 6 => b"111100111101111", 7 => b"111001010010010", _ => b"111101111001111" } }
struct LOmbre { pl: N, l: N, roues: [(N, f64); 2], ang: f64, pr: Coffret }
impl LOmbre {
    fn neuve(c: &mut Ctx) -> LOmbre {
        let (pa, pb, ang) = { let e = etat!(c, Ombre); (chiffre(e.a), chiffre(e.b), e.ang) }; let e = 0.27; let mut l = [vec![], vec![]]; // de face elle dessine un chiffre, de profil un autre
        for y in 0..5 { for x in 0..3 { for z in 0..3 { if pa[y * 3 + x] == b'1' && pb[y * 3 + z] == b'1' { l[(x + y + z) % 2].push(v((x as f64 - 1.) * e, (4 - y) as f64 * e, (z as f64 - 1.) * e)); } } } }
        for (q, l) in l.iter().enumerate() { let mut n = c.liste(&format!("cubes.{q}")); c.reserve(&mut n, l.len()); for (n, p) in n.iter().zip(l) { c.m[*n].p = *p; } }
        c.cadre = Cadre { vue: Vue { h: 7.3, y: 0.85, x: 0.3, l: 8.6, ..VUE }, lum: Lum { cle: 0.2, hemi: 0.6, chaud: 0.4, env: 0.55, fond: 0.6, ..LUM }, ..Cadre::default() }; let pr = Coffret::nouveau(c, "pr", v(3., 0., -0.2)); let tab = c.n("tab");
        c.prise(mot("plateau"), tab, Prise { sens: -1, ..prise(Mode::Tourne, 1.15).cy(0.6).raide() }); let roues = [0, 1].map(|i| { let g = c.n(&format!("m.{i}.g")); c.prise(no("m", i), g, Prise { droit: Some('y'), ..prise(Mode::Tourne, 0.6).cy(0.1).raide() }); (c.n(&format!("m.{i}.roue")), 0.) });
        LOmbre { pl: c.n("pl"), l: c.n("L"), roues, ang: ang as f64 * PI / 4., pr }
    }
}
impl Enigme for LOmbre {
    fn vivre(&mut self, c: &mut Ctx, dt: f64) {
        let (a, d) = { let e = etat!(c, Ombre); (e.ang, e.d) }; self.ang += ecart(self.ang, a as f64 * PI / 4.) * amorti(dt, 9.); c.m[self.pl].r.1 = self.ang; for (i, (n, r)) in self.roues.iter_mut().enumerate() { *r += ecart(*r, d[i] as f64 * PI / 5.) * amorti(dt, 12.); c.m[*n].r.0 = *r - 0.72; }
        self.pr.vivre(c, dt); let f = 95. * (1. + 0.03 * sin(c.t * 8.)); if let Some(l) = &mut c.m[self.l].lampe { l.force = f; }
    }
    fn fin(&mut self, c: &mut Ctx, k: f64, _: f64) { self.pr.fin(c, k); }
}

/* ── 2. La clé sous la vitre ── */
const AU: f64 = 0.8; const AX: f64 = -0.55; const AZ: f64 = -0.2;
fn case(c: usize) -> V { v(AX + ((c % 6) as f64 - 2.5) * AU, 0.2, AZ + ((c / 6) as f64 - 2.) * AU) }
struct LAimant { cl: N, t0: N, hal: N, mh: Vec<Mat>, op: f64, pr: Coffret, der: f64, ri: f64, rit: f64 }
impl LAimant {
    fn neuf(c: &mut Ctx) -> LAimant {
        let e = etat!(c, Aimant).clone(); let mut l = [vec![], vec![]]; for y in 0..5 { for x in 0..6 { let k = y * 6 + x; let q = case(k); if x < 5 && !e.l.passe(k, k + 1) { l[1].push(v(q.0 + AU / 2., 0.17, q.2)); } if y < 4 && !e.l.passe(k, k + 6) { l[0].push(v(q.0, 0.17, q.2 + AU / 2.)); } } }
        for (d, l) in l.iter().enumerate() { let mut n = c.liste(&format!("murs.{d}")); c.reserve(&mut n, l.len()); for (n, p) in n.iter().zip(l) { c.m[*n].p = *p; } }
        let (cl, t0, ai, ban) = (c.n("cl"), c.n("t0"), c.n("ai"), c.n("ban")); let s = case(e.sortie); c.m[t0].p = v(s.0, 0.2, s.2); c.m[cl].p = case(e.cle); c.m[cl].r = v(0., 0.5, 0.); let x = if e.banane { [-1.5, 0.8] } else { [0.8, -1.5] }; c.m[ai].p = v(x[0], 0., 3.05); c.m[ban].p = v(x[1], 0., 3.);
        c.cadre = Cadre { vue: Vue { h: 7.3, y: 0.15, z: 0.3, x: 0.2, ..VUE }, ..Cadre::default() }; c.prise(mot("aimant"), ai, prise(Mode::Mene, 0.6).haut(1.)); c.prise(mot("banane"), ban, prise(Mode::Mene, 0.62).haut(1.));
        let mh = c.mats("mats.hal"); let pr = Coffret::nouveau(c, "pr", v(3.15, 0., -0.2)); LAimant { cl, t0, hal: c.n("hal"), mh, op: 0., pr, der: 0., ri: 0., rit: 0. }
    }
}
impl Enigme for LAimant {
    fn sur_plaque(&self, q: V) -> bool { (q.0 - AX).abs() < 3. * AU + 0.2 && (q.2 - AZ).abs() < 2.5 * AU + 0.2 }
    fn montre(&self, _: &Ctx, k: &Coup) -> V { case(k.n as usize) }
    fn mene(&mut self, c: &mut Ctx, id: Id) -> Option<V> { Some(if id.est("aimant") { let e = etat!(mut c, Aimant); e.tenu = true; let p = case(e.cle); v(p.0, 0.62, p.2) } else { v(AX, 0.9, AZ) }) }
    fn pas(&self, c: &Ctx, id: Id, d: (i32, i32)) -> Option<usize> { if id.est("banane") { return Some(0); } let k = etat!(c, Aimant).cle as i32; let (x, y) = (k % 6 + d.0, k / 6 + d.1); ((0..6).contains(&x) && (0..5).contains(&y)).then_some((y * 6 + x) as usize) }
    fn ev(&mut self, c: &mut Ctx, f: &Fait, _: Option<&Coup>) -> bool { if f.e == "nonBanane" { let p = c.m[self.cl].p; c.signe(QUOI_JAUNE, p + v(0., 0.7, 0.), MONTE); self.rit = 1.; } false }
    fn vivre(&mut self, c: &mut Ctx, dt: f64) {
        let (cle, tenu) = { let e = etat!(c, Aimant); (e.cle, e.tenu) }; let q = case(cle); self.der -= dt; self.ri -= dt;
        if let Some(i) = c.tenu { let p = &c.prises[i]; if !p.au_clavier && p.bouge {
            let id = p.id; let w = c.g.sur(c.pointe.x, c.pointe.y - if c.g.tactile { 26. } else { 0. }, 0.22); let d = hypot(w.0 - q.0, w.2 - q.2); if id.est("banane") && self.sur_plaque(w) && self.ri < 0. { self.ri = 2.2; c.coups.push(mene(mot("banane"), 0)); }
            if id.est("aimant") && self.der < 0. { if !tenu { if d < 0.75 { c.coups.push(mene(id, cle)); } } else if d > AU * 1.75 { etat!(mut c, Aimant).tenu = false; } else if d > AU * 0.55 { let mut b = None; let mut m = d - 0.2; for k in etat!(c, Aimant).l.voisins(cle) { let r = case(k); let e = hypot(r.0 - w.0, r.2 - w.2); if e < m { m = e; b = Some(k); } } if let Some(b) = b { c.coups.push(mene(id, b)); self.der = 0.09; } } }
        } } if !c.tient(mot("aimant")) { etat!(mut c, Aimant).tenu = false; } let tenu = etat!(c, Aimant).tenu;
        self.rit = (self.rit - dt).max(0.); let o = &mut c.m[self.cl]; let a = o.p; suit(&mut o.p.0, q.0, dt, 15.); suit(&mut o.p.2, q.2, dt, 15.); let (x, z) = (o.p.0 - a.0, o.p.2 - a.2); if hypot(x, z) > 0.012 { o.r.1 += ecart(o.r.1, atan2(-z, x)) * amorti(dt, 14.); } o.r.2 = sin(self.rit * 40.) * 0.3 * self.rit; let p = o.p;
        c.m[self.hal].p = p + v(0., 0.1, 0.); suit(&mut self.op, if tenu { 0.7 } else { 0. }, dt, 10.); c.regler(&self.mh, "opacity", &[self.op]); let k = 1. + 0.06 * sin(c.t * 4.); c.m[self.t0].taille(k); self.pr.vivre(c, dt);
    }
    fn fin(&mut self, c: &mut Ctx, k: f64, _: f64) { let a = case(etat!(c, Aimant).sortie); let f = doux(0., 0.5, k); let o = &mut c.m[self.cl]; o.p = a.vers(v(3.15, 0.5, 0.95), f); o.p.1 += sin(f * PI) * 1.1; o.r.1 = PI / 2. * f; if k > 0.5 { o.r.0 = doux(0.5, 0.7, k) * PI; } self.pr.fin(c, b01((k - 0.45) / 0.55)); }
}

/* ── 3. La clé gelée ── */
struct LaGlace { s: f64, bo: Vec<N>, br: Vec<Vec<Mat>>, lf: N, he: N, ra: N, gl: N, cl: N, fl: N, bu: N, tete: N, feu: V, vent: V, radio: V, assiette: V, pl: V, prp: V, pr: Coffret, sif: f64, vit: f64, pf: f64, v: Option<f64>, plv: f64, glf: f64, flq: f64 }
impl LaGlace {
    fn neuve(c: &mut Ctx) -> LaGlace {
        let e = etat!(c, Glace).clone(); let s = if e.cote > 0 { 1. } else { -1. }; let x = |a: f64| a * s; let (feu, vent, radio) = (v(x(-2.55), 0., -1.35), v(x(-0.1), 0., -2.35), v(x(2.5), 0., -2.)); let ap = [feu, vent, radio]; let assiette = v(x(0.35), 0., 0.3); let pl = v(x(-1.35), 0., 1.75); let prp = v(x(2.75), 0., 0.35);
        let (re, lf, ve, ra, sup, ass, gl, cl, fl, bu, plp) = (c.n("re"), c.n("Lf"), c.n("ve"), c.n("ra"), c.n("sup"), c.n("ass"), c.n("gl"), c.n("cl"), c.n("flaque"), c.n("bu"), c.n("pl")); for (n, p) in [(re, feu), (lf, feu + v(0., 1.2, 0.)), (ve, vent), (ra, radio), (sup, v(x(0.35), 0., 3.)), (ass, assiette), (fl, assiette + v(0., 0.1, 0.)), (bu, v(x(-2.75), 0., 1.25)), (plp, pl)] { c.m[n].p = p; } c.m[ra].r.1 = x(-0.2); c.m[bu].e.0 = s; c.m[fl].taille(0.001);
        let bo = c.liste("bo"); let fils = c.liste("fils"); for i in 0..3 { let k = i as f64; let q = v((k - 1.) * 0.95 + x(0.35), 0., 3.); c.m[bo[i]].p = v(q.0, 0.19, q.2); c.prise(no("b", i), bo[i], prise(Mode::Touche, 0.42).cy(0.15)); let a = ap[e.b[i]]; let z1 = 2.1 - k * 0.28; c.tube(fils[i], &[v(q.0, 0.09, q.2 - 0.45), v(q.0, 0.08, z1 + 0.1), v(mel(q.0, a.0, 0.5) + (k - 1.) * 0.3, 0.08 + k * 0.035, mel(z1, a.2, 0.35)), v(a.0 + (k - 1.) * 0.1, 0.08, a.2 + 1.15), v(a.0, 0.1, a.2 + 0.5)], 0.045, 50, 8); }
        c.prise(mot("bouilloire"), bu, prise(Mode::Pose, 0.75).haut(0.8).raide()); c.prise(mot("glacon"), gl, prise(Mode::Pose, 0.7).chez(assiette + v(0., 0.1, 0.))); c.prise(mot("cle"), cl, prise(Mode::Pose, 0.5).chez(assiette + v(0., 0.16, 0.)));
        c.cadre = Cadre { vue: Vue { h: 7.2, y: 0.35, l: 8.7, ..VUE }, obstacles: vec![(feu.0, feu.2, 1.1), (vent.0, vent.2, 0.6), (radio.0, radio.2, 0.8), (prp.0, prp.2, 1.05), (pl.0, pl.2, 0.5), (assiette.0, assiette.2, 0.8), (x(0.35), 3., 1.2)], ..Cadre::default() }; let br = (0..3).map(|i| c.mats(&format!("mats.br.{i}"))).collect(); let pr = Coffret::nouveau(c, "pr", prp);
        LaGlace { s, bo, br, lf, he: c.n("he"), ra, gl, cl, fl, bu, tete: c.n("tete"), feu, vent, radio, assiette, pl, prp, pr, sif: 0., vit: 0., pf: 0., v: None, plv: 0., glf: 0., flq: 0.001 }
    }
}
impl Enigme for LaGlace {
    fn si(&self, c: &Ctx, id: Id) -> bool { let f = etat!(c, Glace).fonte; if id.est("glacon") { f < 1. } else if id.est("cle") { f >= 1. } else { true } }
    fn cibles(&self, c: &Ctx, id: Id) -> Vec<Cible> { let e = etat!(c, Glace); let (b, g, k) = (id.est("bouilloire"), id.est("glacon"), id.est("cle")); let mut l = vec![]; let mut aj = |oui: bool, n: &'static str, p: V, r: f64| if oui { l.push(Cible { k: mot(n), p, r }); }; aj(!k, "feu", v(self.feu.0, 0.73, self.feu.2), 0.85); aj(b && e.fonte < 1., "glace", c.m[self.gl].p, 0.85); aj(!g, "plante", v(self.pl.0, 0.6, self.pl.2), 0.6); aj(g && e.glacon != "assiette", "assiette", self.assiette + v(0., 0.1, 0.), 0.8); aj(!b, "serrure", v(self.prp.0, 0.1, self.prp.2 + 0.95), 0.85); l }
    fn chez(&self, c: &Ctx, id: Id) -> Option<V> { let e = etat!(c, Glace); let hf = v(self.feu.0, 0.73, self.feu.2); if id.est("bouilloire") && e.bouilloire == "feu" || id.est("glacon") && e.glacon == "feu" { Some(hf) } else if id.est("glacon") && e.glacon == "assiette" { Some(self.assiette + v(0., 0.1, 0.)) } else { None } }
    fn ev(&mut self, c: &mut Ctx, f: &Fait, _: Option<&Coup>) -> bool {
        let g = c.m[self.gl].p; let s = self.s; match f.e {
            "fond" => { let feu = etat!(c, Glace).glacon == "feu"; if !feu { c.verser(mot("bouilloire"), g, Verse { cote: s, couleur: "#ffd9b0", haut: 1.05, recul: 1.15, ..VERSE }); } c.p(mot("cle")).maison = v(g.0, if feu { 0.8 } else { 0.16 }, g.2); c.apres(0.3, 0); true }
            "nonFroid" => { c.verser(mot("bouilloire"), g, Verse { cote: s, haut: 1.05, recul: 1.15, ..VERSE }); c.signe(BRR, g + v(0., 1.5, 0.), MONTE); self.glf = 1.; false }
            "nonThe" | "nonPlic" => { c.verser(mot("bouilloire"), v(self.pl.0, 0.7, self.pl.2), Verse { cote: s, recul: 1.15, ..VERSE }); c.apres(0.5, 1); true } "feu" | "vent" | "radio" => { c.son(if f.bien { f.e } else { "clic" }); true } _ => false }
    }
    fn suite(&mut self, c: &mut Ctx, quoi: u32) { if quoi == 0 { c.son("fond"); } else { c.son("atchoum"); self.plv = 1.; c.gerbe(self.pl + v(0., 1.3, 0.), 9, &["#7cc86a", "#57b868"], Gerbe { force: 1.6, ..GERBE }); } }
    fn vivre(&mut self, c: &mut Ctx, dt: f64) {
        let e = etat!(c, Glace).clone(); let t = c.t; let [feu, vent, radio] = e.on; for (i, b) in self.bo.iter().enumerate() { suit(&mut c.m[*b].r.1, if e.on[e.b[i]] { -PI / 2. } else { 0. }, dt, 12.); } suit(&mut self.pf, feu as u8 as f64, dt, 2.5); for m in &self.br { c.regler(m, "emissive", &fois(teinte("#ff4a1a"), self.pf * (2.2 + 0.2 * sin(t * 7.)))); } if let Some(l) = &mut c.m[self.lf].lampe { l.force = self.pf * 9.; } suit(&mut self.vit, if vent { 17. } else { 0. }, dt, 1.6); c.m[self.he].r.2 += self.vit * dt;
        c.m[self.ra].e.1 = if radio { 1. + 0.03 * sin(t * 8.).abs() } else { 1. }; if radio && c.chance(dt * 2.4) { let k = c.choix(5); let x = c.de.entre(-0.4, 0.4); c.signe(NOTE + k, self.radio + v(x, 1.3, 0.3), Monte { zig: 0.15, ..MONTE }); } if vent && c.chance(dt * 9.) { let x = c.de.entre(-0.5, 0.5); c.gerbe(self.vent + v(x, 1.3, 0.5), 1, &["#e8f4ff"], Gerbe { force: 0.1, haut: 0., g: 0., taille: 0.16, duree: 0.5 }); }
        self.plv = (self.plv - dt).max(0.); c.m[self.tete].r.2 = sin(self.plv * 30.) * 0.22 * self.plv + if vent { sin(t * 5.) * 0.05 } else { 0. }; c.anime(mot("bouilloire"), v(1.02 * self.s, 0.84, 0.), dt);
        let f = e.fonte; let k = (1. - f).max(0.001); let q = mel(self.v.unwrap_or(k), k, amorti(dt, 5.)); self.v = Some(q); self.glf = (self.glf - dt).max(0.); let o = &mut c.m[self.gl]; o.vu = q > 0.02; o.e = v(0.35 + 0.65 * q, q, 0.35 + 0.65 * q); o.r.1 = if vent { sin(t * 40.) * 0.012 } else { 0. } + sin(t * 50.) * 0.04 * self.glf; let g = o.p; let tient = c.tient(mot("cle")); let cl = &mut c.m[self.cl];
        if f < 1. { cl.p = g + v(0., 0.5 * q + 0.03, 0.); cl.r = v(0.5, 0.5, 0.25); } else if c.phase != Phase::Gagne { suit(&mut cl.r.0, 0., dt, 9.); suit(&mut cl.r.1, if tient { PI / 2. } else { 0.3 }, dt, 9.); }
        self.flq = mel(self.flq, if e.glacon == "feu" { 0. } else { f }, amorti(dt, 3.)).max(0.001); let o = &mut c.m[self.fl]; o.taille(self.flq); o.p = v(g.0, 0.115, g.2);
        if e.chaud > 0.35 && c.chance(dt * 14. * e.chaud) { let p = c.m.du_monde(self.bu, v(1.02, 0.84, 0.)); c.gerbe(p, 1, &["#cfd6e8"], Gerbe { force: 0.12, haut: 1.1, g: -1., taille: 0.34, duree: 1. }); } if f > 0. && f < 1. && c.chance(dt * 10.) { c.gerbe(g + v(0., 0.5, 0.), 1, &["#cfd6e8"], Gerbe { force: 0.3, haut: 1., g: -1., taille: 0.34, ..GERBE }); }
        if e.chaud >= 1. && e.bouilloire == "feu" { c.m[self.bu].r.1 = sin(t * 60.) * 0.02; self.sif -= dt; if self.sif < 0. { self.sif = 3.2; c.son("siffle"); } } self.pr.vivre(c, dt);
    }
    fn fin(&mut self, c: &mut Ctx, k: f64, _: f64) { let f = doux(0., 0.35, k); let o = &mut c.m[self.cl]; o.p = o.p.vers(v(self.prp.0, 0.3, self.prp.2 + 1.), f * 0.5 + 0.05); o.r = v(doux(0.35, 0.55, k) * PI, PI / 2., 0.); self.pr.fin(c, b01((k - 0.4) / 0.6)); }
}

/* ── 4. Le rayon perdu ── */
const MU: f64 = 0.98; fn carreau(x: f64, y: f64, h: f64) -> V { v((x - 2.5) * MU, h, -0.35 + (y - 1.5) * MU) } fn carre(c: usize, h: f64) -> V { carreau((c % ML) as f64, (c / ML) as f64, h) }
struct LesMiroirs { t: Vec<N>, seg: Vec<N>, ecl: N, lr: N, creux: N, haut: N, mc: Vec<Mat>, cr: V, so: V, l: usize, casse: bool }
impl LesMiroirs {
    fn neufs(c: &mut Ctx) -> LesMiroirs {
        let e = etat!(c, Miroirs).clone(); let la = c.n("la"); c.m[la].p = carreau(-1., e.s as f64, 0.) - v(0.16, 0., 0.); let so = carre(e.m[e.libre].c, 0.165); let creux = c.n("creux"); c.m[creux].p = so; let mut l = vec![];
        for i in 0..6 { let (g, t) = (c.n(&format!("m.{i}.g")), c.n(&format!("m.{i}.t"))); c.m[g].vu = i < e.m.len(); if i >= e.m.len() { continue; } let libre = i == e.libre; c.m[g].p = if libre { v(-2.6, 0., 3.15) } else { carre(e.m[i].c, 0.165) }; c.m[t].r.1 = if e.o[i] > 0 { -PI / 4. } else { PI / 4. }; let id = no("m", i); c.prise(id, g, if libre { prise(Mode::Pose, 0.55).haut(0.6).tape(touche(id)) } else { prise(Mode::Touche, 0.55).cy(0.5) }); l.push(t); }
        let cr = carre(e.but, 0.165); let cri = c.n("cri"); c.m[cri].p = cr; let mc = c.mats("mats.mc"); c.regler(&mc, "opacity", &[0.38]); let k = c.lueur_de(cr + v(0., 0.42, 0.), 0.85, c.teinte); c.lueurs[k].f.mine = Mine::Dort; c.lueurs[k].eclat = 0.35;
        c.cadre = Cadre { vue: Vue { h: 7., y: 0.25, z: 0.35, ..VUE }, lum: Lum { cle: 0.3, hemi: 0.75, chaud: 0.4, env: 0.7, fond: 0.65, ..LUM }, zone: [3.6, 2.6, 3.4], ..Cadre::default() }; LesMiroirs { t: l, seg: c.liste("seg"), ecl: c.n("ecl"), lr: c.n("Lr"), creux, haut: c.n("haut"), mc, cr, so, l: k, casse: false }
    }
}
impl Enigme for LesMiroirs {
    fn cibles(&self, c: &Ctx, id: Id) -> Vec<Cible> { let e = etat!(c, Miroirs); if id == no("m", e.libre) && !e.pose { vec![Cible { k: mot("socle"), p: self.so, r: 0.62 }] } else { vec![] } }
    fn chez(&self, c: &Ctx, id: Id) -> Option<V> { let e = etat!(c, Miroirs); (id == no("m", e.libre) && e.pose).then_some(self.so) }
    fn vivre(&mut self, c: &mut Ctx, dt: f64) {
        let t = c.t; let (o, pose, (pts, touche)) = { let e = etat!(c, Miroirs); (e.o.clone(), e.pose, e.rayon()) }; for (i, n) in self.t.iter().enumerate() { suit(&mut c.m[*n].r.1, if o[i] > 0 { -PI / 4. } else { PI / 4. }, dt, 14.); } c.m[self.creux].vu = !pose; let mut p: Vec<V> = pts.iter().map(|q| carreau(q[0], q[1], 0.58)).collect(); p[0].0 += 0.16;
        for i in 0..self.seg.len() / 2 { let vu = i + 1 < p.len(); for (k, e) in [0.028, 0.095 + 0.012 * sin(t * 6.)].into_iter().enumerate() { let o = &mut c.m[self.seg[i * 2 + k]]; o.vu = vu; if !vu { continue; } let (q, r) = (p[i], p[i + 1]); o.p = q.vers(r, 0.5); o.e = v(e, (r - q).long(), e); o.r = if (q.0 - r.0).abs() < 0.01 { v(PI / 2., 0., 0.) } else { v(0., 0., PI / 2.) }; } }
        let f = p[p.len() - 1]; let o = &mut c.m[self.ecl]; o.p = f; o.taille(0.8 + 0.1 * sin(t * 9.)); c.m[self.lr].p = f + v(0., 0.4, 0.2); suit(&mut c.lueurs[self.l].eclat, if touche { 1.4 } else { 0.35 }, dt, 4.); c.regler(&self.mc, "emissive", &fois(teinte("#7fb8ff"), if touche { 0.9 } else { 0.1 }));
    }
    fn fin(&mut self, c: &mut Ctx, k: f64, _: f64) { let y = self.cr.1 + 0.42 + doux(0.4, 1., k) * 1.5; c.l(self.l).p.1 = y; c.regler(&self.mc, "opacity", &[0.38 * (1. - doux(0.3, 0.8, k))]); c.m[self.haut].p.1 = 1.17 + k * 0.8; if k > 0.3 && !self.casse { self.casse = true; c.son("entiere"); c.gerbe(self.cr + v(0., 0.7, 0.), 24, &["#cfe8ff", "#ffffff"], Gerbe { force: 2.4, ..GERBE }); } }
}

/* ── 5. La chanson de l'oiseau ── */
const CLOCHES: [f64; 5] = [4., 5., 7., 8., 10.];
struct LOiseau { cl: Vec<(N, N, f64)>, o: N, te: N, bh: N, bb: N, ai: Vec<N>, clef: N, vo: Vec<Vec<Mat>>, pr: Cage, chante: f64, bec: f64, sau: f64 }
impl LOiseau {
    fn neuf(c: &mut Ctx) -> LOiseau {
        let cl = (0..5).map(|i| { let (g, b) = (c.n(&format!("cl.{i}.g")), c.n(&format!("cl.{i}.b"))); c.prise(no("c", i), g, prise(Mode::Touche, 0.55).cy(-0.45).raide()); (g, b, 0.) }).collect(); let o = c.n("o"); c.prise(mot("oiseau"), o, prise(Mode::Touche, 0.95).cy(0.9).raide());
        c.cadre = Cadre { vue: Vue { h: 7., y: 0.8, inc: 0.66, ..VUE }, musique: 0.12, ..Cadre::default() }; let vo = (0..5).map(|i| c.mats(&format!("mats.vo.{i}"))).collect(); let pr = Cage::nouvelle(c, "pr", v(1.9, 0., -1.7), 0.9); LOiseau { cl, o, te: c.n("te"), bh: c.n("bh"), bb: c.n("bb"), ai: c.liste("ai"), clef: c.n("clef"), vo, pr, chante: 0., bec: 0., sau: 0. }
    }
}
impl Enigme for LOiseau {
    fn ev(&mut self, c: &mut Ctx, f: &Fait, _: Option<&Coup>) -> bool {
        if f.e == "chante" { self.chante = 3.2; c.son("molette"); for k in 0..5 { c.apres(0.55 + k as f64 * 0.52, k); } return true; } if f.e != "note" { return false; }
        self.cl[f.i].2 = 1.; c.son_a("cloche", &[CLOCHES[f.i], 0.17]); if f.rate { c.apres(0.25, 9); } else if f.bien { let p = c.m[self.cl[f.i].0].p; c.gerbe(p + v(0., -0.8, 0.3), 5, &[TEINTES[f.i]], Gerbe { force: 1., haut: 1.2, ..GERBE }); } true
    }
    fn suite(&mut self, c: &mut Ctx, k: u32) { let p = c.m[self.o].p; self.sau = 1.; if k == 9 { c.son("coin"); self.bec = 0.5; c.signe(QUOI, p + v(0., 2.2, 0.4), MONTE); return; } let n = etat!(c, Melodie).n[k as usize]; self.bec = 0.3; c.son_a("cloche", &[CLOCHES[n], 0.13]); c.signe(SIGNE + n, p + v(0.25 + k as f64 * 0.1, 2.1, 0.7), Monte { taille: 0.75, vx: 0.55, vy: 0.75, duree: 1.7, zig: 0. }); }
    fn vivre(&mut self, c: &mut Ctx, dt: f64) {
        let t = c.t; let (joue, chant) = { let e = etat!(c, Melodie); (e.joue, e.chant) }; self.chante = (self.chante - dt).max(0.); self.bec = (self.bec - dt).max(0.); self.sau = (self.sau - dt * 3.).max(0.); c.m[self.clef].r.0 += if self.chante > 0. { 7. } else if chant > 0 { 0. } else { sin(t * 2.) * 0.02 } * dt; c.m[self.bh].r.0 = -self.bec * 1.6; c.m[self.bb].r.0 = self.bec * 2.; c.m[self.o].p.1 = 0.3 + sin(self.sau * PI) * 0.16; let q = &mut c.m[self.te].r; q.1 = sin(t * 0.9) * 0.25; q.2 = sin(t * 0.7) * 0.08;
        for (i, a) in self.ai.iter().enumerate() { c.m[*a].r.2 = if i > 0 { 1. } else { -1. } * if self.chante > 0. { 0.35 + 0.3 * sin(t * 15.) } else { 0.06 }; } let foyer = c.foyer; for (i, (_, b, k)) in self.cl.iter_mut().enumerate() { *k = (*k - dt * 0.9).max(0.); c.m[*b].r.2 = sin(*k * 22.) * 0.32 * *k; c.m[*b].r.0 = if foyer == Some(no("c", i)) { 0.04 } else { 0. }; }
        for (i, m) in self.vo.iter().enumerate() { let q = if i < joue { fois(teinte(TEINTES[i]), 2.2) } else { teinte("#4a2a38") }; c.regler(m, "diffuse", &q); }
    }
    fn fin(&mut self, c: &mut Ctx, k: f64, _: f64) { self.pr.fin(c, k); }
}
