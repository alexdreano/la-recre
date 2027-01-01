//! La clairière à l'écran : la lumière, la caméra, et tout ce qui vit. Les règles disent ce qui se passe, ici on le montre.
//! Le décor est bâti à chaque clairière (`decor`) ; le reste vient du relevé : un modèle caché de chaque chose, copié à la demande et jamais rendu.
use crate::{ambiances::{AMBIANCES, Ambiance}, betes::*, decor::{self, COTE, Kit, lieu as xz}, effets::*, regles::{ANIMAUX, Clairiere, DIRS, Genre, LARG, Nom, Partie, Trajet}, tas::*};
use libm::{atan2, cos, floor, hypot, sin}; use std::{collections::HashMap, f64::consts::PI, sync::Arc}; use vivant::*;
const MARGE: i32 = 3; const FIN: usize = 8; const FEUX: usize = 9; const BRAS: V = V(0., -0.27, 0.05); const ALERTES: usize = 78;

/* ── Des copies d'un modèle, prêtées puis reprises ── */
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug)] enum Quoi { Lampion(usize), Braise, Coffre, Marchand, Arche(usize), Lune, Souffleur(usize), Nuage, Papillon(usize), Poussin, Nid, Etoile, Neige }
/// `l` : ses morceaux qui bougent
#[derive(Clone, Debug)] struct Piece { quoi: Quoi, g: N, l: Vec<N> }
fn morceaux(q: Quoi) -> (String, &'static [&'static str]) { match q { Quoi::Lampion(k) => (format!("lampions.{k}"), &["bal", "papier"]), Quoi::Braise => ("braise".into(), &["d", "fl"]), Quoi::Coffre => ("coffre".into(), &["couv"]), Quoi::Arche(k) => (format!("arches.{k}"), &["d", "voile"]), Quoi::Lune => ("lune".into(), &["G", "l", "dort", "rit"]), Quoi::Souffleur(k) => (format!("souffleurs.{k}"), &["d", "jo", "bo"]), Quoi::Nuage => ("nuage".into(), &["d"]), Quoi::Papillon(k) => (format!("papillons.{k}"), &["d", "ailes.0", "ailes.1"]), Quoi::Poussin => ("poussin".into(), &["d"]), Quoi::Nid => ("nid".into(), &["p", "pd"]), Quoi::Etoile => ("etoile".into(), &["d"]), Quoi::Neige => ("neige".into(), &[]), Quoi::Marchand => (String::new(), &[]) } }

/// une chose posée sur une case. `on` : allumée, ouverte ; `al` : son éclat ; `a`, `vit` : un balancement
struct Chose { p: Piece, k: Genre, i: usize, v: f64, vv: f64, on: f64, al: f64, a: f64, vit: f64, n: usize }
struct Voisin { p: Piece, k: Nom, x: f64, z: f64, bx: f64, bz: f64, v: f64, vole: bool, a: f64, but: f64, sou: f64 }
struct Touffe { i: usize, l: usize, e: f64, ec: f64, vit: f64, fin: f64, part: bool }
struct Ami { p: Piece, x: f64, z: f64, bx: f64, bz: f64, saut: f64 }
struct Neige { id: i32, p: Piece, x: f64, z: f64, bz: f64, v: f64, fin: f64 }
struct Vague { id: i32, n: N, trou: usize, z: f64, bz: f64, v: f64, fin: f64 }
struct Gardien { g: N, bete: Option<Bete>, baleine: [N; 2] }
#[derive(Clone, Copy, Default)] struct Rythme { vu: f64, enfle: f64, but: f64, coup: f64, pres: bool, joie: f64 }
#[derive(Clone, Copy, Default)] struct Coton { x: f64, y: f64, z: f64, s: f64, r: f64, v: f64, b: f64, a: f64 }
#[derive(Clone, Copy)] struct Etape { a: [f64; 2], b: [f64; 2], t: f64, d: f64, h: f64, gl: bool }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Mode { Jeu, Gardien, Pres, Lune }
#[derive(Clone, Copy, Debug, Default)] pub struct Vue { x: f64, y: f64, z: f64, e: f64, a: f64, d: f64, dx: f64, dy: f64 }
impl Vue { fn l(&mut self) -> [&mut f64; 8] { [&mut self.x, &mut self.y, &mut self.z, &mut self.e, &mut self.a, &mut self.d, &mut self.dx, &mut self.dy] } }
pub struct Heros { pub x: f64, pub y: f64, pub z: f64, cap: f64, pub but: f64, pas: Option<(Vec<Etape>, f64, f64)>, pub joie: f64, pub triste: bool, pub f: f64, pub fb: f64, avant: Option<[f64; 2]>, tremble: f64, pub nuage: f64 }
/// la lumière du moment : celle du monde, éteinte quand la mission est « dans le noir »
struct Heure { haut: Rvb, bas: Rvb, force: f64, ambi: f64, feux: f64, brume: [Rvb; 2] }

