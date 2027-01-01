//! « Bim » : onze mini-duels à deux. Les règles sont dans `regles` ; ici, le théâtre : un lieu, deux animaux, un duel et sa mise en scène. Le décor vient du relevé (`games/bim/rust/` : ce qui est commun, puis un fichier par lieu), dessiné par `vivant`. Fiches, touches et sons sont à la page.
pub mod bete; pub mod effets; pub mod mises; pub mod regles; #[cfg(target_arch = "wasm32")] pub mod web;
use bete::*; use effets::*; use libm::{cos, exp, sin, tan}; use mises::*; use regles::{DT, Duel, Memo}; use std::f64::consts::PI; use vivant::*;
/// où se joue chaque duel, dans l'ordre de `regles::NOMS`, puis la remise de la coupe
pub const LIEUX: [&str; 12] = ["fete", "pre", "pre", "nuit", "pre", "fete", "nuit", "fete", "neige", "fete", "neige", "fete"]; const COUPE: usize = 11;
pub fn rang(id: &str) -> Option<usize> { regles::NOMS.iter().position(|n| *n == id) }
fn coin(id: usize) -> &'static str { match id { 8 => "pente", 4 => "piste", _ => "place" } }
/// qui tient les boutons d'un côté : la personne, un robot (niveau de 0 à 2), personne
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Joueur { Doigts, Robot(usize), Absent }
/// les marges laissées à l'interface, en part de l'image ; dx : le sujet glissé de côté ; duo : deux moitiés tête-bêche
#[derive(Clone, Copy)] pub struct Marges { pub duo: bool, pub haut: f64, pub bas: f64, pub dx: f64, pub zoom: f64 }
#[derive(Clone, Copy)] struct Oeil { c: V, d: f64, e: V, cam: Camera }
struct Lampes { ciel: N, sol: N, contre: N, face: N }
struct Decor { nom: &'static str, ciel: N, bal: Vec<(N, f64)>, ba: Vec<(N, [f64; 3])>, ailes: Option<N>, sol_p: V, expo: f64, vite: f64, fond: f64, flou: f64, eclat: f64, sat: f64, ombre: [f64; 3] }
struct Reglages { t: R, h: R, haut: R, bas: R, sol: R, astre: R, trans: R }
pub struct Partie { m: Monde, scene: usize, mots: [usize; 2], b: [Bete; 2], chapeaux: [usize; 2], avant: [usize; 2], fx: Effets, id: usize, pub d: Duel, mise: Box<dyn Mise>, decor: Option<Decor>, lampes: Lampes, u: Reglages, reste: f64, memo: [Memo; 2], pub joueurs: [Joueur; 2], pub marche: bool, demo: [bool; 4], neuf: bool, pub marges: Marges, yeux: [Oeil; 2], net: f64, t: f64, taille: (f64, f64), leger: bool, tic: bool, faits: Faits, de: De }

/// `fichier` : ce qui est commun, suivi au moins du lieu du premier duel
pub fn ouvrir(fichier: &[u8], graine: u64, leger: bool, aspect: f64) -> Result<Partie, String> {
    let mut m = Monde::ouvrir(fichier)?; let mut de = De::nouveau(graine); let u = |n: &str| m.partage(&format!("U.{n}")); let u = Reglages { t: u("uT"), h: u("uH"), haut: u("uHaut"), bas: u("uBas"), sol: u("uSol"), astre: u("uAstre"), trans: u("uTrans") }; let lampes = Lampes { ciel: m.n("lampes.hemi"), sol: m.n("lampes.sol"), contre: m.n("lampes.contre"), face: m.n("lampes.face") };
    let fx = Effets::nouveau(&mut m, leger, graine ^ 0x51); let b = [Bete::nouvelle(&mut m, 0, 0, 0, 1), Bete::nouvelle(&mut m, 1, 1, 2, 2)]; let mut cam = m.camera("cam"); cam.aspect = aspect; let premier = m.lieux.first().ok_or("aucun lieu")?.nom.clone(); let id = LIEUX.iter().position(|l| *l == premier).unwrap_or(0); let mise = faire(&mut m, regles::NOMS[id], &b); let oeil = Oeil { c: V(0., 0., 0.), d: 10., e: V(0., 0., 1.), cam };
    let mut p = Partie { scene: m.scene("lieu"), mots: [m.scene("mots0"), m.scene("mots1")], b, chapeaux: [0, 2], avant: [99; 2], fx, id, d: Duel::nouveau(id, 1), mise, decor: None, lampes, u, reste: 0., memo: Default::default(), joueurs: [Joueur::Robot(1); 2], marche: true, demo: [false; 4], neuf: true, marges: Marges { duo: false, haut: 0.1, bas: 0.02, dx: 0., zoom: 1. }, yeux: [oeil; 2], net: 20., t: 0., taille: (1280., 1280. / aspect), leger, tic: false, faits: Faits::default(), de: De::nouveau(de.un().to_bits()), m };
    p.equipe([None, None]); p.ouvrir(id, None); p.vivre(0., 0, aspect); Ok(p)
}
impl Partie {
    fn graine(&mut self) -> u32 { (self.de.un() * 1e9) as u32 }
    /// deux animaux toujours différents, jamais les mêmes que juste avant, chacun son chapeau. Rend leurs rangs, puis ceux des chapeaux
    pub fn equipe(&mut self, force: [Option<usize>; 2]) -> [usize; 4] {
        self.mise.fin(&mut self.m); for b in &self.b { b.ranger(&mut self.m); } let l: Vec<usize> = (0..12).filter(|n| !self.avant.contains(n)).collect(); let mut tire = |f: Option<usize>, sauf: Option<usize>| f.unwrap_or_else(|| { let l: Vec<usize> = l.iter().copied().filter(|n| Some(*n) != sauf).collect(); l[(self.de.un() * l.len() as f64) as usize] }); let a = tire(force[0], force[1]); let b = tire(force[1], Some(a)); self.avant = [a, b];
        self.chapeaux = [a, b].map(|e| if e == 1 { 2 } else { [0, 0, 1, 2][(self.de.un() * 4.) as usize] }); let [g, h] = [self.graine(), self.graine()]; self.b = [Bete::nouvelle(&mut self.m, a, 0, self.chapeaux[0], g as u64), Bete::nouvelle(&mut self.m, b, 1, self.chapeaux[1], h as u64)]; self.neuf = true; [a, b, self.chapeaux[0], self.chapeaux[1]]
    }
    fn g(&self) -> N { self.m.n(&format!("J.{}.g", self.nom())) } pub fn nom(&self) -> &'static str { if self.id == COUPE { "coupe" } else { regles::NOMS[self.id] } }
    fn monter(&mut self, id: usize) { self.mise.fin(&mut self.m); let g = self.g(); self.m[g].vu = false; self.id = id; self.aller(LIEUX[id], coin(id)); self.fx.vide(&mut self.m); let g = self.g(); self.m[g].vu = true; let nom = self.nom(); self.mise = faire(&mut self.m, nom, &self.b); for b in &self.b { vers_zero(&mut self.m, b.g); self.m[b.g].vu = true; } self.neuf = true; self.reste = 0.; self.memo = Default::default(); }
    /// ouvre un duel ; son lieu doit être déjà joint
    pub fn ouvrir(&mut self, id: usize, graine: Option<u32>) { self.monter(id); self.rejouer(graine); }
    /// recommence le même duel
    pub fn rejouer(&mut self, graine: Option<u32>) { let g = graine.unwrap_or_else(|| self.graine()); self.d = Duel::nouveau(self.id.min(10), g); self.reste = 0.; self.memo = Default::default(); self.neuf = true; self.fx.vide(&mut self.m); self.mise.debut(&mut Vue { m: &mut self.m, fx: &mut self.fx, b: &mut self.b }); }
    pub fn coupe(&mut self, v: usize) { self.monter(COUPE); self.mise = MCoupe::pour(&mut self.m, v.min(1)); }
    pub fn a_lieu(&self, nom: &str) -> bool { self.m.lieu(nom).is_some() }

