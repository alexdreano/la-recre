//! Les trois lieux : une terrasse sous la glycine au couchant, un bateau sous la lune, un village dans la neige du matin. On va de l'un à l'autre à pied, sans coupure.
//! Le chemin est fait de tronçons relevés, qui se replacent loin devant, dans la brume ; ciel, lumière et brume glissent d'une ambiance à l'autre.
use crate::salle::{lieu_en, Lieu, TR, ZONE}; use libm::{floor, sin}; use std::{collections::{HashMap, HashSet}, f64::consts::PI}; use vivant::*;
struct Amb { haut: &'static str, clair: &'static str, bas: &'static str, mont: &'static str, sol: &'static str, eau: &'static str, hemi: (&'static str, &'static str, f64), lampe: (&'static str, f64, [f64; 3]), contre: (&'static str, f64), nuit: f64, astre: [f64; 2], brume: (&'static str, f64, f64), env: f64, eclat: f64, sat: f64, ombre: &'static str }
const AMB: [Amb; 3] = [
    Amb { haut: "#3f63d8", clair: "#ff9fa8", bas: "#ffcf96", mont: "#8a5fb8", sol: "#ffb45e", eau: "#2f7fb8", hemi: ("#ffe0d8", "#c9846e", 1.15), lampe: ("#ffb56e", 3.5, [-11., 10., -3.]), contre: ("#9fb4ff", 0.75), nuit: 0.12, astre: [-0.36, 0.17], brume: ("#ffc09a", 34., 112.), env: 0.55, eclat: 0.62, sat: 1.12, ombre: "#5a2a5c" },
    Amb { haut: "#0f1660", clair: "#3338a8", bas: "#8f6fe0", mont: "#2a2a80", sol: "#c4d2ff", eau: "#14206e", hemi: ("#9aa4ff", "#6a4a9a", 1.35), lampe: ("#b4c6ff", 1.9, [7., 13., 1.]), contre: ("#ff9f6a", 0.9), nuit: 1., astre: [0.3, 0.26], brume: ("#5a4fc0", 36., 112.), env: 0.6, eclat: 0.85, sat: 1.12, ombre: "#1c1460" },
    Amb { haut: "#2f7fe8", clair: "#9fd0ff", bas: "#ffdcd8", mont: "#7f9fe0", sol: "#fff0cf", eau: "#7fc8f0", hemi: ("#d6e6ff", "#b9a4d8", 1.05), lampe: ("#ffe2b8", 3.1, [-9., 11., 5.]), contre: ("#ffb8d0", 0.5), nuit: 0., astre: [-0.42, 0.22], brume: ("#e4e4ff", 34., 112.), env: 0.5, eclat: 0.42, sat: 1.14, ombre: "#33458c" },
];
/// pétales, lucioles ou flocons : deux couleurs, puis chute, taille, vent, lueur
const GRAINS: [(&str, &str, [f64; 4]); 3] = [("#ff9fd0", "#f0c8ff", [0.38, 13., 0.28, 0.]), ("#ffd27a", "#ffe9b0", [0.05, 13., 0.05, 1.]), ("#ffffff", "#ffffff", [0.75, 7.5, 0.1, 0.])];
/// tronçons différents par lieu ; les deux derniers de chaque lieu mènent au suivant
const NT: i64 = 4; const PASSAGES: [[&str; 2]; 3] = [["cap", "ponton"], ["ponton", "rive"], ["neige0", "degel"]]; const NOM: [&str; 3] = ["terrasse", "bateau", "neige"];
/// son décor, et son sol dans la liste relevée : bois, pont, neige pleine, neige nue, qui monte, qui fond
fn troncon(j: i64, d: usize) -> (String, usize) { let p = j.max(0); let k = p / ZONE; let q = p - k * ZONE; let l = (d + k as usize) % 3; let c = if q >= ZONE - 2 { PASSAGES[l][(q - ZONE + 2) as usize].to_string() } else { format!("{}{}", NOM[l], j.rem_euclid(NT)) }; let s = match c.as_str() { "cap" => 0, "ponton" => 3, "rive" => 4, "degel" => 5, _ => l }; (c, s) }
struct Air4 { c: [[f64; 3]; 4], percee: Option<([f64; 3], [f64; 3])> }
struct Modele { exemplaires: Vec<N>, lampes: Vec<Mat> }
pub struct Lieux { np: usize, pub depart: usize, melange: Lieu, pub nuit: f64, pub eclat: f64, pub sat: f64, pub ombre: [f64; 3], dir: V, voute: N, eau: N, hemi: N, sol: N, contre: N, chaud: N, vises: [N; 2], dalles: Vec<N>, sols: Vec<Maille>, pose: Vec<usize>, modeles: HashMap<String, Modele>, vus: HashMap<i64, N>, airs: Vec<Vec<Air4>>, r: HashMap<&'static str, R>, grains: usize }
fn trois(v: &serde_json::Value) -> [f64; 3] { std::array::from_fn(|k| v[k].as_f64().unwrap_or(0.)) }
impl Lieux {
    pub fn nouveau(m: &mut Monde) -> Lieux {
        let dalles = m.liste("dalles"); let sols: Vec<Maille> = m.liste("sols").iter().map(|n| m[*n].maille.clone().unwrap()).collect(); let mut modeles = HashMap::new(); for c in NOM.iter().flat_map(|n| (0..NT).map(move |i| format!("{n}{i}"))).chain(["cap", "ponton", "rive", "degel"].map(String::from)) { let n = m.n(&format!("faits.{c}.g")); let lampes = if c.starts_with("bateau") || c.starts_with("neige") { m.liste(&format!("faits.{c}.lampes")).into_iter().map(|h| m.mat_de(h)).collect() } else { vec![] }; m[n].vu = false; modeles.insert(c, Modele { exemplaires: vec![n], lampes }); }
        let airs = m.plus["airs"].as_array().map_or(vec![], |l| l.iter().map(|l| l.as_array().unwrap().iter().map(|x| Air4 { c: std::array::from_fn(|k| trois(&x[k])), percee: x.get(4).map(|c| (trois(c), trois(&x[5]))) }).collect()).collect());
        let r = ["U.uT", "U.uHaut", "U.uClair", "U.uBas", "U.uSol", "U.uProf", "U.uNuit", "U.uAstre", "uMont", "uNeige", "u.uC", "u.uC2", "u.uK", "u.uO", "u.uV", "u.uEch"].into_iter().map(|n| (n, m.partage(n))).collect(); let (sol, contre) = (m.n("sol"), m.n("contre")); let vise = |m: &Monde, n: N| m[n].lampe.as_ref().and_then(|l| l.vise).expect("lampe sans but"); let ech = m.partage("u.uEch"); m.hauteurs.push((ech, 1.));
        Lieux { np: dalles.len(), depart: 0, melange: lieu_en(0., 0), nuit: 0., eclat: 0.6, sat: 1.12, ombre: [0.; 3], dir: V(0., 1., 0.), voute: m.n("voute"), eau: m.n("eau"), hemi: m.n("hemi"), sol, contre, chaud: m.n("chaud"), vises: [vise(m, sol), vise(m, contre)], pose: vec![usize::MAX; dalles.len()], dalles, sols, modeles, vus: HashMap::new(), airs, r, grains: 9 }
    }
    /// le lieu où l'on est
    pub fn ici(&self) -> usize { if self.melange.t > 0.5 { self.melange.b } else { self.melange.a } }
    pub fn partir(&mut self, m: &mut Monde, d: usize) { self.depart = d; for (_, n) in self.vus.drain() { m[n].vu = false; } }
    pub fn heure(&self, m: &mut Monde, t: f64) { m.mettre(self.r["U.uT"], &[t]); }
    fn ambiance(&mut self, m: &mut Monde, s: usize, z: f64) { // tout glisse de A vers B
        let q = lieu_en(z, self.depart); self.melange = q; let t = q.t; let (a, b) = (&AMB[q.a], &AMB[q.b]); let c = |x: &str, y: &str| melc(teinte(x), teinte(y), t); let n = |x: f64, y: f64| x + (y - x) * t; let r = &self.r; for (k, v) in [("U.uHaut", c(a.haut, b.haut)), ("U.uClair", c(a.clair, b.clair)), ("U.uBas", c(a.bas, b.bas)), ("U.uSol", c(a.sol, b.sol)), ("U.uProf", c(a.eau, b.eau)), ("uMont", c(a.mont, b.mont))] { m.mettre(r[k], &v); }
        self.nuit = n(a.nuit, b.nuit); m.mettre(r["U.uNuit"], &[self.nuit]); m.mettre(r["uNeige"], &[n((q.a == 2) as u8 as f64, (q.b == 2) as u8 as f64)]);
        // le soleil se couche derrière les montagnes, puis la lune se lève de l'autre côté
        let change = a.astre[0] * b.astre[0] < 0.; let p = if change { let p = if t < 0.5 { a.astre } else { b.astre }; [p[0], p[1] - 0.42 * sin((if t < 0.5 { t * 2.2 } else { (1. - t) * 2.2 }).min(1.) * PI / 2.)] } else { [n(a.astre[0], b.astre[0]), n(a.astre[1], b.astre[1])] }; let p = V(p[0], p[1], -1.).unit(); m.mettre(r["U.uAstre"], &[p.0, p.1, p.2]);
        { let l = m[self.hemi].lampe.as_mut().unwrap(); l.couleur = c(a.hemi.0, b.hemi.0); l.sol = c(a.hemi.1, b.hemi.1); l.force = n(a.hemi.2, b.hemi.2); } { let l = m[self.sol].lampe.as_mut().unwrap(); l.couleur = c(a.lampe.0, b.lampe.0); l.force = n(a.lampe.1, b.lampe.1); } { let l = m[self.contre].lampe.as_mut().unwrap(); l.couleur = c(a.contre.0, b.contre.0); l.force = n(a.contre.1, b.contre.1); } m[self.chaud].lampe.as_mut().unwrap().force = 15. * b01(self.nuit * 1.4 - 0.4);
        let e = &mut m.scenes[s]; e.brume = Some((c(a.brume.0, b.brume.0), n(a.brume.1, b.brume.1), n(a.brume.2, b.brume.2))); e.force = n(a.env, b.env); self.eclat = n(a.eclat, b.eclat); self.sat = n(a.sat, b.sat); self.ombre = c(a.ombre, b.ombre); self.dir = V(n(a.lampe.2[0], b.lampe.2[0]), n(a.lampe.2[1], b.lampe.2[1]), n(a.lampe.2[2], b.lampe.2[2]));
        // la lumière du ciel, relevée pas à pas le long de chaque passage
        if let (Some(l), Some(air)) = (self.airs.get(q.a), &mut e.air) { let x = t * (l.len() - 1) as f64; let i = (x as usize).min(l.len() - 2); let f = x - i as f64; let (u, v) = (&l[i], &l[i + 1]); let k = |j: usize| melc(u.c[j], v.c[j], f); air.haut = k(0); air.milieu = k(1); air.bas = k(2); air.terre = k(3); air.percee = match (&u.percee, &v.percee) { (None, None) => None, (x, y) => { let (x, y) = (x.unwrap_or(([0.; 3], y.map_or([0., 1., 0.], |y| y.1))), y.unwrap_or(([0.; 3], x.map_or([0., 1., 0.], |x| x.1)))); let d = melc(x.1, y.1, f); Some((melc(x.0, y.0, f), V(d[0], d[1], d[2]).unit())) } }; }
        // pétales, lucioles et flocons s'effacent puis changent
        let g = if t < 0.5 { q.a } else { q.b }; if g != self.grains { self.grains = g; let x = &GRAINS[g]; m.mettre(r["u.uC"], &teinte(x.0)); m.mettre(r["u.uC2"], &teinte(x.1)); m.mettre(r["u.uK"], &x.2); } m.mettre(r["u.uV"], &[b01((t - 0.5).abs() * 3.)]);
    }
    /// x, z : la place du serveur
    pub fn suivre(&mut self, m: &mut Monde, s: usize, x: f64, z: f64, oeil: V, t: f64) {
        self.ambiance(m, s, z); let j0 = floor(-(z + 13.) / TR) as i64; let veut: Vec<i64> = (0..self.np as i64).map(|i| j0 + i).collect(); let garde: HashSet<i64> = veut.iter().copied().collect(); self.vus.retain(|j, n| { let g = garde.contains(j); if !g { m[*n].vu = false; } g }); let racine = m.scenes[s].racine;
        for (i, j) in veut.into_iter().enumerate() { let (c, k) = troncon(j, self.depart); let d = self.dalles[i]; m[d].vu = true; m[d].p.2 = -(j as f64) * TR; if self.pose[i] != k { self.pose[i] = k; m[d].maille = Some(self.sols[k].clone()); } if self.vus.contains_key(&j) { continue; } let l = &mut self.modeles.get_mut(&c).unwrap().exemplaires; let n = match l.iter().find(|n| !m[**n].vu) { Some(n) => *n, None => { let n = m.cloner(l[0], racine).0; l.push(n); n } }; m[n].vu = true; m[n].p.2 = -(j as f64) * TR; self.vus.insert(j, n); }
        m[self.voute].p = oeil; m[self.eau].p.2 = z - 60.; m.mettre(self.r["u.uO"], &[oeil.0, 0., z - 2.]); m[self.chaud].p = V(x + 1.2, 3.2, z + 1.4); let d = self.dir; for v in self.vises { m[v].p = V(0., 0., z - 4.5); } m[self.sol].p = V(d.0, d.1 + 3., z - 4.5 + d.2); m[self.contre].p = V(-d.0, 5., z + 8.);
        for q in self.modeles.values() { if q.exemplaires.iter().any(|n| m[*n].vu) { for (i, l) in q.lampes.iter().enumerate() { m.regler(*l, "opacity", &[0.56 + 0.07 * sin(t * 3. + i as f64 * 2.)]); } } }
    }
}
