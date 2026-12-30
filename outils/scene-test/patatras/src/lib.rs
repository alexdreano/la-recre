//! Patatras dans le moteur : un animal en planche dans un parc fleuri. Règles sans image (`regles`, `plan`, `chute`) ; le dessin viendra à côté.
#[cfg(not(target_arch = "wasm32"))] pub mod peinture;
#[cfg(not(target_arch = "wasm32"))] pub mod lieu;
pub mod chute; pub mod plan; pub mod regles; pub mod robot;
