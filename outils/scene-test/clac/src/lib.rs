//! Clac : des cartes posées sur une table deviennent des figurines qui se chamaillent toutes seules. Ici, le déroulement ; les règles sont dans `regles.rs`, ce qu'on voit dans `table.rs`. Le décor vient du relevé (`games/clac/rust/`), dessiné par `vivant`. Textes, fiches, sons et sauvegardes sont à la page.
pub mod cartes; pub mod dorees; pub mod effets; pub mod figurine; pub mod regles; pub mod table; #[cfg(target_arch = "wasm32")] pub mod web;
use cartes::*; use effets::{JET, Jet}; use libm::sin; use regles::*; use serde_json::json; use table::*; use vivant::*;
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Ecran { Accueil, Choix, Jeu, Pause, Fin }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Phase { Vitrine, Rideau, Mise, Suspens, Combat, Bilan, Fin }
/// jamais au milieu, sur l'accueil : ils cacheraient le joueur
const GRANDS: [&str; 7] = ["girafe", "flamant", "elephant", "cerf", "vache", "ours", "kangourou"];
pub struct Partie { pub t: Plateau, pub j: Option<Match>, pub c: Option<Combat>, pub ecran: Ecran, pub ph: Phase, tp: f64, reste: f64, doux: f64, pub vite: bool, depots: Vec<(f64, regles::Pose)>, faits: Faits, qui: usize, dorees: [usize; 24], pub auto: bool, pub sort: Sort, pub cam: Option<[f64; 7]> }
pub fn table_nom(t: Table) -> &'static str { use Table::*; match t { Rien => "", Miettes => "miettes", Noisettes => "noisettes", Manege => "manege", Confiture => "confiture", Glace => "glace", Cachette => "cachette", Dodo => "dodo", Piment => "piment", Filou => "filou" } }
fn nu(et: usize, or: usize, vol: Option<f64>) -> table::Pose { table::Pose { et, or, cache: false, vol } }
pub fn ouvrir(fichier: &[u8], graine: u64, leger: bool, aspect: f64) -> Result<Partie, String> { let mut p = Partie { t: Plateau::ouvrir(fichier, graine, leger, aspect)?, j: None, c: None, ecran: Ecran::Accueil, ph: Phase::Vitrine, tp: 0., reste: 0., doux: 0., vite: false, depots: vec![], faits: Faits::default(), qui: 0, dorees: [0; 24], auto: false, sort: Sort::nouveau(graine as u32 | 1), cam: None }; let j = p.t.premier(); p.accueil(j, &DEPART, [0; 24], false); Ok(p) }
impl Partie {
    fn phase(&mut self, p: Phase) { self.ph = p; self.tp = 0.; }
    /* ── Ce que la page demande ── */
    /// la table du joueur `j`, avec quelques figurines pour donner envie
    pub fn accueil(&mut self, j: usize, paquet: &[usize], dorees: [usize; 24], saut: bool) {
        self.nue(j, Coupe::Non); let q = &JOUEURS[j]; self.t.surprise(if q.table == Table::Filou { Table::Rien } else { q.table }, &[0, 5]); let v = |d: f64| saut.then_some(d); for (i, c) in paquet.iter().take(3).enumerate() { self.t.poser(0, i, *c, nu(1, dorees[*c], v(0.1 + i as f64 * 0.12))); } let mut l = q.paquet[..3].to_vec(); l.sort_by_key(|c| GRANDS.contains(&CARTES[*c].id)); for (i, c) in [l[1], l[0], l[2]].into_iter().enumerate() { self.t.poser(1, i, c, nu(1, 0, v(0.2 + i as f64 * 0.12))); }
    }
    /// la même table sans figurine : la page de la coupe, la carte à dorer
    pub fn nue(&mut self, j: usize, c: Coupe) { self.ecran = Ecran::Accueil; self.phase(Phase::Vitrine); self.j = None; self.c = None; self.depots.clear(); self.t.vider(); self.t.surprise(Table::Rien, &[]); self.t.aide = false; self.t.survol = None; self.t.vise = false; self.qui = j; self.t.aller(j); self.t.coupe(c); self.t.neuve(); if c == Coupe::Grande { self.t.humeur(Mine::Bonjour, 1.6); } }
    pub fn commencer(&mut self, j: usize, paquet: &[usize], dorees: [usize; 24], muscle: f64, graine: u32, coupe: bool) { self.ecran = Ecran::Jeu; self.t.vider(); self.qui = j; self.t.aller(j); self.t.coupe(if coupe { Coupe::Petite } else { Coupe::Non }); self.t.humeur(Mine::Bonjour, 1.4); self.dorees = dorees; let q = &JOUEURS[j]; self.j = Some(Match::nouveau(paquet, &q.paquet, q.ruse, muscle, graine, q.table, dorees)); self.manche(); }
    fn manche(&mut self) { let Some(j) = &mut self.j else { return }; let l = j.ouvrir(); self.c = None; self.t.ranger(&j.eq); self.vite = false; self.t.surprise(j.surprise, &j.gel); self.t.aide = false; let neuve = j.surprise != Table::Rien && (j.manche == 1 || j.table == Table::Filou); self.depots = l.into_iter().enumerate().map(|(i, p)| (if neuve { 1.1 } else { 0.55 } + i as f64 * 0.6, p)).collect(); self.phase(Phase::Mise); self.faits.dire("manche", &[neuve as i32 as f64]); }
    pub fn prendre(&mut self, i: usize, ou: Option<usize>) -> bool {
        if self.ecran != Ecran::Jeu || self.ph != Phase::Mise { return false; } let Some(p) = self.j.as_mut().and_then(|j| j.prendre(i, ou)) else { return false }; let or = self.dorees[p.id]; if p.etoile { let et = self.j.as_ref().unwrap().eq[0][p.ou].unwrap().et; if let Some(u) = self.t.en(0, p.ou) { self.t.etoile(u, et); } self.t.humeur(Mine::Suspens, 0.8); } else { self.t.poser(0, p.ou, p.id, nu(1, or, Some(0.))); } self.faits.dire("prise", &[i as f64, p.etoile as i32 as f64]); true
    }
    pub fn relancer(&mut self) -> bool { self.ph == Phase::Mise && self.j.as_mut().is_some_and(|j| j.relancer()) }
    pub fn echanger(&mut self, a: usize, b: usize) -> bool { if self.ph != Phase::Mise { return false; } let Some(j) = &mut self.j else { return false }; let ok = j.echanger(a, b); self.t.ranger(&j.eq); ok }
    /// chacun revient à sa place : on a lâché une figurine
    pub fn ranger(&mut self) { if let Some(j) = &self.j && self.ph == Phase::Mise { self.t.ranger(&j.eq); } for u in &mut self.t.unites { u.tenu = false; } }
    pub fn tenir(&mut self, ou: usize, oui: bool) { if let Some(u) = self.t.en(0, ou) { self.t.unites[u].tenu = oui; } }
    /// la figurine tenue flotte au-dessus d'une autre place
    pub fn promener(&mut self, ou: usize, vers: usize) { if let Some(u) = self.t.en(0, ou) { self.t.promener(u, vers); } }
    pub fn partir(&mut self) -> bool { let Some(j) = &mut self.j else { return false }; if self.ph != Phase::Mise || j.reste() > 0 || !self.depots.is_empty() || self.t.unites.iter().any(|u| u.vol < 1.) { return false; } self.c = Some(j.combat(None)); self.t.combat = true; self.t.reveler(); for u in &mut self.t.unites { u.tenu = false; } self.t.survol = None; self.t.vise = false; self.phase(Phase::Suspens); self.reste = 0.; self.t.humeur(Mine::Suspens, 2.); self.faits.dire("depart", &[]); true }
    pub fn aidable(&self) -> bool { self.ecran == Ecran::Jeu && self.ph == Phase::Combat && self.c.as_ref().is_some_and(|c| !c.fini && c.pouce[0] > 0) }
    /// le coup de pouce : une fois par manche, un ami touché du doigt lance son pouvoir tout de suite
    pub fn donner(&mut self, id: usize) -> bool { if !self.aidable() { return false; } let c = self.c.as_mut().unwrap(); let Some(n) = c.u.iter().position(|u| u.i == 0 && u.id == id) else { return false }; if !c.donner(n) { return false; } self.t.survol = None; self.t.aide = false; self.doux = 0.55; self.t.humeur(Mine::Suspens, 0.8); true }
    /// choisit et place les cartes
    pub fn robot(&mut self) { while let Some(j) = &self.j { if j.reste() == 0 { break; } let id = conseil(&j.eq[0], &j.main, 1., &mut self.sort); let Some(i) = j.main.iter().position(|c| c.is_some() && *c == id) else { break }; if !self.prendre(i, None) { break; } } if let Some(j) = &mut self.j { if j.surprise != Table::Confiture { regles::ranger(&mut j.eq[0]); } self.t.ranger(&j.eq); } }
    /// la pluie d'étoiles d'une coupe gagnée (0), d'une carte dorée (1)
    pub fn feter(&mut self, k: usize) { let (n, p, o) = if k == 0 { (70, V(0., HAUT + 1.6, -1.), Jet { c: &["#ffd23a", "#fff3b0", "#ff7f9c", "#6fd0ff"], f: 1., h: 4., v: 3., g: 4., vie: 2., ..JET }) } else { (60, V(0., HAUT + 1.2, 0.), Jet { c: &["#ffd23a", "#fff3b0"], f: 2., h: 4., v: 2.4, g: 4., vie: 1.8, t: 0.24, ..JET }) }; let t = &mut self.t; t.fx.jette(&mut t.m, &mut t.de, n, p, o); }
    /* ── Le temps qui passe ── */
    fn deposer(&mut self) {
        let mut fini = false; while let Some((at, p)) = self.depots.first().copied() { if self.tp < at { break; } self.depots.remove(0); let Some(j) = &self.j else { break }; self.t.humeur(Mine::Pose, 0.5); if let Some(u) = self.t.trouve((1, p.id)) { let et = (self.t.unites[u].et + 1).min(ETOILES); self.t.etoile(u, et); self.faits.dire("etoile", &[]); } else { let ou = trouver(&j.eq[1], p.id).unwrap_or(p.ou); self.t.poser(1, ou, p.id, table::Pose { et: 1, or: 0, cache: j.surprise == Table::Cachette, vol: Some(0.) }); } fini = self.depots.is_empty(); }
        if fini && let Some(j) = &self.j { for i in 0..self.t.unites.len() { let u = &self.t.unites[i]; if u.camp == 1 && let Some(o) = trouver(&j.eq[1], u.id) { self.t.installer(i, o); } } self.faits.dire("bord", &[]); }
    }
    fn jouer(&mut self, dt: f64) {
        let Some(mut c) = self.c.take() else { return }; self.reste += dt; while self.reste >= PAS && !c.fini { self.reste -= PAS; c.pas(); for e in std::mem::take(&mut c.ev) { self.t.evt(&c, &e); self.raconter(&c, &e); } }
        if c.fini { let g = c.gagnant; let j = self.j.as_mut().unwrap(); let fini = j.finir(g); self.t.aide = false; self.t.survol = None; self.phase(Phase::Bilan); self.t.humeur(if g > 0 { Mine::Joie } else { Mine::Triste }, 3.); self.faits.dire("bilan", &[g as f64, fini as i32 as f64]); } self.c = Some(c);
    }
    /// ce que la page fait entendre : le nom, qui (1 : nous), et deux détails
    fn raconter(&mut self, c: &Combat, e: &Evt) {
        let moi = |n: usize| (c.u[n].i == 0) as i32 as f64; let f = &mut self.faits; match e { Evt::Touche { v, abri, coup, .. } => f.dire("touche", &[moi(*v), *abri as i32 as f64, coup.gros as i32 as f64]), Evt::Pouvoir { u, p, .. } => f.dire_mot("pouvoir", &[&format!("{p:?}").to_lowercase()], &[moi(*u)]), Evt::Fige { v, .. } => f.dire("fige", &[moi(*v)]), Evt::Force { v } => f.dire("force", &[moi(*v)]), Evt::Releve { v } => f.dire("releve", &[moi(*v)]), Evt::Pouce { u } => f.dire("pouce", &[moi(*u)]), Evt::Signe { v } => f.dire("signe", &[moi(*v)]), Evt::Dore { v } => f.dire("dore", &[moi(*v)]), Evt::Miettes => f.dire("miettes", &[]), Evt::Noisette { v, .. } => f.dire("noisette", &[moi(*v)]), Evt::Piment => f.dire("piment", &[]), Evt::Tourne => f.dire("tourne", &[]), Evt::Dodo { v } => { let m = c.u[*v].i; f.dire("dodo", &[moi(*v)]); self.t.humeur(if m > 0 { Mine::Triste } else { Mine::Joie }, 0.9); } _ => {} }
    }
    fn derouler(&mut self, dt: f64) {
        if self.auto && self.ph == Phase::Mise && self.tp > 1.6 { if self.j.as_ref().is_some_and(|j| j.reste() > 0) { self.robot(); } else if self.tp > 2.8 { self.partir(); } }
        match self.ph { Phase::Mise => self.deposer(), Phase::Suspens if self.tp > 0.85 => { self.phase(Phase::Combat); self.t.aide = self.c.as_ref().is_some_and(|c| c.pouce[0] > 0); self.faits.dire("combat", &[]); } Phase::Combat => { self.doux = (self.doux - dt).max(0.); self.jouer(dt * if self.doux > 0. { 0.3 } else if self.vite { 2.2 } else { 1. }); } Phase::Bilan if self.tp > 2.6 => match self.j.as_ref().and_then(|j| j.gagnant()) { Some(g) => { self.c = None; self.ecran = Ecran::Fin; self.phase(Phase::Fin); self.t.humeur(if g == 0 { Mine::Triste } else { Mine::Joie }, if g == 0 { 2.2 } else { 4. }); self.faits.dire("fin", &[g as f64]); } None => self.manche() }, _ => {} }
    }
    /// on passe le bilan d'une manche
    pub fn passer(&mut self) { if self.ph == Phase::Bilan && self.tp > 0.6 { self.tp = 9.; } }
    /// ce que la caméra doit montrer, et la place prise par les fiches et les cartes
    fn cadrage(&self) -> Cadre {
        let (l, h) = self.t.fen; let haut = h > l * 0.8; let mut b = Cadre { c: V(0., HAUT + 0.35, -0.42), el: 0.8, az: 0., l: 5.9, h: 5.5, fov: 30., haut: 0., bas: 0., dx: 0., vif: 3.2, sec: 0. }; if let Some(c) = self.cam { b.c = V(c[0], c[1], c[2]); [b.el, b.az, b.l, b.h] = [c[3], c[4], c[5], c[6]]; return b; }
        if matches!(self.ecran, Ecran::Jeu | Ecran::Pause) { b.sec = self.t.secousse; if matches!(self.ph, Phase::Mise | Phase::Rideau) { if haut { b.haut = 0.1; b.bas = if self.t.leger { 0.3 } else { 0.37 }; b.el = 0.86; b.l = 5.4; } else { b.c = V(0., HAUT + 0.4, -0.6); b.el = 0.74; b.dx = -(260. / l).min(0.2); b.l = 6.; b.haut = if h < 520. { 0.05 } else { 0.03 }; b.bas = 0.02; b.h = 5.1; } } else { b.c = V(0., HAUT + 0.45, -0.55); b.el = if haut { 0.82 } else { 0.66 }; b.l = if haut { 5. } else { 5.6 }; b.h = 5.; b.haut = if haut { 0.08 } else { 0.06 }; b.bas = if haut { 0.05 } else { 0.09 }; b.vif = 2.; } }
        else { let choix = self.ecran == Ecran::Choix; b.c = V(0., HAUT + 0.75, -2.); b.el = 0.3; b.az = sin(self.t.t * 0.15) * 0.1; b.l = if choix { 5. } else { 4.9 }; b.h = 4.3; b.vif = 2.4; if haut { b.bas = if choix { 0.6 } else { 0.48 }; b.haut = 0.05; b.l = 4.4; } else { b.dx = if choix { 0.3 } else { 0.22 }; } } b
    }
    pub fn fenetre(&mut self, l: f64, h: f64) { if l > 0. && h > 0. && self.t.fen != (l, h) { self.t.fen = (l, h); self.t.neuve(); } }
    /* ── Ce que la page affiche ── */
    pub fn etat(&self) -> String {
        let j = self.j.as_ref(); let eq = |k: usize| j.map(|j| j.eq[k].map(|u| u.map(|u| json!({ "id": u.id, "et": u.et, "or": u.or })))); let ph = format!("{:?}", self.ph).to_lowercase();
        json!({ "ph": ph, "main": j.map(|j| j.main.clone()), "reste": j.map_or(0, |j| j.reste()), "pris": j.map_or(0, |j| j.pris), "relance": j.is_some_and(|j| j.relance), "table": j.map_or("", |j| table_nom(j.table)), "surprise": j.map_or("", |j| table_nom(j.surprise)), "eq": [eq(0), eq(1)], "v": j.map(|j| j.v), "manche": j.map_or(0, |j| j.manche), "gagnant": j.and_then(|j| j.gagnant()).map_or(-1, |g| g as i32), "attente": self.depots.len(), "aidable": self.aidable(), "t": self.c.as_ref().map(|c| c.t) }).to_string()
    }
    /// dix nombres par figurine : camp, place, carte, étoiles, dorée, cachée, endormie, en vol, x et y de sa tête dans la page ; puis énergie, protection (−1 : hors combat), figée
    pub fn unites(&self) -> Vec<f64> { let mut r = vec![]; let b = |v: bool| v as i32 as f64; for (i, u) in self.t.unites.iter().enumerate() { let (x, y) = self.t.ecran(i, self.t.sommet(i) + 0.12); let q = self.c.as_ref().and_then(|c| c.u.iter().find(|q| q.i == u.camp && q.id == u.id)); r.extend([u.camp as f64, u.ou as f64, u.id as f64, u.et as f64, u.or as f64, b(u.cache), b(u.ko), b(u.vol < 1.), x, y, q.map_or(-1., |q| (q.pv / q.max).max(0.)), q.map_or(-1., |q| (q.abri / q.max).min(1.)), b(q.is_some_and(|q| q.fige > 0.1))]); } r }
}
impl Regles for Partie {
    fn avancer(&mut self, dt: f64, _: u32, aspect: f64) {
        let dt = if dt.is_finite() { dt.clamp(0., 0.05) } else { 0. }; if self.t.cam.aspect != aspect { self.t.cam.aspect = aspect; self.t.neuve(); } if self.ecran != Ecran::Pause { self.t.t += dt; self.tp += dt; if self.ecran == Ecran::Jeu { self.derouler(dt); } let k = if self.ph != Phase::Combat { 1. } else if self.doux > 0. { 0.5 } else if self.vite { 2.2 } else { 1. }; let c = self.c.take(); self.t.anime(dt * k, c.as_ref()); self.c = c; for (camp, id) in std::mem::take(&mut self.t.claques) { let ou = self.t.trouve((camp, id)).map_or(0, |u| self.t.unites[u].ou); self.faits.dire("clac", &[camp as f64, ou as f64]); } }
        let b = self.cadrage(); self.t.cadrer(b, dt); self.t.dater();
    }
    fn monde(&mut self) -> &mut Monde { &mut self.t.m }
    fn image(&self) -> Image { self.t.image() }
    fn faits(&mut self) -> String { self.faits.json() }
    /// phase, écran, temps de la phase
    fn tableau(&self) -> Vec<f64> { vec![self.ph as usize as f64, self.ecran as usize as f64, self.tp] }
}
#[cfg(test)] mod essais { use super::*;
    #[test] fn des_matchs_entiers_se_dessinent() {
        for (k, a) in [(0, 1.6), (4, 0.5), (8, 1.6)] { let lire = |n: &str| std::fs::read(format!("{}/../../../games/clac/rust/{n}leger.bin", env!("CARGO_MANIFEST_DIR"))).unwrap(); let mut p = ouvrir(&[lire(""), lire(&format!("{}-", JOUEURS[k].lieu))].concat(), 5 + k as u64, true, a).unwrap(); p.auto = true; let mut n = vec![]; for tour in 0..4 { p.commencer(k, &DEPART, [1; 24], 1., 40 + tour, false); let mut i = 0; while p.ecran != Ecran::Fin { p.avancer(1. / 30., 0, a); i += 1; assert!(i < 30 * 600, "match sans fin"); for u in p.unites() { assert!(u.is_finite()); } } n.push(p.t.m.noeuds.len()); } eprintln!("{} : objets après chaque match {n:?}", JOUEURS[k].id); assert!(n[3] - n[1] < 200, "des objets s'accumulent : {n:?}"); }
    }
    /// d'un lieu à l'autre, comme la page : rendre, oublier, joindre, y aller
    #[test] fn les_lieux_se_suivent() {
        let lire = |n: &str| std::fs::read(format!("{}/../../../games/clac/rust/{n}leger.bin", env!("CARGO_MANIFEST_DIR"))).unwrap(); let mut p = ouvrir(&[lire(""), lire("neige-")].concat(), 3, true, 1.6).unwrap(); assert_eq!(p.t.lieu(), "neige"); let mut avant = "neige"; let vus = |p: &Partie| { let r = p.t.m.scenes[p.t.m.scene("lieu")].racine; p.t.m.descendants(r).len() }; let mut n = vec![];
        for _ in 0..3 { for j in [0, 2, 8, 4, 1, 3, 6, 5] { let l = JOUEURS[j].lieu; if l != avant { p.t.quitter(); p.t.m.oublier(avant).unwrap(); p.t.m.joindre(&lire(&format!("{l}-"))).unwrap(); avant = l; } p.accueil(j, &DEPART, [0; 24], true); assert_eq!(p.t.lieu(), l); for _ in 0..40 { p.avancer(1. / 30., 0, 1.6); } p.commencer(j, &DEPART, [0; 24], 1., 3, false); for _ in 0..40 { p.avancer(1. / 30., 0, 1.6); } } p.t.vider(); n.push(vus(&p)); } // les figurines jetées restent en réserve : seul le premier tour en ajoute
        assert_eq!(n[1], n[2], "un lieu a laissé des objets dans la scène : {n:?}");
    }
}
