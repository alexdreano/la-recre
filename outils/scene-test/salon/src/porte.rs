//! Ce que l'application appelle, en C : voir `include/salon.h`. Un jeu ouvert à la fois ; un seul fil l'appelle, sauf `salon_ouvrir` (hors du fil principal, une à trois secondes) et `salon_son_remplir` (fil du son).
use crate::{cadre::*, jeux::JEUX, son::{self, Bande, Orgue, Son}}; use scene_paf::{ecran::Ecran, scene::Scene, telephone::*}; use vivant::Toile; use std::{collections::BTreeMap, ffi::{CStr, CString, c_char, c_void}, ptr, sync::Mutex};
/// l'écran d'un jeu : celui du moteur, ou celui des décors relevés
enum Mur { Scene(Ecran, Box<Scene>), Monde(Toile) }
impl Mur {
    fn ouvrir(i: &wgpu::Instance, f: wgpu::Surface<'static>, t: (u32, u32), d: Decor, s: &mut Seance) -> Result<Mur, String> { match (d, s.jeu.image()) {
        (Decor::Scene(d), _) => Ok(Mur::Scene(pollster::block_on(Ecran::ouvrir(i, f, t, &d))?, d)),
        (Decor::Monde(dessus), Image::Monde { m, .. }) => { let mut o = pollster::block_on(Toile::ouvrir(i, Some(f), t, m))?; o.ombres_vives = false; for s in dessus { o.preparer_dessus(m, s); } Ok(Mur::Monde(o)) }
        (Decor::Monde(dessus), Image::Vivant(r)) => { let mut o = pollster::block_on(Toile::ouvrir(i, Some(f), t, r.monde()))?; o.ombres_vives = false; for s in dessus { o.preparer_dessus(r.monde(), s); } let l = r.photographies(); o.preparer_photos(r.monde(), &l); Ok(Mur::Monde(o)) }
        _ => Err("décor et image ne vont pas ensemble".into()) } }
    fn taille(&self) -> (u32, u32) { match self { Mur::Scene(e, _) => e.taille(), Mur::Monde(t) => t.taille() } }
    fn tailler(&mut self, l: u32, h: u32) { match self { Mur::Scene(e, _) => e.tailler(l, h), Mur::Monde(t) => t.tailler(l, h) } }
    fn changer(&mut self, s: wgpu::Surface<'static>) { match self { Mur::Scene(e, _) => e.changer(s), Mur::Monde(t) => t.changer(s) } }
    /// l'image se calcule à cette part de la largeur
    fn reduire(&mut self, k: f32) { match self { Mur::Scene(e, _) => e.reduire(k), Mur::Monde(t) => t.echelle = k } }
    fn perdue(&self) -> String { match self { Mur::Scene(e, _) => e.perdue(), Mur::Monde(t) => t.perdue() } }
    fn carte(&self) -> &str { match self { Mur::Scene(e, _) => &e.carte, Mur::Monde(t) => &t.carte } }
    fn dessiner(&mut self, i: Image) -> bool { match (self, i) { (Mur::Scene(e, d), Image::Scene(s)) => e.dessiner(d, s), (Mur::Monde(t), Image::Monde { m, i, ombres }) => { if ombres { t.refaire_ombres(); } t.dessiner(m, &i) } (Mur::Monde(t), Image::Vivant(r)) => peindre(t, r), _ => false } }
}
/// la même suite que `vivant::Jeu::dessiner`
pub fn peindre(t: &mut Toile, r: &mut dyn vivant::Regles) -> bool { if r.ombres() { t.refaire_ombres(); } r.peindre(t); for v in r.avant() { t.dessiner_dans(r.monde(), &v); } for c in r.photos() { t.prendre(r.monde(), &c); } let i = r.image(); t.dessiner(r.monde(), &i) }
pub struct Salon { i: wgpu::Instance, ecran: Mur, s: Seance, r: Rythme, base: f32, vue: String, noir: bool, photos: Vec<(String, u32, Vec<u8>)>, prises: u32 }
/// l'image se calcule à cette taille au plus, puis s'agrandit : une télévision 4K a huit millions de points
const POINTS: f32 = 2.1e6;
fn base(l: u32, h: u32) -> f32 { (POINTS / (l as f32 * h as f32)).sqrt().min(1.) }
/// ouvre un jeu sans écran : de quoi l'essayer ailleurs que sur un téléviseur
pub fn seance(nom: &str, dossier: &str, garde: BTreeMap<String, String>, son: &Son, graine: u64) -> Result<(Decor, Seance), String> {
    let j = JEUX.iter().find(|j| j.nom == nom).ok_or("jeu inconnu")?; let mut o = vec![]; for f in (j.fichiers)(graine, &garde) { let c = format!("{dossier}/{nom}/rust/{f}"); o.extend(std::fs::read(&c).map_err(|e| format!("{c} : {e}"))?); }
    son.vider(); let mut c = Cadre::nouveau(j.cle, son.clone(), garde); c.dossier = format!("{dossier}/{nom}/rust"); let (decor, jeu) = (j.ouvrir)(&o, graine, &mut c)?; let mut s = Seance::nouvelle(jeu, c); s.dossier = format!("{dossier}/{nom}/rust"); Ok((decor, s))
}
fn ouvrir(couche: *mut c_void, l: u32, h: u32, nom: &str, dossier: &str, garde: &str, son: &Son) -> Result<Salon, String> {
    let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle()); let f = surface(&i, couche)?; let mut d = hasard(); let (decor, mut s) = seance(nom, dossier, serde_json::from_str(garde).unwrap_or_default(), son, (d() * 1e9) as u64)?;
    s.avancer(0., l as f64 / h as f64); let mut ecran = Mur::ouvrir(&i, f, (l, h), decor, &mut s)?; let base = base(l, h); ecran.reduire(base); let noir = !ecran.dessiner(s.jeu.image()); let p = ecran.perdue(); if !p.is_empty() { return Err(p); } Ok(Salon { i, ecran, s, r: Rythme::neuf(), base, vue: String::new(), noir, photos: vec![], prises: 0 })
}
unsafe fn lire<'a>(s: *const c_char) -> &'a str { if s.is_null() { "" } else { unsafe { CStr::from_ptr(s) }.to_str().unwrap_or("") } }

