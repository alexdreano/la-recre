//! La vallée dans la scène : les rives préparées par `rives.rs`, posées à la suite les unes des autres à mesure qu'on avance, l'eau, le ciel et l'air.
use crate::{formes::{self, Piece}, heures::Heure, riviere::*}; use scene_paf::{chantier::{self, Point}, decor::{self, matiere, objet, Decor, Zone}, geo::*, heures::teinte, horloge::De, lointains, scene::*}; use std::collections::HashMap;
pub const PROGRAMMES: Programmes = Programmes { decor: concat!(include_str!("matieres.wgsl"), include_str!("../../moteur/src/commun/lieu.wgsl")), effets: concat!(include_str!("../../moteur/src/commun/ciel.wgsl"), include_str!("effets.wgsl")), recettes: "", connues: &[], heures: true, images: "", reflet: 3 };
/// d'ici en mètres, les feuillages s'éclaircissent peu à peu, chaque feuille grandissant d'autant
const CLAIR: f64 = 24.;
/// un lot de décor : son objet, sa matière, ses réglages au départ, ce qu'il occupe
struct Lot { objet: usize, matiere: usize, reglages: Vec<f32>, zone: Zone, /// jusqu'où sert chaque feuille (voir `Feuillage::ranger`)
    sert: Vec<f32> }
