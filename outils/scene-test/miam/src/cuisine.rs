//! La cuisine : supports, bols, ustensiles, fumées, éclaboussures, filaments de fromage, et les places de la caméra.
use libm::{cos, sin}; use std::f64::consts::PI; use vivant::*;
pub const FOUR: V = V(6.9, 0.2, -1.55); pub const PLAFOND: f64 = 7.3;
/// les supports, et leur hauteur au-dessus du comptoir
pub const POELE: usize = 0; pub const PLANCHE: usize = 1; pub const ASSIETTE: usize = 2; pub const HAUT: [f64; 3] = [0.36, 0.13, 0.05];
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum O { Raclette, Rouleau, Cuillere, Rape, Fromage, Sucrier, Poche, Roulette } const OUTILS: [&str; 8] = ["raclette", "rouleau", "cuillere", "rape", "fromage", "sucrier", "poche", "roulette"];
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Vue { Table, Four, Haut, Vol, Accueil }
pub struct Outil { pub n: N, fuit: bool, la: bool, pub but: V, ry: f64 }
pub struct Bol { pub g: N, halo: N, m_halo: Mat, pub voile: f64, /// ses garnitures, et leur hauteur au repos
    pub dedans: Vec<(N, f64)>, pub ferme: bool, pub but: f64 }
#[derive(Clone, Copy)] struct Grain { p: V, v: V, t: f64, a: f64, lumiere: f64, vie: f64, grossit: f64, poids: f64, age: f64, c: [f64; 3] }
#[derive(Clone, Copy, Default)] struct Goutte { p: V, v: V, t: f64, vie: f64 } struct Fil { x: f64, z: f64, y: f64, v: f64, fin: f64, a: f64, b: f64, s: f64 }
pub struct Cuisine { pub racine: N, pub supports: [N; 3], pub rechaud: N, pub bols: Vec<Bol>, pub outils: Vec<Outil>, pub cible: N, m_cible: Mat, fum: N, gou: N, gaz: N, braise: N, fil: N, voiliers: Vec<(N, V)>, ballon: N, grains: Vec<Grain>, max: usize, gouttes: Vec<Goutte>, ig: usize, fils: Vec<Fil>, pub t: f64, u: [R; 6], /// points de l'image sur sa hauteur, pour la taille des fumées
    pub points: f64, pub d: De }
