//! Les objets d'un jeu : un arbre comme celui de Three.js, des formes, des matières et leurs réglages. Rien ici ne touche à la carte graphique : `toile` lit ce qui a changé.
use crate::{calcul::*, releve::{self, Releve, Valeurs}}; use scene_paf::geo::V; use std::{collections::HashMap, ops::{Index, IndexMut}, sync::Arc};
/// un objet, une matière, un réglage partagé par plusieurs matières
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, PartialOrd, Ord)] pub struct N(pub u32); #[derive(Clone, Copy, PartialEq, Eq, Hash, Debug)] pub struct Mat(pub u32); #[derive(Clone, Copy, PartialEq, Eq, Hash, Debug)] pub struct R(pub u32);
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Sorte { Maille, Lot, Points, Image }
#[derive(Clone, Debug)] pub struct Maille { pub forme: usize, pub sorte: Sorte, /// début, nombre d'indices (0 : tout), matière
    pub parts: Vec<(u32, u32, Mat)>, /// exemplaires dessinés d'un lot
    pub nombre: usize, places: Vec<f32>, teintes: Vec<f32>, pub(crate) version: u32, pub morphe: f64, pub squelette: Option<usize>, /// sommets dessinés : début, nombre
    pub tire: (u32, Option<u32>) }
impl Maille {
    /// place un exemplaire d'un lot
    pub fn poser(&mut self, i: usize, m: &M) { self.places[i * 16..i * 16 + 16].copy_from_slice(&f(m)); self.version += 1; }
    pub fn teindre(&mut self, i: usize, c: [f64; 3]) { if self.teintes.is_empty() { self.teintes = vec![1.; self.places.len() / 16 * 3]; } for k in 0..3 { self.teintes[i * 3 + k] = c[k] as f32; } self.version += 1; }
    pub fn place(&self, i: usize) -> M { std::array::from_fn(|k| self.places[i * 16 + k] as f64) } pub fn places(&self) -> &[f32] { &self.places } pub fn teintes(&self) -> &[f32] { &self.teintes } pub fn combien(&self) -> usize { self.places.len() / 16 }
}
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Source { Ciel, Soleil, Projecteur, Point, Ambiante }
#[derive(Clone, Debug)] pub struct Lampe { pub source: Source, pub couleur: [f64; 3], pub sol: [f64; 3], pub force: f64, pub portee: f64, pub angle: f64, pub penombre: f64, pub baisse: f64, pub vise: Option<N>, pub ombre: bool, /// soleil : gauche, droite, haut, bas, près, loin ; projecteur : près, loin
    pub cadre: Vec<f64>, pub calques: u32, pub image: Option<usize> }
#[derive(Clone, Debug)] pub struct Noeud { pub parent: Option<N>, pub enfants: Vec<N>, pub p: V, /// angles d'Euler, sauf si `q` est donné
    pub r: V, pub ordre: [u8; 3], pub q: Option<Q>, pub e: V, pub matrice: Option<M>, pub vu: bool, pub rang: f64, pub ombre: bool, pub toujours: bool, pub calques: u32, /// sa place dans le monde, à la dernière image ou après `Monde::placer`
    pub monde: M, pub maille: Option<Maille>, pub lampe: Option<Lampe> }
impl Noeud { pub fn taille(&mut self, k: f64) { self.e = V(k, k, k); } pub fn rotation(&self) -> Q { self.q.unwrap_or_else(|| euler(self.r, self.ordre)) } pub fn ici(&self) -> M { self.matrice.unwrap_or_else(|| composer(self.p, self.rotation(), self.e)) } }
#[derive(Clone, Debug)] pub struct Attribut { pub pas: usize, pub ex: bool, pub v: Vec<f32> }
#[derive(Clone, Debug, Default)] pub struct Forme { pub attributs: HashMap<String, Attribut>, pub indices: Vec<u32>, /// centre et rayon ; aucun : jamais écartée
    pub sphere: Option<(V, f64)>, pub tire: (u32, Option<u32>), /// exemplaires dessinés, pour une forme qui en porte
    pub nombre: Option<usize>, pub(crate) version: u32, pub(crate) vex: u32 }
