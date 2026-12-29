//! Outil de contrôle, sans fenêtre. <jeu> : moteur/jeu, lu dans paf.bin s'il existe (BRUT=1 : dans scene.json et scene.bin).
//!   scene-paf compter <scène>                      objets, triangles et points, comparés à ce que Three.js a compté
//!   scene-paf photo <scène> <image> <dossier> [opaque|scene|finale]      dessine l'image, la compare à celle de Three.js et écrit rust, three et ecart (× 4) en PNG
//!   scene-paf rejouer <scène>                      rejoue en Rust les matchs enregistrés par tracer.mjs, et compare chaque image
//!   scene-paf gestes <scène>                       refait en Rust les gestes enregistrés par gestes.mjs, et compare peau et articulations
//!   scene-paf suivre <jeu> [état dossier]          refait en Rust le match témoin de `exporter.mjs jeu`, animaux, caméra et effets compris ; avec un état (6, 40 ou 90), le dessine et le compare à la photo de Three.js
//!   scene-paf film <jeu> <images> <largeur> <hauteur> [graine]      un robot joue, 30 images par seconde, en rouge-vert-bleu-alpha sur la sortie : à passer à ffmpeg
//!   scene-paf cartes                               cartes graphiques trouvées
#[cfg(target_arch = "wasm32")] fn main() {}
#[cfg(not(target_arch = "wasm32"))]
fn main() -> Result<(), Box<dyn std::error::Error>> {
    use scene_paf::{maths::f16, rendu::{Etape, Moteur}, scene::Scene}; use std::{fs, path::Path};
    let a: Vec<String> = std::env::args().skip(1).collect(); let lire = |d: &str| -> Result<Scene, Box<dyn std::error::Error>> { if Path::new(d).join("paf.bin").exists() && std::env::var("BRUT").is_err() { return Ok(scene_paf::paquet::ouvrir(&fs::read(Path::new(d).join("paf.bin"))?)?); } Ok(Scene::lire(&fs::read_to_string(Path::new(d).join("scene.json"))?, fs::read(Path::new(d).join("scene.bin"))?)?) };
    let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle());
    match a.iter().map(|s| s.as_str()).collect::<Vec<_>>()[..] {
        ["cartes"] => for c in pollster::block_on(i.enumerate_adapters(wgpu::Backends::all())) { println!("{:?}", c.get_info()); },
        ["compter", d] => { let s = lire(d)?; let mut cles: Vec<_> = s.d.comptes.iter().collect(); cles.sort(); let mut bon = true; for (k, n) in cles { let (t, f) = k.split_once('-').unwrap(); let vu = s.compter(&s.image(f.parse()?), t == "opaque"); bon &= vu == *n; println!("{} {k} : {} dessins, {} triangles, {} points{}", if vu == *n { "✓" } else { "✗" }, vu[0], vu[1], vu[2], if vu == *n { String::new() } else { format!(" ; Three.js : {n:?}") }); } if !bon { std::process::exit(1); } }
        ["rejouer", d] => { let mut bon = true; for n in 0..5 { match rejouer(&fs::read_to_string(Path::new(d).join(format!("match-{n}.json")))?) { Ok(t) => println!("✓ match {n} : {t}"), Err(e) => { bon = false; println!("✗ match {n} : {e}"); } } } if !bon { std::process::exit(1); } }
        ["gestes", d] => { let j: serde_json::Value = serde_json::from_str(&fs::read_to_string(Path::new(d).join("gestes.json"))?)?; let mut bon = true; for a in j.as_array().unwrap() { match gestes(a) { Ok(t) => println!("✓ {t}"), Err(e) => { bon = false; println!("✗ {} : {e}", a["espece"]); } } } if !bon { std::process::exit(1); } }
        ["suivre", d, ref reste @ ..] => { let s = lire(d)?; let voulu = reste.first().map(|f| f.parse::<usize>()).transpose()?; match suivre(&s, Path::new(d), voulu) { Ok((t, e)) => { println!("✓ {t}"); if let (Some(e), Some(f)) = (e, voulu) { let (w, h) = (s.d.taille[0], s.d.taille[1]); let moi = dessiner(&s, &e, (w, h))?; let eux = lire_png(&Path::new(d).join(format!("temoin-{f}.png")))?; comparer(&moi, &eux, (w, h), Path::new(reste[1]), &format!("jeu-{f}"))?; } } Err(e) => { println!("✗ {e}"); std::process::exit(1); } } }
        ["film", d, n, l, h, ref reste @ ..] => {
            use scene_paf::paf::{partie::*, regles::*}; use std::io::Write; let s = lire(d)?; let (n, t): (usize, (u32, u32)) = (n.parse()?, (l.parse()?, h.parse()?)); let mut g: u64 = reste.first().map_or(Ok(7), |g| g.parse())?; let carte = pollster::block_on(i.request_adapter(&Default::default()))?; let (app, file) = pollster::block_on(carte.request_device(&wgpu::DeviceDescriptor { required_limits: carte.limits(), ..Default::default() }))?; let mut m = Moteur::nouveau(&app, &file, &s, scene_paf::finale::SORTIE); let mut p = Partie::nouvelle(&s, std::rc::Rc::new(std::cell::RefCell::new(move |_: Tirage| { g ^= g << 13; g ^= g >> 7; g ^= g << 17; (g >> 11) as f64 / (1u64 << 53) as f64 })))?; p.commencer(1); let mut sortie = std::io::stdout().lock();
            for f in 0..n * 2 { let r = p.m.as_ref().filter(|m| !m.terminee).map(|m| { let (o, b, r) = (m.joueurs[0].p, m.balle.p, m.repere); let (x, z) = (r.p[0] - o[0], r.p[2] - o[2]); (Touches { gauche: r.vu && x < -0.5, droite: r.vu && x > 0.5, haut: r.vu && z < -0.5, bas: r.vu && z > 0.5 }, m.balle.tient == Some(0) || m.balle.dernier == 1 && (b[0] - o[0]).hypot(b[2] - o[2]) < 1.7) }); let (k, frappe) = r.unwrap_or_else(|| { p.commencer(1); (Touches::default(), true) }); if frappe { p.frapper(Coup::Rien, k); } p.avancer(1. / 60., k, t.0 as f64 / t.1 as f64); if f % 2 == 0 { continue; } let mut e = p.etat.clone(); (e.ombre, e.reflet) = (true, true); m.dessiner(&app, &file, &s, &e, t, Etape::Finale, None); sortie.write_all(&pollster::block_on(m.relire(&app, &file, Etape::Finale)?)?)?; }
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
/// l'image finie d'un état, sans fenêtre
#[cfg(not(target_arch = "wasm32"))]
fn dessiner(s: &scene_paf::scene::Scene, e: &scene_paf::scene::Etat, t: (u32, u32)) -> Result<Vec<u8>, Box<dyn std::error::Error>> {
    use scene_paf::rendu::*; let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle()); let c = pollster::block_on(i.request_adapter(&Default::default()))?; let (app, file) = pollster::block_on(c.request_device(&wgpu::DeviceDescriptor { required_limits: c.limits(), ..Default::default() }))?; let mut m = Moteur::nouveau(&app, &file, s, scene_paf::finale::SORTIE); println!("{} programmes, {:?}", m.tuyaux(), s.compter(e, false)); m.dessiner(&app, &file, s, e, t, Etape::Finale, None);
    let o = pollster::block_on(m.relire(&app, &file, Etape::Finale)?)?; Ok(o.chunks(4).flat_map(|c| [c[0], c[1], c[2]]).collect())
}
/// refait le match témoin ; rend le bilan et l'état demandé
#[cfg(not(target_arch = "wasm32"))]
fn suivre(s: &scene_paf::scene::Scene, d: &std::path::Path, voulu: Option<usize>) -> Result<(String, Option<scene_paf::scene::Etat>), String> {
    use scene_paf::{paf::{partie::*, regles::*}, scene::Images}; use std::{cell::RefCell, collections::HashMap, rc::Rc}; let dit = |e: std::io::Error| e.to_string(); let j: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(d.join("temoin.json")).map_err(dit)?).unwrap(); let bin = std::fs::read(d.join("temoin.bin")).map_err(dit)?; let im: Images = serde_json::from_value(j["images"].clone()).unwrap();
    let mut h: HashMap<String, std::vec::IntoIter<f64>> = j["hasard"].as_object().unwrap().iter().map(|(k, v)| (k.clone(), serde_json::from_value::<Vec<f64>>(v.clone()).unwrap().into_iter())).collect(); let reste = Rc::new(RefCell::new(HashMap::new())); let r2 = reste.clone();
    let mut p = Partie::nouvelle(s, Rc::new(RefCell::new(move |t: Tirage| { let k = match t { Tirage::Regles => "regles", Tirage::Cligne => "cligne", Tirage::Poudre => "poudre", Tirage::Secousse => "secousse", Tirage::Choix => return 0.3 }; let v = h.get_mut(k).unwrap(); let x = v.next().unwrap_or(f64::NAN); r2.borrow_mut().insert(k, v.len()); x })))?;
    let noms: Vec<String> = p.especes().map(|s| s.to_string()).collect(); let q = j["joueurs"].as_array().unwrap(); let qui = q.iter().map(|q| Perso { espece: noms.iter().position(|n| q["espece"] == *n).unwrap(), camp: CAMPS.iter().flatten().find(|c| q["accent"] == **c).unwrap(), visiere: q["visiere"] == true }).collect(); let dep = |i: usize| (q[i]["depart"][0].as_f64().unwrap(), q[i]["depart"][1].as_f64().unwrap() - 0.5); p.distribuer(qui, [dep(0), dep(1)]);
    p.temps = j["t0"].as_f64().unwrap(); p.commencer(j["niveau"].as_u64().unwrap() as usize); let aspect = im_aspect(s, &im, &bin); let (mut n, mut pire, mut garde) = (0, HashMap::<String, (f64, usize)>::new(), None); let pas = j["pas"].as_array().unwrap();
    for (f, a) in pas.iter().enumerate() {
        let t = a[1].as_str().unwrap(); let t = Touches { gauche: t.contains('L'), droite: t.contains('R'), haut: t.contains('U'), bas: t.contains('D') }; for e in a[2].as_array().unwrap() { p.frapper(if e == "lob" { Coup::Lob } else { Coup::Rien }, t); } p.avancer(a[0].as_f64().unwrap(), t, aspect); if a[3] != 1 { continue; }
        let vrai = s.enregistree(&im, &bin, n); let e = &p.etat; let mut voir = |quoi: String, a: &[f32], b: &[f32], tol: f64| -> Result<(), String> { if a.len() != b.len() { return Err(format!("image {f}, {quoi} : {} nombres au lieu de {}", a.len(), b.len())); } for (k, (x, y)) in a.iter().zip(b).enumerate() { let q = (*x as f64 - *y as f64).abs(); let z = pire.entry(quoi.split(' ').next().unwrap().into()).or_insert((0., 0)); if q > z.0 { *z = (q, f); } if !(q <= tol) { return Err(format!("image {f} (état {n}), {quoi}, nombre {k} : {x} au lieu de {y}")); } } Ok(()) };
        for i in 0..e.vus.len() { if e.vus[i] != vrai.vus[i] { let r = s.d.jeu["roles"].as_object().unwrap().iter().find(|r| *r.1 == i); return Err(format!("image {f} : objet {i} {r:?} visible {} au lieu de {}", e.vus[i], vrai.vus[i])); } }
        voir("caméra".into(), &e.vue, &vrai.vue, 1e-4)?; voir("projection".into(), &e.projection, &vrai.projection, 1e-4)?; voir("temps".into(), &[e.temps], &[vrai.temps], 1e-4)?; for i in (0..e.vus.len()).filter(|i| e.vus[*i] && s.d.objets[*i].squelette.is_none()) { voir(format!("places {i}"), &e.matrices[i], &vrai.matrices[i], 2e-4)?; } for i in 0..e.os.len() { voir(format!("articulations {i}"), &e.os[i], &vrai.os[i], 2e-4)?; }
        let montre = |g: usize| s.d.objets.iter().enumerate().any(|(i, o)| o.geometrie == g && e.vus[i]); for a in &e.attributs { if !montre(a.geometrie) { continue; } let b = vrai.attributs.iter().find(|b| b.geometrie == a.geometrie && b.nom == a.nom).ok_or(format!("forme {} absente du témoin", a.geometrie))?; voir(format!("formes {} {}", a.geometrie, a.nom), &a.nombres, &b.nombres, 1e-3)?; }
        for (m, v) in &vrai.uniformes { if !s.d.objets.iter().enumerate().any(|(i, o)| e.vus[i] && o.parts.iter().any(|p| p.matiere == *m)) { continue; } if let Some(u) = e.uniformes.iter().find(|u| u.0 == *m) { voir(format!("réglages {m}"), &u.1, v, 1e-4)?; } else if if s.d.matieres[*m].base == "propre" { s.d.matieres[*m].reglages != *v } else { s.d.matieres[*m].opacite != v[0] } { return Err(format!("image {f} : réglages {m} oubliés, {v:?}")); } } if voulu == Some(n) { garde = Some(p.etat.clone()); } n += 1;
    }
    let r = reste.borrow(); if r.values().any(|v| *v > 0) || p.ecran != Ecran::Fin { return Err(format!("fin différente : {:?}, tirages en trop {r:?}", p.ecran)); } let mut l: Vec<_> = pire.into_iter().map(|(k, (v, f))| format!("{k} {v:.0e} (image {f})")).collect(); l.sort(); Ok((format!("{} images de match, {n} états complets identiques ; plus grands écarts : {}", pas.len(), l.join(", ")), garde))
}
#[cfg(not(target_arch = "wasm32"))]
fn im_aspect(s: &scene_paf::scene::Scene, im: &scene_paf::scene::Images, bin: &[u8]) -> f64 { let e = s.enregistree(im, bin, 0); (e.projection[5] / e.projection[0]) as f64 }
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
