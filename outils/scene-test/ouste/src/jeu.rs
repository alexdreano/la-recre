//! Le déroulement : le sentier et ses étapes, les rencontres, ce qu'on gagne, l'équipe, la boutique, les cinq pays et la fin.
use crate::{aventure::*, corps::*, effets::*, lieux::{*, Pays}, regles::*, tables::*, theatre::*, tours::*}; use serde_json::{Value, json}; use std::{cell::{Cell, RefCell}, f64::consts::PI, future::Future, pin::Pin, rc::Rc, task::{Context, Waker}}; use vivant::*;
const NB: usize = crate::tables::N; const FIN: usize = 5 * NB; fn etape_k(k: usize) -> &'static Etape { etape(k / NB, k % NB) }
/// par où commence une aventure : à pied depuis le bord du chemin, dans un combat, ou sur le sentier
#[derive(Clone, Copy)] pub enum Reprise { Neuf, Combat(&'static Etape, bool), Sentier }
impl Th {
    fn hasard<X>(&mut self, f: impl FnOnce(&Partie, &mut dyn FnMut() -> f64) -> X) -> X { let Th { p, de, .. } = self; f(p, &mut || de.un()) }
    /// la partie, telle que les écrans la lisent
    pub fn partie(&self) -> Value { let mut v = self.p.json(); v["membres"] = self.p.heros.iter().map(|h| { let m = self.p.membre(h.0); (h.0.to_string(), json!([m.max, m.force, m.vit])) }).collect::<serde_json::Map<_, _>>().into(); v["cap"] = cap(self.p.niveau).into(); v }
    pub fn haut_du_sentier(&mut self) { let p = self.partie(); self.dit(json!(["haut", p])); }
    /// l'équipe du moment ; ceux qui se reposent quittent la scène
    pub fn former(&mut self, poser: bool) {
        let avant = std::mem::take(&mut self.g); let l: Vec<A> = self.p.equipe.clone().into_iter().map(|i| self.heros_de(i)).collect(); for (id, a) in self.amis.clone() { if !self.p.equipe.contains(&id) { self.montrer(a, false); } } self.g = l.clone(); let x0 = self.x0();
        for (i, h) in l.into_iter().enumerate() { let [x, z] = self.halte(i); let o = &mut self.acteurs[h]; o.poste = None; o.cible = None; o.regard = Some(0.35 + i as f64 * 0.06); if poser || !avant.contains(&h) { self.pose(h, x0 + x, z); } else { o.x0 = x0 + x; o.z0 = z; self.aller(h, x0 + x, z, 4.); } }
    }
    fn peupler(&mut self, e: &Etape, cache: bool) {
        for r in std::mem::take(&mut self.r) { if self.acteurs[r].calme { self.anciens.push(r); } else { self.liberer(r); } } while self.anciens.len() > if self.leger { 2 } else { 4 } { let a = self.anciens.remove(0); self.liberer(a); }
        for (i, id) in e.qui.iter().enumerate() { let [x, z] = self.eux(e.qui.len(), i); let r = self.grognon(id); self.pose(r, (e.n as f64) * PAS + x, z); let y = self.hauteur(self.acteurs[r].x, z); let o = &mut self.acteurs[r]; o.i = i; o.ry = -PI / 2. + 0.42; let (g, x) = (o.g().unwrap(), o.x); self.m[g].p = V(x, y, z); self.montrer(r, !cache); self.r.push(r); }
    }
    /// ce qui attend à une étape : un coffre, l'étal de Piquou, ou des Ronchons
    fn dresser(&mut self, k: usize) {
        let e = etape_k(k); if e.combat { if k == self.p.fait { self.peupler(e, false); } } else { for r in std::mem::take(&mut self.r) { if self.acteurs[r].calme { self.anciens.push(r); } else { self.liberer(r); } } } let x = e.n as f64 * PAS;
        if e.genre == "coffre" { let y = self.hauteur(x + 1.6, -0.4); let n = self.m.n("coffre.g"); let o = &mut self.m[n]; o.vu = true; o.p = V(x + 1.6, y, -0.4); o.r.1 = -0.5; ouvrir_coffre(&mut self.m, if self.p.fait > k { 1. } else { 0. }); }
        if e.genre == "marchand" { let y = self.hauteur(x + 2.2, -1.5); let n = self.m.n("etal"); let o = &mut self.m[n]; o.vu = true; o.p = V(x + 2.2, y, -1.5); o.r.1 = -0.34; let v = match self.vendeur { Some(v) => v, None => { let v = self.grognon("piquou"); self.acteurs[v].calme = true; self.vendeur = Some(v); v } }; self.montrer(v, true); self.pose(v, x + 1., -0.25); self.acteurs[v].regard = Some(-0.35); }
    }
    fn semer_bornes(&mut self) { let k0 = self.p.ici - self.p.ici % NB; for (n, (b, av, ap)) in self.bornes.clone().into_iter().enumerate() { let x = n as f64 * PAS + if self.debout() { 0.4 } else { 0.2 }; let z = -2.35; let y = self.hauteur(x, z); let fait = k0 + n < self.p.fait; let o = &mut self.m[b]; o.vu = true; o.p = V(x, y, z); o.r.1 = -0.12; self.m[av].vu = !fait; self.m[ap].vu = fait; } }
    fn installer(&mut self) { self.spot = self.p.ici % NB; self.semer_bornes(); let k = self.p.ici; self.dresser(k); self.former(true); }
    fn ouvert(&self, k: usize) -> bool { k < FIN && k <= self.p.fait }
    /// l'accueil, avec la partie gardée s'il y en a une
    pub fn accueil(&mut self, texte: Option<&str>) { self.vider(); self.p = texte.and_then(Partie::lire).unwrap_or_else(|| Partie::neuve(1)); if pays_de(self.p.ici) != self.c { let c = pays_de(self.p.ici); if self.m.lieu(nom(c)).is_some() { self.changer_pays(c); } } self.mode = Mode::Accueil; self.phase("accueil"); self.spot = self.p.ici % NB; self.former(true); self.semer_bornes(); self.plan("accueil"); self.soleil = 0.9; self.soleil_but = 0.9; self.px = self.x0(); self.oeil = Default::default(); }
    fn changer_pays(&mut self, c: usize) { if let Some(p) = self.pays.take() { p.rendre(&mut self.m); } self.c = c; self.pays = Some(Pays::ouvrir(&mut self.m, c)); }
    fn terminer_combat(&mut self) { self.combat = None; self.choix = None; self.lance = None; self.an = None; self.dit(json!(["anneau_fin"])); let Th { acc, m, .. } = self; acc.cacher(m); self.nuit_but = 0.; self.dit(json!(["tour", false])); self.muet(); self.plaintes(false); self.bord(); self.former(true); for h in self.g.clone() { let o = &mut self.acteurs[h]; o.d = None; o.cmd = Cmd::default(); o.humeur = None; o.saut = 0.; o.vrille = 0.; o.choc = 0.; o.bond = 0.; } }
    /// une partie au début de cette étape, avec le niveau, les amis, les pouvoirs et les objets qu'on aurait
    pub fn toute_prete(&mut self, c: usize, n: usize, durete: usize) -> Partie {
        let ici = std::mem::replace(&mut self.p, Partie::neuve(durete)); for k in 0..(c * NB + n).min(FIN - 1) { let e = etape_k(k); if let Some(a) = e.arrive { self.p.rejoindre(a); } if e.combat { for id in self.p.gagner(e, false).eleves { let l = self.hasard(|p, h| p.proposer(id, h)); if let Some(g) = l.first() { self.p.apprendre(id, g); } } } if e.butin > 0 || e.genre == "coffre" { let l = self.hasard(|p, h| p.butin(e.c, None, h)); if let Some(o) = l.first().copied() { self.p.sac.push(o); let q = objet(o).pour.unwrap_or(self.p.equipe[k % self.p.equipe.len()]); self.p.porter(q, o); } } self.p.fait = k + 1; self.p.ici = k + 1; self.p.vu.push(k); } std::mem::replace(&mut self.p, ici)
    }
}
/// un écran attend une réponse ; `auto` : celle d'un robot
async fn demander(c: &C, nom: &str, args: Value, auto: &str, sur: Option<&str>) -> String {
    let avant = c.f(|t| { let a = t.phase; t.phase("ecran"); t.menu = true; t.reponse = None; let mut p = t.partie(); if nom == "boutique" { p["prix"] = args[0].as_array().into_iter().flatten().filter_map(|i| i.as_str()).map(|i| (i.to_string(), cout(i, t.c).into())).collect::<serde_json::Map<_, _>>().into(); } t.dit(json!(["ecran", nom, args, sur, p])); a });
    if c.f(|t| t.auto.is_some()) { c.attends(0.05).await; c.f(|t| t.reponse = Some(auto.into())); } c.jusque(|t| t.reponse.is_some()).await; c.f(|t| { t.menu = false; t.son("clic"); t.dit(json!(["fermer"])); t.phase(if avant == "ecran" { "action" } else { avant }); t.reponse.take().unwrap() })
}
/// une conversation ; `ami` : celui qui n'arrive qu'au moment de parler
async fn parler(c: &C, e: &'static Etape, avant: bool, ami: &mut Option<Id>) {
    let l = if avant { &e.avant } else { &e.apres }; if l.is_empty() { return; } c.f(|t| { t.phase("dialogue"); t.muet(); });
    for (i, &q) in l.iter().enumerate() {
        if *ami == Some(q) { *ami = None; arriver(c, q).await; c.f(|t| t.phase("dialogue")); }
        let (a, calme) = c.f(|t| { let a = t.g.iter().chain(&t.r).chain(&t.anciens).chain(&t.vendeur).copied().find(|a| t.acteurs[*a].id == q); let h = est_heros(q); if let Some(a) = a { t.vue(if h { "parle" } else { "eux" }, a, a); } t.voix(if h { "parle" } else { "grogne" }, q); let calme = a.is_some_and(|a| t.acteurs[a].calme); t.dit(json!(["replique", q, e.c, e.n, avant, i, calme])); if let Some(a) = a.filter(|_| !calme) { t.cmd(a, if h { Cmd { calme: true, mains: deux([-0.3, 0.85, 0.35], [0.3, 0.95, 0.3]), ..Default::default() } } else { hu(Hu::Prepare) }); } t.suite = Some(0.); t.passe = false; (a, calme) }); let _ = calme;
        if c.f(|t| t.auto.is_some()) { c.attends(0.05).await; c.f(|t| t.passe = true); } c.jusque(|t| t.passe).await; c.f(|t| { t.suite = None; t.passe = false; if let Some(a) = a { t.repos(a); } t.son("pas"); });
    } c.f(|t| t.dit(json!(["replique_fin"])));
}
async fn tous_arrives(c: &C) { c.jusque(|t| t.g.iter().all(|a| t.acteurs[*a].but.is_none())).await }
/// un nouvel ami arrive en courant
async fn arriver(c: &C, id: Id) {
    let (h, parti) = c.f(|t| { t.p.rejoindre(id); let x0 = t.x0(); let parti = t.g.iter().copied().find(|a| !t.p.equipe.contains(&t.acteurs[*a].id)); let h = t.heros_de(id); t.pose(h, x0 - 10., 0.8); t.acteurs[h].humeur = Some(Hu::Joie); if let Some(p) = parti { t.acteurs[p].regard = None; t.aller(p, x0 - 14., 0.5, 5.); } t.g = t.p.equipe.clone().into_iter().map(|i| t.heros_de(i)).collect(); for (i, a) in t.g.clone().into_iter().enumerate() { let [x, z] = t.halte(i); let o = &mut t.acteurs[a]; o.x0 = x0 + x; o.z0 = z; t.aller(a, x0 + x, z, 5.4); } t.vue("parle", h, h); t.son("arrive"); (h, parti) }); tous_arrives(c).await;
    c.f(|t| { let o = &mut t.acteurs[h]; o.saut = 0.; o.bond = 0.5; o.humeur = None; let (x, z) = (o.x, o.z); t.jette(24, x, 1.4, z, J { c: &["#ff8fb0", "#ffe27a", "#4fd0c0"], f: 1, t: 0.18, v: 2.2, h: 3., g: 3., vie: 1.3, ..J0 }); if let Some(p) = parti { t.montrer(p, false); } for (i, a) in t.g.clone().into_iter().enumerate() { t.acteurs[a].regard = Some(0.35 + i as f64 * 0.06); } }); c.attends(0.3).await;
}
/* ── Le sentier ── */
/// ouvre un pays ; la page le charge s'il n'est pas là
async fn pays(c: &C, k: usize) { if c.f(|t| t.pays.as_ref().is_some_and(|p| p.c == k)) { return; } c.f(|t| if t.m.lieu(nom(k)).is_none() { if let Some(p) = t.pays.take() { p.rendre(&mut t.m); } t.dit(json!(["lieu", nom(k)])); }); c.jusque(|t| t.m.lieu(nom(k)).is_some()).await; c.f(|t| t.changer_pays(k)); }
/// aller à une étape, à pied dans le même pays, derrière un rideau sinon
async fn rejoindre(c: &C, k: usize) {
    let c1 = k / NB; let n = k % NB;
    if c.f(|t| t.p.ici / NB) != c1 {
        c.f(|t| { t.dit(json!(["rideau", c1])); t.son("rideau"); }); c.attends(0.55).await; let t0 = c.f(|t| { t.ranger_decor(); for r in std::mem::take(&mut t.r).into_iter().chain(std::mem::take(&mut t.anciens)) { t.liberer(r); } let Th { fx, m, .. } = t; fx.vide(m); t.t }); pays(c, c1).await;
        c.f(|t| { t.p.ici = k; t.spot = n; t.semer_bornes(); t.dresser(k); t.former(true); if k == t.p.fait { let l = t.g.clone(); for (i, a) in l.into_iter().enumerate() { let o = &mut t.acteurs[a]; o.x -= 9.; o.z = chemin(o.x) + (i as f64 - 1.) * 0.7; } t.px = t.x0() - 9.; } t.oeil = Default::default(); t.plan("marche"); }); c.jusque(|t| t.t - t0 > if t.auto.is_some() { 0.1 } else { 1.5 }).await; c.f(|t| t.dit(json!(["rideau_fin"]))); c.attends(0.35).await;
        c.f(|t| { t.air(nom(c1)); if n == 0 { for a in t.g.clone() { let (x, z) = (t.acteurs[a].x0, t.acteurs[a].z0); t.aller(a, x, z, 4.4); } } t.soleil = t.soleil_but; t.sauver(); });
    } else { c.f(|t| t.dresser(k)); marcher(c, n).await; c.f(|t| t.p.ici = k); }
    c.f(|t| { t.spot = n; t.haut_du_sentier(); t.semer_bornes(); }); tous_arrives(c).await; c.attends(0.15).await;
}
async fn marcher(c: &C, n: usize) {
    let but = n as f64 * PAS; let (sens, v, mut x, neuf, loin) = c.f(|t| { let p = nom(t.c); t.air(p); t.phase("marche"); t.plan("marche"); t.muet(); let x0 = t.x0(); let s = if but < x0 { -1. } else { 1. }; let xs = t.g.iter().map(|a| t.acteurs[*a].x); let x = if s > 0. { xs.fold(f64::MAX, f64::min) + 1.2 } else { xs.fold(f64::MIN, f64::max) - 1.2 }; let neuf = t.p.ici as f64 + s == t.p.fait as f64; t.soleil_but = 1.; (s, if n.abs_diff(t.spot) > 1 { 11. } else { 5. }, x, neuf, but != x0) }); let fin = but - 2.2 * if sens > 0. { 1. } else { 0.8 }; let (mut u, mut dit) = (0., false);
    while (fin - x) * sens > 0. { let dt = c.attends(0.).await; u += dt; x += sens * v * dt * doux(0., 0.6, u); c.f(|t| { if neuf && etape(t.c, n).combat { t.soleil_but = mel(1., 0.1, doux(but - 9., but - 4., x)); } for (i, a) in t.g.clone().into_iter().enumerate() { let f = [[0., 0.], [-1.15, -0.5], [-1.2, 0.55]][i]; let q = x + f[0] * sens; let z = chemin(q) + f[1]; let o = &t.acteurs[a]; let w = ((q - o.x).hypot(z - o.z) / dt.max(0.001)).min(v * 1.7); t.aller(a, q, z, w); } if !dit && u > 0.8 && v < 6. && neuf && t.de.un() < 2.1 * dt { dit = true; let i = (t.de.un() * t.g.len() as f64) as usize; let a = t.g[i.min(t.g.len() - 1)]; let k = (t.de.un() * 3.) as usize; let p = nom(t.c); t.dire(a, p, k.min(2), 1.9); } }); }
    c.f(|t| { t.spot = n; for (i, a) in t.g.clone().into_iter().enumerate() { let [x, z] = t.halte(i); let o = &mut t.acteurs[a]; o.x0 = but + x; o.z0 = z; t.aller(a, but + x, z, 4.); } }); let _ = loin;
}
/* ── Une étape ── */
async fn rencontre(c: &C, e: &'static Etape, defi: bool) -> bool {
    let k = e.c * NB + e.n; if defi { c.f(|t| { t.peupler(e, true); for r in t.r.clone() { t.montrer(r, true); let (x, z) = (t.acteurs[r].x, t.acteurs[r].z); t.jette(12, x, 0.5, z, J { c: &["#ffffff", "#d8ccff"], t: 0.5, v: 1.6, h: 1.2, g: 0., gro: 1., ..J0 }); } t.son("envol"); }); }
    let (neuf, qui) = c.f(|t| { t.air(if e.genre == "chef" { "chef" } else { "dispute" }); for a in t.g.clone() { t.acteurs[a].regard = None; } (!t.p.vu.contains(&k) && !defi, e.arrive.filter(|a| t.p.a(a).is_none())) }); let mut ami = qui;
    if neuf || ami.is_some() { parler(c, e, true, &mut ami).await; if let Some(id) = qui { if let Some(id) = ami.take() { arriver(c, id).await; } c.f(|t| t.sauver()); demander(c, "nouvelAmi", json!([id]), "ok", None).await; } c.f(|t| if !t.p.vu.contains(&k) { t.p.vu.push(k); }); } else { c.f(|t| { t.phase("rencontre"); t.plan("eux"); }); c.attends(0.4).await; }
    loop {
        c.f(|t| t.garde = Some((e, defi))); let r = combattre(c, e, defi).await; c.f(|t| { let l: Vec<(Id, f64)> = t.g.iter().filter_map(|a| t.etre(*a)).map(|e| (e.id, arr(e.ult))).collect(); for (id, u) in l { t.p.ami(id).ult = u; } t.garde = None; }); if r == Fini::Gagne { break; }
        c.f(|t| { t.p.suite += 1; t.phase("boude"); t.muet(); t.plan("victoire"); t.son("boude"); }); c.attends(1.3).await; let n = c.f(|t| { t.sauver(); t.p.suite }); let q = demander(c, "perdu", json!([n]), "encore", None).await; c.f(|t| { t.terminer_combat(); t.peupler(e, false); }); if q == "monde" { c.f(|t| t.soleil_but = 0.5); return false; } c.f(|t| t.soleil_but = 0.1);
    } victoire(c, e, defi).await; true
}
async fn combattre(c: &C, e: &'static Etape, defi: bool) -> Fini {
    c.f(|t| { let g: Vec<A> = t.p.equipe.clone().into_iter().map(|i| t.heros_de(i)).collect(); t.g = g; let mut de = De::nouveau((t.de.un() * 1e9) as u64); t.combat = Some(t.p.combattre(e, defi, Box::new(move || de.un()))); let x0 = e.n as f64 * PAS;
        for (i, a) in t.g.clone().into_iter().enumerate() { let [x, z] = t.poste(i); let o = &mut t.acteurs[a]; o.d = Some(i); o.x0 = x0 + x; o.z0 = z; o.regard = None; if (o.x - o.x0).hypot(o.z - z) > 0.05 { t.aller(a, x0 + x, z, 5.); } } let ne = t.g.len(); for (i, r) in t.r.clone().into_iter().enumerate() { t.acteurs[r].d = Some(ne + i); let fort = t.etre(r).unwrap().fort; t.montrer(r, true); let g = t.acteurs[r].g().unwrap(); t.m[g].taille(if fort { 1.22 } else { 1. }); }
        t.plaintes(false); t.bord(); t.humeur(); t.plan("large"); t.phase("action"); t.dit(json!(["annonce", if e.genre == "chef" { "chef" } else if defi { "encore" } else { "ouste" }, e.qui[0]])); });
    for r in c.f(|t| t.r.clone()) { c.f(|t| { t.hu(r, Hu::Prepare); let id = t.acteurs[r].id; t.voix("grogne", id); }); c.attends(0.35).await; c.f(|t| t.repos(r)); } c.attends(0.8).await;
    loop { if let Some(f) = c.f(|t| t.combat.as_ref().unwrap().fini()) { return f; } let a = c.f(|t| { let d = t.combat.as_mut().unwrap().suivant(); t.bord(); t.de(d) }); if c.f(|t| t.acteurs[a].heros) { tour_heros(c, a).await; } else { tour_ronchon(c, a).await; } let l = c.f(|t| { t.combat.as_mut().unwrap().tour = None; t.a_calmer() }); for r in l { calmer(c, r).await; } c.attends(0.12).await; }
}
async fn victoire(c: &C, e: &'static Etape, defi: bool) {
    c.f(|t| { t.phase("victoire"); t.muet(); t.soleil_but = 1.; let ne = t.g.len(); for d in &mut t.combat.as_mut().unwrap().tous[..ne] { d.pv = d.pv.max(1.); d.e = Etats::default(); } t.plan("victoire"); let x0 = t.x0(); for (i, a) in t.g.clone().into_iter().enumerate() { t.acteurs[a].humeur = Some(Hu::Joie); t.acteurs[a].regard = Some(0.4); t.aller(a, x0 + [-1.5, -2.5, -3.5][i], [0.55, 0.2, 0.5][i], 5.); } t.son("victoire"); t.dit(json!(["annonce", if e.genre == "chef" { "sourire" } else { "bravo" }])); });
    for _ in 0..5 { c.f(|t| for a in t.g.clone() { let x = t.acteurs[a].x + t.ale(-0.6, 0.6); let z = t.acteurs[a].z; t.jette(6, x, 2.6, z, J { c: &["#ff6a5a", "#ffd45a", "#4fd0c0", "#ff8fc0"], f: 1, t: 0.17, v: 1.2, h: 1., g: 2., vie: 1.6, fr: 0.8, ..J0 }); }); c.attends(0.28).await; }
    c.f(|t| { for r in t.r.clone() { t.acteurs[r].calme = true; } t.air(nom(e.c)); t.combat = None; for a in t.g.clone() { t.acteurs[a].d = None; } t.bord(); t.plaintes(false); }); if !defi { parler(c, e, false, &mut None).await; }
    let g = c.f(|t| { for a in t.g.clone() { t.acteurs[a].humeur = None; } let g = t.p.gagner(e, defi); let n = t.p.calmes; t.dit(json!(["garder", n])); if !defi { t.p.franchir(e); } t.semer_bornes(); t.sauver(); t.son(if g.niveaux > 0 { "niveau" } else { "noix" }); g }); demander(c, "gains", json!([{ "xp": g.xp, "noix": g.noix, "niveaux": g.niveaux }]), "ok", None).await;
    for id in g.eleves { apprendre(c, id, "apprendre").await; } if e.butin > 0 && !defi { let l = c.f(|t| t.hasard(|p, h| p.butin(e.c, None, h))); cadeau(c, l, Value::Null).await; } c.f(|t| { t.former(false); t.sauver(); });
}
/// un ami choisit un pouvoir ; s'il en a déjà trois, il en laisse un de côté
async fn apprendre(c: &C, id: Id, ecran: &str) {
    let l = c.f(|t| t.hasard(|p, h| p.proposer(id, h))); if l.is_empty() { return; } let g = geste(&demander(c, ecran, json!([id, l]), l[0], None).await).id; c.f(|t| t.son("niveau"));
    if !c.f(|t| t.p.apprendre(id, g)) { let un = c.f(|t| t.p.a(id).unwrap().pouvoirs[0]); let non = demander(c, "garder", json!([id, g]), un, None).await; c.f(|t| if let Some(i) = t.p.a(id).unwrap().pouvoirs.iter().position(|q| *q == non) { t.p.ami(id).pouvoirs[i] = g; }); } c.f(|t| t.sauver());
}
async fn cadeau(c: &C, l: Vec<Id>, titre: Value) { if l.is_empty() { c.f(|t| { t.p.noix += 60.; let a = t.g[0]; t.mot(a, "noisettes", "or", 60.); t.son("noix"); }); return; } let o = demander(c, "butin", json!([l, titre]), l[0], None).await; donner(c, objet(&o).id).await; }
async fn donner(c: &C, o: Id) { c.f(|t| { t.p.sac.push(o); t.son("noix"); }); if let Some(q) = objet(o).pour { c.f(|t| t.p.porter(q, o)); } else { let un = c.f(|t| t.p.heros[0].0); let q = demander(c, "quiPorte", json!([o]), un, None).await; if q != "sac" { c.f(|t| t.p.porter(&q, o)); } } c.f(|t| t.sauver()); }
async fn lecon(c: &C) { let un = c.f(|t| t.p.heros[0].0); let q = demander(c, "quiApprend", json!([]), un, None).await; apprendre(c, heros(&q).id, "lecon").await; }
async fn ouvrir_le_coffre(c: &C, e: &'static Etape) {
    c.f(|t| t.plan("objet")); parler(c, e, true, &mut None).await; c.f(|t| { t.son("coffre"); let n = t.m.n("coffre.g"); let V(x, _, z) = t.m[n].p; t.jette(40, x, 0.8, z, J { c: &["#ffe27a", "#fff6c8"], f: 2, t: 0.24, v: 1.6, h: 3.4, g: 1.4, vie: 1.5, ..J0 }); }); let mut u = 0.; c.anime(move |t, dt| { u += dt; let k = f64::min(1., u / 0.7); ouvrir_coffre(&mut t.m, k); k >= 1. }); c.attends(1.).await; let l = c.f(|t| t.hasard(|p, h| p.butin(e.c, None, h))); cadeau(c, l, "coffre".into()).await; c.f(|t| t.p.franchir(e));
}
async fn choisir(c: &C, e: &'static Etape) { parler(c, e, true, &mut None).await; let i: usize = demander(c, "choix", json!([e.c, e.n]), "0", None).await.parse().unwrap_or(0); let q = &e.options[i]; if let Some(o) = q.objet { let l = c.f(|t| t.hasard(|p, h| p.butin(e.c, Some(o), h))); cadeau(c, l, json!([e.c, e.n, i])).await; } if q.lecon > 0 { lecon(c).await; } c.f(|t| t.p.franchir(e)); }
async fn marchand(c: &C, e: &'static Etape) {
    c.f(|t| t.plan("objet")); let k = e.c * NB + e.n; if c.f(|t| !t.p.vu.contains(&k)) { c.f(|t| t.p.vu.push(k)); parler(c, e, true, &mut None).await; } let mut sur: Option<String> = None;
    loop { let l = c.f(|t| t.p.rayon(e.c)); let q = demander(c, "boutique", json!([l, e.c]), "partir", sur.as_deref()).await; if q == "partir" { break; } let p = cout(&q, e.c); sur = Some(q.clone()); if c.f(|t| p > t.p.noix) { c.f(|t| { t.son_n("anneau", 0); if let Some(v) = t.vendeur { t.mot(v, "manque", "", 0.); } }); continue; } c.f(|t| { t.p.noix -= p; t.son("noix"); }); if q == "lecon" { lecon(c).await; } else { donner(c, objet(&q).id).await; } c.f(|t| t.sauver()); } c.f(|t| t.p.franchir(e));
}
async fn jouer(c: &C, e: &'static Etape, defi: bool) {
    if e.combat { if !rencontre(c, e, defi).await { return; } } else if e.genre == "coffre" { ouvrir_le_coffre(c, e).await; } else if e.genre == "choix" { choisir(c, e).await; } else { marchand(c, e).await; }
    if c.f(|t| { t.semer_bornes(); t.sauver(); let f = !defi && e.c == 4 && e.n == NB - 1 && !t.p.fini; if f { t.p.fini = true; t.sauver(); } f }) { finale(c).await; }
}
/* ── L'équipe et la carte ── */
async fn gerer(c: &C) {
    let mut id = c.f(|t| t.p.equipe[0]); let mut sur: Option<String> = None; let mut avis = "";
    loop {
        let s = sur.take().unwrap_or(format!("voir-{id}")); let r = demander(c, "equipe", json!([id, avis]), "fermer", Some(&s)).await; let (quoi, v) = r.split_once('-').unwrap_or((&r, "")); avis = ""; match quoi {
            "fermer" => break, "voir" => id = heros(v).id, "case" => { let o = demander(c, "sacPour", json!([id, v]), "retour", None).await; if o == "retirer" { c.f(|t| t.p.ranger(id, v)); } else if o != "retour" { c.f(|t| { t.p.porter(id, &o); t.son("niveau"); }); } }
            "geste" => c.f(|t| { let q = t.p.ami(id); if q.pris.contains(&v) { if let Some(i) = q.pouvoirs.iter().position(|g| *g == v) { q.pouvoirs.remove(i); } else if q.pouvoirs.len() < PLACES { q.pouvoirs.push(geste(v).id); } else { avis = "trois"; } } }),
            _ => { let (i, n) = c.f(|t| (t.p.equipe.iter().position(|e| *e == id), t.p.equipe.len())); match i { Some(i) if n > 1 => { c.f(|t| t.p.equipe.remove(i)); } Some(_) => avis = "un", None if n < 3 => c.f(|t| t.p.equipe.push(id)), None => { let o = demander(c, "remplacer", json!([id]), "retour", None).await; c.f(|t| if let Some(i) = t.p.equipe.iter().position(|e| *e == o) { t.p.equipe[i] = id; }); } } }
        } sur = Some(r);
    } c.f(|t| { t.former(false); t.sauver(); });
}
async fn voir_carte(c: &C) { let i = c.f(|t| t.p.ici / NB); let r = demander(c, "carte", json!([i]), "retour", Some(&format!("pays-{i}"))).await; let Some(p) = r.strip_prefix("pays-").and_then(|p| p.parse::<usize>().ok()) else { return }; if p != i { let f = c.f(|t| t.p.fait); rejoindre(c, f.min(p * NB + if f >= p * NB + NB { 0 } else { f - p * NB })).await; } }
/* ── Le monde : on va d'étape en étape ── */
pub async fn aventure(c: C, reprise: Reprise) {
    let c = &c; let k = c.f(|t| pays_de(t.p.ici)); pays(c, k).await; c.f(|t| { t.installer(); t.haut_du_sentier(); t.soleil = if t.p.fait > t.p.ici { 1. } else { 0.3 }; t.phase("monde"); });
    match reprise {
        Reprise::Neuf => { c.f(|t| { for a in t.g.clone() { let o = &mut t.acteurs[a]; o.x -= 9.; o.z = chemin(o.x); let (x, z) = (o.x0, o.z0); t.aller(a, x, z, 4.2); } t.plan("marche"); t.phase("marche"); t.air("val"); }); tous_arrives(c).await; c.f(|t| for a in t.g.clone() { t.acteurs[a].regard = Some(0.35); }); c.attends(0.3).await; jouer(c, etape(0, 0), false).await; }
        Reprise::Combat(e, defi) => jouer(c, e, defi).await, Reprise::Sentier => {}
    }
    loop {
        let (k, fait) = c.f(|t| { let k = t.p.ici; let fait = k < t.p.fait; let e = etape_k(k); t.air(nom(e.c)); t.haut_du_sentier(); t.phase("monde"); t.plan("monde"); t.soleil_but = if fait { 1. } else { 0.45 }; for (i, a) in t.g.clone().into_iter().enumerate() { t.acteurs[a].regard = Some(0.35 + i as f64 * 0.06); } t.sauver(); t.attend_ordre = true; t.ordre = None; (k, fait) }); let e = etape_k(k);
        if c.f(|t| t.auto.is_some()) { c.attends(0.05).await; c.f(|t| t.ordre = Some("Space".into())); } c.jusque(|t| t.ordre.is_some()).await; let o = c.f(|t| { t.attend_ordre = false; t.phase("action"); t.son("clic"); t.ordre.take().unwrap() });
        match o.as_str() {
            "KeyE" => gerer(c).await, "KeyC" => voir_carte(c).await, "KeyD" if fait && (e.combat || e.genre == "marchand") => { if e.combat { c.f(|t| t.soleil_but = 0.1); } jouer(c, e, true).await; }
            "ArrowLeft" if k > 0 && c.f(|t| t.ouvert(k - 1)) => rejoindre(c, k - 1).await, "ArrowRight" if fait && c.f(|t| t.ouvert(k + 1)) => rejoindre(c, k + 1).await,
            "Space" if !fait => jouer(c, e, false).await, "Space" if k + 1 < FIN => { let neuf = c.f(|t| k + 1 == t.p.fait); rejoindre(c, k + 1).await; if neuf { jouer(c, etape_k(k + 1), false).await; } } "Space" => finale(c).await, _ => {}
        }
    }
}
/// le Soleil se lève : tout le monde lui dit bonjour
async fn finale(c: &C) {
    c.f(|t| { t.phase("fin"); t.soleil_but = 1.; t.plan("fin"); t.air("val"); for a in t.g.clone() { t.acteurs[a].humeur = Some(Hu::Joie); t.acteurs[a].regard = Some(0.5); } let x = t.x0(); for r in t.r.clone() { t.aller(r, x + 1.75, -1.1, 3.); t.acteurs[r].regard = Some(-0.3); t.hu(r, Hu::Joie); } t.son("victoire"); });
    for i in 0..8 { c.f(|t| for a in t.g.clone().into_iter().chain(t.r.clone()) { let x = t.acteurs[a].x + t.ale(-0.8, 0.8); let z = t.acteurs[a].z; t.jette(4, x, 3., z, J { c: &["#ffd45a", "#ff8fc0", "#ffffff", "#ffb347"], f: i % 2, t: 0.22, v: 1.2, h: 1., g: 2., vie: 1.8, fr: 0.8, ..J0 }); }); c.attends(0.3).await; }
    c.f(|t| { let p = t.partie(); t.dit(json!(["garder", t.p.calmes])); t.dit(json!(["fin", p])); t.mode = Mode::Fin; t.passe = false; }); if c.f(|t| t.auto.is_some()) { return; } c.jusque(|t| t.passe).await; c.f(|t| { t.passe = false; for a in t.g.clone() { t.acteurs[a].humeur = None; } });
}
/* ── La partie : le théâtre, et la scène en cours ── */
pub struct Jeu { pub t: Rc<RefCell<Th>>, dt: Rc<Cell<f64>>, scene: Option<Pin<Box<dyn Future<Output = ()>>>> }
impl Jeu {
    pub fn nouveau(m: Monde, graine: u64, leger: bool, aspect: f64) -> Jeu { let mut t = Th::neuf(m, graine, leger, aspect); for _ in 0..2 { t.vivre(0.1, 0.1); } Jeu { t: Rc::new(RefCell::new(t)), dt: Default::default(), scene: None } }
    pub fn f<X>(&self, f: impl FnOnce(&mut Th) -> X) -> X { f(&mut self.t.borrow_mut()) }
    pub fn lancer(&mut self, p: Partie, r: Option<Reprise>) { self.scene = None; let r = self.f(|t| { t.vider(); t.p = p; t.mode = Mode::Joue; r.unwrap_or(if t.p.fait == 0 && !t.p.vu.contains(&0) { Reprise::Neuf } else { Reprise::Sentier }) }); self.scene = Some(Box::pin(aventure(C { t: self.t.clone(), dt: self.dt.clone() }, r))); }
    /// « garde » : le même combat, « monde » : retour au sentier
    pub fn reprendre(&mut self, quoi: &str) { let (p, g) = self.f(|t| (t.p.clone(), t.garde)); match (quoi, g) { ("garde", Some((e, d))) => self.lancer(p, Some(Reprise::Combat(e, d))), _ => self.lancer(p, Some(Reprise::Sentier)) } }
    pub fn accueil(&mut self, texte: Option<&str>) { self.scene = None; self.f(|t| t.accueil(texte)); }
    pub fn image(&mut self, dt: f64) {
        let (d, actifs) = self.f(|t| { t.t += dt; let d = t.d(dt); t.gel -= dt; if t.mode == Mode::Joue { t.p.temps += d; } if let Some(u) = &mut t.suite { *u += d; } (d, t.actifs()) }); self.dt.set(d);
        if actifs && let Some(s) = &mut self.scene && s.as_mut().poll(&mut Context::from_waker(Waker::noop())).is_ready() { self.scene = None; } self.f(|t| t.vivre(d, dt));
    }
}
impl Regles for Jeu {
    fn avancer(&mut self, dt: f64, _: u32, aspect: f64) { let dt = if dt.is_finite() { dt.clamp(0., 0.05) } else { 0. }; self.f(|t| if (t.l / t.h - aspect).abs() > 0.01 { let h = t.h; t.fenetre(h * aspect, h); }); self.image(dt); }
    // SAFETY : `&mut self` tient tout le théâtre ; les scènes, seules à en garder une autre poignée, ne tournent que pendant `image`, et ne gardent aucun emprunt entre deux attentes
    fn monde(&mut self) -> &mut Monde { unsafe { &mut (*self.t.as_ptr()).m } }
    fn image(&self) -> Image { let t = self.t.borrow(); let r = &t.rendu; let mut i = Image::simple(t.m.scene("jeu"), t.cam, [t.net, t.net + 16., t.net + 100.], 3.2, r.eclat * 0.8, r.sat * 0.95, r.expo).a(t.t); i.ombre = r.ombre; i }
    fn faits(&mut self) -> String { let l = self.f(|t| std::mem::take(&mut t.faits)); serde_json::to_string(&l).unwrap_or_else(|_| "[]".into()) }
    /// durée effective de l'image, anneau (x, y, taille ; 0 : aucun), Ronchons calmés, dureté, étapes franchies, étape où l'on est, niveau, un combat à recommencer ?, en combat ?, l'heure
    fn tableau(&self) -> Vec<f64> { let t = self.t.borrow(); let [x, y, s] = t.rond(); let p = &t.p; vec![self.dt.get(), x, y, s, p.calmes as f64, p.durete as f64, p.fait as f64, p.ici as f64, p.niveau as f64, t.garde.is_some() as u8 as f64, t.combat.is_some() as u8 as f64, t.t] }
}
impl Th {
    pub fn fenetre(&mut self, l: f64, h: f64) { let d = self.debout(); self.l = l.max(1.); self.h = h.max(1.); if d != self.debout() && self.phase == "monde" && self.mode == Mode::Joue && self.combat.is_none() { self.former(false); } if self.mode == Mode::Accueil && d != self.debout() { self.former(true); self.semer_bornes(); } }
    /// où se posent les plaintes : x, y, et 1 visée, 2 toutes visées, 4 calmée, 8 le bon remède
    pub fn plaintes_ou(&self) -> Vec<f64> { if self.combat.is_none() { return vec![]; } let c = self.choix.is_some(); let min = if self.debout() { 196. } else if self.h < 480. { 140. } else if self.gros() { 172. } else { 150. }; self.r.iter().flat_map(|&r| { let [x, y] = self.ecran(self.sur_tete(r, 1.04)); let (un, tous) = (self.vise_un(), self.vise_tous()); let n = (c && un && self.cible == Some(r)) as u8 + 2 * (c && tous) as u8 + 4 * (self.pv(r) <= 0.) as u8 + 8 * (c && (un || tous) && self.juste(r)) as u8; [x, y.max(min), n as f64] }).collect() }
}
/// `fichier` : le relevé commun, puis celui d'un pays au moins, bout à bout
pub fn ouvrir(fichier: &[u8], graine: u64, leger: bool, aspect: f64) -> Result<Jeu, String> { Ok(Jeu::nouveau(Monde::ouvrir(fichier)?, graine, leger, aspect)) }