pub struct Plateau {
    pub m: Monde, scene: usize, racine: N, pub cam: Camera, leger: bool, pub de: De, a: &'static Ambiance, h: Heure, pub t: f64, images: u32, neuve: u32,
    lum: N, hemi: N, brume: N, alertes: Vec<(N, f64, [f64; 4])>, trace: N, poche: N, v_poche: f64, lant: [N; 3], bal: [f64; 4], pub feu: V, decor: [N; 2], touffes: Vec<[N; 3]>, vagues: HashMap<usize, Vec<N>>, mats: [Mat; 2], libres: HashMap<Quoi, Vec<Piece>>,
    betes: HashMap<Nom, Bete>, marchand: Bete, geants: HashMap<Nom, Gardien>, pub animal: Nom, pub heros: Heros,
    choses: Vec<Chose>, etres: Vec<Voisin>, ronces: Vec<Touffe>, suiveur: Option<Ami>, filante: Option<Ami>, gard: Option<(Nom, V, Rythme)>, neiges: Vec<Neige>, houle: Vec<Vague>, geant: [f64; 3],
    coton: Vec<Coton>, val: Vec<f64>, but_vu: Vec<f64>, w: i32, l: i32, coin: [f64; 2], cadre: [f64; 4], vu: usize, plan: usize, lune: f64, px: Vec<f32>, pub fx: Effets,
    vue: Vue, but: Vue, pub mode: Mode, minut: [f64; 5], /// le poussin perdu a appelé
    pub piou: bool,
}
fn vide(l: i32, h: i32, o: Vec<u8>) -> Points { Points::Octets { l: l as u32, h: h as u32, srgb: false, o: Arc::new(o) } }
/// la part des flammes qui revient aux têtes sculptées
const AUX_TETES: f64 = 0.6;
fn poser(m: &mut Monde, n: N, k: usize, v: f64) { m[n].plus.get_or_insert([1., 0., 0., 0.])[k] = v; }
/// le poussin sautille
fn poussin(m: &mut Monde, d: N, saut: &mut f64, vif: bool, dt: f64, t: f64) { let v = if vif { 11. } else { 4. }; let u = sin(t * v).abs(); *saut += (if vif { 0.17 } else { 0.035 } - *saut) * mou(dt, 8.); let o = &mut m[d]; o.p.1 = u * *saut; o.e = V(1.12 - u * 0.06, 1.06 + u * 0.08, 1.12 - u * 0.06); o.r.2 = sin(t * v) * 0.06; }
/// une flamme de taille `s`, pour une flamme de base `t`
fn flamme(m: &mut Monde, n: N, t: f64, s: f64) { m[n].taille((t * s).max(0.001)); m[n].vu = s > 0.02; poser(m, n, 0, s); }
/// un peu en arrière : le héros se tient devant
fn recul(k: Genre, lune: bool) -> f64 { match k { Genre::Arche => if lune { 0.9 } else { 0. }, Genre::Coffre => 0.44, Genre::Hibou => 0.5, Genre::Braise => 0.34, Genre::Lampion => 0.3, _ => 0. } }
impl Chose {
    fn force(&self) -> f64 { match self.p.quoi { Quoi::Lampion(_) | Quoi::Braise => self.al, Quoi::Coffre => b01(-self.a / 1.9) * 0.8, Quoi::Arche(_) => 0.25 + self.al * 0.45, Quoi::Lune => self.al * 2.6, Quoi::Nid => 0.25 + self.al * 0.75, _ => 0. } }
    fn feu(&self) -> V { match self.p.quoi { Quoi::Lampion(_) => V(0., 0.95, 0.), Quoi::Braise => V(0., 0.45, 0.), Quoi::Coffre => V(0., 0.6, 0.1), Quoi::Arche(_) => V(0., 0.9, 0.35), Quoi::Lune => V(0., 2.4, 0.3), Quoi::Nid => V(0., 0.7, 0.2), Quoi::Poussin => V(0., 0.4, 0.2), _ => V(0., 0.9, 0.3) } }
    fn vivre(&mut self, m: &mut Monde, dt: f64, t: f64) {
        let l = &self.p.l; match self.p.quoi {
            Quoi::Lampion(_) => { let n = self.n as f64; self.al += (self.on - self.al) * mou(dt, 5.); poser(m, l[1], 0, self.al); self.vit += (-self.a * 45. - self.vit * 2.2) * dt; self.a += self.vit * dt; m[l[0]].r = V(sin(t * 1.1 + n) * 0.04, 0., self.a * 0.35 + sin(t * 1.4 + n * 2.) * 0.05); }
            Quoi::Braise => { self.al += (self.on - self.al) * mou(dt, 4.); poser(m, l[0], 0, 0.15 + 0.85 * self.al); flamme(m, l[1], 0.44, self.al * (1. + 0.08 * sin(t * 9.))); }
            Quoi::Coffre => { self.vit += ((-1.9 * self.on - self.a) * 70. - self.vit * 9.) * dt; self.a = (self.a + self.vit * dt).min(0.); m[l[0]].r.0 = self.a; }
            Quoi::Arche(_) => { self.al += (self.on - self.al) * mou(dt, 4.); poser(m, l[0], 0, self.al); poser(m, l[1], 0, self.al); }
            Quoi::Lune => { let on = self.on > 0.; m[l[2]].vu = !on; m[l[3]].vu = on; self.al += (self.on * 0.5 - self.al) * mou(dt, 1.6); poser(m, l[1], 0, self.al); let g = &mut m[l[0]]; g.p.1 = 2.75 + sin(t * 0.8) * 0.06; g.r.2 = sin(t * 0.5) * 0.04; g.taille(1. + self.al * 0.1); }
            Quoi::Nid => { self.al += (self.on - self.al) * mou(dt, 4.); m[l[0]].vu = self.on > 0.; if self.on > 0. { poussin(m, l[1], &mut self.a, true, dt, t); } }
            Quoi::Poussin => poussin(m, l[0], &mut self.a, false, dt, t),
            _ => {}
        }
    }
}
impl Voisin {
    fn vivre(&mut self, m: &mut Monde, dt: f64, t: f64) {
        let l = &self.p.l; match self.p.quoi {
            Quoi::Souffleur(c) => { let s0 = if c == 0 { 1. } else { -1. }; self.a += (self.but - self.a) * mou(dt, 6.); let k = self.a; self.sou = (self.sou - dt * 1.5).max(0.); let s = 1. + k * 0.24 + sin(t * 2.) * 0.02; let o = &mut m[l[0]]; o.e = V(s, s * (1. - self.sou * 0.12), s); o.p = V(s0 * (self.sou * 0.18 - k * 0.07), 0.06 + sin(t * 1.7) * 0.04, 0.); m[l[1]].e = V(1. + k * 0.22, 1. + k * 0.3, 1. + k * 0.25); m[l[2]].taille(if self.sou > 0. { 1.9 } else { mel(0.75, 0.55, k) }); }
            Quoi::Nuage => { let o = &mut m[l[0]]; o.p.1 = 1.32 + sin(t * 1.5) * 0.05; o.r.2 = sin(t * 0.9) * 0.05; let k = sin(t * 2.2) * 0.03; o.e = V(1. + k, 1. - k, 1.); }
            Quoi::Papillon(_) => { let k = self.sou; let calme = self.but > 0.; let f = if calme { sin(t * 3.) * 0.5 + 0.4 } else { sin(t * 17.) * 0.75 + 0.25 }; m[l[1]].r.2 = -f; m[l[2]].r.2 = f; let o = &mut m[l[0]]; o.p.1 = 0.74 + sin(t * 2.3 + k) * 0.09 + if calme { 0.05 } else { 0. }; o.r.1 = sin(t * 0.7 + k) * 0.35; }
            _ => {}
        }
    }
}
/// une vague de nuage, ouverte sur deux cases
fn vague(trou: usize) -> Tas { let mut t = Tas::default(); for x in 0..LARG { if x == trou || x == trou + 1 { continue; } let cx = (x as f64 - (LARG - 1) as f64 / 2.) * COTE; for j in 0..5 { let u = (j as f64 / 4. - 0.5) * COTE * 0.92; let h = 0.3 + 0.12 * sin(j as f64 * 2.1 + x as f64); t.met(&boule(12), mat::NUAGE, if j % 2 == 1 { "#ffffff" } else { "#ffd6ee" }, cx + u, h, 0.1, etire([0.24, h * 0.95, 0.3])); t.met(&boule(9), mat::NUAGE, "#ffffff", cx + u, h * 1.75, 0.22, etire([0.15, 0.13, 0.16])); } t.met(&boule(12), mat::NUAGE, "#c8b4ff", cx, 0.16, -0.16, etire([COTE * 0.5, 0.24, 0.34])); } t }

impl Plateau {
    pub fn nouveau(fichier: &[u8], graine: u64, leger: bool) -> Result<Plateau, String> {
        let mut m = Monde::ouvrir(fichier)?; let mut de = De::nouveau(graine); let scene = m.scene("lieu"); let racine = m.scenes[scene].racine; let mats = [m.mats("mats.nuit")[0], { let n = m.n("feuilles"); m.mat_de(n) }]; let lant = [m.n("lant.g"), m.n("lant.bal"), m.n("lant.fl")]; let mut sel = || (de.un() * 1e9) as u64;
        let mut betes: HashMap<Nom, Bete> = ANIMAUX.iter().map(|n| (*n, Bete::nouvelle(&m, n, sel()))).collect(); for b in betes.values_mut() { b.porteur = true; m[b.g].taille(b.taille * 1.16); }
        let hibou = Bete::nouvelle(&m, "hibou", sel()); let mut marchand = hibou.double(&mut m, racine); marchand.geste = Geste::Salue; let mut geants: HashMap<Nom, Gardien> = HashMap::new();
        for (n, e, b) in [("hibou", 5.4, hibou), ("ours", 5.2, Bete::nouvelle(&m, "ours", sel())), ("mammouth", 5.4, Bete::nouvelle(&m, "mammouth", sel()))] { let g = m.groupe(Some(racine)); m[g].taille(e); m[g].vu = false; m.donner(b.g, g); m[b.g].vu = true; geants.insert(n, Gardien { g, bete: Some(b), baleine: [g; 2] }); }
        let g = m.n("baleine.g"); geants.insert("baleine", Gardien { g, bete: None, baleine: [m.n("baleine.corps"), m.n("baleine.queue")] });
        let decor = mats.map(|q| { let f = m.ajouter_forme(Tas::default().forme()); let n = m.objet(f, q, racine); m[n].ombre = true; m[n].plus = Some([1., 0., 0., 0.]); n }); m[decor[1]].toujours = true; m[decor[1]].plus = None;
        let alerte = m.n("alerte"); m[alerte].vu = false; let vu = m.ajouter_image(vide(1, 1, vec![0; 4]), 0); let plan = m.ajouter_image(vide(1, 1, vec![0; 4]), 0); m.scenes[scene].partagees = [Some(vu), Some(plan)]; let px = m.scenes[scene].plus.clone().unwrap(); let fx = Effets::nouveaux(&mut m); let poche = m.n("poche"); m[poche].vu = false;
        let mut s = Plateau { scene, racine, cam: m.camera("cam"), leger, a: &AMBIANCES[0], h: Heure { haut: [0.; 3], bas: [0.; 3], force: 1., ambi: 1., feux: 1., brume: [[0.; 3]; 2] }, t: 0., images: 0, neuve: 3, lum: m.n("lum"), hemi: m.n("hemi"), brume: m.n("brume"), alertes: vec![(alerte, 0., [0., 0., 1., 0.])], trace: m.n("trace"), poche, v_poche: 0., lant, bal: [0.; 4], feu: V(0., 0., 0.), decor, touffes: vec![], vagues: HashMap::new(), mats, libres: HashMap::new(), betes, marchand, geants, animal: "",
            heros: Heros { x: 0., y: 0., z: 0., cap: PI, but: PI, pas: None, joie: 0., triste: false, f: 1., fb: 1., avant: None, tremble: 0., nuage: 0. }, choses: vec![], etres: vec![], ronces: vec![], suiveur: None, filante: None, gard: None, neiges: vec![], houle: vec![], geant: [0.; 3], coton: vec![], val: vec![], but_vu: vec![], w: 1, l: 1, coin: [0.; 2], cadre: [0.; 4], vu, plan, lune: 0., px, fx, vue: Vue::default(), but: Vue::default(), mode: Mode::Pres, minut: [0.; 5], piou: false, de, m };
        s.m[lant[0]].vu = true; s.m.maille(s.trace).nombre = 0; Ok(s)
    }
    fn emprunter(&mut self, quoi: Quoi, x: f64, z: f64) -> Piece {
        let p = if quoi == Quoi::Marchand { Piece { quoi, g: self.marchand.g, l: vec![] } } else if let Some(p) = self.libres.get_mut(&quoi).and_then(Vec::pop) { p } else { let (nom, l) = morceaux(quoi); let mo = self.m.n(&if quoi == Quoi::Neige { nom.clone() } else { format!("{nom}.g") }); let (g, t) = self.m.cloner(mo, self.racine); let l = l.iter().map(|k| t[&self.m.n(&format!("{nom}.{k}"))]).collect::<Vec<_>>(); if quoi == Quoi::Braise { let k = self.de.entre(0., 9.); poser(&mut self.m, l[1], 1, k); } if let Quoi::Arche(k) = quoi { self.m[l[1]].teinte = Some(teinte(["#ffd08a", "#8ffbf0", "#bfe0ff", "#ffe6a0"][k])); } Piece { quoi, g, l } };
        let o = &mut self.m[p.g]; o.vu = true; o.p = V(x, 0., z); o.r = V(0., 0., 0.); if quoi != Quoi::Marchand { o.taille(1.); } if quoi == Quoi::Poussin { self.m[p.l[0]].r.1 = 0.35; } p
    }
    fn reprendre(&mut self, p: Piece) { self.m[p.g].vu = false; if p.quoi != Quoi::Marchand { self.libres.entry(p.quoi).or_default().push(p); } }

