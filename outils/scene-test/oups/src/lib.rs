//! Oups : servir sans rien faire tomber. Les règles sont dans `plateau.rs` et `salle.rs` ; ici, ce qu'on voit. Le décor vient du relevé (`games/oups/rust/`), dessiné par `vivant`. Textes et sons sont à la page.
pub mod lieux; pub mod objets; pub mod peuple; pub mod plateau; pub mod salle; pub mod serveur; #[cfg(target_arch = "wasm32")] pub mod web;
use libm::{atan2, cos, exp, hypot, sin}; use lieux::Lieux; use objets::*; use peuple::Peuple; use plateau::*; use salle::*; use serveur::*; use std::{collections::HashMap, f64::consts::PI}; use vivant::*;
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Ecran { Accueil, Jeu, Pause, Meurt, Fin }
/// les touches : gauche, droite, haut, bas, lever
pub const GAUCHE: u32 = 1; pub const DROITE: u32 = 2; pub const HAUT: u32 = 4; pub const BAS: u32 = 8; pub const LEVER: u32 = 16;
const COUL: [&[&str]; 3] = [&["#ff8b2e", "#ffb35c", "#fff3dc"], &["#ffc3d5", "#fff6ee", "#ee2f46"], &["#ff4a58", "#ff7f86", "#33202c", "#7fd05f"]]; const MIETTES: usize = 90; const TROIS: [Mets; 3] = METS;
#[derive(Clone, Copy)] struct Miette { p: V, v: V, t: f64, s: f64, c: [f64; 3] }
/// ce qui quitte le plateau : vers une table, ou par terre
enum Vol { Table { m: Assiette, de: V, a: V, t: f64, pose: bool, fin: f64 }, Chute { m: Assiette, v: V, rx: f64, rz: f64 }, Sol { n: N, flaque: N, t: f64 } }
struct Reve { g: N, plats: [N; 3], qui: Option<u32>, e: f64 }
pub struct Oups { m: Monde, scene: usize, racine: N, lieux: Lieux, peuple: Peuple, mob: Mobilier, obst: Obstacles, alertes: Vec<N>, rond: N, plateau: N, grains: N, miettes: Vec<Miette>, reves: Vec<Reve>, serveur: Serveur, plats: HashMap<u32, Assiette>, vaisselle: Vaisselle, volent: Vec<Vol>, pub g: Service, pub ecran: Ecran, depart: usize, ambiant: usize, joues: usize, t: f64, fin: f64, reste: f64, cap: f64, pas: f64, cx: f64, cz: f64, secoue: f64, patine: f64, danger: f64, cam: Camera, vu: V, tangage: f64, fleche: Option<f64>, fenetre: (f64, f64), manche: (f64, f64), dits: HashMap<&'static str, f64>, faits: Faits, de: De, /// adresse du robot, s'il joue
    auto: Option<f64>, pub images: u32 }
