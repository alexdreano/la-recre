//! Les huit plateaux, du plus facile au plus dur : relief, planches, décor, animaux, grelots, et le chemin qui mène à l'arche. Tout est en mètres, autour du centre du plateau ; x à droite, z vers la caméra. On part en bas (z > 0), on arrive en haut.
//! Une seule règle à retenir pour l'enfant : le bois clair (bords et planches) ne fait pas mal, tout le reste si.
use scene_paf::{geo::*, physique::*};
/// demi-largeur, demi-longueur, écart entre deux plateaux dans la scène, rayon de la bille
pub const LARGE: f64 = 5.; pub const LONG: f64 = 10.; pub const ECART: f64 = 14.; pub const RAYON: f64 = 0.3;
/// demi-épaisseur et hauteur d'une planche posée debout ; rayon des poteaux à ses bouts
pub const PLANCHE: (f64, f64) = (0.13, 0.5); pub const POTEAU: f64 = 0.2;
/// l'arche : demi-largeur, et de combien elle est derrière la cible
pub const ARCHE: f64 = 0.95; pub const DERRIERE: f64 = 0.85;
/// combien de plateaux ; poussée du vent (m/s²)
pub const N: usize = 8; pub const VENT: f64 = 1.5;
pub type P2 = (f64, f64);
pub fn centre(k: usize) -> V { V(k as f64 * ECART, 0., 0.) }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Quoi { Cerisier, Rond, Champignons, Rocher, Souche, Palmier, Chateau, Parasol, Seau, Sapin, Bonhomme, Lanterne, Citrouille, Chou, Epouvantail, Cactus, Erable, Feuilles, Cristal, Planete }
/// `r` : rayon du choc ; `k` : taille du dessin
#[derive(Clone, Copy, Debug)] pub struct Chose { pub q: Quoi, pub x: f64, pub z: f64, pub r: f64, pub k: f64 }
/// Ce que fait un animal. `Marche`, `Saute` : aller et retour entre deux points ; `Ronde` : autour d'un point ; `Dort` : couché sur le dos ; `Danse` : sur place
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Geste { Marche(P2, P2), Saute(P2, P2, u32), Ronde(P2, f64), Dort(P2, f64), Danse(P2, f64) }
/// `vite` : mètres par seconde, ou bonds par seconde
#[derive(Clone, Copy, Debug)] pub struct Acteur { pub espece: &'static str, pub geste: Geste, pub vite: f64, pub debut: f64 }
pub struct Plateau { pub nom: &'static str, /// le lieu : couleurs, heure et paysage (0 clairière, 1 plage, 2 neige, 3 potager, 4 lanternes, 5 désert, 6 automne, 7 étoiles)
    pub theme: usize, /// le sol : `HERBE_`, `SABLE`, `NEIGE_`, `TERREAU`, `CIEL`
    pub sol: u8, pub depart: P2, pub but: P2, pub balise: P2, pub planches: &'static [(P2, P2)], pub choses: &'static [Chose], pub acteurs: &'static [Acteur], pub grelots: [P2; 5], /// bosses du sol : place, rayon, hauteur
    pub bosses: &'static [(f64, f64, f64, f64)], /// plaques de glace : place, rayon
    pub glace: &'static [(f64, f64, f64)], /// là où souffle le vent : place, rayon, direction
    pub vent: &'static [(f64, f64, f64, f64, f64)], pub chemin: &'static [P2] }
