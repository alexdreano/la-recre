//! Le théâtre : le moteur d'Alex au service de jeux dont la mise en scène est déjà écrite. Clac, Pfiou et Ouste ! gardent leurs règles, leurs gestes et leurs écrans en JavaScript, partagés avec leur version « JS allégé » ;
//! ici, tout ce qui se voit : formes, matières, lumière, ombres, fourrures, feuillages, animaux sculptés qui bougent, image finale. `commun/rendu/theatre.js` fait le lien.
pub mod peintre; pub mod vie;
#[cfg(feature = "glsl")] pub mod traduction;
#[cfg(not(target_arch = "wasm32"))] pub mod troupe;
#[cfg(all(target_arch = "wasm32", feature = "glsl"))] pub mod web;
