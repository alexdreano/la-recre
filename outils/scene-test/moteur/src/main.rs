//! Outil de contrôle, sans fenêtre.
//!   scene-paf compter <scène>                      objets, triangles et points, comparés à ce que Three.js a compté
//!   scene-paf photo <scène> <image> <dossier> [opaque|scene|finale]      dessine l'image, la compare à celle de Three.js et écrit rust, three et ecart (× 4) en PNG
//!   scene-paf cartes                               cartes graphiques trouvées
#[cfg(target_arch = "wasm32")] fn main() {}
#[cfg(not(target_arch = "wasm32"))]
fn main() -> Result<(), Box<dyn std::error::Error>> {
    use scene_paf::{maths::f16, rendu::{Etape, Moteur}, scene::Scene}; use std::{fs, path::Path};
    let a: Vec<String> = std::env::args().skip(1).collect(); let lire = |d: &str| -> Result<Scene, Box<dyn std::error::Error>> { Ok(Scene::lire(&fs::read_to_string(Path::new(d).join("scene.json"))?, fs::read(Path::new(d).join("scene.bin"))?)?) };
    let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle());
    match a.iter().map(|s| s.as_str()).collect::<Vec<_>>()[..] {
        ["cartes"] => for c in pollster::block_on(i.enumerate_adapters(wgpu::Backends::all())) { println!("{:?}", c.get_info()); },
        ["compter", d] => { let s = lire(d)?; let mut cles: Vec<_> = s.d.comptes.iter().collect(); cles.sort(); let mut bon = true; for (k, n) in cles { let (t, f) = k.split_once('-').unwrap(); let vu = s.image(f.parse()?).compter(t == "opaque"); bon &= vu == *n; println!("{} {k} : {} dessins, {} triangles, {} points{}", if vu == *n { "✓" } else { "✗" }, vu[0], vu[1], vu[2], if vu == *n { String::new() } else { format!(" ; Three.js : {n:?}") }); } if !bon { std::process::exit(1); } }
        ["photo", d, f, sortie, ref reste @ ..] => {
            let nom = reste.first().copied().unwrap_or("finale"); let etape = match nom { "opaque" => Etape::Opaques, "scene" => Etape::Scene, _ => Etape::Finale };
            let s = lire(d)?; let f: usize = f.parse()?; let carte = pollster::block_on(i.request_adapter(&Default::default()))?; let (app, file) = pollster::block_on(carte.request_device(&wgpu::DeviceDescriptor { required_limits: carte.limits(), ..Default::default() }))?;
            let (w, h) = (s.d.taille[0], s.d.taille[1]); let mut m = Moteur::nouveau(&app, &file, &s, scene_paf::finale::SORTIE); println!("{} programmes, sur {}", m.tuyaux(), carte.get_info().name); let t = m.dessiner(&app, &file, &s, f, (w, h), etape, None).unwrap(); let octets = if etape == Etape::Finale { 4 } else { 8 };
            let pas = (w * octets).next_multiple_of(256); let b = app.create_buffer(&wgpu::BufferDescriptor { label: None, size: (pas * h) as u64, usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ, mapped_at_creation: false }); let mut e = app.create_command_encoder(&Default::default());
            e.copy_texture_to_buffer(t.as_image_copy(), wgpu::TexelCopyBufferInfo { buffer: &b, layout: wgpu::TexelCopyBufferLayout { offset: 0, bytes_per_row: Some(pas), rows_per_image: None } }, wgpu::Extent3d { width: w, height: h, depth_or_array_layers: 1 }); file.submit([e.finish()]); b.map_async(wgpu::MapMode::Read, .., |r| r.unwrap()); app.poll(wgpu::PollType::wait_indefinitely())?;
            let vu = b.get_mapped_range(..)?; let lignes: Vec<u8> = (0..h).flat_map(|y| vu[(y * pas) as usize..(y * pas + w * octets) as usize].to_vec()).collect();
            let (moi, eux): (Vec<u8>, Vec<u8>) = if etape == Etape::Finale {
                let mut p = png::Decoder::new(std::io::BufReader::new(fs::File::open(Path::new(d).join(format!("finale-{f}.png")))?)).read_info()?; let mut o = vec![0; p.output_buffer_size().unwrap()]; let i = p.next_frame(&mut o)?; let n = i.color_type.samples(); (lignes.chunks(4).flat_map(|c| [c[0], c[1], c[2]]).collect(), o[..i.buffer_size()].chunks(n).flat_map(|c| [c[0], c[1], c[2]]).collect())
            } else {
                let r = fs::read(Path::new(d).join(format!("{nom}-{f}.f16")))?; let l = (w * 8) as usize; let r: Vec<u8> = r.chunks(l).rev().flatten().copied().collect(); // Three.js range ses lignes de bas en haut
                let ecran = |v: &[u8]| -> Vec<u8> { v.chunks(8).flat_map(|p| { let n = |k: usize| f16(u16::from_le_bytes([p[k], p[k + 1]])); neutre([n(0), n(2), n(4)], s.d.communs.exposition) }).collect() }; (ecran(&lignes), ecran(&r))
            };
            let (mut som, mut net) = (0u64, 0u32); let ecart: Vec<u8> = moi.chunks(3).zip(eux.chunks(3)).flat_map(|(a, b)| { let e: Vec<u8> = a.iter().zip(b).map(|(x, y)| x.abs_diff(*y)).collect(); som += e.iter().map(|x| *x as u64).sum::<u64>(); net += (*e.iter().max().unwrap() > 24) as u32; e.into_iter().map(|x| x.saturating_mul(4)).collect::<Vec<_>>() }).collect();
            println!("{nom} {f} : écart moyen {:.2} sur 255, {:.2} % de pixels nettement différents", som as f64 / (w * h * 3) as f64, net as f64 * 100. / (w * h) as f64); fs::create_dir_all(sortie)?; for (n, v) in [("rust", &moi), ("three", &eux), ("ecart", &ecart)] { let mut p = png::Encoder::new(fs::File::create(Path::new(sortie).join(format!("{n}-{nom}-{f}.png")))?, w, h); p.set_color(png::ColorType::Rgb); p.write_header()?.write_image_data(v)?; }
        }
        _ => { eprintln!("scene-paf compter|photo|cartes : voir l'en-tête de src/main.rs"); std::process::exit(2) }
    }
    Ok(())
}
/// des couleurs calculées à celles de l'écran : courbe « Neutral » de Three.js, puis sRGB
#[cfg(not(target_arch = "wasm32"))]
fn neutre(c: [f32; 3], expo: f32) -> [u8; 3] {
    let mut c = c.map(|v| v.max(0.) * expo); let x = c[0].min(c[1]).min(c[2]); let o = if x < 0.08 { x - 6.25 * x * x } else { 0.04 }; c = c.map(|v| v - o); let pic = c[0].max(c[1]).max(c[2]); let (d, s) = (0.15f32, 0.8 - 0.04f32);
    if pic >= s { let k = 1. - s; let n = 1. - k * k / (pic + k - s); let g = 1. - 1. / (d * (pic - n) + 1.); c = c.map(|v| { let v = v * n / pic; v + (n - v) * g }); } c.map(|v| { let v = v.clamp(0., 1.); (255. * if v <= 0.0031308 { v * 12.92 } else { 1.055 * v.powf(1. / 2.4) - 0.055 } + 0.5) as u8 })
}
