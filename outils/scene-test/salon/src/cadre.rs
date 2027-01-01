//! Ce que tous les jeux partagent autour de la partie : commandes, fiches qu'on parcourt à la télécommande, tableau de bord, records, pause.
use crate::son::Son; use scene_paf::{scene::{Etat, Scene}, table::Regles}; use serde::Serialize; use std::collections::BTreeMap;

/// Ce qu'on peut presser. A : l'action principale (clic de la télécommande) ; B : la seconde (lecture/pause sur la télécommande, en partie) ; X, Y, L, R : manette seulement
#[derive(Clone, Copy, PartialEq, Eq, Debug)] #[repr(u32)] pub enum Touche { Gauche, Droite, Haut, Bas, A, B, X, Y, L, R, Pause, Retour }
impl Touche { pub fn lire(n: u32) -> Option<Touche> { use Touche::*; [Gauche, Droite, Haut, Bas, A, B, X, Y, L, R, Pause, Retour].get(n as usize).copied() } }
/// `manche` : de −1 à 1, y vers le bas ; `tenues` : un bit par `Touche`
#[derive(Clone, Copy, Default, Debug)] pub struct Commandes { pub manche: (f64, f64), pub tenues: u32, neuves: u32, attendre: u32 }
impl Commandes {
    pub fn tient(&self, t: Touche) -> bool { self.tenues & !self.attendre & 1 << t as u32 != 0 }
    /// pressée depuis la dernière image
    pub fn neuve(&self, t: Touche) -> bool { self.neuves & 1 << t as u32 != 0 }
    /// croix ou manche, doucement : (x, y) de −1 à 1
    pub fn pousse(&self) -> (f64, f64) { let d = |a, b| self.tient(a) as i32 as f64 - self.tient(b) as i32 as f64; let (x, y) = (d(Touche::Droite, Touche::Gauche), d(Touche::Bas, Touche::Haut)); if x != 0. || y != 0. { let l = x.hypot(y); (x / l, y / l) } else { self.manche } }
    /// les mêmes en huit directions : gauche, droite, haut, bas
    pub fn sens(&self) -> [bool; 4] { let (x, y) = self.pousse(); let l = x.hypot(y); if l < 0.4 { return [false; 4]; } let k = l * 0.383; [x < -k, x > k, y < -k, y > k] }
}
#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize)] #[serde(rename_all = "lowercase")] pub enum Phase { Accueil, Jeu, Pause, Fin, /// une fiche que le jeu ouvre au milieu d'une partie (un cadeau, une carte) : il continue de vivre derrière, et répond lui-même à ses boutons
    Choix }
#[derive(Clone, PartialEq, Debug, Serialize)] pub struct Bouton { pub id: String, pub texte: String, pub principal: bool, /// un réglage : l'un d'eux est choisi
    pub choix: bool, pub choisi: bool, /// étoiles gagnées, une par bit, sur trois
    #[serde(skip_serializing_if = "Option::is_none")] pub etoiles: Option<u32>, #[serde(skip_serializing_if = "String::is_empty")] pub icone: String,
    /// une image de `games/`, posée au-dessus du texte ; « bim/img/tetes.webp#3/5/2 » : la case 3 d'une planche de 5 colonnes et 2 rangées
    #[serde(skip_serializing_if = "String::is_empty")] pub image: String, /// une seconde ligne, plus petite
    #[serde(skip_serializing_if = "String::is_empty")] pub sous: String, #[serde(skip_serializing_if = "String::is_empty")] pub couleur: String, /// pas encore gagné : on le voit, on ne peut pas s'y poser
    #[serde(skip_serializing_if = "std::ops::Not::not")] pub ferme: bool }
