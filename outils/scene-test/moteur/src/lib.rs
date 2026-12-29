//! Moteur de La Récré : lit une scène, la dessine avec wgpu. Le même code pour Metal, Vulkan et le navigateur ; fenêtre, fichiers et sons restent dehors.
pub mod agrandir; pub mod finale; pub mod jeu; pub mod maths; pub mod paf; pub mod paquet; pub mod rendu; pub mod scene;
#[cfg(target_arch = "wasm32")] pub mod web;
#[cfg(not(target_arch = "wasm32"))] pub mod natif;
