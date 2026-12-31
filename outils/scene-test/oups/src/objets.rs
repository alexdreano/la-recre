//! Tables, tabourets et bacs posés par dizaines ; plats, et ce qu'il en reste par terre ; obstacles, alertes. Tout est cloné sur les modèles du relevé.
use crate::{plateau::{Mets, Plat}, salle::*}; use libm::{atan2, hypot, sin}; use std::{collections::HashMap, f64::consts::PI}; use vivant::*;
const MAX: usize = 40;
/// chaque meuble en deux séries : de près, avec son ombre ; de loin, sans
pub struct Mobilier { lots: HashMap<String, Vec<[N; 2]>>, flammes: N, pts: N, pied: N }
impl Mobilier {
    pub fn nouveau(m: &mut Monde) -> Mobilier { let mut lots = HashMap::new(); for l in 0..3 { for c in (0..4).map(|v| format!("t{l}{v}")).chain([format!("s{l}")]).chain((0..3).map(|v| format!("b{l}{v}"))) { let q: Vec<[N; 2]> = (0..).map_while(|i| Some([m.cherche(&format!("lots.{c}.{i}.0"))?, m.cherche(&format!("lots.{c}.{i}.1"))?])).collect(); assert!(!q.is_empty(), "meuble {c} absent du relevé"); lots.insert(c, q); } } Mobilier { lots, flammes: m.n("flammes"), pts: m.n("pts"), pied: m.n("pied") } }
    /// refait seulement quand la liste change
    pub fn poser(&self, m: &mut Monde, s: &Service) {
        let mut n: HashMap<(String, usize), usize> = HashMap::new(); let tour = |a: f64| euler(V(0., a, 0.), *b"XYZ"); let un = V(1., 1., 1.); let (mut f, mut p) = (0, 0);
        let mut met = |m: &mut Monde, c: String, x: f64, z: f64, a: f64| { let l = &self.lots[&c]; let e = (z < s.z - 24.) as usize; let i = n.entry((c, e)).or_insert(0); if *i >= MAX { return; } let q = composer(V(x, 0., z), tour(a), un); for d in l { m.maille(d[e]).poser(*i, &q); } *i += 1; };
        for t in &s.tables { met(m, format!("t{}{}", t.l, t.var), t.x, t.z, if t.x < -2.5 { PI } else { 0. }); if p < MAX { m.maille(self.pied).poser(p, &composer(V(t.x, 0.012, t.z), tour(0.), un)); p += 1; } if t.var == 1 && f < MAX { m.maille(self.flammes).poser(f, &composer(V(t.x, 1.03, t.z), tour(0.), V(1., 1.9, 1.))); m.forme_de(self.pts).sommets("position")[f * 3..f * 3 + 3].copy_from_slice(&[t.x as f32, 1.05, t.z as f32]); f += 1; } }
        for g in &s.gens { let Some(t) = g.table else { continue }; if g.leve { met(m, format!("s{}", t.l), t.x, t.z + if g.z0 > t.z { 0.84 } else { -0.84 }, 0.); } else { met(m, format!("s{}", t.l), g.x, g.z, 0.); } } for o in &s.obst { if o.k == Genre::Bac { met(m, format!("b{}{}", o.l, o.var), o.x, o.z, if o.x < 0. { PI } else { 0. }); } }
        for (c, l) in &self.lots { for d in l { for e in 0..2 { let k = n.get(&(c.clone(), e)).copied().unwrap_or(0); m[d[e]].vu = k > 0; m.maille(d[e]).nombre = k; } } } m.maille(self.flammes).nombre = f; m[self.flammes].vu = f > 0; m.maille(self.pied).nombre = p; m[self.pts].vu = f > 0; m.maille(self.pts).tire = (0, Some(f as u32));
    }
    pub fn nuit(&self, m: &mut Monde, k: f64) { let a = m.mat_de(self.pts); m.regler(a, "opacity", &[0.25 + 0.35 * k]); m.regler(a, "size", &[0.8 + 0.6 * k]); }
}
/// un plat qu'on voit : sur le plateau, en l'air ou servi
pub struct Assiette { pub n: N, pub k: Mets, eau: Option<N>, fumee: Vec<(N, Mat)>, etages: Vec<(N, f64)>, boule: Option<N>, halo: (N, Mat), /// de 0 à 1 : lancé par le chef, puis posé ; d'où il vient
    pub arrive: f64, pub de: Option<V>, pub pose: bool }