impl Bouton { pub fn image(mut self, i: &str) -> Bouton { self.image = i.into(); self } pub fn sous(mut self, t: &str) -> Bouton { self.sous = t.into(); self } pub fn couleur(mut self, c: &str) -> Bouton { self.couleur = c.into(); self } pub fn etoiles(mut self, bits: u32) -> Bouton { self.etoiles = Some(bits); self } pub fn ferme(mut self, oui: bool) -> Bouton { self.ferme = oui; self } }
pub fn bouton(id: &str, texte: &str) -> Bouton { Bouton { id: id.into(), texte: texte.into(), principal: false, choix: false, choisi: false, etoiles: None, icone: String::new(), image: String::new(), sous: String::new(), couleur: String::new(), ferme: false } }
/// une pastille de couleur à choisir
pub fn pastille(id: String, couleur: &str, choisi: bool) -> Bouton { option(id, "", choisi).couleur(couleur) }
pub fn principal(id: &str, texte: &str) -> Bouton { Bouton { principal: true, ..bouton(id, texte) } }
pub fn option(id: String, texte: &str, choisi: bool) -> Bouton { Bouton { choix: true, choisi, ..bouton(&id, texte) } }
pub fn quitter() -> Bouton { bouton("quitter", "La Récré") }
#[derive(Clone, PartialEq, Debug, Default, Serialize)] pub struct Fiche { pub titre: String, pub lignes: Vec<String>, /// le geste (« croix », « a », « b »…, l'application dessine celui de la télécommande ou de la manette), puis ce qu'il fait
    pub gestes: Vec<(String, String)>, /// réussi ou non, et quoi
    pub bilan: Vec<(bool, String)>, /// des images en rangée : plats servis, mondes coloriés
    #[serde(skip_serializing_if = "Vec::is_empty")] pub images: Vec<String>, pub record: String, pub rangs: Vec<Vec<Bouton>>, pub foyer: (usize, usize) }
#[derive(Clone, PartialEq, Debug, Serialize)] pub struct Capsule { /// « gauche », « centre » ou « droite »
    pub place: &'static str, pub icone: &'static str, pub texte: String, /// combien d'icônes pleines, sur combien
    #[serde(skip_serializing_if = "Option::is_none")] pub sur: Option<(u32, u32)>, /// une barre qui se remplit, de 0 à 1
    #[serde(skip_serializing_if = "Option::is_none")] pub part: Option<f64>, #[serde(skip_serializing_if = "String::is_empty")] pub sous: String, /// la couleur de l'icône et de la barre, si ce n'est pas la leur
    #[serde(skip_serializing_if = "String::is_empty")] pub teinte: String, /// comme `Bouton::image`, à la place de l'icône
    #[serde(skip_serializing_if = "String::is_empty")] pub image: String, /// une rangée de petites images : l'ordre des tours
    #[serde(skip_serializing_if = "Vec::is_empty")] pub images: Vec<String> }
impl Capsule { pub fn image(mut self, i: &str) -> Capsule { self.image = i.into(); self } pub fn teinte(mut self, c: &str) -> Capsule { self.teinte = c.into(); self } pub fn part(mut self, v: f64) -> Capsule { self.part = Some((v.clamp(0., 1.) * 100.).round() / 100.); self } pub fn sous(mut self, t: &str) -> Capsule { self.sous = t.into(); self } }
pub fn capsule(place: &'static str, icone: &'static str, texte: String) -> Capsule { Capsule { place, icone, texte, sur: None, part: None, sous: String::new(), teinte: String::new(), image: String::new(), images: vec![] } }
pub fn jauge(place: &'static str, icone: &'static str, n: u32, sur: u32) -> Capsule { Capsule { place, icone, texte: String::new(), sur: Some((n.min(sur), sur)), part: None, sous: String::new(), teinte: String::new(), image: String::new(), images: vec![] } }
#[derive(Clone, PartialEq, Debug, Serialize)] pub struct Mot { pub texte: String, pub gros: bool, /// change à chaque annonce, même si le texte est le même
    pub rang: u32 }
#[derive(Clone, PartialEq, Debug, Serialize)] pub struct Vue { pub phase: Phase, pub fiche: Option<Fiche>, pub capsules: Vec<Capsule>, pub mot: Option<Mot>, /// une aide, en bas de l'écran
    pub aide: String, pub aide_geste: String, pub envols: Vec<Envol>, /// une couleur qui gagne les bords, et sa force de 0 à 1
    #[serde(skip_serializing_if = "Option::is_none")] pub voile: Option<(&'static str, f64)>, /// la main qui montre, pour les jeux qu'on touche du doigt
    #[serde(skip_serializing_if = "Option::is_none")] pub main: Option<Main>, #[serde(skip_serializing_if = "Vec::is_empty")] pub etiquettes: Vec<Etiquette>, /// l'écran se ferme en rond, le temps de changer de lieu
    pub iris: bool, /// en partie, un clic au bord de la télécommande est une direction, pas l'action
    pub croix: bool, #[serde(skip_serializing_if = "Option::is_none")] pub jauge: Option<Jauge>, #[serde(skip_serializing_if = "Option::is_none")] pub carte: Option<Plan>, /// des contours posés sur l'image : là où un objet irait bien
    #[serde(skip_serializing_if = "Vec::is_empty")] pub contours: Vec<Contour>, /// des objets à prendre, en rangée en bas de l'écran
    #[serde(skip_serializing_if = "Vec::is_empty")] pub etagere: Vec<Objet>, /// un cercle qui se referme : il faut appuyer quand il touche le but
    #[serde(skip_serializing_if = "Option::is_none")] pub anneau: Option<Anneau>, /// quelqu'un parle, en bas de l'écran
    #[serde(skip_serializing_if = "Option::is_none")] pub dialogue: Option<Dialogue> }
