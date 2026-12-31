//! paf.bin : la scène exportée, puis le décor bâti et les animaux sculptés. Un autre lieu (serre.bin, aurore.bin, ocean.bin) : sa scène seule, au décor cuit, puis animaux.bin.
use crate::{paquet, scene::{Description, Scene}};
#[cfg(not(target_arch = "wasm32"))] use crate::paquet::{Tete, degonfler};
/// une scène de Paf, avec ses programmes et la liste de ce qu'il réécrit en route
/// « verre » est, pour le moteur, le nom de ses propres petites formes (semis.rs) : les vitres d'un lieu, exportées sous ce nom, en prennent un autre
pub fn monter(mut d: Description, bin: Vec<u8>) -> Result<Scene, String> { if d.jeu["lieu"].is_string() { for m in d.matieres.iter_mut().filter(|m| m.nom == "verre") { m.nom = "vitrage".into(); } } let changent = super::partie::changeants(&d); let p = super::programmes::du_lieu(d.jeu["lieu"].as_str())?; Scene::monter(d, bin, p, changent) }
pub fn ouvrir(o: &[u8]) -> Result<Scene, String> {
    let (mut scene, bin, mut a) = paquet::ouvrir(o)?;
    // la balle a déjà son ombre ronde, juste dessous, qui dit où elle est : celle du soleil, plus loin, en ferait deux
     if let Some(b) = scene.jeu["roles"]["balle"].as_u64() { scene.objets[b as usize].jette = false; }
    let mut s = monter(scene, bin)?; if let Some((d, n)) = super::decor::Decor::lire(&o[a..])? { super::decor::ranger(&mut s, &d); a += n; }
    // un lieu est livré sans les animaux : la page met à sa suite le fichier de la galerie (animaux.bin), dont seule la fin sert ici
    if o[a..].starts_with(b"PAF1") { a += paquet::longueur(&o[a..])?; } if a < o.len() { for m in super::bete::deballer(&o[a..])? { let b = super::bete::ranger(&mut s, &m); s.betes.push(b); } } Ok(s)
}
/// ce que la page ouvre pour ce lieu, lu dans games/paf/rust ; `LIEU=serre` (aurore, ocean) pour les outils de contrôle
#[cfg(not(target_arch = "wasm32"))]
pub fn livre() -> std::io::Result<Vec<u8>> { let f = |n: &str| std::fs::read(format!("../../../games/paf/rust/{n}.bin")); match std::env::var("LIEU") { Ok(l) if l != "mer" => Ok([f(&l)?, f("animaux")?].concat()), _ => f("paf") } }
/// un lieu exporté, prêt à livrer : sans les anciens dessins des espèces sculptées, que la page prend dans animaux.bin
#[cfg(not(target_arch = "wasm32"))]
pub fn lieu(o: &[u8], animaux: &[u8]) -> Result<Vec<u8>, String> { let betes = &animaux[paquet::longueur(animaux)?..]; let mut l = reunir(o, &[], betes)?; l.truncate(l.len() - betes.len()); Ok(l) }
/// un fichier de jeu, avec ce décor et ces animaux à la place des siens ; l'ancien décor, que plus rien ne dessine, est retiré
#[cfg(not(target_arch = "wasm32"))]
pub fn reunir(o: &[u8], decor: &[u8], betes: &[u8]) -> Result<Vec<u8>, String> {
    if o.get(..4) != Some(b"PAF1") { return Err("ce n'est pas un fichier de jeu".into()); } let n = u32::from_le_bytes(o.get(4..8).ok_or("fichier coupé")?.try_into().unwrap()) as usize; let brut = degonfler(o.get(8..8 + n).ok_or("fichier coupé")?)?; let non = |e: serde_json::Error| format!("en-tête : {e}"); let t: Tete = serde_json::from_slice(&brut).map_err(non)?; let mut j: serde_json::Value = serde_json::from_slice(&brut).map_err(non)?;
    let d = &t.scene; /* une espèce sculptée n'a plus besoin de son ancien dessin, sauf de sa raquette */ let noms: Vec<String> = super::bete::deballer(betes)?.into_iter().map(|m| m.nom).collect(); let mut inutiles = std::collections::HashSet::new(); for e in d.jeu["especes"].as_array().into_iter().flatten().filter(|e| noms.iter().any(|n| e["nom"] == **n)) { let rangs = |k: &str| e[k].as_array().into_iter().flatten().filter_map(|o| o.as_u64()).map(|o| o as usize).collect::<Vec<_>>(); let raquette = rangs("raquette"); inutiles.extend(rangs("dessins").into_iter().chain(rangs("poils")).filter(|o| !raquette.contains(o))); }
    let mut garder = std::collections::HashSet::new(); let mut cartes = std::collections::HashSet::from([d.places.bruit, d.places.env]); if decor.is_empty() { cartes.insert(d.places.ombre); }
    for (_, q) in d.objets.iter().enumerate().filter(|(i, q)| !q.absent && !inutiles.contains(i) && (decor.is_empty() || !super::decor::ancien(d, q))) { let g = &d.geometries[q.geometrie]; garder.extend(g.attributs.values().map(|a| a.donnees.octets).chain(g.indices.iter().map(|i| i.donnees.octets))); cartes.extend(q.parts.iter().filter_map(|p| d.matieres[p.matiere].carte)); } garder.extend(cartes.iter().map(|c| d.toutes[*c].donnees.octets)); garder.extend(d.images.iter().map(|i| i.donnees.octets));
    let (mut a, mut blocs) = (8 + n, vec![]); for q in inutiles { j["scene"]["objets"][q]["absent"] = true.into(); } for (i, b) in t.blocs.iter().enumerate() { let v = o.get(a..a + b.poids).ok_or("fichier coupé")?; a += b.poids; if garder.iter().any(|g| (b.octets..b.octets + b.taille.max(1)).contains(g)) { blocs.extend_from_slice(v); } else { let q = &mut j["blocs"][i]; q["code"] = "vide".into(); q["poids"] = 0.into(); q["deflate"] = serde_json::Value::Null; } }
    let tete = miniz_oxide::deflate::compress_to_vec(&serde_json::to_vec(&j).map_err(non)?, 10); Ok([b"PAF1", &(tete.len() as u32).to_le_bytes()[..], &tete, &blocs, decor, betes].concat())
}