    /* ── Monter une clairière ── */
    fn vider(&mut self) {
        for c in std::mem::take(&mut self.choses) { self.reprendre(c.p); } for e in std::mem::take(&mut self.etres) { self.reprendre(e.p); } for n in std::mem::take(&mut self.neiges) { self.reprendre(n.p); } for v in std::mem::take(&mut self.houle) { self.m[v.n].vu = false; self.vagues.entry(v.trou).or_default().push(v.n); }
        for o in [self.suiveur.take(), self.filante.take()].into_iter().flatten() { self.reprendre(o.p); } if let Some((k, ..)) = self.gard.take() { self.m[self.geants[k].g].vu = false; } for r in std::mem::take(&mut self.ronces) { self.m[self.touffes[r.l][0]].vu = false; } self.fx.vider(); self.alerter(&[], None); for a in &mut self.alertes { a.2[0] = 0.; } self.tracer(&[]);
    }
    fn touffe(&mut self, k: usize, d: &Kit, x: f64, z: f64) {
        if self.touffes.len() <= k { let g = self.m.groupe(Some(self.racine)); let q = self.mats.map(|q| { let f = self.m.ajouter_forme(Tas::default().forme()); let n = self.m.objet(f, q, g); self.m[n].ombre = true; n }); self.m[q[0]].plus = Some([1., 0., 0., 0.]); self.m[q[1]].toujours = true; self.touffes.push([g, q[0], q[1]]); }
        let [g, t, f] = self.touffes[k]; self.m[g].vu = true; self.m[g].p = V(x, 0., z); self.garnir([t, f], d);
    }
    fn garnir(&mut self, [t, f]: [N; 2], d: &Kit) { d.t.verser(self.m.forme_de(t)); self.m[f].vu = !d.f.o.is_empty(); if self.m[f].vu { let q = self.m.forme_de(f); q.cartes.clear(); q.cartes.extend(&d.f.o); q.changer(); } }
    pub fn charger(&mut self, p: &Partie) {
        self.vider(); let c = &p.c; let h = c.h; self.a = &AMBIANCES[c.monde]; let a = self.a; let noir = c.typ == "noir"; let k = |f: f64| if noir { f } else { 1. }; self.lune = 0.;
        self.h = Heure { haut: teinte(if noir { "#0f1038" } else { a.haut }), bas: teinte(if noir { "#2a2a6a" } else { a.bas }), force: a.force * k(0.4), ambi: a.ambi * k(0.55), feux: a.feux * k(1.25), brume: if noir { ["#4a4a92", "#1c1c4e"] } else { a.brume }.map(teinte) };
        let astre = V::from(a.astre).unit(); let q = &mut self.m[self.lum]; q.p = astre * 28.; let l = q.lampe.as_mut().unwrap(); l.couleur = teinte(a.sol); l.force = self.h.force; let l = self.m[self.hemi].lampe.as_mut().unwrap(); l.couleur = melc(self.h.haut, [1.; 3], 0.5); l.sol = teinte(a.terre); l.force = self.h.ambi;
        let s = &mut self.m.scenes[self.scene]; s.force = 0.45; s.lieu = Some((self.t, releve::Lieu { haut: Some(self.h.haut), bas: Some(self.h.bas), sol: Some(teinte(a.sol)), astre: Some([astre.0, astre.1, astre.2]) })); s.brume = Some((melc(self.h.bas, self.h.haut, 0.35), 20., 50.)); if let Some(r) = &mut s.air { r.haut = self.h.haut; r.milieu = teinte(a.nuit); r.bas = self.h.bas; r.terre = teinte(a.terre); r.force = 1.3; }
        self.sol(c); let (mut d, _) = decor::clairiere(c, a, self.leger); self.garnir(self.decor, &d);
        for (i, s) in c.sol.iter().enumerate().filter(|x| matches!(x.1, b'r' | b'c')) { let mut b = Kit::nouveau(a, 1.); std::mem::swap(&mut b.r, &mut d.r); if *s == b'r' { b.ronce(0., 0.); } else { b.champignon(0., 0., 0.62, ["#ff7f8a", "#4fd8d0", "#ff7f8a", "#ff9ed2"][c.monde], "#fff2c8"); } std::mem::swap(&mut b.r, &mut d.r); let V(x, _, z) = xz(i, h); let l = self.ronces.len(); self.touffe(l, &b, x, z); self.ronces.push(Touffe { i, l, e: 0., ec: 1., vit: 0., fin: 1., part: false }); }
        let mut n = 0; for (i, q) in &c.objets.l { let quoi = match q.k { Genre::Lampion => { n += 1; Quoi::Lampion((n - 1) % 3) } Genre::Braise => Quoi::Braise, Genre::Coffre => Quoi::Coffre, Genre::Hibou => Quoi::Marchand, Genre::Poussin => Quoi::Poussin, Genre::Nid => Quoi::Nid, Genre::Arche => if c.lune { Quoi::Lune } else { Quoi::Arche(c.monde) } }; let mut o = self.poser(quoi, q.k, *i, h, c.lune); if q.k == Genre::Lampion { o.n = n - 1; if q.on { o.on = 1.; o.al = 1.; } } else if q.on { o.on = if q.k == Genre::Braise { 0. } else { 1. }; } self.choses.push(o); }
        for (k, e) in c.etres.iter().enumerate() { let V(x, _, z) = xz(e.i, h); let quoi = match e.k { "vent" => Quoi::Souffleur(if e.d == 1 { 0 } else { 1 }), "pluie" => Quoi::Nuage, _ => Quoi::Papillon(k % 3) }; let p = self.emprunter(quoi, x, z); self.etres.push(Voisin { p, k: e.k, x, z, bx: x, bz: z, v: 0., vole: false, a: 0., but: 0., sou: if e.k == "papillon" { k as f64 } else { 0. } }); }
        self.geant = [0.; 3]; if let Some(k) = c.gardien { let z = xz(0, h).2 - if c.lune { 4.4 } else { 2.9 }; let p = V(if c.lune { -3. } else { 0. }, 0., z); self.gard = Some((k, p, Rythme::default())); self.geant = [p.0, z, 0.8]; let g = self.geants.get_mut(k).unwrap(); self.m[g.g].vu = true; self.m[g.g].p = p; if let Some(b) = &mut g.bete { b.geste = if k == "mammouth" { Geste::Repos } else { Geste::Dort }; } }
        if let Some(i) = c.ou_etoile(0) { let V(x, _, z) = xz(i, h); let p = self.emprunter(Quoi::Etoile, x, z); self.filante = Some(Ami { p, x, z, bx: x, bz: z, saut: 0. }); }
        if self.animal != p.animal { if let Some(b) = self.betes.get(self.animal) { self.m[b.g].vu = false; } self.animal = p.animal; let g = self.betes[p.animal].g; self.m[g].vu = true; self.m.donner(self.lant[0], g); }
        let V(x, _, z) = xz(p.i, h); let q = &mut self.heros; q.x = x; q.z = z; q.y = 0.; q.pas = None; q.cap = PI; q.but = PI; q.triste = false; q.joie = 0.; let l: Vec<usize> = (0..c.vu.len()).filter(|i| c.vu[*i]).collect(); self.eclairer(&l, None, true); self.neuve = 3; self.viser(p, true);
    }
    fn poser(&mut self, quoi: Quoi, k: Genre, i: usize, h: usize, lune: bool) -> Chose { let V(x, _, z) = xz(i, h); let p = self.emprunter(quoi, x, z - recul(k, lune)); let on = match k { Genre::Braise => 1., Genre::Arche if !lune => 0.5, _ => 0. }; Chose { p, k, i, v: 0., vv: 0., on, al: if k == Genre::Braise { 1. } else { 0. }, a: 0., vit: 0., n: 0 } }

