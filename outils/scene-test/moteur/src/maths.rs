//! Le peu de calcul matriciel nécessaire, en colonnes comme Three.js et WGSL.
pub type M4 = [f32; 16];
pub fn mul(a: &M4, b: &M4) -> M4 { let mut r = [0.; 16]; for c in 0..4 { for l in 0..4 { r[c * 4 + l] = (0..4).map(|k| a[k * 4 + l] * b[c * 4 + k]).sum(); } } r }
/// profondeur de WebGL (-1 à 1) vers celle de Metal, Vulkan et WebGPU (0 à 1)
pub const PROFONDEUR: M4 = [1., 0., 0., 0., 0., 1., 0., 0., 0., 0., 0.5, 0., 0., 0., 0.5, 1.];
/// matrice des normales (inverse transposée de la partie 3 × 3), et sens du repère : négatif, les faces sont retournées
pub fn normales(m: &M4) -> (M4, f32) {
    let v = |c: usize| [m[c * 4], m[c * 4 + 1], m[c * 4 + 2]]; let x = |a: [f32; 3], b: [f32; 3]| [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    let (a, b, c) = (v(0), v(1), v(2)); let bc = x(b, c); let d = a[0] * bc[0] + a[1] * bc[1] + a[2] * bc[2]; let i = if d.abs() < 1e-20 { 0. } else { 1. / d }; let (ca, ab) = (x(c, a), x(a, b));
    ([bc[0] * i, bc[1] * i, bc[2] * i, 0., ca[0] * i, ca[1] * i, ca[2] * i, 0., ab[0] * i, ab[1] * i, ab[2] * i, 0., 0., 0., 0., 1.], d)
}
/// nombre sur 16 bits vers 32
pub fn f16(h: u16) -> f32 { let (s, e, m) = ((h >> 15) as u32, (h >> 10 & 31) as u32, (h & 1023) as u32); let v = if e == 0 { m as f32 * 2f32.powi(-24) } else if e == 31 { if m == 0 { f32::INFINITY } else { f32::NAN } } else { f32::from_bits(e + 112 << 23 | m << 13) }; if s == 1 { -v } else { v } }
