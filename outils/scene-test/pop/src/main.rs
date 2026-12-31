//! Photographie le jeu sans navigateur : cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur] [jeu]
fn main() {
    let a: Vec<String> = std::env::args().skip(1).collect(); let n = |i: usize, d: f64| a.get(i).and_then(|v| v.parse().ok()).unwrap_or(d); if a.first().is_none_or(|x| x != "photo") { eprintln!("pop photo dossier [secondes] [largeur hauteur] [jeu]"); std::process::exit(2); }
    use vivant::*; let (l, h) = (n(3, 1350.) as u32, n(4, 840.) as u32); let f = std::fs::read(concat!(env!("CARGO_MANIFEST_DIR"), "/../../../games/pop/rust/complet.bin")).unwrap(); let mut p = pop::ouvrir(&f, 7).unwrap(); if a.get(5).is_some() { p.commencer(); p.robot(0.8, 1.); }
    for _ in 0..(n(2, 3.) * 60.) as usize { p.avancer(1. / 60., 0, l as f64 / h as f64); } let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle()); let mut t = pollster::block_on(Toile::ouvrir(&i, None, (l, h), p.monde())).unwrap(); let im = p.image(); let o = pollster::block_on(t.pixels(p.monde(), &im)).unwrap(); if !t.perdue().is_empty() { eprintln!("✗ {}", t.perdue()); std::process::exit(1); }
    std::fs::write(format!("{}/pop.rgba", a[1]), &o).unwrap(); println!("{l} {h} {:?}", t.compte);
}