const fn c(q: Quoi, x: f64, z: f64, r: f64, k: f64) -> Chose { Chose { q, x, z, r, k } }
const fn a(espece: &'static str, geste: Geste, vite: f64, debut: f64) -> Acteur { Acteur { espece, geste, vite, debut } }
pub const HERBE_: u8 = 0; pub const SABLE: u8 = 1; pub const NEIGE_: u8 = 2; pub const TERREAU: u8 = 3; pub const CIEL: u8 = 4;
use Geste::*; use Quoi::*;
pub static PLATEAUX: [Plateau; N] = [
    Plateau { nom: "La clairière", theme: 0, sol: 0, depart: (-3.6, 7.6), but: (-3.3, -7.7), balise: (-3.4, 0.9),
        planches: &[((-5., 4.6), (1.5, 4.6)), ((-1.5, -0.6), (5., -0.6)), ((-5., -5.2), (1.5, -5.2))],
        choses: &[c(Champignons, -1.5, 9.2, 0.36, 0.85), c(Champignons, 0.3, 5.7, 0.42, 1.), c(Rocher, 1.9, 8.8, 0.6, 1.), c(Champignons, 4.3, 9.2, 0.38, 0.9), c(Souche, 4.3, 1.4, 0.5, 1.), c(Rond, -1.6, 3.7, 0.22, 0.48), c(Rocher, -2., 0.2, 0.5, 0.85), c(Champignons, -4.3, -4.3, 0.4, 0.95), c(Cerisier, 4., -1.5, 0.24, 0.5), c(Rocher, 2., -4.6, 0.42, 0.7), c(Rond, 4.3, -9.1, 0.28, 0.6), c(Souche, 1.4, -9., 0.5, 1.), c(Cerisier, -0.7, -9.3, 0.27, 0.6)],
        acteurs: &[a("lapin", Saute((0.6, 0.75), (0.6, 3.35), 1), 0.75, 0.), a("ours", Dort((-0.6, -1.9), 0.35), 1., 0.), a("renard", Marche((0.2, -6.2), (0.2, -8.4)), 0.75, 0.5)],
        grelots: [(0.3, 7.6), (4.2, 5.2), (-3.9, 3.7), (3.9, -4.4), (-1.6, -6.2)], bosses: &[(3.2, 7.2, 1.5, 0.14), (-0.6, 2., 1.7, 0.12), (3.2, -7.6, 1.6, 0.15)], glace: &[], vent: &[],
        chemin: &[(-3.6, 7.6), (-1.6, 7.3), (0.8, 7.25), (2.3, 6.6), (3.3, 5.4), (3.3, 3.6), (2.2, 2.3), (0.6, 2.), (-1.4, 2.), (-3., 1.9), (-3.4, 0.9), (-3.4, -0.8), (-2.9, -2.6), (-1.6, -3.5), (0.4, -3.6), (2., -3.1), (3.3, -3.5), (3.4, -5.2), (3., -6.6), (1.8, -7.2), (0.2, -7.3), (-1.6, -7.5), (-3.3, -7.7)] },
    Plateau { nom: "La plage", theme: 1, sol: 1, depart: (-3.6, 8.2), but: (3.4, -8.2), balise: (0.1, -1.3),
        planches: &[((-5., 5.2), (-1.5, 5.2)), ((1.3, 5.2), (5., 5.2)), ((-2.5, 1.2), (2.5, 1.2)), ((-5., -2.8), (-1.3, -2.8)), ((1.5, -2.8), (5., -2.8)), ((-1.8, -6.3), (5., -6.3))],
        choses: &[c(Rocher, -1.7, 9.3, 0.42, 0.7), c(Palmier, 4.5, 9.2, 0.22, 0.7), c(Chateau, -1.4, 6.5, 0.62, 1.), c(Seau, 1.7, 9.1, 0.32, 1.), c(Palmier, 4.4, 5.9, 0.22, 0.7), c(Rocher, -4.4, 2.3, 0.5, 0.8), c(Parasol, 3.9, 0.9, 0.14, 1.), c(Seau, -4.2, -0.4, 0.32, 1.), c(Chateau, 3.9, -1.7, 0.6, 0.95), c(Rocher, 0.3, -4.6, 0.62, 1.05), c(Palmier, -4.3, -3.6, 0.22, 0.72), c(Seau, 3.6, -5.4, 0.32, 1.), c(Rocher, -4.2, -8.9, 0.55, 0.95), c(Palmier, 0.9, -9.3, 0.22, 0.7)],
        acteurs: &[a("cochon", Dort((2.9, 7.4), -0.5), 1., 0.), a("raton", Marche((-3.3, 3.3), (3.3, 3.3)), 1.1, 1.), a("panda", Marche((-2.6, -0.4), (2.4, -0.4)), 0.95, 3.4), a("tamia", Saute((-0.7, -9.2), (-0.7, -6.95), 1), 0.75, 0.)],
        grelots: [(0.2, 7.9), (-4., 4.2), (4.2, 2.6), (2.4, -4.3), (-3.4, -7.6)], bosses: &[(0., 4.2, 1.6, 0.12), (-3.2, -1.2, 1.5, 0.12), (1.8, -7.6, 1.5, 0.12)], glace: &[], vent: &[],
        chemin: &[(-3.6, 8.2), (-1.8, 7.8), (0.2, 7.7), (0.5, 6.4), (0., 5.2), (0., 4.2), (-1.4, 2.4), (-2.9, 2.2), (-3.4, 1.2), (-3., 0.4), (-1.5, -0.8), (0.1, -1.3), (0.1, -2.8), (-0.8, -4.), (-1.7, -5.), (-2.7, -5.9), (-2.6, -7.6), (-0.7, -8.), (1.6, -8.), (3.4, -8.2)] },
    Plateau { nom: "Le potager", theme: 3, sol: 3, depart: (3.6, 8.4), but: (-3.4, -6.4), balise: (-3.6, -0.6),
        planches: &[((-2.2, 6.2), (5., 6.2)), ((-5., 2.8), (2.2, 2.8)), ((-2.2, -0.6), (5., -0.6)), ((-5., -4.), (2.2, -4.)), ((0., -4.), (0., -7.2))],
        choses: &[c(Citrouille, 2.4, 9.45, 0.42, 1.), c(Chou, -0.2, 6.75, 0.3, 0.9), c(Epouvantail, -4.3, 9.3, 0.2, 1.), c(Citrouille, -4.5, 3.9, 0.36, 0.85), c(Chou, -0.3, 3.4, 0.3, 0.9), c(Citrouille, 1.8, 5.6, 0.36, 0.85), c(Chou, 4.5, 5.5, 0.3, 0.9), c(Chou, 0., 2.2, 0.32, 0.95), c(Citrouille, 1.6, -0.05, 0.3, 0.75), c(Epouvantail, 4.4, 0.2, 0.2, 1.), c(Chou, -4.6, -1.6, 0.28, 0.85), c(Citrouille, 0.2, -3.45, 0.34, 0.8), c(Chou, 2.2, -1.2, 0.3, 0.9), c(Citrouille, 4.4, -7.6, 0.42, 1.), c(Chou, 1.2, -5., 0.34, 1.), c(Citrouille, -4.2, -9.2, 0.46, 1.1), c(Chou, -1.2, -4.9, 0.34, 1.), c(Chou, 4.5, -3.2, 0.26, 0.8)],
        acteurs: &[a("lapin", Saute((0.65, 3.5), (0.65, 5.5), 1), 0.8, 0.), a("cochon", Marche((-2.3, 0.1), (-2.3, 2.)), 0.9, 0.), a("tamia", Marche((-1.9, -1.35), (-1.9, -3.3)), 1.1, 0.6), a("ours", Dort((1.4, -6.6), 0.1), 1., 0.), a("raton", Marche((-1.1, -9.4), (-1.1, -7.6)), 0.95, 0.4)],
        grelots: [(0., 8.1), (-4.3, 5.6), (4.4, 3.5), (4.4, -2.1), (-2.9, -5.)], bosses: &[(-2.6, 8.2, 1.5, 0.12), (2.8, 1.1, 1.5, 0.12)], glace: &[], vent: &[],
        chemin: &[(3.6, 8.4), (1.2, 8.2), (-1.4, 8.), (-3.4, 7.6), (-3.7, 6.2), (-3.4, 4.8), (-1.2, 4.5), (1.4, 4.5), (3.4, 4.2), (3.7, 2.8), (3.5, 1.4), (1.2, 1.1), (-1.2, 1.05), (-3.4, 0.9), (-3.6, -0.6), (-3.4, -2.1), (-1., -2.3), (1.4, -2.3), (3.4, -2.6), (3.5, -4.), (3.3, -6.), (2.5, -8.), (1.2, -8.5), (0., -8.5), (-1.35, -8.1), (-1.3, -6.9), (-2., -6.1), (-3.4, -6.4)] },
    Plateau { nom: "La neige", theme: 2, sol: 2, depart: (3.6, 8.2), but: (0., -8.4), balise: (3.4, 0.2),
        planches: &[((-1.6, 5.6), (5., 5.6)), ((-5., 2.2), (1.7, 2.2)), ((-1.7, -1.6), (5., -1.6)), ((-5., -5.6), (-1.7, -5.6)), ((1.7, -5.6), (5., -5.6))],
        choses: &[c(Rocher, 1.3, 9.2, 0.42, 0.7), c(Bonhomme, 0.4, 6.35, 0.5, 1.), c(Lanterne, -4.4, 9.2, 0.18, 1.), c(Sapin, -4.4, 5.6, 0.24, 0.62), c(Rocher, -0.2, 3.1, 0.42, 0.7), c(Lanterne, 4.4, 4.8, 0.18, 1.), c(Bonhomme, 0.7, -0.7, 0.48, 0.95), c(Rocher, -0.6, 1.5, 0.36, 0.6), c(Sapin, -4.4, 1.3, 0.24, 0.62), c(Rocher, -4.1, -2., 0.5, 0.8), c(Lanterne, 4.4, -2.4, 0.18, 1.), c(Bonhomme, 2.9, -4.4, 0.5, 1.), c(Sapin, -4.4, -6.6, 0.24, 0.6), c(Sapin, 4.4, -6.6, 0.24, 0.6), c(Sapin, -2.9, -9.2, 0.24, 0.55), c(Sapin, 2.9, -9.2, 0.24, 0.55)],
        acteurs: &[a("roux", Saute((-2.15, 8.55), (-1.05, 6.4), 1), 0.75, 0.), a("neige", Marche((1.2, 4.5), (1.2, 3.)), 0.8, 0.), a("koala", Ronde((-2.2, -0.45), 0.65), 0.9, 0.), a("panda", Dort((-0.5, -2.7), -0.4), 1., 0.), a("lapin", Marche((-1.7, -7.), (1.7, -7.)), 1.2, 1.2)],
        grelots: [(2.2, 6.8), (-3., 3.4), (3.9, -0.6), (4., -3.6), (-3.2, -7.8)], bosses: &[(-2.8, 5.8, 1.5, 0.12), (3.4, 2.4, 1.6, 0.12)], glace: &[(0.9, 7.6, 1.1), (3.2, 3.3, 1.25), (-0.4, -4.3, 1.35)], vent: &[],
        chemin: &[(3.6, 8.2), (1.8, 7.5), (0.6, 7.75), (-0.9, 7.85), (-2.3, 7.1), (-2.9, 5.6), (-2.4, 4.4), (-0.6, 4.1), (1.2, 4.), (2.8, 3.5), (3.4, 2.2), (3.4, 0.2), (2.1, 0.45), (0.8, 0.5), (-0.7, 0.35), (-1.9, 0.75), (-3.3, 0.4), (-3.5, -0.7), (-2.6, -1.8), (-2.4, -3.4), (-1.2, -4.2), (0., -4.6), (0., -5.8), (0., -7.), (0., -8.4)] },
    Plateau { nom: "Les lanternes", theme: 4, sol: 0, depart: (-3.6, 8.5), but: (0., -8.4), balise: (0., -0.9),
        planches: &[((-5., 6.6), (-1.2, 6.6)), ((1.2, 6.6), (5., 6.6)), ((-2.8, 3.6), (2.8, 3.6)), ((-5., 0.6), (-1.2, 0.6)), ((1.2, 0.6), (5., 0.6)), ((-2.8, -2.4), (2.8, -2.4)), ((-5., -5.4), (-1.2, -5.4)), ((1.2, -5.4), (5., -5.4))],
        choses: &[c(Lanterne, -1.7, 9.5, 0.18, 1.), c(Champignons, 2.2, 8.6, 0.4, 1.), c(Lanterne, 4.4, 7.3, 0.18, 1.), c(Lanterne, 4.5, 5.9, 0.18, 1.), c(Rocher, 1., 4.15, 0.26, 0.5), c(Champignons, -4.3, 2.1, 0.4, 1.), c(Lanterne, -4.5, 1.3, 0.18, 1.), c(Champignons, 1., 1.2, 0.26, 0.65), c(Rond, -2.6, 1.4, 0.2, 0.45), c(Lanterne, 4.5, -0.2, 0.18, 1.), c(Souche, 3.2, -1.1, 0.46, 0.95), c(Rocher, -1., -1.85, 0.26, 0.5), c(Champignons, -1., -3., 0.26, 0.65), c(Rocher, 3.4, -3.8, 0.5, 0.9), c(Lanterne, 4.5, -4.7, 0.18, 1.), c(Lanterne, -4.5, -6.2, 0.18, 1.), c(Lanterne, 4.5, -6.2, 0.18, 1.), c(Champignons, -2.9, -8.9, 0.4, 1.), c(Rocher, 3., -8.8, 0.5, 0.9)],
        acteurs: &[a("renard", Marche((1.9, 6.15), (1.9, 4.05)), 1., 0.), a("panda", Marche((1.9, 3.15), (1.9, 1.05)), 1., 0.7), a("neige", Saute((-1.9, 0.02), (-1.9, -1.95), 1), 0.85, 0.), a("koala", Marche((-1.9, -2.9), (-1.9, -4.95)), 1.05, 0.3), a("lapin", Marche((-1.8, -7.), (1.8, -7.)), 1.3, 0.5), a("roux", Dort((-3.2, 4.6), 0.3), 1., 0.)],
        grelots: [(-1.6, 7.9), (4.3, 2.7), (2.2, -1.7), (-4.3, -3.2), (3.2, -7.2)], bosses: &[(0., 8.1, 1.3, 0.1), (3.4, 2.2, 1.4, 0.1)], glace: &[], vent: &[],
        chemin: &[(-3.6, 8.5), (-1.8, 8.3), (-0.2, 7.9), (0., 6.6), (0.1, 5.2), (1.9, 5.1), (3.5, 4.8), (3.9, 3.6), (3.5, 2.4), (1.9, 2.15), (0.1, 2.1), (0., 0.6), (0., -0.9), (-1.9, -0.95), (-3.5, -1.2), (-3.9, -2.4), (-3.5, -3.7), (-1.9, -3.95), (-0.1, -4.), (0., -5.4), (0., -7.), (0., -8.4)] },
    Plateau { nom: "Le désert", theme: 5, sol: 1, depart: (-3.8, 8.4), but: (-3.4, -8.2), balise: (3.6, 1.6),
        planches: &[((-5., 6.6), (2.4, 6.6)), ((-2.4, 3.4), (5., 3.4)), ((-5., 0.2), (2.4, 0.2)), ((-2.4, -3.), (5., -3.)), ((-5., -6.2), (2.4, -6.2))],
        choses: &[c(Cactus, -2., 9.2, 0.25, 1.), c(Rocher, 0., 7.4, 0.3, 0.6), c(Cactus, 2., 9.2, 0.25, 1.), c(Rocher, 4.4, 9.3, 0.4, 0.8), c(Cactus, 2., 5.9, 0.24, 0.9), c(Rocher, 0., 4.1, 0.3, 0.6), c(Cactus, -2., 5.9, 0.24, 0.95), c(Rocher, -4.6, 3.6, 0.28, 0.6), c(Rocher, -2., 2.7, 0.3, 0.6), c(Cactus, 0., 0.95, 0.24, 0.9), c(Rocher, 2., 2.7, 0.3, 0.6), c(Cactus, 4.5, 0.2, 0.24, 0.9), c(Cactus, 2., -0.5, 0.24, 0.95), c(Rocher, 0., -2.3, 0.3, 0.6), c(Cactus, -2., -0.5, 0.24, 0.9), c(Cactus, -4.5, -2.7, 0.24, 0.9), c(Rocher, -2., -3.75, 0.3, 0.6), c(Cactus, 0., -5.5, 0.24, 0.9), c(Rocher, 2., -3.75, 0.3, 0.6), c(Cactus, 4.5, -6.2, 0.24, 1.), c(Cactus, 2., -7., 0.24, 0.95), c(Rocher, 0., -9.2, 0.32, 0.65), c(Rocher, 3.7, -9.4, 0.4, 0.8)],
        acteurs: &[a("tamia", Marche((1., 4.1), (1., 5.9)), 1.1, 0.), a("raton", Saute((-1., 0.9), (-1., 2.8), 1), 0.9, 0.), a("cochon", Marche((1., -0.5), (1., -2.3)), 1.05, 0.5), a("roux", Marche((-1., -5.5), (-1., -3.7)), 1.15, 0.2), a("lapin", Saute((1., -7.1), (1., -9.2), 1), 0.9, 0.6)],
        grelots: [(-0.9, 9.2), (-4.3, 5.9), (4.4, 2.7), (-4.4, -0.4), (4.4, -3.6)], bosses: &[(-3.4, 1.6, 1.3, 0.1), (3.4, -1.4, 1.3, 0.1)], glace: &[], vent: &[(-1., 5., 1., 0., -1.), (1., 1.8, 1., 0., 1.), (-1., -1.4, 1., 0., -1.), (1., -4.6, 1., 0., 1.)],
        chemin: &[(-3.6, 8.3), (-2., 8.1), (0., 8.5), (2., 8.1), (3.6, 8.1), (3.65, 6.6), (3.6, 5.2), (2., 4.8), (0., 5.2), (-2., 4.8), (-3.6, 4.8), (-3.65, 3.4), (-3.6, 2.), (-2., 1.6), (0., 2.), (2., 1.6), (3.6, 1.6), (3.65, 0.2), (3.6, -1.2), (2., -1.6), (0., -1.2), (-2., -1.6), (-3.6, -1.6), (-3.65, -3.), (-3.6, -4.4), (-2., -4.8), (0., -4.4), (2., -4.8), (3.6, -4.9), (3.65, -6.2), (3.6, -7.9), (2., -8.3), (0., -7.9), (-2., -8.2), (-3.4, -8.2)] },
    Plateau { nom: "Le bois d'automne", theme: 6, sol: 0, depart: (-3.8, 8.5), but: (3.4, -8.4), balise: (3.6, 0.2),
        planches: &[((-5., 7.1), (2.4, 7.1)), ((-2.4, 4.3), (5., 4.3)), ((-5., 1.5), (2.4, 1.5)), ((-2.4, -1.3), (5., -1.3)), ((-5., -4.1), (2.4, -4.1)), ((-2.4, -6.9), (5., -6.9))],
        choses: &[c(Souche, -2., 9.41, 0.24, 0.5), c(Citrouille, 0., 7.69, 0.24, 0.6), c(Souche, 2., 9.41, 0.24, 0.5), c(Citrouille, -2., 6.56, 0.24, 0.6), c(Souche, 0., 4.84, 0.24, 0.5), c(Citrouille, 2., 6.56, 0.24, 0.6), c(Souche, -2., 3.76, 0.24, 0.5), c(Citrouille, 0., 2.04, 0.24, 0.6), c(Souche, 2., 3.76, 0.24, 0.5), c(Citrouille, -2., 0.96, 0.24, 0.6), c(Souche, 0., -0.76, 0.24, 0.5), c(Citrouille, 2., 0.96, 0.24, 0.6), c(Souche, -2., -1.84, 0.24, 0.5), c(Citrouille, 0., -3.56, 0.24, 0.6), c(Souche, 2., -1.84, 0.24, 0.5), c(Citrouille, -2., -4.64, 0.24, 0.6), c(Souche, 0., -6.36, 0.24, 0.5), c(Citrouille, 2., -4.64, 0.24, 0.6), c(Souche, -2., -7.49, 0.24, 0.5), c(Citrouille, 0., -9.21, 0.24, 0.6), c(Souche, 2., -7.49, 0.24, 0.5), c(Erable, 4.5, 9.4, 0.2, 0.42), c(Feuilles, -4.5, 4.6, 0.26, 0.8), c(Erable, -4.6, 6.5, 0.18, 0.36), c(Feuilles, 4.5, 1.7, 0.26, 0.8), c(Feuilles, -4.5, -1., 0.26, 0.8), c(Erable, 4.6, -5., 0.18, 0.36), c(Feuilles, -4.5, -6.6, 0.26, 0.8)],
        acteurs: &[a("ours", Marche((1., 4.75), (1., 6.65)), 1.05, 0.), a("renard", Saute((-1., 1.95), (-1., 3.85), 1), 1., 0.), a("koala", Marche((1., 1.05), (1., -0.85)), 1.15, 0.3), a("tamia", Saute((-1., -3.65), (-1., -1.75), 1), 1., 0.8), a("roux", Marche((1., -6.45), (1., -4.55)), 1.25, 0.6), a("lapin", Saute((-1., -9.3), (-1., -7.45), 1), 1., 0.4)],
        grelots: [(-0.9, 9.4), (-4.3, 5.5), (4.4, 3.5), (-4.4, 0.8), (4.4, -3.3)], bosses: &[], glace: &[], vent: &[(-1., 5.7, 0.95, 0., -1.), (1., 2.9, 0.95, 0., 1.), (-1., 0.1, 0.95, 0., 1.), (1., -2.7, 0.95, 0., -1.), (-1., -5.5, 0.95, 0., -1.)],
        chemin: &[(-3.6, 8.55), (-2., 8.35), (0., 8.75), (2., 8.35), (3.6, 8.45), (3.65, 7.1), (3.6, 5.9), (2., 5.5), (0., 5.9), (-2., 5.5), (-3.6, 5.7), (-3.65, 4.3), (-3.6, 3.1), (-2., 2.7), (0., 3.1), (2., 2.7), (3.6, 2.9), (3.65, 1.5), (3.6, 0.3), (2., -0.1), (0., 0.3), (-2., -0.1), (-3.6, 0.1), (-3.65, -1.3), (-3.6, -2.5), (-2., -2.9), (0., -2.5), (2., -2.9), (3.6, -2.7), (3.65, -4.1), (3.6, -5.3), (2., -5.7), (0., -5.3), (-2., -5.7), (-3.6, -5.5), (-3.65, -6.9), (-3.6, -8.15), (-2., -8.55), (0., -8.15), (2., -8.4), (3.4, -8.4)] },
    Plateau { nom: "Les étoiles", theme: 7, sol: 4, depart: (-3.8, 8.5), but: (3.4, -8.4), balise: (3.6, 0.2),
        planches: &[((-5., 7.1), (2.4, 7.1)), ((-2.4, 4.3), (5., 4.3)), ((-5., 1.5), (2.4, 1.5)), ((-2.4, -1.3), (5., -1.3)), ((-5., -4.1), (2.4, -4.1)), ((-2.4, -6.9), (5., -6.9))],
        choses: &[c(Cristal, -2., 9.41, 0.26, 0.7), c(Planete, 0., 7.69, 0.26, 0.7), c(Cristal, 2., 9.41, 0.26, 0.7), c(Planete, -2., 6.56, 0.26, 0.7), c(Cristal, 0., 4.84, 0.26, 0.7), c(Planete, 2., 6.56, 0.26, 0.7), c(Cristal, -2., 3.76, 0.26, 0.7), c(Planete, 0., 2.04, 0.26, 0.7), c(Cristal, 2., 3.76, 0.26, 0.7), c(Planete, -2., 0.96, 0.26, 0.7), c(Cristal, 0., -0.76, 0.26, 0.7), c(Planete, 2., 0.96, 0.26, 0.7), c(Cristal, -2., -1.84, 0.26, 0.7), c(Planete, 0., -3.56, 0.26, 0.7), c(Cristal, 2., -1.84, 0.26, 0.7), c(Planete, -2., -4.64, 0.26, 0.7), c(Cristal, 0., -6.36, 0.26, 0.7), c(Planete, 2., -4.64, 0.26, 0.7), c(Cristal, -2., -7.49, 0.26, 0.7), c(Planete, 0., -9.21, 0.26, 0.7), c(Cristal, 2., -7.49, 0.26, 0.7), c(Cristal, 4.5, 9.4, 0.26, 0.8), c(Cristal, -4.6, 4.4, 0.24, 0.7), c(Planete, 4.5, 1.6, 0.26, 0.7), c(Cristal, -4.6, -1.2, 0.24, 0.7), c(Cristal, 4.6, -4., 0.24, 0.7), c(Planete, -4.5, -6.8, 0.26, 0.7)],
        acteurs: &[a("neige", Saute((1., 9.45), (1., 7.6), 1), 0.8, 0.), a("panda", Marche((1., 4.75), (1., 6.65)), 1.25, 0.), a("renard", Saute((-1., 1.95), (-1., 3.85), 1), 1.1, 0.4), a("raton", Marche((1., 1.05), (1., -0.85)), 1.35, 0.3), a("lapin", Saute((-1., -3.65), (-1., -1.75), 1), 1.1, 0.8), a("cochon", Marche((1., -6.45), (1., -4.55)), 1.45, 0.6), a("koala", Saute((-1., -9.3), (-1., -7.45), 1), 1.1, 0.4)],
        grelots: [(-0.9, 9.4), (-4.3, 5.5), (4.4, 3.5), (-4.4, 0.8), (4.4, -3.3)], bosses: &[], glace: &[(-1., 5.7, 0.85), (1.1, 2.9, 0.85), (-1., -5.5, 0.85)], vent: &[(-1., 0.1, 0.95, 0., 1.), (1., -2.7, 0.95, 0., -1.), (-1., 2.9, 0.6, 0., 1.)],
        chemin: &[(-3.6, 8.55), (-2., 8.35), (0., 8.75), (2., 8.35), (3.6, 8.45), (3.65, 7.1), (3.6, 5.9), (2., 5.5), (0., 5.9), (-2., 5.5), (-3.6, 5.7), (-3.65, 4.3), (-3.6, 3.1), (-2., 2.7), (0., 3.1), (2., 2.7), (3.6, 2.9), (3.65, 1.5), (3.6, 0.3), (2., -0.1), (0., 0.3), (-2., -0.1), (-3.6, 0.1), (-3.65, -1.3), (-3.6, -2.5), (-2., -2.9), (0., -2.5), (2., -2.9), (3.6, -2.7), (3.65, -4.1), (3.6, -5.3), (2., -5.7), (0., -5.3), (-2., -5.7), (-3.6, -5.5), (-3.65, -6.9), (-3.6, -8.15), (-2., -8.55), (0., -8.15), (2., -8.4), (3.4, -8.4)] },
];
impl Plateau {
    /// la hauteur du sol
    pub fn haut_en(&'static self, x: f64, z: f64) -> f64 { Sol::haut(&self, x, z) }
    pub fn sur_glace(&self, x: f64, z: f64) -> bool { self.glace.iter().any(|g| (x - g.0).hypot(z - g.1) < g.2 * (1. + 0.12 * libm::sin(libm::atan2(z - g.1, x - g.0) * 3. + g.0))) }
    /// la poussée du vent en ce point
    pub fn souffle(&self, x: f64, z: f64) -> V { self.vent.iter().filter(|v| (x - v.0).hypot(z - v.1) < v.2).fold(NUL, |a, v| a + V(v.3, 0., v.4) * VENT) }
    /// distance au chemin, de quoi le peindre
    pub fn au_chemin(&self, x: f64, z: f64) -> f64 { self.chemin.windows(2).map(|w| (V(x, 0., z) - sur_segment(V(x, 0., z), V(w[0].0, 0., w[0].1), V(w[1].0, 0., w[1].1))).long()).fold(1e9, f64::min) }
}
impl Sol for &'static Plateau {
    fn haut(&self, x: f64, z: f64) -> f64 { self.bosses.iter().map(|b| { let d = ((x - b.0) * (x - b.0) + (z - b.1) * (z - b.1)) / (b.2 * b.2); if d < 1. { b.3 * (1. - d) * (1. - d) } else { 0. } }).sum() }
    fn matiere(&self, _: f64, _: f64) -> Toucher { Toucher { rend: 0.2, frotte: 0.1, sous: 0.8 } }
}
const BOIS: Toucher = Toucher { rend: 0.42, frotte: 0.05, sous: 0.35 }; pub const MOU: Toucher = Toucher { rend: 0.6, frotte: 0.05, sous: 0.1 };
/// les volumes qui ne bougent pas : d'abord le bois, qui ne fait pas mal, puis le décor. Rend aussi le nombre des premiers
pub fn volumes(p: &'static Plateau) -> (Vec<(Solide, Toucher)>, usize) {
    let boite = |c: V, r: Rot, demi: V| (Solide::Boite { rep: Rep { r, p: c }, demi }, BOIS); let mut l = vec![boite(V(-LARGE - 0.5, 0.5, 0.), DROIT, V(0.5, 1., LONG + 1.)), boite(V(LARGE + 0.5, 0.5, 0.), DROIT, V(0.5, 1., LONG + 1.)), boite(V(0., 0.5, -LONG - 0.5), DROIT, V(LARGE + 1., 1., 0.5)), boite(V(0., 0.5, LONG + 0.5), DROIT, V(LARGE + 1., 1., 0.5))];
    for (a, b) in p.planches { let (a, b) = (V(a.0, 0., a.1), V(b.0, 0., b.1)); let d = b - a; l.push(boite((a + b) * 0.5 + V(0., PLANCHE.1 / 2., 0.), Rot::face(HAUT.croix(d.unit()), HAUT), V(d.long() / 2., PLANCHE.1 / 2. + 0.3, PLANCHE.0))); for q in [a, b] { if q.0.abs() < LARGE - 0.1 { l.push((Solide::Cylindre { pied: q - V(0., 0.3, 0.), r: POTEAU, h: 1.2 }, BOIS)); } } }
    for s in [-1., 1.] { l.push((Solide::Cylindre { pied: V(p.but.0 + s * ARCHE, -0.3, p.but.1 - DERRIERE), r: 0.15, h: 2. }, BOIS)); }
    let n = l.len(); l.extend(p.choses.iter().map(|c| (Solide::Cylindre { pied: V(c.x, -0.3, c.z), r: c.r, h: 1.6 }, MOU))); (l, n)
}
/// où est un animal : place, cap (0 : il regarde la caméra), hauteur du bond, et où il en est de son geste
#[derive(Clone, Copy, Debug)] pub struct Lieu { pub p: V, pub cap: f64, pub saut: f64, pub u: f64, pub avance: f64 }
/// une montée puis une descente, avec un arrêt pour se retourner à chaque bout
fn aller_retour(t: f64, long: f64, vite: f64) -> (f64, f64, f64, bool) { const TOUR: f64 = 0.7; let d = long / vite; let c = t.rem_euclid(2. * (d + TOUR)); let (retour, c) = if c > d + TOUR { (true, c - d - TOUR) } else { (false, c) }; let u = (c / d).min(1.); let tour = ((c - d) / TOUR).max(0.); (if retour { 1. - u } else { u }, tour, c.min(d) * vite, retour) }
pub const DORMEUR: f64 = 0.27;
impl Acteur {
    pub fn ou(&self, t: f64) -> Lieu {
        let t = t + self.debut; match self.geste {
            Marche(a, b) => { let (a, b) = (V(a.0, 0., a.1), V(b.0, 0., b.1)); let d = b - a; let (u, tour, avance, retour) = aller_retour(t, d.long(), self.vite); let cap = libm::atan2(d.0, d.2) + std::f64::consts::PI * (retour as u8 as f64 + doux(0., 1., tour)); Lieu { p: a.vers(b, u), cap, saut: 0., u: tour, avance } }
            Saute(a, b, n) => { let (a, b) = (V(a.0, 0., a.1), V(b.0, 0., b.1)); let d = b - a; let n = n as f64; let c = (t * self.vite).rem_euclid(2. * n); let (i, f) = (c.floor(), c.fract()); let (retour, i) = if i >= n { (true, i - n) } else { (false, i) }; // un bond : il se tasse, saute, se pose
                let v = b01((f - 0.42) / 0.46); let s = (i + v) / n; let cap = libm::atan2(d.0, d.2) + if retour { std::f64::consts::PI } else { 0. } - if i == 0. { std::f64::consts::PI * (1. - doux(0.05, 0.36, f)) } else { 0. }; Lieu { p: a.vers(b, if retour { 1. - s } else { s }), cap, saut: 4. * v * (1. - v) * 0.95, u: f, avance: 0. } }
            Ronde(o, r) => { let w = t * self.vite / r; Lieu { p: V(o.0 + r * libm::cos(w), 0., o.1 + r * libm::sin(w)), cap: libm::atan2(-libm::sin(w), libm::cos(w)), saut: 0., u: 0., avance: t * self.vite } }
            Dort(o, cap) | Danse(o, cap) => Lieu { p: V(o.0, 0., o.1), cap, saut: 0., u: 0., avance: t },
        }
    }
    /// son volume de choc
    pub fn volume(&self, l: &Lieu) -> Solide { if let Dort(..) = self.geste { let d = Rot::y(l.cap) * V(0., 0., 1.); return Solide::Capsule { a: l.p - d * 0.42 + V(0., 0.25, 0.), b: l.p + d * 0.45 + V(0., 0.25, 0.), r: 0.3 }; } Solide::Capsule { a: l.p + V(0., 0.25 + l.saut, 0.), b: l.p + V(0., 1. + l.saut, 0.), r: DORMEUR } }
    /// il attend : la bille est sur son passage. Un animal ne fonce jamais dans une bille arrêtée
    pub fn attend(&self, t: f64, bille: V) -> bool { let a = self.ou(t); let plat = |v: V| V(v.0, 0., v.2); let pres = |l: &Lieu| (plat(l.p) - plat(bille)).long(); match self.geste { Marche(..) | Ronde(..) => (1..6).any(|k| { let b = self.ou(t + k as f64 * 0.07); pres(&b) < DORMEUR + RAYON + 0.12 && pres(&b) < pres(&a) - 1e-4 }), Saute(..) => a.saut <= 0. && a.u < 0.42 && { let reste = (1. - a.u) / self.vite; pres(&self.ou(t + reste * 0.98)) < DORMEUR + RAYON + 0.25 }, _ => false } }
}
