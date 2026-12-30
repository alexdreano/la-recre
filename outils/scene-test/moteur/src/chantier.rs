//! Bâtir une scène par le code, sans rien exporter du JavaScript : la lumière du lieu, le ciel préparé pour les reflets, le bruit des matières, puis les formes. Un jeu neuf part d'ici.
use crate::{decor::{matiere, objet, poser}, geo::*, horloge::De, scene::*}; use std::collections::HashMap;
pub type C = [f32; 3];
/// La lumière d'un lieu, à un moment. `vers` : d'où vient le soleil ; `ombre` : rayon de la zone où tout fait de l'ombre, autour de l'origine
pub struct Lumiere { pub vers: V, pub soleil: C, /// (couleur, d'où elle vient) : contre-jour, rappel ; deux au plus
    pub autres: Vec<(C, V)>, pub ciel: C, pub terre: C, /// couleurs du ciel (haut, bas) et de la brume, avec ses distances
    pub haut: C, pub bas: C, pub brume: (C, f32, f32), pub ombre: f64, pub finale: Finale, pub exposition: f32 }

/// un nombre ordinaire, sur 16 bits
pub fn vers_f16(v: f32) -> u16 { let b = v.to_bits(); let s = (b >> 16 & 0x8000) as u16; let e = (b >> 23 & 255) as i32 - 112; if e <= 0 { return s; } if e >= 31 { return s | 0x7bff; } let m = (b & 0x7fffff) + 0x1000; let (e, m) = if m & 0x800000 != 0 { (e + 1, 0) } else { (e, m) }; if e >= 31 { s | 0x7bff } else { s | (e as u16) << 10 | (m >> 13) as u16 } }
/// Le ciel préparé que lit `lumiere.wgsl` : six faces par niveau, dans une image de 768 × 1024. `f` : la couleur vue dans une direction. Un ciel doux n'a pas besoin de flou ; un ciel à petits détails, si
pub fn ciel_prepare(f: impl Fn(V) -> C) -> Vec<u8> {
    let mut o = vec![0u16; 768 * 1024 * 4]; for p in o.chunks_mut(4) { p[3] = 0x3c00; }
    for niveau in -2i32..=8 { let cote = 1usize << niveau.max(4); let plus = (4 - niveau).max(0) as usize; for face in 0..6 { let (x0, y0) = (face % 3 * cote + plus * 48, 4 * (256 - cote) + if face > 2 { cote } else { 0 }); for y in 0..cote { for x in 0..cote {
        let k = |v: usize| ((v as f64 + 0.5 - 1.) / (cote as f64 - 2.)) * 2. - 1.; let (u, v) = (k(x), k(y)); let d = match face { 0 => V(1., v, u), 1 => V(-u, 1., -v), 2 => V(-u, v, 1.), 3 => V(-1., v, -u), 4 => V(-u, -1., v), _ => V(u, v, -1.) };
        let c = f(d.unit()); let i = ((y0 + y) * 768 + x0 + x) * 4; for n in 0..3 { o[i + n] = vers_f16(c[n]); } } } } }
    bytemuck::cast_slice(&o).to_vec()
}
/// la table du bruit : en chaque case, les quatre coins de son carreau ; elle se répète tous les 289
fn bruit() -> Vec<u8> { const N: usize = 289; let mut d = De::nouveau(289); let l: Vec<f32> = (0..N * N).map(|_| d.un() as f32).collect(); let f = |x: usize, y: usize| l[y % N * N + x % N]; (0..N * N).flat_map(|i| { let (x, y) = (i % N, i / N); [f(x, y), f(x + 1, y), f(x, y + 1), f(x + 1, y + 1)] }).flat_map(f32::to_le_bytes).collect() }
/// la vue du soleil sur le lieu, comme l'attend `rendu.rs`
pub fn ombre(vers: V, r: f64, centre: V) -> Ombre { let (l, k) = (r * 2.5, (1. / r) as f32); let (n, f) = (0.5, l + r * 2.); let z = vers.unit(); let q = Rot::face(z, if z.1.abs() > 0.99 { V(0., 0., -1.) } else { HAUT }).inv(); // la carte avance par cases entières : sans cela, le bord des ombres tremble quand elle suit quelqu'un
    let pas = r * 2. / 1024.; let k_ = q * centre; let k_ = V((k_.0 / pas).round() * pas, (k_.1 / pas).round() * pas, (k_.2 / pas).round() * pas); let vue = Rep { r: q, p: q * (z * -l) - k_ }.m4(); Ombre { cote: 1024, biais: -0.0004, biais_normale: 0.035, projection: [k, 0., 0., 0., 0., k, 0., 0., 0., 0., (-2. / (f - n)) as f32, 0., 0., 0., (-(f + n) / (f - n)) as f32, 1.], vue, zone: [-1., -1., 2., 2.] } }

