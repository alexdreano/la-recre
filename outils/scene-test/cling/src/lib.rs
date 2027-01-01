//! Cling : poser de vrais objets sur un panneau de bois, lâcher la bille, viser la tasse. 24 niveaux et un bac libre.
//! Règles, construction, physique, mouvements et caméra ; le décor vient du relevé (`games/cling/rust/`), dessiné par `vivant`. Textes, boutons et sons sont à la page.
pub mod atelier;
pub mod bete;
pub mod niveaux;
pub mod partie;
pub mod physique;
pub mod pieces;
pub mod scene;
#[cfg(target_arch = "wasm32")]
pub mod web;
#[cfg(test)]
mod essais;
pub use partie::*;
