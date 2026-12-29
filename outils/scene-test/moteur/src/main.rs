//! Outil de contrôle, sans fenêtre.
//!   scene-paf compter <scène>                      objets, triangles et points, comparés à ce que Three.js a compté
//!   scene-paf photo <scène> <image> <dossier> [opaque|scene|finale]      dessine l'image, la compare à celle de Three.js et écrit rust, three et ecart (× 4) en PNG
//!   scene-paf rejouer <scène>                      rejoue en Rust les matchs enregistrés par tracer.mjs, et compare chaque image
//!   scene-paf gestes <scène>                       refait en Rust les gestes enregistrés par gestes.mjs, et compare peau et articulations
//!   scene-paf cartes                               cartes graphiques trouvées
#[cfg(target_arch = "wasm32")] fn main() {}
#[cfg(not(target_arch = "wasm32"))]
fn main() -> Result<(), Box<dyn std::error::Error>> {
    use scene_paf::{maths::f16, rendu::{Etape, Moteur}, scene::Scene}; use std::{fs, path::Path};
    let a: Vec<String> = std::env::args().skip(1).collect(); let lire = |d: &str| -> Result<Scene, Box<dyn std::error::Error>> { Ok(Scene::lire(&fs::read_to_string(Path::new(d).join("scene.json"))?, fs::read(Path::new(d).join("scene.bin"))?)?) };
    let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle());
    match a.iter().map(|s| s.as_str()).collect::<Vec<_>>()[..] {
        ["cartes"] => for c in pollster::block_on(i.enumerate_adapters(wgpu::Backends::all())) { println!("{:?}", c.get_info()); },
        ["compter", d] => { let s = lire(d)?; let mut cles: Vec<_> = s.d.comptes.iter().collect(); cles.sort(); let mut bon = true; for (k, n) in cles { let (t, f) = k.split_once('-').unwrap(); let vu = s.compter(&s.image(f.parse()?), t == "opaque"); bon &= vu == *n; println!("{} {k} : {} dessins, {} triangles, {} points{}", if vu == *n { "✓" } else { "✗" }, vu[0], vu[1], vu[2], if vu == *n { String::new() } else { format!(" ; Three.js : {n:?}") }); } if !bon { std::process::exit(1); } }
        ["rejouer", d] => { let mut bon = true; for n in 0..5 { match rejouer(&fs::read_to_string(Path::new(d).join(format!("match-{n}.json")))?) { Ok(t) => println!("✓ match {n} : {t}"), Err(e) => { bon = false; println!("✗ match {n} : {e}"); } } } if !bon { std::process::exit(1); } }
        ["gestes", d] => { let j: serde_json::Value = serde_json::from_str(&fs::read_to_string(Path::new(d).join("gestes.json"))?)?; let mut bon = true; for a in j.as_array().unwrap() { match gestes(a) { Ok(t) => println!("✓ {t}"), Err(e) => { bon = false; println!("✗ {} : {e}", a["espece"]); } } } if !bon { std::process::exit(1); } }
        ["photo", d, f, sortie, ref reste @ ..] => {
            let nom = reste.first().copied().unwrap_or("finale"); let etape = match nom { "opaque" => Etape::Opaques, "scene" => Etape::Scene, _ => Etape::Finale };
            let s = lire(d)?; let f: usize = f.parse()?; let carte = pollster::block_on(i.request_adapter(&Default::default()))?; let (app, file) = pollster::block_on(carte.request_device(&wgpu::DeviceDescriptor { required_limits: carte.limits(), ..Default::default() }))?;
            let (w, h) = (s.d.taille[0], s.d.taille[1]); let mut m = Moteur::nouveau(&app, &file, &s, scene_paf::finale::SORTIE); println!("{} programmes, sur {}", m.tuyaux(), carte.get_info().name); let t = m.dessiner(&app, &file, &s, &s.image(f), (w, h), etape, None).unwrap(); let octets = if etape == Etape::Finale { 4 } else { 8 };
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

/// rejoue un match enregistré en JavaScript : mêmes durées, mêmes touches, même hasard. Rend le plus grand écart vu
#[cfg(not(target_arch = "wasm32"))]
fn rejouer(json: &str) -> Result<String, String> {
    use scene_paf::paf::regles::*; use serde_json::Value; use std::{cell::Cell, rc::Rc}; let j: Value = serde_json::from_str(json).map_err(|e| e.to_string())?; let h: Vec<f64> = j["hasard"].as_array().unwrap().iter().map(|v| v.as_f64().unwrap()).collect(); let total = h.len(); let i = Rc::new(Cell::new(0)); let k = i.clone();
    let mut m = Match::nouveau(j["niveau"].as_u64().unwrap() as usize, Box::new(move || { let v = h.get(k.get()).copied().unwrap_or(f64::NAN); k.set(k.get() + 1); v })); let images = j["images"].as_array().unwrap(); let mut pire = 0f64;
    for (n, im) in images.iter().enumerate() {
        let t = im[1].as_str().unwrap(); let t = Touches { gauche: t.contains('L'), droite: t.contains('R'), haut: t.contains('U'), bas: t.contains('D') }; for e in im[2].as_array().unwrap() { m.frapper(if e == "lob" { Coup::Lob } else { Coup::Rien }, t); } m.avancer(im[0].as_f64().unwrap(), t); let Some(v) = im[3].as_array() else { break };
        let [a, b] = &m.joueurs; let r = m.repere; let mut p = m.balle.p; if m.balle.tient.is_some() { p[1] = v[7].as_f64().unwrap(); } // balle tenue : sa hauteur suit l'horloge de la page, sans effet sur les règles
        let moi: Vec<f64> = [&a.p[..], &b.p[..], &p[..], &m.balle.v[..], &[m.balle.fx, m.balle.dernier as f64, m.balle.rebonds as f64, m.balle.tient.map_or(0., |i| i as f64 + 1.), r.vu as u8 as f64], &r.p[..], &[m.points[0] as f64, m.points[1] as f64, m.jeux[0] as f64, m.jeux[1] as f64, m.echange as f64, m.long as f64]].concat();
        for (c, x) in moi.iter().enumerate() { if (17..20).contains(&c) && !r.vu { continue; } let e = (x - v[c].as_f64().unwrap()).abs(); pire = pire.max(e); if e.is_nan() || e > 1e-6 { return Err(format!("image {n}, nombre {c} : {x} au lieu de {}, après {} tirages sur {total}", v[c], i.get())); } }
        let ph = match m.phase { Phase::Service => "service", Phase::Jeu => "jeu", Phase::Fini => "fini" }; let nom = |c: Coup| match c { Coup::Rien => "", Coup::Drive => "drive", Coup::Lob => "lob", Coup::Smash => "smash", Coup::Service => "service" }; if v[26] != ph || v[29] != nom(a.coup) || v[30] != nom(b.coup) || (v[27].as_f64().unwrap() - a.frappe).abs() > 1e-9 { return Err(format!("image {n} : phase {ph}, coups {:?} {:?}, frappe {}", a.coup, b.coup, a.frappe)); }
    }
    let b = &j["bilan"]; let points = m.faits.iter().find_map(|f| if let Fait::Fin { points, .. } = f { Some(*points) } else { None }); if !m.terminee || i.get() != total || b["perdus"] != m.perdus || points.is_none_or(|p| p != b["record"].as_f64().unwrap()) { return Err(format!("fin différente : terminée {}, {} tirages sur {total}, {} points perdus, score {points:?}, attendu {b}", m.terminee, i.get(), m.perdus)); }
    Ok(format!("{} images identiques, {}-{}, {} points perdus, {} points au score, plus grand écart {pire:.1e} m", images.len(), m.jeux[0], m.jeux[1], m.perdus, points.unwrap()))
}

/// refait les gestes d'une espèce : même départ, mêmes états. Rend le plus grand écart vu
#[cfg(not(target_arch = "wasm32"))]
fn gestes(j: &serde_json::Value) -> Result<String, String> {
    use scene_paf::paf::{animal::*, regles::Coup}; use serde_json::{Value, from_value}; let n = |v: &Value| v.as_f64().unwrap(); let v3 = |v: &Value| [n(&v[0]), n(&v[1]), n(&v[2])]; let os: Vec<Os> = from_value(j["os"].clone()).map_err(|e| e.to_string())?; let peau: Vec<usize> = from_value(j["peau"].clone()).unwrap();
    let mut a = Animal::nouveau(from_value(j["oreilles"].clone()).unwrap(), from_value(j["queue"].clone()).unwrap(), os, n(&j["depart"][0]), n(&j["depart"][1])); let mut tires = j["tires"].as_array().unwrap().iter().map(n); let (mut pire, mut vus) = (0f64, 0);
    for (i, im) in j["images"].as_array().unwrap().iter().enumerate() {
        let d = &im["d"]; let genre = match d["genre"].as_str().unwrap() { "lob" => Coup::Lob, "smash" => Coup::Smash, "service" => Coup::Service, _ => Coup::Drive }; let e = Etat { vx: n(&d["vx"]), vz: n(&d["vz"]), arme: n(&d["arme"]), coup: n(&d["coup"]), genre, lobe: d["genre0"] == "lob", droit: d["droit"] == true, balle: d["balle"].is_array().then(|| v3(&d["balle"])), frappe: v3(&d["frappe"]), joie: n(&d["joie"]), tient: d["tient"] == true, pose: n(&d["pose"]), regard: d["regard"].is_array().then(|| v3(&d["regard"])) };
        let p = &im["pose"]; a.animer(n(&im["dt"]), &e, ([n(&p[0]), 0., n(&p[1])], n(&p[2])), &mut || tires.next().unwrap()); let vu = &im["vu"]; if vu.is_null() { continue; } vus += 1; let art: Vec<f32> = peau.iter().flat_map(|k| a.articulations[*k]).collect();
        for (nom, moi) in [("tubes", &a.places[..]), ("normales", &a.normales[..]), ("os", &art[..]), ("raquette", &a.raquette[..])] { let eux = vu[nom].as_array().unwrap(); if eux.len() != moi.len() { return Err(format!("{nom} : {} nombres au lieu de {}", moi.len(), eux.len())); } for (k, (x, y)) in moi.iter().zip(eux).enumerate() { let q = (*x as f64 - n(y)).abs(); pire = pire.max(q); if q.is_nan() || q > 1e-4 { return Err(format!("image {i}, {nom} {k} : {x} au lieu de {y} ; état {d}")); } } }
    }
    Ok(format!("{} : {vus} poses, {} articulations, {} sommets souples, plus grand écart {pire:.1e}", j["espece"].as_str().unwrap(), peau.len(), a.places.len() / 3))
}