impl Forme {
    /// les nombres d'un attribut par exemplaire, à réécrire
    pub fn serie(&mut self, nom: &str) -> &mut [f32] { self.vex += 1; &mut self.attributs.get_mut(nom).unwrap_or_else(|| panic!("attribut {nom} absent")).v }
    /// les nombres d'un attribut par sommet, à réécrire
    pub fn sommets(&mut self, nom: &str) -> &mut Vec<f32> { self.version += 1; &mut self.attributs.get_mut(nom).unwrap_or_else(|| panic!("attribut {nom} absent")).v }
    pub fn changer(&mut self) { self.version += 1; }
    pub fn mesurer(&mut self) { let Some(p) = self.attributs.get("position") else { return }; let (mut a, mut b) = ([f32::MAX; 3], [f32::MIN; 3]); for s in p.v.chunks_exact(3) { for k in 0..3 { a[k] = a[k].min(s[k]); b[k] = b[k].max(s[k]); } } let c = V((a[0] + b[0]) as f64 / 2., (a[1] + b[1]) as f64 / 2., (a[2] + b[2]) as f64 / 2.); let r = p.v.chunks_exact(3).map(|s| (V(s[0] as f64, s[1] as f64, s[2] as f64) - c).long()).fold(0., f64::max); self.sphere = Some((c, r)); }
    /// les normales de chaque sommet, d'après les triangles
    pub fn normales(&mut self) { let p = &self.attributs["position"].v; let v = |i: usize| V(p[i * 3] as f64, p[i * 3 + 1] as f64, p[i * 3 + 2] as f64); let n = p.len() / 3; let mut s = vec![V(0., 0., 0.); n]; let mut un = |a: usize, b: usize, c: usize| { let k = (v(c) - v(b)).croix(v(a) - v(b)); s[a] += k; s[b] += k; s[c] += k; }; if self.indices.is_empty() { for i in 0..n / 3 { un(i * 3, i * 3 + 1, i * 3 + 2); } } else { for t in self.indices.chunks_exact(3) { un(t[0] as usize, t[1] as usize, t[2] as usize); } } let l = s.iter().flat_map(|n| { let n = n.unit(); [n.0 as f32, n.1 as f32, n.2 as f32] }).collect(); self.attributs.insert("normal".into(), Attribut { pas: 3, ex: false, v: l }); self.version += 1; }
}
#[derive(Clone, Debug)] pub struct Matiere { pub programme: usize, pub v: Vec<f32>, pub faces: u8, pub fondu: u32, pub ecrit: bool, pub teste: bool, pub decale: i32, pub images: Vec<Option<usize>>, pub couleurs: bool, pub vue: bool, pub(crate) version: u32 }
#[derive(Clone, Debug)] pub enum Points { Vide, Octets { l: u32, h: u32, srgb: bool, o: Arc<Vec<u8>> }, Demis { l: u32, h: u32, o: Arc<Vec<u8>> }, Cible { l: u32, h: u32, mips: bool } }
#[derive(Clone, Debug)] pub struct Img { pub points: Points, pub bords: usize, pub(crate) version: u32 }
#[derive(Clone, Debug)] pub struct Air { pub haut: [f64; 3], pub milieu: [f64; 3], pub bas: [f64; 3], pub terre: [f64; 3], pub halo: [f64; 3], pub force: f64, pub nuit: f64, pub heros: f64 }
#[derive(Clone, Debug)] pub struct Scene { pub racine: N, /// couleur, début, fin
    pub brume: Option<([f64; 3], f64, f64)>, pub fond: Option<[f64; 3]>, pub milieu: bool, pub force: f64, pub air: Option<Air>, pub rayons: f64, pub creux: f64, pub rayon: f64 }
