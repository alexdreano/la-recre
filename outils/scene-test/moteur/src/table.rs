//! Un jeu posé sur un écran : l'interface courte entre le moteur et les règles. Un nouveau jeu écrit `Regles`, puis une classe pour le navigateur (voir `../temoin/src/web.rs`) ou des fonctions C pour le téléphone (`natif.rs`).
use crate::{ecran::Ecran, scene::{Etat, Scene}};
/// Ce qu'un jeu doit savoir faire. Ni carte graphique, ni son, ni page : il tient un `Etat` à jour et dit ce qui s'est passé
pub trait Regles {
    /// `dt` : durée de l'image, en secondes ; à découper en pas égaux avec `horloge::Horloge`. `touches` : une par bit, au choix du jeu. `aspect` : largeur sur hauteur, pour la caméra
    fn avancer(&mut self, dt: f64, touches: u32, aspect: f64);
    fn etat(&self) -> &Etat;
    /// ce qui s'est passé pendant le dernier `avancer`, en JSON : une liste. La page en fait des sons et des annonces
    fn faits(&self) -> String { "[]".into() }
    /// les nombres que la page affiche ou enregistre, dans un ordre fixe
    fn tableau(&self) -> Vec<f64> { vec![] }
}
pub struct Table<R: Regles> { pub ecran: Ecran, pub scene: Scene, pub regles: R }
impl<R: Regles> Table<R> {
    pub async fn ouvrir(i: &wgpu::Instance, surface: wgpu::Surface<'static>, taille: (u32, u32), scene: Scene, regles: R) -> Result<Table<R>, String> { Ok(Table { ecran: Ecran::ouvrir(i, surface, taille, &scene).await?, scene, regles }) }
    pub fn avancer(&mut self, dt: f64, touches: u32) { let (l, h) = self.ecran.taille(); self.regles.avancer(dt, touches, l as f64 / h as f64); }
    /// faux si l'écran n'était pas prêt
    pub fn dessiner(&mut self) -> bool { self.ecran.dessiner(&self.scene, self.regles.etat()) }
    pub async fn pixels(&mut self) -> Result<Vec<u8>, String> { self.ecran.pixels(&self.scene, self.regles.etat()).await }
}