/// une bouffée, avec ce qu'elle a d'ordinaire
#[derive(Clone, Copy)] pub struct Bouffee { pub p: V, pub v: V, pub t: f64, pub a: f64, pub lumiere: f64, pub vie: f64, pub grossit: f64, pub poids: f64, pub c: &'static str } pub const BOUFFEE: Bouffee = Bouffee { p: V(0., 0., 0.), v: V(0., 0., 0.), t: 0.4, a: 0.3, lumiere: 0., vie: 1., grossit: 0.5, poids: 0., c: "#ffffff" };
fn vers(a: &mut f64, b: f64, k: f64, dt: f64) { *a += (b - *a) * amorti(dt, k); }
impl Cuisine {
    pub fn nouvelle(m: &mut Monde, d: De) -> Cuisine {
        let racine = m.scenes[m.scene("lieu")].racine; let bols = (0..5).map(|i| { let (g, halo) = (m.n(&format!("bols.{i}.g")), m.n(&format!("bols.{i}.halo"))); let m_halo = m.mat_de(halo); Bol { g, halo, m_halo, voile: 0., dedans: vec![], ferme: true, but: 1. } }).collect(); let outils = OUTILS.iter().map(|o| Outil { n: m.n(&format!("outils.{o}")), fuit: false, la: false, but: V(0., 0., 0.), ry: 0. }).collect();
        let voiliers = m.liste("voiliers").into_iter().zip([V(-21., -9.1, 0.16), V(3.5, -9.9, -0.12), V(-6.5, -8.6, 0.1)]).collect(); let (fum, gou, fil, cible, creme) = (m.n("fum"), m.n("gou"), m.n("fil"), m.n("cible"), m.n("creme")); let max = m.forme_de(fum).attributs["position"].v.len() / 3; let ng = m.maille(gou).combien(); for n in [fum, gou, cible, fil] { m[n].vu = true; } m[creme].vu = false; m.detacher(fil);
        let u = ["uT", "uH", "uBrule", "uBp", "uBc", "uPose"].map(|n| m.partage(&format!("U.{n}"))); let mut c = Cuisine { racine, supports: ["poele", "planche", "assiette"].map(|n| m.n(n)), rechaud: m.n("rechaud"), bols, outils, cible, m_cible: m.mat_de(cible), fum, gou, gaz: m.n("gaz"), braise: m.n("braise"), fil, voiliers, ballon: m.n("ballon"), grains: vec![], max, gouttes: vec![Goutte::default(); ng], ig: 0, fils: vec![], t: 0., u, points: 840., d }; for i in 0..5 { let b = &c.bols[i]; m[b.g].taille(0.001); m[b.g].vu = false; } c.vivre(m, 0.); c
    }
    /* ── Ustensiles ── */
    pub fn montre(&mut self, m: &mut Monde, o: O, x: f64, y: f64, z: f64, ry: f64) { let q = &mut self.outils[o as usize]; m[q.n].vu = true; q.but = V(x, y + 0.06, z); q.ry = ry; if !q.la { q.la = true; m[q.n].p = V(x + 2.2, 3.4, z + 1.); } }
    pub fn range(&mut self) { for q in &mut self.outils { q.fuit = true; } }
    pub fn rappelle(&mut self, o: O) { let q = &mut self.outils[o as usize]; q.fuit = false; q.la = false; }
    pub fn sortir(&mut self, m: &Monde, o: O) { for (i, q) in self.outils.iter_mut().enumerate() { if i != o as usize && m[q.n].vu { q.fuit = true; } } if self.outils[o as usize].fuit { self.rappelle(o); } }
    pub fn dehors(&self, m: &Monde, o: O) -> bool { let q = &self.outils[o as usize]; m[q.n].vu && !q.fuit }
    pub fn bouger(&mut self, m: &mut Monde, dt: f64) { for (i, u) in self.outils.iter_mut().enumerate() { let q = &mut m[u.n]; if !q.vu { continue; } if u.fuit { q.p.1 += dt * 14.; q.p.0 += dt * 9.; if q.p.1 > 6.5 { q.vu = false; u.fuit = false; u.la = false; } continue; } q.p = q.p.vers(u.but, amorti(dt, 26.)); let mut d = u.ry - q.r.1; if i != O::Cuillere as usize { while d > PI / 2. { d -= PI; } while d < -PI / 2. { d += PI; } } q.r.1 += d * amorti(dt, 16.); } }
    /* ── Bols ── */
    pub fn halo(&mut self, m: &mut Monde, i: usize, oui: bool, dt: f64) { let b = &mut self.bols[i]; vers(&mut b.voile, if oui { 0.95 } else { 0. }, 16., dt); m.regler(b.m_halo, "opacity", &[b.voile]); m[b.halo].vu = b.voile > 0.01; }
    pub fn vider(&mut self, m: &mut Monde, i: usize) { for (n, _) in self.bols[i].dedans.drain(..) { m.oter(n); } }
    pub fn ranger_bols(&mut self) { for b in &mut self.bols { b.ferme = true; } }
    /// l'anneau qui montre où le plat retombe ; `k` : bientôt, de 0 à 1
    pub fn viser(&mut self, m: &mut Monde, x: Option<f64>, h: f64, k: f64) { m[self.cible].vu = x.is_some(); m.regler(self.m_cible, "opacity", &[if x.is_some() { 0.25 + 0.6 * k } else { 0. }]); if let Some(x) = x { let n = &mut m[self.cible]; n.p = V(x, h + 0.14, 0.); n.taille(1.25 + (1. - k) * 0.5); } }
    /* ── Fumées, étincelles, gouttes, fromage ── */
    pub fn souffle(&mut self, b: Bouffee) { if self.grains.len() >= self.max { self.grains.remove(0); } self.grains.push(Grain { p: b.p, v: b.v, t: b.t, a: b.a, lumiere: b.lumiere, vie: b.vie, grossit: b.grossit, poids: b.poids, age: 0., c: teinte(b.c) }); }
    pub fn vapeur(&mut self, x: f64, y: f64, z: f64, n: usize, f: f64) { for _ in 0..n { let d = &mut self.d; let b = Bouffee { p: V(x + d.entre(-0.8, 0.8), y, z + d.entre(-0.6, 0.6)), v: V(d.entre(-0.12, 0.12), d.entre(0.5, 0.95), d.entre(-0.08, 0.08)), t: d.entre(0.35, 0.7), a: 0.11 * f, vie: d.entre(1.2, 2.), grossit: 0.8, c: "#fff4ec", lumiere: 0.25, poids: 0. }; self.souffle(b); } }
    pub fn fumee(&mut self, x: f64, y: f64, z: f64, n: usize) { for _ in 0..n { let d = &mut self.d; let b = Bouffee { p: V(x + d.entre(-0.7, 0.7), y, z + d.entre(-0.5, 0.5)), v: V(d.entre(-0.25, 0.25), d.entre(0.8, 1.7), d.entre(-0.1, 0.2)), t: d.entre(0.5, 1.), a: 0.42, vie: d.entre(1., 1.9), grossit: 1.1, c: "#2a2430", ..BOUFFEE }; self.souffle(b); } }
    pub fn etincelles(&mut self, x: f64, y: f64, z: f64, n: usize, c: &'static str) { for _ in 0..n { let d = &mut self.d; let (a, v) = (d.entre(0., 7.), d.entre(1., 3.4)); let b = Bouffee { p: V(x, y, z), v: V(cos(a) * v, d.entre(1.4, 4.), sin(a) * v * 0.6), t: d.entre(0.09, 0.2), a: 1., lumiere: 0.75, vie: d.entre(0.4, 0.9), grossit: -0.1, poids: 6., c }; self.souffle(b); } }
    pub fn gicle(&mut self, m: &mut Monde, x: f64, y: f64, z: f64, n: usize, c: &str, f: f64) { let c = teinte(c); for _ in 0..n { let d = &mut self.d; let (a, v) = (d.entre(0., 7.), d.entre(0.5, 2.2) * f); self.gouttes[self.ig] = Goutte { p: V(x, y, z), v: V(cos(a) * v, d.entre(1.2, 3.4) * f, sin(a) * v), t: d.entre(0.5, 1.5), vie: 1. }; m.maille(self.gou).teindre(self.ig, c); self.ig = (self.ig + 1) % self.gouttes.len(); } }
    pub fn filament(&mut self, m: &mut Monde, x: f64, z: f64, y: f64, fin: f64) { if self.fils.len() < m.maille(self.fil).combien() { let d = &mut self.d; self.fils.push(Fil { x, z, y, v: 0., fin, a: d.entre(0., 7.), b: d.entre(-0.5, 0.5), s: d.entre(0.75, 1.3) }); } }
    /// le fromage râpé suit ce plat
    pub fn fils_sur(&mut self, m: &mut Monde, g: N) { m.donner(self.fil, g); m[self.fil].vu = true; }
    pub fn vide_fils(&mut self, m: &mut Monde) { self.fils.clear(); m.maille(self.fil).nombre = 0; m.detacher(self.fil); }
    /// s'il est encore sur ce plat, qu'on range
    pub fn quitter(&mut self, m: &mut Monde, g: N) { if m[self.fil].parent == Some(g) { self.vide_fils(m); } }
    pub fn vivre_fils(&mut self, m: &mut Monde, dt: f64, fonte: f64) { if self.fils.is_empty() { return; } let l = m.maille(self.fil); l.nombre = self.fils.len(); for (i, f) in self.fils.iter_mut().enumerate() { if f.y > f.fin { f.v -= 11. * dt; f.y = f.fin.max(f.y + f.v * dt); } let k = f.s * (1. - fonte * 0.98); l.poser(i, &composer(V(f.x, f.y - fonte * 0.03, f.z), euler(V(f.b, f.a, 0.), *b"XYZ"), V(k, k * (1. - fonte * 0.5), k))); } }
    /// ce qui bouge tout seul
    pub fn vivre(&mut self, m: &mut Monde, dt: f64) {
        self.t += dt; let t = self.t; m.mettre(self.u[0], &[t]); m.mettre(self.u[1], &[self.points]); m[self.braise].lampe.as_mut().unwrap().force = 9. + sin(t * 11.) + sin(t * 23.) * 0.8;
        for (n, u) in &self.voiliers { let q = &mut m[*n]; q.p.0 = u.0 + 9. * sin(t * u.2 * 0.12); q.p.1 = u.1 + 0.05 * sin(t * 1.3 + u.0); q.r.2 = 0.035 * sin(t * 1.1 + u.0); } let q = &mut m[self.ballon]; q.p = V(5.2 + 3. * sin(t * 0.03), 4.8 + 0.5 * sin(t * 0.22), -40.); q.r.1 = t * 0.08;
        if m[self.rechaud].vu { let l = m.maille(self.gaz); for i in 0..36 { let a = i as f64 / 36. * 2. * PI; l.poser(i, &composer(V(cos(a) * 0.95, 0.1, sin(a) * 0.95), [0., 0., 0., 1.], V(1., 0.8 + 0.35 * sin(t * 19. + i as f64 * 2.7), 1.))); } }
        for q in &mut self.grains { q.age += dt; q.v.1 -= q.poids * dt; q.p += q.v * dt; q.t = (q.t + q.grossit * dt).max(0.02); } self.grains.retain(|q| q.age <= q.vie); let n = self.grains.len(); m.maille(self.fum).tire = (0, Some(n as u32)); m[self.fum].vu = n > 0;
        if n > 0 { let f = m.forme_de(self.fum); let p = f.serie("position"); for (i, q) in self.grains.iter().rev().enumerate() { for (k, v) in [q.p.0, q.p.1, q.p.2].into_iter().enumerate() { p[i * 3 + k] = v as f32; } } let c = f.serie("co"); for (i, q) in self.grains.iter().rev().enumerate() { let l = q.age / q.vie; for (k, v) in [q.c[0], q.c[1], q.c[2], q.a * (l * 6.).min(1.) * (1. - l)].into_iter().enumerate() { c[i * 4 + k] = v as f32; } } let d = f.serie("de"); for (i, q) in self.grains.iter().rev().enumerate() { d[i * 2] = q.t as f32; d[i * 2 + 1] = q.lumiere as f32; } }
        let mut une = false; let l = m.maille(self.gou); for (i, q) in self.gouttes.iter_mut().enumerate() { if q.vie <= 0. && dt > 0. { continue; } une = true; q.vie -= dt; q.v.1 -= 9. * dt; q.p += q.v * dt; if q.p.1 < 0.03 && q.v.1 < 0. { q.p.1 = 0.03; q.v.0 = 0.; q.v.2 = 0.; } let k = if q.vie > 0. { q.t * (q.vie * 3.).min(1.) } else { 0. }; l.poser(i, &composer(q.p, [0., 0., 0., 1.], V(k, k, k))); } m[self.gou].vu = une;
    }
    pub fn bruler(&self, m: &mut Monde, k: f64) { m.mettre(self.u[2], &[k]); }
    /// le comptoir poli renvoie la couleur du gourmand, et l'ombre de ce qui est posé
    pub fn refleter(&self, m: &mut Monde, bete: Option<(f64, f64, [f64; 3])>, pose: bool) { let (x, y) = bete.map_or((0., -9.), |b| (b.0, b.1)); m.mettre(self.u[3], &[x, y, -3.95]); if let Some(b) = bete { m.mettre(self.u[4], &b.2); } m.mettre(self.u[5], &[0., 0., if pose { 1. } else { 0. }]); }
}
/// d'où l'on regarde : place, but, ouverture
pub fn vue(n: Vue, aspect: f64) -> (V, V, f64) {
    let d = aspect < 1.; let e = b01(1.75 - aspect); // écran étroit : on recule un peu
    match (n, d) {
        (Vue::Four, true) => (V(FOUR.0, 3.2, 6.3), V(FOUR.0, 0.75, -1.2), 58.), (Vue::Four, false) => (V(FOUR.0 - 0.3, 2.9, 4.4 + e), V(FOUR.0, 0.72, -1.3), 45.),
        (Vue::Haut, true) => (V(0., 3.6, 8.), V(0., 5.1, -0.8), 62.), (Vue::Haut, false) => (V(0., 3.2, 7.4), V(0., 4.6, -1.), 56.),
        (Vue::Vol, true) => (V(0., 4.9, 7.6), V(0., 2., -0.6), 62.), (Vue::Vol, false) => (V(0., 4., 7.2), V(0., 1.9, -1.), 52.),
        (Vue::Accueil, true) => (V(0.5, 3.5, 6.6), V(0., -0.75, -0.6), 52.), (Vue::Accueil, false) => (V(-1.1, 3., 5.9), V(-1.45, 0.85, -1.), 40.),
        (Vue::Table, true) => (V(0., 5.5, 6.2), V(0., 1.15, -0.65), 62.), (Vue::Table, false) => (V(0., 4.75, 5.95 + e * 0.8), V(0., 0.72, -0.95), 49.),
    }
}
