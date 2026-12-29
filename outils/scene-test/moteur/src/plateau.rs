//! Le plateau : un vrai échange de Paf, sans fenêtre, à photographier ou à chronométrer. Sert à juger le décor et à savoir ce que coûte chaque partie de l'image.
//!   cargo run --release -- plateau dossier [pc|debout|couche|accueil …]      une photo par format
//!   cargo run --release -- couts debout                                     millisecondes par image, puis sans chaque partie
use crate::{atelier::ecrire_png, paf::{partie::*, regles::Touches, robot::*}, rendu::{Etape, Moteur}, scene::*};
use std::{cell::RefCell, path::Path, rc::Rc, time::Instant};
type Rien = Result<(), Box<dyn std::error::Error>>;
/// nom, taille en pixels, secondes de jeu avant la photo
pub const FORMATS: [(&str, (u32, u32), f64); 5] = [("pc", (2347, 1320), 7.4), ("debout", (682, 1477), 7.4), ("couche", (1477, 682), 9.2), ("accueil", (2347, 1320), 3.), ("accueil-debout", (682, 1477), 3.)];
pub struct Plateau { app: wgpu::Device, file: wgpu::Queue, moteur: Moteur, pub scene: Scene }
impl Plateau {
    pub fn ouvrir() -> Result<Plateau, Box<dyn std::error::Error>> {
        let scene = crate::paquet::ouvrir(&std::fs::read("../../../games/paf/rust/paf.bin")?)?; let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle()); let c = pollster::block_on(i.request_adapter(&wgpu::RequestAdapterOptions { power_preference: wgpu::PowerPreference::HighPerformance, ..Default::default() }))?;
        let (app, file) = pollster::block_on(c.request_device(&wgpu::DeviceDescriptor { required_limits: wgpu::Limits::default().or_worse_values_from(&c.limits()), ..Default::default() }))?; let moteur = Moteur::nouveau(&app, &file, &scene, crate::finale::SORTIE); Ok(Plateau { app, file, moteur, scene })
    }
    /// la partie au bout de `secondes` : toujours la même pour une même graine
    pub fn jouer(&self, (l, h): (u32, u32), secondes: f64, graine: u64, accueil: bool) -> Partie {
        let mut de = De::nouveau(graine); let mut p = Partie::nouvelle(&self.scene, Rc::new(RefCell::new(move |_| de.tirer()))).unwrap(); let k = |p: &Partie, n: &str| p.especes().position(|e| e == n); p.force = [k(&p, "renard"), k(&p, "lapin")]; p.choisir(); let mut r = Robot::nouveau(0.9, graine); let a = l as f64 / h as f64; if !accueil { p.commencer(1); }
        for _ in 0..(secondes * 60.) as usize { let t = if let (false, Some(m)) = (accueil, p.m.as_ref()) { let (t, f) = r.jouer(m, 1. / 60.); if let Some(c) = f { p.frapper(c, t); } t } else { Touches { gauche: false, droite: false, haut: false, bas: false } }; p.avancer(1. / 60., t, a); } p
    }
    pub fn photo(&mut self, nom: &str, vers: &Path) -> Rien { let (_, t, s) = *FORMATS.iter().find(|f| f.0 == nom).ok_or("format inconnu")?; let mut e = self.jouer(t, std::env::var("QUAND").ok().and_then(|q| q.parse().ok()).unwrap_or(s), 11, nom.starts_with("accueil")).etat; if let Ok(v) = std::env::var("VUE") { let n: Vec<f64> = v.split(',').map(|n| n.parse().unwrap()).collect(); (e.vue, e.projection) = regarder([n[0], n[1], n[2]], [n[3], n[4], n[5]], n[6], t.0 as f64 / t.1 as f64); e.oeil = [n[0] as f32, n[1] as f32, n[2] as f32]; } self.tirer(&e, t, vers) }
    /// de près, juste après un rebond, un choc sur la vitre et un smash
    pub fn effets(&mut self, d: &Path) -> Rien {
        use crate::paf::{physique::*, regles::*}; let t = (900, 700); let mut a = vec![("rebond", 3), ("vitre", 5), ("smash", 6), ("vitre-jeu", 5), ("smash-jeu", 6)]; let mut suite: Vec<(&str, i32)> = vec![];
        for g in 11..40 { let mut de = De::nouveau(g); let mut p = Partie::nouvelle(&self.scene, Rc::new(RefCell::new(move |_| de.tirer()))).unwrap(); let k = p.especes().position(|e| e == "renard"); p.force = [k, None]; p.choisir(); p.commencer(2); let mut r = Robot::nouveau(1., g); for _ in 0..3600 { if p.ecran != Ecran::Jeu || a.is_empty() && suite.is_empty() { break; }
            let (k, f) = r.jouer(p.m.as_ref().unwrap(), 1. / 60.); if let Some(c) = f { p.frapper(c, k); } p.avancer(1. / 60., k, 1.78);
            for f in &p.faits { let n = match f { Fait::Contact(c) if c.surface == Surface::Sol && c.force > 5. => "rebond", Fait::Contact(c) if c.surface == Surface::Verre && c.force > 5. && c.ou[2] < 8. => "vitre", Fait::Frappe { coup: Coup::Smash, .. } => "smash", _ => continue }; a.retain(|q| if q.0.starts_with(n) { suite.push(*q); false } else { true }); }
            for (n, k) in std::mem::take(&mut suite) { if k > 0 { suite.push((n, k - 1)); continue; } let mut e = p.etat.clone(); let jeu = n.ends_with("jeu"); if !jeu { let b = p.m.as_ref().unwrap().balle.p; let loin = if n == "rebond" { 1.6 } else { 3.2 }; let o = [b[0] * 0.6, b[1] + 0.5 * loin, b[2] + loin]; (e.vue, e.projection) = regarder(o, b, 40., 1.28); e.oeil = o.map(|v| v as f32); } self.tirer(&e, if jeu { (1600, 900) } else { t }, &d.join(format!("{n}.png")))?; } } } Ok(())
    }
    pub fn tirer(&mut self, e: &Etat, t: (u32, u32), vers: &Path) -> Rien { let mut e = e.clone(); (e.ombre, e.reflet) = (true, true); self.moteur.dessiner(&self.app, &self.file, &self.scene, &e, t, Etape::Finale, None); let o = pollster::block_on(self.moteur.relire(&self.app, &self.file, Etape::Finale)?)?; let v: Vec<u8> = o.chunks(4).flat_map(|c| [c[0], c[1], c[2]]).collect(); ecrire_png(vers, &v, t.0, t.1) }
    /// des paquets de huit images, pour que la carte graphique ne ralentisse pas entre deux ; un paquet = une ombre sur deux, un reflet
    fn paquet(&mut self, e: &Etat, t: (u32, u32)) -> f64 { let a = Instant::now(); for i in 0..8 { let mut f = e.clone(); f.ombre &= i % 2 == 0; f.reflet &= i % 8 == 0; self.moteur.dessiner(&self.app, &self.file, &self.scene, &f, t, Etape::Finale, None); } let _ = self.app.poll(wgpu::PollType::wait_indefinitely()); a.elapsed().as_secs_f64() * 1e3 / 8. }
    /// deux états mesurés tour à tour : (médiane du premier, médiane des écarts)
    fn comparer(&mut self, a: &Etat, b: &Etat, t: (u32, u32), n: usize) -> (f64, f64) { let (mut l, mut q) = (vec![], vec![]); for _ in 0..n { let (x, y) = (self.paquet(a, t), self.paquet(b, t)); let z = self.paquet(a, t); l.push((x + z) / 2.); q.push((x + z) / 2. - y); } l.sort_by(f64::total_cmp); q.sort_by(f64::total_cmp); (l[n / 2], q[n / 2]) }
    pub fn couts(&mut self, nom: &str) -> Rien {
        let (_, t, s) = *FORMATS.iter().find(|f| f.0 == nom).ok_or("format inconnu")?; let mut e = self.jouer(t, s, 11, nom.starts_with("accueil")).etat; (e.ombre, e.reflet) = (true, true); let d = &self.scene.d; let mut groupes: std::collections::BTreeMap<String, Vec<usize>> = Default::default();
        for (i, o) in d.objets.iter().enumerate().filter(|(i, _)| e.vus[*i]) { let Some(p) = o.parts.first() else { continue }; let m = &d.matieres[p.matiere]; groupes.entry(if m.nom == "cuit" { format!("cuit {i}") } else if m.nom == "standard" || m.nom == "raquette" || m.nom == "poil" { "autres objets".into() } else { m.nom.clone() }).or_default().push(i); }
        for _ in 0..12 { self.paquet(&e, t); } let tout = self.comparer(&e, &e, t, 15).0; println!("{nom} {} × {} : {tout:.2} ms", t.0, t.1); if std::env::var("SEUL").is_ok() { return Ok(()); } let mut l = vec![];
        for (k, v) in groupes { let mut f = e.clone(); for i in v { f.vus[i] = false; } l.push((self.comparer(&e, &f, t, 9).1, k)); } for (k, o, r) in [("carte d'ombre", false, true), ("miroir", true, false)] { let mut f = e.clone(); (f.ombre, f.reflet) = (o, r); l.push((self.comparer(&e, &f, t, 9).1, k.into())); } let mut f = e.clone(); f.vus.fill(false); l.push((self.comparer(&f, &f, t, 9).0, "image finale seule".into()));
        l.sort_by(|a, b| b.0.total_cmp(&a.0)); for (v, k) in l { println!("  {v:5.2} ms  {k}"); } Ok(())
    }
}