/// ce que tient le son : l'orgue pour l'appareil, le son pour les jeux
pub struct Sono { o: Mutex<Orgue>, s: Son }
/// les jeux prêts, en JSON : [{ nom, cle }]
#[unsafe(no_mangle)] pub extern "C" fn salon_jeux() -> *mut c_char { texte(serde_json::Value::from(JEUX.iter().map(|j| serde_json::json!({ "nom": j.nom, "cle": j.cle })).collect::<Vec<_>>()).to_string()) }
#[unsafe(no_mangle)] pub extern "C" fn salon_son(taux: f64) -> *mut Sono { let (o, s) = son::ouvrir(taux); Box::into_raw(Box::new(Sono { o: Mutex::new(o), s })) }
/// # Safety
/// `p` vient de `salon_son` ; `gauche` et `droite` ont la place de `n` nombres
#[unsafe(no_mangle)] pub unsafe extern "C" fn salon_son_remplir(p: *const Sono, gauche: *mut f32, droite: *mut f32, n: usize) { let (g, d) = unsafe { (std::slice::from_raw_parts_mut(gauche, n), std::slice::from_raw_parts_mut(droite, n)) }; match unsafe { &*p }.o.try_lock() { Ok(mut o) => o.remplir(g, d), Err(_) => { g.fill(0.); d.fill(0.); } } }
/// 0 : musique et sons ; 1 : sons ; 2 : rien
/// # Safety
/// `p` vient de `salon_son`
#[unsafe(no_mangle)] pub unsafe extern "C" fn salon_son_regler(p: *const Sono, r: u8) { unsafe { &*p }.s.regler(r); }
/// les fichiers à décoder, en JSON ; un « # » en tête ne fait pas partie du chemin, mais du nom à rendre
/// # Safety
/// `p` vient de `salon_son`
#[unsafe(no_mangle)] pub unsafe extern "C" fn salon_son_a_decoder(p: *const Sono) -> *mut c_char { let l = unsafe { &*p }.s.a_decoder(); if l.is_empty() { ptr::null_mut() } else { texte(serde_json::Value::from(l).to_string()) } }
/// # Safety
/// `p` vient de `salon_son` ; `v` désigne `voies` × `n` nombres, entrelacés
#[unsafe(no_mangle)] pub unsafe extern "C" fn salon_son_fournir(p: *const Sono, nom: *const c_char, taux: f64, voies: u32, v: *const f32, n: usize) { let v = unsafe { std::slice::from_raw_parts(v, n * voies as usize) }.to_vec(); unsafe { &*p }.s.fournir(unsafe { lire(nom) }, Bande { taux, voies: voies.max(1) as usize, v }); }