fn poli(m: &Monde, n: N) -> V { V(m[n].monde[12], m[n].monde[13], m[n].monde[14]) }
pub fn ouvrir(fichier: &[u8], graine: u64, leger: bool, aspect: f64) -> Result<Oups, String> {
    let mut m = Monde::ouvrir(fichier)?; let mut de = De::nouveau(graine); let scene = m.scene("lieu"); let racine = m.scenes[scene].racine; let lieux = Lieux::nouveau(&mut m); let peuple = Peuple::nouveau(&mut m, racine, leger, graine ^ 77); let mob = Mobilier::nouveau(&mut m); let reves = (0..).map_while(|i| Some(Reve { g: m.cherche(&format!("reves.{i}.g"))?, plats: TROIS.map(|k| m.n(&format!("reves.{i}.{}", k.sorte().nom))), qui: None, e: 0. })).collect(); let depart = (de.un() * 3.) as usize; for n in SERVEURS { let n = m.n(&format!("serveurs.{n}.g")); m[n].vu = false; } let qui = (de.un() * 6.) as usize; let t = de.entre(0., 9.); let serveur = Serveur::nouveau(&mut m, qui, t); let grains = m.n("grains"); for i in 0..MIETTES { m.maille(grains).poser(i, &composer(V(0., 0., 0.), [0., 0., 0., 1.], V(0., 0., 0.))); }
    let mut cam = m.camera("cam"); cam.aspect = aspect; let mut o = Oups { scene, racine, lieux, peuple, mob, obst: Obstacles::nouveau(), alertes: m.liste("alertes"), rond: m.n("rond"), plateau: m.n("plateau"), grains, miettes: vec![], reves, serveur, plats: HashMap::new(), vaisselle: Vaisselle::default(), volent: vec![], g: Service::nouveau(depart, graine), ecran: Ecran::Accueil, depart, ambiant: depart, joues: 0, t: 0., fin: 0., reste: 0., cap: PI, pas: 0., cx: 0., cz: 0., secoue: 0., patine: 0., danger: 0., cam, vu: V(0., 0., 0.), tangage: 0., fleche: None, fenetre: if aspect < 1. { (390., 844.) } else { (1280., 800.) }, manche: (0., 0.), dits: HashMap::new(), faits: Faits::default(), de, auto: None, images: 0, m };
    // trois plats de chaque sorte attendent déjà : rien ne se prépare en pleine partie
    for k in TROIS { let l: Vec<Assiette> = (0..5).map(|_| Assiette::nouvelle(&mut o.m, k, o.racine)).collect(); for a in l { o.vaisselle.rendre(&mut o.m, a); } } o.accueil(); o.dessine(0.); o.faits.json(); Ok(o)
}
impl Oups {
    fn plat(&mut self, id: u32, k: Mets, arrive: f64, de: Option<V>) { let mut a = self.vaisselle.prendre(&mut self.m, k, self.plateau); a.arrive = arrive; a.de = de; self.plats.insert(id, a); }
    fn accueil(&mut self) { self.reset(); self.ecran = Ecran::Accueil; self.g.p.charger(&[Mets::Gateau, Mets::Soupe], 1.); for p in self.g.p.plats.clone() { self.plat(p.id, p.k, 1., None); } }
    fn reset(&mut self) {
        self.obst.vider(&mut self.m); self.peuple.vider(&mut self.m); for (_, a) in std::mem::take(&mut self.plats) { self.vaisselle.rendre(&mut self.m, a); } for v in std::mem::take(&mut self.volent) { self.ranger(v); } self.miettes.clear(); for r in &mut self.reves { r.qui = None; r.e = 0.; self.m[r.g].vu = false; } self.g = Service::nouveau(self.depart, (self.de.un() * 1e12) as u64); self.lieux.partir(&mut self.m, self.depart); self.ambiant = self.depart; self.fin = 0.; self.reste = 0.; self.cap = PI; self.cx = 0.; self.cz = 0.; self.serveur.hum = Hum::Attend;
    }
    fn ranger(&mut self, v: Vol) { match v { Vol::Table { m, .. } | Vol::Chute { m, .. } => self.vaisselle.rendre(&mut self.m, m), Vol::Sol { n, .. } => self.m.oter(n) } }
    /// un nouveau serveur à chaque partie, jamais deux fois le même de suite
    pub fn habiller(&mut self, nom: Option<usize>) { let a = self.serveur.nom; let n = nom.unwrap_or_else(|| (a + 1 + (self.de.un() * 5.) as usize) % 6); self.m[self.serveur.g].vu = false; let t = self.de.entre(0., 9.); self.serveur = Serveur::nouveau(&mut self.m, n, t); }
    /// on rejoue là où l'on était arrivé
    pub fn commencer(&mut self) { if self.joues > 0 { self.depart = self.lieux.ici(); self.habiller(None); } self.joues += 1; self.reset(); self.ecran = Ecran::Jeu; }
    pub fn pause(&mut self, oui: bool) { match (oui, self.ecran) { (true, Ecran::Jeu) => self.ecran = Ecran::Pause, (false, Ecran::Pause) => self.ecran = Ecran::Jeu, _ => {} } }
    /// le pouce, de -1 à 1
    pub fn manche(&mut self, x: f64, y: f64) { self.manche = (x, y); } pub fn fenetre(&mut self, l: f64, h: f64) { if l > 0. && h > 0. { self.fenetre = (l, h); } }
    /// le jeu joue seul, avec cette adresse (0 à 1) ; un nombre négatif rend la main
    pub fn robot(&mut self, a: f64) { self.auto = (a >= 0.).then_some(a); }
    /// 0 terrasse, 1 bateau, 2 neige ; m : départ à m mètres du début (les passages sont vers 210)
    pub fn lieu(&mut self, i: usize, m: f64) { self.depart = i.min(2); self.joues = 0; self.commencer(); if m > 0. { self.g.sauter(m); self.cz = -m; for (_, a) in std::mem::take(&mut self.plats) { self.vaisselle.rendre(&mut self.m, a); } self.raconter(); } }
    fn pop(&mut self, nom: &str, n: &[f64], p: V) { let v = self.cam.projeter(p); let mut l = n.to_vec(); l.extend([v.0, v.1]); self.faits.dire(nom, &l); }
    /// un bruit pas trop souvent
    fn joue(&mut self, nom: &'static str, ecart: f64) -> bool { if self.dits.get(nom).is_some_and(|t| self.t - t < ecart) { return false; } self.dits.insert(nom, self.t); true }
    fn jaillir(&mut self, p: V, n: usize, l: &[&str], f: f64, vx: f64, vz: f64) { for _ in 0..n { let d = &mut self.de; let a = d.entre(0., 7.); let v = d.entre(0.4, 1.6) * f; if self.miettes.len() >= MIETTES { self.miettes.remove(0); } self.miettes.push(Miette { p, v: V(cos(a) * v + vx, d.entre(1.2, 3.) * f, sin(a) * v + vz), t: 0., s: d.entre(0.45, 1.15), c: teinte(l[(d.un() * l.len() as f64) as usize]) }); } }
    /// un plat quitte le plateau, sans bouger d'où il est
    fn lacher(&mut self, id: u32) -> Option<Assiette> { let a = self.plats.remove(&id)?; self.m.placer(a.n); let p = poli(&self.m, a.n); self.m.donner(a.n, self.racine); self.m[a.n].p = p; self.m[a.n].taille(1.); a.sans_halo(&mut self.m); Some(a) }
    /* ── Ce que racontent les règles ── */
    fn raconter(&mut self) {
        for e in std::mem::take(&mut self.g.evts) { let (gx, gz, vx, vz) = (self.g.x, self.g.z, self.g.vx, self.g.vz); let tete = V(gx, 2.7, gz); match e {
            Evt::Chute(p) => { let Some(m) = self.lacher(p.id) else { continue }; let d = if hypot(p.x, p.z) > 0.1 { (p.x, p.z) } else { (p.lx, p.lz) }; let l = { let l = hypot(d.0, d.1); if l == 0. { 1. } else { l } }; let (dx, dz) = (d.0 / l, d.1 / l); self.volent.push(Vol::Chute { m, v: V(vx * 0.6 + dx * 1.6, 2.1, vz * 0.6 + dz * 1.6), rx: dz * 5., rz: -dx * 5. }); self.serveur.hum = Hum::Surpris; self.faits.dire("glisse", &[]); }
            Evt::Servi(p, gain, c) => { let Some(m) = self.lacher(p.id) else { continue }; self.m[m.n].r = V(0., 0., 0.); let de = self.m[m.n].p; let t = c.table.map_or((c.x, c.z), |t| (t.x, t.z)); self.volent.push(Vol::Table { m, de, a: V(c.x + (t.0 - c.x) * 0.55, 0.79, c.z + (t.1 - c.z) * 0.55), t: 0., pose: false, fin: f64::MAX }); let s = self.g.serie as f64; self.pop("servi", &[s, gain], tete); self.jaillir(V(c.x, 1.2, c.z), 12, &["#ffd45e", "#ffffff", "#ff9fc0"], 0.9, 0., 0.); }
            Evt::Charge(x, z) => { let l = self.g.p.plats.clone(); for (i, p) in l.iter().enumerate() { self.plat(p.id, p.k, -(i as f64) * 0.2, Some(V(x - gx, 0.1, z - gz))); } self.faits.dire("commande", &[l.len() as f64]); } // le chef lance les plats, on ne s'arrête pas
            Evt::Rendu(p, x, z) => if let Some(m) = self.lacher(p.id) { let de = self.m[m.n].p; self.volent.push(Vol::Table { m, de, a: V(x, 1.1, z), t: 0., pose: false, fin: 1.2 }); },
            Evt::Vacille => { self.serveur.hum = Hum::Surpris; self.faits.dire("vacille", &[]); } Evt::Sauve => self.pop("sauve", &[], tete), Evt::Cloche => self.faits.dire("cloche", &[]), Evt::Relais => self.faits.dire("relais", &[]),
            Evt::Annonce(k) => { let n = match k { Genre::Leve => "leve", Genre::Ballons => "ballons", Genre::Petit => "petit", Genre::Chariot => "chariot", _ => "danse" }; if self.joue(n, 0.3) { self.faits.dire_mot("annonce", &[n], &[]); } }
            Evt::Derape(l, f) => { let g = l == 2; self.secoue = 0.03 + f * 0.05; self.patine = 1.; self.jaillir(V(gx, 0.08, gz), 10 + (f * 16.) as usize, if g { &["#ffffff", "#dff4ff", "#b8e4ff"] } else { &["#bfeaff", "#ffffff", "#7fd0ff"] }, 0.7 + f * 0.5, vx * 0.5, vz * 0.5); self.pop("derape", &[g as u8 as f64, f], tete); }
            Evt::Clapote => { self.faits.dire("clapote", &[]); self.jaillir(V(gx, 0.06, gz), 4, &["#cfeeff", "#ffffff"], 0.4, vx * 0.4, vz * 0.4); }
            Evt::Choc(id, k, vivant, v) => if self.joue("choc", 0.25) { self.secoue = (v * 0.028).min(0.12); self.obst.secouer(id, 1.); self.faits.dire("choc", &[v, (vivant && k != Genre::Chariot) as u8 as f64]); },
            Evt::Frole(id) => { self.obst.secouer(id, 0.5); if self.joue("frole", 0.3) { self.faits.dire("papier", &[]); } } Evt::Tinte(k, v) => if self.joue("tinte", 0.12) { self.faits.dire_mot("tinte", &[k.sorte().nom], &[v]); },
            Evt::Goutte(p) => if self.joue("goutte", 0.13) { self.faits.dire("goutte", &[]); let a = atan2(p.lz, p.lx); let y = self.m[self.plateau].p.1 + 0.25; self.jaillir(V(gx + p.x + cos(a) * 0.25, y, gz + p.z + sin(a) * 0.25), 3, COUL[0], 0.55, vx + cos(a), vz + sin(a)); },
            Evt::Fin => { self.fin = 0.001; self.ecran = Ecran::Meurt; self.faits.dire("mort", &[self.g.score]); }
        } }
    }
    /* ── Image par image ── */
    /// un pas des règles
    pub fn pas(&mut self, dt: f64, touches: u32) {
        if self.ecran == Ecran::Accueil { self.g.p.avance(dt, sin(self.t * 1.9) * 1.9, 0., 0.); self.g.p.dits.clear(); return; } if self.ecran != Ecran::Jeu { return; } let (x, z, l) = match self.auto { Some(a) => self.g.robot(a), None => { let (mut x, mut z) = self.manche; if hypot(x, z) < 0.12 { x = 0.; z = 0.; } let t = |b: u32| (touches & b != 0) as u8 as f64; x += t(DROITE) - t(GAUCHE); z += t(BAS) - t(HAUT); (x, z, touches & LEVER != 0) } }; self.g.avance(dt, x, z, l); self.raconter();
    }
    pub fn suite(&mut self, dt: f64) { if self.fin > 0. { self.fin += dt; if self.fin > 1.9 && self.ecran == Ecran::Meurt { self.fin = 0.; self.ecran = Ecran::Fin; self.faits.dire("bilan", &[self.g.score, self.g.servis as f64]); } } self.dessine(dt); }
    fn servir(&mut self, dt: f64) { // les plats se posent en rebondissant
        let t = self.t; let m = &mut self.m; for p in &self.g.p.plats { let Some(a) = self.plats.get_mut(&p.id) else { continue }; let (mut ox, mut oz) = (0., 0.); if a.arrive < 1. { a.arrive = (a.arrive + dt * 1.9).min(1.); let q = b01(a.arrive); let u = (q / 0.7).min(1.); let y = if q < 0.7 { sin(u * PI) * 1.1 + 0.3 * (1. - u) } else { 0.1 * sin((q - 0.7) / 0.3 * PI) }; m[a.n].taille((q * 5.).clamp(0.001, 1.)); m[a.n].p.1 = 0.012 + y; if let Some(d) = a.de { ox = d.0 * (1. - u); oz = d.2 * (1. - u); } if q >= 0.7 && !a.pose { a.pose = true; self.faits.dire_mot("pose", &[p.k.sorte().nom], &[]); } } else { m[a.n].p.1 = 0.012 + if p.bascule > 0. { 0.02 } else { 0. }; m[a.n].taille(1.); }
            let n = { let n = hypot(p.x, p.z); if n == 0. { 1. } else { n } }; let b = b01(p.bord) * 0.5 + if p.bascule > 0. && p.k != Mets::Gateau { 0.16 + 0.1 * sin(t * 26.) } else { 0. }; let o = &mut m[a.n]; o.p.0 = p.x + ox; o.p.2 = p.z + oz; o.r = V(p.z / n * b, 0., -p.x / n * b); a.animer(m, Some(p), t, dt); }
        let mut tombes = vec![]; for v in &mut self.volent { match v {
            Vol::Table { m: a, de, a: vers, t: age, pose, fin } => { *age += dt; let q = (*age * 2.4).min(1.); let mut p = *de + (*vers - *de) * (q * q * (3. - 2. * q)); p.1 += sin(q * PI) * 0.55; m[a.n].p = p; if a.k == Mets::Soupe { a.animer(m, None, t, dt); } if q >= 1. && !*pose { *pose = true; self.faits.dire_mot("pose", &[a.k.sorte().nom], &[]); } if *age > *fin { m[a.n].vu = false; } }
            Vol::Chute { m: a, v, rx, rz } => { v.1 -= 9. * dt; let o = &mut m[a.n]; o.p += *v * dt; o.r.0 += *rx * dt; o.r.2 += *rz * dt; if o.p.1 < 0.12 { tombes.push(a.k); } } Vol::Sol { flaque, t: age, .. } => { *age += dt; let q = 1. - (*age * 4.).min(1.); let s = 0.3 + 0.7 * (1. - q * q * q); m[*flaque].taille(s); }
        } }
        for k in tombes { let Some(i) = self.volent.iter().position(|v| matches!(v, Vol::Chute { m, .. } if m.k == k && self.m[m.n].p.1 < 0.12)) else { continue }; let Vol::Chute { m: a, .. } = self.volent.remove(i) else { continue }; let p = self.m[a.n].p; let p = V(borne(p.0, -2.9, 2.9), 0., p.2); self.vaisselle.rendre(&mut self.m, a); let nom = k.sorte().nom; let (g, f) = (self.m.n(&format!("renverse.{nom}.g")), self.m.n(&format!("renverse.{nom}.flaque"))); let (n, c) = self.m.cloner(g, self.racine); self.m[n].vu = true; self.m[n].p = p; let flaque = c[&f]; self.m[flaque].r.1 = self.de.entre(0., 6.); self.m[flaque].taille(0.3); self.volent.push(Vol::Sol { n, flaque, t: 0. }); self.secoue = 0.1; self.pop("oups", &[k as usize as f64], V(p.0, 0.9, p.2)); self.jaillir(V(p.0, 0.2, p.2), 22, COUL[k as usize], 1.15, 0., 0.); }
        let z = self.g.z + 11.; let mut i = 0; while i < self.volent.len() { let n = match &self.volent[i] { Vol::Table { m, .. } | Vol::Chute { m, .. } => m.n, Vol::Sol { n, .. } => *n }; if self.m[n].p.2 > z { let v = self.volent.remove(i); self.ranger(v); } else { i += 1; } }
    }
    fn emietter(&mut self, dt: f64) { for g in &mut self.miettes { g.t += dt; g.v.1 -= 9. * dt; g.p += g.v * dt; if g.p.1 < 0.03 { g.p.1 = 0.03; g.v = V(g.v.0 * 0.6, g.v.1 * -0.3, g.v.2 * 0.6); } } self.miettes.retain(|g| g.t <= 1.6); let l = self.m.maille(self.grains); l.nombre = self.miettes.len(); for (i, g) in self.miettes.iter().enumerate() { let s = g.s * b01((1.6 - g.t) * 3.); l.poser(i, &composer(g.p, [0., 0., 0., 1.], V(s, s, s))); l.teindre(i, g.c); } self.m[self.grains].vu = !self.miettes.is_empty(); }
    /// rêves des clients : le prochain d'abord, les suivants plus petits ; ils grandissent doucement en approchant
    fn rever(&mut self, but: Option<u32>, dt: f64) {
        let (t, gz, gn) = (self.t, self.g.z, self.g.n); let mut l: Vec<&Convive> = self.g.gens.iter().filter(|g| g.etat == Etat::Attend && g.z > gz - 48. && g.z < gz + 5.).collect(); l.sort_by(|a, b| b.z.total_cmp(&a.z)); l.truncate(self.reves.len()); let m = &mut self.m;
        for r in &mut self.reves { if r.qui.is_some_and(|q| !l.iter().any(|g| g.id == q)) { r.e -= r.e * amorti(dt, 9.); if r.e < 0.03 { r.qui = None; m[r.g].vu = false; } else { m[r.g].taille(r.e); } } }
        for g in l { let i = match self.reves.iter().position(|r| r.qui == Some(g.id)) { Some(i) => i, None => { let Some(i) = self.reves.iter().position(|r| r.qui.is_none()) else { continue }; let r = &mut self.reves[i]; r.qui = Some(g.id); r.e = 0.; m[r.g].vu = true; for (k, p) in r.plats.iter().enumerate() { m[*p].vu = k == g.plat as usize; } i } }; let r = &mut self.reves[i]; let vise = but == Some(g.id); let f = b01((46. - (gz - g.z)) / 14.) * if vise { 1.32 } else if g.n > gn { 0.8 } else { 1. }; r.e += (f - r.e) * amorti(dt, 5.); m[r.g].taille(r.e.max(0.001)); m[r.g].p = V(g.x - g.x.signum() * 0.1, 2.42 + (g.t - 1.) * 0.8 + sin(t * 2. + g.ph) * 0.05 + if vise { sin(t * 3.4).abs() * 0.1 } else { 0. }, g.z); m[r.plats[g.plat as usize]].r.1 = t * 0.7; }
    }
    fn filmer(&mut self, dt: f64) {
        let t = self.t; let debout = self.cam.aspect < 1.; let g = &self.g; self.cx += (g.x - self.cx) * amorti(dt, 5.); self.cz += (g.z + g.vz * 0.22 - self.cz) * amorti(dt, 6.); self.secoue *= exp(-dt * 7.); let sx = sin(t * 60.) * self.secoue; self.tangage = sin(t * 0.7) * 0.011 * self.lieux.nuit; let c = &mut self.cam; let d = |a: f64, b: f64| if debout { a } else { b }; let e = d(0., -1.15);
        match self.ecran {
            Ecran::Accueil => { c.fov = d(44., 34.); c.p = V(g.x + e + sin(t * 0.3) * 0.12, 1.75, g.z + d(5.6, 5.)); self.vu = V(g.x + e, d(0.72, 1.12), g.z); }
            Ecran::Fin | Ecran::Meurt if self.ecran == Ecran::Fin || self.fin > 0.7 => { let k = amorti(dt, 2.5); let e = d(0., -1.3); c.fov += (d(46., 38.) - c.fov) * k; c.p += (V(g.x + e, 2.1, g.z + 5.4) - c.p) * k; self.vu += (V(g.x + e, d(0.55, 1.), g.z) - self.vu) * k; }
            _ => { c.fov = d(58., 43.); c.p = V(self.cx * d(0.86, 0.72) + sx, d(6., 4.35), self.cz + d(6.7, 6.1)); self.vu = V(self.cx * d(0.9, 0.78) + sx, d(0.7, 0.9), self.cz - d(3.7, 3.2)); }
        } c.q = regarder(c.p, self.vu, V(self.tangage, 1., 0.));
    }
    fn dessine(&mut self, dt: f64) {
        self.t += dt; let t = self.t; self.lieux.heure(&mut self.m, t); let joue = matches!(self.ecran, Ecran::Jeu | Ecran::Pause); let fiche = self.ecran == Ecran::Accueil; let g = &self.g; let v = hypot(g.vx, g.vz);
        if fiche { self.cap += (0.32 - self.cap) * amorti(dt, 4.); } else if !joue { self.cap += tournant(0.25 - self.cap) * amorti(dt, 3.); } else if v > 0.4 { self.cap += tournant(atan2(g.vx, g.vz) - self.cap) * amorti(dt, 9.); }
        // en glissade, il patine : les pieds s'emballent, le corps tourne et se balance
        self.patine = if g.derape > 0. && joue { g.force * (0.35 + 0.65 * g.derape / g.duree) } else { self.patine * exp(-dt * 9.) }; let tourne = if g.duree > 0. { (g.duree - g.derape) * 6. } else { 0. }; self.pas += (v * 4.6 + self.patine * 22.) * dt; let d = (v / 2. + self.patine).min(1.); let danger = g.p.danger(); self.danger = if joue { danger } else { 0. }; let chute = self.volent.iter().any(|v| matches!(v, Vol::Chute { .. })); let s = &mut self.serveur;
        if joue { s.hum = if chute || danger > 0.3 || self.patine > 0.2 { Hum::Surpris } else if g.serie > 1 && g.p.plats.is_empty() { Hum::Content } else { Hum::Attend }; } else if self.ecran == Ecran::Fin { s.hum = if g.score > 0. { Hum::Content } else { Hum::Attend }; } s.regard = V(sin(t * 0.8) * 0.4, 1.7 + danger * 2.2, 1.); let m = &mut self.m; s.vivre(m, &mut self.de, dt);
        let (pas, pat) = (self.pas, self.patine); let x = |a: f64| V(a, 0., 0.); let q = euler(V(0., self.cap + g.sens * sin(tourne) * pat * 0.85, 0.), *b"XYZ"); let q = qmul(qmul(q, euler(x(d * 0.09), *b"XYZ")), euler(V(0., 0., sin(pas) * 0.1 * d * (1. - pat * 0.6) + g.sens * cos(tourne) * pat * 0.3), *b"XYZ")); let y = 0.46 + sin(pas).abs() * 0.035 * d; m[s.g].p = V(g.x, y, g.z); m[s.g].q = Some(q); for (i, p) in s.pieds.iter().enumerate() { let a = pas + i as f64 * PI; m[*p].p.1 = -1.72 + sin(a).max(0.) * 0.5 * d; m[*p].p.2 = 0.1 + cos(a) * 0.5 * d; } m[s.queue].r = V(0., sin(t * 3.2) * 0.22 + sin(pas) * 0.25 * d, 0.);
        let yp = 1.2 + g.haut * 0.8 + sin(pas).abs() * 0.03 * d + if fiche { sin(t * 2.2) * 0.008 } else { 0. }; m[self.plateau].p = V(g.x, yp, g.z); m[self.plateau].r = V(g.p.iz * 1.4, 0., -g.p.ix * 1.4); for b in &s.bras { m[*b].e.1 = (yp - 0.02 - y - 0.1 * TAILLE) / (2.86 * TAILLE); }
        self.servir(dt); self.emietter(dt); self.obst.vivre(&mut self.m, self.racine, &self.g, &self.mob, matches!(self.ecran, Ecran::Fin | Ecran::Meurt), t, dt); let c = self.g.cible(); self.rever(c.and_then(|c| c.client), dt); alerter(&mut self.m, &self.alertes, &self.g, t);
        if self.ecran == Ecran::Jeu && self.lieux.ici() != self.ambiant { self.ambiant = self.lieux.ici(); self.faits.dire("lieu", &[self.ambiant as f64]); }
        // but : un rond de lumière au sol, une flèche s'il est hors de l'écran
        self.m[self.rond].vu = c.is_some() && joue; self.fleche = None; if let Some(c) = c { let e = 1. + sin(t * 4.5) * 0.045; let r = &mut self.m[self.rond]; r.p = V(c.x, 0., c.z); r.e = V(e, 1., e); if joue { let v = self.cam.projeter(V(c.x, 0., c.z)); let (l, h) = self.fenetre; let (px, py) = ((v.0 + 1.) / 2. * l, (1. - v.1) / 2. * h); if v.2 >= 1. || px < 30. || px > l - 30. || py > h - 20. || py < 40. { self.fleche = Some(atan2(c.x - self.g.x, -(c.z - self.g.z))); } } }
        self.filmer(dt); let o = self.cam.p; self.lieux.suivre(&mut self.m, self.scene, self.g.x, self.g.z, o, t); self.mob.nuit(&mut self.m, self.lieux.nuit); self.peuple.vivre(&mut self.m, self.racine, &self.g, dt, t, self.danger, o); self.images += 1;
    }
}
impl Regles for Oups {
    fn avancer(&mut self, dt: f64, touches: u32, aspect: f64) { self.cam.aspect = aspect; if self.ecran == Ecran::Pause { return; } self.reste += dt.min(0.05); for _ in 0..6 { if self.reste < 1. / 120. { break; } self.reste -= 1. / 120.; self.pas(1. / 120., touches); } self.suite(dt); }
    fn monde(&mut self) -> &mut Monde { &mut self.m }
    fn image(&self) -> Image { let joue = matches!(self.ecran, Ecran::Jeu | Ecran::Pause); let d = (self.cam.p - self.vu).long(); let l = &self.lieux; let mut i = Image::simple(self.scene, self.cam, [d + if joue { 15. } else { 3. }, d + 40., d + 150.], if self.ecran == Ecran::Jeu { 2.4 } else { 3.4 }, l.eclat * 0.8, l.sat * 0.95, 1.02); i.ombre = l.ombre; i.a(self.t) }
    fn faits(&mut self) -> String { self.faits.json() }
    /// points, plats tombés, plats servis, pourboire, lieu, danger, flèche (0 ou 1), son angle, tournée, x, z, plats sauvés, serveur
    fn tableau(&self) -> Vec<f64> { let g = &self.g; vec![g.score, g.oups as f64, g.servis as f64, g.pourboire, self.lieux.ici() as f64, self.danger, self.fleche.is_some() as u8 as f64, self.fleche.unwrap_or(0.), g.n as f64, g.x, g.z, g.sauves as f64, self.serveur.nom as f64] }
}
#[cfg(test)] mod essais {
    use super::*;
    const F: [&[u8]; 2] = [include_bytes!("../../../../games/oups/rust/complet.bin"), include_bytes!("../../../../games/oups/rust/leger.bin")];
    fn partie(graine: u64, adresse: f64, secondes: usize) -> Service { let mut p = Service::nouveau(graine as usize % 3, graine); for _ in 0..secondes * 120 { if p.fini { break; } let (x, z, l) = p.robot(adresse); p.avance(1. / 120., x, z, l); p.evts.clear(); } p }
    /// les parties que joue le robot sont, au point près, celles des règles d'origine en JavaScript
    #[test] fn memes_parties() { let l: Vec<f64> = (1..=2).map(|g| partie(g, 1., 40).score).collect(); assert_eq!(l[1], 56.); let (mut s, mut v) = (0., 0); for g in 1..=12 { let p = partie(g, 0., 240); s += p.score; v += p.servis; } assert_eq!((s, v), (4320., 220)); }
    /// un joueur habile va loin, un maladroit perd, et on ne reste coincé nulle part
    #[test] fn robots() { for g in 20..26 { let h = partie(g, 0.5, 120); assert!(h.servis > 8, "graine {g} : {} plats", h.servis); let m = partie(g, 0.9, 120); assert!(m.z < -80., "graine {g} : coincé à {} m", -m.z); } }
    /// dans chaque lieu, debout ou couché, tout ce que le jeu nomme est dans le relevé, et rien ne s'accumule
    #[test] fn joue_partout() {
        for (f, leger, aspect) in [(F[0], false, 1.6), (F[1], true, 0.46)] { let mut o = ouvrir(f, 5, leger, aspect).unwrap(); for l in 0..3 { for m in [0., 185.] { o.lieu(l, m); o.auto = Some(0.6); for _ in 0..60 * 20 { o.avancer(1. / 60., 0, aspect); } let p = o.cam; assert!([p.p.0, p.p.1, p.p.2, p.q[0]].iter().all(|v| v.is_finite())); } }
            let n = o.m.descendants(o.racine).len(); for _ in 0..3 { o.commencer(); for _ in 0..60 * 20 { o.avancer(1. / 60., 0, aspect); } } let k = o.m.descendants(o.racine).len(); assert!(k < n + n / 4 + 400, "{n} objets, puis {k}"); assert!(!o.faits.json().is_empty()); }
    }
    /// une partie se finit, et l'écran de fin arrive
    #[test] fn finit() { let mut o = ouvrir(F[1], 3, true, 0.46).unwrap(); o.commencer(); o.auto = Some(0.); let mut n = 0; while o.ecran != Ecran::Fin && n < 60 * 400 { o.avancer(1. / 60., 0, 0.46); n += 1; } assert_eq!(o.ecran, Ecran::Fin); assert_eq!(o.g.oups, OUPS); o.commencer(); assert_eq!(o.ecran, Ecran::Jeu); }
}