impl Assiette {
    pub fn nouvelle(m: &mut Monde, k: Mets, parent: N) -> Assiette {
        let nom = k.sorte().nom; let x = |s: &str| format!("plats.{nom}.{s}"); let g = m.n(&x("g")); let (n, c) = m.cloner(g, parent); let sien = |m: &mut Monde, o: N| { let a = m.mat_de(o); let a = m.copier_mat(a); m.maille(o).parts[0].2 = a; (o, a) }; let eau = m.cherche(&x("eau")).map(|o| c[&o]); let boule = m.cherche(&x("boule")).map(|o| c[&o]); let fumee = m.liste(&x("fumee")).into_iter().map(|o| sien(m, c[&o])).collect(); let etages = m.liste(&x("etages")).into_iter().map(|o| (c[&o], m[o].p.1)).collect(); let h = c[&m.n(&x("halo"))]; let halo = sien(m, h); let o = &mut m[n]; o.vu = true; o.p = V(0., 0., 0.); o.r = V(0., 0., 0.); o.q = None; o.taille(1.); Assiette { n, k, eau, fumee, etages, boule, halo, arrive: 0., de: None, pose: false }
    }
    /// un plat rendu resservira, comme neuf
    fn neuf(&mut self, m: &mut Monde, parent: N) { m.donner(self.n, parent); let o = &mut m[self.n]; o.vu = true; o.p = V(0., 0., 0.); o.r = V(0., 0., 0.); o.taille(1.); m[self.halo.0].vu = true; self.arrive = 0.; self.de = None; self.pose = false; }
    pub fn sans_halo(&self, m: &mut Monde) { m[self.halo.0].vu = false; }
    /// `p` : l'état du plat dans plateau.rs ; aucun : posé sur une table
    pub fn animer(&mut self, m: &mut Monde, p: Option<&Plat>, t: f64, dt: f64) {
        let (vol, lx, lz, vx, vz, danger, r) = p.map_or((1., 0., 0., 0., 0., 0., 0.1), |p| (p.vol, p.lx, p.lz, p.vx, p.vz, p.danger, p.k.sorte().r));
        if let Some(e) = self.eau { let s = 0.72 + 0.28 * vol; let o = &mut m[e]; o.p.1 = 0.08 + 0.105 * vol; o.e = V(s, 1., s); o.r = V(lz * 2.1, 0., -lx * 2.1); } for (i, (f, a)) in self.fumee.iter().enumerate() { let q = i as f64 / 3.; let u = (t * 0.45 + q) % 1.; m[*f].p = V(sin(t * 1.4 + q * 9.) * 0.05 - vx * 0.1, 0.24 + u * 0.42, 0.); m[*f].taille(0.12 + u * 0.24); m.regler(*a, "opacity", &[sin(u * PI) * 0.22]); }
        let (mut x, mut z) = (0., 0.); for (i, (e, y)) in self.etages.iter().enumerate() { let q = 0.55 + i as f64 * 0.3; m[*e].p = V(x, *y, z); m[*e].r = V(lz * q, 0., -lx * q); x += lx * q * 0.24; z += lz * q * 0.24; }
        if let Some(b) = self.boule { let v = hypot(vx, vz); if v > 0.001 { let q = m[b].rotation(); m[b].q = Some(qmul(qaxe(V(vz / v, 0., -vx / v), v * dt / 0.17), q)); } } let a = b01(danger * 1.6); m.regler(self.halo.1, "opacity", &[a * (0.75 + 0.25 * sin(t * 18.))]); m[self.halo.0].taille(r * (1.5 + a * 0.7));
    }
}
/// les plats passés, rangés pour resservir
#[derive(Default)] pub struct Vaisselle(Vec<Assiette>);
impl Vaisselle { pub fn prendre(&mut self, m: &mut Monde, k: Mets, parent: N) -> Assiette { match self.0.iter().position(|a| a.k == k) { Some(i) => { let mut a = self.0.swap_remove(i); a.neuf(m, parent); a } None => Assiette::nouvelle(m, k, parent) } } pub fn rendre(&mut self, m: &mut Monde, a: Assiette) { m[a.n].vu = false; self.0.push(a); } }
/// un obstacle posé : son modèle cloné, et ce qui bouge dedans
struct Pose { n: N, rail: Option<N>, bouts: Vec<N>, bal: f64 }
pub struct Obstacles { vus: HashMap<u32, Pose>, liste: u32 }
impl Obstacles {
    pub fn nouveau() -> Obstacles { Obstacles { vus: HashMap::new(), liste: u32::MAX } }
    pub fn vider(&mut self, m: &mut Monde) { for (_, p) in self.vus.drain() { m.oter(p.n); if let Some(r) = p.rail { m.oter(r); } } self.liste = u32::MAX; }
    pub fn secouer(&mut self, id: u32, k: f64) { if let Some(p) = self.vus.get_mut(&id) { p.bal = k; } }
    fn prendre(m: &mut Monde, racine: N, o: &Obst) -> Option<Pose> {
        let mut rail = None; let mut dedans = vec![]; let nom = match o.k { Genre::Haie => { let c = format!("haies.{}.{}", o.l, (o.w < 1.) as u8); let n = m.liste(&c).len().max(1); format!("{c}.{}", o.id as usize % n) } Genre::Lampions => { dedans = m.liste(&format!("lampions.{}.l", o.l)); format!("lampions.{}.g", o.l) } Genre::Chariot => { rail = m.cherche("chariot.rail"); dedans = m.liste("chariot.roues"); "chariot.g".into() } Genre::Comptoir => format!("comptoirs.{}", o.l), Genre::Flaque => format!("flaques.{}.{}", o.l, o.var), Genre::Petit => { let c = o.balle?.c; dedans = vec![m.n(&format!("petits.{c}.balle"))]; format!("petits.{c}.g") } _ => return None };
        let g = m.n(&nom); let (n, c) = m.cloner(g, racine); let q = &mut m[n]; q.vu = true; q.p = V(o.x, 0., o.z); q.r = V(0., 0., 0.); q.e = if o.k == Genre::Flaque { V(o.r, 1., o.r) } else { V(1., 1., 1.) }; let rail = rail.map(|r| { let r = m.cloner(r, racine).0; m[r].vu = true; m[r].p.2 = o.z; r }); Some(Pose { n, rail, bouts: dedans.iter().map(|d| c[d]).collect(), bal: 0. })
    }
    /// pris très loin devant, rangés une fois passés ; les lampions remontent derrière nous
    pub fn vivre(&mut self, m: &mut Monde, racine: N, s: &Service, mob: &Mobilier, fin: bool, t: f64, dt: f64) {
        if self.liste != s.liste { self.liste = s.liste; let vus: std::collections::HashSet<u32> = s.obst.iter().map(|o| o.id).collect(); self.vus.retain(|i, p| { let g = vus.contains(i); if !g { m.oter(p.n); if let Some(r) = p.rail { m.oter(r); } } g }); for o in &s.obst { if !self.vus.contains_key(&o.id) { if let Some(p) = Self::prendre(m, racine, o) { if o.k == Genre::Lampions { m[p.n].p.1 = if o.z > s.z { 4.5 } else { 0. }; } self.vus.insert(o.id, p); } } } mob.poser(m, s); }
        for o in &s.obst { let Some(p) = self.vus.get_mut(&o.id) else { continue }; match o.k {
            Genre::Haie => { let y = m[p.n].p.1; m[p.n].p.1 += (if fin && o.z > s.z - 0.4 && o.z < s.z + 7. { -2.4 } else { 0. } - y) * amorti(dt, 5.); } // à la fin, les haies s'enfoncent pour laisser voir le serveur
            Genre::Chariot => { m[p.n].p.0 = o.x; for r in &p.bouts { m[*r].r.2 -= o.vx * dt / 0.13; } m[p.n].r.2 = sin(t * 13.) * 0.006; } Genre::Petit => if let Some(b) = o.balle { m[p.n].p.0 = 0.; let q = &mut m[p.bouts[0]]; q.p = V(b.x, b.y, b.z - o.z); q.r.2 = b.a; }, _ => {} }
            if o.k == Genre::Lampions { let y = m[p.n].p.1; m[p.n].p.1 += (if o.z > s.z + 0.8 { 4.5 } else { 0. } - y) * amorti(dt, 7.); p.bal = (p.bal - dt * 0.8).max(0.); for (i, l) in p.bouts.iter().enumerate() { let i = i as f64; m[*l].r.0 = sin(t * 1.4 + i) * 0.06 + sin(t * 9. + i) * 0.5 * p.bal; m[*l].r.2 = sin(t * 1.1 + i * 2.) * 0.04; } } else if p.bal > 0. { p.bal = (p.bal - dt * 2.5).max(0.); m[p.n].r.0 = sin(t * 24.) * 0.035 * p.bal; } }
    }
}
/// « Attention, je me lève ! »
pub fn alerter(m: &mut Monde, l: &[N], s: &Service, t: f64) { let mut i = 0; for g in &s.gens { if g.annonce && i < l.len() { let q = &mut m[l[i]]; i += 1; q.vu = true; q.p = V(g.x, 2.2 * g.t.max(0.75) + sin(t * 8.).abs() * 0.16, g.z); q.taille(1.25 + 0.12 * sin(t * 16.)); q.r.2 = sin(t * 14.) * 0.14; } } for n in &l[i..] { m[*n].vu = false; } }
/// l'angle le plus court
pub fn tournant(a: f64) -> f64 { atan2(sin(a), libm::cos(a)) }
