//! Les commandes : de plus en plus longues, pressées et absurdes. Rien ne s'affiche ici.
use vivant::{De, borne};
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Sorte { Sale, Sucre, Fou } use Sorte::*;
/// ce qu'on peut lancer sur un plat : nom dans le relevé, sorte, couleur de ses éclats. Une garniture s'ajoute ici, avec sa forme dans le relevé et sa vignette dans games/miam/img/garnitures.webp
pub const GARNITURES: [(&str, Sorte, &str); 27] = [("tomate", Sale, "#ff4b2e"), ("champignon", Sale, "#f1dcc0"), ("olive", Sale, "#5d6b2c"), ("basilic", Sale, "#4fb53c"), ("oeuf", Sale, "#ffb300"), ("brocoli", Sale, "#4fae46"), ("crevette", Sale, "#ff9a7a"), ("piment", Sale, "#ff3322"), ("fraise", Sucre, "#ff3b4e"), ("banane", Sucre, "#ffe58a"), ("kiwi", Sucre, "#8fd63e"), ("myrtille", Sucre, "#5a6bff"), ("cerise", Sucre, "#ff2348"), ("chamallow", Sucre, "#ffc3dd"), ("glace", Sucre, "#a8f0d0"), ("donut", Fou, "#ff8ac9"), ("canard", Fou, "#ffd21f"), ("chaussette", Fou, "#ff5a5a"), ("cactus", Fou, "#58c46a"), ("etoile", Fou, "#fff08a"), ("bougie", Fou, "#ffae3d"), ("de", Fou, "#ffffff"), ("planete", Fou, "#c79bff"), ("couronne", Fou, "#ffd64a"), ("poisson", Fou, "#5fd0e8"), ("ampoule", Fou, "#fff4a0"), ("fleur", Fou, "#ff9ad5")];
pub fn garniture(nom: &str) -> usize { GARNITURES.iter().position(|g| g.0 == nom).unwrap_or_else(|| panic!("garniture {nom} inconnue")) }
/// les gestes, dans l'ordre où la page les connaît
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Geste { Pate, Sauce, Roule, Saute(usize), Garnit, Fromage, Sucre, Creme, Four, Coupe(usize), Sert }
impl Geste {
    pub fn rang(self) -> usize { match self { Geste::Pate => 0, Geste::Sauce => 1, Geste::Roule => 2, Geste::Saute(_) => 3, Geste::Garnit => 4, Geste::Fromage | Geste::Sucre => 5, Geste::Creme => 6, Geste::Four => 7, Geste::Coupe(_) => 8, Geste::Sert => 9 } }
    fn duree(self) -> f64 { match self { Geste::Pate | Geste::Fromage | Geste::Sucre => 4., Geste::Saute(n) => 5. * n as f64, Geste::Sauce => 3.6, Geste::Garnit => 2.5, Geste::Creme => 3.5, Geste::Four => 7.5, Geste::Coupe(_) => 3., Geste::Roule => 4.5, Geste::Sert => 2. } }
}
#[derive(Clone, Debug, Default)] pub struct Recette { pub pizza: bool, /// garniture, nombre
    pub liste: Vec<(usize, usize)>, pub sauce: Option<&'static str>, pub creme: bool, pub sucre: bool, pub double: bool, pub bols: Vec<usize>, pub pas: Vec<Geste>, pub temps: f64 }
