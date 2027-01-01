//! Le socle des jeux dont le décor a été relevé une fois pour toutes (`relever.mjs`) : le fichier (`releve`), les objets qu'on bouge (`monde`), leur dessin par le peintre du théâtre (`toile`).
//! Un jeu n'écrit que ses règles et ses mouvements : il ouvre le relevé, retrouve ses objets par leur nom, et les déplace. Aucune plateforme ici ; voir `../pop` pour un exemple complet.
pub mod calcul;
pub mod decoupe;
pub mod monde;
pub mod peinture;
pub mod pinceau;
pub mod releve;
pub mod toile;
pub mod volumes;
pub use calcul::*;
pub use monde::*;
pub use peinture::*;
pub use pinceau::{Pinceau, Relecture, Trace};
pub use scene_paf::{geo::{amorti, b01, borne, doux, mel, V}, horloge::{De, Horloge}};
pub use theatre::vie::{Demande, Humeur};
pub use toile::{Cliche, Image, Passe, Photo, Toile, Vers};
pub use volumes::{genou, Maquette, Tuyau, Volume};
/// ce qu'un jeu sait faire. Ni carte graphique, ni son, ni page
pub trait Regles {
    /// `dt` : durée de l'image, en secondes. `touches` : une par bit, au choix du jeu. `aspect` : largeur sur hauteur
    fn avancer(&mut self, dt: f64, touches: u32, aspect: f64);
    /// ce qu'il faut dessiner maintenant
    fn monde(&mut self) -> &mut Monde; fn image(&self) -> Image;
    /// les ombres sont-elles à refaire ? Faux quand rien de ce qui en porte n'a bougé
    fn ombres(&mut self) -> bool { true }
    /// les passes que le jeu dessine lui-même dans ses images (`Pinceau`), avant tout le reste
    fn peindre(&mut self, _: &mut Toile) {}
    /// ce qui se dessine dans une image avant celle du jeu (peinture, loupe, écran), dans l'ordre
    fn avant(&mut self) -> Vec<Vers> { vec![] }
    /// les photos à prendre maintenant pour la page, chacune une seule fois ; la page les reçoit quelques images plus tard
    fn photos(&mut self) -> Vec<Cliche> { vec![] }
    /// ce qui sera un jour photographié : ses programmes sont à demander d'avance
    fn photographies(&self) -> Vec<N> { vec![] }
    /// les scènes posées après l'image finale, dont les programmes sont à demander d'avance
    fn dessus(&self) -> Vec<usize> { vec![] }
    /// ce qui s'est passé depuis la dernière lecture, en JSON : [["nom", …], …]
    fn faits(&mut self) -> String { "[]".into() }
    /// les nombres que la page affiche ou enregistre, dans un ordre fixe
    fn tableau(&self) -> Vec<f64> { vec![] }
}
/// un jeu posé sur un écran
pub struct Jeu<R: Regles> { pub toile: Toile, pub regles: R }
impl<R: Regles> Jeu<R> {
    pub async fn ouvrir(i: &wgpu::Instance, surface: wgpu::Surface<'static>, taille: (u32, u32), mut regles: R) -> Result<Jeu<R>, String> { let mut toile = Toile::ouvrir(i, Some(surface), taille, regles.monde()).await?; toile.ombres_vives = false; for s in regles.dessus() { toile.preparer_dessus(regles.monde(), s); } let l = regles.photographies(); toile.preparer_photos(regles.monde(), &l); Ok(Jeu { toile, regles }) }
    pub fn avancer(&mut self, dt: f64, touches: u32) { let (l, h) = self.toile.taille(); self.regles.avancer(dt, touches, l as f64 / h as f64); if self.regles.ombres() { self.toile.refaire_ombres(); } }
    /// un autre lieu, relevé à part : le jeu le trouve ensuite sous son nom, dans son `Monde`
    pub async fn joindre(&mut self, fichier: &[u8]) -> Result<(), String> { let m = self.regles.monde(); let mut l = fichier; while !l.is_empty() { l = m.joindre(l)?; } self.toile.completer(m).await }
    /// rend un lieu joint et sa mémoire ; à faire quand plus rien ne le montre
    pub fn oublier(&mut self, nom: &str) { if let Some(l) = self.regles.monde().oublier(nom) { self.toile.oublier(&l); } }
    /// faux si l'écran n'était pas prêt
    pub fn dessiner(&mut self) -> bool { self.regles.peindre(&mut self.toile); for v in self.regles.avant() { self.toile.dessiner_dans(self.regles.monde(), &v); } for c in self.regles.photos() { self.toile.prendre(self.regles.monde(), &c); } let i = self.regles.image(); self.toile.dessiner(self.regles.monde(), &i) }
}
/// le programme `photo` d'un jeu : le fait vivre quelques secondes, puis écrit son image (rouge, vert, bleu, opacité) dans dossier/<jeu>.rgba
#[cfg(not(target_arch = "wasm32"))] pub fn photographier<R: Regles>(jeu: &str, fichier: &str, ouvrir: impl Fn(&[u8], f64, bool) -> R) {
    let a: Vec<String> = std::env::args().skip(1).collect(); let n = |i: usize, d: f64| a.get(i).and_then(|v| v.parse().ok()).unwrap_or(d); if a.len() < 2 || a[0] != "photo" { eprintln!("{jeu} photo dossier [secondes] [largeur hauteur] [jeu]"); std::process::exit(2); }
    let (l, h) = (n(3, 1350.) as u32, n(4, 840.) as u32); let aspect = l as f64 / h as f64; let f = std::fs::read(format!("{}/../../../games/{jeu}/rust/{fichier}.bin", env!("CARGO_MANIFEST_DIR"))).expect("relevé absent"); let mut p = ouvrir(&f, aspect, a.get(5).is_some()); for _ in 0..(n(2, 3.) * 60.) as usize { p.avancer(1. / 60., 0, aspect); }
    let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle()); let mut t = pollster::block_on(Toile::ouvrir(&i, None, (l, h), p.monde())).unwrap(); p.peindre(&mut t); for v in p.avant() { t.dessiner_dans(p.monde(), &v); } let im = p.image(); let o = pollster::block_on(t.pixels(p.monde(), &im)).unwrap(); if !t.perdue().is_empty() { eprintln!("✗ {}", t.perdue()); std::process::exit(1); } std::fs::write(format!("{}/{jeu}.rgba", a[1]), &o).unwrap(); println!("{l} {h} {:?}", t.compte);
}
/// des événements écrits en JSON : `faits.dire("pop", &[3.])`
#[derive(Default)] pub struct Faits(Vec<serde_json::Value>);
impl Faits { pub fn dire(&mut self, nom: &str, n: &[f64]) { let mut l = vec![serde_json::Value::from(nom)]; l.extend(n.iter().map(|v| serde_json::Value::from(*v))); self.0.push(l.into()); } pub fn dire_mot(&mut self, nom: &str, mots: &[&str], n: &[f64]) { let mut l = vec![serde_json::Value::from(nom)]; l.extend(mots.iter().map(|v| serde_json::Value::from(*v))); l.extend(n.iter().map(|v| serde_json::Value::from(*v))); self.0.push(l.into()); } /// les rend, et les oublie : un geste fait entre deux images compte aussi
    pub fn json(&mut self) -> String { serde_json::to_string(&std::mem::take(&mut self.0)).unwrap_or_else(|_| "[]".into()) } }

