//! Les portraits des huit pilotes, côte à côte, pour la petite carte et le classement (`games/vroum/img/pilotes.webp`) : cargo run --profile rapide --example portraits -- sortie.rgba (1792 × 224, à réduire de moitié)
use vivant::*;
const KARTS: [&str; 8] = ["#12b5a6", "#f23b46", "#7d55f5", "#ff6fae", "#ff8a1f", "#2878f0", "#ffc21f", "#37b84d"]; const N: u32 = 224;
fn main() {
    let lire = |n: &str| std::fs::read(format!("{}/../../../games/vroum/rust/{n}.bin", env!("CARGO_MANIFEST_DIR"))).unwrap(); let mut m = Monde::ouvrir(&lire("complet")).unwrap(); let racine = m.scenes[0].racine; for n in m[racine].enfants.clone() { m[n].vu = false; }
    let lampe = |source, couleur: &str, sol: &str, force| Lampe { source, couleur: teinte(couleur), sol: teinte(sol), force, portee: 0., angle: 0., penombre: 0., baisse: 0., vise: None, ombre: false, cadre: vec![], calques: 1, image: None }; for (p, l) in [(V(0., 1., 0.), lampe(Source::Ciel, "#fff", "#ffd9c0", 1.6)), (V(-1., 2., 3.), lampe(Source::Soleil, "#fff", "#fff", 2.4))] { let n = m.groupe(Some(racine)); m[n].p = p; m[n].lampe = Some(l); }
    m.scenes[0].brume = None; let mut c = Camera { p: V(0.35, 0.16, 3.), q: [0., 0., 0., 1.], fov: 26., aspect: 1., pres: 0.1, loin: 10., zoom: 1., cadre: None, decale: [0.; 2] }; c.vers(V(0., 0.07, 0.));
    let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle()); let mut t = pollster::block_on(Toile::ouvrir(&i, None, (N, N), &mut m)).unwrap(); let mut o = vec![0u8; (N * N * 8 * 4) as usize];
    for (k, coul) in KARTS.iter().enumerate() { let n = m.n(&format!("fins.{k}.tete")); m.donner(n, racine); m[n].p = V(0., 0., 0.); m[n].e = V(1., 1., 1.); m[n].vu = true; for _ in 0..40 { if let Some(s) = m.sculpte(n) { s.vivre(1. / 60., Humeur::Calme, 0., 0., 0.); } } m.scenes[0].fond = Some(melc(teinte(coul), [1.; 3], 0.3)); let im = Image::nue(&m, 0, c, 1., 0.); let p = pollster::block_on(t.pixels(&mut m, &im)).unwrap(); for y in 0..N as usize { let l = N as usize * 4; let d = y * l * 8 + k * l; o[d..d + l].copy_from_slice(&p[y * l..y * l + l]); } m[n].vu = false; }
    std::fs::write(std::env::args().nth(1).expect("sortie.rgba"), &o).unwrap();
}
