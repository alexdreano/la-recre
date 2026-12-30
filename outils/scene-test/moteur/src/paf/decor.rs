//! Le décor bâti de Paf à la place de celui qu'a exporté le JavaScript. Ce qui est commun à tous les jeux est dans `crate::decor`.
pub use crate::decor::*; use crate::scene::*; use std::collections::HashMap;
/// les matières de l'ancien décor, que celui-ci remplace
pub const ANCIENNES: [&str; 5] = ["cuit", "dalle", "socle", "gazon-bande", "gazon-lignes"];
/// vrai pour un objet de l'ancien décor. Il garde sa place dans la liste, les autres sont connus par leur rang
pub fn ancien(d: &Description, o: &Objet) -> bool { o.parts.first().is_some_and(|p| ANCIENNES.contains(&d.matieres[p.matiere].nom.as_str())) }
pub fn ranger(s: &mut Scene, d: &Decor) {
    let vieux: Vec<usize> = (0..s.d.objets.len()).filter(|i| ancien(&s.d, &s.d.objets[*i])).collect(); for i in vieux { let g = s.d.objets[i].geometrie; s.d.objets[i].parts.clear(); s.d.objets[i].jette = false; let g = &mut s.d.geometries[g]; g.attributs.clear(); g.indices = None; g.sommets = 0; }
    { let Scene { d: q, bin, .. } = s;
    /* textures : la lumière du sol prend la place de l'ancienne ; celles qui ne servent plus sont réduites à un point */
    let (o, bruit, env) = (q.places.ombre, q.places.bruit, q.places.env); let servent: Vec<usize> = q.objets.iter().flat_map(|o| &o.parts).filter_map(|p| q.matieres[p.matiere].carte).chain([o, bruit, env]).collect(); for (i, t) in q.toutes.iter_mut().enumerate() { if !servent.contains(&i) { t.largeur = 1; t.hauteur = 1; t.mips = false; t.donnees = poser(bin, "u8", &[255; 4]); } }
    q.toutes[o] = Texture { nom: "lumière du sol".into(), largeur: d.sol_taille[0], hauteur: d.sol_taille[1], format: "rg8".into(), repete: false, mips: false, anisotropie: 1., donnees: poser(bin, "u8", &d.sol), calcul: None }; q.ombre.zone = d.zone; }
    planter(s, d); let Scene { d: q, bin, .. } = s;
    // le sol : un seul rectangle, un peu plus grand que sa lumière n'est utile
    let coins: [[f32; 3]; 6] = { let (x, z) = (9.6, 14.0); [[-x, 0., -z], [-x, 0., z], [x, 0., z], [-x, 0., -z], [x, 0., z], [x, 0., -z]] }; let a = HashMap::from([("position".to_string(), Attribut { n: 3, pas: 3, debut: 0, normalise: false, par_exemplaire: false, nombre: 6, donnees: poser(bin, "f32", bytemuck::cast_slice(&coins)) })]); objet(q, a, 6, None, 1, matiere("sol", [vec![0.; 8], lumieres(d)].concat(), None), 1., false);
    for m in q.matieres.iter_mut().filter(|m| m.nom == "verre") { let n = matiere("vitre", [vec![0.; 8], lumieres(d)].concat(), None); *m = Matiere { transparente: true, profondeur: false, faces: "deux".into(), ..n }; }
}
