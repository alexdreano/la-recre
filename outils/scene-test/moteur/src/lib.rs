//! Moteur de La Récré : lit une scène, la dessine avec wgpu. Le même code pour Metal, Vulkan et le navigateur ; fenêtre, fichiers et sons restent dehors.
//! En haut, ce qui sert à tous les jeux. En bas, Paf, derrière l'option `paf` : un autre jeu prend ce moteur avec `default-features = false` (voir `../temoin`).
pub mod agrandir; pub mod atteinte; pub mod betes; pub mod chantier; pub mod decor; pub mod ecran; pub mod fils; pub mod finale; pub mod geo; pub mod heures; pub mod horloge; pub mod lointains; pub mod maths; pub mod paquet; pub mod physique; pub mod rendu; pub mod scene; pub mod semis; pub mod table; pub mod tables;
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
/// par où dessiner : la carte graphique de l'appareil, ou WebGL 2 dans le module de secours (`--features scene-paf/webgl`)
pub fn instance() -> wgpu::Instance { #[cfg(target_arch = "wasm32")] std::panic::set_hook(Box::new(|p| erreur(&p.to_string()))); let mut d = wgpu::InstanceDescriptor::new_without_display_handle(); if cfg!(feature = "webgl") { d.backends = wgpu::Backends::GL; } wgpu::Instance::new(d) }
// sans cela, une panne du moteur ne dirait que « unreachable »
#[cfg(target_arch = "wasm32")] #[wasm_bindgen::prelude::wasm_bindgen] extern "C" { #[wasm_bindgen(js_namespace = console, js_name = error)] fn erreur(s: &str); }
