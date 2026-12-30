//! Patatras dans le moteur : un animal en planche dans un parc fleuri. Règles sans image (`regles`, `plan`, `chute`) ; ce qu'on voit à côté (`vue`, `corps`, `planche`, `parc`) ; ce qui se prépare avant (`lieu`, `peinture`).
#[cfg(not(target_arch = "wasm32"))] pub mod peinture;
#[cfg(not(target_arch = "wasm32"))] pub mod lieu;
#[cfg(not(target_arch = "wasm32"))] pub mod troupe;
pub mod chute; pub mod corps; pub mod parc; pub mod plan; pub mod planche; pub mod regles; pub mod robot; pub mod vue;
#[cfg(target_arch = "wasm32")] pub mod web;
