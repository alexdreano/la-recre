//! Pfiou : porter une petite flamme de clairière en clairière jusqu'à la lune. `regles.rs` : la partie, sans affichage ; `jeu.rs` : le déroulement ; `scene.rs` : ce qu'on voit. Les objets viennent du relevé (`games/pfiou/rust/`), le décor est bâti à chaque clairière (`decor.rs`), le tout dessiné par `vivant`. Textes et sons sont à la page.
pub mod ambiances;
pub mod betes;
pub mod decor;
pub mod effets;
pub mod jeu;
pub mod regles;
pub mod scene;
pub mod tas;
#[cfg(test)] mod essais;
#[cfg(target_arch = "wasm32")] pub mod web;
pub use jeu::*;
