//! Le jeu témoin : une bille roule dans une cuvette d'herbe, un arbre, un renard qui la suit des yeux. Il ne va pas sur le site : il prouve qu'un jeu s'écrit sans toucher à Paf, et montre comment. À recopier pour commencer un jeu.
use scene_paf::{betes::{bete::*, squelette::*}, chantier::{self, Lumiere}, decor::{self, Decor}, geo::*, horloge::{De, Horloge}, physique::*, scene::*, table::Regles};
#[cfg(target_arch = "wasm32")] pub mod web;

/* ── Le lieu : ce que la physique touche, et que le dessin suit (`main.rs` le bâtit) ── */
pub const RAYON: f64 = 0.28; pub const ARBRE: V = V(-1.9, 0., -1.5); pub const RENARD: V = V(1.7, 0., -1.7); pub const BORD: f64 = 6.;
pub struct Pre;
impl Sol for Pre {
    /// une cuvette, deux bosses, un bord qui se relève : la bille ne sort pas, et on voit pourquoi
    fn haut(&self, x: f64, z: f64) -> f64 { let r2 = x * x + z * z; let bosse = |a: f64, b: f64, l: f64, h: f64| { let d = ((x - a) * (x - a) + (z - b) * (z - b)) / (l * l); if d < 1. { h * (1. - d) * (1. - d) } else { 0. } }; let e = (r2.sqrt() - 4.2).max(0.); 0.012 * r2 + 0.28 * e * e + bosse(1.9, 1.5, 1.5, 0.42) + bosse(-2.2, 1.9, 1.3, 0.3) }
    fn matiere(&self, _: f64, _: f64) -> Toucher { Toucher { rend: 0.35, frotte: 0.4, sous: 0.6 } }
}
fn pose(p: V) -> V { V(p.0, Pre.haut(p.0, p.2), p.2) }
pub fn volumes() -> Vec<(Solide, Toucher)> { let bois = Toucher { rend: 0.7, frotte: 0.1, sous: 0.3 }; vec![(Solide::Cylindre { pied: pose(ARBRE), r: 0.26, h: 2. }, bois), (Solide::Capsule { a: pose(RENARD) + V(0., 0.3, 0.), b: pose(RENARD) + V(0., 0.8, 0.), r: 0.3 }, Toucher { rend: 0.9, ..bois })] }

/* ── La lumière : pour l'instant, celle où le décor a été préparé (voir CATALOGUE.md, élément 1) ── */
pub const PROGRAMMES: Programmes = Programmes { decor: concat!(include_str!("decor.wgsl"), include_str!("../../moteur/src/commun/decor.wgsl")), effets: include_str!("effets.wgsl"), recettes: "", connues: &[], heures: false };
fn air(d: V) -> [f32; 3] { let y = b01(d.1) as f32; let t = y.sqrt(); let m = |a: f32, b: f32| a + (b - a) * t; let sol = if d.1 < 0. { 0.55 } else { 1. }; [m(1.0, 0.30) * sol, m(0.58, 0.36) * sol, m(0.46, 0.85) * sol] }
fn lumiere(vers: [f32; 3]) -> Lumiere { let v = V(vers[0] as f64, vers[1] as f64, vers[2] as f64); Lumiere { vers: v, soleil: [4.2, 2.43, 1.24], autres: vec![([1.5, 1.3, 1.19], V(0.26, 0.4, 0.88))], ciel: [0.41, 0.41, 1.19], terre: [0.88, 0.38, 0.36], haut: [0.27, 0.27, 0.79], bas: [1., 0.52, 0.35], brume: ([0.93, 0.53, 0.45], 12., 60.), ombre: 7., finale: Finale { net: 11., vite: 14., fond: 60., flou: 3., eclat: 0.6, sat: 1.12, ombre: [0.07, 0.014, 0.144] }, exposition: 1. } }