pub const TOMATE: &str = "#d3260c"; const CREPE: [&str; 5] = ["#4a1f0e", "#d4142e", "#c9701a", "#3d2a9c", "#5f9c1f"]; const FOLLES: [&str; 5] = ["#ff5fa8", "#2f7fe0", "#58b530", "#4a1f0e", "#8a4be0"];
pub fn tire<T: Copy>(d: &mut De, l: &[T]) -> T { l[((d.un() * l.len() as f64) as usize).min(l.len() - 1)] }
pub fn melange<T>(d: &mut De, l: &mut [T]) { for i in (1..l.len()).rev() { l.swap(i, ((d.un() * (i + 1) as f64) as usize).min(i)); } }
fn par(s: Sorte) -> Vec<usize> { (0..GARNITURES.len()).filter(|i| GARNITURES[*i].1 == s).collect() }
/// `n` : numéro du plat dans la partie
pub fn recette(n: usize, d: &mut De) -> Recette {
    let g = garniture; let mut c = match n { 0 => Recette { liste: vec![(g("fraise"), 3)], ..Default::default() }, 1 => Recette { pizza: true, liste: vec![(g("tomate"), 3), (g("champignon"), 2)], ..Default::default() }, 2 => Recette { liste: vec![(g("banane"), 3), (g("cerise"), 1)], sauce: Some(CREPE[0]), creme: true, ..Default::default() }, 3 => Recette { pizza: true, liste: vec![(g("canard"), 1), (g("olive"), 3)], ..Default::default() }, _ => hasard(n, d) };
    if c.pizza && c.sauce.is_none() { c.sauce = Some(TOMATE); } let lance = c.pizza && n > 3 && d.un() < 0.5; let coupe = if c.pizza && n > 2 && d.un() < 0.6 { 1 + (d.un() * 2.4) as usize } else { 0 };
    let leurres = if n < 2 { 0 } else if n < 5 { 1 } else { 2 }; let mut bols: Vec<usize> = c.liste.iter().map(|q| q.0).collect(); let mut autres = par(if c.pizza { Sale } else { Sucre }); if n > 3 { autres.extend(par(Fou)); } autres.retain(|k| !bols.contains(k)); melange(d, &mut autres); let place = 5 - bols.len(); bols.extend(autres.into_iter().take(leurres.min(place))); melange(d, &mut bols); c.bols = bols;
    // l'enchaînement des gestes
    c.pas = if c.pizza { let mut l = vec![if lance { Geste::Saute(1) } else { Geste::Roule }, Geste::Sauce, Geste::Fromage, Geste::Garnit, Geste::Four]; if coupe > 0 { l.push(Geste::Coupe(coupe)); } l } else { let mut l = vec![Geste::Pate, Geste::Saute(if c.double { 2 } else { 1 })]; if c.sauce.is_some() { l.push(Geste::Sauce); } if c.sucre { l.push(Geste::Sucre); } l.push(Geste::Garnit); if c.creme { l.push(Geste::Creme); } l }; c.pas.push(Geste::Sert);
    let t = 3. + c.pas.iter().map(|g| g.duree()).sum::<f64>() + c.liste.iter().map(|q| q.1 as f64 * 0.75).sum::<f64>(); c.temps = t * (1.75 * libm::pow(0.957, n as f64)).max(0.52); c
}
fn hasard(n: usize, d: &mut De) -> Recette {
    let pizza = d.un() < if n % 2 == 1 { 0.75 } else { 0.3 }; let folie = borne((n as f64 - 2.) * 0.13, 0., 0.85); let sortes = if n < 7 { 2 } else if d.un() < 0.5 { 3 } else if n > 10 { 4 } else { 2 }; let mut liste: Vec<(usize, usize)> = vec![];
    for i in 0..sortes { let fou = i == 0 && n % 2 == 1 || d.un() < folie; let envers = n > 5 && d.un() < 0.25; let l = par(if fou { Fou } else if pizza != envers { Sale } else { Sucre }); let k = loop { let k = tire(d, &l); if !liste.iter().any(|q| q.0 == k) { break k; } }; let q = if fou { tire(d, &[1, 1, 2]) } else { tire(d, &[2, 3, 3, 4]) }; liste.push((k, q)); }
    let sauce = if pizza { Some(if d.un() < folie * 0.6 { tire(d, &FOLLES) } else { TOMATE }) } else if d.un() < 0.65 { Some(tire(d, &CREPE)) } else { None }; Recette { pizza, liste, sauce, creme: d.un() < 0.45, sucre: d.un() < 0.35, double: n > 5 && d.un() < 0.4, ..Default::default() }
}
#[cfg(test)] mod essais { use super::*;
    #[test] fn mille_commandes_tiennent_debout() { let mut d = De::nouveau(3); for n in 0..1000 { let c = recette(n % 40, &mut d); assert!((1..=5).contains(&c.bols.len())); assert!(c.liste.iter().all(|q| c.bols.contains(&q.0) && q.1 > 0)); for (i, a) in c.bols.iter().enumerate() { assert!(!c.bols[i + 1..].contains(a)); } assert!(c.temps > 8. && c.temps < 80., "{}", c.temps); assert_eq!(*c.pas.last().unwrap(), Geste::Sert); assert!(!c.pizza || c.sauce.is_some()); } }
}
