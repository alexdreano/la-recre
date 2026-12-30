//! Plouf dans le moteur : une grenouille bondit de nénuphar en nénuphar, un bond par note. Règles sans image (`regles`) et joueurs automatiques (`robot`) ; ce qu'on voit (`vue`, `vallee`, `grenouille`, `formes`, `heures`) ; ce qui se prépare avant (`rives`, `pieces`).
#[cfg(not(target_arch = "wasm32"))] pub mod pieces;
#[cfg(not(target_arch = "wasm32"))] pub mod rives;
pub mod formes; pub mod grenouille; pub mod heures; pub mod regles; pub mod riviere; pub mod robot; pub mod vallee; pub mod vue;
#[cfg(target_arch = "wasm32")] pub mod web;