/// un plan qui reflète : sa matière lit l'image `image` par la matrice « textureMatrix »
#[derive(Clone, Debug)] pub struct Miroir { pub noeud: N, pub mat: Mat, pub image: usize, /// cachés dans le reflet
    pub caches: Vec<N>, /// une image sur combien
    pub une_sur: u32, pub(crate) compte: u32 }
#[derive(Clone, Debug)] pub struct Squelette { pub noeuds: Vec<N>, pub inverses: Vec<M> }
pub struct Monde { pub noeuds: Vec<Noeud>, pub formes: Vec<Forme>, pub matieres: Vec<Matiere>, pub images: Vec<Img>, pub scenes: Vec<Scene>, pub os: Vec<Squelette>, pub miroirs: Vec<Miroir>, pub programmes: Arc<Vec<releve::Programme>>, pub(crate) textes: Option<Releve>, partages: Vec<Vec<(usize, usize)>>, noms: HashMap<String, i64>, mats: HashMap<String, Vec<usize>>, noms_scenes: HashMap<String, usize>, pub cameras: HashMap<String, Camera>, pub plus: serde_json::Value, /// des images rangées par nom : à donner à `montrer`
    pub textures: HashMap<String, Vec<usize>>, pub polices: HashMap<String, crate::peinture::Police>, pub lointains: Option<releve::Lointains>, /// des grains de lumière, à cette distance de l'œil
    pub poussieres: Option<f64>, points: Vec<Mat>, libres: Vec<N> }