    /* ── Le sol et la brume de coton ── */
    fn sol(&mut self, c: &Clairiere) {
        let h = c.h as i32; self.w = LARG as i32 + 2 * MARGE; self.l = h + 2 * MARGE; let (wl, hl) = (self.w as f64 * COTE, self.l as f64 * COTE); self.coin = [-wl / 2., -hl / 2.]; self.cadre = [self.coin[0], self.coin[1], 1. / wl, 1. / hl];
        // la carte du sol, adoucie pour arrondir les bords
        let (w, l) = (self.w as usize * FIN, self.l as usize * FIN); let mut o = vec![0u8; w * l * 4]; let mut k = [(); 3].map(|_| vec![0f32; w * l]); for b in 0..l { for a in 0..w { let q = b * w + a; let s = c.i((a / FIN) as i32 - MARGE, (b / FIN) as i32 - MARGE).map(|i| c.sol[i]); if let Some(j) = [b'~', b'g', b'f'].iter().position(|x| s == Some(*x)) { k[j][q] = 1.; } o[q * 4 + 3] = if s.is_none_or(|s| s == b'#') { 0 } else { 255 }; } }
        for (j, d) in k.iter_mut().enumerate() { for (dx, dy) in [(1, 0), (0, 1), (1, 0), (0, 1)] { let e = d.clone(); for b in 2..l - 2 { for a in 2..w - 2 { let i = |k: usize| (b + k * dy - 2 * dy) * w + a + k * dx - 2 * dx; d[b * w + a] = (0..5).map(|k| e[i(k)] as f64).sum::<f64>() as f32 / 5.; } } } for q in 0..w * l { o[q * 4 + j] = (d[q] * 255.) as u8; } }
        self.m.repeindre(self.plan, vide(w as i32, l as i32, o)); let n = (self.w * self.l) as usize; self.val = vec![0.; n]; self.but_vu = vec![0.; n];
        let mut r = Alea::semer(c.graine as u64 + c.n as u64 * 17); self.coton.clear(); for i in 0..c.sol.len() { let V(x, _, z) = xz(i, c.h); for k in 0..5 { let bas = k < 4; let x = x + if bas { (k % 2) as f64 - 0.5 } else { 0. } * 0.72 + r.entre(-0.16, 0.16); let z = z + if bas { (k >> 1) as f64 - 0.5 } else { 0. } * 0.72 + r.entre(-0.16, 0.16); let y = if bas { r.entre(0.02, 0.26) } else { r.entre(0.3, 0.5) }; let s = if bas { r.entre(0.5, 0.72) } else { r.entre(0.38, 0.52) }; let q = Coton { x, y, z, s, r: r.entre(0., 6.), v: 1., b: 1., a: r.entre(0., 0.25) }; self.coton.push(q); } }
        let n = self.coton.len(); self.m.maille(self.brume).nombre = n; for q in 0..n { self.ranger(q); }
    }
    fn ranger(&mut self, q: usize) { let p = self.coton[q]; let e = p.v.max(0.); let m = composer(V(p.x, p.y + (1. - e) * 0.7, p.z), euler(V(0., p.r, 0.), *b"XYZ"), V(p.s * e, p.s * 0.82 * e, p.s * e)); self.m.maille(self.brume).poser(q, &m); }
    fn montrer_vu(&mut self) { let o = self.val.iter().flat_map(|v| [(v * 255.) as u8, 0, 0, 0]).collect(); self.m.repeindre(self.vu, vide(self.w, self.l, o)); }
    /// éclaire des cases, de proche en proche depuis `i0` ; d'un coup avec `vite`
    pub fn eclairer(&mut self, l: &[usize], i0: Option<usize>, vite: bool) {
        let (w, h) = (self.w, self.l); let dans = |x: i32, z: i32| x >= MARGE && z >= MARGE && x < w - MARGE && z < h - MARGE;
        for &i in l { let d = i0.map_or(0., |o| hypot((i % LARG) as f64 - (o % LARG) as f64, (i / LARG) as f64 - (o / LARG) as f64)); for q in i * 5..i * 5 + 5 { let p = &mut self.coton[q]; if p.b == 0. { continue; } p.b = 0.; p.a += d * 0.09; if vite { p.v = 0.; self.ranger(q); } } self.but_vu[((i / LARG) as i32 + MARGE) as usize * w as usize + i % LARG + MARGE as usize] = 1.; }
        for z in 0..h { for x in 0..w { if dans(x, z) { continue; } let mut m = 0f64; for b in -2..3 { for a in -2..3 { if dans(x + a, z + b) && self.but_vu[((z + b) * w + x + a) as usize] == 1. { m = m.max(1.12 - hypot(a as f64, b as f64) * 0.36); } } } self.but_vu[(z * w + x) as usize] = m.clamp(0., 0.8); } }
        if vite { self.val = self.but_vu.clone(); self.montrer_vu(); }
    }
    fn tomber(&mut self, dt: f64) { let k = mou(dt, 5.); let mut bouge = false; for (v, b) in self.val.iter_mut().zip(&self.but_vu) { if (b - *v).abs() > 0.003 { *v += (b - *v) * k; bouge = true; } } if bouge { self.montrer_vu(); } for q in 0..self.coton.len() { let p = &mut self.coton[q]; if p.v == p.b { continue; } if p.a > 0. { p.a -= dt; continue; } p.v = p.b.max(p.v - dt * 2.8); self.ranger(q); } }

    /* ── Le héros ── */
    /// un déplacement : petit saut, glissade ou grand bond ; rend sa durée
    pub fn marcher(&mut self, de: usize, p: &Trajet, d: usize, h: usize) -> f64 {
        let l: Vec<[f64; 2]> = std::iter::once(&de).chain(&p.par).map(|i| { let q = xz(*i, h); [q.0, q.2] }).collect(); let n = p.par.len(); self.heros.but = atan2(DIRS[d].0 as f64, DIRS[d].1 as f64); let mut e = vec![]; let mut t = 0.;
        for k in 0..n { let bond = p.bond && k == n - 1 || p.saut && k == 0; let gl = p.glisse > 0 && k > 0 && !bond; let d = if bond { 0.42 } else if gl { 0.11 } else { 0.2 }; e.push(Etape { a: l[k], b: l[k + 1], t, d, h: if bond { if p.saut && k == 0 { 1.7 } else { 1.35 } } else if gl { 0. } else { 0.16 }, gl }); t += d; } self.heros.pas = Some((e, 0., t)); t
    }
    pub fn buter(&mut self, d: usize) -> f64 { let (dx, dz) = (DIRS[d].0 as f64, DIRS[d].1 as f64); let q = &mut self.heros; q.but = atan2(dx, dz); let a = [q.x, q.z]; let b = [q.x + dx * 0.22, q.z + dz * 0.22]; q.pas = Some((vec![Etape { a, b, t: 0., d: 0.08, h: 0.03, gl: false }, Etape { a: b, b: a, t: 0.08, d: 0.1, h: 0., gl: false }], 0., 0.18)); 0.18 }
    /// un souffle l'emporte d'une case sans qu'il se retourne
    pub fn emporter(&mut self, de: usize, a: usize, d: usize, h: usize) { let regard = self.heros.but; self.marcher(de, &Trajet { a, par: vec![a], glisse: 0, bond: false, saut: false }, d, h); self.heros.but = regard; }
    pub fn secouer(&mut self) { self.heros.tremble = 1.; }

