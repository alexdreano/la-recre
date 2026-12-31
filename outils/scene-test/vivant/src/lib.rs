//! Le socle des jeux dont le décor a été relevé une fois pour toutes (`relever.mjs`) : le fichier (`releve`), les objets qu'on bouge (`monde`), leur dessin par le peintre du théâtre (`toile`).
//! Un jeu n'écrit que ses règles et ses mouvements : il ouvre le relevé, retrouve ses objets par leur nom, et les déplace. Aucune plateforme ici ; voir `../pop` pour un exemple complet.
pub mod calcul; pub mod monde; pub mod releve; pub mod toile;
pub use calcul::*; pub use monde::*; pub use scene_paf::{geo::{amorti, b01, borne, doux, mel, V}, horloge::{De, Horloge}}; pub use toile::{Image, Passe, Toile};
/// ce qu'un jeu sait faire. Ni carte graphique, ni son, ni page
pub trait Regles {
    /// `dt` : durée de l'image, en secondes. `touches` : une par bit, au choix du jeu. `aspect` : largeur sur hauteur
    fn avancer(&mut self, dt: f64, touches: u32, aspect: f64);
    /// ce qu'il faut dessiner maintenant
    fn monde(&mut self) -> &mut Monde; fn image(&self) -> Image;
    /// ce qui s'est passé pendant le dernier `avancer`, en JSON : [["nom", …], …]
    fn faits(&self) -> String { "[]".into() }
    /// les nombres que la page affiche ou enregistre, dans un ordre fixe
    fn tableau(&self) -> Vec<f64> { vec![] }
}
/// un jeu posé sur un écran
pub struct Jeu<R: Regles> { pub toile: Toile, pub regles: R }
impl<R: Regles> Jeu<R> {
    pub async fn ouvrir(i: &wgpu::Instance, surface: wgpu::Surface<'static>, taille: (u32, u32), mut regles: R) -> Result<Jeu<R>, String> { let toile = Toile::ouvrir(i, Some(surface), taille, regles.monde()).await?; Ok(Jeu { toile, regles }) }
    pub fn avancer(&mut self, dt: f64, touches: u32) { let (l, h) = self.toile.taille(); self.regles.avancer(dt, touches, l as f64 / h as f64); }
    /// faux si l'écran n'était pas prêt
    pub fn dessiner(&mut self) -> bool { let i = self.regles.image(); self.toile.dessiner(self.regles.monde(), &i) }
}
/// des événements écrits en JSON : `faits.dire("pop", &[3.])`
#[derive(Default)] pub struct Faits(Vec<serde_json::Value>);
impl Faits { pub fn dire(&mut self, nom: &str, n: &[f64]) { let mut l = vec![serde_json::Value::from(nom)]; l.extend(n.iter().map(|v| serde_json::Value::from(*v))); self.0.push(l.into()); } pub fn dire_mot(&mut self, nom: &str, mots: &[&str], n: &[f64]) { let mut l = vec![serde_json::Value::from(nom)]; l.extend(mots.iter().map(|v| serde_json::Value::from(*v))); l.extend(n.iter().map(|v| serde_json::Value::from(*v))); self.0.push(l.into()); } pub fn vider(&mut self) { self.0.clear(); } pub fn json(&self) -> String { serde_json::to_string(&self.0).unwrap_or_else(|_| "[]".into()) } }
