//! Le théâtre : les acteurs, l'anneau, ce qui bouge, et ce que la page doit savoir. Une scène est une fonction `async` : elle attend un moment, ou que quelque chose soit vrai ; le théâtre la réveille à chaque image.
use crate::{aventure::*, corps::{*, Ami, Ronchon}, effets::{*, Effets}, lieux::{*, Pays}, regles::*, tables::*}; use serde_json::{Value, json}; use std::{cell::{Cell, RefCell}, f64::consts::PI, future::Future, pin::Pin, rc::Rc, task::{Context, Poll}}; use vivant::{*, N};
pub type A = usize; pub type Fin = Rc<Cell<bool>>;
pub enum Corps { Ami(Ami), Eux(Ronchon), Rien }
/// quelqu'un : un corps, une place, un but. `d` : son rang dans le combat
pub struct Acteur { pub id: Id, pub heros: bool, pub corps: Corps, pub d: Option<usize>, pub i: usize, pub x: f64, pub z: f64, pub x0: f64, pub z0: f64, pub ry: f64, pub saut: f64, pub vrille: f64, pub but: Option<[f64; 3]>, pub cmd: Cmd, pub cible: Option<A>, pub humeur: Option<Hu>, pub regard: Option<f64>, pub calme: bool, pub poste: Option<(f64, f64)>, pub bond: f64, pub choc: f64 }
impl Acteur { pub fn g(&self) -> Option<N> { match &self.corps { Corps::Ami(a) => Some(a.g), Corps::Eux(r) => Some(r.g), Corps::Rien => None } } }
/// un cercle qui se referme : on appuie quand il touche le centre. `e` : l'écart, une fois qu'on a appuyé
pub struct Anneau { pub cib: A, pub duree: f64, pub rouge: bool, t: Cell<f64>, note: Cell<usize>, fini: Cell<bool>, e: Cell<Option<f64>> }
impl Anneau { pub fn fini(&self) -> bool { self.fini.get() } pub fn note(&self) -> usize { self.note.get() } }
type Bouge = Box<dyn FnMut(&mut Th, f64) -> bool>;
#[derive(Clone, Copy)] pub struct Vue { pub nom: Id, pub a: A, pub b: A }
/// la partie s'ouvre, se joue, attend, est finie
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Mode { Accueil, Joue, Pause, Fin }
pub struct Th {
    pub m: Monde, pub de: De, pub leger: bool, pub l: f64, pub h: f64, pub t: f64, pub mode: Mode, pub phase: Id, /// des robots : la chance de réussir un anneau
    pub auto: Option<f64>, pub faits: Vec<Value>, pub c: usize, pub pays: Option<Pays>, pub lampes: Lampes, pub rendu: Rendu, pub cam: Camera, pub oeil: crate::cameras::Oeil, pub vue: Vue, pub libre: bool,
    pub acteurs: Vec<Acteur>, pub g: Vec<A>, pub r: Vec<A>, pub anciens: Vec<A>, pub vendeur: Option<A>, pub amis: Vec<(Id, A)>, pub reserve: Reserve, pub fx: Effets, pub acc: Accessoires, bulles: Vec<(N, f64)>, pub bornes: Vec<(N, N, N)>, bouges: Vec<(Bouge, Fin)>,
    pub p: Partie, pub combat: Option<Combat>, pub choix: Option<A>, pub geste: Id, pub cible: Option<A>, pub valide: bool, pub an: Option<Rc<Anneau>>, pub lance: Option<Lance>, pub vus: Vec<Option<Vec<usize>>>, pub agi: usize, pub attaque: Option<Attaque>, pub victimes: Vec<A>, pub vise: Option<Fin>,
    pub spot: usize, pub secousse: f64, pub gel: f64, pub soleil: f64, pub soleil_but: f64, pub nuit: f64, pub nuit_but: f64, pub px: f64, pub garde: Option<(&'static Etape, bool)>, pub menu: bool, pub reponse: Option<String>, /// une réplique attend qu'on la passe ; depuis quand
    pub suite: Option<f64>, pub passe: bool, /// on attend un ordre sur le sentier
    pub attend_ordre: bool, pub ordre: Option<String>, pub net: f64, pub vu_ultime: bool }
/// ce qu'une scène tient en main : le théâtre, emprunté le temps d'un geste seulement
#[derive(Clone)] pub struct C { pub t: Rc<RefCell<Th>>, pub dt: Rc<Cell<f64>> }
struct Attends { reste: f64, arme: bool, dt: Rc<Cell<f64>> }
impl Future for Attends { type Output = f64; fn poll(mut self: Pin<&mut Self>, _: &mut Context) -> Poll<f64> { if !self.arme { self.arme = true; return Poll::Pending; } self.reste -= self.dt.get(); if self.reste > 0. { Poll::Pending } else { Poll::Ready(self.dt.get()) } } }
impl C {
    pub fn f<X>(&self, f: impl FnOnce(&mut Th) -> X) -> X { f(&mut self.t.borrow_mut()) }
    /// rend la durée de l'image où l'on reprend
    pub fn attends(&self, s: f64) -> impl Future<Output = f64> + use<> { Attends { reste: s, arme: false, dt: self.dt.clone() } }
    pub async fn jusque(&self, mut vrai: impl FnMut(&mut Th) -> bool) { std::future::poll_fn(|_| if vrai(&mut self.t.borrow_mut()) { Poll::Ready(()) } else { Poll::Pending }).await }
    pub async fn arrive(&self, a: A) { self.jusque(|t| t.acteurs[a].but.is_none()).await }
    pub async fn note(&self, a: &Rc<Anneau>) { self.jusque(|_| a.fini()).await }
    pub fn anime(&self, f: impl FnMut(&mut Th, f64) -> bool + 'static) -> Fin { self.f(|t| t.anime(f)) }
}
pub fn part(u: f64, a: f64, b: f64) -> f64 { ((u - a) / (b - a)).clamp(0., 1.) }
/// la patte droite, puis la gauche
pub fn deux(a: [f64; 3], b: [f64; 3]) -> Option<[V; 2]> { Some([V::from(a), V::from(b)]) }
impl Th {
    pub fn neuf(mut m: Monde, graine: u64, leger: bool, aspect: f64) -> Th {
        let c = T.pays.iter().position(|p| m.lieux.iter().any(|l| l.nom == p.id)).expect("aucun pays dans le relevé"); let fx = Effets::neufs(&mut m, leger, graine ^ 77); let bulles = m.liste("bulles").into_iter().map(|n| (n, 0.)).collect(); let cam = m.camera("cam"); let lampes = Lampes::neuves(&m); let rendu = Rendu { eclat: 0.6, sat: 1., expo: 1., ombre: [0.; 3] };
        let mut t = Th { l: 840. * aspect, h: 840., de: De::nouveau(graine), leger, t: 0., mode: Mode::Accueil, phase: "accueil", auto: None, faits: vec![], c, pays: None, lampes, rendu, cam, oeil: Default::default(), vue: Vue { nom: "accueil", a: 0, b: 0 }, libre: false, acteurs: vec![], g: vec![], r: vec![], anciens: vec![], vendeur: None, amis: vec![], reserve: Default::default(), fx, acc: Default::default(), bulles, bornes: vec![], bouges: vec![], p: Partie::neuve(1), combat: None, choix: None, geste: "guili", cible: None, valide: false, an: None, lance: None, vus: vec![], agi: 0, attaque: None, victimes: vec![], vise: None, spot: 0, secousse: 0., gel: 0., soleil: 0.9, soleil_but: 0.9, nuit: 0., nuit_but: 0., px: 0., garde: None, menu: false, reponse: None, suite: None, passe: false, attend_ordre: false, ordre: None, net: 20., vu_ultime: false, m };
        t.pays = Some(Pays::ouvrir(&mut t.m, c)); let b = t.m.n("borne.g"); let p = t.m[b].parent.unwrap(); let (av, ap) = (t.m.n("borne.avant"), t.m.n("borne.apres")); t.bornes = (0..crate::tables::N).map(|i| if i == 0 { (b, av, ap) } else { let (n, l) = t.m.cloner(b, p); (n, l[&av], l[&ap]) }).collect(); t.accueil(None); t
    }
    /* ── Ce que la page entend et lit ── */
    pub fn dit(&mut self, v: Value) { self.faits.push(v); }
    pub fn son(&mut self, n: &str) { self.dit(json!(["son", n])); } pub fn son_n(&mut self, n: &str, i: usize) { self.dit(json!(["son", n, i])); } pub fn voix(&mut self, n: &str, id: Id) { self.dit(json!(["son", n, id])); }
    pub fn phase(&mut self, p: Id) { self.phase = p; self.dit(json!(["phase", p])); } pub fn air(&mut self, n: Id) { self.dit(json!(["air", n])); } pub fn voile(&mut self, c: &str) { self.dit(json!(["voile", c])); }
    pub fn muet(&mut self) { self.dit(json!(["phrase"])); } pub fn sauver(&mut self) { let p = self.p.json().to_string(); self.dit(json!(["sauver", p])); }
    /// un mot qui s'envole ; `t` : sa clé dans la page
    pub fn mot(&mut self, a: A, t: &str, cl: &str, n: f64) { self.dit(json!(["mot", a, t, cl, 0, n])); }
    pub fn dire(&mut self, a: A, t: &str, n: usize, s: f64) { self.dit(json!(["dire", a, t, n, s])); }
    /* ── Où l'on est ── */
    pub fn hauteur(&self, x: f64, z: f64) -> f64 { hauteur(self.c, x, z) } pub fn debout(&self) -> bool { self.l < self.h }
    pub fn haut(&self, a: A) -> f64 { match &self.acteurs[a].corps { Corps::Eux(r) => r.haut, _ => 1.2 } } pub fn large(&self, a: A) -> f64 { match &self.acteurs[a].corps { Corps::Eux(r) => r.r, _ => 0.4 } } pub fn gros(&self) -> bool { self.r.first().is_some_and(|r| self.haut(*r) > 2.) }
    pub fn sur_tete(&self, a: A, k: f64) -> V { let o = &self.acteurs[a]; V(o.x, self.hauteur(o.x, o.z) + o.saut + if o.heros { 1.45 } else { self.haut(a) } * k, o.z) }
    /// où cela tombe sur l'écran, en points
    pub fn ecran(&self, v: V) -> [f64; 2] { let p = self.cam.projeter(v); [(p.0 + 1.) / 2. * self.l, (1. - p.1) / 2. * self.h] }
    pub fn x0(&self) -> f64 { self.spot as f64 * PAS }
    pub fn poste(&self, i: usize) -> [f64; 2] { let d = self.debout(); if self.g.len() == 1 { if d { [-1.7, 0.5] } else { [-1.95, 0.3] } } else if d { [[-1.5, 1.25], [-2.45, 0.2], [-2.55, -1.]][i] } else { [[-1.75, 1.], [-2.75, -0.2], [-3., -1.65]][i] } }
    pub fn halte(&self, i: usize) -> [f64; 2] { if self.p.equipe.len() == 1 { [-1.5, 0.4] } else if self.debout() { [[-0.35, 0.85], [-1.2, 0.25], [-1.95, 0.9]][i] } else { [[-1.05, 0.7], [-2.25, 0.35], [-3.4, 0.6]][i] } }
    pub fn eux(&self, n: usize, i: usize) -> [f64; 2] { match (n, self.debout()) { (1, _) => [2.5, -0.3], (2, true) => [[2.2, 0.5], [2., -1.2]][i], (2, _) => [[2.9, 0.7], [1.75, -1.2]][i], (_, true) => [[2.2, 0.75], [2.4, -0.65], [1.9, -2.]][i], _ => [[3.15, 1.], [2.35, -0.5], [1.4, -1.9]][i] } }
    /* ── Les acteurs ── */
    pub fn acteur(&mut self, id: Id, heros: bool, corps: Corps) -> A { self.acteurs.push(Acteur { id, heros, corps, d: None, i: 0, x: 0., z: 0., x0: 0., z0: 0., ry: PI / 2., saut: 0., vrille: 0., but: None, cmd: Cmd::default(), cible: None, humeur: None, regard: None, calme: false, poste: None, bond: 0., choc: 0. }); self.acteurs.len() - 1 }
    pub fn grognon(&mut self, id: Id) -> A { let r = self.reserve.prendre(&mut self.m, id, &mut self.de); self.acteur(id, false, Corps::Eux(r)) }
    pub fn liberer(&mut self, a: A) { if let Corps::Eux(r) = std::mem::replace(&mut self.acteurs[a].corps, Corps::Rien) { self.reserve.rendre(&mut self.m, r); } }
    pub fn heros_de(&mut self, id: Id) -> A { let a = match self.amis.iter().find(|x| x.0 == id) { Some(x) => x.1, None => { let c = Ami::neuf(&mut self.m, id); let a = self.acteur(id, true, Corps::Ami(c)); self.amis.push((id, a)); a } }; self.acteurs[a].d = None; self.montrer(a, true); a }
    pub fn montrer(&mut self, a: A, oui: bool) { if let Some(g) = self.acteurs[a].g() { self.m[g].vu = oui; } } pub fn visible(&self, a: A) -> bool { self.acteurs[a].g().is_some_and(|g| self.m[g].vu) }
    pub fn pose(&mut self, a: A, x: f64, z: f64) { let o = &mut self.acteurs[a]; o.x = x; o.x0 = x; o.z = z; o.z0 = z; o.but = None; } pub fn aller(&mut self, a: A, x: f64, z: f64, v: f64) { self.acteurs[a].but = Some([x, z, v]); }
    pub fn etre(&self, a: A) -> Option<&Etre> { self.combat.as_ref().and_then(|c| c.tous.get(self.acteurs[a].d?)) } pub fn pv(&self, a: A) -> f64 { self.etre(a).map_or(1., |e| e.pv) } pub fn de(&self, d: usize) -> A { let n = self.g.len(); if d < n { self.g[d] } else { self.r[d - n] } }
    pub fn vivants(&self) -> Vec<A> { self.r.iter().copied().filter(|r| self.pv(*r) > 0.).collect() } pub fn heros(&self) -> Vec<A> { self.g.iter().copied().filter(|r| self.pv(*r) > 0.).collect() }
    fn bouger(&mut self, a: A, dt: f64) {
        let (combat, cible) = (self.combat.is_some(), self.acteurs[a].cible.map(|c| (self.acteurs[c].x, self.acteurs[c].z))); let (pv, dort, etonne) = self.etre(a).map_or((1., false, false), |e| (e.pv, e.e.a("dort"), e.e.a("etonne"))); let c = self.c; let o = &mut self.acteurs[a]; let mut vz = 0.;
        let mut ry = o.regard.unwrap_or(if o.heros { PI / 2. - 0.62 } else { -PI / 2. + 0.42 }); if let Some((x, z)) = cible { ry = libm::atan2(x - o.x, z - o.z); } if let Some([x, z, v]) = o.but { let (dx, dz) = (x - o.x, z - o.z); let l = dx.hypot(dz); let p = l.min(v * dt); if l > 0.001 { o.x += dx / l * p; o.z += dz / l * p; ry = libm::atan2(dx, dz); vz = v; } if l - p < 0.02 { o.but = None; } }
        let mut d = ry - o.ry; d -= (d / 2. / PI).round() * 2. * PI; o.ry += d * (1. - libm::exp(-dt * 11.)); let p = V(o.x, hauteur(c, o.x, o.z), o.z); let r = o.ry + o.vrille;
        if let Some(g) = o.g() { self.m[g].p = p; self.m[g].r.1 = r; }
        match &mut o.corps {
            Corps::Ami(b) => { let mut q = o.cmd; if combat && pv <= 0. { q = hu(Hu::Triste); } else if q.hu.is_none() { q.hu = if combat && dort { Some(Hu::Sonne) } else { o.humeur }; } b.anime(&mut self.m, dt, vz, o.saut, &q); }
            Corps::Eux(b) => { let mut q = o.cmd; q.vite |= vz > 0.; let h = q.hu.unwrap_or(if o.calme { Hu::Joie } else if etonne { Hu::Etonne } else { Hu::Grogne }); b.anime(&mut self.m, dt, o.calme, h, &q, &mut self.de); } Corps::Rien => {}
        }
    }
    /* ── Ce que les scènes demandent ── */
    pub fn anime(&mut self, f: impl FnMut(&mut Th, f64) -> bool + 'static) -> Fin { let fin = Fin::default(); self.bouges.push((Box::new(f), fin.clone())); fin }
    pub fn cmd(&mut self, a: A, c: Cmd) { self.acteurs[a].cmd = c; } pub fn hu(&mut self, a: A, h: Hu) { self.cmd(a, hu(h)); } pub fn repos(&mut self, a: A) { self.acteurs[a].cmd = Cmd::default(); self.acteurs[a].cible = None; } pub fn tous_repos(&mut self, l: &[A]) { for a in l { self.repos(*a); } }
    pub fn vue(&mut self, nom: Id, a: A, b: A) { self.vue = Vue { nom, a, b }; } pub fn plan(&mut self, nom: Id) { self.vue(nom, 0, 0); }
    pub fn jette(&mut self, n: usize, x: f64, y: f64, z: f64, o: J) { self.fx.jette(&mut self.m, n, x, y, z, o); } pub fn onde(&mut self, x: f64, y: f64, z: f64, t: f64, c: &str, face: bool) { self.fx.onde(&mut self.m, x, y, z, t, c, face); } pub fn ale(&mut self, a: f64, b: f64) -> f64 { self.de.entre(a, b) }
    pub fn secoue(&mut self, v: f64) { self.secousse = v; } pub fn lot(&mut self, n: Id, k: usize) -> Vec<N> { self.acc.neufs(&mut self.m, n, k) } pub fn objet(&mut self, n: Id) -> N { self.acc.lot(&mut self.m, n, 1)[0] } pub fn vu(&mut self, l: &[N], oui: bool) { for n in l { self.m[*n].vu = oui; if !oui { self.m[*n].taille(1.); } } }
    // celui qui agit, ou qui est visé, vient devant : personne ne le cache ; en rang quand cela touche toute l'équipe
    pub fn devant(&mut self, a: A) { let d = self.debout(); self.poster(a, self.x0() - if d { 0.4 } else { 1. }, if d { 1.4 } else { 1.25 }); }
    pub fn rang(&mut self, dos: bool) { let d = self.debout(); for (i, a) in self.g.clone().into_iter().enumerate() { let x = if dos { [-1.2, -2., -2.8] } else if d { [-1.35, -2.4, -3.45] } else { [-1.35, -2.5, -3.65] }[i] - if self.g.len() < 3 && !dos { 0.6 } else { 0. }; self.poster(a, self.x0() + x, if dos { [0.9, -0.1, -1.1] } else { [0.5, 0.35, 0.5] }[i]); } }
    pub fn poster(&mut self, a: A, x: f64, z: f64) { let o = &mut self.acteurs[a]; let p = (o.x0, o.z0); o.poste.get_or_insert(p); o.x0 = x; o.z0 = z; self.aller(a, x, z, 6.5); }
    pub fn rompre(&mut self) { for a in self.g.clone() { let o = &mut self.acteurs[a]; if let Some((x, z)) = o.poste.take() { o.x0 = x; o.z0 = z; o.regard = None; self.rentrer(a); } } } pub fn rentrer(&mut self, a: A) { let o = &mut self.acteurs[a]; o.cible = None; let (x, z) = (o.x0, o.z0); self.aller(a, x, z, 6.5); }
    /// place un objet dans la patte droite (0), la gauche (1) ou entre les deux (2)
    pub fn main(&mut self, a: A, i: usize, n: N, dy: f64, rz: f64) { let o = &self.acteurs[a]; let Corps::Ami(b) = &o.corps else { return }; let mut v = if i == 2 { (b.mains[0] + b.mains[1]) * 0.5 } else { b.mains[i] }; v.1 += o.saut; let (g, ry) = (b.g, o.ry); let v = self.m.du_monde(g, v); let q = &mut self.m[n]; q.p = V(v.0, v.1 + dy, v.2); q.r = V(0., ry, rz); q.q = None; }
    /// de la mauvaise humeur au-dessus d'un ami
    pub fn nuage(&mut self, a: A, n: usize) { let (x, z) = (self.acteurs[a].x, self.acteurs[a].z); self.jette(n, x, 1., z + 0.1, J { c: &["#5a5c9a", "#7a7cc0", "#3f4180"], t: 0.42, v: 1.6, h: 1.2, g: -0.3, vie: 0.9, gro: 0.8, fr: 3., ..J0 }); }
    pub fn anneau(&mut self, cib: A, duree: f64, rouge: bool) -> Rc<Anneau> { let a = Rc::new(Anneau { cib, duree, rouge, t: Cell::default(), note: Cell::default(), fini: Cell::default(), e: Cell::default() }); self.an = Some(a.clone()); self.phase("anneau"); self.dit(json!(["anneau", rouge])); a }
    fn tolerance(&self) -> f64 { let l = |e: &Etre| e.effets.large; 1. + match (&self.combat, self.lance.as_ref().map(|l| l.h).or(self.choix.and_then(|a| self.acteurs[a].d))) { (Some(c), Some(h)) => l(&c.tous[h]), (Some(c), _) => c.tous[..c.ne].iter().map(l).fold(0., f64::max), _ => 0. } }
    pub fn appuyer(&mut self) { let Some(a) = self.an.clone() else { return }; if a.e.get().is_some() { return; } let e = a.t.get() - a.duree; a.e.set(Some(e)); a.note.set(juger(e, self.tolerance())); if self.auto.is_none() { self.noter(&a); } }
    fn noter(&mut self, a: &Anneau) { let n = a.note.get(); self.dit(json!(["note", n])); self.son_n("anneau", n); if n > 0 { let p = self.sur_tete(a.cib, 0.55); self.onde(p.0, p.1, p.2 + 0.3, 2.2, if n > 1 { "#ffe27a" } else { "#ffffff" }, true); let dy = if self.h < 480. { 165 } else { 212 }; self.dit(json!(["mot", a.cib, if n > 1 { "parfait" } else { "bien" }, if n > 1 { "or" } else { "" }, dy, 0])); } }
    fn battre(&mut self, dt: f64) {
        let Some(a) = self.an.clone() else { return }; a.t.set(a.t.get() + dt); let t = a.t.get(); if let (Some(k), None, true) = (self.auto, a.e.get(), t >= a.duree) { a.note.set(if self.de.un() < k { 2 } else { 0 }); a.e.set(Some(0.)); self.noter(&a); }
        if (a.e.get().is_some() && t >= a.duree) || t > a.duree + BIEN * 0.75 { a.fini.set(true); if a.e.get().is_none() { a.note.set(0); a.e.set(Some(9.)); self.dit(json!(["note", 0])); self.son_n("anneau", 0); } self.an = None; self.phase("action"); self.dit(json!(["anneau_fin"])); }
    }
    /// où est l'anneau, et sa taille ; rien : une taille nulle
    pub fn rond(&self) -> [f64; 3] { let Some(a) = &self.an else { return [0.; 3] }; let [x, y] = self.ecran(self.sur_tete(a.cib, 0.55)); let t = a.t.get(); let t = match a.e.get() { Some(e) if e < 5. => t.min(a.duree + e), _ => t }; [x, y, 1. + (a.duree - t).max(0.) / a.duree * 2.1] }
    /* ── Une image ── */
    pub fn d(&self, dt: f64) -> f64 { if self.mode == Mode::Pause || self.gel > 0. { 0. } else { dt } }
    pub fn actifs(&self) -> bool { matches!(self.mode, Mode::Joue | Mode::Fin) }
    /// ce qui suit la scène en cours : les mouvements, les acteurs, le temps, la caméra
    pub fn vivre(&mut self, d: f64, dt: f64) {
        if self.actifs() { let mut l = std::mem::take(&mut self.bouges); l.retain_mut(|(f, fin)| !fin.get() && !f(self, d) && !fin.get()); l.append(&mut self.bouges); self.bouges = l; self.battre(d); }
        let tous: Vec<A> = self.amis.iter().map(|x| x.1).filter(|a| self.visible(*a)).collect();
        for &a in &tous { let o = &mut self.acteurs[a]; if o.bond > 0. { o.bond -= d; o.saut = libm::sin((1. - o.bond / 0.5) * PI).max(0.) * 0.95; if o.bond <= 0. { o.saut = 0.; } } if o.choc > 0. { o.choc -= d; let k = (o.choc / 0.75).max(0.); o.cmd = if k > 0. { Cmd { hu: Some(Hu::Sonne), penche: [libm::sin(k * 22.) * 0.1 * k, -0.3 * k], ..Default::default() } } else { Cmd::default() }; if o.but.is_none() { o.x = o.x0 - libm::sin((k * 1.1).min(1.) * PI) * 0.4; } } }
        if d > 0. { for a in tous.into_iter().chain(self.r.clone()).chain(self.anciens.clone()).chain(self.vendeur) { if self.visible(a) { self.bouger(a, d); } } }
        for i in 0..self.bulles.len() { let h = self.g.get(i).copied(); let on = h.is_some_and(|h| self.etre(h).is_some_and(|e| e.bulle > 0 && e.pv > 0.)); let (n, s) = &mut self.bulles[i]; *s = mel(*s, on as u8 as f64, 1. - libm::exp(-dt * 9.)); let (n, s) = (*n, *s); self.m[n].vu = s > 0.02; let Some(h) = h else { continue }; let (x, z, saut) = { let o = &self.acteurs[h]; (o.x, o.z, o.saut) }; let y = self.hauteur(x, z) + 0.82 + saut + libm::sin(self.t * 1.6 + i as f64) * 0.04; self.m[n].taille(0.92 * s); self.m[n].p = V(x, y, z); }
        self.soleil += borne(self.soleil_but - self.soleil, -dt * 0.4, dt * 0.32); self.nuit += borne(self.nuit_but - self.nuit, -dt * 1.6, dt * 1.6); if !self.g.is_empty() { self.px = self.milieu().0 + 2.; }
        if let Some(p) = &self.pays { self.rendu = p.meteo(&mut self.m, &self.lampes, self.soleil, self.nuit, self.px); if !p.fumees.is_empty() && self.de.un() < d * 2.4 { let f = p.fumees[((self.de.un() * p.fumees.len() as f64) as usize).min(p.fumees.len() - 1)]; if (f.0 - self.px).abs() < 18. { self.jette(1, f.0, f.1, f.2, J { c: &["#d9d2ea", "#c9c4de"], t: 0.34, v: 0.1, h: 0.9, g: -0.25, vie: 2.4, gro: 1.2, d: [0.3, 0.], fr: 0.3, sol: -9., ..J0 }); } } }
        let cam = self.cam; self.fx.anime(&mut self.m, d, &cam); if self.mode != Mode::Pause && !self.libre { self.filmer(dt); } let but = self.oeil.d + 8.; self.net += (but - self.net) * (1. - libm::exp(-dt * 4.)); if dt > 0.3 { self.net = but; }
    }
    /// le milieu de l'équipe
    pub fn milieu(&self) -> (f64, f64) { let k = self.g.len().max(1) as f64; self.g.iter().fold((0., 0.), |s, a| (s.0 + self.acteurs[*a].x / k, s.1 + self.acteurs[*a].z / k)) }
    /// plus rien en cours : ni combat, ni menu, ni geste
    pub fn vider(&mut self) {
        for a in std::mem::take(&mut self.r).into_iter().chain(std::mem::take(&mut self.anciens)) { self.liberer(a); } self.bouges.clear(); self.acc.cacher(&mut self.m); self.fx.vide(&mut self.m); self.an = None; self.choix = None; self.combat = None; self.lance = None; self.attaque = None; self.vise = None; self.menu = false; self.reponse = None; self.suite = None; self.passe = false; self.attend_ordre = false; self.ordre = None; self.garde = None; self.gel = 0.; self.nuit = 0.; self.nuit_but = 0.; self.ranger_decor();
        for &(_, a) in &self.amis { let o = &mut self.acteurs[a]; o.cmd = Cmd::default(); o.humeur = None; o.regard = None; o.cible = None; o.poste = None; o.saut = 0.; o.vrille = 0.; o.choc = 0.; o.bond = 0.; o.but = None; } self.dit(json!(["vide"]));
    }
    /// ni coffre, ni étal
    pub fn ranger_decor(&mut self) { for n in ["coffre.g", "etal"] { let n = self.m.n(n); self.m[n].vu = false; } if let Some(v) = self.vendeur { self.montrer(v, false); } }
}
