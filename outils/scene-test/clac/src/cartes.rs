//! Les cartes, les familles et les joueurs à battre : des nombres seulement. Les noms et les phrases sont à la page (`games/clac/cartes.js`), dans le même ordre.
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Role { Attaque, Defense, Soutien, Blocage }
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Pouvoir { Pluie, Epines, Rebond, Soin, Serie, Peau, Chipe, Carapace, Ruse, Gouter, Barrage, Bond, Berce, Vague, Hou, Loin, Glisse, Vies, Calin, Danse, Lait, Sieste, Abri, Trompe }
/// la surprise de chaque table, la même pour les deux camps
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)] pub enum Table { #[default] Rien, Miettes, Noisettes, Manege, Confiture, Glace, Cachette, Dodo, Piment, Filou }
/// deux animaux différents de la même famille donnent un petit bonus à toute l'équipe, quatre un grand : énergie, repos par seconde, vitesse, force
pub const FORET: usize = 0; pub const EAU: usize = 1; pub const FERME: usize = 2; pub const SOLEIL: usize = 3;
pub const BONUS: [[f64; 2]; 4] = [[0.15, 0.38], [0.014, 0.034], [0.16, 0.4], [0.15, 0.38]]; pub const PALIERS: [usize; 2] = [2, 4];
/// pl : place conseillée (0 devant, 1 derrière) ; pv énergie ; f force ; cad : secondes entre deux coups ; n : coups avant le pouvoir (0 : toujours actif) ; k : ses réglages ; tir : ce qu'elle lance, si elle ne va pas au contact
#[derive(Clone, Copy, Debug)] pub struct Carte { pub id: &'static str, pub fam: usize, pub role: Role, pub pl: usize, pub pv: f64, pub f: f64, pub cad: f64, pub n: u32, pub p: Pouvoir, pub k: [f64; 3], pub tir: Option<&'static str> }
#[allow(clippy::too_many_arguments)] const fn c(id: &'static str, fam: usize, role: Role, pl: usize, pv: f64, f: f64, cad: f64, n: u32, p: Pouvoir, k: [f64; 3], tir: Option<&'static str>) -> Carte { Carte { id, fam, role, pl, pv, f, cad, n, p, k, tir } }
/// c : la couleur de son écharpe ; muscle : force de ses cartes ; ruse : 0 joue au hasard, 1 choisit bien ; prix : les deux cartes à gagner chez lui
#[derive(Clone, Copy, Debug)] pub struct Joueur { pub id: &'static str, pub table: Table, pub c: &'static str, pub bete: &'static str, pub lieu: &'static str, pub muscle: f64, pub ruse: f64, pub paquet: [usize; 6], pub prix: [usize; 2] }
#[allow(clippy::too_many_arguments)] const fn j(id: &'static str, table: Table, c: &'static str, bete: &'static str, lieu: &'static str, muscle: f64, ruse: f64, paquet: [usize; 6], prix: [usize; 2]) -> Joueur { Joueur { id, table, c, bete, lieu, muscle, ruse, paquet, prix } }
pub fn carte(id: &str) -> Option<usize> { CARTES.iter().position(|c| c.id == id) }
/// celles que Maître Filou tire au sort
pub const MELANGE: [Table; 6] = [Table::Miettes, Table::Noisettes, Table::Manege, Table::Glace, Table::Dodo, Table::Piment];
/// les 24 cartes, dans l'ordre de l'album
#[rustfmt::skip] pub const CARTES: [Carte; 24] = [
    c("ecureuil", 0, Role::Attaque, 1, 65., 12., 1.25, 3, Pouvoir::Pluie, [1.05, 0., 0.], Some("noisette")),
    c("herisson", 0, Role::Defense, 0, 118., 9., 1.5, 0, Pouvoir::Epines, [0.62, 0., 0.], None),
    c("grenouille", 1, Role::Attaque, 1, 68., 13., 1.2, 3, Pouvoir::Rebond, [1.15, 3., 0.], Some("bulle")),
    c("canard", 1, Role::Soutien, 1, 70., 11., 1.3, 2, Pouvoir::Soin, [36., 0., 0.], Some("bulle")),
    c("lapin", 2, Role::Attaque, 0, 88., 11.5, 1.15, 3, Pouvoir::Serie, [1., 3., 0.], None),
    c("singe", 3, Role::Blocage, 1, 70., 13., 1.3, 3, Pouvoir::Peau, [1.3, 1.4, 0.], Some("banane")),
    c("souris", 2, Role::Blocage, 1, 58., 11., 1.05, 3, Pouvoir::Chipe, [0.2, 0., 0.], Some("miette")),
    c("tortue", 1, Role::Defense, 0, 130., 9., 1.6, 2, Pouvoir::Carapace, [42., 0., 0.], None),
    c("renard", 0, Role::Attaque, 0, 84., 14., 1.2, 2, Pouvoir::Ruse, [1.7, 0., 0.], None),
    c("cochon", 2, Role::Defense, 0, 124., 11., 1.45, 3, Pouvoir::Gouter, [44., 0., 0.], None),
    c("castor", 1, Role::Defense, 0, 108., 10., 1.45, 3, Pouvoir::Barrage, [26., 0., 0.], None),
    c("kangourou", 3, Role::Attaque, 0, 96., 14., 1.3, 3, Pouvoir::Bond, [2.9, 0., 0.], None),
    c("mouton", 2, Role::Blocage, 0, 112., 9., 1.4, 3, Pouvoir::Berce, [2.3, 0., 0.], None),
    c("loutre", 1, Role::Attaque, 1, 72., 13.5, 1.25, 3, Pouvoir::Vague, [1.75, 0., 0.], Some("bulle")),
    c("hibou", 0, Role::Blocage, 1, 66., 13., 1.35, 3, Pouvoir::Hou, [2.7, 0., 0.], Some("plume")),
    c("girafe", 3, Role::Attaque, 1, 78., 15., 1.3, 0, Pouvoir::Loin, [0., 0., 0.], Some("feuille")),
    c("pingouin", 1, Role::Blocage, 0, 108., 11.5, 1.3, 3, Pouvoir::Glisse, [0.95, 0.4, 3.], None),
    c("chat", 2, Role::Attaque, 1, 66., 14., 1.15, 0, Pouvoir::Vies, [0.55, 0., 0.], Some("pelote")),
    c("ours", 0, Role::Defense, 0, 132., 12., 1.6, 3, Pouvoir::Calin, [1.8, 1.4, 0.], None),
    c("flamant", 3, Role::Soutien, 1, 72., 12.5, 1.25, 3, Pouvoir::Danse, [0.45, 4.5, 0.], Some("plume")),
    c("vache", 2, Role::Soutien, 0, 128., 10., 1.55, 3, Pouvoir::Lait, [21., 0., 0.], None),
    c("panda", 3, Role::Attaque, 0, 100., 12., 1.25, 3, Pouvoir::Sieste, [0.38, 14., 0.], None),
    c("cerf", 0, Role::Soutien, 0, 108., 11., 1.4, 3, Pouvoir::Abri, [17., 0., 0.], None),
    c("elephant", 3, Role::Blocage, 0, 136., 11., 1.7, 3, Pouvoir::Trompe, [1.1, 0.7, 0.], None),
];
pub const DEPART: [usize; 6] = [1, 4, 2, 0, 3, 5];
/// les neuf joueurs à battre, du plus facile au plus coriace
#[rustfmt::skip] pub const JOUEURS: [Joueur; 9] = [
    j("biscotte", Table::Miettes, "#ff6f8f", "souris", "pre", 0.76, 0., [6, 4, 3, 1, 7, 0], [6, 7]),
    j("cacahuete", Table::Noisettes, "#f2a02a", "tamia", "pre", 0.83, 0.3, [0, 8, 1, 9, 5, 4], [8, 9]),
    j("nougat", Table::Manege, "#5a8be8", "lapin", "fete", 0.87, 0.5, [11, 10, 3, 2, 5, 7], [10, 11]),
    j("tartine", Table::Confiture, "#2fb3a0", "cochon", "fete", 0.88, 0.6, [12, 9, 13, 4, 6, 3], [12, 13]),
    j("flocon", Table::Glace, "#4f9fe8", "neige", "neige", 0.9, 0.75, [14, 15, 8, 1, 0, 11], [14, 15]),
    j("reglisse", Table::Cachette, "#e8503c", "raton", "neige", 0.92, 0.85, [16, 17, 13, 10, 6, 12], [16, 17]),
    j("roupille", Table::Dodo, "#9a6fe0", "koala", "nuit", 0.94, 0.92, [18, 19, 14, 8, 11, 15], [18, 19]),
    j("paprika", Table::Piment, "#34b3c8", "roux", "nuit", 0.95, 1., [20, 21, 9, 17, 19, 12], [20, 21]),
    j("filou", Table::Filou, "#e8b52e", "renard", "nuit", 0.95, 1., [22, 23, 18, 14, 8, 15], [22, 23]),
];
