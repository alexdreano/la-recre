//! La rivière : son tracé et le relief de ses rives. Elle se répète tous les `TOUR` mètres, en `NB` tronçons ; le dessin, l'eau et la préparation des rives lisent les mêmes formules.
use scene_paf::geo::*; use std::f64::consts::PI;
/// un tronçon va de z = 0 à z = −LONG, puis se pose à la suite des autres
pub const LONG: f64 = 44.; pub const NB: usize = 4; pub const TOUR: f64 = LONG * NB as f64; /// hauteur de l'eau
pub const EAU: f64 = -0.03;
fn onde(z: f64, k: f64, p: f64) -> f64 { libm::sin(z / TOUR * 2. * PI * k + p) }
/// demi-largeur de la rivière ; la même formule est dans matieres.wgsl (`rivage`)
pub fn bord(x: f64, z: f64) -> f64 { 7.4 + libm::sin(z / LONG * PI * 4. + if x > 0. { 1. } else { 3. }) * 0.7 }
pub fn relief(x: f64, z: f64) -> f64 {
    let d = x.abs() - bord(x, z); let s = if x > 0. { 1.7 } else { 0. }; if d < 0. { return (-1.6f64).max(d * 0.55); }
    let berge = 1. - libm::exp(-d * 0.62); let butte = doux(1.5, 12., d) * (1. + onde(z, 9., s + x * 0.12)) * 0.75; let colline = doux(9., 46., d) * (4.2 + 2.6 * onde(z, 3., s * 2. + x * 0.03) + 1.7 * onde(z, 7., s * 3. - x * 0.05)); let loin = doux(48., 130., d) * (7. + 4. * onde(z, 5., s + x * 0.02)); berge + butte + colline + loin
}
pub fn pente(x: f64, z: f64) -> V { V(relief(x - 0.2, z) - relief(x + 0.2, z), 0.4, relief(x, z - 0.2) - relief(x, z + 0.2)).unit() }
/// les lanternes qui flottent, les mêmes dans chaque tronçon : (x, z)
pub const LANTERNES: [(f64, f64); 4] = [(5.35, -5.5), (-5.2, -16.), (5.1, -27.5), (-5.4, -38.)];
/// le pont : où, dans quel tronçon ; hauteur de son tablier
pub const PONT: (usize, f64) = (0, -31.); pub fn tablier(x: f64) -> f64 { 1.5 + 5.4 * libm::cos(x / 11.2 * PI / 2.) }
#[cfg(test)] mod essais { use super::*; #[test] fn les_troncons_se_suivent() { for i in 0..200 { let x = -60. + i as f64 * 0.6; for z in [0., -44., -88.] { assert!((relief(x, z) - relief(x, z - TOUR)).abs() < 1e-9); assert!((bord(x, z) - bord(x, z - LONG)).abs() < 1e-9); } } } }