    /* ── La caméra ── */
    fn debout(&self) -> bool { self.cam.aspect < 1. }
    pub fn viser(&mut self, p: &Partie, sec: bool) {
        let (deb, asp) = (self.debout(), self.cam.aspect); let q = |a: f64, b: f64| if deb { a } else { b }; let h = &self.heros; let c = &p.c; let g = c.gardien.is_some(); let b = &mut self.but;
        match self.mode {
            Mode::Jeu => { b.e = if g { q(0.74, 0.6) } else { 0.85 }; b.a = 0.; b.d = (if self.leger { 15.5f64 } else { q(17., 19.) }).max(q(9.9, 10.6) / (0.536 * asp)); let demi = b.d * 0.268 * asp; let lx = (LARG as f64 * COTE / 2. + 0.9 - demi).max(0.); let hz = c.h as f64 * COTE / 2.; let vis = b.d * 0.268 / sin(0.85); let lz = (hz + 0.6 - vis).max(0.); b.x = borne(h.x * 0.75, -lx, lx); b.z = borne(h.z, -lz - if g { 1.6 } else { 0.5 }, lz) - if g { q(1.6, 1.9) } else { 0. } + q(0.5, 0.1); b.y = 0.3; b.dx = 0.; b.dy = q(0.02, 0.); if g && !deb { b.d *= 1.14; } }
            Mode::Gardien => if let Some((_, g, _)) = self.gard { *b = Vue { e: 0.2, a: 0., d: q(21., 14.), x: g.0 * 0.8, z: g.2, y: q(4.2, 3.7), dx: 0., dy: 0. }; },
            Mode::Pres => *b = Vue { e: q(0.24, 0.2), a: 0.42, d: q(7.2, 5.4), x: h.x, z: h.z, y: 0.85, dx: q(0., -0.2), dy: q(0.22, 0.) },
            Mode::Lune => *b = Vue { e: 0.3, a: 0., d: q(17., 11.5), x: 0., z: h.z - 0.8, y: 1.9, dx: 0., dy: 0. },
        } if sec { self.vue = self.but; self.cadrer(); }
    }
    fn cadrer(&mut self) { let v = self.vue; let r = cos(v.e) * v.d; let c = &mut self.cam; c.p = V(v.x + sin(v.a) * r, v.y + sin(v.e) * v.d, v.z + cos(v.a) * r); c.vers(V(v.x, v.y, v.z)); c.decale = [v.dx, v.dy]; if let Some(b) = &mut self.m.scenes[self.scene].brume { b.1 = v.d + 5.; b.2 = v.d + 30.; } }
    /// un point du monde sur l'écran, de 0 à 1 depuis le coin en haut à gauche
    pub fn ecran(&self, x: f64, y: f64, z: f64) -> [f64; 2] { let v = self.cam.projeter(V(x, y, z)); [(v.0 + 1.) / 2., (1. - v.1) / 2.] }
    /// la case sous un point de l'écran
    pub fn case_sous(&self, x: f64, y: f64, h: usize) -> Option<usize> { let (o, d) = (self.cam.p, self.cam.rayon(x * 2. - 1., 1. - y * 2.)); if d.1 > -0.02 { return None; } let t = (0.12 - o.1) / d.1; let x = floor((o.0 + d.0 * t) / COTE + LARG as f64 / 2.); let z = floor((o.2 + d.2 * t) / COTE + h as f64 / 2.); (x >= 0. && x < LARG as f64 && z >= -1. && z < h as f64).then(|| z.max(0.) as usize * LARG + x as usize) }

