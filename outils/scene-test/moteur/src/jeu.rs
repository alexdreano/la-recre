//! Paf prêt à jouer : une surface d'écran, la scène, la partie. Le navigateur (`web.rs`) et les téléphones (`natif.rs`) ne font qu'appeler ceci : toute règle ou image commune va ici, rien de propre à une plateforme.
use crate::{ecran::Ecran, paf::{partie::*, regles::*}, rendu::Etape, scene::Scene}; pub use vitrine::{Fond, Vue, lumiere};
/// Touches : 1 gauche, 2 droite, 4 haut, 8 bas
pub fn touches(t: u8) -> Touches { Touches { gauche: t & 1 > 0, droite: t & 2 > 0, haut: t & 4 > 0, bas: t & 8 > 0 } }

/// Paf, joué. On fournit la durée de chaque image et les touches ; on lit `faits` (bruits, annonces) et `tableau`
pub struct Jeu { pub ecran: Ecran, scene: Scene, pub partie: Partie, vitrine: Option<vitrine::Vitrine> }
impl Jeu {
    /// `fichier` : paf.bin ; `alea` : un nombre entre 0 et 1
    pub async fn ouvrir(i: &wgpu::Instance, surface: wgpu::Surface<'static>, taille: (u32, u32), fichier: &[u8], mut alea: impl FnMut() -> f64 + 'static) -> Result<Jeu, String> { let scene = crate::paf::paquet::ouvrir(fichier)?; let partie = Partie::nouvelle(&scene, std::rc::Rc::new(std::cell::RefCell::new(move |_: Tirage| alea())))?; Ok(Jeu { ecran: Ecran::ouvrir(i, surface, taille, &scene).await?, scene, partie, vitrine: None }) }
    /// pourquoi la carte graphique a lâché ; vide si tout va bien
    pub fn perdue(&self) -> String { self.ecran.perdue() }
    pub fn frapper(&mut self, lob: bool, t: u8) { self.partie.frapper(if lob { Coup::Lob } else { Coup::Rien }, touches(t)); }
    pub fn avancer(&mut self, dt: f64, t: u8) { let (l, h) = self.ecran.taille(); self.partie.avancer(dt, touches(t), l as f64 / h as f64); }
    pub fn dessiner(&mut self) -> bool { self.ecran.dessiner(&self.scene, &self.partie.etat) }
    /// ce qui vient de se passer, en JSON
    pub fn faits(&self) -> String {
        let nom = |c: Coup| match c { Coup::Lob => "lob", Coup::Smash => "smash", Coup::Service => "service", Coup::Volee => "volee", _ => "drive" }; let l: Vec<_> = self.partie.faits.iter().map(|f| match f { Fait::Frappe { coup, echange, moi, force, .. } => serde_json::json!({ "quoi": "frappe", "coup": nom(*coup), "echange": echange, "moi": moi, "force": force }), Fait::Rate { moi } => serde_json::json!({ "quoi": "rate", "moi": moi }), Fait::Contact(c) => { use crate::paf::physique::Surface::*; serde_json::json!({ "quoi": match c.surface { Sol => "sol", Verre => "mur", Grillage | Poteau => "grillage", Filet | Bande => "filet", Sortie => "sortie" }, "force": c.force }) }, Fait::Pas { moi, force } => serde_json::json!({ "quoi": "pas", "moi": moi, "force": force }), Fait::Let => serde_json::json!({ "quoi": "let" }), Fait::Point { moi, jeu, dit } => serde_json::json!({ "quoi": "point", "moi": moi, "jeu": jeu, "dit": dit }), Fait::Fin { gagne, points } => serde_json::json!({ "quoi": "fin", "gagne": gagne, "points": points }) }).collect(); serde_json::Value::from(l).to_string()
    }
    /// points et jeux (moi, l'autre), qui sert, échange en cours, balle tenue (0 : non, 1 : moi, 2 : l'autre), repère visible, phase (0 service, 1 jeu, 2 point fini), balle pour moi, distance de la balle, place du repère (x, z) par rapport à moi
    pub fn tableau(&self) -> Vec<f64> { let Some(m) = &self.partie.m else { return vec![]; }; let (p, b, r) = (m.joueurs[0].p, m.balle.p, &m.repere); vec![m.points[0] as f64, m.points[1] as f64, m.jeux[0] as f64, m.jeux[1] as f64, m.sert as f64, m.echange as f64, m.balle.tient.map_or(0., |i| i as f64 + 1.), r.vu as u8 as f64, m.phase as u8 as f64, (m.balle.dernier == 1) as u8 as f64, (b[0] - p[0]).hypot(b[2] - p[2]), r.p[0] - p[0], r.p[2] - p[2]] }
    pub fn camp(&self, i: usize) -> &'static str { self.partie.joueurs[i].camp }
    /// portrait carré d'un joueur (rouge, vert, bleu, alpha) : dessiné tout de suite, lu quand la carte graphique a fini
    pub fn portrait(&mut self, i: usize, cote: u32) -> Result<impl Future<Output = Result<Vec<u8>, String>> + use<>, String> { let e = self.partie.portrait(i); let x = &mut self.ecran; x.moteur.dessiner(&x.app, &x.file, &self.scene, &e, (cote, cote), Etape::Scene, None); let l = x.moteur.relire(&x.app, &x.file, Etape::Scene)?; Ok(async move { Ok(crate::rendu::brut(&l.await?)) }) }
    /// la galerie : l'animal à montrer (rangs dans `Partie::catalogue`)
    pub fn exposer(&mut self, espece: usize, camp: usize, visiere: bool) { self.vitrine = Some(self.partie.vitrine(espece, camp, visiere)); }
    /// avance et dessine l'animal exposé ; `fond` : une couleur unie, ou le bord de mer
    pub fn montrer(&mut self, dt: f64, geste: usize, vue: vitrine::Vue, fond: vitrine::Fond) -> bool { let (l, h) = self.ecran.taille(); let aspect = l as f64 / h as f64; if matches!(fond, vitrine::Fond::Terrain) { self.partie.avancer(dt, touches(0), aspect); } let Some(v) = &mut self.vitrine else { return false; }; v.avancer(dt.min(0.05), geste, &vue, &mut || 0.5); let e = self.partie.montrer(v, &vue, aspect, &fond, self.scene.d.soleils[0].vers); self.ecran.dessiner(&self.scene, &e) }
    /// hauteur du saut en cours : l'ombre au sol la suit
    pub fn saut(&self) -> f64 { self.vitrine.as_ref().map_or(0., |v| v.saut()) }
    /// une photo détourée de l'animal exposé, tel qu'il est, à la taille voulue (rouge, vert, bleu déjà multipliés par alpha)
    pub fn photo(&mut self, vue: vitrine::Vue, (l, h): (u32, u32), lumiere: [[f32; 3]; 4]) -> Result<impl Future<Output = Result<Vec<u8>, String>> + use<>, String> { let v = self.vitrine.as_ref().ok_or("personne en vitrine")?; let e = self.partie.montrer(v, &vue, l as f64 / h as f64, &vitrine::Fond::Vide(lumiere), self.scene.d.soleils[0].vers); let x = &mut self.ecran; x.moteur.dessiner(&x.app, &x.file, &self.scene, &e, (l, h), Etape::Finale, None); let bleu = matches!(x.reglage.format, wgpu::TextureFormat::Bgra8Unorm); let l = x.moteur.relire(&x.app, &x.file, Etape::Finale)?; Ok(async move { let mut r = l.await?; if bleu { for p in r.chunks_mut(4) { p.swap(0, 2); } } Ok(r) }) }
    /// l'image finie, relue dans la carte graphique (rouge, vert, bleu, alpha) : pour les vérifications
    pub async fn pixels(&mut self) -> Result<Vec<u8>, String> { self.ecran.pixels(&self.scene, &self.partie.etat).await }
}
