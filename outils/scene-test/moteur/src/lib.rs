//! Moteur de La Récré : lit une scène, la dessine avec wgpu. Le même code pour Metal, Vulkan et le navigateur ; fenêtre, fichiers et sons restent dehors.
//! En haut, ce qui sert à tous les jeux. En bas, Paf, derrière l'option `paf` : un autre jeu prend ce moteur avec `default-features = false` (voir `../temoin`).
pub mod agrandir; pub mod betes; pub mod chantier; pub mod decor; pub mod ecran; pub mod finale; pub mod geo; pub mod heures; pub mod horloge; pub mod lointains; pub mod maths; pub mod paquet; pub mod physique; pub mod rendu; pub mod scene; pub mod semis; pub mod table;
#[cfg(not(target_arch = "wasm32"))] pub mod chambre;
#[cfg(not(target_arch = "wasm32"))] pub mod telephone;
#[cfg(not(target_arch = "wasm32"))] #[path = "../../modeles/mod.rs"] pub mod modeles;

#[cfg(feature = "paf")] pub mod paf;
#[cfg(feature = "paf")] pub mod jeu;
#[cfg(all(feature = "paf", target_arch = "wasm32"))] pub mod web;
#[cfg(all(feature = "paf", not(target_arch = "wasm32")))] pub mod natif;
#[cfg(all(feature = "paf", not(target_arch = "wasm32")))] pub mod controle;
#[cfg(all(feature = "paf", not(target_arch = "wasm32")))] pub mod atelier;
#[cfg(all(feature = "paf", not(target_arch = "wasm32")))] pub mod plateau;
#[cfg(all(feature = "paf", not(target_arch = "wasm32")))] pub mod essai_geste;
