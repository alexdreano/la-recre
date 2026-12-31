//! Tout ce qui bouge sur la table : attractions, lumières, étincelles, traînées, billes. Aucune règle ici.
use crate::plateau::*; use crate::physique::{Bille, Mode, Physique}; use libm::{cos, exp, hypot, pow, sin}; use std::f64::consts::PI; use vivant::*;
pub const ARC: [&str; 6] = ["#ee4b52", "#ff9148", "#2fae98", "#4fb0ea", "#9b7cf0", "#ff8fb2"];
/// les groupes d'ampoules : bord, manège, canards, boîtes, rampe, roue, chapiteau de gauche, de droite, parc, lettres
pub const MANEGE: usize = 1; pub const CANARDS: usize = 2; pub const BOITES: usize = 3; pub const RAMPES: usize = 4; pub const ROUES: usize = 5; pub const GAUCHES: usize = 6; pub const DROITES: usize = 7; pub const MOTS: usize = 9;
/// plein jour, puis soir de fête : ciel en haut, en bas, au fond, clair, soleil, montagnes, lumière du ciel, du sol ; forces du soleil, du ciel, des reflets
const JOUR: ([&str; 8], [f64; 3]) = (["#2f7fe0", "#ffd6a8", "#2a8a9c", "#8cc8f5", "#ffd29a", "#6a7fcf", "#cfe2ff", "#c7b27a"], [3.7, 1., 0.65]); const SOIR: ([&str; 8], [f64; 3]) = (["#1b1f78", "#f58a7a", "#2b4a86", "#6a4fb8", "#ffa27a", "#43398f", "#8f8cf0", "#7a5aa8"], [1., 0.8, 0.42]);
struct Bumper { tourne: N, socle: N, v: f64, p: f64, dx: f64, dz: f64 }
struct Boite { n: N, repos: V, vole: bool, v: V, w: V }
enum Dessin { Canard(N), Boites(Vec<Boite>) } struct Stand { d: Dessin, k: f64 }
struct Trampo { g: N, m: N, k: f64, v: f64, p: f64 }
struct Voyant { m: N, h: N, mm: Mat, mh: Mat, c: [f64; 3], v: f64 }
struct Vue { m: N, sol: N, msol: Mat, t: N, de: V, id: u32, passe: Vec<V>, tp: f64 }
#[derive(Clone, Copy, Default)] struct Grain { t: f64, d: f64, g: f64, f: f64, c: [f64; 3], p: [f64; 3], v: [f64; 3] }
/// le rang de chaque voyant : quatre lettres, la rampe, la roue, trois canards, trois piles, ×2 à ×5, le cœur
pub const V_LETTRE: usize = 0; pub const V_RAMPE: usize = 4; pub const V_ROUE: usize = 5; pub const V_CIBLE: usize = 6; pub const V_MULT: usize = 12; pub const V_COEUR: usize = 16;
const VOYANTS: [(&str, &str); 17] = [("L0", "#ee4b52"), ("L1", "#ff9148"), ("L2", "#2fae98"), ("L3", "#4fb0ea"), ("rampe", "#2fae98"), ("roue", "#ff9148"), ("canards0", "#efb545"), ("canards1", "#efb545"), ("canards2", "#efb545"), ("boites0", "#ff8fb2"), ("boites1", "#ff8fb2"), ("boites2", "#ff8fb2"), ("x2", "#4fb0ea"), ("x3", "#2fae98"), ("x4", "#ff9148"), ("x5", "#ff8fb2"), ("coeur", "#ee4b52")];
const HALOS: [usize; 7] = [MANEGE, GAUCHES, DROITES, CANARDS, BOITES, RAMPES, ROUES]; const LONG: usize = 16;
pub struct Fete { bumpers: Vec<Bumper>, chevaux: Vec<N>, stands: Vec<Stand>, frondes: Vec<(N, f64)>, bat: Vec<N>, trampo: Vec<Trampo>, ressort: (N, N), roue: N, nacelles: Vec<N>, pub angle: f64, pub elan: f64, rail: Vec<V>, haut: Vec<V>, voyants: Vec<Voyant>, halos: Vec<(Mat, usize)>, grains: N, k: Vec<Grain>, suite: usize, vif: bool, vues: Vec<Vue>, pub rigole: Vec<N>, /// l'éclairage de chaque groupe d'ampoules
    pub g: [f64; 12], pub nuit: f64, ciel: [R; 5], mont: R, r_nuit: R, temps: R, a_temps: R, a_g: R, a_fete: R, lampes: [N; 4], scene: usize, t_ciel: f64, t_amp: f64, de: De, leger: bool }
