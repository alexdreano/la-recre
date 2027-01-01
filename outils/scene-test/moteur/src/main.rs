//! Outil de contrôle, sans fenêtre. <jeu> : moteur/jeu, lu dans paf.bin s'il existe (BRUT=1 : dans scene.json et scene.bin).
//!   scene-paf compter <scène>                      objets, triangles et points, comparés à ce que Three.js a compté
//!   scene-paf photo <scène> <image> <dossier> [opaque|scene|finale]      dessine l'image, la compare à celle de Three.js et écrit rust, three et ecart (× 4) en PNG
//!   scene-paf robots [matchs]                      trois adresses contre trois niveaux : parts de victoires, balles coincées ou perdues (quelques secondes)
//!   scene-paf gestes <scène>                       refait en Rust les gestes enregistrés par gestes.mjs, et compare peau et articulations
//!   scene-paf film <jeu> <images> <largeur> <hauteur> [graine]      un robot joue, 30 images par seconde, en rouge-vert-bleu-alpha sur la sortie : à passer à ffmpeg
//!   scene-paf sculpter [espèce…]                   refait les animaux (modeles/) dans moteur/jeu/betes.bin
//!   scene-paf batir                                refait le décor (modeles/decor) dans moteur/jeu/decor.bin
//!   scene-paf reunir <paf.bin> <decor.bin> <betes.bin>      range le décor et les animaux à la suite de la scène du jeu
//!   scene-paf lieu <paf.bin> <animaux.bin> <sortie>      prépare un lieu exporté (serre, aurore, ocean) : sa scène, sans les animaux. LIEU=serre fait jouer plateau, noir, couts et effets là
//!   scene-paf corps [matchs]                      vérifie que rien ne se traverse, en jouant de vrais matchs
//!   scene-paf poser <espèce,espèce…|tous> <dossier> [court]     photographie des animaux au repos, de tous les côtés (VUES=face,visage : ces vues seulement)
//!   scene-paf bouger <espèce> <dossier> <geste…>   une planche par geste (droit, revers, volee, lob, smash, course, joie0…)
//!   scene-paf noir <dossier> [secondes]           joue et dessine des matchs entiers : aucune image ne doit noircir
//!   scene-paf tremblement [espèce…]               un animal calme : raquette, mains et coudes bougent sans à-coup
//!   scene-paf allure                              vitesse et élan des animaux tels qu'on les voit : aucun départ en flèche
//!   scene-paf vignette <espèce> <geste> <image.png>      la carte du jeu (INSTANT, VUE, BALLE : voir plateau.rs)
//!   scene-paf cartes                               cartes graphiques trouvées
#[cfg(target_arch = "wasm32")] fn main() {}
#[cfg(not(target_arch = "wasm32"))]
fn main() -> Result<(), Box<dyn std::error::Error>> {
    use scene_paf::{maths::f16, rendu::{Etape, Moteur}, scene::Scene}; use std::{fs, path::Path};
    let a: Vec<String> = std::env::args().skip(1).collect(); let lire = |d: &str| -> Result<Scene, Box<dyn std::error::Error>> { if Path::new(d).join("paf.bin").exists() && std::env::var("BRUT").is_err() { return Ok(scene_paf::paf::paquet::ouvrir(&fs::read(Path::new(d).join("paf.bin"))?)?); } Ok(scene_paf::paf::paquet::monter(Scene::lire(&fs::read_to_string(Path::new(d).join("scene.json"))?)?, fs::read(Path::new(d).join("scene.bin"))?)?) };
    let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle());
    match a.iter().map(|s| s.as_str()).collect::<Vec<_>>()[..] {
        ["cartes"] => for c in pollster::block_on(i.enumerate_adapters(wgpu::Backends::all())) { println!("{:?}", c.get_info()); },
        ["compter", d] => { let s = lire(d)?; let mut cles: Vec<_> = s.d.comptes.iter().collect(); cles.sort(); let mut bon = true; for (k, n) in cles { let (t, f) = k.split_once('-').unwrap(); let vu = s.compter(&s.image(f.parse()?), t == "opaque"); bon &= vu == *n; println!("{} {k} : {} dessins, {} triangles, {} points{}", if vu == *n { "✓" } else { "✗" }, vu[0], vu[1], vu[2], if vu == *n { String::new() } else { format!(" ; Three.js : {n:?}") }); } if !bon { std::process::exit(1); } }
        ["sculpter", ref n @ ..] => scene_paf::atelier::sculpter(if n.is_empty() { &scene_paf::modeles::SCULPTEES } else { n }, Path::new("jeu/betes.bin"))?,
        ["reunir", jeu, decor, betes] => fs::write(jeu, scene_paf::paf::paquet::reunir(&fs::read(jeu)?, &fs::read(decor)?, &fs::read(betes)?)?)?,
        ["lieu", jeu, animaux, vers] => { let l = scene_paf::paf::paquet::lieu(&fs::read(jeu)?, &fs::read(animaux)?)?; println!("{vers} : {:.2} Mo", l.len() as f64 / 1e6); fs::write(vers, l)? },
        ["batir"] => { let d = scene_paf::modeles::decor::batir(); let o = d.ecrire(); println!("decor.bin : {} ko", o.len() / 1000); fs::write("jeu/decor.bin", o)? },
        ["corps", ref n @ ..] => if !scene_paf::controle::corps(n.first().map_or(Ok(20), |n| n.parse())?) { std::process::exit(1); },
        ["poser", nom, d, ref r @ ..] => {
            use scene_paf::{atelier::*, geo::*, paf::bete::Visage}; let mut a = Atelier::ouvrir(Path::new("../../../games/paf/rust/paf.bin"), Path::new("jeu/betes.bin"))?; fs::create_dir_all(d)?; let studio = !r.contains(&"court"); let vues = std::env::var("VUES").unwrap_or_default();
            let tous: Vec<String> = a.betes.iter().map(|b| b.nom.clone()).collect(); for nom in tous.iter().filter(|n| *nom == *"tous" || nom.split(',').any(|q| q == *n)) { let k = tous.iter().position(|q| q == nom).unwrap(); let pose = a.betes[k].repos.clone();
            for (n, angle, haut, loin, vise, champ) in [("face", 0.0, 0.06, 4.2, V(0., 0.76, 0.), 24.), ("trois-quarts", 0.65, 0.12, 4.2, V(0., 0.76, 0.), 24.), ("profil", 1.57, 0.06, 4.2, V(0., 0.76, -0.1), 24.), ("dos", 2.7, 0.2, 4.2, V(0., 0.76, 0.), 24.), ("visage", 0.35, 0.04, 2.6, V(0., 1.15, 0.), 17.), ("main", 0.9, 0.35, 2., V(0.45, 0.5, 0.), 12.)] {
                if !vues.is_empty() && !vues.split(',').any(|v| v == n) { continue; } let v = Vue { angle, haut, loin, vise, champ }; let e = a.etat(k, &pose, &Visage::default(), &v, 1., studio, 16); a.photo(&e, (900, 900), &Path::new(d).join(format!("{nom}-{n}.png")))?; } }
        }
        ["bouger", nom, d, ref gestes @ ..] => { use scene_paf::atelier::*; let mut a = Atelier::ouvrir(Path::new("../../../games/paf/rust/paf.bin"), Path::new("jeu/betes.bin"))?; let k = a.betes.iter().position(|b| b.nom == *nom).ok_or("espèce absente de betes.bin")?; fs::create_dir_all(d)?; for g in gestes { a.geste(k, g, &Path::new(d).join(format!("{g}.png")))?; } }
        ["plateau", d, ref n @ ..] => { fs::create_dir_all(d)?; let mut p = scene_paf::plateau::Plateau::ouvrir()?; for n in if n.is_empty() { &["pc", "debout", "couche", "accueil"][..] } else { n } { p.photo(n, &Path::new(d).join(format!("{n}.png")))?; } }
        ["vignette", espece, geste, vers] => scene_paf::plateau::Plateau::ouvrir()?.vignette(espece, geste, Path::new(vers))?,
        ["effets", d] => { fs::create_dir_all(d)?; scene_paf::plateau::Plateau::ouvrir()?.effets(Path::new(d))?; }
        ["noir", d, ref n @ ..] => if !scene_paf::plateau::Plateau::ouvrir()?.noir(Path::new(d), n.first().map_or(Ok(45.), |n| n.parse())?)? { std::process::exit(1); },
        ["couts", ref n @ ..] => { let mut p = scene_paf::plateau::Plateau::ouvrir()?; for n in n { p.couts(n)?; } }
        ["mesurer", ref noms @ ..] => { let mut s = scene_paf::paf::paquet::ouvrir(&fs::read("../../../games/paf/rust/paf.bin")?)?; let mut l = vec![]; for m in scene_paf::paf::bete::deballer(&fs::read("jeu/betes.bin")?)? { if noms.is_empty() || noms.iter().any(|n| *n == m.nom) { l.push(scene_paf::paf::bete::ranger(&mut s, &m)); } } let suivant = std::sync::atomic::AtomicUsize::new(0); std::thread::scope(|t| for _ in 0..5 { t.spawn(|| while let Some(b) = l.get(suivant.fetch_add(1, std::sync::atomic::Ordering::Relaxed)) { scene_paf::essai_geste::mesurer(b); }); }); }
        ["tremblement", ref noms @ ..] => if !scene_paf::controle::tremblement(&noms.iter().map(|n| n.to_string()).collect::<Vec<_>>()) { std::process::exit(1); },
        ["allure"] => if !scene_paf::controle::allure(8) { std::process::exit(1); },
        ["robots", ref n @ ..] => if !scene_paf::controle::robots(n.first().map_or(Ok(100), |n| n.parse())?) { std::process::exit(1); },
        ["gestes", d] => { let j: serde_json::Value = serde_json::from_str(&fs::read_to_string(Path::new(d).join("gestes.json"))?)?; let mut bon = true; for a in j.as_array().unwrap() { match gestes(a) { Ok(t) => println!("✓ {t}"), Err(e) => { bon = false; println!("✗ {} : {e}", a["espece"]); } } } if !bon { std::process::exit(1); } }
        ["film", d, n, l, h, ref reste @ ..] => {
            use scene_paf::paf::{partie::*, robot::*}; use std::io::Write; let s = lire(d)?; let (n, t): (usize, (u32, u32)) = (n.parse()?, (l.parse()?, h.parse()?)); let mut g: u64 = reste.first().map_or(Ok(7), |g| g.parse())?; let carte = pollster::block_on(i.request_adapter(&Default::default()))?; let (app, file) = pollster::block_on(carte.request_device(&wgpu::DeviceDescriptor { required_limits: carte.limits(), ..Default::default() }))?; let mut m = Moteur::nouveau(&app, &file, &s, scene_paf::finale::SORTIE); let mut p = Partie::nouvelle(&s, std::rc::Rc::new(std::cell::RefCell::new(move |_: Tirage| { g ^= g << 13; g ^= g >> 7; g ^= g << 17; (g >> 11) as f64 / (1u64 << 53) as f64 })))?; p.commencer(1); let mut sortie = std::io::stdout().lock();
            let mut r = Robot::nouveau(0.85, 3);
            for f in 0..n * 2 { if p.m.as_ref().is_none_or(|m| m.terminee) { p.commencer(1); } let (k, frappe) = r.jouer(p.m.as_ref().unwrap(), 1. / 60.); if let Some(c) = frappe { p.frapper(c, k); } p.avancer(1. / 60., k, t.0 as f64 / t.1 as f64); if f % 2 == 0 { continue; } let mut e = p.etat.clone(); (e.ombre, e.reflet) = (true, true); m.dessiner(&app, &file, &s, &e, t, Etape::Finale, None); sortie.write_all(&pollster::block_on(m.relire(&app, &file, Etape::Finale)?)?)?; }
        }
        ["photo", d, f, sortie, ref reste @ ..] => {
            let nom = reste.first().copied().unwrap_or("finale"); let etape = match nom { "opaque" => Etape::Opaques, "scene" => Etape::Scene, _ => Etape::Finale };
            let s = lire(d)?; let f: usize = f.parse()?; let carte = pollster::block_on(i.request_adapter(&Default::default()))?; let (app, file) = pollster::block_on(carte.request_device(&wgpu::DeviceDescriptor { required_limits: carte.limits(), ..Default::default() }))?;
            let (w, h) = (s.d.taille[0], s.d.taille[1]); let mut m = Moteur::nouveau(&app, &file, &s, scene_paf::finale::SORTIE); println!("{} programmes, sur {}", m.tuyaux(), carte.get_info().name); m.dessiner(&app, &file, &s, &s.image(f), (w, h), etape, None); let lignes = pollster::block_on(m.relire(&app, &file, etape)?)?;
            let (moi, eux): (Vec<u8>, Vec<u8>) = if etape == Etape::Finale {
                (lignes.chunks(4).flat_map(|c| [c[0], c[1], c[2]]).collect(), lire_png(&Path::new(d).join(format!("finale-{f}.png")))?)
            } else {
                let r = fs::read(Path::new(d).join(format!("{nom}-{f}.f16")))?; let l = (w * 8) as usize; let r: Vec<u8> = r.chunks(l).rev().flatten().copied().collect(); // Three.js range ses lignes de bas en haut
                let ecran = |v: &[u8]| -> Vec<u8> { v.chunks(8).flat_map(|p| { let n = |k: usize| f16(u16::from_le_bytes([p[k], p[k + 1]])); neutre([n(0), n(2), n(4)], s.d.communs.exposition) }).collect() }; (ecran(&lignes), ecran(&r))
            };
            comparer(&moi, &eux, (w, h), Path::new(sortie), &format!("{nom}-{f}"))?;
        }
        _ => { eprintln!("scene-paf compter|photo|cartes : voir l'en-tête de src/main.rs"); std::process::exit(2) }
    }
    Ok(())
}
#[cfg(not(target_arch = "wasm32"))]
fn lire_png(f: &std::path::Path) -> Result<Vec<u8>, Box<dyn std::error::Error>> { let mut p = png::Decoder::new(std::io::BufReader::new(std::fs::File::open(f)?)).read_info()?; let mut o = vec![0; p.output_buffer_size().unwrap()]; let i = p.next_frame(&mut o)?; let n = i.color_type.samples(); Ok(o[..i.buffer_size()].chunks(n).flat_map(|c| [c[0], c[1], c[2]]).collect()) }
/// écart moyen entre deux images rouge, vert, bleu ; écrit rust, three et ecart (× 4)
#[cfg(not(target_arch = "wasm32"))]
fn comparer(moi: &[u8], eux: &[u8], (w, h): (u32, u32), sortie: &std::path::Path, nom: &str) -> Result<(), Box<dyn std::error::Error>> {
    let (mut som, mut net) = (0u64, 0u32); let ecart: Vec<u8> = moi.chunks(3).zip(eux.chunks(3)).flat_map(|(a, b)| { let e: Vec<u8> = a.iter().zip(b).map(|(x, y)| x.abs_diff(*y)).collect(); som += e.iter().map(|x| *x as u64).sum::<u64>(); net += (*e.iter().max().unwrap() > 24) as u32; e.into_iter().map(|x| x.saturating_mul(4)).collect::<Vec<_>>() }).collect();
    println!("{nom} : écart moyen {:.2} sur 255, {:.2} % de pixels nettement différents", som as f64 / (w * h * 3) as f64, net as f64 * 100. / (w * h) as f64); std::fs::create_dir_all(sortie)?; for (n, v) in [("rust", moi), ("three", eux), ("ecart", &ecart)] { ecrire_png(&sortie.join(format!("{n}-{nom}.png")), v, w, h)?; } Ok(())
}
#[cfg(not(target_arch = "wasm32"))]
fn ecrire_png(f: &std::path::Path, v: &[u8], w: u32, h: u32) -> Result<(), Box<dyn std::error::Error>> { let mut p = png::Encoder::new(std::fs::File::create(f)?, w, h); p.set_color(png::ColorType::Rgb); p.write_header()?.write_image_data(v)?; Ok(()) }
/// des couleurs calculées à celles de l'écran : courbe « Neutral » de Three.js, puis sRGB
#[cfg(not(target_arch = "wasm32"))]
fn neutre(c: [f32; 3], expo: f32) -> [u8; 3] {
    let mut c = c.map(|v| v.max(0.) * expo); let x = c[0].min(c[1]).min(c[2]); let o = if x < 0.08 { x - 6.25 * x * x } else { 0.04 }; c = c.map(|v| v - o); let pic = c[0].max(c[1]).max(c[2]); let (d, s) = (0.15f32, 0.8 - 0.04f32);
    if pic >= s { let k = 1. - s; let n = 1. - k * k / (pic + k - s); let g = 1. - 1. / (d * (pic - n) + 1.); c = c.map(|v| { let v = v * n / pic; v + (n - v) * g }); } c.map(|v| { let v = v.clamp(0., 1.); (255. * if v <= 0.0031308 { v * 12.92 } else { 1.055 * v.powf(1. / 2.4) - 0.055 } + 0.5) as u8 })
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
