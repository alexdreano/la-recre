//! Le salon : tous les jeux écrits en Rust, prêts pour un écran sans page web (Apple TV). `son.rs` : l'orgue ; `cadre.rs` : fiches, commandes, sauvegardes, communs à tous ; `jeux/` : le déroulé de chaque jeu, repris de sa page `games/<jeu>/rust/jeu.js` ; `porte.rs` : les fonctions C que l'application appelle.
//! Aucun dessin de fiche ici : `Vue` dit ce qu'il y a à montrer, l'application le montre à sa façon.
pub mod cadre; pub mod jeux; pub mod porte; pub mod son; pub mod timbres;
