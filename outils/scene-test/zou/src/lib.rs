//! Zou dans le moteur : un avion en papier plane de la maison au village, puis à la mer, sans fin. Règles sans image (`voyage`, `regles`) et joueurs automatiques (`robot`) ; ce qui se prépare avant, contacts et décor d'un même geste (`atelier`, `maison`, `toits`, `mer`).
#[cfg(not(target_arch = "wasm32"))] pub mod atelier;
#[cfg(not(target_arch = "wasm32"))] pub mod maison;
#[cfg(not(target_arch = "wasm32"))] pub mod mer;
#[cfg(not(target_arch = "wasm32"))] pub mod toits;
pub mod regles; pub mod robot; pub mod voyage;
