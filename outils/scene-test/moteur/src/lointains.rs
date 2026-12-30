//! Ce qui ferme l'horizon : cumulus, ville, collines, tout autour du lieu, dessinés par `commun/ciel.wgsl`. L'heure du lieu les éclaire. Un appel par élément, une centaine de triangles.
use crate::{chantier::calculee, decor::*, horloge::De, scene::*}; use std::{collections::HashMap, f64::consts::TAU};
/// un effet fait de quatre coins par morceau : (place, uv, couleur, s, a) en chaque point
type Coin = ([f32; 3], [f32; 2], [f32; 3], f32, f32);
fn effet(s: &mut Scene, nom: &str, l: &[Coin], tri: &[u32], carte: Option<usize>, ordre: f32) -> usize {
    let mut a = |n: usize, f: &dyn Fn(&Coin) -> Vec<f32>| { let v: Vec<f32> = l.iter().flat_map(f).collect(); Attribut { n, pas: n, debut: 0, normalise: false, par_exemplaire: false, nombre: l.len(), donnees: poser(&mut s.bin, "f32", bytemuck::cast_slice(&v)) } };
    let attributs = HashMap::from([("position".to_string(), a(3, &|c| c.0.to_vec())), ("uv".into(), a(2, &|c| c.1.to_vec())), ("color".into(), a(3, &|c| c.2.to_vec())), ("s".into(), a(1, &|c| vec![c.3])), ("a".into(), a(1, &|c| vec![c.4]))]); let i = Indices { nombre: tri.len() as u32, donnees: poser(&mut s.bin, "u32", bytemuck::cast_slice(tri)) };
    let mut m = matiere(nom, vec![], carte); m.base = "propre".into(); m.transparente = true; m.profondeur = false; m.faces = "deux".into(); objet(&mut s.d, attributs, l.len() as u32, Some(i), 1, m, ordre, false)
}
/// `n` cumulus à l'horizon et au-dessus. `haut` : jusqu'où ils montent, 1 pour l'ordinaire. L'effet du jeu s'appelle « nuage »
pub fn nuages(s: &mut Scene, graine: u64, n: usize, haut: f64) -> usize {
    let carte = calculee(s, "nuages", (2048, 1024), false); let mut d = De::nouveau(graine); let mut l: Vec<_> = (0..n).map(|i| (i as f64 / n as f64 * TAU + d.entre(-0.09, 0.09), d.entre(0.06, 0.16) + (i % 3) as f64 * 0.13 * haut, 640. - (i % 3) as f64 * 40., d.entre(150., 300.) * if i % 3 > 0 { 0.8 } else { 1. }, i % 4, if i % 2 > 0 { 1. } else { -1. })).collect(); l.sort_by(|a, b| b.2.total_cmp(&a.2)); let (mut p, mut t) = (vec![], vec![]);
    for (a, y, r, w, k, f) in l { let (z, x) = (libm::sin(a), libm::cos(a)); let h = w * 0.5; let o = p.len() as u32; for (u, v) in [(-0.5, 0.), (0.5, 0.), (0.5, 1.), (-0.5, 1.)] { p.push(([(x * r - z * u * w) as f32, (y * r + v * h - h * 0.3) as f32, (z * r + x * u * w) as f32], [(((k % 2) as f64 + 0.5 + u * f) / 2.) as f32, (1. - ((k / 2) as f64 + v) / 2.) as f32], [a as f32, f as f32, y as f32], 0., 0.)); } t.extend([0, 1, 2, 0, 2, 3].map(|i| o + i)); } effet(s, "nuage", &p, &t, Some(carte), -9.)
}
/// un anneau de `nom` (« ville », « collines ») : `rangs` : (rayon, hauteur, pied), du plus loin au plus près
pub fn anneaux(s: &mut Scene, nom: &str, rangs: &[(f64, f64, f64)], ordre: f32) -> usize {
    let (mut p, mut t) = (vec![], vec![]); const N: u32 = 48; for (k, (r, h, pied)) in rangs.iter().enumerate() { let o = p.len() as u32; for i in 0..=N { let u = i as f64 / N as f64; let a = u * TAU; for v in [0., 1.] { p.push(([(libm::cos(a) * r) as f32, (pied + h * v) as f32, (libm::sin(a) * r) as f32], [(u * TAU * r / h) as f32, v as f32], [a as f32, *h as f32, *r as f32], k as f32, (rangs.len() - 1 - k) as f32)); } } for i in 0..N { let q = o + i * 2; t.extend([q, q + 2, q + 3, q, q + 3, q + 1]); } } effet(s, nom, &p, &t, None, ordre)
}