    /* ── Le lieu et sa lumière ── */
    fn aller(&mut self, nom: &'static str, coin: &str) {
        let m = &mut self.m; if let Some(d) = &self.decor { let g = m.n(&format!("{}.g", d.nom)); m[g].vu = false; } let g = m.n(&format!("{nom}.g")); let racine = m.scenes[self.scene].racine; if m[g].parent != Some(racine) { m.donner(g, racine); } m[g].vu = true; let plus = m.lieu(nom).unwrap().plus.clone(); let x = |n: &str| plus[n].as_f64().unwrap_or(0.); let l = |v: &serde_json::Value| -> [f64; 3] { std::array::from_fn(|k| v[k].as_f64().unwrap_or(0.)) }; let c = |n: &str| l(&plus[n]);
        if let Some(q) = plus["coins"].as_object() { for k in q.keys() { let n = m.n(&format!("{nom}.{k}.g")); m[n].vu = k == coin; } } let im = &plus["image"]; let i = |n: &str, d: f64| im[n].as_f64().unwrap_or(d);
        let (haut, sol) = (c("haut"), c("sol")); for (r, v) in [(self.u.haut, haut), (self.u.bas, c("bas")), (self.u.sol, sol), (self.u.astre, V::from(c("astre")).unit().into())] { m.mettre(r, &v); } m.mettre(self.u.trans, &[x("trans")]);
        for (n, t, f) in [(self.lampes.sol, sol, "solF"), (self.lampes.contre, c("contre"), "contreF"), (self.lampes.face, c("face"), "faceF"), (self.lampes.ciel, haut, "cielF")] { let o = m[n].lampe.as_mut().unwrap(); o.couleur = t; o.force = x(f); if f == "cielF" { o.sol = c("terre"); } }
        let s = m.scene(&format!("{nom}.lieu")); let air = m.scenes[s].air.clone(); let o = &mut m.scenes[self.scene]; o.air = air; o.force = x("envF"); let b = &plus["brume"]; o.brume = Some((l(b), b[3].as_f64().unwrap_or(60.), b[4].as_f64().unwrap_or(300.)));
        let bal = m.liste(&format!("{nom}.bal")).into_iter().enumerate().map(|(i, n)| (n, plus["y"][i].as_f64().unwrap_or(0.))).collect(); let ba = m.liste(&format!("{nom}.{coin}.ba")).into_iter().enumerate().map(|(i, n)| (n, l(&plus["coins"][coin][i]))).collect();
        self.decor = Some(Decor { nom, ciel: m.n(&format!("{nom}.ciel")), bal, ba, ailes: m.cherche(&format!("{nom}.{coin}.ailes")), sol_p: V::from(c("solP")), expo: x("expo"), vite: i("vite", 30.), fond: i("fond", 170.), flou: i("flou", 3.).min(4.), eclat: i("eclat", 0.6) * 0.8, sat: i("sat", 1.12) * 0.95, ombre: l(&im["ombre"]) });
    }
    fn eclairer(&mut self, c: V, r: f64) { let sol = self.decor.as_ref().unwrap().sol_p; let m = &mut self.m; for (n, p) in [(self.lampes.sol, sol), (self.lampes.contre, V(-sol.0 * 0.8, 8., -16.)), (self.lampes.face, V(5., 7., 16.))] { m[n].p = c + p; if let Some(v) = m[n].lampe.as_ref().unwrap().vise { m[v].p = c; } } m[self.lampes.sol].lampe.as_mut().unwrap().cadre = vec![-r, r, r, -r, 1., 70.]; }

