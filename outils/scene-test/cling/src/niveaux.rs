//! Les 24 niveaux dessinés à la main, six par lieu. x va de -5,5 à 5,5 et y de 0 à 10.
//! `depart`, `but` (fond de la tasse, `large` : demi-largeur), `cloche` ; `stock` : objets à poser ; `peu` : nombre d'objets pour l'étoile « malin ».
//! La première bille dans la tasse termine le niveau. De niveau en niveau il y a un peu plus d'objets à poser : un seul au début, six au plus.
//! `sols` : montages enregistrés, rejoués par les essais. Le premier rapporte les trois étoiles.
use crate::physique::Matiere;
use crate::pieces::{Genre::{self, *}, Pose, pose as p};

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Lieu { Chambre, Cuisine, Atelier, Jardin }
impl Lieu {
    pub const TOUS: [Lieu; 4] = [Lieu::Chambre, Lieu::Cuisine, Lieu::Atelier, Lieu::Jardin];
    pub fn id(self) -> &'static str { ["chambre", "cuisine", "atelier", "jardin"][self as usize] }
    pub fn de(id: &str) -> Lieu { Lieu::TOUS.into_iter().find(|l| l.id() == id).unwrap_or(Lieu::Chambre) }
}
/// `n` billes lâchées toutes les `rythme` secondes, de la matière `bille` ou de celles de `suite` ; `attente` : billes posées qui attendent un choc ; `libre` : on n'y gagne ni n'y perd
#[derive(Clone, Debug)]
pub struct Niveau { pub nom: &'static str, pub lieu: Lieu, pub depart: [f64; 2], pub but: [f64; 2], pub large: f64, pub cloche: Option<[f64; 2]>, pub stock: Vec<(Genre, usize)>, pub peu: usize, pub fixes: Vec<Pose>, pub attente: Vec<[f64; 2]>, pub bille: Matiere, pub suite: Vec<Matiere>, pub n: usize, pub rythme: f64, pub libre: bool, pub sols: Vec<Vec<Pose>> }
fn d() -> Niveau { Niveau { nom: "", lieu: Lieu::Chambre, depart: [0., 9.], but: [0., 0.3], large: 0.7, cloche: None, stock: vec![], peu: 0, fixes: vec![], attente: vec![], bille: Matiere::Verre, suite: vec![], n: 1, rythme: 1.5, libre: false, sols: vec![] } }
fn et(x: f64, y: f64, w: f64) -> Pose { Pose { w, ..p(Etagere, x, y, 0., 1.) } }
fn bl(x: f64, y: f64, w: f64, h: f64) -> Pose { Pose { w, h, ..p(Bloc, x, y, 0., 1.) } }
/// le circuit qui tourne derrière l'accueil ; c'est aussi le point de départ du bac libre
pub fn vitrine() -> (Niveau, Vec<Pose>) {
    (Niveau { nom: "Bac libre", depart: [-4.5, 8.8], but: [3.9, 0.3], large: 0.95, libre: true, n: 0, ..d() }, vec![p(Rail, -3.6, 7.55, -14., 1.), p(Entonnoir, -0.7, 6.1, 0., 1.), p(Tapis, -0.6, 4.3, 8., 1.), p(Ressort, 2.3, 1.7, 3., 1.), p(Moulin, -3.6, 3.2, 20., 1.)])
}
#[rustfmt::skip]
pub fn niveaux() -> Vec<Niveau> {
    vec![
        /* ── La chambre : un objet, une idée ── */
        Niveau { nom: "Le pont", lieu: Lieu::Chambre, depart: [-4.2, 8.7], but: [4.1, 0.3], large: 1., cloche: Some([-0.5, 7.]), stock: vec![(Rail, 1)], peu: 1, fixes: vec![p(Rail, -3.4, 7.1, -16., 1.), p(Rail, 2.5, 5.2, -16., 1.)],
            sols: vec![vec![p(Rail, -0.45, 6.15, -17., 1.)], vec![p(Rail, -0.1, 5.4, -38., 1.)]], ..d() },
        Niveau { nom: "Le virage", lieu: Lieu::Chambre, depart: [-3.6, 8.8], but: [3.4, 0.3], large: 1., cloche: Some([-0.9, 3.1]), stock: vec![(Coude, 1)], peu: 1, fixes: vec![bl(-4.9, 1.2, 0.8, 2.4)],
            sols: vec![vec![p(Coude, -2.9, 3., 27., 1.)], vec![p(Coude, -3.1, 6.6, 8., 1.)]], ..d() },
        Niveau { nom: "Le gros livre", lieu: Lieu::Chambre, depart: [-4.4, 8.8], but: [0.8, 0.3], large: 0.8, cloche: Some([1.2, 3.4]), stock: vec![(Livre, 1)], peu: 1, fixes: vec![p(Coude, -3.8, 4.6, 0., 1.), p(Rail, -1.7, 3.75, -4., 1.)],
            sols: vec![vec![p(Livre, 2.1, 3.7, 70., 1.)], vec![p(Livre, 2.65, 2.3, -36., 1.)]], ..d() },
        Niveau { nom: "Boum !", lieu: Lieu::Chambre, depart: [-4., 8.8], but: [3.6, 0.3], large: 0.9, cloche: Some([0., 5.4]), stock: vec![(Tambour, 1)], peu: 1, fixes: vec![bl(-0.2, 2.2, 0.8, 4.4)],
            sols: vec![vec![p(Tambour, -3.85, 2.75, -26., 1.)], vec![p(Tambour, -4.1, 6.55, -43., 1.)]], ..d() },
        Niveau { nom: "Boing", lieu: Lieu::Chambre, depart: [-3.8, 8.8], but: [3.6, 5.2], large: 0.9, cloche: Some([-0.4, 7.4]), stock: vec![(Ressort, 1)], peu: 1, fixes: vec![et(3.6, 5.1, 2.4)],
            sols: vec![vec![p(Ressort, -4.25, 5.9, -33., 1.)], vec![p(Ressort, -4., 5.1, -25., 1.)]], ..d() },
        Niveau { nom: "La balance", lieu: Lieu::Chambre, depart: [1.5, 8.8], but: [-3.6, 0.3], large: 0.8, cloche: Some([-1.6, 4.4]), stock: vec![(Bascule, 1), (Rail, 1)], peu: 1, fixes: vec![bl(3.8, 2., 1., 4.)],
            sols: vec![vec![p(Bascule, 1.6, 7.65, 0., 1.)], vec![p(Bascule, -3.5, 9.4, 0., 1.), p(Rail, 0.6, 4.7, 19., 1.)]], ..d() },
        /* ── La cuisine : deux objets ── */
        Niveau { nom: "À la cuillère", lieu: Lieu::Cuisine, depart: [-3.6, 8.8], but: [2.4, 4.2], large: 0.9, cloche: Some([1.1, 7.1]), stock: vec![(Cuillere, 1), (Rail, 1)], peu: 1, fixes: vec![et(2.4, 4.1, 2.6)],
            sols: vec![vec![p(Cuillere, -3.05, 1.3, 23., 1.)], vec![p(Rail, -0.25, 6., 3., 1.), p(Cuillere, -3.5, 6.75, -35., -1.)]], ..d() },
        Niveau { nom: "L'aimant", lieu: Lieu::Cuisine, depart: [-1., 8.9], but: [3.2, 0.3], large: 0.9, cloche: Some([0.6, 3.6]), stock: vec![(Aimant, 1), (Rail, 1)], peu: 1, fixes: vec![bl(-1., 1.2, 1.4, 2.4)], bille: Matiere::Acier,
            sols: vec![vec![p(Aimant, 0.2, 5.75, 111., 1.)], vec![p(Rail, -1.25, 4.95, -34., 1.)]], ..d() },
        Niveau { nom: "Coup de vent", lieu: Lieu::Cuisine, depart: [-3., 8.8], but: [3.8, 0.3], large: 0.8, cloche: Some([0., 4.]), stock: vec![(Ventilo, 1), (Rail, 1)], peu: 1, fixes: vec![bl(1.2, 1.2, 0.8, 2.4)], bille: Matiere::Bois,
            sols: vec![vec![p(Ventilo, -3.25, 4.85, -5., 1.)], vec![p(Ventilo, 4.25, 2.65, -92., 1.), p(Rail, -2.6, 6.15, -17., 1.)]], ..d() },
        Niveau { nom: "Zigzag", lieu: Lieu::Cuisine, depart: [3.6, 8.8], but: [2.4, 0.3], large: 0.9, cloche: Some([-1.5, 5.4]), stock: vec![(Rail, 2)], peu: 2, fixes: vec![et(3.4, 4.6, 4.2)],
            sols: vec![vec![p(Rail, 2.55, 7.6, 21., 1.), p(Rail, -1.3, 4.35, -15., 1.)], vec![p(Rail, 3.4, 8.1, 7., 1.), p(Rail, 0.3, 3.6, -9., 1.)]], ..d() },
        Niveau { nom: "Tout doux", lieu: Lieu::Cuisine, depart: [-4.2, 9.], but: [1.9, 0.3], large: 0.7, cloche: Some([-2.4, 2.6]), stock: vec![(Coussin, 1), (Rail, 1)], peu: 2, fixes: vec![bl(3.6, 1.6, 1., 3.2)],
            sols: vec![vec![p(Coussin, -3.9, 3.55, -27., 1.), p(Rail, -1.05, 1.75, -12., 1.)], vec![p(Rail, -3.2, 7.7, -16., 1.)]], ..d() },
        Niveau { nom: "Le tourbillon", lieu: Lieu::Cuisine, depart: [-4.4, 8.9], but: [2.4, 0.3], large: 0.55, cloche: Some([1.2, 6.8]), stock: vec![(Entonnoir, 1), (Rail, 1)], peu: 2, fixes: vec![p(Rail, -3.2, 7.4, -18., 1.), et(3.8, 2.6, 1.6), bl(0.7, 1.6, 0.7, 3.2)],
            sols: vec![vec![p(Entonnoir, 2.65, 4.2, 0., 1.), p(Rail, -0.75, 6.15, -4., 1.)], vec![p(Rail, -0.85, 5.8, 11., 1.)]], ..d() },
        /* ── L'atelier : trois ou quatre ── */
        Niveau { nom: "Le moulin", lieu: Lieu::Atelier, depart: [0., 9.], but: [-4., 0.3], large: 0.8, cloche: Some([-2.2, 3.4]), stock: vec![(Moulin, 1), (Rail, 2)], peu: 2, fixes: vec![bl(0., 2., 1., 4.)],
            sols: vec![vec![p(Moulin, 0.15, 6.45, 0., 1.), p(Rail, -2.05, 2.35, 35., 1.)], vec![p(Moulin, 2.1, 3.6, 41., 1.), p(Rail, 2., 5.5, 29., 1.), p(Rail, 1.15, 5.2, 34., 1.)]], ..d() },
        Niveau { nom: "Ça monte", lieu: Lieu::Atelier, depart: [-3.6, 8.8], but: [3.5, 3.9], large: 0.9, cloche: Some([0.6, 5.6]), stock: vec![(Tapis, 2), (Rail, 1)], peu: 2, fixes: vec![et(3.5, 3.8, 2.4)],
            sols: vec![vec![p(Tapis, -2.75, 4.75, 15., 1.), p(Tapis, 0.8, 4.55, 26., 1.)], vec![p(Tapis, -3.1, 7.7, 18., 1.), p(Tapis, 0.7, 4.85, 9., 1.)]], ..d() },
        Niveau { nom: "Les dominos", lieu: Lieu::Atelier, depart: [-4.4, 8.8], but: [3.4, 0.3], large: 0.9, cloche: Some([2.6, 3.6]), stock: vec![(Dominos, 1), (Coude, 1), (Rail, 1)], peu: 2, fixes: vec![et(1.25, 4.51, 1.2)], attente: vec![[0.95, 4.88]],
            sols: vec![vec![p(Coude, -3.8, 6.05, 17., 1.), p(Dominos, -1.4, 4.6, 0., 1.)], vec![p(Dominos, -1.2, 4.1, 0., 1.), p(Rail, -3.45, 6.3, -18., 1.)]], ..d() },
        Niveau { nom: "Porte fermée", lieu: Lieu::Atelier, depart: [-4.4, 8.9], but: [3., 0.3], large: 0.9, cloche: Some([2.1, 2.]), stock: vec![(Rail, 2), (Coude, 1)], peu: 2, fixes: vec![p(Bouton, -1.2, 5.6, 0., 1.), Pose { h: 2.2, ..p(Porte, 1.2, 1.9, 0., 1.) }, bl(1.2, 5.2, 0.6, 4.2)],
            sols: vec![vec![p(Rail, -4.05, 7.75, -14., 1.), p(Rail, -0.45, 2.8, -38., 1.)], vec![p(Coude, -3.7, 5.5, 37., 1.), p(Rail, -0.6, 2.95, -39., 1.), p(Rail, 2., 8.05, 11., 1.)]], ..d() },
        Niveau { nom: "Haute voltige", lieu: Lieu::Atelier, depart: [4.4, 9.], but: [-2.2, 5.2], large: 0.55, cloche: Some([0.6, 7.4]), stock: vec![(Cuillere, 1), (Entonnoir, 1), (Rail, 2)], peu: 3, fixes: vec![et(-2.2, 5.1, 2.)],
            sols: vec![vec![p(Rail, 3.65, 5.7, 7., 1.), p(Cuillere, 0., 5.05, 4., -1.), p(Entonnoir, -3.6, 8.3, 0., 1.)], vec![p(Cuillere, 0.6, 6.25, -5., 1.), p(Entonnoir, 0.2, 4.2, 0., 1.), p(Rail, 3.4, 8.05, 18., 1.)]], ..d() },
        Niveau { nom: "Grand chantier", lieu: Lieu::Atelier, depart: [4.4, 9.], but: [-4.2, 5.], large: 0.7, cloche: Some([0., 6.6]), stock: vec![(Tapis, 1), (Aimant, 1), (Rail, 1), (Coude, 1)], peu: 3, fixes: vec![et(-4.2, 4.9, 1.9)], bille: Matiere::Acier,
            sols: vec![vec![p(Coude, 1.25, 4.8, 48., -1.), p(Tapis, -1.3, 6.35, -24., -1.), p(Rail, 3.1, 8.05, 15., 1.)]], ..d() },
        /* ── Le jardin : de quatre à six ── */
        Niveau { nom: "Le serpent", lieu: Lieu::Jardin, depart: [-4.4, 9.1], but: [0.2, 0.3], large: 0.9, cloche: Some([4., 3.8]), stock: vec![(Rail, 2), (Coude, 1), (Livre, 1)], peu: 3, fixes: vec![et(-1.4, 6.3, 8.2), et(1.4, 3.3, 8.2)],
            sols: vec![vec![p(Rail, -4., 7.6, -37., 1.), p(Rail, -2.9, 2.5, -5., 1.)], vec![p(Rail, -3.35, 7.15, -30., 1.), p(Livre, -4.3, 1.9, 18., 1.), p(Rail, -2.25, 2.15, -25., 1.)]], ..d() },
        Niveau { nom: "La cascade", lieu: Lieu::Jardin, depart: [0., 9.2], but: [0., 0.3], large: 0.9, cloche: Some([-3.5, 5.1]), stock: vec![(Rail, 2), (Coude, 2), (Tube, 1)], peu: 4, fixes: vec![et(0., 7., 7.), et(-3.2, 4.6, 4.6), et(3.2, 4.6, 4.6), et(0., 2.4, 7.)],
            sols: vec![vec![p(Tube, 0.75, 6.3, 2., 1.), p(Coude, -0.3, 8.05, -9., -1.), p(Rail, 3.35, 1.45, 7., 1.), p(Rail, 2.8, 1.5, 9., 1.)], vec![p(Tube, -0.15, 6.45, 0., 1.), p(Rail, -0.75, 7.95, 16., 1.), p(Coude, 3.45, 1.95, -18., -1.), p(Coude, 4.9, 1.55, -41., 1.), p(Rail, 2.5, 1.2, -9., 1.)]], ..d() },
        Niveau { nom: "Demi-tour", lieu: Lieu::Jardin, depart: [-4.4, 9.1], but: [-4.2, 3.2], large: 0.9, cloche: Some([3.1, 7.1]), stock: vec![(Rail, 2), (Coude, 1), (Ressort, 1), (Ventilo, 1)], peu: 4, fixes: vec![et(-1.4, 6.5, 8.2), et(-4.2, 3.1, 2.2), bl(1.2, 1.2, 0.7, 2.4), bl(0., 6.74, 0.3, 0.3)],
            sols: vec![vec![p(Rail, -3.2, 8.4, -5., 1.), p(Rail, -0.1, 7.7, -15., 1.), p(Ventilo, 3.95, 1.65, 108., 1.), p(Ressort, -0.2, 2.05, 14., 1.)], vec![p(Coude, -3.65, 7.8, 14., 1.), p(Rail, -1.6, 6.9, -4., 1.), p(Rail, 4.35, 3.7, 58., 1.), p(Ressort, 2.5, 1.65, 8., 1.), p(Ventilo, -2.25, 4.05, 108., 1.)]], ..d() },
        Niveau { nom: "Le grand saut", lieu: Lieu::Jardin, depart: [4.4, 9.1], but: [4.1, 4.4], large: 0.9, cloche: Some([-1.4, 3.9]), stock: vec![(Rail, 2), (Coude, 1), (Tremplin, 1), (Ressort, 1)], peu: 5, fixes: vec![et(1.4, 6.9, 8.2), et(-2.6, 3.4, 5.8), et(4.1, 4.3, 2.2), bl(-0.5, 7.14, 0.3, 0.3), bl(-2.6, 3.64, 0.3, 0.3)],
            sols: vec![vec![p(Tremplin, 3.6, 7.6, 26., 1.), p(Rail, 1.35, 7.2, -7., 1.), p(Coude, -4.15, 6.85, -23., 1.), p(Ressort, 1.15, 2.65, -26., 1.), p(Rail, 3.2, 3.15, 30., 1.)], vec![p(Tremplin, 4.1, 8.1, 32., 1.), p(Rail, 1.25, 7.25, -2., 1.), p(Rail, -4., 2.75, -7., 1.), p(Coude, -3.2, 5.95, -7., 1.), p(Ressort, 1.65, 2.9, 0., 1.)]], ..d() },
        Niveau { nom: "Par-dessus le mur", lieu: Lieu::Jardin, depart: [-4.4, 9.1], but: [2.6, 0.3], large: 0.9, cloche: Some([1.2, 4.8]), stock: vec![(Rail, 2), (Coude, 1), (Ressort, 1), (Tambour, 1)], peu: 5, fixes: vec![et(-1.4, 6.6, 8.2), et(2.2, 3.8, 6.6), bl(-0.6, 1.1, 0.7, 2.2), bl(0.5, 6.84, 0.3, 0.3), bl(3., 4.04, 0.3, 0.3)],
            sols: vec![vec![p(Ressort, -4.7, 8., -45., 1.), p(Tambour, 4.05, 4.5, -9., 1.), p(Rail, 3.85, 5.15, -3., 1.), p(Coude, -1.4, 3.65, 6., 1.), p(Rail, -0.15, 2.4, -1., 1.)], vec![p(Ressort, -3.2, 8.95, -3., 1.), p(Coude, -3.6, 7.85, 31., 1.), p(Rail, -0.6, 7.05, 6., 1.), p(Rail, 3.5, 6.1, 61., 1.), p(Tambour, -3., 1.9, -36., 1.)]], ..d() },
        Niveau { nom: "La grande boucle", lieu: Lieu::Jardin, depart: [-4.6, 9.2], but: [1.2, 0.3], large: 0.9, cloche: Some([0.1, 3.]), stock: vec![(Rail, 2), (Coude, 2), (Livre, 1), (Tapis, 1)], peu: 6, fixes: vec![et(-1.4, 7.5, 8.2), et(1.4, 5., 8.2), et(-1.4, 2.5, 8.2), bl(-0.5, 7.74, 0.3, 0.3), bl(0.5, 5.24, 0.3, 0.3), bl(-0.5, 2.74, 0.3, 0.3)],
            sols: vec![vec![p(Rail, -4.05, 8.35, -11., 1.), p(Rail, -1.65, 7.8, 5., 1.), p(Tapis, 2.85, 6.4, 10., -1.), p(Livre, -4.05, 2.8, -1., 1.), p(Coude, -2.6, 4.45, 20., 1.), p(Coude, 3.3, 1.95, -14., -1.)], vec![p(Tapis, -3.5, 8.45, 13., 1.), p(Rail, -2.15, 7.7, -4., 1.), p(Livre, 3.7, 6.15, 3., 1.), p(Rail, 2.9, 6.65, 26., 1.), p(Coude, -2.8, 4.7, -5., 1.), p(Coude, 3.15, 2.4, 8., -1.)]], ..d() },
    ]
}