/// x et y de 0 à 1 ; `taille` : 1 quand il touche le but
#[derive(Clone, PartialEq, Debug, Serialize)] pub struct Anneau { pub x: f64, pub y: f64, pub taille: f64, pub couleur: &'static str, pub texte: String }
#[derive(Clone, PartialEq, Debug, Serialize)] pub struct Dialogue { pub image: String, pub nom: String, pub texte: String }
/// un objet de l'étagère : son image, s'il est désigné, s'il est dans la main
#[derive(Clone, PartialEq, Debug, Serialize)] pub struct Objet { pub image: String, pub vise: bool, pub pris: bool, /// son prix, en dessous
    #[serde(skip_serializing_if = "String::is_empty")] pub texte: String, #[serde(skip_serializing_if = "std::ops::Not::not")] pub ferme: bool }
pub fn objet(image: String, vise: bool, pris: bool) -> Objet { Objet { image, vise, pris, texte: String::new(), ferme: false } }
/// un contour fermé : x, y, x, y… de 0 à 1
#[derive(Clone, PartialEq, Debug, Serialize)] pub struct Contour { pub points: Vec<f64>, pub couleur: &'static str }
/// une jauge debout près de l'action : la valeur, la zone qui convient et la zone parfaite, de 0 à 1 ; x et y de 0 à 1
#[derive(Clone, Copy, PartialEq, Debug, Serialize)] pub struct Jauge { pub v: f64, pub bien: [f64; 2], pub parfait: [f64; 2], pub x: f64, pub y: f64 }
/// une petite carte, en bas à droite : le tour (x, y, x, y… de 0 à 1) et ce qui y bouge
#[derive(Clone, PartialEq, Debug, Serialize)] pub struct Plan { pub tour: Vec<f64>, pub points: Vec<(f64, f64, &'static str, bool)> }
/// d'une chose à l'autre à la croix ou au manche : un pas, puis une répétition
#[derive(Clone, Copy, Default, Debug)] pub struct Pas { sens: Option<Touche>, encore: f64 }
impl Pas {
    pub fn suivre(&mut self, dt: f64, k: &Commandes) -> Option<Touche> {
        let (x, y) = k.pousse(); let s = if x.hypot(y) < 0.5 { None } else if x.abs() > y.abs() { Some(if x < 0. { Touche::Gauche } else { Touche::Droite }) } else { Some(if y < 0. { Touche::Haut } else { Touche::Bas }) };
        let bref = [Touche::Gauche, Touche::Droite, Touche::Haut, Touche::Bas].into_iter().find(|t| k.neuve(*t)); // pressée et relâchée entre deux images
        if bref.is_some() { self.sens = s; self.encore = 0.42; return bref; } if s != self.sens { self.sens = s; self.encore = 0.42; return s; } s?; self.encore -= dt; if self.encore > 0. { return None; } self.encore = 0.16; s
    }
}
/// x et y de 0 à 1, depuis le haut à gauche ; `tient` : le doigt est posé
#[derive(Clone, Copy, PartialEq, Debug, Serialize)] pub struct Main { pub x: f64, pub y: f64, pub tient: bool }
/// un petit mot qui suit un objet de l'image : x et y de 0 à 1 ; `part` : une barre, de 0 à 1. Le jeu refait la liste à chaque image
#[derive(Clone, PartialEq, Debug, Serialize)] pub struct Etiquette { pub texte: String, pub x: f64, pub y: f64, pub couleur: String, #[serde(skip_serializing_if = "Option::is_none")] pub part: Option<f64>, /// une bulle : une image de `games/` ou une icône, en grand
    #[serde(skip_serializing_if = "String::is_empty")] pub image: String, #[serde(skip_serializing_if = "String::is_empty")] pub icone: String, /// c'est elle qu'on vise
    #[serde(skip_serializing_if = "std::ops::Not::not")] pub vise: bool }