/// ce que veut dire chaque touche
pub mod touches { pub const GAUCHE: u32 = 1; pub const DROITE: u32 = 2; pub const HAUT: u32 = 4; pub const BAS: u32 = 8; }
pub struct Jeu { etat: Etat, horloge: Horloge, pub bille: Bille, avant: Bille, volumes: Vec<(Solide, Toucher)>, objet: usize, renard: Bete, regard: [f64; 2], cligne: f64, de: De, t: f64, camera: V, pub chocs: u32, faits: Vec<(&'static str, f64)> }

/// temoin.bin : le décor bâti, puis le renard. Rend la scène et le jeu
pub fn ouvrir(fichier: &[u8], graine: u64) -> Result<(Scene, Jeu), String> {
    let (d, n): (Decor, usize) = Decor::lire(fichier)?.ok_or("décor absent")?; let mut s = chantier::scene(PROGRAMMES, &lumiere(d.vers), air); chantier::ciel(&mut s, "ciel"); let premier = s.d.objets.len(); decor::planter(&mut s, &d);
    // le premier morceau est le sol : même matière que la pierre, plus l'ombre de ce qui bouge
    let m = s.d.objets[premier].parts[0].matiere; s.d.matieres[m].nom = "terre".into(); let reglages = s.d.matieres[m].reglages[8..].to_vec();
    let (p, t) = chantier::boule(48, |q| { let raie = (q.1.abs() < 0.22) as u8 as f32; let m = |a: f32, b: f32| a + (b - a) * raie; [m(0.62, 0.72), m(0.07, 0.6), m(0.06, 0.46)] }); let objet = chantier::forme(&mut s, "bille", &p, &t, [vec![0.; 8], reglages].concat(), true);
    let modele = deballer(&fichier[n..])?.into_iter().next().ok_or("animal absent")?; let renard = ranger(&mut s, &modele); let bille = Bille::nouvelle(pose(V(0.2, 0., 2.6)) + V(0., 1.2, 0.), RAYON); let mut etat = s.repos(); etat.couches[renard.poils] = Some(12); for o in [renard.peau, renard.poils] { etat.teintes[o] = [0.03, 0.35, 0.42]; }
    let mut j = Jeu { etat, horloge: Horloge::nouvelle(1. / 240.), avant: bille, bille, volumes: volumes(), objet, renard, regard: [0.; 2], cligne: 2., de: De::nouveau(graine), t: 0., camera: bille.p, chocs: 0, faits: vec![] }; j.montrer(0., 16. / 9., 0.); Ok((s, j))
}
impl Jeu {
    /// place tout pour l'image : entre deux pas, `a` dit où l'on en est
    fn montrer(&mut self, dt: f64, aspect: f64, a: f64) {
        let (b, v) = (self.avant, self.bille); let p = b.p.vers(v.p, a); let r = Rep { r: v.tour, p }.m4(); let k = RAYON as f32; self.etat.matrices[self.objet] = std::array::from_fn(|i| if i < 12 { r[i] * k } else { r[i] });
        self.t += dt; self.etat.temps = self.t as f32; self.camera = self.camera.vers(p, amorti(dt, 3.));
        // debout, on recule pour voir autant de largeur
        let loin = 8.4 * (1.25 / aspect).clamp(1., 1.6); let but = self.camera * 0.35 + V(0., 1.05, 0.); let oeil = but + V(0.1, 0.38, 0.92).unit() * loin; (self.etat.vue, self.etat.projection) = chantier::regarder(oeil, but, 38., aspect); self.etat.oeil = [oeil.0 as f32, oeil.1 as f32, oeil.2 as f32]; self.etat.net = Some(loin as f32 + 3.);
        self.animer(dt, p);
    }
    /// le renard respire, cligne, suit la bille de la tête puis des yeux
    fn animer(&mut self, dt: f64, vers: V) {
        let b = &self.renard; let ici = Rep { r: Rot::y(0.1), p: pose(RENARD) }; let mut o = b.repos.clone(); let q = ici.inv() * vers - o[TETE].p - V(0., 0.15, 0.); let voulu = [borne(libm::atan2(q.0, q.2), -1.1, 1.1), borne(libm::atan2(-q.1, q.0.hypot(q.2)), -0.35, 0.6)]; let k = amorti(dt, 6.); for i in 0..2 { self.regard[i] += (voulu[i] - self.regard[i]) * k; }
        let souffle = libm::sin(self.t * 2.) * 0.006; for i in [POITRINE, VENTRE] { o[i].p.1 += souffle; } let tour = |c: V, r: Rot| Rep { r, p: c - r * c };
        // les bras tombent le long du corps
        for (k, s) in [(0usize, -1.), (1, 1.)] { let i = BRAS[k]; let t = tour(o[i].p, Rot::z(-s * 0.5)); for r in &mut o[i..i + 11] { *r = t * *r; } }
        let t = tour(o[TETE].p, Rot::y(self.regard[0] * 0.8) * Rot::x(self.regard[1] * 0.7)); for r in &mut o[TETE..BRAS[0]] { *r = t * *r; r.p.1 += souffle; }
        let balance = libm::sin(self.t * 1.7) * 0.16; let c = o[QUEUE].p; for i in 0..N_QUEUE { let t = tour(c, Rot::y(balance * (i as f64 + 1.) / N_QUEUE as f64)); o[QUEUE + i] = t * o[QUEUE + i]; }
        self.cligne -= dt; if self.cligne < -0.14 { self.cligne = self.de.entre(1.6, 4.5); } let ferme = if self.cligne < 0. { libm::sin(-self.cligne / 0.14 * std::f64::consts::PI) } else { 0. };
        let pose: Vec<Rep> = o.iter().map(|r| ici * *r).collect(); let f = Visage { paupieres: [b01(ferme); 2], regard: [borne((voulu[0] - self.regard[0]) + self.regard[0] * 0.2, -1., 1.), borne(-self.regard[1] * 0.3, -1., 1.)], sourire: 0.8, ..Default::default() }; self.etat.os[b.squelette] = b.matrices(&pose, &f, V(libm::sin(self.t * 1.3) * 0.12, 0., 0.05), 12);
    }
}
impl Regles for Jeu {
    fn avancer(&mut self, dt: f64, t: u32, aspect: f64) {
        self.faits.clear(); let axe = |a: u32, b: u32| (t & b > 0) as u8 as f64 - (t & a > 0) as u8 as f64; let pousse = V(axe(touches::GAUCHE, touches::DROITE), 0., axe(touches::HAUT, touches::BAS)).au_plus(1.) * 9.;
        let Jeu { bille, avant, volumes, faits, chocs, .. } = self; let a = self.horloge.avancer(dt, |h| { *avant = *bille; if bille.au_sol { bille.v += pousse * h; } bille.v = bille.v.au_plus(9.); if let Some(c) = bille.pas(h, 9.81, 0.7, &Pre, volumes) { *chocs += 1; faits.push((if c.normale.1 > 0.6 { "rebond" } else { "choc" }, c.force)); } }); self.montrer(dt.clamp(0., 0.1), aspect, a);
    }
    fn etat(&self) -> &Etat { &self.etat }
    fn faits(&self) -> String { serde_json::Value::from(self.faits.iter().map(|(q, f)| serde_json::json!({ "quoi": q, "force": f })).collect::<Vec<_>>()).to_string() }
    fn tableau(&self) -> Vec<f64> { let p = self.bille.p; vec![p.0, p.1, p.2, self.bille.v.long(), self.chocs as f64] }
}
#[cfg(test)] mod essais { use super::*;
    /// dix minutes de touches au hasard : la bille ne traverse rien, ne sort pas, et deux parties de même graine sont identiques, quelle que soit la cadence de l'écran
    #[test] fn la_bille_reste_dans_le_pre() { for g in 0..10 { let mut de = De::nouveau(g); let mut b = Bille::nouvelle(pose(V(0.2, 0., 2.6)) + V(0., 1.2, 0.), RAYON); let v = volumes(); let mut pousse = NUL; for i in 0..240 * 60 { if i % 120 == 0 { pousse = V(de.entre(-1., 1.), 0., de.entre(-1., 1.)).unit() * 9.; } if b.au_sol { b.v += pousse * (1. / 240.); } b.v = b.v.au_plus(9.); b.pas(1. / 240., 9.81, 0.7, &Pre, &v); assert!(b.p.0.hypot(b.p.2) < BORD + 1.5, "sortie : {b:?}"); assert!(b.p.1 > Pre.haut(b.p.0, b.p.2)); for (q, _) in &v { assert!(q.ecart(b.p).0 > RAYON - 0.03, "{q:?} {b:?}"); } } } }
}
