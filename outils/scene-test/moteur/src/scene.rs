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
pub struct Texture { pub nom: String, pub largeur: u32, pub hauteur: u32, pub format: String, pub repete: bool, pub mips: bool, pub anisotropie: f32, pub donnees: Donnees }
#[derive(Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Matiere {
    pub nom: String, pub base: String, pub couleur: [f32; 3], pub opacite: f32, pub rugosite: f32, pub metal: f32, pub env: f32, pub lueur: [f32; 3], pub vernis: f32, pub vernis_rugosite: f32, pub seuil: f32, pub taille: f32,
    pub faces: String, pub transparente: bool, pub en_deux_fois: bool, pub additive: bool, pub profondeur: bool, pub teste: bool, pub couverture: bool, pub brume: bool, pub sommets_colores: bool, pub lisere: bool, pub ombre_cuite: bool, pub decale: f32,
    pub carte: Option<usize>, pub repetition: [f32; 2], pub reglages: Vec<f32>, #[serde(default)] pub uniformes: Vec<(String, usize)>,
}
#[derive(Deserialize, Clone, Debug)]
pub struct Part { pub debut: u32, pub nombre: u32, pub matiere: usize }
#[derive(Deserialize, Clone, Debug)]
pub struct Objet { pub genre: String, pub geometrie: usize, pub parts: Vec<Part>, pub ordre: f32, pub miroir: bool, pub jette: bool, pub recoit: bool, pub squelette: Option<usize>, pub matrice: Option<[f32; 16]> }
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
    pub geometries: Vec<Geometrie>, pub matieres: Vec<Matiere>, pub squelettes: Vec<Squelette>, pub objets: Vec<Objet>, pub images: Images, pub comptes: HashMap<String, [u64; 3]>,
    #[serde(rename = "textures")] pub toutes: Vec<Texture>, pub places: TexturesCommunes,
}

pub struct Scene { pub d: Description, pub bin: Vec<u8> }

/// Ce qui change à une image donnée
pub struct Image<'a> { pub vue: [f32; 16], pub projection: [f32; 16], pub oeil: [f32; 3], pub pres: f32, pub loin: f32, pub temps: f32, scene: &'a Scene, f: usize }

impl Scene {
    pub fn lire(json: &str, bin: Vec<u8>) -> Result<Self, String> {
        let d: Description = serde_json::from_str(json).map_err(|e| format!("scene.json : {e}"))?;
        let s = Scene { d, bin };
        // aucune place ne doit sortir du fichier
        let attributs = s.d.geometries.iter().flat_map(|g| g.attributs.values().map(|a| &a.donnees).chain(g.indices.iter().map(|i| &i.donnees)));
        for p in attributs.chain(s.d.toutes.iter().map(|t| &t.donnees)).chain([&s.d.images.donnees]) { if p.octets + p.taille > s.bin.len() { return Err(format!("scene.bin est trop court : {p:?}")); } }
        Ok(s)
    }
    pub fn octets(&self, p: &Donnees) -> &[u8] { &self.bin[p.octets..p.octets + p.taille] }
    pub fn image(&self, f: usize) -> Image<'_> {
        let mut i = Image { vue: [0.; 16], projection: [0.; 16], oeil: [0.; 3], pres: 0., loin: 0., temps: 0., scene: self, f };
        let c = i.piste("camera", |_| true).expect("camera"); i.vue.copy_from_slice(&c[..16]); i.projection.copy_from_slice(&c[16..32]); i.oeil.copy_from_slice(&c[32..35]); (i.pres, i.loin) = (c[35], c[36]); i.temps = i.piste("temps", |_| true).unwrap()[0]; i
    }
}
impl Image<'_> {
    fn lire(&self, p: &Piste) -> Vec<f32> { let g = &self.scene.d.images; let o = g.donnees.octets + (self.f * g.flottants + p.debut) * 4; bytemuck::pod_collect_to_vec(&self.scene.bin[o..o + p.taille * 4]) }
    pub fn piste(&self, quoi: &str, bon: impl Fn(&Piste) -> bool) -> Option<Vec<f32>> { self.scene.d.images.pistes.iter().find(|p| p.quoi == quoi && bon(p)).map(|p| self.lire(p)) }
    pub fn visibles(&self) -> Vec<bool> { self.piste("visibles", |_| true).unwrap().iter().map(|v| *v > 0.5).collect() }
    pub fn matrice(&self, o: usize) -> Option<[f32; 16]> { self.scene.d.objets[o].matrice.or_else(|| self.piste("matrice", |p| p.objet == Some(o)).map(|v| v.try_into().unwrap())) }
    pub fn articulations(&self, s: usize) -> Vec<f32> { self.piste("articulations", |p| p.squelette == Some(s)).unwrap() }
    /// (matière, nombres) des réglages que le jeu change en route
    pub fn uniformes(&self) -> impl Iterator<Item = (usize, Vec<f32>)> { self.scene.d.images.pistes.iter().filter(|p| p.quoi == "uniformes" && p.taille > 0).map(|p| (p.matiere.unwrap(), self.lire(p))) }
    /// (forme, attribut, nombres) de ce qui change de forme
    pub fn attributs(&self) -> impl Iterator<Item = (usize, &str, Vec<f32>)> { self.scene.d.images.pistes.iter().filter(|p| p.quoi == "attribut").map(|p| (p.geometrie.unwrap(), p.nom.as_deref().unwrap(), self.lire(p))) }
    /// dessins, triangles et points, comptés comme Three.js : une matière transparente vue des deux côtés est dessinée deux fois
    pub fn compter(&self, opaques: bool) -> [u64; 3] {
        let (d, mut n, vus) = (&self.scene.d, [0; 3], self.visibles());
        for (o, _) in d.objets.iter().zip(vus).filter(|(_, v)| *v) { for p in &o.parts { let (m, g) = (&d.matieres[p.matiere], &d.geometries[o.geometrie]); if opaques && (m.transparente || m.base == "propre") { continue; } let k = 1 + m.en_deux_fois as u64; n[0] += k; if o.genre == "points" { n[2] += k * p.nombre as u64; } else { n[1] += k * (p.nombre / 3) as u64 * g.exemplaires as u64; } } }
        n
    }
}
