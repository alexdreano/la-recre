//! Ouvre le fichier comprimé d'un jeu, écrit par `emballer.mjs` : la même scène que scene.json et scene.bin, en vingt fois moins. Le même code partout, sans rien demander au navigateur ni au téléphone.
use crate::scene::Description; use serde::Deserialize; use std::borrow::Cow;
#[derive(Deserialize)] pub struct Tete { pub scene: Description, taille: usize, pub blocs: Vec<Bloc> }
/// un morceau : sa place une fois ouvert (octets, taille), son poids ici, et de quoi le rouvrir
#[derive(Deserialize)] pub struct Bloc { pub octets: usize, pub taille: usize, code: String, pub poids: usize, #[serde(default)] deflate: Option<usize>, #[serde(default)] n: usize, #[serde(default)] pas: usize, #[serde(default)] nombre: usize, #[serde(default)] largeur: usize, #[serde(default)] canaux: usize, #[serde(default)] min: Vec<f64>, #[serde(default)] ech: Vec<f64> }
pub fn degonfler(o: &[u8]) -> Result<Vec<u8>, String> { miniz_oxide::inflate::decompress_to_vec(o).map_err(|e| format!("fichier abîmé : {e:?}")) }

/// la scène décrite, ses octets, et où commence la suite du fichier : chaque jeu y range ce qu'il veut, et finit par `Scene::monter`
pub fn ouvrir(o: &[u8]) -> Result<(Description, Vec<u8>, usize), String> {
    if o.get(..4) != Some(b"PAF1") { return Err("ce n'est pas un fichier de jeu".into()); } let n = u32::from_le_bytes(o.get(4..8).ok_or("fichier coupé")?.try_into().unwrap()) as usize; let t: Tete = serde_json::from_slice(&degonfler(o.get(8..8 + n).ok_or("fichier coupé")?)?).map_err(|e| format!("en-tête : {e}"))?;
    let mut bin = vec![0u8; t.taille]; let mut a = 8 + n;
    for b in &t.blocs { let brut = o.get(a..a + b.poids).ok_or("fichier coupé")?; a += b.poids; let brut = if let Some(l) = b.deflate { let v = degonfler(brut)?; if v.len() != l { return Err("bloc abîmé".into()); } Cow::Owned(v) } else { Cow::Borrowed(brut) }; ouvrir_bloc(b, &brut, bin.get_mut(b.octets..b.octets + b.taille).ok_or("bloc hors du fichier")?)?; }
    Ok((t.scene, bin, a))
}
/// où finit la scène qui commence ce fichier, sans l'ouvrir
pub fn longueur(o: &[u8]) -> Result<usize, String> {
    #[derive(Deserialize)] struct Poids { poids: usize } #[derive(Deserialize)] struct Blocs { blocs: Vec<Poids> }
    let n = u32::from_le_bytes(o.get(4..8).ok_or("fichier coupé")?.try_into().unwrap()) as usize; let t: Blocs = serde_json::from_slice(&degonfler(o.get(8..8 + n).ok_or("fichier coupé")?)?).map_err(|e| format!("en-tête : {e}"))?;
    let l = 8 + n + t.blocs.iter().map(|b| b.poids).sum::<usize>(); if l > o.len() { return Err("fichier coupé".into()); } Ok(l)
}
fn ouvrir_bloc(b: &Bloc, o: &[u8], vers: &mut [u8]) -> Result<(), String> {
    let juste = |bon: bool| if bon { Ok(()) } else { Err(format!("bloc {} mal rangé", b.code)) };
    match b.code.as_str() {
        "vide" => {}
        "sommets" => { juste(vers.len() == b.nombre * b.pas)?; sommets(vers, b.pas, o)?; }
        "nombres" => {
            juste(vers.len() == b.nombre * b.n * 4 && b.min.len() == b.n && b.ech.len() == b.n && b.n * 2 <= b.pas)?; let mut u = vec![0u8; b.nombre * b.pas]; sommets(&mut u, b.pas, o)?;
            for (v, r) in vers.chunks_exact_mut(b.n * 4).zip(u.chunks_exact(b.pas)) { for c in 0..b.n { let x = b.min[c] + u16::from_le_bytes([r[c * 2], r[c * 2 + 1]]) as f64 * b.ech[c]; v[c * 4..c * 4 + 4].copy_from_slice(&(x as f32).to_le_bytes()); } }
        }
        "triangles" => { juste(vers.len() == b.nombre * b.pas)?; let mut i = vec![0u32; b.nombre]; meshopt_rs::index::buffer::decode_index_buffer(&mut i, o).map_err(|e| format!("triangles : {e:?}"))?; if b.pas == 2 { for (v, i) in vers.chunks_exact_mut(2).zip(i) { v.copy_from_slice(&(i as u16).to_le_bytes()); } } else { vers.copy_from_slice(bytemuck::cast_slice(&i)); } }
        "webp" => {
            let non = |e: image_webp::DecodingError| format!("image : {e}"); let mut d = image_webp::WebPDecoder::new(std::io::Cursor::new(o)).map_err(non)?; let mut v = vec![0; d.output_buffer_size().ok_or("image trop grande")?]; d.read_image(&mut v).map_err(non)?; let n = if d.has_alpha() { 4 } else { 3 }; juste(vers.len() / b.canaux == v.len() / n)?;
            for (r, p) in vers.chunks_exact_mut(b.canaux).zip(v.chunks_exact(n)) { if b.canaux == 1 { r[0] = p[1]; } else { r[..3].copy_from_slice(&p[..3]); r[3] = if n == 4 { p[3] } else { 255 }; } }
        }
        "bruit" => { let (l, h) = (b.largeur, b.nombre); juste(vers.len() == l * h * 16 && o.len() == l * h * 2)?; let f = |x: usize, y: usize| { let i = (y % h * l + x % l) * 2; (u16::from_le_bytes([o[i], o[i + 1]]) as f32 / 65535.).to_le_bytes() }; for (i, v) in vers.chunks_exact_mut(16).enumerate() { let (x, y) = (i % l, i / l); for (k, p) in [f(x, y), f(x + 1, y), f(x, y + 1), f(x + 1, y + 1)].iter().enumerate() { v[k * 4..k * 4 + 4].copy_from_slice(p); } } }
        "demi" => { let n = b.nombre; juste(vers.len() == n * 8 && o.len() == n * 6)?; for c in 0..3 { let mut a = 0u16; for i in 0..n { a = a.wrapping_add(u16::from_le_bytes([o[c * n * 2 + i], o[c * n * 2 + n + i]])); vers[i * 8 + c * 2..i * 8 + c * 2 + 2].copy_from_slice(&(a << 3).to_le_bytes()); } } for v in vers.chunks_exact_mut(8) { v[6..].copy_from_slice(&0x3c00u16.to_le_bytes()); } }
        c => return Err(format!("bloc {c} inconnu")),
    } Ok(())
}
/// sommets comprimés par meshoptimizer ; un sommet fait `pas` octets
fn sommets(vers: &mut [u8], pas: usize, o: &[u8]) -> Result<(), String> {
    macro_rules! tailles { ($($n:literal)*) => { match pas { $($n => meshopt_rs::vertex::buffer::decode_vertex_buffer(bytemuck::cast_slice_mut::<u8, [u8; $n]>(vers), o).map_err(|e| format!("sommets : {e:?}")),)* _ => Err(format!("sommets de {pas} octets")) } } } tailles!(4 8 12 16)
}
/// une image WebP, en quatre octets par point
pub fn webp(o: &[u8]) -> Option<Vec<u8>> { let mut d = image_webp::WebPDecoder::new(std::io::Cursor::new(o)).ok()?; let mut v = vec![0; d.output_buffer_size()?]; d.read_image(&mut v).ok()?; if d.has_alpha() { return Some(v); } Some(v.chunks_exact(3).flat_map(|p| [p[0], p[1], p[2], 255]).collect()) }