    /* ── Le temps ── */
    /// fait avancer les règles à pas fixe, puis l'image. `touches` : gauche et droite du joueur 0, puis du joueur 1, un par bit
    fn vivre(&mut self, dt: f64, touches: u32, aspect: f64) {
        self.t += dt; self.demo = [false; 4]; if self.marche && self.id != COUPE { self.reste = (self.reste + dt).min(0.2); while self.reste >= DT && !self.d.b.fini { self.reste -= DT; let e: [regles::Main; 2] = std::array::from_fn(|i| match self.joueurs[i] { Joueur::Doigts => regles::Main { g: touches >> (i * 2) & 1 > 0, d: touches >> (i * 2 + 1) & 1 > 0 }, Joueur::Robot(n) => self.d.robot(i, n, &mut self.memo[i]), Joueur::Absent => regles::Main::default() }); for i in 0..2 { self.demo[i * 2] |= e[i].g; self.demo[i * 2 + 1] |= e[i].d; } self.d.pas(DT, e); } if self.d.b.fini { self.reste = 0.; }
            for e in std::mem::take(&mut self.d.b.ev) { self.faits.dire_mot("evt", &[e.q], &[e.i as f64, e.f, e.j, e.k as f64, e.v]); self.mise.evt(&mut Vue { m: &mut self.m, fx: &mut self.fx, b: &mut self.b }, &e, &self.d); } }
        let neuf = std::mem::take(&mut self.neuf); self.mise.anime(&mut Vue { m: &mut self.m, fx: &mut self.fx, b: &mut self.b }, if neuf { 0.5 } else { dt }, self.t, &self.d); self.fx.anime(&mut self.m, dt, &self.yeux[0].cam); self.cadrer(aspect, if neuf { 9. } else { dt });
        let t = self.t; let m = &mut self.m; let d = self.decor.as_ref().unwrap(); for (i, (n, y)) in d.bal.iter().enumerate() { m[*n].p.1 = y + sin(t * 0.3 + i as f64 * 2.) * 0.6; m[*n].r.1 = t * 0.06 + i as f64; } for (n, [x, y, i]) in &d.ba { m[*n].r.2 = sin(t * 1.1 + i * 1.7 + x) * 0.13; m[*n].p.1 = y + sin(t * 1.4 + i + x) * 0.05; } if let Some(n) = d.ailes { m[n].r.2 = -t * 0.35; } m[d.ciel].p = self.yeux[0].cam.p; m.mettre(self.u.t, &[t]);
    }
    /// place la ou les caméras : ce que montre la mise en scène doit tenir dans l'image, marges comprises
    fn cadrer(&mut self, aspect: f64, dt: f64) {
        let g = self.marges; let c = self.mise.cadre(&self.d, g.duo); let aspect = if g.duo { aspect * 2. } else { aspect }; let (l, h) = (c.l * g.zoom, c.h * g.zoom); let f = 32f64.to_radians() / 2.; let d = (h / 2. / tan(f) / (1. - g.haut - g.bas)).max(l / 2. / tan(f) / aspect / (1. - g.dx.abs() * 1.6)); let k = if dt >= 9. { 1. } else { 1. - exp(-dt * c.vif) }; let vise = V::from(c.c); let dir = V(0., sin(c.el), cos(c.el)); let ms = self.t * 1000.;
        for (i, o) in self.yeux.iter_mut().enumerate() { o.c = o.c + (vise - o.c) * k; o.d += (d - o.d) * k; o.e = o.e + (dir - o.e) * k; let s = if i > 0 { -1. } else { 1. }; let q = &mut o.cam; q.p = o.c + o.e * o.d; q.vers(o.c); q.p = q.p + V(sin(ms * 0.05), cos(ms * 0.061), 0.) * c.sec; if i > 0 { q.q = qmul(q.q, qaxe(Z, PI)); } q.fov = 32.; q.aspect = aspect; q.decale = [s * -g.dx, s * (g.bas - g.haut) / 2.]; }
        let suit = self.mise.suit(); let but = self.yeux[0].d + if suit { 7. } else { 5. }; self.net = if dt > 0.3 { but } else { self.net + (but - self.net) * (1. - exp(-dt * 4.)) }; let v = self.yeux[0].c; self.eclairer(if suit { v } else { V(0., 0., 0.) }, borne(c.l * 0.95, 7.5, 12.));
    }
}
impl Partie { pub fn droit(&mut self) { let a = self.yeux[0].cam.aspect / if self.marges.duo { 2. } else { 1. }; self.cadrer(a, 9.); } }
fn vers_zero(m: &mut Monde, n: N) { mettre(m, n, 0., 0., 0.); tourner(m, n, 0., 0., 0.); }
impl Regles for Partie {
    fn avancer(&mut self, dt: f64, touches: u32, aspect: f64) { self.vivre(dt, touches, aspect); }
    fn monde(&mut self) -> &mut Monde { &mut self.m }
    fn peindre(&mut self, t: &mut Toile) { let (l, h) = t.taille(); self.taille = (l as f64, h as f64); self.m.hauteurs = vec![(self.u.h, if self.marges.duo { 0.5 } else { 1. })]; }
    fn image(&self) -> Image {
        let d = self.decor.as_ref().unwrap(); let mut i = Image::simple(self.scene, self.yeux[0].cam, [self.net, self.net + d.vite, self.net + d.fond], d.flou, d.eclat, d.sat, d.expo).a(self.t); i.ombre = d.ombre; i.passes[0].aussi.push((self.mots[0], false));
        if self.marges.duo { let (l, h) = (self.taille.0 as f32, (self.taille.1 / 2.) as f32); i.passes[0].cadre = Some([0., h, l, h]); i.passes.push(Passe { scene: self.scene, camera: self.yeux[1].cam, aussi: vec![(self.mots[1], false)], cadre: Some([0., 0., l, h]) }); } i
    }
    fn ombres(&mut self) -> bool { self.tic = !self.tic; !self.leger || self.tic }
    fn faits(&mut self) -> String { self.faits.json() }
    /// duel, points des deux, points pour gagner, temps, durée, fini, gagnant, chemin parcouru par chacun (0 à 1), étape de la coupe, boutons pressés pendant cette image (gauche et droite de chacun)
    fn tableau(&self) -> Vec<f64> { let b = &self.d.b; let c = match &self.d.j { regles::Jeu::Sacs(j) => [0, 1].map(|i| j.o[i].x / regles::Sacs::L), regles::Jeu::Luge(j) => [0, 1].map(|i| j.o[i].y / regles::Luge::L), regles::Jeu::Neige(j) => [0, 1].map(|i| j.o[i].x / regles::Neige::L), _ => [0.; 2] }.map(|v| v.min(1.)); let x = |v: bool| v as i32 as f64; vec![self.id as f64, b.pts[0] as f64, b.pts[1] as f64, b.but as f64, b.t, b.duree, x(b.fini), b.gagnant as f64, c[0], c[1], self.mise.etape() as f64, x(self.demo[0]), x(self.demo[1]), x(self.demo[2]), x(self.demo[3])] }
}