pub use scene_paf::instance;
/// la classe `Jeu` d'une page : tout ce que les jeux ont en commun. `page!(MaPartie, |fichier, graine, leger, aspect| ouvrir(…))` ; le jeu ajoute ses propres commandes dans un second `impl Jeu`, sur `self.0.regles`
#[macro_export] macro_rules! page { ($partie:ty, |$f:ident, $g:ident, $l:ident, $a:ident| $ouvrir:expr) => {
    #[wasm_bindgen] pub struct Jeu($crate::Jeu<$partie>);
    #[allow(dead_code)] fn non(e: impl std::fmt::Display) -> JsError { JsError::new(&e.to_string()) }
    #[wasm_bindgen] impl Jeu {
        /// `leger` : le décor allégé des téléphones
        pub async fn ouvrir(toile: web_sys::HtmlCanvasElement, fichier: Vec<u8>, leger: bool) -> Result<Jeu, JsError> { let t = (toile.width(), toile.height()); let i = $crate::instance(); let s = i.create_surface(wgpu::SurfaceTarget::Canvas(toile)).map_err(non)?; let ($f, $g, $l, $a) = (&fichier[..], (js_sys::Math::random() * 1e9) as u64, leger, t.0 as f64 / t.1.max(1) as f64); let _ = ($g, $l, $a); let p = $ouvrir.map_err(non)?; Ok(Jeu($crate::Jeu::ouvrir(&i, s, t, p).await.map_err(non)?)) }
        #[wasm_bindgen(getter)] pub fn perdue(&self) -> String { self.0.toile.perdue() }
        #[wasm_bindgen(getter)] pub fn carte(&self) -> String { self.0.toile.carte.clone() }
        pub fn tailler(&mut self, l: u32, h: u32) { self.0.toile.tailler(l, h); }
        /// `echelle` : part de la largeur où la scène se calcule ; `sobre` : un téléphone, sans les ombres des creux
        pub fn soigner(&mut self, echelle: f32, sobre: bool) { self.0.toile.echelle = echelle; self.0.toile.sobre = sobre; }
        pub fn avancer(&mut self, dt: f64, touches: u32) { self.0.avancer(dt, touches); }
        /// tous les programmes sont là : une ombre qui ne se redessine jamais seule l'est une dernière fois
        pub fn refaire_ombres(&mut self) { self.0.toile.refaire_ombres(); }
        pub fn dessiner(&mut self) -> bool { self.0.dessiner() }
        /// un lieu relevé à part ; le rendre quand on le quitte
        pub async fn joindre(&mut self, fichier: Vec<u8>) -> Result<(), JsError> { self.0.joindre(&fichier).await.map_err(non) } pub fn oublier(&mut self, nom: &str) { self.0.oublier(nom); }
        pub fn faits(&mut self) -> String { self.0.regles.faits() }
        pub fn tableau(&self) -> Vec<f64> { self.0.regles.tableau() }
        /// les photos arrivées depuis la dernière fois : [nom, côté, octets], à donner à `putImageData`
        pub fn photos(&mut self) -> js_sys::Array { self.0.toile.photos().into_iter().map(|p| js_sys::Array::of3(&JsValue::from(p.nom), &JsValue::from(p.n), &js_sys::Uint8ClampedArray::from(&p.o[..]))).collect() }
        pub fn compte(&self) -> Vec<u32> { self.0.toile.compte.to_vec() }
    }
} }
