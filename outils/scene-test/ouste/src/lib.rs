//! « Ouste ! », jeu de rôle au tour par tour, sans violence. `regles`, `aventure` et `tables` : tout ce qui se compte ; `theatre`, `cameras`, `corps`, `effets`, `lieux` : ce qui bouge ; `gestes`, `tours`, `jeu` : les scènes et le déroulement. Le décor et les personnages viennent du dernier relevé Three.js ; les mots, les écrans et les sons restent dans la page.
pub mod aventure; pub mod cameras; pub mod corps; pub mod effets; pub mod gestes; pub mod jeu; pub mod lieux; pub mod regles; pub mod tables; pub mod theatre; pub mod tours;
pub use jeu::ouvrir;
#[cfg(target_arch = "wasm32")] pub mod web;
#[cfg(test)] mod essai;
