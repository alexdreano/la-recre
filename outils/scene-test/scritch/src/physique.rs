//! Les objets de la table : attraper, lâcher, faire rouler. Les chocs sont calculés par Rapier ; un objet qu'on tient ou qui vole suit son chemin tout seul.
use crate::{atelier::*, outils::{CAMELEON, Fiche, Forme}, supports::{bombe, contour}}; use libm::{atan2, hypot, sin}; use rapier3d::{na, prelude::*}; use std::{f64::consts::PI, sync::Mutex}; use vivant::{Faits, M, Mat, Monde, N, Q, V, borne, composer, inverse, point, qentre, qmul, qtourne};
const PAS: f64 = 1. / 60.;
/// en route vers sa place ; `rebond` : il tombe au lieu de planer
#[derive(Clone, Copy)] struct Vol { a: V, ra: Q, p: V, r: Q, t: f64, duree: f64, arc: f64, rebond: bool, toc: bool }
pub struct Objet { pub f: Fiche, pub n: N, ombre: N, m_ombre: Mat, pub pos: V, pub rot: Q, pp: V, pr: Q, /// sa place sur la table
    pub hp: V, pub hr: Q, pub vit: V, vp: V, lev: f64, /// sous la souris
    pub vu: bool, vol: Option<Vol>, pub ech: f64, corps: Option<RigidBodyHandle>, col: Option<ColliderHandle> }
impl Objet { pub fn vole(&self) -> bool { self.vol.is_some() } pub fn solide(&self) -> bool { self.corps.is_some() } pub fn pan(&self) -> f64 { self.pos.0 / 9. } }
#[derive(Clone, Copy)] pub struct Prise { pub o: usize, cap: f64, pub but: V }
/// ce sur quoi les ombres se posent : la feuille et la palette
#[derive(Clone, Copy, Debug)] pub struct Sol { pub p: V, pub q: Q, pub e: f64, pub dims: [f64; 2], pub ep: f64, pub galet: bool, /// palette : centre, demi-mesures
    pub palette: [f64; 4] }