pub fn etiquette(texte: &str, x: f64, y: f64) -> Etiquette { let a = |v: f64| (v * 2000.).round() / 2000.; Etiquette { texte: texte.into(), x: a(x), y: a(y), couleur: String::new(), part: None, image: String::new(), icone: String::new(), vise: false } }
/// Le doigt des jeux tactiles, mené au manche, à la croix ou au pouce. Il part doucement et accélère ; lâché près d'un `aimant`, il s'y pose
#[derive(Clone, Copy, Debug)] pub struct Curseur { pub x: f64, pub y: f64, v: f64 }
impl Default for Curseur { fn default() -> Curseur { Curseur { x: 0.5, y: 0.5, v: 0. } } }
impl Curseur {
    /// `aimants` : (x, y, portée) ; rend vrai s'il a bougé
    pub fn mener(&mut self, dt: f64, k: &Commandes, aspect: f64, aimants: &[(f64, f64, f64)]) -> bool {
        let (ax, ay) = (self.x, self.y); let (x, y) = k.pousse(); let l = x.hypot(y).min(1.);
        for (t, x, y) in [(Touche::Gauche, -1., 0.), (Touche::Droite, 1., 0.), (Touche::Haut, 0., -1.), (Touche::Bas, 0., 1.)] { if k.neuve(t) { self.x += x * 0.006; self.y += y * 0.006 * aspect; } } // un appui bref : un petit pas
        if l > 0.05 { self.v = (self.v + dt * 1.6).min(0.95); let v = (0.16 + self.v) * l * l * dt; self.x += x / l * v; self.y += y / l * v * aspect; } else { self.v = 0.; if let Some(a) = aimants.iter().map(|a| (((a.0 - self.x).hypot((a.1 - self.y) / aspect)), a)).filter(|(d, a)| *d < a.2).min_by(|a, b| a.0.total_cmp(&b.0)) { let f = 1. - (-dt * 12.).exp(); self.x += (a.1.0 - self.x) * f; self.y += (a.1.1 - self.y) * f; } }
        self.x = self.x.clamp(0.01, 0.99); self.y = self.y.clamp(0.02, 0.98); (self.x - ax).abs() + (self.y - ay).abs() > 1e-7
    }
    pub fn montrer(&self, tient: bool) -> Option<Main> { let a = |v: f64| (v * 4000.).round() / 4000.; Some(Main { x: a(self.x), y: a(self.y), tient }) }
    /// de −1 à 1, vers la droite et le haut : ce qu'attendent les jeux (`surImage`, dans commun/rendu/scene.js)
    pub fn image(&self) -> (f64, f64) { (self.x * 2. - 1., 1. - self.y * 2.) }
}
/// un mot qui s'envole là où quelque chose s'est passé : x et y de 0 à 1, depuis le haut à gauche
#[derive(Clone, PartialEq, Debug, Serialize)] pub struct Envol { pub texte: String, pub gros: bool, pub alerte: bool, pub x: f64, pub y: f64, pub rang: u32 }
/// Tout ce qu'un jeu peut faire en dehors de sa partie
pub struct Cadre { pub son: Son, pub vue: Vue, pub best: f64, /// le record d'avant cette partie
    pub avant: f64, nom: &'static str, garde: BTreeMap<String, String>, a_garder: Vec<(String, String)>, mots: u32, reste: f64, fins: Vec<f64>, pub partir: bool, /// là où sont les fichiers du jeu
    pub dossier: String, lieu: String, vers: Option<String> }