impl Index<N> for Monde { type Output = Noeud; fn index(&self, n: N) -> &Noeud { &self.noeuds[n.0 as usize] } }
impl IndexMut<N> for Monde { fn index_mut(&mut self, n: N) -> &mut Noeud { &mut self.noeuds[n.0 as usize] } }
fn v(a: [f64; 3]) -> V { V(a[0], a[1], a[2]) }
/// range une valeur à la place que le programme attend ; vrai si elle a changé
fn ranger(p: &releve::Reglage, d: &mut [f32], x: &[f64]) -> bool {
    let mut ch = false; let mut met = |o: usize, v: f32| if d[o].to_bits() != v.to_bits() { d[o] = v; ch = true; }; if p.genre == "int" || p.genre == "bool" { met(p.o, f32::from_bits(x.first().copied().unwrap_or(0.) as i32 as u32)); return ch; }
    if p.c > 0 { for j in 0..p.k.max(1) { for a in 0..p.c { for b in 0..p.c { if let Some(v) = x.get(j * p.c * p.c + a * p.c + b) { met(p.o + (j * p.c + a) * 4 + b, *v as f32); } } } } } else { for j in 0..p.k.max(1) { for i in 0..p.t { if let Some(v) = x.get(j * p.t + i) { met(p.o + j * 4 + i, *v as f32); } } } } ch
}
impl Monde {
    pub fn ouvrir(fichier: &[u8]) -> Result<Monde, String> {
        let r = Releve::lire(fichier)?; let t = &r.t; let formes = t.formes.iter().map(|g| Forme { attributs: g.attributs.iter().map(|(n, a)| (n.clone(), Attribut { pas: a.pas, ex: a.ex, v: r.nombres(a) })).collect(), indices: g.indices.as_ref().map_or(vec![], |i| r.entiers(i)), sphere: g.sphere.map(|s| (V(s[0], s[1], s[2]), s[3])), tire: (g.tire[0] as u32, (g.tire[1] >= 0).then_some(g.tire[1] as u32)), nombre: (g.exemplaires >= 0).then_some(g.exemplaires as usize), version: 1, vex: 1 }).collect();
        let image = |i: i64| (i >= 0).then_some(i as usize); let mut matieres = vec![]; for m in &t.matieres { let programme = m.programme.ok_or_else(|| format!("matière {} : programme du moteur {}", m.nom, m.moteur.clone().unwrap_or_default()))?; matieres.push(Matiere { programme, v: match &m.v { Valeurs::Bloc(b) => bytemuck::pod_collect_to_vec(r.bloc(*b)), Valeurs::Suite(v) => v.clone() }, faces: m.faces, fondu: m.fondu, ecrit: m.ecrit, teste: m.teste, decale: m.decale, images: m.images.iter().map(|i| image(*i)).collect(), couleurs: m.couleurs, vue: true, version: 1 }); }
        let images = t.images.iter().map(|m| Img { points: match m.cible { Some([l, h]) => Points::Cible { l, h, mips: m.mips }, None if m.demis => Points::Demis { l: m.l, h: m.h, o: Arc::new(r.points(m)) }, None => Points::Octets { l: m.l, h: m.h, srgb: m.srgb, o: Arc::new(r.points(m)) } }, bords: m.bords, version: 1 }).collect();
        let matrices = |a: &releve::Nombres| r.nombres(a).chunks_exact(16).map(|c| std::array::from_fn(|k| c[k] as f64)).collect::<Vec<M>>(); let noeuds: Vec<Noeud> = t.noeuds.iter().map(|n| { let o = n.ordre.as_bytes(); Noeud { parent: (n.parent >= 0).then_some(N(n.parent as u32)), enfants: vec![], p: v(n.p), r: v(n.r), ordre: [o[0], o[1], o[2]], q: None, e: v(n.e), matrice: n.matrice.as_ref().map(|m| std::array::from_fn(|k| m[k])), vu: !n.cache, rang: n.rang, ombre: n.ombre, toujours: n.toujours, calques: n.calques, monde: UN,
            maille: n.forme.map(|g| Maille { forme: g, sorte: match n.genre.as_str() { "lot" => Sorte::Lot, "points" => Sorte::Points, "image" => Sorte::Image, _ => Sorte::Maille }, parts: n.parts.iter().map(|p| (p[0] as u32, p[1] as u32, Mat(p[2] as u32))).collect(), nombre: n.nombre, places: n.places.as_ref().map_or(vec![], |a| r.nombres(a)), teintes: n.couleurs.as_ref().map_or(vec![], |a| r.nombres(a)), version: 0, morphe: n.morphe, squelette: n.squelette, tire: { let d = t.formes[g].tire; (d[0] as u32, (d[1] >= 0).then_some(d[1] as u32)) } }),
            lampe: n.lampe.as_ref().map(|l| Lampe { source: match l.genre.as_str() { "ciel" => Source::Ciel, "soleil" => Source::Soleil, "projecteur" => Source::Projecteur, "point" => Source::Point, _ => Source::Ambiante }, couleur: l.couleur, sol: l.sol.unwrap_or_default(), force: l.force, portee: l.portee, angle: l.angle, penombre: l.penombre, baisse: l.baisse, vise: (l.vise >= 0).then_some(N(l.vise as u32)), ombre: l.ombre, cadre: l.cadre.clone().unwrap_or_default(), calques: l.calques, image: image(l.image) }) } }).collect();
        let mut scenes = vec![]; let mut noms_scenes = HashMap::new(); let mut l: Vec<_> = t.scenes.iter().collect(); l.sort_by_key(|x| x.1.racine); for (n, s) in l { noms_scenes.insert(n.clone(), scenes.len()); scenes.push(Scene { racine: N(s.racine as u32), brume: s.brume.map(|b| ([b[0], b[1], b[2]], b[3], b[4])), fond: s.fond, milieu: s.milieu, force: s.force, air: s.air.as_ref().map(|a| Air { haut: a.haut, milieu: a.milieu, bas: a.bas, terre: a.terre, halo: a.halo, force: a.force, nuit: a.nuit, heros: a.heros }), rayons: s.rayons, creux: s.creux, rayon: s.rayon }); }
        let os = t.os.iter().map(|s| Squelette { noeuds: s.noeuds.iter().map(|n| N(*n as u32)).collect(), inverses: matrices(&s.inverses) }).collect(); let programmes = Arc::new(t.programmes.clone());
        let partages = t.partages.iter().map(|p| p.vers.iter().filter_map(|(m, n)| { let q = t.matieres[*m].programme?; programmes[q].plan.iter().position(|e| e.n == *n).map(|i| (*m, i)) }).collect()).collect();
        let cameras = t.cameras.iter().map(|(n, c)| (n.clone(), Camera { p: v(c.p), q: c.q, fov: c.fov.unwrap_or(50.), aspect: c.aspect.unwrap_or(1.), pres: c.pres, loin: c.loin, zoom: c.zoom.unwrap_or(1.), cadre: c.haut, decale: [0.; 2] })).collect();
        let mut m = Monde { noeuds, formes, matieres, images, scenes, os, miroirs: vec![], programmes, partages, noms: t.noms.clone(), mats: t.mats.clone(), noms_scenes, cameras, plus: t.plus.clone(), textures: t.textures.iter().map(|(n, l)| (n.clone(), l.iter().map(|i| *i as usize).collect())).collect(), polices: t.polices.iter().map(|(n, p)| (n.clone(), crate::peinture::Police { taille: p.taille, l: p.l, h: p.h, signes: p.signes.clone(), o: r.bloc(p.bloc).to_vec() })).collect(), lointains: t.lointains, poussieres: (t.poussieres > 0.).then_some(t.poussieres), points: vec![], libres: vec![], textes: None };
        for (i, a) in m.matieres.iter().enumerate() { let q = &m.programmes[a.programme]; if q.grains && q.plan.iter().any(|e| e.n == "scale") { m.points.push(Mat(i as u32)); } }
        for i in 0..m.noeuds.len() { if let Some(p) = m.noeuds[i].parent { m[p].enfants.push(N(i as u32)); } }
        for i in 0..m.noeuds.len() { let Some(g) = &m.noeuds[i].maille else { continue }; for &(_, _, a) in &g.parts { let q = &m.programmes[m.matieres[a.0 as usize].programme]; if q.plan.iter().any(|e| e.n == "textureMatrix") { if let Some(image) = q.images.iter().position(|n| n == "tDiffuse").and_then(|k| m.matieres[a.0 as usize].images[k]) { m.miroirs.push(Miroir { noeud: N(i as u32), mat: a, image, caches: vec![], une_sur: 1, compte: 0 }); break; } } } }
        m.textes = Some(r); Ok(m)
    }
    /* ── Retrouver ── */
    pub fn n(&self, nom: &str) -> N { self.cherche(nom).unwrap_or_else(|| panic!("objet {nom} absent du relevé")) } pub fn cherche(&self, nom: &str) -> Option<N> { self.noms.get(nom).filter(|i| **i >= 0).map(|i| N(*i as u32)) }
    /// une liste : nom.0, nom.1…
    pub fn liste(&self, nom: &str) -> Vec<N> { (0..).map_while(|i| self.cherche(&format!("{nom}.{i}"))).collect() }
    /// une matière relevée peut servir à plusieurs programmes : toutes changent ensemble
    pub fn mats(&self, nom: &str) -> Vec<Mat> { self.mats.get(nom).unwrap_or_else(|| panic!("matière {nom} absente du relevé")).iter().map(|i| Mat(*i as u32)).collect() }
    pub fn liste_mats(&self, nom: &str) -> Vec<Vec<Mat>> { (0..).map_while(|i| { let n = format!("{nom}.{i}"); self.mats.contains_key(&n).then(|| self.mats(&n)) }).collect() }
    pub fn partage(&self, nom: &str) -> R { R(self.noms.get(&format!("={nom}")).copied().filter(|i| *i >= 0).map_or(u32::MAX, |i| i as u32)) }
    pub fn scene(&self, nom: &str) -> usize { self.noms_scenes[nom] } pub fn camera(&self, nom: &str) -> Camera { self.cameras[nom] }
    pub fn mat_de(&self, n: N) -> Mat { self[n].maille.as_ref().unwrap().parts[0].2 } pub fn forme_de(&mut self, n: N) -> &mut Forme { let f = self[n].maille.as_ref().unwrap().forme; &mut self.formes[f] } pub fn maille(&mut self, n: N) -> &mut Maille { self[n].maille.as_mut().unwrap() }
    /* ── Changer ── */
    /// un réglage que plusieurs matières lisent
    pub fn mettre(&mut self, r: R, x: &[f64]) { let Some(l) = self.partages.get(r.0 as usize) else { return }; for &(m, i) in l { let q = self.matieres[m].programme; let e = &self.programmes[q].plan[i]; let a = &mut self.matieres[m]; if ranger(e, &mut a.v, x) { a.version += 1; } } }
    /// un réglage d'une matière : « diffuse », « emissive » (couleur × force), « opacity », « roughness »…
    pub fn regler(&mut self, m: Mat, nom: &str, x: &[f64]) { let q = self.matieres[m.0 as usize].programme; if let Some(e) = self.programmes[q].plan.iter().find(|e| e.n == nom) { let a = &mut self.matieres[m.0 as usize]; if ranger(e, &mut a.v, x) { a.version += 1; } } }
    pub fn lu(&self, m: Mat, nom: &str) -> Vec<f64> { let a = &self.matieres[m.0 as usize]; self.programmes[a.programme].plan.iter().find(|e| e.n == nom).map_or(vec![], |e| (0..e.t).map(|k| a.v[e.o + k] as f64).collect()) }
    pub fn montrer(&mut self, m: Mat, nom: &str, image: Option<usize>) { let q = self.matieres[m.0 as usize].programme; if let Some(k) = self.programmes[q].images.iter().position(|n| n == nom) { let a = &mut self.matieres[m.0 as usize]; if a.images[k] != image { a.images[k] = image; a.version += 1; } } }
    /// une matière à soi, réglée comme `m` ; elle ne suit les réglages partagés que si `m` les suit
    pub fn copier_mat(&mut self, m: Mat) -> Mat { let i = self.matieres.len(); let mut a = self.matieres[m.0 as usize].clone(); a.version = 1; self.matieres.push(a); for l in &mut self.partages { if let Some(k) = l.iter().find(|x| x.0 == m.0 as usize).map(|x| x.1) { l.push((i, k)); } } Mat(i as u32) }
    pub fn ajouter_forme(&mut self, mut f: Forme) -> usize { f.version = 1; f.vex = 1; if f.sphere.is_none() { f.mesurer(); } self.formes.push(f); self.formes.len() - 1 }
    pub fn ajouter_image(&mut self, points: Points, bords: usize) -> usize { self.images.push(Img { points, bords, version: 1 }); self.images.len() - 1 } pub fn repeindre(&mut self, i: usize, points: Points) { self.images[i].points = points; self.images[i].version += 1; }
    pub fn groupe(&mut self, parent: Option<N>) -> N { self.poser_noeud(Noeud { parent: None, enfants: vec![], p: V(0., 0., 0.), r: V(0., 0., 0.), ordre: *b"XYZ", q: None, e: V(1., 1., 1.), matrice: None, vu: true, rang: 0., ombre: false, toujours: false, calques: 1, monde: UN, maille: None, lampe: None }, parent) }
    fn poser_noeud(&mut self, n: Noeud, parent: Option<N>) -> N { let i = match self.libres.pop() { Some(i) => { self[i] = n; i } None => { self.noeuds.push(n); N(self.noeuds.len() as u32 - 1) } }; if let Some(p) = parent { self.donner(i, p); } i }
    pub fn objet(&mut self, forme: usize, mat: Mat, parent: N) -> N { let n = self.groupe(Some(parent)); self[n].maille = Some(Maille { forme, sorte: Sorte::Maille, parts: vec![(0, 0, mat)], nombre: 0, places: vec![], teintes: vec![], version: 0, morphe: 0., squelette: None, tire: (0, None) }); n }
    /// change de parent, sans garder sa place dans le monde
    pub fn donner(&mut self, n: N, parent: N) { self.detacher(n); self[n].parent = Some(parent); self[parent].enfants.push(n); }
    pub fn detacher(&mut self, n: N) { if let Some(p) = self[n].parent.take() { self[p].enfants.retain(|e| *e != n); } }
    /// change de parent en gardant sa place dans le monde
    pub fn attacher(&mut self, n: N, parent: N) { self.placer(n); self.placer(parent); let m = mul(&inverse(&self[parent].monde), &self[n].monde); self.donner(n, parent); let c = |k: usize| V(m[k * 4], m[k * 4 + 1], m[k * 4 + 2]).long(); let o = &mut self[n]; o.p = lieu(&m); o.q = Some(qmatrice(&m)); o.e = V(c(0), c(1), c(2)); }
    /// un objet pareil, enfants compris. Formes et matières sont partagées ; rend aussi la correspondance ancien → nouveau
    pub fn cloner(&mut self, n: N, parent: N) -> (N, HashMap<N, N>) { let mut t = HashMap::new(); let r = self.cloner_(n, Some(parent), &mut t); let l: Vec<N> = t.values().copied().collect(); let mut os: HashMap<usize, usize> = HashMap::new(); for c in l { if let Some(s) = self[c].maille.as_ref().and_then(|m| m.squelette) { let k = *os.entry(s).or_insert_with(|| { let q = Squelette { noeuds: self.os[s].noeuds.iter().map(|x| t.get(x).copied().unwrap_or(*x)).collect(), inverses: self.os[s].inverses.clone() }; self.os.push(q); self.os.len() - 1 }); self.maille(c).squelette = Some(k); } } (r, t) }
    fn cloner_(&mut self, n: N, parent: Option<N>, t: &mut HashMap<N, N>) -> N { let mut c = self[n].clone(); let e = std::mem::take(&mut c.enfants); c.parent = None; let r = self.poser_noeud(c, parent); t.insert(n, r); for x in e { self.cloner_(x, Some(r), t); } r }
    /// rend un objet et ses enfants : leur place resservira
    pub fn oter(&mut self, n: N) { self.detacher(n); let mut l = vec![n]; while let Some(x) = l.pop() { l.append(&mut self[x].enfants); self[x].parent = None; self[x].maille = None; self[x].lampe = None; self.libres.push(x); } }
    pub fn descendants(&self, n: N) -> Vec<N> { let mut l = vec![n]; let mut i = 0; while i < l.len() { l.extend(self[l[i]].enfants.iter().copied()); i += 1; } l }
    /// avant une image : la taille des grains suit celle de l'écran ; les poussières suivent l'œil
    pub(crate) fn avant_image(&mut self, hauteur: f64, c: &Camera, t: f64) { for i in 0..self.points.len() { let a = self.points[i]; self.regler(a, "scale", &[hauteur / 2.]); } if let Some(loin) = self.poussieres { let e = c.place(); let o = c.p - V(e[8], e[9], e[10]) * loin; let (a, b, d) = (self.partage("poussieres.uT"), self.partage("poussieres.uO"), self.partage("poussieres.uH")); self.mettre(a, &[t]); self.mettre(b, &[o.0, o.1, o.2]); self.mettre(d, &[hauteur * c.projection()[5] * 0.5]); } }
    /* ── Où sont-ils ? ── */
    /// calcule la place d'un objet dans le monde, en remontant ses parents
    pub fn placer(&mut self, n: N) -> M { let m = self[n].ici(); let r = match self[n].parent { Some(p) => { let q = self.placer(p); mul(&q, &m) } None => m }; self[n].monde = r; r }
    pub fn du_monde(&mut self, n: N, v: V) -> V { let m = self.placer(n); point(&m, v) } pub fn au_monde_inverse(&mut self, n: N, v: V) -> V { let m = self.placer(n); point(&inverse(&m), v) }
    /// toutes les places, à partir de `n`
    pub fn tout_placer(&mut self, n: N) { let p = self[n].parent.map_or(UN, |p| self[p].monde); let mut l = vec![(n, p)]; while let Some((n, p)) = l.pop() { let o = &mut self.noeuds[n.0 as usize]; let m = o.ici(); o.monde = if o.parent.is_some() { mul(&p, &m) } else { m }; let m = o.monde; for e in &o.enfants { l.push((*e, m)); } } }
}