    /* ── Ce que racontent les règles ── */
    /// les cases que le prochain pas mettra en danger
    pub fn alerter(&mut self, l: &[(usize, Nom)], c: Option<&Clairiere>) {
        let mut q: Vec<(V, f64, Option<[f64; 2]>)> = vec![]; if let Some(c) = c { for (i, k) in l.iter().filter(|x| c.vu[x.0]) { let d = match *k { "ronfle" => Some([0., 1.]), "tire" => Some([0., -1.]), "vent" => c.etres.iter().find(|e| e.k == "vent" && c.souffle(e, c.t + 1) && c.couloir(e.i, e.d).contains(i)).map(|e| [DIRS[e.d].0 as f64, DIRS[e.d].1 as f64]), _ => None }; q.push((xz(*i, c.h), match *k { "pluie" | "boule" | "vague" => 1., "goutte" => 2., "papillon" => 3., "regard" => 4., _ => 0. }, d)); }
            for (e, o) in c.etres.iter().zip(&mut self.etres) { if e.k == "vent" { o.but = c.souffle(e, c.t + 1) as i32 as f64; } else if e.k == "papillon" { o.but = (e.dort > 0 || c.objets.en(e.i).is_some_and(|o| o.on)) as i32 as f64; } } }
        while self.alertes.len() < q.len().min(ALERTES) { let n = self.m.cloner(self.alertes[0].0, self.racine).0; self.m[n].vu = false; self.alertes.push((n, 0., [0., 0., 1., 0.])); }
        for (i, (n, but, u)) in self.alertes.iter_mut().enumerate() { let Some((p, k, d)) = q.get(i) else { *but = 0.; continue }; *but = 1.; let o = &mut self.m[*n]; if !o.vu || o.p.0 != p.0 || o.p.2 != p.2 || u[1] != *k { u[0] = 0.; } o.p = V(p.0, 0.035, p.2); u[1] = *k; if let Some(d) = d { u[2] = d[0]; u[3] = d[1]; } o.vu = true; }
    }
    /// le chemin proposé : x, z, taille
    pub fn tracer(&mut self, l: &[[f64; 3]]) { let g = self.m.maille(self.trace); g.nombre = l.len().min(40); for (i, q) in l.iter().take(40).enumerate() { g.poser(i, &composer(V(q[0], 0.05, q[1]), QUN, V(q[2], q[2], q[2]))); } }
    fn chose(&mut self, i: usize) -> Option<&mut Chose> { self.choses.iter_mut().find(|c| c.i == i) }
    pub fn allumer(&mut self, i: usize) { if let Some(c) = self.chose(i) { c.on = 1.; c.vit = 7.; } }
    pub fn prendre(&mut self, i: usize) { if let Some(c) = self.chose(i) { c.on = 0.; } } pub fn ouvrir(&mut self, i: usize) { if let Some(c) = self.chose(i) { c.on = 1.; } } pub fn eclat(&mut self, i: usize) { if let Some(c) = self.chose(i) { if c.k == Genre::Arche { c.on = 1.6; } } }
    pub fn allumer_lune(&mut self) { self.lune = 1.; for c in &mut self.choses { c.on = 1.; } }
    pub fn bouger(&mut self, e: usize, i: usize, vole: bool, h: usize) { let V(x, _, z) = xz(i, h); if let Some(o) = self.etres.get_mut(e) { o.bx = x; o.bz = z; o.vole = vole; } }
    pub fn gerbe(&mut self, x: f64, y: f64, z: f64, n: usize, cols: &[&'static str], f: f64, o: Gerbe) { self.fx.gerbe(&mut self.de, x, y, z, n, cols, f, o); } pub fn un(&mut self, x: f64, y: f64, z: f64, g: Grain) { self.fx.un(&mut self.de, x, y, z, g); }
    pub fn arracher(&mut self, i: usize, h: usize) { if let Some(r) = self.ronces.iter_mut().find(|r| r.i == i) { r.part = true; let V(x, _, z) = xz(i, h); self.gerbe(x, 0.4, z, 12, &["#7a4fae", "#5fae6a", "#c79aff"], 2.4, GERBE); } } pub fn rebond(&mut self, i: usize) { if let Some(r) = self.ronces.iter_mut().find(|r| r.i == i) { r.vit = -7.; } }
    pub fn souffler(&mut self, e: usize, c: &Clairiere) { let q = c.etres[e]; if let Some(o) = self.etres.get_mut(e) { o.sou = 1.; o.but = 0.; } let l = c.couloir(q.i, q.d); if !c.vu[q.i] && !l.iter().any(|i| c.vu[*i]) { return; } let s = DIRS[q.d].0 as f64; let V(x, _, z) = xz(q.i, c.h); for _ in 0..26 { let d = &mut self.de; let (a, b, z) = (x + s * (0.4 + d.un() * 0.8), 0.25 + d.un() * 0.8, z + (d.un() - 0.5) * 0.9); let g = Grain { vx: s * (7. + d.un() * 5.), v: l.len() as f64 * COTE / 9. + d.un() * 0.2, t: 0.18 + d.un() * 0.3, c: "#eaf6ff", a: 0.7, fr: 0.3, on: 0.6, gr: 0.8, ..GRAIN }; self.un(a, b, z, g); } }
    pub fn goutte(&mut self, i: usize, h: usize, fin: bool) { let V(x, _, z) = xz(i, h); if fin { self.gerbe(x, 0.08, z, 9, &["#8ff0ff", "#d8fbff"], 1.8, Gerbe { t: Some(0.09), ..GERBE }); } else { self.un(x, 4., z, Grain { vy: -11., v: 0.36, t: 0.26, c: "#8ff0ff", f: GOUTTE, fr: 0., ..GRAIN }); } }
    pub fn gardien(&mut self, tire: bool) {
        let Some((k, p, r)) = &mut self.gard else { return }; r.coup = 1.; r.vu = 1.1; let (k, p) = (*k, *p); let d = &mut self.de; let mut l = vec![];
        if k == "ours" { for _ in 0..46 { let x = (d.un() - 0.5) * 9.; l.push((V(x, 0.3 + d.un(), if tire { p.2 + 3. + d.un() * 9. } else { p.2 + 2. }), Grain { vz: if tire { -7. } else { 11. }, v: if tire { 0.5 } else { 1. }, t: 0.2 + d.un() * 0.3, c: "#eaf2ff", a: 0.6, fr: 0.3, on: 0.6, gr: 0.8, ..GRAIN })); } }
        if k == "baleine" { for _ in 0..30 { l.push((V(p.0 + (d.un() - 0.5) * 0.4, 3., p.2), Grain { vx: (d.un() - 0.5) * 2.4, vy: 4. + d.un() * 2., v: 1.2, t: 0.2, c: "#d8f4ff", a: 0.8, gr: 1.2, ..GRAIN })); } } for (p, g) in l { self.un(p.0, p.1, p.2, g); }
    }
    /// au prochain pas : le gardien touchera, ou aspirera
    pub fn prevenir(&mut self, danger: bool, tire: bool) { if let Some((k, _, r)) = &mut self.gard { r.pres = danger; r.but = if *k == "ours" { if tire { 0.5 } else { danger as i32 as f64 } } else if danger { 0.35 } else { 0. }; } }
    pub fn contenter(&mut self) { if let Some((_, _, r)) = &mut self.gard { r.joie = 1.; } }
    /// boules de neige et vagues suivent les règles ; ce qui n'y est plus s'efface
    pub fn envois(&mut self, c: &Clairiere) {
        for b in &c.boules { let V(x, _, z) = xz(b.z * LARG + b.x, c.h); if let Some(o) = self.neiges.iter_mut().find(|o| o.id == b.id) { o.x = x; o.bz = z; } else { let p = self.emprunter(Quoi::Neige, x, z); self.neiges.push(Neige { id: b.id, p, x, z: z - COTE * 1.5, bz: z, v: 0., fin: 0. }); } }
        let mut l = vec![]; for o in &mut self.neiges { if o.fin == 0. && !c.boules.iter().any(|b| b.id == o.id) { o.fin = 0.3; o.bz += COTE * 0.9; l.push((o.x, o.bz)); } } for (x, z) in l { self.gerbe(x, 0.4, z, 12, &["#ffffff", "#c4d6ff"], 2.4, GERBE); }
        for v in &c.vagues { let z = xz(v.z * LARG, c.h).2; if let Some(o) = self.houle.iter_mut().find(|o| o.id == v.id) { o.bz = z; } else { let n = self.vagues.get_mut(&v.trou).and_then(Vec::pop).unwrap_or_else(|| { let f = self.m.ajouter_forme(vague(v.trou).forme()); let n = self.m.objet(f, self.mats[0], self.racine); self.m[n].ombre = true; self.m[n].plus = Some([1., 0., 0., 0.]); n }); self.m[n].vu = true; self.houle.push(Vague { id: v.id, n, trou: v.trou, z: z - COTE, bz: z, v: 0., fin: 0. }); } } for o in &mut self.houle { if o.fin == 0. && !c.vagues.iter().any(|v| v.id == o.id) { o.fin = 0.4; o.bz += COTE * 0.7; } }
    }
    fn oter(&mut self, i: usize) { if let Some(k) = self.choses.iter().position(|c| c.i == i) { let c = self.choses.remove(k); self.reprendre(c.p); } }
    pub fn adopter(&mut self, i: usize, h: usize) { self.oter(i); self.nicher(); let V(x, _, z) = xz(i, h); let p = self.emprunter(Quoi::Poussin, x, z); self.suiveur = Some(Ami { p, x, z, bx: x, bz: z, saut: 0. }); }
    pub fn perdre(&mut self, i: usize, h: usize) { self.nicher(); let c = self.poser(Quoi::Poussin, Genre::Poussin, i, h, false); self.choses.push(c); } pub fn nicher(&mut self) { if let Some(o) = self.suiveur.take() { self.reprendre(o.p); } }
    pub fn filer(&mut self, i: usize, h: usize) { let V(x, _, z) = xz(i, h); if let Some(o) = &mut self.filante { o.bx = x; o.bz = z; } } pub fn attraper(&mut self) { if let Some(o) = self.filante.take() { self.reprendre(o.p); } }

    /* ── L'air de chaque monde ── */
    fn tous(&mut self, k: usize, dt: f64, r: f64) -> bool { self.minut[k] += dt; if self.minut[k] > r { self.minut[k] %= r; true } else { false } }
    fn vivre(&mut self, dt: f64, c: &Clairiere) {
        let q = if self.leger { 1.8 } else { 1. }; let (vx, vz) = (self.vue.x, self.vue.z); let au = |d: &mut De, r: f64| (vx + (d.un() - 0.5) * 2. * r, vz + (d.un() - 0.5) * 2. * r); let nom = self.a.nom; if self.tous(0, dt, q * match nom { "foret" => 0.16, "grotte" => 0.2, "neige" => 0.035, _ => 0.25 }) { let d = &mut self.de; let (x, z) = au(d, if nom == "neige" { 9. } else { 7. }); let (y, g) = match nom {
            "foret" => (0.4 + d.un() * 1.4, Grain { v: 4., t: 0.12, c: "#e4ff8a", lum: 2.4, on: 0.5, vy: 0.06, cli: true, ..GRAIN }), "grotte" => (0.2, Grain { v: 4.5, t: 0.1, c: ["#7ff6ff", "#ff9ae6", "#ffe08a"][(d.un() * 3.) as usize], lum: 2., on: 0.25, vy: 0.35, cli: true, fr: 0., ..GRAIN }),
            "neige" => (6., Grain { vy: -1., v: 6.5, t: 0.06 + d.un() * 0.07, f: PLEIN, a: 0.9, fr: 0., on: 0.5, vx: 0.3, ..GRAIN }), _ => (0.3 + d.un() * 2., Grain { v: 4., t: 0.16, c: ["#ffe89a", "#ffc4e4", "#ffffff"][(d.un() * 3.) as usize], f: ETOILE, lum: 1.5, on: 0.3, vy: 0.1, cli: true, vr: 0.6, ..GRAIN }) }; self.un(x, y, z, g); }
        if self.heros.f > 0.1 && self.tous(1, dt, 0.12) { let p = self.feu; let x = p.0 + (self.de.un() - 0.5) * 0.08; self.un(x, p.1 + 0.1, p.2, Grain { vy: 0.7, v: 0.8, t: 0.06, c: "#ffc860", lum: 2.2, f: PLEIN, on: 0.4, ..GRAIN }); }
        for k in 0..self.choses.len() { let o = &self.choses[k]; if o.k == Genre::Braise && o.v > 0.5 && o.al > 0.4 && self.de.un() < dt * 5. { let V(x, _, z) = xz(o.i, c.h); let x = x + (self.de.un() - 0.5) * 0.25; self.un(x, 0.5, z - 0.34, Grain { vy: 1.1, v: 1.1, t: 0.06, c: "#ffb050", lum: 2.2, f: PLEIN, on: 0.7, ..GRAIN }); } }
        for k in 0..self.etres.len() { let e = &self.etres[k]; if e.k == "pluie" && e.v > 0.5 && self.de.un() < dt * 26. { let x = e.x + (self.de.un() - 0.5) * 0.6; let z = e.z + (self.de.un() - 0.5) * 0.3; self.un(x, 1.1, z, Grain { vy: -2.6, v: 0.42, t: 0.1, c: "#a8dcff", f: GOUTTE, fr: 0., ..GRAIN }); } }
    }
    // le poussin retrouvé trottine derrière, l'étoile file de case en case, le gardien respire
    fn compagnons(&mut self, dt: f64, c: &Clairiere) {
        let t = self.t; let (hx, hz) = (self.heros.x, self.heros.z);
        if let Some((k, p, r)) = &mut self.gard { let (k, p) = (*k, *p); r.vu = (r.vu - dt).max(0.); r.coup = (r.coup - dt * 1.6).max(0.); r.enfle += (r.but - r.enfle) * mou(dt, 5.); let r = *r; let g = self.geants.get_mut(k).unwrap(); let s = 1. + r.enfle * 0.1 - r.coup * if k == "ours" { 0.08 } else { 0. };
            if let Some(b) = &mut g.bete { let e = if k == "ours" { 5.2 } else { 5.4 }; b.geste = if r.joie > 0. { Geste::Joie } else { match k { "hibou" => if r.vu > 0. { Geste::Joie } else if r.pres { Geste::Repos } else { Geste::Dort }, "ours" => Geste::Dort, _ => if r.coup > 0.1 { Geste::Frappe } else { Geste::Repos } } }; b.regard = [borne((hx - p.0) * 0.12, -0.7, 0.7), 0.25]; let guette = k == "hibou" && r.pres; if guette && r.vu == 0. && r.joie == 0. { b.clin = 0.06 + sin(t * 3.).abs() * 0.1; } b.pose(&mut self.m, dt, t); let o = &mut self.m[g.g]; o.taille(e * s); o.p.1 = if guette { sin(t * 9.) * 0.02 } else { 0. }; }
            else { let o = &mut self.m[g.baleine[0]]; o.p.1 = 0.55 + sin(t * 1.1) * 0.16 + r.coup * 0.4 + r.joie * sin(t * 4.).abs() * 0.3; o.r = V(-r.coup * 0.16, 0., sin(t * 0.8) * 0.04); self.m[g.baleine[1]].r.0 = sin(t * 1.6) * 0.22 - r.coup * 0.7; self.m[g.g].taille(1.45); }
            if k == "ours" && self.tous(2, dt, 1.5) { self.un(p.0 + 1.1, 3.2, p.2 + 0.8, Grain { vx: 0.3, vy: 0.6, v: 2.4, t: 0.32, a: 0.8, on: 0.3, ..GRAIN }); } }
        let mut finis = vec![]; for (k, o) in self.neiges.iter_mut().enumerate() { let d = (o.bz - o.z) * mou(dt, 9.); o.z += d; o.v += (if o.fin > 0. { 0. } else { 1. } - o.v) * mou(dt, 10.); let n = &mut self.m[o.p.g]; n.p = V(o.x, 0.5 * o.v, o.z); n.r.0 += d / 0.5; n.taille(o.v.max(0.01)); if o.fin > 0. { o.fin -= dt; if o.fin <= 0. { finis.push(k); } } } for k in finis.into_iter().rev() { let o = self.neiges.remove(k); self.reprendre(o.p); }
        let mut finis = vec![]; for (k, o) in self.houle.iter_mut().enumerate() { o.z += (o.bz - o.z) * mou(dt, 8.); o.v += (if o.fin > 0. { 0. } else { 1. } - o.v) * mou(dt, 8.); let n = &mut self.m[o.n]; n.p = V(0., sin(t * 3.) * 0.04, o.z); n.e = V(1., (o.v * (1. + 0.08 * sin(t * 5.))).max(0.01), 1.); if o.fin > 0. { o.fin -= dt; if o.fin <= 0. { finis.push(k); } } } for k in finis.into_iter().rev() { let o = self.houle.remove(k); self.m[o.n].vu = false; self.vagues.entry(o.trou).or_default().push(o.n); }
        if let Some(s) = &mut self.suiveur { let (dx, dz) = (hx - s.x, hz - s.z); let d = hypot(dx, dz); let vif = d > 0.95; if d > 0.85 { let k = (dt * 6.).min(1.) * (d - 0.8) / d; s.x += dx * k; s.z += dz * k; } let o = &mut self.m[s.p.g]; o.r.1 = atan2(dx, dz); o.p = V(s.x, 0., s.z); poussin(&mut self.m, s.p.l[0], &mut s.saut, vif, dt, t); }
        if let Some(s) = &mut self.filante { let k = mou(dt, 7.); s.x += (s.bx - s.x) * k; s.z += (s.bz - s.z) * k; let (x, z) = (s.x, s.z); self.m[s.p.g].p = V(x, 0., z); let o = &mut self.m[s.p.l[0]]; o.p.1 = 0.32 + sin(t * 3.1) * 0.08; o.r = V(0., sin(t * 1.9) * 0.55, sin(t * 2.6) * 0.16); if self.tous(3, dt, 0.05) { let d = &mut self.de; let (x, y) = (x + (d.un() - 0.5) * 0.3, 0.8 + d.un() * 0.3); let c = ["#ffe27a", "#ffffff", "#ffb0d8"][(d.un() * 3.) as usize]; self.un(x, y, z, Grain { v: 1., t: 0.13, c, f: ETOILE, lum: 1.8, vy: -0.3, on: 0.3, ..GRAIN }); } }
        if let Some(i) = self.choses.iter().find(|q| q.k == Genre::Poussin && !c.vu[q.i]).map(|q| q.i) { if self.tous(4, dt, 0.9) { let V(x, _, z) = xz(i, c.h); for s in [-1., 1.] { self.un(x + s * 0.25, 1.1, z, Grain { vx: s * 0.5, vy: 1., v: 1.1, t: 0.16, c: "#ffe27a", f: ETOILE, lum: 1.8, ..GRAIN }); } self.piou = true; } }
    }

    pub fn avancer(&mut self, dt: f64, p: &Partie) {
        let c = &p.c; self.t += dt; let t = self.t; let mode = self.mode; let mut b = self.betes.remove(self.animal).unwrap(); let q = &mut self.heros;
        if let Some((e, tp, tt)) = &mut q.pas { *tp += dt; let e_ = *e.iter().rev().find(|e| *tp >= e.t).unwrap_or(&e[0]); let u = b01((*tp - e_.t) / e_.d); let k = if e_.gl { u } else { u * (2. - u) * 0.4 + u * 0.6 }; q.x = mel(e_.a[0], e_.b[0], k); q.z = mel(e_.a[1], e_.b[1], k); q.y = 4. * e_.h * u * (1. - u); b.geste = if e_.gl { Geste::Glisse } else if e_.h > 0.5 { Geste::Saut } else { Geste::Marche }; if *tp >= *tt { let f = e[e.len() - 1].b; q.x = f[0]; q.z = f[1]; q.y = 0.; q.pas = None; } }
        if q.pas.is_none() { b.geste = if self.animal == "loutre" && c.sol[p.i] == b'~' && p.don("nuage") == 0 { Geste::Nage } else if q.joie > 0. { Geste::Joie } else if q.triste { Geste::Assis } else { Geste::Repos }; } q.joie = (q.joie - dt).max(0.); let dc = (q.but - q.cap + PI).rem_euclid(2. * PI) - PI; q.cap += dc * mou(dt, 14.); let ax = if mode == Mode::Pres { 0.42 } else { 0. }; let ry = if mode == Mode::Pres { ax + 0.15 } else if q.pas.is_none() && mode != Mode::Jeu { ax } else { q.cap };
        b.regard = if mode == Mode::Jeu { [sin(t * 0.7) * 0.25, 0.] } else { [sin(t * 0.5) * 0.2, -0.05] }; q.tremble = (q.tremble - dt * 2.).max(0.); { let o = &mut self.m[b.g]; o.p = V(q.x + sin(t * 60.) * 0.04 * q.tremble, q.y, q.z); o.r.1 = ry; } b.pose(&mut self.m, dt, t);
        // la lanterne pend au bâton et balance avec la marche
        let av = q.avant.unwrap_or([q.x, q.z]); let d = dt.max(0.001); let (vx, vz) = ((q.x - av[0]) / d, (q.z - av[1]) / d); q.avant = Some([q.x, q.z]); let (cs, sn) = (cos(ry), sin(ry)); let (ax, az) = (borne((vx * cs - vz * sn) * 0.12, -1., 1.), borne((vx * sn + vz * cs) * 0.12, -1., 1.)); let [rx, rz, wx, wz] = &mut self.bal; *wx += (-*rx * 60. - *wx * 5. + az * 26.) * dt; *wz += (-*rz * 60. - *wz * 5. - ax * 26.) * dt; *rx = borne(*rx + *wx * dt, -0.7, 0.7); *rz = borne(*rz + *wz * dt, -0.7, 0.7) + sin(t * 1.7) * 0.0015;
        let r = V(*rx, 0., *rz); self.m[self.lant[0]].p = point(&b.places[3], BRAS); self.m[self.lant[1]].r = r; q.f += (q.fb - q.f) * mou(dt, 6.); let f = q.f; flamme(&mut self.m, self.lant[2], 0.21, if f <= 0.001 { 0. } else { (0.55 + 0.85 * f) * (1. + 0.05 * sin(t * 11.)) * (f * 12.).min(1.) }); poser(&mut self.m, self.lant[2], 2, if f < 0.28 && f > 0.01 { sin(t * 23.) * sin(t * 7.3) * 0.3 } else { 0. }); self.feu = self.m.du_monde(self.lant[1], V(0., -0.32, 0.));
        self.v_poche += (q.nuage - self.v_poche) * mou(dt, 9.); let k = self.v_poche; let o = &mut self.m[self.poche]; o.vu = k > 0.03; if o.vu { o.p = V(q.x, 0.02 + sin(t * 2.4) * 0.03, q.z); o.taille(k * (1. + sin(t * 3.) * 0.03)); self.m[b.g].p.1 += 0.14 * k; }
        self.betes.insert(self.animal, b);
        for q in &mut self.choses { let on = if q.k == Genre::Arche || q.k == Genre::Nid || c.vu[q.i] { 1. } else { 0. }; q.vv += ((on - q.v) * 90. - q.vv * 11.) * dt; q.v = (q.v + q.vv * dt).max(0.); if q.k == Genre::Arche { q.v = 1.; } let s = if q.k == Genre::Hibou { 0.9 } else { 1. } * q.v; let vu = s > 0.02; self.m[q.p.g].vu = vu; if vu { if q.k == Genre::Hibou { self.m[q.p.g].taille((0.82 * s).max(0.01)); self.marchand.pose(&mut self.m, dt, t); } else { self.m[q.p.g].taille(s.max(0.01)); q.vivre(&mut self.m, dt, t); } } }
        for (e, q) in c.etres.iter().zip(&mut self.etres) { let on = if c.vu[e.i] { 1. } else { 0. }; q.v += (on - q.v) * mou(dt, 7.); let k = mou(dt, if q.vole { 2.6 } else { 9. }); q.x += (q.bx - q.x) * k; q.z += (q.bz - q.z) * k; let o = &mut self.m[q.p.g]; o.vu = q.v > 0.03; if o.vu { o.p = V(q.x, 0., q.z); o.taille(q.v.max(0.01)); q.vivre(&mut self.m, dt, t); } }
        for r in &mut self.ronces { let o = &mut self.m[self.touffes[r.l][0]]; if r.part { r.fin -= dt * 4.; o.taille(r.fin.max(0.01)); o.vu = r.fin > 0.; } else { let vis = if c.vu[r.i] { 1. } else { 0. }; r.e += (vis - r.e) * mou(dt, 7.); r.vit += ((1. - r.ec) * 160. - r.vit * 9.) * dt; r.ec += r.vit * dt; o.vu = r.e > 0.02; let l = r.e * (2. - r.ec); o.e = V(l, (r.e * r.ec).max(0.01), l); } }
        self.feux(c); self.compagnons(dt, c); for (n, but, u) in &mut self.alertes { u[0] += (*but - u[0]) * mou(dt, if *but > 0. { 9. } else { 14. }); let o = &mut self.m[*n]; if *but == 0. && u[0] < 0.02 { o.vu = false; } o.plus = Some(*u); } self.tomber(dt); self.vivre(dt, c); self.fx.avancer(&mut self.m, dt);
        self.viser(p, false); let k = mou(dt, if mode == Mode::Jeu { 4.5 } else { 3. }); let mut b = self.but; for (v, b) in self.vue.l().into_iter().zip(b.l()) { *v += (*b - *v) * k; if (*b - *v).abs() < 0.0005 { *v = *b; } } self.cadrer(); self.nombres(); self.images += 1;
    }
    // les feux qui éclairent : la lanterne d'abord, puis tout ce qui brille
    fn feux(&mut self, c: &Clairiere) {
        let t = self.t; let f = self.heros.f; let a = self.h.feux; let p = self.feu; let mut l: Vec<([f64; 4], Rvb)> = vec![([p.0, p.1 + 0.1, p.2, if f <= 0.001 { 0. } else { (0.75 + 1.35 * f) * (1. + 0.04 * sin(t * 9.) + 0.03 * sin(t * 14.7)) * a }], teinte(self.a.chaud))];
        for q in &self.choses { if l.len() >= FEUX { break; } let f = q.force() * q.v.min(1.) * a; if f < 0.02 || !self.m[q.p.g].vu { continue; } let (o, v) = (xz(q.i, c.h), q.feu()); let k = match q.k { Genre::Lampion => 1.35, Genre::Braise => 1.15 * (1. + 0.06 * sin(t * 8. + l.len() as f64)), _ => 1. }; l.push(([o.0 + v.0, v.1, o.2 + v.2 - recul(q.k, c.lune), f * k], teinte(if q.k == Genre::Arche && self.a.nom == "grotte" { "#8ff6f0" } else if q.k == Genre::Braise { "#ff9448" } else { "#ffc074" }))); }
        if let Some(s) = self.filante.as_ref().filter(|_| l.len() < FEUX) { l.push(([s.x, 1., s.z, 1.1 * a], teinte("#ffe08a"))); } if let Some((_, g, _)) = self.gard.filter(|_| l.len() < FEUX) { l.push(([g.0 + 1.2, 3.6, g.2 + 3.4, 1.5 * a], teinte("#ffc890"))); }
        for i in 0..FEUX { let (p, c) = l.get(i).copied().unwrap_or_default(); let k = (2 + i) * 4; for j in 0..4 { self.px[k + j] = p[j] as f32; } if p[3] > 0. { for j in 0..3 { self.px[(11 + i) * 4 + j] = c[j] as f32; } } }
        // les mêmes flammes pour les têtes sculptées, comme des lampes de Three.js : place et portée, couleur et baisse, sans cône. Force ajustée pour éclairer la tête autant que le corps, entre un demi-mètre et cinq
        let mut n = 0; for (p, c) in l.iter().take(FEUX).filter(|f| f.0[3] > 0.01) { let k = (33 + n * 3) * 4; for j in 0..3 { self.px[k + j] = p[j] as f32; self.px[k + 4 + j] = (c[j] * p[3] * PI * AUX_TETES) as f32; } self.px[k + 3] = 7.; self.px[k + 7] = 1.; self.px[k + 11] = -2.; n += 1; } self.px[32 * 4] = n as f32;
    }
    /// ce que lisent les programmes du moteur (`P.x` dans outils/scene-test/theatre/src/programmes.wgsl)
    fn nombres(&mut self) {
        let a = self.a; let mut met = |i: usize, v: &[f64]| for (k, v) in v.iter().enumerate() { self.px[i * 4 + k] = *v as f32; }; met(0, &[10., 1.]); met(20, &self.cadre); met(21, &self.geant); met(22, &teinte(a.nuit)); for (i, c) in a.s.iter().chain(&a.eau).enumerate() { met(23 + i, &teinte(c)); } met(28, &[self.a.monde(), self.coin[0], self.coin[1], 0.]); met(29, &self.h.brume[0]); met(30, &self.h.brume[1]); met(31, &[a.etoiles, a.aurore, self.lune]); met(63, &teinte(a.terre));
        let s = &mut self.m.scenes[self.scene]; if let Some(p) = &mut s.plus { p.clone_from(&self.px); } if let Some(l) = &mut s.lieu { l.0 = self.t; }
    }
    /// l'ombre se refait une image sur deux
    pub fn ombres(&mut self) -> bool { if self.neuve > 0 { self.neuve -= 1; return true; } self.images % 2 == 0 }
    pub fn image(&self) -> Image { let pres = self.mode == Mode::Pres; let d = self.vue.d + if pres { 2.5 } else { 7. } * 0.6; Image { passes: vec![Passe { scene: self.scene, camera: self.cam, aussi: vec![], cadre: None }], net: [d, d + 14., d + 60.], flou: if pres { 4. } else { 3. }, eclat: 0.68, sat: self.a.sat * 0.95, ombre: teinte(self.a.ombre), expo: self.a.expo, temps: self.t } }
    /// un animal seul, dans une lumière de studio : pour les images des fiches (`portraits`, main.rs). La clairière ne resservira pas
    pub fn portrait(&mut self, nom: Nom) -> (N, Image) {
        let mut b = if let Some(b) = self.betes.remove(nom) { b } else { self.geants.get_mut(nom).unwrap().bete.take().unwrap() }; b.porteur = false; b.geste = Geste::Repos; b.clin = 9.; self.m[self.lant[0]].vu = false; let o = &mut self.m[b.g]; o.p = V(0., 0., 0.); o.r = V(0., 0., 0.); o.taille(b.taille); for k in 0..40 { b.pose(&mut self.m, 0.03, k as f64 * 0.03); }
        let o = &mut self.m[self.lum]; o.p = V(-4., 7., 5.) * 3.; let l = o.lampe.as_mut().unwrap(); l.couleur = teinte("#fff0d8"); l.force = 3.; let l = self.m[self.hemi].lampe.as_mut().unwrap(); l.couleur = teinte("#eef0ff"); l.sol = teinte("#c8a0c0"); l.force = 1.35; for n in self.m[self.racine].enfants.clone() { if n != self.lum && n != self.hemi { self.m[n].vu = false; } }
        for i in 2..11 { for j in 0..4 { self.px[i * 4 + j] = 0.; } } self.px[32 * 4] = 0.; let s = &mut self.m.scenes[self.scene]; s.brume = None; s.plus = Some(self.px.clone()); s.force = 0.5; s.lieu = Some((0., releve::Lieu { haut: Some(teinte("#eef0ff")), bas: Some(teinte("#ffe8d8")), sol: Some(teinte("#fff0d8")), astre: Some([-0.42, 0.74, 0.53]) })); s.air = None; self.val.fill(1.); self.montrer_vu(); self.px[20 * 4 + 2] = 0.; self.px[20 * 4 + 3] = 0.; self.px[20 * 4] = 0.; self.px[20 * 4 + 1] = 0.; self.m.scenes[self.scene].plus = Some(self.px.clone());
        let (az, el) = (0.42, 0.3); let v = V(0., 0.57, 0.); let mut c = self.cam; c.fov = 24.; c.aspect = 1.; c.decale = [0.; 2]; c.p = v + V(sin(az) * cos(el), sin(el), cos(az) * cos(el)) * (0.43 * 1.12 / libm::tan(PI / 15.)); c.vers(v); self.m.donner(b.g, self.racine); self.m[b.g].vu = true; (b.g, Image { passes: vec![Passe { scene: self.scene, camera: c, aussi: vec![], cadre: None }], net: [60., 80., 120.], flou: 0., eclat: 0., sat: 1.05, ombre: teinte("#5a4a7a"), expo: 1., temps: 0. })
    }
}