pub fn nf(v: f64) -> String { let s = format!("{:.0}", v.abs().round()); let mut o = String::new(); for (i, c) in s.chars().enumerate() { if i > 0 && (s.len() - i) % 3 == 0 { o.push('\u{a0}'); } o.push(c); } if v <= -0.5 { format!("-{o}") } else { o } }
pub fn s(n: f64) -> &'static str { if n > 1. { "s" } else { "" } }
impl Cadre {
    pub fn nouveau(nom: &'static str, son: Son, garde: BTreeMap<String, String>) -> Cadre { let best = garde.get(&format!("{nom}:record")).and_then(|v| v.parse().ok()).filter(|v: &f64| v.is_finite()).unwrap_or(0.); Cadre { son, vue: Vue { phase: Phase::Accueil, fiche: None, capsules: vec![], mot: None, aide: String::new(), aide_geste: String::new(), envols: vec![], voile: None, main: None, etiquettes: vec![], iris: false, croix: false, jauge: None, carte: None, contours: vec![], etagere: vec![], anneau: None, dialogue: None }, best, avant: best, nom, garde, a_garder: vec![], mots: 0, reste: 0., fins: vec![], partir: false, dossier: String::new(), lieu: String::new(), vers: None } }
    /// une valeur gardée, sous la même clé que sur le site
    pub fn lire(&self, cle: &str) -> Option<&str> { self.garde.get(cle).map(|s| s.as_str()) }
    pub fn ecrire(&mut self, cle: &str, v: String) { if self.garde.get(cle) != Some(&v) { self.garde.insert(cle.into(), v.clone()); self.a_garder.push((cle.into(), v)); } }
    /// ce qui est gardé en JSON sous cette clé, ou la valeur de départ
    pub fn relire<T: serde::de::DeserializeOwned + Default>(&self, cle: &str) -> T { self.lire(cle).and_then(|v| serde_json::from_str(v).ok()).unwrap_or_default() }
    /// le lieu déjà ouvert avec le jeu (« vent » pour vent-complet.bin) ; à dire dans `ouvrir`
    pub fn ici(&mut self, lieu: &str) { self.lieu = lieu.into(); }
    /// va dans un autre lieu : l'écran se ferme, le relevé est lu, puis `Jeu::arriver` est appelé. Rien d'autre ne se passe entre-temps. Faux si on y est déjà
    pub fn aller(&mut self, lieu: &str) -> bool { if self.vers.is_none() && self.lieu != lieu { self.vers = Some(lieu.into()); self.vue.iris = true; } self.vers.is_some() }
    pub fn en_route(&self) -> bool { self.vers.is_some() }
    /// garde un record s'il est meilleur ; vrai si c'en est un nouveau
    pub fn record(&mut self, v: f64) -> bool { let v = v.round(); if v <= self.best { return false; } self.best = v; self.ecrire(&format!("{}:record", self.nom), format!("{v:.0}")); true }
    pub fn a_garder(&mut self) -> Vec<(String, String)> { std::mem::take(&mut self.a_garder) }
    pub fn mot(&mut self, t: &str) { self.annoncer(t, false, 1.3); }
    pub fn gros(&mut self, t: &str) { self.annoncer(t, true, 1.6); }
    pub fn annoncer(&mut self, t: &str, gros: bool, dure: f64) { self.mots += 1; self.reste = dure; self.vue.mot = Some(Mot { texte: t.into(), gros, rang: self.mots }); }
    pub fn taire(&mut self) { self.vue.mot = None; self.vue.envols.clear(); self.fins.clear(); self.vue.voile = None; self.vue.etiquettes.clear(); self.vue.main = None; self.vue.carte = None; self.vue.jauge = None; self.vue.contours.clear(); self.vue.etagere.clear(); self.vue.anneau = None; self.vue.dialogue = None; }
    pub fn envol(&mut self, texte: String, x: f64, y: f64, gros: bool, alerte: bool) { self.mots += 1; if self.vue.envols.len() > 11 { self.vue.envols.remove(0); self.fins.remove(0); } self.vue.envols.push(Envol { texte, gros, alerte, x: x.clamp(0.06, 0.94), y: y.clamp(0.1, 0.92), rang: self.mots }); self.fins.push(1.); }
    /// arrondi : la vue ne change que si cela se voit
    pub fn voile(&mut self, couleur: &'static str, force: f64) { let f = (force.clamp(0., 1.) * 20.).round() / 20.; self.vue.voile = (f > 0.).then_some((couleur, f)); }
    pub fn aide(&mut self, geste: &str, t: &str) { if self.vue.aide != t || self.vue.aide_geste != geste { self.vue.aide = t.into(); self.vue.aide_geste = geste.into(); } }
    /// montre une fiche ; le foyer va sur le bouton principal
    pub fn fiche(&mut self, mut f: Fiche) { f.foyer = f.rangs.iter().enumerate().find_map(|(i, r)| r.iter().position(|b| b.principal && !b.ferme).map(|j| (i, j))).unwrap_or((0, 0)); self.vue.fiche = Some(f); }
    /// coche ce réglage parmi ses voisins du même rang ou du même préfixe (« plateau:3 »)
    pub fn cocher(&mut self, id: &str) { let tete = id.split(':').next().unwrap_or(""); if let Some(f) = &mut self.vue.fiche { for b in f.rangs.iter_mut().flatten() { if b.choix && b.id.split(':').next() == Some(tete) { b.choisi = b.id == id; } } } }
}
/// ce que le jeu a à montrer : l'état d'une scène du moteur, ou un décor relevé et sa caméra (`ombres` : à refaire)
pub enum Image<'a> { Scene(&'a Etat), Monde { m: &'a mut vivant::Monde, i: vivant::Image, ombres: bool }, /// un jeu du socle « vivant », avec ses propres passes, ses vues dans une image et ses photos
    Vivant(&'a mut dyn vivant::Regles) }
/// ce qu'il faut à l'écran pour s'ouvrir : la scène du moteur, ou, pour un décor relevé, les scènes posées après l'image finale
pub enum Decor { Scene(Box<Scene>), Monde(Vec<usize>) }
/// Un jeu tel que sa page le menait. Le cadre s'occupe des fiches, de la pause et du retour
pub trait Jeu {
    fn image(&mut self) -> Image<'_>;
    /// la fiche de départ ; elle a un bouton « jouer »
    fn accueil(&mut self, c: &mut Cadre) -> Fiche;
    /// « jouer », « rejouer », « recommencer » : une partie neuve
    fn commencer(&mut self, c: &mut Cadre);
    /// un autre bouton de fiche
    fn choix(&mut self, _id: &str, _c: &mut Cadre) {}
    fn pause(&mut self, oui: bool, c: &mut Cadre);
    fn fiche_pause(&self, _c: &Cadre) -> Fiche { Fiche { titre: "Pause".into(), rangs: vec![vec![principal("reprendre", "Reprendre"), bouton("recommencer", "Recommencer"), quitter()]], ..Fiche::default() } }
    /// une image de plus, en partie comme derrière une fiche (sauf en pause)
    fn avancer(&mut self, dt: f64, k: &Commandes, aspect: f64, c: &mut Cadre);
    /// avant de rendre le lieu qu'on quitte : plus rien ne doit le montrer
    fn quitter_lieu(&mut self) {}
    /// le lieu demandé par `Cadre::aller` est là
    fn arriver(&mut self, _lieu: &str, _c: &mut Cadre) {}
    /// une photo prise par le jeu est arrivée ; `cle` la désigne partout où une image se donne
    fn photo(&mut self, _nom: &str, _cle: &str, _c: &mut Cadre) {}
    /// on s'en va, peut-être en pleine partie : dernière occasion de garder un score
    fn sortir(&mut self, _c: &mut Cadre) {}
    /// joueur automatique, pour les essais
    fn robot(&mut self, _adresse: f64) {}
}
/// Un jeu et son cadre : ce que l'application tient
pub struct Seance { pub jeu: Box<dyn Jeu>, pub c: Cadre, k: Commandes, pas: Pas, calme: f64, rideau: f64, /// le dossier des fichiers de ce jeu
    pub dossier: String }
impl Seance {
    pub fn nouvelle(mut jeu: Box<dyn Jeu>, mut c: Cadre) -> Seance { let f = jeu.accueil(&mut c); c.fiche(f); Seance { jeu, c, k: Commandes::default(), pas: Pas::default(), calme: 0.25, rideau: 0., dossier: String::new() } }
    /// À appeler avant chaque image : le lieu attendu, une fois l'écran fermé. `toile` : là où le jeu se dessine, s'il se dessine
    pub fn lieux(&mut self, toile: Option<&mut vivant::Toile>) -> Result<(), String> {
        if self.rideau < 0.4 { return Ok(()); } let Some(vers) = self.c.vers.clone() else { return Ok(()) }; let mut c = format!("{}/{vers}-complet.bin", self.dossier); if !std::path::Path::new(&c).exists() { c = format!("{}/{vers}.bin", self.dossier); } let o = std::fs::read(&c).map_err(|e| format!("{c} : {e}"))?; self.jeu.quitter_lieu();
        { let m = match self.jeu.image() { Image::Vivant(r) => r.monde(), Image::Monde { m, .. } => m, Image::Scene(_) => return Err("ce jeu n'a qu'un lieu".into()) }; let parti = m.oublier(&self.c.lieu); if !m.places_saines() { return Err("des places ont été rendues deux fois".into()); } let mut l = &o[..]; match toile { Some(t) => { if let Some(p) = parti { t.oublier(&p); } while !l.is_empty() { l = m.joindre(l)?; } pollster::block_on(t.completer(m))?; } None => while !l.is_empty() { l = m.joindre(l)?; } } }
        self.c.vers = None; self.c.lieu = vers.clone(); self.c.vue.iris = false; self.rideau = 0.; self.jeu.arriver(&vers, &mut self.c); Ok(())
    }
    pub fn touche(&mut self, t: Touche, bas: bool) { let b = 1 << t as u32; if bas { if self.k.tenues & b == 0 { self.k.neuves |= b; } self.k.tenues |= b; } else { self.k.tenues &= !b; self.k.attendre &= !b; } }
    pub fn manche(&mut self, x: f64, y: f64) { let f = |v: f64| if v.is_finite() { v.clamp(-1., 1.) } else { 0. }; self.k.manche = (f(x), f(y)); }
    pub fn lacher(&mut self) { self.k = Commandes::default(); self.pas = Pas::default(); }
    pub fn pause(&mut self) { if self.c.vue.phase != Phase::Jeu { return; } self.jeu.pause(true, &mut self.c); self.c.vue.phase = Phase::Pause; self.c.son.taire_souffles(); let f = self.jeu.fiche_pause(&self.c); self.c.fiche(f); self.calme = 0.25; }
    fn reprendre(&mut self) { self.c.vue.phase = Phase::Jeu; self.c.vue.fiche = None; self.jeu.pause(false, &mut self.c); self.k.attendre = self.k.tenues; }
    fn commencer(&mut self) { self.c.vue.phase = Phase::Jeu; self.c.vue.fiche = None; self.c.taire(); self.c.aide("", ""); self.c.avant = self.c.best; self.jeu.commencer(&mut self.c); self.k.attendre = self.k.tenues; self.k.neuves = 0; }
    /// une partie, sans passer par la fiche : pour les essais
    pub fn lancer(&mut self) { if self.c.vue.phase != Phase::Jeu { self.commencer(); } }
    fn quitter(&mut self) { if !self.c.partir { self.jeu.sortir(&mut self.c); self.c.partir = true; self.c.son.taire_souffles(); self.c.son.silence(); } }
    fn presser(&mut self, id: &str) { match id { "jouer" | "rejouer" | "recommencer" => self.commencer(), "reprendre" => self.reprendre(), "quitter" => self.quitter(), "accueil" => { self.c.vue.phase = Phase::Accueil; let f = self.jeu.accueil(&mut self.c); self.c.fiche(f); self.calme = 0.25; } _ => { let p = self.c.vue.phase; self.jeu.choix(id, &mut self.c); match (p, self.c.vue.phase) { (Phase::Pause, Phase::Jeu) => self.reprendre(), (Phase::Choix | Phase::Accueil | Phase::Fin, Phase::Jeu) => { self.c.vue.fiche = None; self.k.attendre = self.k.tenues; } _ => {} } } } }
    /// d'un bouton à l'autre ; un réglage se choisit dès qu'on passe dessus
    fn aller(&mut self, t: Touche) {
        let Some(f) = &mut self.c.vue.fiche else { return }; let (mut i, mut j) = f.foyer; let n = f.rangs.len(); let part = |j: usize, a: usize, b: usize| if a > 1 { ((j as f64 + 0.5) / a as f64 * b as f64) as usize } else { b / 2 }.min(b.saturating_sub(1));
        match t { Touche::Gauche => j = j.saturating_sub(1), Touche::Droite => j = (j + 1).min(f.rangs[i].len() - 1), Touche::Haut | Touche::Bas => { let v = if t == Touche::Haut { i.checked_sub(1) } else { Some(i + 1).filter(|v| *v < n) }; let Some(v) = v else { return }; let b = &f.rangs[v]; j = b.iter().position(|b| b.choisi || b.principal).filter(|_| { let tete = |b: &Bouton| b.id.split(':').next().unwrap_or("").to_string(); b.len() < 4 || !f.rangs[i][j].choix || tete(&b[0]) != tete(&f.rangs[i][j]) }).unwrap_or_else(|| part(j, f.rangs[i].len(), b.len())); i = v; } _ => return }
        if f.rangs[i][j].ferme { let l = &f.rangs[i]; let o = if t == Touche::Gauche { None } else { (j..l.len()).find(|j| !l[*j].ferme) }.or_else(|| (0..j).rev().find(|j| !l[*j].ferme)); let Some(o) = o else { return }; if t == Touche::Droite && o < j { return; } j = o; } if (i, j) == f.foyer { return; } f.foyer = (i, j); let b = &f.rangs[i][j]; if b.choix && !b.choisi { let id = b.id.clone(); self.c.cocher(&id); self.jeu.choix(&id, &mut self.c); }
    }
    fn menu(&mut self, dt: f64) {
        self.calme -= dt; if self.calme > 0. { return; } let k = self.k;
        if let Some(t) = self.pas.suivre(dt, &k) { self.aller(t); }
        if k.neuve(Touche::A) { let id = self.c.vue.fiche.as_ref().map(|f| { let b = &f.rangs[f.foyer.0][f.foyer.1]; if b.choix { f.rangs.iter().flatten().find(|b| b.principal).unwrap_or(b).id.clone() } else { b.id.clone() } }); if let Some(id) = id { self.presser(&id); } }
        else if k.neuve(Touche::Retour) || k.neuve(Touche::B) { if self.c.vue.phase == Phase::Pause { self.reprendre(); } else if self.c.vue.phase == Phase::Choix { self.presser("retour"); } else if k.neuve(Touche::Retour) { self.quitter(); } }
        else if k.neuve(Touche::Pause) { let id = self.c.vue.fiche.as_ref().and_then(|f| f.rangs.iter().flatten().find(|b| b.principal).map(|b| b.id.clone())); if let Some(id) = id { self.presser(&id); } }
    }
    pub fn avancer(&mut self, dt: f64, aspect: f64) {
        let dt = if dt.is_finite() { dt.clamp(0., 0.05) } else { 0. }; if self.c.partir { return; } if self.c.en_route() { self.rideau += dt; self.k.neuves = 0; self.calme = 0.25; return; } let avant = self.c.vue.phase;
        if avant == Phase::Jeu { if self.k.neuve(Touche::Retour) || self.k.neuve(Touche::Pause) { self.pause(); } } else { self.menu(dt); }
        let k = if self.c.vue.phase == Phase::Jeu && avant == Phase::Jeu { self.k } else { Commandes::default() }; self.k.neuves = 0;
        self.c.reste -= dt; if self.c.reste <= 0. { self.c.vue.mot = None; } if self.c.vue.phase != Phase::Pause { for f in &mut self.c.fins { *f -= dt; } while self.c.fins.first().is_some_and(|f| *f <= 0.) { self.c.fins.remove(0); self.c.vue.envols.remove(0); } }
        if self.c.vue.phase != Phase::Pause { self.jeu.avancer(dt, &k, aspect, &mut self.c); if self.c.vue.phase != avant && matches!(self.c.vue.phase, Phase::Fin | Phase::Choix) { self.calme = if self.c.vue.phase == Phase::Fin { 0.7 } else { 0.35 }; } }
    }
}
/// un fait de la partie : son nom, puis ses nombres (voir `Regles::faits`)
pub struct Fait { pub nom: String, a: Vec<serde_json::Value> }
impl Fait { /// combien de valeurs après le nom
    pub fn len(&self) -> usize { self.a.len() } pub fn is_empty(&self) -> bool { self.a.is_empty() } pub fn n(&self, i: usize) -> f64 { self.a.get(i).and_then(|v| v.as_f64().or(v.as_bool().map(|b| b as u8 as f64))).unwrap_or(0.) } pub fn oui(&self, i: usize) -> bool { self.n(i) != 0. } pub fn mot(&self, i: usize) -> &str { self.a.get(i).and_then(|v| v.as_str()).unwrap_or("") } }
pub fn faits(r: &dyn Regles) -> Vec<Fait> { lire_faits(&r.faits()) }
pub fn lire_faits(t: &str) -> Vec<Fait> { serde_json::from_str::<Vec<Vec<serde_json::Value>>>(t).unwrap_or_default().into_iter().filter_map(|mut l| { if l.is_empty() { return None; } let nom = l.remove(0).as_str()?.to_string(); Some(Fait { nom, a: l }) }).collect() }
/// un geste et ce qu'il fait
pub fn geste(g: &str, t: &str) -> (String, String) { (g.into(), t.into()) }
