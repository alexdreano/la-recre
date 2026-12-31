//! Photographie un relevé tel quel, sans jeu : cargo run --profile rapide --example voir -- fichier.bin image.rgba [largeur hauteur]
use vivant::*;
fn main() {
    let a: Vec<String> = std::env::args().skip(1).collect(); let n = |i: usize, d: u32| a.get(i).and_then(|v| v.parse().ok()).unwrap_or(d); let (l, h) = (n(2, 1350), n(3, 840)); let mut m = Monde::ouvrir(&std::fs::read(&a[0]).unwrap()).unwrap(); let mut cam = *m.cameras.values().next().unwrap(); cam.aspect = l as f64 / h as f64; let lieu = m.scene("lieu"); for s in &mut m.sculptes { for _ in 0..60 { s.vivre(1. / 60., Humeur::Joie, 0., 0., 0.); } }
    let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle()); let mut t = pollster::block_on(Toile::ouvrir(&i, None, (l, h), &mut m)).unwrap(); let im = Image::nue(&m, lieu, cam, 1., 0.); let _ = pollster::block_on(t.pixels(&mut m, &im)); let o = pollster::block_on(t.pixels(&mut m, &im)).unwrap(); if !t.perdue().is_empty() { eprintln!("✗ {}", t.perdue()); } std::fs::write(&a[1], o).unwrap(); println!("{l} {h} {:?}, {} animaux", t.compte, m.sculptes.len());
}