impl Sol {
    pub fn place(&self) -> M { composer(self.p, self.q, V(self.e, self.e, self.e)) }
    /// le dessus de la feuille, en unités de la feuille
    pub fn surface(&self, x: f64, z: f64) -> f64 { if self.galet { self.ep * 0.45 + bombe(x, z, self.dims[0], self.dims[1]) * self.ep * 0.55 } else { self.ep } }
    /// un point du dessin, au-dessus de la feuille
    pub fn monde(&self, x: f64, y: f64, haut: f64) -> V { point(&self.place(), V(x, self.surface(x, -y) + haut, -y)) }
    pub fn haut(&self, inv: &M, place: &M, x: f64, z: f64) -> f64 { let p = point(inv, V(x, 0., z)); let [l, h] = self.dims; if p.0.abs() < l / 2. && p.2.abs() < h / 2. { if self.galet && bombe(p.0, p.2, l, h) <= 0. { return 0.; } return point(place, V(p.0, self.surface(p.0, p.2), p.2)).1; } let [a, b, c, d] = self.palette; if (x - a).abs() < c && (z - b).abs() < d { 0.2 } else { 0. } }
}
#[derive(Default)] struct Chocs(Mutex<Vec<(ColliderHandle, ColliderHandle)>>);
impl EventHandler for Chocs { fn handle_collision_event(&self, _: &RigidBodySet, _: &ColliderSet, e: CollisionEvent, _: Option<&ContactPair>) { if let CollisionEvent::Started(a, b, _) = e { self.0.lock().unwrap().push((a, b)); } } fn handle_contact_force_event(&self, _: Real, _: &RigidBodySet, _: &ColliderSet, _: &ContactPair, _: Real) {} }
#[derive(Default)] struct Table { tuyau: PhysicsPipeline, regle: IntegrationParameters, iles: IslandManager, large: DefaultBroadPhase, fin: NarrowPhase, corps: RigidBodySet, cols: ColliderSet, j: ImpulseJointSet, mj: MultibodyJointSet, ccd: CCDSolver, fixes: Vec<ColliderHandle> }
pub struct Physique { pub objets: Vec<Objet>, t: Option<Table>, pub prise: Option<Prise>, pub main: Option<usize>, murs: Vec<Mur>, decor: Vec<Collider>, pub sol: Sol, reste: f64 }
fn v3(v: V) -> Vector<Real> { vector![v.0 as f32, v.1 as f32, v.2 as f32] } fn v(a: &Vector<Real>) -> V { V(a.x as f64, a.y as f64, a.z as f64) }
fn rot(q: Q) -> Rotation<Real> { na::UnitQuaternion::from_quaternion(na::Quaternion::new(q[3] as f32, q[0] as f32, q[1] as f32, q[2] as f32)) } fn iso(p: V, q: Q) -> Isometry<Real> { Isometry::from_parts(v3(p).into(), rot(q)) } fn lu(i: &Isometry<Real>) -> (V, Q) { let r = i.rotation.quaternion(); (v(&i.translation.vector), [r.i as f64, r.j as f64, r.k as f64, r.w as f64]) }
fn nuage(p: impl Iterator<Item = V>) -> Vec<Point<Real>> { p.map(|v| Point::from(v3(v))).collect() }
fn coque(f: &Fiche, ech: f64) -> ColliderBuilder {
    match f.forme {
        Forme::Capsule { l, r, dx } => ColliderBuilder::capsule_x((l / 2. - r) as f32, r as f32).translation(vector![dx as f32, 0., 0.]), Forme::Pave { x, y, z, r } => ColliderBuilder::round_cuboid(x as f32, y as f32, z as f32, r as f32), Forme::Cylindre { l, r } => ColliderBuilder::cylinder((l / 2.) as f32, r as f32).rotation(vector![0., 0., std::f32::consts::FRAC_PI_2]),
        Forme::Prisme { l, r } => { let p = (0..6).flat_map(|i| { let a = i as f64 / 6. * 2. * PI + PI / 6.; let (y, z) = (libm::cos(a) * r, sin(a) * r); [V(-l / 2., y, z), V(l / 2. - 0.27, y, z)] }).chain([V(l / 2., 0., 0.)]); ColliderBuilder::convex_hull(&nuage(p)).unwrap_or_else(|| ColliderBuilder::capsule_x((l / 2. - r) as f32, r as f32)) }
        Forme::Cameleon => { let p = [(0.6, 0.02, 0.4), (0.6, 0.02, -0.75), (0.45, 0.9, -0.1), (0.45, 1.25, 0.1), (0.3, 0.9, 0.55), (0.3, 0.3, 0.5), (0.35, 0.4, -0.8)]; let p = p.into_iter().flat_map(|(x, y, z)| [V(x, y - 0.5, z), V(-x, y - 0.5, z)]).chain([V(-1.05, -0.45, -0.9), V(-1.05, -0.3, -0.4)]).map(|v| v * ech); ColliderBuilder::convex_hull(&nuage(p)).unwrap_or_else(|| ColliderBuilder::ball(0.5)) }
    }.density(f.dens as f32).friction(f.frot as f32).restitution(f.reb as f32).active_events(ActiveEvents::COLLISION_EVENTS)
}
/// la feuille, la palette et le bocal sont solides ; `cadre` : largeur du cadre ; `bocal` : place et taille
pub fn decor(s: &Sol, cadre: f64, palette: [f64; 2], k: f64, bocal: (V, f64)) -> Vec<Collider> {
    let mut l = vec![]; let [a, b] = s.dims; let e = s.e; let fini = |c: ColliderBuilder| c.friction(0.55).restitution(0.2).build(); let boite = |x: f64, y: f64, z: f64, p: V| fini(ColliderBuilder::cuboid((x * e) as f32, (y * e) as f32, (z * e) as f32).position(iso(qtourne(s.q, p * e) + s.p, s.q)));
    if s.galet { let p = (0..26).flat_map(|i| { let q = i as f64 / 26. * 6.283; let k = 0.99 * contour(q) / 2.; let (x, z) = (libm::cos(q) * k * a, sin(q) * k * b); [V(x, s.ep * 0.45, z), V(x * 0.72, s.ep * 0.86, z * 0.72), V(x * 0.8, 0.01, z * 0.8)] }); if let Some(c) = ColliderBuilder::convex_hull(&nuage(p)) { l.push(fini(c.translation(vector![s.p.0 as f32, 0., s.p.2 as f32]))); } }
    else { l.push(boite(a / 2., s.ep / 2. + 0.4, b / 2., V(0., s.ep / 2. - 0.4, 0.))); if cadre > 0. { for g in [-1., 1.] { l.push(boite(a / 2. + cadre, s.ep / 2. + 0.47, cadre / 2., V(0., s.ep / 2. - 0.32, g * (b / 2. + cadre / 2.)))); l.push(boite(cadre / 2., s.ep / 2. + 0.47, b / 2., V(g * (a / 2. + cadre / 2.), s.ep / 2. - 0.32, 0.))); } } }
    let [x, z, ..] = s.palette; l.push(fini(ColliderBuilder::round_cuboid((palette[0] * k / 2. - 0.05) as f32, 0.12, (palette[1] * k / 2. - 0.05) as f32, 0.05).translation(vector![x as f32, 0.1, z as f32]))); let (p, g) = bocal; l.push(fini(ColliderBuilder::cylinder((0.48 * g) as f32, (0.56 * g) as f32).translation(vector![p.0 as f32, (0.48 * g) as f32, p.2 as f32]))); l
}
impl Table {
    fn fixer(&mut self, murs: &[Mur], decor: &[Collider]) { for c in std::mem::take(&mut self.fixes) { self.cols.remove(c, &mut self.iles, &mut self.corps, false); } for m in murs { let c = ColliderBuilder::cuboid((m.l + 2.) as f32, 1.5, m.n as f32).position(iso(V(m.p.0, 1.2, m.p.2), q(0., m.cap, 0.))).friction(0.3).restitution(0.35); self.fixes.push(self.cols.insert(c)); } for d in decor { self.fixes.push(self.cols.insert(d.clone())); } }
    fn genre(&mut self, o: &Objet, g: RigidBodyType) { if let Some(b) = o.corps.and_then(|c| self.corps.get_mut(c)) { b.set_body_type(g, true); } }
    fn poser(&mut self, o: &Objet, dort: bool) { if let Some(b) = o.corps.and_then(|c| self.corps.get_mut(c)) { b.set_position(iso(o.pos, o.rot), true); b.set_linvel(vector![0., 0., 0.], true); b.set_angvel(vector![0., 0., 0.], true); if dort { b.sleep(); } } }
    fn suivre(&mut self, o: &Objet) { if let Some(b) = o.corps.and_then(|c| self.corps.get_mut(c)) { b.set_next_kinematic_position(iso(o.pos, o.rot)); } }
    fn sensible(&mut self, o: &Objet, oui: bool) { if let Some(c) = o.col.and_then(|c| self.cols.get_mut(c)) { c.set_sensor(oui); } }
}
impl Physique {
    pub fn nouvelle(m: &Monde, fiches: &[Fiche], noeuds: &[N]) -> Physique { let ombres = m.liste("ombres"); let z = V(0., 0., 0.); let u = [0., 0., 0., 1.]; Physique { objets: fiches.iter().zip(noeuds).zip(&ombres).map(|((f, n), o)| Objet { f: *f, n: *n, ombre: *o, m_ombre: m.mat_de(*o), pos: z, rot: u, pp: z, pr: u, hp: z, hr: u, vit: z, vp: z, lev: 0., vu: false, vol: None, ech: 1., corps: None, col: None }).collect(), t: None, prise: None, main: None, murs: vec![], decor: vec![], sol: Sol { p: z, q: u, e: 1., dims: [8.8, 6.6], ep: 0., galet: false, palette: [0.; 4] }, reste: 0. } }
    /// les chocs commencent quand tout est arrivé à sa place
    fn brancher(&mut self) {
        let mut t = Table::default(); t.regle.dt = PAS as f32; t.regle.num_solver_iterations = std::num::NonZeroUsize::new(6).unwrap(); t.cols.insert(ColliderBuilder::cuboid(40., 1., 40.).translation(vector![0., -1., 0.]).friction(0.7).restitution(0.2)); t.fixer(&self.murs, &self.decor);
        for o in &mut self.objets { let b = t.corps.insert(RigidBodyBuilder::dynamic().position(iso(o.pos, o.rot)).ccd_enabled(true).angular_damping(o.f.tourne as f32).linear_damping(0.12)); o.corps = Some(b); o.col = Some(t.cols.insert_with_parent(coque(&o.f, o.ech), b, &mut t.corps)); t.corps[b].sleep(); } self.t = Some(t); if let Some(i) = self.main { self.en_main(i, true); }
    }
    /// sa taille a changé
    pub fn reformer(&mut self, i: usize) { let Some(t) = &mut self.t else { return }; let o = &mut self.objets[i]; if let Some(c) = o.col.take() { t.cols.remove(c, &mut t.iles, &mut t.corps, false); } o.col = Some(t.cols.insert_with_parent(coque(&o.f, o.ech), o.corps.unwrap(), &mut t.corps)); }
    /// tout se range à sa place, d'un coup
    pub fn placer(&mut self, murs: Vec<Mur>, decor: Vec<Collider>) { self.murs = murs; self.decor = decor; if let Some(t) = &mut self.t { t.fixer(&self.murs, &self.decor); } for i in 0..self.objets.len() { let main = self.main == Some(i); let o = &mut self.objets[i]; o.vol = None; (o.pos, o.rot, o.pp, o.pr) = (o.hp, o.hr, o.hp, o.hr); if let Some(t) = &mut self.t { if !main { t.genre(o, RigidBodyType::Dynamic); } t.poser(o, true); } } }
    /// le support a changé sans que rien d'autre bouge
    fn voler(&mut self, i: usize, duree: f64, dans: f64, arc: f64, rebond: bool) { let o = &mut self.objets[i]; o.vol = Some(Vol { a: o.pos, ra: o.rot, p: o.hp, r: o.hr, t: -dans, duree, arc, rebond, toc: false }); if let Some(t) = &mut self.t { t.genre(&self.objets[i], RigidBodyType::KinematicPositionBased); } }
    /// l'arrivée : tout tombe du ciel
    pub fn tomber(&mut self, i: usize, haut: f64, dans: f64) { let o = &mut self.objets[i]; o.pos.1 = haut; o.pp = o.pos; self.voler(i, 0.62, dans, 1., true); }
    pub fn rentrer(&mut self, i: usize, dans: f64, arc: f64, duree: f64) { let o = &self.objets[i]; if o.vol.is_some() || (o.pos - o.hp).long() < 0.05 && ecart(o.rot, o.hr) < 0.05 { return; } self.voler(i, duree, dans, arc, false); }
    pub fn rentre(&mut self, i: usize, dans: f64) { self.rentrer(i, dans, 0.9, 0.5); }
    fn en_main(&mut self, i: usize, oui: bool) { let Some(t) = &mut self.t else { return }; let o = &self.objets[i]; if o.corps.is_none() { return; } t.sensible(o, oui); if oui { t.genre(o, RigidBodyType::KinematicPositionBased); } else if o.vol.is_none() { t.genre(o, RigidBodyType::Dynamic); t.poser(o, false); } }
    pub fn prendre(&mut self, i: Option<usize>) { if self.main == i { return; } if let Some(a) = self.main.take() { if let Some(t) = &mut self.t { t.sensible(&self.objets[a], false); } self.objets[a].vol = None; self.rentrer(a, 0., 0.7, 0.42); if self.objets[a].vol.is_none() { self.en_main(a, false); } } if let Some(i) = i { self.objets[i].vol = None; self.main = Some(i); self.en_main(i, true); } }
    pub fn saisir(&mut self, i: usize, but: V, f: &mut Faits) -> bool { let Some(t) = &mut self.t else { return false }; let o = &mut self.objets[i]; if o.vol.take().is_some() { t.genre(o, RigidBodyType::Dynamic); } let x = qtourne(o.rot, V(1., 0., 0.)); self.prise = Some(Prise { o: i, cap: atan2(-x.2, x.0), but }); let b = &mut t.corps[o.corps.unwrap()]; b.set_gravity_scale(0., true); b.set_angular_damping(4.); f.dire_mot("choc", &[o.f.son], &[o.f.ton + 3., 0.3, o.pan()]); true }
    /// l'objet lâché, et sa vitesse
    pub fn lacher(&mut self, de: &mut vivant::De, f: &mut Faits) -> Option<(usize, f64)> { let p = self.prise.take()?; let o = &self.objets[p.o]; let b = self.t.as_mut()?.corps.get_mut(o.corps?)?; b.set_gravity_scale(1., true); b.set_angular_damping(o.f.tourne as f32); let l = v(b.linvel()); b.set_linvel(v3(V(borne(l.0, -16., 16.), borne(l.1, -8., 5.), borne(l.2, -16., 16.))), true); let k = hypot(l.0, l.2); if k > 6. { f.dire("vent", &[0.25, 0.1]); b.set_angvel(v3(V(l.2 * 0.5, de.entre(-5., 5.), -l.0 * 0.5)), true); } Some((p.o, k)) }
    pub fn pousser(&mut self, de: &mut vivant::De, i: usize, d: V, a: f64) { let o = &self.objets[i]; if o.vol.is_some() || self.main == Some(i) { return; } let Some(b) = self.t.as_mut().and_then(|t| t.corps.get_mut(o.corps?)) else { return }; b.wake_up(true); let l = v(b.linvel()) + d; b.set_linvel(v3(l), true); if a > 0. { b.set_angvel(v3(V(de.entre(-a, a), de.entre(-a, a), de.entre(-a, a))), true); } }
    /// un coup sur la table : ce qui est autour tressaute
    pub fn toquer(&mut self, de: &mut vivant::De, p: V, k0: f64) { for i in 0..self.objets.len() { let o = self.objets[i].pos; let (dx, dz) = (o.0 - p.0, o.2 - p.2); let d = hypot(dx, dz); if d < 3.2 { let k = (1. - d / 3.2) * k0; self.pousser(de, i, V(dx / (d + 0.2) * 2.2 * k, 6.2 * k, dz / (d + 0.2) * 2.2 * k), 3. * k); } } }
    /// combien de tours il a fait sur le côté : 1 debout, −1 sur le dos
    pub fn debout(&self, i: usize) -> f64 { qtourne(self.objets[i].rot, V(0., 1., 0.)).1 }
    fn mener(&mut self) { let Some(p) = self.prise else { return }; let o = &self.objets[p.o]; let sol = self.sol; let place = sol.place(); let y = 0.8 + o.f.dim[1] / 2. + sol.haut(&inverse(&place), &place, p.but.0, p.but.2); let c = dedans(V(p.but.0, y, p.but.2), &self.murs, o.f.dim[0].min(o.f.dim[2]) / 2. + 0.05); let Some(b) = self.t.as_mut().and_then(|t| t.corps.get_mut(o.corps?)) else { return }; let (ici, r) = lu(b.position()); let mut w = (c - ici) * 13.; let l = w.long(); if l > 26. { w = w * (26. / l); } b.set_linvel(v3(w), true);
        let mut e = qmul(qmul(q(borne(w.2 * 0.035, -0.5, 0.5), 0., borne(-w.0 * 0.035, -0.5, 0.5)), q(0., p.cap, 0.)), qinv(r)); if e[3] < 0. { e = e.map(|v| -v); } b.set_angvel(v3(V(e[0] * 22., e[1] * 22., e[2] * 22.)), true); }
    fn pas(&mut self, dt: f64, f: &mut Faits) {
        for o in &mut self.objets { (o.pp, o.pr) = (o.pos, o.rot); if let (Some(t), Some(c)) = (&self.t, o.corps) { o.vp = v(t.corps[c].linvel()); } }
        for i in 0..self.objets.len() { let o = &mut self.objets[i]; let Some(w) = &mut o.vol else { continue }; w.t += dt; if w.t < 0. { continue; } let k = (w.t / w.duree).min(1.); let e = if w.rebond { if k < 0.62 { (k / 0.62) * (k / 0.62) } else { 1. - 0.1 * sin((k - 0.62) / 0.38 * PI) } } else { k * k * (3. - 2. * k) }; o.pos = vmel(w.a, w.p, e); if !w.rebond { o.pos.1 += sin(k * PI) * w.arc; } o.rot = qentre(w.ra, w.r, if w.rebond { (k * 1.7).min(1.) } else { e }); let mut son = None; if w.rebond && !w.toc && k > 0.6 { w.toc = true; son = Some(0.4); } let fin = k >= 1.; if fin { if !w.rebond { son = Some(0.28); } o.vol = None; } if let Some(s) = son { f.dire_mot("choc", &[o.f.son], &[o.f.ton, s, o.pan()]); }
            if let Some(t) = &mut self.t { let o = &self.objets[i]; t.suivre(o); if fin { t.genre(o, RigidBodyType::Dynamic); t.poser(o, true); } } }
        if self.t.is_none() { if self.objets.iter().all(|o| o.vol.is_none()) { self.brancher(); } return; } self.mener(); let t = self.t.as_mut().unwrap(); if let Some(i) = self.main { t.suivre(&self.objets[i]); }
        let c = Chocs::default(); t.tuyau.step(&vector![0., -26., 0.], &t.regle, &mut t.iles, &mut t.large, &mut t.fin, &mut t.corps, &mut t.cols, &mut t.j, &mut t.mj, &mut t.ccd, None, &(), &c);
        for (a, b) in c.0.into_inner().unwrap() { let qui = |c| self.objets.iter().position(|o| o.col == Some(c)); let (a, b) = (qui(a), qui(b)); let Some(o) = a.or(b) else { continue }; if a.is_some() && a == self.main || b.is_some() && b == self.main { continue; } let deux = a.zip(b); let w = match deux { Some((a, b)) => (self.objets[a].vp - self.objets[b].vp).long(), None => { let v = self.objets[o].vp; v.1.abs().max(hypot(v.0, v.2) * 0.6) } }; if w < 0.9 { continue; } let s = match deux { Some((_, b)) if self.objets[b].f.son == "verre" => b, _ => o }; let s = &self.objets[s].f; f.dire_mot("choc", &[s.son], &[s.ton + if deux.is_some() { 2. } else { 0. }, borne((w - 0.6) / 13., 0.06, 1.), self.objets[o].pan()]); }
        for (i, o) in self.objets.iter_mut().enumerate() { if o.vol.is_some() || self.main == Some(i) { continue; } let Some(b) = o.corps.and_then(|c| t.corps.get(c)) else { continue }; (o.pos, o.rot) = lu(b.position()); o.vit = v(b.linvel()); let p = o.pos; let g = dedans(V(p.0, 0., p.2), &self.murs, -0.5); let perdu = !(p.1 > -1. && p.1 < 14.) || hypot(g.0 - p.0, g.2 - p.2) > 0.01 && self.prise.is_none_or(|p| p.o != i); if perdu { o.pos = V(o.hp.0 * 0.85, 5., o.hp.2 * 0.85); o.rot = o.hr; o.pp = o.pos; t.poser(o, false); f.dire("glisse", &[700., 300., 0.4, 0.09]); } }
    }
    pub fn avancer(&mut self, dt: f64, f: &mut Faits) { self.reste = (self.reste + dt).min(PAS * 4.); while self.reste >= PAS { self.pas(PAS, f); self.reste -= PAS; } }
    /// pose les objets et leurs ombres douces ; vrai si l'un d'eux a bougé
    pub fn habiller(&mut self, m: &mut Monde, dt: f64) -> bool {
        let a = self.reste / PAS; let mut bouge = false; let (sol, place) = (self.sol, self.sol.place()); let inv = inverse(&place); for (i, o) in self.objets.iter_mut().enumerate() { let main = self.main == Some(i); let (mut p, r) = if main { bouge = true; (o.pos, o.rot) } else { if (o.pp - o.pos).long() > 3e-5 || ecart(o.pr, o.rot) > 1e-4 { bouge = true; } let lv = if o.vu { 0.09 } else { 0. }; o.lev += (lv - o.lev) * (dt * 16.).min(1.); if (lv - o.lev).abs() > 0.003 { bouge = true; } (vmel(o.pp, o.pos, a), qentre(o.pr, o.rot, a)) }; if !main { p.1 += o.lev; } m[o.n].p = p; m[o.n].q = Some(r);
            let x = qtourne(r, V(1., 0., 0.)); let y0 = sol.haut(&inv, &place, p.0, p.2); let b = (p.1 - y0 - o.f.dim[1] / 2.).max(0.); let k = 1. + b * 0.3; let l = o.f.dim[2] + (o.f.dim[0] - o.f.dim[2]) * hypot(x.0, x.2); let s = &mut m[o.ombre]; s.p = V(p.0 + b * 0.3, y0 + 0.02, p.2 + b * 0.15); s.r = V(0., atan2(-x.2, x.0), 0.); s.q = None; s.e = V(l * 1.28 * k, 1., o.f.dim[2] * 1.5 * k); m.regler(o.m_ombre, "opacity", &[if main { 0.3 } else { 0.55 } * (1. - b / 1.5).max(0.)]); } bouge
    }
    /// ce qui est en jeu, pour les essais : rien ne doit sortir de la table
    pub fn sain(&self) -> bool { self.objets.iter().all(|o| o.pos.long().is_finite() && o.pos.long() < 60. && o.rot.iter().all(|v| v.is_finite())) } pub fn cameleon(&self) -> &Objet { &self.objets[CAMELEON] }
}