impl Fete {
    pub fn nouvelle(m: &mut Monde, rail: &Rail, graine: u64, leger: bool) -> Fete {
        let n = |s: String| m.n(&s); let bumpers = (0..3).map(|i| Bumper { tourne: n(format!("bumpers.{i}.tourne")), socle: n(format!("bumpers.{i}.socle")), v: 0., p: 0., dx: 0., dz: 0. }).collect();
        let stands = (0..6).map(|i| Stand { k: 0., d: if i < 3 { Dessin::Canard(n(format!("cibles.{i}.m"))) } else { Dessin::Boites([V(0., 0., -0.14), V(0., 0., 0.14), V(0., 0.28, 0.)].into_iter().enumerate().map(|(k, repos)| Boite { n: n(format!("cibles.{i}.l.{k}")), repos, vole: false, v: V(0., 0., 0.), w: V(0., 0., 0.) }).collect()) } }).collect();
        let trampo = (0..2).map(|i| Trampo { g: n(format!("trampo.{i}.g")), m: n(format!("trampo.{i}.m")), k: 1., v: 0., p: 0. }).collect(); let voyants = VOYANTS.iter().map(|(k, c)| { let (a, h) = (n(format!("voyants.{k}.m")), n(format!("voyants.{k}.h"))); Voyant { m: a, h, mm: m.mat_de(a), mh: m.mat_de(h), c: teinte(c), v: 0. } }).collect();
        let vues = (0..6).map(|i| { let sol = n(format!("billes.{i}.sol")); Vue { m: n(format!("billes.{i}.m")), sol, msol: m.mat_de(sol), t: n(format!("billes.{i}.t")), de: V(0., 0., 0.), id: 0, passe: vec![], tp: 0. } }).collect();
        // les rails penchent dans les virages : le « haut » de chaque point suit la courbure
        let w: Vec<V> = rail.pts.iter().map(|p| vers(p[0], p[1], p[2])).collect(); let l = w.len(); let t: Vec<V> = (0..l).map(|i| (w[(i + 1).min(l - 1)] - w[i.saturating_sub(1)]).unit()).collect(); let haut = (0..l).map(|i| { let mut c = V(0., 0., 0.); for k in -4i32..=4 { let j = (i as i32 + k).clamp(1, l as i32 - 2) as usize; c += t[j + 1] - t[j - 1]; } (V(0., 1., 0.) + c * (2.3 / (18. * rail.pas))).le_long(t[i]).unit() }).collect();
        let u = |s: &str| m.partage(s); let grains = n("grains".into()); let mut f = Fete { bumpers, chevaux: m.liste("chevaux"), stands, frondes: m.liste("frondes").into_iter().map(|n| (n, 0.)).collect(), bat: m.liste("bat"), trampo, ressort: (n("lanceur.m".into()), n("lanceur.r".into())), roue: n("roue".into()), nacelles: m.liste("nacelles"), angle: 0., elan: 0.25, rail: w, haut, voyants, halos: m.liste("halos").into_iter().zip(HALOS).map(|(n, g)| (m.mat_de(n), g)).collect(), grains, k: vec![], suite: 0, vif: true, vues, rigole: m.liste("rigole"), g: [0.5; 12], nuit: 0., ciel: ["U.uHaut", "U.uBas", "U.uProf", "U.uClair", "U.uSol"].map(u), mont: u("uMont"), r_nuit: u("U.uNuit"), temps: u("U.uT"), a_temps: u("UA.uT"), a_g: u("UA.uG"), a_fete: u("UA.uFete"), lampes: ["sol", "hemi", "contre", "foyer"].map(|s| m.n(s)), scene: m.scene("lieu"), t_ciel: 0., t_amp: 0., de: De::nouveau(graine), leger };
        let nb = { let g = m.forme_de(grains); g.sommets("color").fill(0.); g.sommets("position").len() / 3 }; f.k = vec![Grain::default(); nb]; let h = m.partage("UA.uEch"); m.hauteurs.push((h, 0.5 / libm::tan(13f64.to_radians()))); f.heure(m, 0.); f
    }
    /// du plein jour (0) au soir de fête (1)
    pub fn heure(&mut self, m: &mut Monde, n: f64) {
        self.nuit = n; let c = |i: usize| melc(teinte(JOUR.0[i]), teinte(SOIR.0[i]), n); let v = |i: usize| mel(JOUR.1[i], SOIR.1[i], n); for i in 0..5 { m.mettre(self.ciel[i], &c(i)); } m.mettre(self.mont, &c(5)); m.mettre(self.r_nuit, &[n]); let s = &mut m.scenes[self.scene]; s.force = v(2); if let Some(b) = &mut s.brume { b.0 = c(1); }
        let [sol, hemi, contre, foyer] = self.lampes; let mut l = |i: N, k: [f64; 3], f: f64| { let l = m[i].lampe.as_mut().unwrap(); l.couleur = k; l.force = f; }; l(sol, c(4), v(0)); l(hemi, c(6), v(1)); l(contre, c(6), v(0) * 0.22); l(foyer, teinte("#ffb066"), n * 16.); m[hemi].lampe.as_mut().unwrap().sol = c(7);
    }
    /* ── La bille, en l'air ── */
    /// là où une nacelle porte la bille
    pub fn nacelle(&self, i: usize) -> V { let a = self.tour(i); let (y, r) = (sin(a) * ROUE.r - 0.42, ROUE.penche); vers(ROUE.x, ROUE.y, ROUE.h) + V(cos(a) * ROUE.r, y * cos(r), -y * sin(r)) }
    pub fn tour(&self, i: usize) -> f64 { self.angle + i as f64 / ROUE.nb as f64 * 2. * PI }
    pub fn basse(&self) -> usize { (0..ROUE.nb).map(|i| sin(self.tour(i) + 0.35)).enumerate().fold((0, 9.), |a, b| if b.1 < a.1 { b } else { a }).0 }
    fn sur_rail(&self, s: f64, pas: f64) -> V { let l = self.rail.len(); let i = ((s / pas).round() as usize).min(l - 1); let k = borne(s / pas, 0., l as f64 - 1.01); let j = k as usize; self.rail[j].vers(self.rail[j + 1], k - j as f64) + self.haut[i] * ((RB + 0.02) * (0.4 + s).min(1.)) }
    /* ── Ce que les règles déclenchent ── */
    pub fn taper(&mut self, i: usize, a: f64) { let b = &mut self.bumpers[i]; b.v = 9.; b.dx = cos(a); b.dz = -sin(a); }
    pub fn repousser(&mut self, i: usize) { self.frondes[i].1 = 1.; } pub fn rebondir(&mut self, i: usize) { self.trampo[i].v = 14.; }
    pub fn tomber(&mut self, i: usize) { let s = CIBLES[i].0.signum(); let d = &mut self.de; if let Dessin::Boites(l) = &mut self.stands[i].d { for b in l { b.vole = true; b.v = V(s * d.entre(1., 3.5), d.entre(4., 7.), d.entre(-3., 1.)); b.w = V(d.entre(-14., 14.), d.entre(-9., 9.), d.entre(-14., 14.)); } } }
    fn grain(&mut self, g: Grain) { let n = self.suite % self.k.len(); self.k[n] = g; self.suite += 1; }
    pub fn etincelles(&mut self, o: V, n: usize, force: f64, c: Option<&str>) { for _ in 0..n { let d = &mut self.de; let a = d.entre(0., 2. * PI); let f = force * d.entre(0.35, 1.); let v = [cos(a) * f, d.entre(0.5, 1.1) * force, sin(a) * f]; let t = d.entre(0.35, 0.75); let c = teinte(c.unwrap_or(ARC[(d.un() * 6.) as usize])); self.grain(Grain { t, d: t, g: 13., f: 1.6, c, p: [o.0, o.1, o.2], v }); } }
    pub fn fusee(&mut self, o: V) { let mut c = || teinte(ARC[(self.de.un() * 6.) as usize]); let (a, b) = (c(), c()); let n = if self.leger { 46 } else { 80 }; let f = self.de.entre(5., 8.); for j in 0..n { let h = 1. - 2. * (j as f64 + 0.5) / n as f64; let t = j as f64 * 2.4; let l = (1. - h * h).sqrt(); let r = f * if j % 3 > 0 { 1. } else { 0.55 }; let d = self.de.entre(0.9, 1.5); self.grain(Grain { t: d, d, g: 3., f: 1.7, c: if j % 3 > 0 { a } else { b }, p: [o.0, o.1, o.2], v: [cos(t) * l * r, h * r, sin(t) * l * r] }); } }
    /* ── À chaque image ── */
    /// manege : son entrain, de 0 à 1 ; charge : le ressort, de 0 à 1
    pub fn bouger(&mut self, m: &mut Monde, dt: f64, t: f64, p: &Physique, manege: f64, charge: f64) {
        for (i, b) in self.bumpers.iter_mut().enumerate() { b.v += (-b.p * 420. - b.v * 13.) * dt; b.p += b.v * dt; let s = 1. + b.p * 0.8; m[b.socle].e = V(s, 1., s); let o = &mut m[b.tourne]; let l = 1. + b.p * 0.35; o.e = V(l, 1. - b.p * 0.7, l); o.p = V(-b.dx * b.p * 0.12, 0., -b.dz * b.p * 0.12); if i == 0 { o.r.1 = (o.r.1 - dt * (0.6 + manege * 2.2 + b.p.max(0.) * 9.)) % (2. * PI); for (n, c) in self.chevaux.iter().enumerate() { m[*c].p.1 = 0.55 + sin(t * (2.4 + manege * 3.) + n as f64 * 2.1) * 0.1; } } }
        let k = amorti(dt, 14.); for (i, s) in self.stands.iter_mut().enumerate() { let bas = p.cibles[i].bas; s.k += (bas as u8 as f64 - s.k) * amorti(dt, if bas { 16. } else { 9. }); let j = i as f64; match &mut s.d {
            Dessin::Canard(n) => { let o = &mut m[*n]; o.p = V(-0.1 * s.k, -0.72 * s.k + sin(t * 3. + j * 1.7) * 0.02, 0.); o.r = V(sin(t * 2.2 + j) * 0.07, 0., 1.1 * s.k); o.vu = s.k < 0.97; }
            Dessin::Boites(l) => for b in l { let o = &mut m[b.n]; if b.vole { b.v.1 -= 16. * dt; o.p += b.v * dt; o.r += b.w * dt; o.vu = o.p.1 > -1.5; if !bas { b.vole = false; o.p = b.repos + V(0., 0.8, 0.); o.r = V(0., 0., 0.); o.vu = true; } } else { o.p = V(b.repos.0, o.p.1 + (b.repos.1 - o.p.1) * k, b.repos.2); o.r = V(0., 0., 0.); o.vu = true; } }
        } }
        for (i, n) in self.bat.iter().enumerate() { let a = p.bat[i].a; m[*n].r.1 = if i == 0 { a } else { PI - a }; } for (i, (n, v)) in self.frondes.iter_mut().enumerate() { *v = (*v - dt * 7.).max(0.); let d = sin(*v * PI) * 0.16; let o = &mut m[*n]; o.p.0 = if i == 0 { d } else { -d }; o.p.2 = -d * 0.5; }
        for (i, s) in self.trampo.iter_mut().enumerate() { s.k += (p.trampo[i] as u8 as f64 - s.k) * amorti(dt, 6.); s.v += (-s.p * 300. - s.v * 9.) * dt; s.p += s.v * dt; m[s.g].p.1 = -0.4 * (1. - s.k); m[s.g].vu = s.k > 0.03; m[s.m].p.1 = -s.p * 0.15; }
        self.angle += dt * self.elan; m[self.roue].r.2 = self.angle; for i in 0..self.nacelles.len() { let a = self.tour(i); let o = &mut m[self.nacelles[i]]; o.p = V(cos(a) * ROUE.r, sin(a) * ROUE.r, 0.); o.r = V(ROUE.penche * 0.7, 0., sin(t * 1.6 + i as f64) * 0.06); }
        m[self.ressort.0].p.2 = -0.86 + charge * 0.55; m[self.ressort.1].e.1 = 0.92 - charge * 0.55;
    }
    /// but : l'éclairage voulu de chaque groupe d'ampoules ; sols : celui de chaque voyant du sol
    pub fn eclairer(&mut self, m: &mut Monde, dt: f64, but: &[f64; 10], sols: &[f64; 17], fete: bool) {
        for (g, b) in self.g.iter_mut().zip(but) { *g += (b - *g) * amorti(dt, 18.); } self.t_amp += dt; self.t_ciel += dt; m.mettre(self.a_g, &self.g); m.mettre(self.a_temps, &[self.t_amp]); m.mettre(self.temps, &[self.t_ciel]); m.mettre(self.a_fete, &[fete as u8 as f64]);
        let n = self.nuit + borne(fete as u8 as f64 - self.nuit, -dt * 0.5, dt * 0.6); if n != self.nuit { self.heure(m, n); } for (a, g) in &self.halos { m.regler(*a, "opacity", &[(self.g[*g] * (0.04 + 0.34 * n)).min(0.8)]); }
        let blanc = teinte("#fff2dd"); for (q, b) in self.voyants.iter_mut().zip(sols) { q.v += (b - q.v) * amorti(dt, 16.); m.regler(q.mm, "diffuse", &fois(melc(q.c, blanc, 0.55 * (1. - q.v)), 0.8 + 0.75 * q.v)); m.regler(q.mm, "opacity", &[0.85 + 0.15 * q.v]); m.regler(q.mh, "opacity", &[q.v * 0.7]); m[q.h].vu = q.v > 0.02; m[q.m].vu = true; }
    }
    pub fn briller(&mut self, m: &mut Monde, dt: f64) {
        let vif = self.k.iter().any(|e| e.t > 0.); if !vif && !self.vif { return; } self.vif = vif; let g = m.forme_de(self.grains); let mut c = std::mem::take(g.sommets("color")); let p = g.sommets("position");
        for (n, e) in self.k.iter_mut().enumerate() { let a = n * 3; if e.t <= 0. { c[a..a + 3].fill(0.); continue; } e.t -= dt; let f = exp(-e.f * dt); for v in &mut e.v { *v *= f; } e.v[1] -= e.g * dt; let u = (e.t / e.d).max(0.) * 1.5; for j in 0..3 { e.p[j] += e.v[j] * dt; p[a + j] = e.p[j] as f32; c[a + j] = (e.c[j] * u) as f32; } } *g.sommets("color") = c;
    }
    pub fn rouler(&mut self, m: &mut Monde, dt: f64, t: f64, p: &Physique, fete: bool) {
        for i in 0..self.vues.len() {
            let b = p.billes.get(i).copied(); let vu = b.is_some_and(|b| !b.roue.is_some_and(|r| r.t < 0.4 && r.t > 0.2)); let Some(b) = b else { let v = &mut self.vues[i]; v.passe.clear(); v.id = 0; for n in [v.m, v.t, v.sol] { m[n].vu = false; } continue; };
            let q = if let Mode::Rail { s, .. } = b.mode { self.sur_rail(s, p.rail.pas) } else { vers(b.x, b.y, b.h) }; let v = &mut self.vues[i]; if v.id != b.id { v.passe.clear(); v.id = b.id; } m[v.m].vu = vu; m[v.t].vu = vu; m[v.m].p = q;
            trainee(m, v, dt, q, b01((vitesse(&b) - 5.) / 20.), teinte(if fete { ARC[(t * 8.) as usize % 6] } else { "#c8a878" }));
            // la bille roule vraiment : elle tourne autour de l'axe couché en travers de sa route
            let d = (q - v.de).long(); if d > 1e-4 && d < 2. { let a = V(q.2 - v.de.2, 0., v.de.0 - q.0); if a.dot(a) > 1e-9 { let o = &mut m[v.m]; let r = qmul(qaxe(a.unit(), d / RB), o.rotation()); let l = r.iter().map(|v| v * v).sum::<f64>().sqrt(); o.q = Some(r.map(|v| v / l)); } } v.de = q;
            let h = q.1 - RB; let o = &mut m[v.sol]; o.vu = vu && h < 1.2 && !matches!(b.mode, Mode::Rail { .. }); o.p = V(q.0 + h * 0.3, 0.035, q.2 + h * 0.1); m.regler(v.msol, "opacity", &[0.85 * b01(1. - h / 1.2)]);
        }
    }
}
fn vitesse(b: &Bille) -> f64 { match b.mode { Mode::Rail { vs, .. } => vs, Mode::Vol(_) => 14., Mode::Tenu => 0., Mode::Libre => hypot(b.vx, b.vy) } }
/// ruban lumineux couché derrière la bille
fn trainee(m: &mut Monde, v: &mut Vue, dt: f64, o: V, vite: f64, q: [f64; 3]) {
    let h = &mut v.passe; if h.first().is_some_and(|a| (*a - o).long() > 3.) { h.clear(); } v.tp += dt; if v.tp > 0.012 || h.is_empty() { v.tp = 0.; h.insert(0, o); h.truncate(LONG); } else { h[0] = o; }
    let (mut p, mut c) = ([0f32; LONG * 6], [0f32; LONG * 6]); for i in 0..LONG { let (a, b) = (h[i.min(h.len() - 1)], h[(i + 1).min(h.len() - 1)]); let (dx, dz) = (a.0 - b.0, a.2 - b.2); let d = hypot(dx, dz); let d = if d > 0. { d } else { 1. }; let f = 1. - i as f64 / LONG as f64; let w = 0.23 * f; let k = vite * pow(f, 1.8) * 0.55; for (j, s) in [1., -1.].into_iter().enumerate() { let x = i * 6 + j * 3; for (n, u) in [a.0 - dz / d * w * s, a.1 - 0.08, a.2 + dx / d * w * s].into_iter().enumerate() { p[x + n] = u as f32; c[x + n] = (q[n] * k) as f32; } } }
    let g = m.forme_de(v.t); g.sommets("position").copy_from_slice(&p); g.sommets("color").copy_from_slice(&c);
}