/// `couche` : CAMetalLayer ; `dossier` : celui de `games/` ; `garde` : les valeurs gardées, en JSON. Rend null et explique dans `erreur` si l'appareil n'y arrive pas
/// # Safety
/// `couche` et `son` vivent plus longtemps que le jeu ; les textes finissent par un zéro
#[unsafe(no_mangle)] pub unsafe extern "C" fn salon_ouvrir(couche: *mut c_void, l: u32, h: u32, nom: *const c_char, dossier: *const c_char, garde: *const c_char, son: *const Sono, erreur: *mut *mut c_char) -> *mut Salon { let (n, d, g, s) = unsafe { (lire(nom), lire(dossier), lire(garde), &(*son).s) }; match sans_casse(|| ouvrir(couche, l.max(1), h.max(1), n, d, g, s)) { Ok(p) => Box::into_raw(Box::new(p)), Err(e) => { if !erreur.is_null() { unsafe { *erreur = texte(e) }; } ptr::null_mut() } } }
macro_rules! salon { ($($(#[$d:meta])* $nom:ident($p:ident $(, $a:ident: $t:ty)*) $(-> $r:ty)? $corps:block)*) => { $($(#[$d])*
/// # Safety
/// `p` vient de `salon_ouvrir` et n'est pas fermé
#[unsafe(no_mangle)] pub unsafe extern "C" fn $nom(p: *mut Salon $(, $a: $t)*) $(-> $r)? { let $p = unsafe { &mut *p }; $corps })* } }
salon! {
    salon_tailler(p, l: u32, h: u32) { p.ecran.tailler(l, h); p.base = base(l, h); p.ecran.reduire(p.base * CRANS[p.r.cran]); }
    /// de retour au premier plan, avec une nouvelle surface
    salon_surface(p, couche: *mut c_void) -> bool { surface(&p.i, couche).map(|s| p.ecran.changer(s)).is_ok() }
    /// numéro d'une `Touche` (voir cadre.rs), enfoncée ou relâchée
    salon_touche(p, t: u32, bas: bool) { if let Some(t) = Touche::lire(t) { p.s.touche(t, bas); } }
    /// de −1 à 1, y vers le bas
    salon_manche(p, x: f64, y: f64) { p.s.manche(x, y); }
    salon_pause(p) { p.s.lacher(); p.s.pause(); }
    /// avance et dessine ; faux si l'écran n'était pas prêt ou si une panne arrête le jeu (`salon_perdue`)
    salon_image(p, dt: f64) -> bool { let (l, h) = p.ecran.taille(); let fige = p.s.c.vue.phase == Phase::Pause; if !fige && let Some(k) = p.r.image(dt) { let k = k * p.base; p.ecran.reduire(k); }
        if let Err(e) = sans_casse(|| { p.s.lieux(match &mut p.ecran { Mur::Monde(t) => Some(t), _ => None })?; p.s.avancer(dt, l as f64 / h as f64); Ok(()) }) { eprintln!("salon : {e}"); p.s.c.partir = true; return false; } if fige && p.s.c.vue.phase == Phase::Pause && !p.noir { return true; } match sans_casse(|| Ok(p.ecran.dessiner(p.s.jeu.image()))) { Ok(v) => p.noir = !v, Err(e) => { eprintln!("salon : {e}"); p.s.c.partir = true; return false; } } if let Mur::Monde(t) = &mut p.ecran { for q in t.photos() { p.prises += 1; let cle = format!("photo:{}:{}", q.nom, p.prises); p.s.jeu.photo(&q.nom, &cle, &mut p.s.c); p.photos.push((cle, q.n, q.o)); } } !p.noir }
    /// les photos arrivées depuis la dernière fois, en JSON : [[clé, côté, points en hexadécimal]], rouge, vert, bleu, opacité ; ou null
    salon_photos(p) -> *mut c_char { if p.photos.is_empty() { return ptr::null_mut(); } let l: Vec<_> = std::mem::take(&mut p.photos).into_iter().map(|(c, n, o)| { let mut h = String::with_capacity(o.len() * 2); for v in o { for k in [v >> 4, v & 15] { h.push(char::from_digit(k as u32, 16).unwrap()); } } serde_json::json!([c, n, h]) }).collect(); texte(serde_json::Value::from(l).to_string()) }
    /// ce qu'il faut afficher par-dessus, en JSON (`cadre::Vue`), ou null si rien n'a changé
    salon_vue(p) -> *mut c_char { let v = serde_json::to_string(&p.s.c.vue).unwrap_or_default(); if v == p.vue { return ptr::null_mut(); } p.vue = v.clone(); texte(v) }
    /// ce qu'il faut garder, en JSON : [[clé, valeur]], ou null
    salon_garder(p) -> *mut c_char { let l = p.s.c.a_garder(); if l.is_empty() { ptr::null_mut() } else { texte(serde_json::to_string(&l).unwrap_or_default()) } }
    /// le joueur a quitté le jeu
    salon_parti(p) -> bool { p.s.c.partir }
    /// pourquoi la carte graphique a lâché ; vide si tout va bien
    salon_perdue(p) -> *mut c_char { texte(p.ecran.perdue()) }
    /// « images par seconde, finesse en %, carte », pour les essais
    salon_cadence(p) -> *mut c_char { let r = &p.r; texte(format!("{:.0},{:.0},{}", if r.duree > 0. { r.images as f64 / r.duree } else { 0. }, CRANS[r.cran] * p.base * 100., p.ecran.carte())) }
    /// joueur automatique, pour les essais : il lance la partie, puis la joue ; négatif : il s'arrête
    salon_robot(p, adresse: f64) { if adresse >= 0. { p.s.lancer(); } p.s.jeu.robot(adresse); }
}
/// # Safety
/// `p` vient de `salon_ouvrir` ; ne plus s'en servir ensuite
#[unsafe(no_mangle)] pub unsafe extern "C" fn salon_fermer(p: *mut Salon) { if !p.is_null() { let p = unsafe { Box::from_raw(p) }; p.s.c.son.vider(); } }
/// # Safety
/// `s` vient d'une fonction de ce fichier
#[unsafe(no_mangle)] pub unsafe extern "C" fn salon_oublier(s: *mut c_char) { if !s.is_null() { drop(unsafe { CString::from_raw(s) }); } }
