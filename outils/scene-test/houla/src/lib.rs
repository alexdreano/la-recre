//! Houla ! : on penche un plateau de bois pour mener une bille jusqu'à l'arche, sans toucher ni les animaux ni le décor. Huit plateaux, de plus en plus difficiles, chacun son lieu et son heure. Ce jeu n'existe qu'en Rust.
//! `plateaux.rs` : ce qu'il y a sur chaque plateau, seule source des chocs et du dessin ; `regles.rs` : la partie, sans image ; `betes.rs` : les animaux ; `vue.rs` : caméra, effets, image ; `batir.rs` : le décor, préparé d'avance.
pub mod betes; pub mod plateaux; pub mod regles; pub mod vue;
#[cfg(not(target_arch = "wasm32"))] pub mod batir;
#[cfg(target_arch = "wasm32")] pub mod web;
