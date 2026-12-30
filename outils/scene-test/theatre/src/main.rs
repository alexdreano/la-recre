//! Prépare et contrôle le théâtre, sans fenêtre. Dans theatre/ :
//!   cargo run --profile rapide -- batir [nom…]       écrit web/feuilles.bin, puis web/<animal>.bin pour chacun de la troupe
//!   EXPLIQUE=1 cargo run --profile rapide -- programmes    traduit tous les programmes : une faute est montrée avec sa ligne
#[cfg(target_arch = "wasm32")] fn main() {}
#[cfg(not(target_arch = "wasm32"))] fn main() {
    use theatre::{peintre::*, troupe::*}; let a: Vec<String> = std::env::args().skip(1).collect(); match a.iter().map(|s| s.as_str()).collect::<Vec<_>>()[..] {
        ["batir", ref l @ ..] => { std::fs::create_dir_all("web").unwrap(); if l.is_empty() || l.contains(&"feuilles") { let (v, _) = scene_paf::modeles::decor::feuille::planche(); let z = miniz_oxide::deflate::compress_to_vec(&v, 10); println!("feuilles : {} ko", z.len() / 1000); std::fs::write("web/feuilles.bin", z).unwrap(); } std::thread::scope(|s| { for (nom, espece, c) in TROUPE.iter().filter(|t| l.is_empty() || l.contains(&t.0)) { s.spawn(move || { let m = scene_paf::modeles::sculpter_en(espece, &tenue(nom, c)).unwrap(); let o = scene_paf::betes::bete::emballer(&[m]); println!("{nom} : {} ko", o.len() / 1000); std::fs::write(format!("web/{nom}.bin"), o).unwrap(); }); } }); }
        ["programmes"] => { let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle()); let c = pollster::block_on(i.request_adapter(&Default::default())).unwrap(); let (app, file) = pollster::block_on(c.request_device(&Default::default())).unwrap(); let mut p = Peintre::nouveau(&app, &file, wgpu::TextureFormat::Rgba8Unorm); for (k, n) in include_str!("programmes.wgsl").lines().filter_map(|l| l.strip_prefix("//=== ")).chain(["peau", "pelage"]).enumerate() { p.matiere(&app, &file, k as u32, Matiere { programme: n.trim().into(), faces: 0, fondu: 0, ecrit: true, teste: true, decale: 0, v: [0.; 48], image: 0, cible: 0, tourne: false, net: false }).unwrap(); println!("✓ {n}"); } }
        _ => { eprintln!("theatre batir|programmes : voir l'en-tête de src/main.rs"); std::process::exit(2) }
    }
}
