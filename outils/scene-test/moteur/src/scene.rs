//! La scène enregistrée par `exporter.mjs` : ce que disent `scene.json` et `scene.bin`. Rien ici ne dépend d'une plateforme ni de Paf.
use serde::Deserialize;
use std::collections::HashMap;

#[derive(Deserialize, Clone, Debug)]
pub struct Donnees { pub octets: usize, pub taille: usize, #[serde(rename = "type")] pub genre: String }
#[derive(Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Attribut { pub n: usize, pub pas: usize, pub debut: usize, pub normalise: bool, pub par_exemplaire: bool, pub nombre: usize, pub donnees: Donnees }
#[derive(Deserialize, Clone, Debug)]
pub struct Indices { pub nombre: u32, pub donnees: Donnees }
#[derive(Deserialize, Clone, Debug)]
pub struct Geometrie { pub attributs: HashMap<String, Attribut>, pub sommets: u32, pub indices: Option<Indices>, pub exemplaires: u32 }
#[derive(Deserialize, Clone, Debug)]
pub struct Texture { pub nom: String, pub largeur: u32, pub hauteur: u32, pub format: String, pub repete: bool, pub mips: bool, pub anisotropie: f32, pub donnees: Donnees, /// calculée par la carte graphique au chargement : le nom d'une fonction de `commun/images.wgsl` ou de `Programmes::images`
    #[serde(default)] pub calcul: Option<String> }
#[derive(Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Matiere {
    pub nom: String, pub base: String, pub couleur: [f32; 3], pub opacite: f32, pub rugosite: f32, pub metal: f32, pub env: f32, pub lueur: [f32; 3], pub vernis: f32, pub vernis_rugosite: f32, pub seuil: f32, pub taille: f32,
    pub faces: String, pub transparente: bool, pub en_deux_fois: bool, pub additive: bool, pub profondeur: bool, pub teste: bool, pub couverture: bool, pub brume: bool, pub sommets_colores: bool, pub lisere: bool, pub ombre_cuite: bool, pub decale: f32,
    pub carte: Option<usize>, #[serde(default)] pub carte2: Option<usize>, pub repetition: [f32; 2], pub reglages: Vec<f32>, #[serde(default)] pub uniformes: Vec<(String, usize)>,
}
#[derive(Deserialize, Clone, Debug)]
pub struct Part { pub debut: u32, pub nombre: u32, pub matiere: usize }
#[derive(Deserialize, Clone, Debug)]
pub struct Objet { pub genre: String, pub geometrie: usize, pub parts: Vec<Part>, pub ordre: f32, pub miroir: bool, pub jette: bool, pub recoit: bool, pub squelette: Option<usize>, pub matrice: Option<[f32; 16]>,
    /// la couleur du sommet dépend de celle du camp : couleur + alpha × teinte
    #[serde(default)] pub teinte: bool, /// gardé pour son rang seulement : rien à dessiner (animaux.bin)
    #[serde(default)] pub absent: bool }
#[derive(Deserialize, Clone, Debug)]
pub struct Squelette { pub articulations: usize }
#[derive(Deserialize, Clone, Debug)]
pub struct Piste { pub quoi: String, pub debut: usize, pub taille: usize, pub objet: Option<usize>, pub squelette: Option<usize>, pub geometrie: Option<usize>, pub nom: Option<String>, pub matiere: Option<usize> }
#[derive(Deserialize, Clone, Debug)]
pub struct Images { pub nombre: usize, pub flottants: usize, pub donnees: Donnees, pub pistes: Vec<Piste> }
#[derive(Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Communs { pub haut: [f32; 3], pub bas: [f32; 3], pub sol: [f32; 3], pub astre: [f32; 3], pub trans: f32, pub brume: [f32; 5], pub exposition: f32, pub env_force: f32 }
#[derive(Deserialize, Clone, Debug)]
pub struct Hemi { pub ciel: [f32; 3], pub terre: [f32; 3] }
#[derive(Deserialize, Clone, Debug)]
pub struct Soleil { pub couleur: [f32; 3], pub vers: [f32; 3] }
#[derive(Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Ombre { pub cote: u32, pub biais: f32, pub biais_normale: f32, pub projection: [f32; 16], pub vue: [f32; 16], pub zone: [f32; 4] }
#[derive(Deserialize, Clone, Debug)]
/// réglages de l'image finale : paliers des lointains, flou, lueurs, couleurs
pub struct Finale { pub net: f32, pub vite: f32, pub fond: f32, pub flou: f32, pub eclat: f32, pub sat: f32, pub ombre: [f32; 3] }
#[derive(Deserialize, Clone, Debug)]
pub struct TexturesCommunes { pub bruit: usize, pub env: usize, pub ombre: usize }
#[derive(Deserialize, Clone, Debug)]
pub struct Description {
    pub taille: [u32; 2], /// hauteur de l'eau qui reflète
    pub miroir: Option<f32>, pub communs: Communs, pub hemi: Hemi, #[serde(rename = "image")] pub finale: Finale, pub soleils: Vec<Soleil>, pub ombre: Ombre,
    pub geometries: Vec<Geometrie>, pub matieres: Vec<Matiere>, pub squelettes: Vec<Squelette>, pub objets: Vec<Objet>, #[serde(default)] pub images: Option<Images>, #[serde(default)] pub comptes: HashMap<String, [u64; 3]>,
    /// ce qui n'appartient qu'à un jeu : lu par lui seul
    #[serde(default)] pub jeu: serde_json::Value,
    #[serde(rename = "textures")] pub toutes: Vec<Texture>, pub places: TexturesCommunes,
}

/// Ce que `rendu.rs` assemble avec `commun/` pour dessiner une matière. Un jeu en fournit le texte (WGSL) ; ce dont il ne se sert pas reste vide
#[derive(Clone, Copy, Default)] pub struct Programmes { /// matières « decor » : un en-tête, puis une partie par matière, chacune annoncée par « //=== nom ». L'en-tête donne `const VERS` (d'où vient le soleil) et `fn air(v)` (le ciel dans une direction), dont `commun/decor.wgsl` se sert
    pub decor: &'static str, /// matières « propre », points et images : une paire vs_nom, fs_nom par effet
    pub effets: &'static str, /// motifs des matières ordinaires : une fonction peindre_nom par matière de `connues`
    pub recettes: &'static str, pub connues: &'static [&'static str], /// le lieu a plusieurs heures : `Etat::jour` est toujours donné (voir heures.rs)
    pub heures: bool, /// images calculées au chargement, en plus de `commun/images.wgsl` : une fonction fs_nom par image
    pub images: &'static str, /// l'image reflétée est tant de fois plus petite que l'écran ; 0 : quatre
    pub reflet: u32 }
pub struct Scene { pub d: Description, pub bin: Vec<u8>, /// les animaux sculptés, rangés à la suite
    pub betes: Vec<crate::betes::bete::Bete>, /// les programmes de la carte graphique propres au jeu
    pub programmes: Programmes, /// (forme, attribut) que le jeu réécrit en route
    pub changent: Vec<(usize, String)> }

/// Ce qui change d'une image à l'autre : lu dans un enregistrement (`Scene::image`), ou tenu à jour par un jeu (`Scene::repos`, puis ses champs)
#[derive(Clone)]
pub struct Etat {
    pub vue: [f32; 16], pub projection: [f32; 16], pub oeil: [f32; 3], pub pres: f32, pub loin: f32, pub temps: f32,
    pub vus: Vec<bool>, pub matrices: Vec<[f32; 16]>, /// une suite de matrices par squelette ; vide : personne ne s'en sert
    pub os: Vec<Vec<f32>>, /// (matière, nombres) des réglages que le jeu change en route
    pub uniformes: Vec<(usize, Vec<f32>)>, pub attributs: Vec<Forme>,
    /// par objet : couleur du camp, et exemplaires dessinés (les derniers ; None : tous)
    pub teintes: Vec<[f32; 3]>, pub couches: Vec<Option<u32>>, /// par objet : sommets de triangles à ne pas dessiner, à la fin (une pièce de tenue absente)
    pub retraits: Vec<u32>, /// distance où commencent les lointains flous ; None : celle de la scène
    pub net: Option<f32>, /// refaire l'ombre et le reflet à cette image
    pub ombre: bool, pub reflet: bool, /// par objet : à quelle distance il commence. À ordre égal, le plus proche se dessine d'abord : ce qu'il cache n'est pas calculé
    pub loins: Vec<f32>, /// distance où les feuillages commencent à s'éclaircir, chaque feuille grandissant d'autant (voir `decor::cacher`) ; 0 : jamais
    pub clair: f32, /// autre lumière que celle de la scène, sur un fond uni
    pub studio: Option<Studio>, /// la lumière du moment, à la place de celle de la scène
    pub jour: Option<Box<crate::heures::Jour>>,
}
/// une forme qui change ; `change` : à renvoyer à la carte graphique
#[derive(Clone)] pub struct Forme { pub geometrie: usize, pub nom: String, pub nombres: Vec<f32>, pub change: bool }
#[derive(Clone)] pub struct Studio { pub fond: [f32; 3], pub hemi: Hemi, pub soleils: Vec<Soleil>, /// rien derrière : l'image finie est transparente là où il n'y a pas d'objet, et les objets se font de l'ombre
    pub decoupe: bool }

impl Etat {
    /// Le reflet une image sur deux, ou tout de suite si la caméra saute. L'eau le lit avec la vue où il a été dessiné (`rendu.rs`) : il ne tremble pas. `derniere` : d'où il a été vu ; aucune : il faut le refaire
    pub fn alterner(&mut self, derniere: &mut Option<([f32; 3], bool)>) { let o = self.oeil; self.reflet = derniere.is_none_or(|(p, fait)| !fait || (0..3).map(|k| (p[k] - o[k]).powi(2)).sum::<f32>() > 1.); *derniere = Some((if self.reflet { o } else { derniere.unwrap().0 }, self.reflet)); }
}
impl Scene {
    pub fn lire(json: &str) -> Result<Description, String> { serde_json::from_str(json).map_err(|e| format!("scene.json : {e}")) }
    pub fn monter(d: Description, bin: Vec<u8>, programmes: Programmes, changent: Vec<(usize, String)>) -> Result<Self, String> {
        let s = Scene { d, bin, betes: vec![], programmes, changent };
        // aucune place ne doit sortir du fichier
        let attributs = s.d.geometries.iter().flat_map(|g| g.attributs.values().map(|a| &a.donnees).chain(g.indices.iter().map(|i| &i.donnees)));
        for p in attributs.chain(s.d.toutes.iter().map(|t| &t.donnees)).chain(s.d.images.iter().map(|i| &i.donnees)) { if p.octets + p.taille > s.bin.len() { return Err(format!("scene.bin est trop court : {p:?}")); } }
        Ok(s)
    }
    pub fn octets(&self, p: &Donnees) -> &[u8] { &self.bin[p.octets..p.octets + p.taille] }
    /// (forme, attribut) réécrits d'une image à l'autre ; tout le reste ne bouge jamais dans la mémoire de la carte graphique
    pub fn changeants(&self) -> std::collections::HashSet<(usize, String)> { let mut v: std::collections::HashSet<_> = self.changent.iter().cloned().collect(); if let Some(i) = &self.d.images { v.extend(i.pistes.iter().filter(|p| p.quoi == "attribut").map(|p| (p.geometrie.unwrap(), p.nom.clone().unwrap()))); } v }
    pub fn nombre(&self) -> usize { self.d.images.as_ref().map_or(0, |i| i.nombre) }
    /// tout à sa place de départ, rien de caché, caméra à placer
    pub fn repos(&self) -> Etat {
        let n = self.d.objets.len(); const UN: [f32; 16] = [1., 0., 0., 0., 0., 1., 0., 0., 0., 0., 1., 0., 0., 0., 0., 1.];
        Etat { vue: UN, projection: UN, oeil: [0.; 3], pres: 0.5, loin: 900., temps: 0., vus: vec![true; n], matrices: self.d.objets.iter().map(|o| o.matrice.unwrap_or(UN)).collect(), os: vec![vec![]; self.d.squelettes.len()], uniformes: vec![], attributs: vec![], teintes: vec![[0.; 3]; n], couches: vec![None; n], retraits: vec![0; n], net: None, ombre: true, reflet: true, loins: vec![0.; n], clair: 0., studio: None, jour: None }
    }
    /// l'image `f` de la partie enregistrée avec la scène
    pub fn image(&self, f: usize) -> Etat { self.enregistree(self.d.images.as_ref().expect("scène sans images enregistrées"), &self.bin, f) }
    pub fn enregistree(&self, g: &Images, bin: &[u8], f: usize) -> Etat {
        let mut e = self.repos(); for p in &g.pistes {
            let o = g.donnees.octets + (f * g.flottants + p.debut) * 4; let v: Vec<f32> = bytemuck::pod_collect_to_vec(&bin[o..o + p.taille * 4]);
            match p.quoi.as_str() {
                "camera" => { e.vue.copy_from_slice(&v[..16]); e.projection.copy_from_slice(&v[16..32]); e.oeil.copy_from_slice(&v[32..35]); (e.pres, e.loin) = (v[35], v[36]); }
                "temps" => e.temps = v[0], "visibles" => e.vus = v.iter().map(|v| *v > 0.5).collect(), "matrice" => e.matrices[p.objet.unwrap()].copy_from_slice(&v), "articulations" => e.os[p.squelette.unwrap()] = v,
                "uniformes" => if !v.is_empty() { e.uniformes.push((p.matiere.unwrap(), v)) }, "attribut" => e.attributs.push(Forme { geometrie: p.geometrie.unwrap(), nom: p.nom.clone().unwrap(), nombres: v, change: true }), q => panic!("piste {q} inconnue") }
        } e
    }
    /// dessins, triangles et points, comptés comme Three.js : une matière transparente vue des deux côtés est dessinée deux fois
    pub fn compter(&self, e: &Etat, opaques: bool) -> [u64; 3] {
        let (d, mut n) = (&self.d, [0; 3]);
        for (i, o) in d.objets.iter().enumerate().filter(|(i, _)| e.vus[*i]) { for p in &o.parts { let (m, g) = (&d.matieres[p.matiere], &d.geometries[o.geometrie]); if opaques && (m.transparente || m.base == "propre") { continue; } let k = 1 + m.en_deux_fois as u64; n[0] += k; if o.genre == "points" { n[2] += k * p.nombre as u64; } else { n[1] += k * ((p.nombre - e.retraits[i]) / 3) as u64 * e.couches[i].unwrap_or(g.exemplaires) as u64; } } }
        n
    }
}