/// un point d'une forme : place, normale, couleur (calculée, pas « #rrggbb »)
#[derive(Clone, Copy)] pub struct Point { pub p: V, pub n: V, pub c: C }
/// une scène vide, éclairée : il reste à y poser des choses
pub fn scene(programmes: Programmes, l: &Lumiere, ciel: impl Fn(V) -> C) -> Scene {
    let mut bin = vec![]; let mut t = |nom: &str, largeur, hauteur, format: &str, o: &[u8]| Texture { nom: nom.into(), largeur, hauteur, format: format.into(), repete: false, mips: false, anisotropie: 1., donnees: poser(&mut bin, "u8", o), calcul: None };
    let toutes = vec![t("bruit", 289, 289, "rgba32u", &bruit()), t("env", 768, 1024, "rgba16f", &ciel_prepare(ciel)), t("sol", 1, 1, "rgba8", &[255; 4])]; let f = |v: V| [v.0 as f32, v.1 as f32, v.2 as f32];
    let mut soleils = vec![Soleil { couleur: l.soleil, vers: f(l.vers.unit()) }]; soleils.extend(l.autres.iter().take(2).map(|(c, v)| Soleil { couleur: *c, vers: f(v.unit()) })); let (b, de, a) = l.brume;
    Scene::monter(Description { taille: [1280, 720], miroir: None, communs: Communs { haut: l.haut, bas: l.bas, sol: l.soleil.map(|v| (v / 4.).min(1.)), astre: f(l.vers.unit()), trans: 1., brume: [b[0], b[1], b[2], de, a], exposition: l.exposition, env_force: 1. }, hemi: Hemi { ciel: l.ciel, terre: l.terre }, finale: l.finale.clone(), soleils, ombre: ombre(l.vers, l.ombre, NUL), geometries: vec![], matieres: vec![], squelettes: vec![], objets: vec![], images: None, comptes: HashMap::new(), jeu: serde_json::Value::Null, toutes, places: TexturesCommunes { bruit: 0, env: 1, ombre: 2 } }, bin, programmes, vec![]).expect("scène bâtie par le code")
}
/// Un lieu à plusieurs heures, vide lui aussi : son sol et ses lampes viennent du décor, sa lumière de `Etat::jour` (voir heures.rs), à redonner dès qu'elle change
pub fn lieu(programmes: Programmes, d: &crate::decor::Decor, moments: &[crate::heures::Moment]) -> Scene {
    let h = d.heures.as_ref().expect("décor sans heures"); let mut bin = vec![]; let mut t = |nom: &str, largeur, hauteur, format: &str, o: &[u8]| Texture { nom: nom.into(), largeur, hauteur, format: format.into(), repete: false, mips: false, anisotropie: 1., donnees: poser(&mut bin, "u8", o), calcul: None };
    let toutes = vec![t("bruit", 289, 289, "rgba32u", &bruit()), t("lampes", h.taille[0], h.taille[1], "rgba8", &h.lampes), t("sol", d.sol_taille[0], d.sol_taille[1], "rgba8", &d.sol)]; let j = crate::heures::jour(moments, 0., NUL, 8., d.zone, h.zone);
    Scene::monter(Description { taille: [1280, 720], miroir: None, communs: j.communs, hemi: j.hemi, finale: j.finale, soleils: j.soleils, ombre: j.ombre, geometries: vec![], matieres: vec![], squelettes: vec![], objets: vec![], images: None, comptes: HashMap::new(), jeu: serde_json::Value::Null, toutes, places: TexturesCommunes { bruit: 0, env: 1, ombre: 2 } }, bin, Programmes { heures: true, ..programmes }, vec![]).expect("scène bâtie par le code")
}
/// une image que la carte graphique calcule au chargement (`commun/images.wgsl`) ; rend son rang, pour `Matiere::carte`
pub fn calculee(s: &mut Scene, nom: &str, (largeur, hauteur): (u32, u32), repete: bool) -> usize { let donnees = poser(&mut s.bin, "u8", &[]); s.d.toutes.push(Texture { nom: nom.into(), largeur, hauteur, format: "rgba8".into(), repete, mips: true, anisotropie: if repete { 8. } else { 1. }, donnees, calcul: Some(nom.into()) }); s.d.toutes.len() - 1 }
/// pose une forme pleine, qui pourra bouger (`Etat.matrices`), avec la matière `nom` du programme « decor » du jeu. `ombre` : elle en fait, et le programme a une entrée `vsOmbre`. Rend son rang
pub fn forme(s: &mut Scene, nom: &str, points: &[Point], tri: &[[u32; 3]], reglages: Vec<f32>, ombre: bool) -> usize {
    let mut a = |f: &dyn Fn(&Point) -> [f32; 3]| Attribut { n: 3, pas: 3, debut: 0, normalise: false, par_exemplaire: false, nombre: points.len(), donnees: poser(&mut s.bin, "f32", bytemuck::cast_slice(&points.iter().flat_map(f).collect::<Vec<f32>>())) }; let f = |v: V| [v.0 as f32, v.1 as f32, v.2 as f32];
    let attributs = HashMap::from([("position".to_string(), a(&|q| f(q.p))), ("normal".to_string(), a(&|q| f(q.n))), ("color".to_string(), a(&|q| q.c))]); let i = Indices { nombre: tri.len() as u32 * 3, donnees: poser(&mut s.bin, "u32", bytemuck::cast_slice(&tri.concat())) };
    let o = objet(&mut s.d, attributs, points.len() as u32, Some(i), 1, matiere(nom, reglages, None), 0., false); s.d.objets[o].jette = ombre; o
}
/// pose le ciel, derrière tout : l'effet `nom` du jeu (vs_nom(i), fs_nom), un rectangle de six points qui couvre l'image
pub fn ciel(s: &mut Scene, nom: &str) -> usize { let mut m = matiere(nom, vec![], None); m.base = "propre".into(); m.profondeur = false; m.faces = "deux".into(); let o = objet(&mut s.d, HashMap::new(), 6, None, 1, m, 0., false); s.d.objets[o].genre = "image".into(); o }
/// une boule, de rayon 1
pub fn boule(n: usize, c: impl Fn(V) -> C) -> (Vec<Point>, Vec<[u32; 3]>) {
    let m = n / 2; let mut p = vec![]; let mut t = vec![]; for j in 0..=m { let a = j as f64 / m as f64 * std::f64::consts::PI; for i in 0..=n { let b = i as f64 / n as f64 * std::f64::consts::TAU; let q = V(libm::sin(a) * libm::cos(b), libm::cos(a), libm::sin(a) * libm::sin(b)); p.push(Point { p: q, n: q, c: c(q) }); } }
    let w = n as u32 + 1; for j in 0..m as u32 { for i in 0..n as u32 { let k = j * w + i; t.push([k, k + 1, k + w + 1]); t.push([k, k + w + 1, k + w]); } } (p, t)
}
/// caméra : (vue, projection). `ouverture` : angle de haut en bas, en degrés
pub fn regarder(oeil: V, but: V, ouverture: f64, aspect: f64) -> ([f32; 16], [f32; 16]) {
    let q = Rot::face(oeil - but, HAUT).inv(); let t = 1. / libm::tan(ouverture * std::f64::consts::PI / 360.); let (n, f) = (0.5, 900.); (Rep { r: q, p: -(q * oeil) }.m4(), [t / aspect, 0., 0., 0., 0., t, 0., 0., 0., 0., -(f + n) / (f - n), -1., 0., 0., -2. * f * n / (f - n), 0.].map(|v| v as f32))
}
#[cfg(test)] mod essais { use super::*;
    #[test] fn sur_seize_bits() { for v in [0., 1., 0.5, 3.75, 0.1, 100.] { assert!((crate::maths::f16(vers_f16(v)) - v).abs() <= v * 0.001, "{v}"); } }
    // la direction relue par `face()` (lumiere.wgsl) est celle qui a été écrite
    #[test] fn le_ciel_est_du_bon_cote() { let o = ciel_prepare(|d| [d.0 as f32 * 0.5 + 0.5, d.1 as f32 * 0.5 + 0.5, d.2 as f32 * 0.5 + 0.5]); let o: &[u16] = bytemuck::cast_slice(&o); let mut de = De::nouveau(1);
        for _ in 0..300 { let d = V(de.entre(-1., 1.), de.entre(-1., 1.), de.entre(-1., 1.)).unit(); for niveau in [-2f64, 0., 4., 8.] { let a = V(d.0.abs(), d.1.abs(), d.2.abs()); let s = |c: bool, x: f64, y: f64| if c { y } else { x };
            let (u, v, mut f) = if a.0 > a.2 && a.0 > a.1 { (s(d.0 > 0., -d.2, d.2) / a.0, d.1 / a.0, s(d.0 > 0., 3., 0.)) } else if a.2 >= a.0 && a.2 > a.1 { (s(d.2 > 0., d.0, -d.0) / a.2, d.1 / a.2, s(d.2 > 0., 5., 2.)) } else { (-d.0 / a.1, s(d.1 > 0., d.2, -d.2) / a.1, s(d.1 > 0., 4., 1.)) };
            let plus = (4. - niveau).max(0.); let cote = libm::exp2(niveau.max(4.)); let mut y = 0.5 * (v + 1.) * (cote - 2.) + 1.; if f > 2. { y += cote; f -= 3.; } let x = 0.5 * (u + 1.) * (cote - 2.) + 1. + f * cote + plus * 48.; y += 4. * (256. - cote);
            let i = (y as usize * 768 + x as usize) * 4; let vu = V(crate::maths::f16(o[i]) as f64, crate::maths::f16(o[i + 1]) as f64, crate::maths::f16(o[i + 2]) as f64); let e = (vu * 2. - V(1., 1., 1.) - d).long(); assert!(e < 3.2 / cote, "{d:?} niveau {niveau} : {vu:?}"); } } }
}
