//! Les nombres du jeu, lus une fois dans `tables.json` : amis, pouvoirs, Ronchons, objets, étapes. Les mots sont dans la page (`games/ouste/textes.js`), aux mêmes noms.
use serde::Deserialize; use std::sync::LazyLock;
pub type Id = &'static str;
#[derive(Deserialize, Debug)] #[serde(bound(deserialize = "'de: 'static"))] pub struct Heros { pub id: Id, pub espece: Id, pub coul: Id, pub genre: Id, pub pv: f64, pub force: f64, pub vit: f64, pub base: Id, pub ultime: Id, pub apprend: Vec<Id> }
/// cout : étoiles ; vise : « un », « tous », « hasard » (les Ronchons), « moi », « ami » (le plus triste), « amis » ; k : force ; coups : anneaux à la suite ; soin et bulle : pour les amis ; met : états posés, en tours ; scene : la mise en scène, dans gestes.rs
#[derive(Deserialize, Debug)] #[serde(bound(deserialize = "'de: 'static"))] #[serde(default)] #[derive(Default)] pub struct Geste { pub id: Id, pub genre: Id, pub cout: f64, pub vise: Id, pub k: f64, pub coups: Option<usize>, pub met: Vec<(Id, i32)>, pub apres: Vec<(Id, i32)>, pub soin: f64, pub bulle: i32, pub bulles: i32, pub lave: u8, pub presse: u8, pub perd: f64, pub hate: f64, pub etoiles: f64, pub charge: f64, pub juste: u8, pub ultime: u8, pub scene: Id, pub objet: Id }
impl Geste { pub fn met(&self, e: &str) -> bool { self.met.iter().any(|m| m.0 == e) } pub fn anneaux(&self) -> usize { self.coups.unwrap_or(1) } }
/// manege : ce qu'il fait, tour après tour ; facon : la mise en scène de son attaque ; change : tous les combien de tours un chef change d'envie
#[derive(Deserialize, Debug)] #[serde(bound(deserialize = "'de: 'static"))] pub struct Ronchon { pub id: Id, pub besoin: Id, pub pv: f64, pub force: f64, pub vit: f64, pub facon: Id, pub manege: Vec<Id>, #[serde(default)] pub change: usize, #[serde(default)] pub besoins: Vec<Id>, #[serde(default)] pub chef: u8 }
/// ce que donnent les objets d'un ami
#[derive(Deserialize, Debug, Clone, Default)] #[serde(default)] pub struct Effets { pub etoile: f64, pub bulle: i32, pub elan: u8, pub garde: i32, pub regen: f64, pub premier: f64, pub juste: f64, pub soin: f64, pub ultime: f64, pub esquive: u8, pub dur: f64, pub rejoue: f64, pub large: f64 }
#[derive(Deserialize, Debug)] #[serde(bound(deserialize = "'de: 'static"))] pub struct Objet { pub id: Id, pub genre: Id, #[serde(default)] pub pour: Option<Id>, pub rang: i32, #[serde(default)] pub force: f64, #[serde(default)] pub sourire: f64, #[serde(default)] pub vit: f64, #[serde(flatten)] pub effets: Effets }
#[derive(Deserialize, Debug, Clone, Default)] #[serde(bound(deserialize = "'de: 'static"))] #[serde(default)] pub struct Offre { pub objet: Option<Id>, pub lecon: u8 }
/// genre : combat, coffre, choix, marchand, chef ; arrive : un ami rejoint l'équipe avant le combat ; avant, apres : qui dit chaque réplique ; b : combien de combats avant celui-ci
#[derive(Deserialize, Debug, Clone, Default)] #[serde(bound(deserialize = "'de: 'static"))] #[serde(default)] pub struct Etape { pub genre: Id, pub qui: Vec<Id>, pub avant: Vec<Id>, pub apres: Vec<Id>, pub arrive: Option<Id>, pub butin: u8, pub fort: u8, pub options: Vec<Offre>, #[serde(skip)] pub c: usize, #[serde(skip)] pub n: usize, #[serde(skip)] pub combat: bool, #[serde(skip)] pub b: usize }
#[derive(Deserialize, Debug)] #[serde(bound(deserialize = "'de: 'static"))] pub struct Pays { pub id: Id, pub etapes: Vec<Etape> }
#[derive(Deserialize, Debug)] #[serde(bound(deserialize = "'de: 'static"))] pub struct Tables { pub etats: Vec<(Id, u8)>, pub heros: Vec<Heros>, pub gestes: Vec<Geste>, pub ronchons: Vec<Ronchon>, pub objets: Vec<Objet>, pub pays: Vec<Pays> }
pub const JSON: &str = include_str!("tables.json");
pub static T: LazyLock<Tables> = LazyLock::new(|| { let mut t: Tables = serde_json::from_str(JSON).expect("tables.json"); let mut b = 0; for (c, p) in t.pays.iter_mut().enumerate() { for (n, e) in p.etapes.iter_mut().enumerate() { e.c = c; e.n = n; e.b = b; e.combat = e.genre == "combat" || e.genre == "chef"; b += e.combat as usize; } } t });
pub const N: usize = 10;
fn cherche<A>(l: &'static [A], id: &str, f: impl Fn(&A) -> Id) -> Option<&'static A> { l.iter().find(|a| f(a) == id) }
pub fn heros(id: &str) -> &'static Heros { cherche(&T.heros, id, |a| a.id).unwrap_or_else(|| panic!("ami {id}")) } pub fn est_heros(id: &str) -> bool { cherche(&T.heros, id, |a| a.id).is_some() }
pub fn geste(id: &str) -> &'static Geste { cherche_geste(id).unwrap_or_else(|| panic!("pouvoir {id}")) } pub fn cherche_geste(id: &str) -> Option<&'static Geste> { cherche(&T.gestes, id, |a| a.id) }
pub fn ronchon(id: &str) -> &'static Ronchon { cherche(&T.ronchons, id, |a| a.id).unwrap_or_else(|| panic!("Ronchon {id}")) }
pub fn objet(id: &str) -> &'static Objet { cherche_objet(id).unwrap_or_else(|| panic!("objet {id}")) } pub fn cherche_objet(id: &str) -> Option<&'static Objet> { cherche(&T.objets, id, |a| a.id) }
pub fn etape(c: usize, n: usize) -> &'static Etape { &T.pays[c].etapes[n] } pub fn plan() -> impl Iterator<Item = &'static Etape> { T.pays.iter().flat_map(|p| p.etapes.iter()) }
/// un état est-il bon pour celui qui le porte ?
pub fn bon(etat: &str) -> bool { T.etats.iter().any(|e| e.0 == etat && e.1 > 0) }
