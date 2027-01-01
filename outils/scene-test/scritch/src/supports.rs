//! Les six supports : leur façon de boire et de laisser couler, leur forme. Leur dessin est dans `encre.wgsl` (`support`), leur corps dans le relevé.
/// `couvre` : part opaque minimale des couleurs (on voit clair sur du sombre) ; `boire` : l'eau s'étale ; `coule` : pente ressentie ; `buvard` : l'encre des feutres file dans les fibres ; `ep` : épaisseur
#[derive(Clone, Copy, Debug)] pub struct Support { pub id: &'static str, pub nom: &'static str, pub heure: usize, pub air: &'static str, pub couvre: f64, pub boire: f64, pub coule: f64, pub buvard: f64, pub relief: f64, pub mat: f64, pub pente: f64, pub ep: f64, pub seche: f64, pub bruit: f64, pub vitre: bool, pub galet: bool, /// largeur de son cadre de bois
    pub cadre: f64 }
const S: Support = Support { id: "", nom: "", heure: 0, air: "atelier", couvre: 0., boire: 1., coule: 0., buvard: 0., relief: 1., mat: 0.9, pente: 0., ep: 0.1, seche: 0.0022, bruit: 1., vitre: false, galet: false, cadre: 0. };
pub const SUPPORTS: [Support; 6] = [
    Support { id: "papier", nom: "Papier", buvard: 0.16, mat: 0.92, ep: 0.035, ..S },
    Support { id: "carton", nom: "Carton", heure: 1, couvre: 0.42, boire: 0.5, buvard: 0.5, relief: 0.7, mat: 0.95, ep: 0.2, seche: 0.006, bruit: 0.8, ..S },
    Support { id: "toile", nom: "Toile", air: "chevalet", couvre: 0.1, boire: 0.35, coule: 0.75, buvard: 0.12, relief: 1.25, mat: 0.88, pente: 0.11, ep: 0.3, bruit: 1.25, ..S },
    Support { id: "tableau", nom: "Tableau noir", heure: 1, air: "chevalet", couvre: 0.86, boire: 0., coule: 0.9, buvard: 0.03, relief: 0.35, mat: 0.82, pente: 0.11, ep: 0.16, seche: 0.007, bruit: 1.1, cadre: 0.27, ..S },
    Support { id: "vitre", nom: "Vitre embuée", heure: 2, air: "pluie", vitre: true, couvre: 0.8, boire: 0., coule: 1.1, relief: 0., mat: 0.3, pente: 0.11, ep: 0.16, seche: 0.004, bruit: 0.7, cadre: 0.3, ..S },
    Support { id: "galet", nom: "Galet", air: "pluie", galet: true, couvre: 0.5, boire: 0.25, buvard: 0.05, relief: 0.45, mat: 0.74, ep: 0.9, seche: 0.005, ..S },
];
/// l'œil corrige la teinte de la lampe : le blanc du papier reste blanc
pub const ADAPTE: [[f64; 3]; 3] = [[0.99, 1., 1.05], [0.94, 1.02, 1.17], [0.95, 1.01, 1.14]];
impl Support {
    pub fn dims(&self, debout: bool) -> [f64; 2] { match (self.galet, debout) { (true, true) => [6., 6.7], (true, false) => [8.7, 6.3], (false, true) => [6.1, 7.4], (false, false) => [8.8, 6.6] } }
    /// la hauteur de la surface en un point de la feuille
    pub fn surface(&self, x: f64, z: f64, [l, h]: [f64; 2]) -> f64 { if self.galet { self.ep * 0.45 + bombe(x, z, l, h) * self.ep * 0.55 } else { self.ep } }
}
/// le galet : un dessus bombé, un contour irrégulier
pub fn contour(a: f64) -> f64 { 1. + 0.035 * libm::sin(a * 2. + 0.7) + 0.03 * libm::sin(a * 3. + 2.1) + 0.012 * libm::sin(a * 5.) }
pub fn bombe(x: f64, z: f64, l: f64, h: f64) -> f64 { let a = libm::atan2(z / h, x / l); let r = libm::hypot(x / l, z / h) * 2. / (0.99 * contour(a)); if r >= 1. { 0. } else { (1. - libm::pow(r, 3.4)).sqrt() } }