/// quatre lots par tronçon : bâti et sol, feuillage qui se reflète, herbes proches, herbes du fond
pub struct Vallee { lots: Vec<[Lot; 4]>, ou: Vec<i64>, pub eau: usize, pub ronds: usize, pub voute: usize, pub air: usize, lampes: [f32; 4] }
/// une réserve de points : place, couleur, (taille, tour), forme, force
pub type Points = [(&'static str, usize, Vec<f32>); 5];
pub fn vide(n: usize) -> Points { [("position", 3, vec![-99.; n * 3]), ("color", 3, vec![1.; n * 3]), ("uv", 2, vec![0.; n * 2]), ("s", 1, vec![0.; n]), ("a", 1, vec![0.; n])] }
/// `change` : le jeu les réécrit à chaque image. Rend l'objet et sa matière
pub fn points(s: &mut Scene, l: &Points, change: bool, ordre: f32) -> (usize, usize) { let n = l[3].2.len(); let attributs: HashMap<String, Attribut> = l.iter().map(|(nom, k, v)| (nom.to_string(), Attribut { n: *k, pas: *k, debut: 0, normalise: false, par_exemplaire: false, nombre: n, donnees: decor::poser(&mut s.bin, "f32", bytemuck::cast_slice(v)) })).collect(); let mut m = matiere("eclats", vec![], None); m.base = "propre".into(); m.transparente = true; m.profondeur = false; m.faces = "deux".into(); let o = objet(&mut s.d, attributs, n as u32, None, 1, m, ordre, false); let x = &mut s.d.objets[o]; x.genre = "points".into(); x.parts[0].nombre = n as u32; let (g, m) = (x.geometrie, x.parts[0].matiere); if change { for (nom, ..) in l { s.changent.push((g, nom.to_string())); } } (o, m) }
fn brises(d: &mut De) -> Points { let mut l = vide(90 + 80 + 170); let tons = ["#ffb0cd", "#fff0f2", "#ffd9a0", "#ffc4d8"].map(teinte); for i in 0..340 { let g = d.un() as f32; for k in 0..3 { l[0].2[i * 3 + k] = d.un() as f32; } let (c, t, s, a) = if i < 90 { (tons[i % 4], 0.09 + 0.08 * g, 10., 0.95) } else if i < 170 { ([1., 0.86, 0.22], 0.34, 20., 0.9) } else { ([0.8, 0.95, 1.], 0.75, 30., 0.4) }; for k in 0..3 { l[1].2[i * 3 + k] = c[k]; } l[2].2[i * 2] = t; l[2].2[i * 2 + 1] = g; l[3].2[i] = s; l[4].2[i] = a; } l }
/// `fichier` : le décor, puis les formes. Rend la scène, la vallée et les formes
pub fn ouvrir(fichier: &[u8], heures: &[Heure], graine: u64) -> Result<(Scene, Vallee, Vec<Piece>), String> {
    let (mut d, n) = Decor::lire(fichier)?.ok_or("décor absent")?; let pieces = formes::lire(&fichier[n..])?; { let h = d.heures.as_mut().ok_or("décor sans heures")?; let un = h.lampes.clone(); h.lampes = un.repeat(NB + 1); h.taille[1] *= NB as u32 + 1; h.zone[3] *= NB as f32 + 1.; }
    let m: Vec<_> = heures.iter().take(3).map(|h| h.m.clone()).collect(); let mut s = chantier::lieu(PROGRAMMES, &d, &m); s.d.miroir = Some(EAU as f32); let mut de = De::nouveau(graine);
    let o = chantier::ciel(&mut s, "voute"); s.d.objets[o].miroir = true; let voute = s.d.objets[o].parts[0].matiere; let premier = s.d.objets.len(); let mut sert: Vec<Vec<f32>> = vec![vec![]; d.pierres.len()]; for (i, f) in d.feuillages.iter_mut().enumerate() { let (g, l) = f.ranger(CLAIR, 4., i as u64); *f = g; sert.push(l); } for p in &mut d.pierres { p.devant(&[]); } decor::planter(&mut s, &d); let zones = decor::zones(&d, premier); let (np, _) = (d.pierres.len(), 0);
    let mut lot = |s: &Scene, o: usize| { let q = &s.d.objets[o]; let m = q.parts[0].matiere; Lot { objet: o, matiere: m, reglages: s.d.matieres[m].reglages.clone(), zone: zones[o - premier], sert: std::mem::take(&mut sert[o - premier]) } }; let lots: Vec<[Lot; 4]> = (0..np).map(|i| [premier + i, premier + np + i * 3, premier + np + i * 3 + 1, premier + np + i * 3 + 2].map(|o| lot(&s, o))).collect();
    let q = |x: f64, z: f64| Point { p: V(x, 0., z), n: HAUT, c: [1.; 3] }; let eau = chantier::forme(&mut s, "mer", &[q(-13., 16.), q(13., 16.), q(13., -170.), q(-13., -170.)], &[[0, 1, 2], [0, 2, 3]], vec![], false); s.d.squelettes.push(Squelette { articulations: 64 }); let ronds = s.d.squelettes.len() - 1; s.d.objets[eau].squelette = Some(ronds);
    for o in [lointains::anneaux(&mut s, "montagnes", &[(420., 104., -8.), (360., 76., -7.), (300., 50., -6.)], -7.), lointains::nuages(&mut s, graine % 97 + 3, 26, 0.9)] { s.d.objets[o].miroir = true; } let (_, air) = points(&mut s, &brises(&mut de), false, 8.);
    let lampes = d.heures.as_ref().unwrap().zone; let ou = vec![i64::MIN; lots.len()]; Ok((s, Vallee { lots, ou, eau, ronds, voute, air, lampes }, pieces))
}
impl Vallee {
    /// pose les tronçons autour de la caméra (déjà placée dans `e`) et cache ceux qu'elle ne voit pas. Rend la zone des lampes
    pub fn suivre(&mut self, e: &mut Etat, z: f64, loin: f64) -> [f32; 4] {
        let k0 = (-z / LONG).floor() as i64; for k in k0..k0 + NB as i64 { let i = k.rem_euclid(NB as i64) as usize; let dz = -(k as f64) * LONG; if self.ou[i] != k { self.ou[i] = k; for l in &self.lots[i] { let mut r = l.reglages.clone(); r[2] += dz as f32; match e.uniformes.iter_mut().find(|u| u.0 == l.matiere) { Some(u) => u.1 = r, None => e.uniformes.push((l.matiere, r)) } } }
            let zones: [Zone; 4] = std::array::from_fn(|j| { let z = self.lots[i][j].zone; Zone { centre: z.centre + V(0., 0., dz), ..z } }); decor::cacher(e, &zones, loin * 1.6);
            for l in &self.lots[i][1..] { e.couches[l.objet] = Some((l.sert.len() - l.sert.partition_point(|s| (*s as f64) < z - dz)) as u32); }
        }
        e.clair = CLAIR as f32; e.matrices[self.eau] = Rep { r: DROIT, p: V(0., EAU, z) }.m4(); let mut l = self.lampes; l[1] = (-(k0 + NB as i64 + 1) as f64 * LONG) as f32; l
    }
}
