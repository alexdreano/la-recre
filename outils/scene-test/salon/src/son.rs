//! Le son des jeux sans navigateur : les mêmes gestes que `games/*/son.js` (ton, bruit, corde, tambour), les musiques enregistrées, une salle qui résonne, un limiteur.
//! Les jeux appellent `Son` depuis le fil principal ; l'appareil réclame des échantillons à `Orgue::remplir`, depuis son propre fil. Entre les deux, une file de messages.
use std::{collections::HashMap, f64::consts::TAU, sync::{Arc, Mutex, atomic::{AtomicBool, AtomicU64, Ordering::Relaxed}}};
pub fn midi(n: f64) -> f64 { 440. * 2f64.powf((n - 69.) / 12.) }

#[derive(Clone, Copy, PartialEq, Debug)] pub enum Forme { Rond, Triangle, Carre, Scie }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Filtre { Grave, Aigu, Bande }
/// par où passe un son : bruitages, musique du jeu, ou tout droit vers la sortie
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Bus { Jeu, Musique, Porte, Direct, /// musique avec un peu de salle, que `Son::doux` fait entrer et sortir en fondu
    Doux }
/// une note : de `f` à `vers`. `t` : instant donné par `Son::maintenant`, sinon tout de suite ; `at` : retard en secondes
#[derive(Clone, Copy, Debug)] pub struct Ton { pub f: f64, pub vers: f64, pub forme: Forme, pub dur: f64, pub vol: f64, pub at: f64, pub t: Option<f64>, pub attaque: f64, /// monte et redescend tout droit, comme une nappe, au lieu de s'éteindre comme une cloche
    pub nappe: bool, pub salle: bool, pub bus: Bus }
pub const TON: Ton = Ton { f: 440., vers: 0., forme: Forme::Rond, dur: 0.1, vol: 0.2, at: 0., t: None, attaque: 0.004, nappe: false, salle: false, bus: Bus::Jeu };
/// un souffle bref, filtré
#[derive(Clone, Copy, Debug)] pub struct Bruit { pub f: f64, pub vers: f64, pub filtre: Filtre, pub q: f64, pub dur: f64, pub vol: f64, pub at: f64, pub t: Option<f64>, pub attaque: f64, pub salle: bool, pub bus: Bus }
pub const BRUIT: Bruit = Bruit { f: 2000., vers: 0., filtre: Filtre::Aigu, q: 0.8, dur: 0.1, vol: 0.2, at: 0., t: None, attaque: 0.002, salle: false, bus: Bus::Jeu };
/// un enregistrement joué une fois : `debut` et `long` en secondes dans la bande, `pas` : vitesse de lecture ; après `tenue`, il s'éteint en `lache`
#[derive(Clone)] pub struct Lecture { pub bande: Arc<Bande>, pub debut: f64, pub long: f64, pub pas: f64, pub vol: f64, pub t: f64, pub tenue: f64, pub lache: f64, pub cote: f64, pub sec: f64, pub salle: f64, pub grave: f64, pub bus: Bus, pub famille: u8 }
/// des échantillons, une ou deux voies entrelacées
pub struct Bande { pub taux: f64, pub voies: usize, pub v: Vec<f32> }
impl Bande {
    /// décalage de décodage : un « top » est gravé à un dixième de seconde du début de certaines bandes
    pub fn decalage(&self) -> f64 { let (mut m, mut o) = (0f32, 0); for (i, c) in self.v.chunks_exact(self.voies).take((self.taux * 0.3) as usize).enumerate() { if c[0].abs() > m { m = c[0].abs(); o = i; } } if m > 0.3 { o as f64 / self.taux - 0.1 } else { 0. } }
    fn long(&self) -> f64 { (self.v.len() / self.voies) as f64 }
    fn lire(&self, p: f64) -> (f32, f32) { let n = self.v.len() / self.voies; let i = p as usize; if i + 1 >= n { return (0., 0.); } let k = (p - i as f64) as f32; let l = |c: usize| { let a = self.v[i * self.voies + c]; a + (self.v[(i + 1) * self.voies + c] - a) * k }; let g = l(0); (g, if self.voies > 1 { l(1) } else { g }) }
}
/// la musique voulue : une bande, une boucle, un volume. `fondu` : secondes pour passer d'un morceau à l'autre
#[derive(Clone)] struct Air { nom: String, bande: Option<Arc<Bande>>, /// une seconde bande, jouée avec la première, qui monte avec `Son::plein`
    avec: Option<String>, plein: Option<Arc<Bande>>, debut: f64, long: f64, fondu: f64, /// quand elle part, sur l'horloge du son ; et jouée une seule fois
    t: f64, une: bool }
enum Ordre { Ton(Ton, f64), Bruit(Bruit, f64), Lire(Lecture), Relacher(f64, f64, u8), Air(Option<Air>), Niveau(f64, f64), Plein(f64, f64), Souffle(usize, Filtre, f64, f64, f64, f64), Ronfle([f64; 4]), Reglage(u8), Doux(bool), Vider }

/// ce que tient un jeu
#[derive(Clone)] pub struct Son { file: Arc<Mutex<Vec<Ordre>>>, temps: Arc<AtomicU64>, joue: Arc<AtomicBool>, taux: f64, des: Arc<Mutex<(u64, HashMap<(u32, u32), Arc<Bande>>)>>, bandes: Arc<Mutex<Bandes>> }
#[derive(Default)] struct Bandes { pretes: HashMap<String, Arc<Bande>>, voulues: Vec<String>, demandees: Vec<String>, air: Option<Air> }
impl Son {
    fn dire(&self, o: Ordre) { if self.joue.load(Relaxed) && let Ok(mut f) = self.file.lock() && f.len() < 4000 { f.push(o); } }
    /// l'horloge du son, en secondes
    pub fn maintenant(&self) -> f64 { self.temps.load(Relaxed) as f64 / self.taux }
    pub fn hasard(&self) -> f64 { let mut d = self.des.lock().unwrap(); d.0 = d.0.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407); (d.0 >> 11) as f64 / (1u64 << 53) as f64 }
    pub fn ton(&self, o: Ton) { self.dire(Ordre::Ton(o, o.t.unwrap_or_else(|| self.maintenant()) + o.at)); }
    pub fn bruit(&self, o: Bruit) { self.dire(Ordre::Bruit(o, o.t.unwrap_or_else(|| self.maintenant()) + o.at)); }
    pub fn lire(&self, l: Lecture) { self.dire(Ordre::Lire(l)); }
    /// les enregistrements de ces familles (un bit chacune) s'éteignent à l'instant `t`
    pub fn relacher(&self, t: f64, lache: f64, familles: u8) { self.dire(Ordre::Relacher(t, lache, familles)); }
    /// un souffle qui dure : `rang` de 0 à 3 ; fréquence, largeur et volume glissent vers ces valeurs en `tau` secondes
    pub fn souffle(&self, rang: usize, filtre: Filtre, f: f64, q: f64, vol: f64, tau: f64) { self.dire(Ordre::Souffle(rang, filtre, f, q, vol, tau)); }
    /// un moteur qui tourne : sa note, son volume, l'ouverture du filtre, et le temps pour y venir
    pub fn ronfle(&self, f: f64, vol: f64, coupe: f64, tau: f64) { self.dire(Ordre::Ronfle([f, vol, coupe, tau])); }
    pub fn taire_souffles(&self) { self.ronfle(60., 0., 400., 0.05); for k in 0..4 { self.souffle(k, Filtre::Bande, 300., 0.7, 0., 0.06); } }
    /// corde pincée, gardée d'une fois sur l'autre
    pub fn corde(&self, f: f64, vol: f64, clair: f64, at: f64, t: Option<f64>, bus: Bus) {
        let cle = ((f * 10.) as u32, (clair * 100.) as u32); let deja = self.des.lock().unwrap().1.get(&cle).cloned();
        let bande = deja.unwrap_or_else(|| { let (sr, dur) = (44100., 1.4); let n = ((sr / f).round() as usize).max(2); let long = (sr * dur) as usize; let mut d = 0.; let mut a: Vec<f64> = (0..n).map(|_| { d += (self.hasard() * 2. - 1. - d) * clair; d }).collect(); let v = (0..long).map(|i| { let k = i % n; let s = a[k]; a[k] = (s + a[(k + 1) % n]) * 0.4985; (s * ((long - i) as f64 / (sr * 0.1)).min(1.)) as f32 }).collect(); let b = Arc::new(Bande { taux: sr, voies: 1, v }); let mut g = self.des.lock().unwrap(); if g.1.len() > 160 { g.1.clear(); } g.1.insert(cle, b.clone()); b });
        self.lire(Lecture { bande, debut: 0., long: 1.4, pas: 1., vol, t: t.unwrap_or_else(|| self.maintenant()) + at, tenue: 9., lache: 0.1, cote: 0., sec: 1., salle: 1., grave: 0., bus, famille: 0 });
    }
    /// joue ce fichier en boucle, dès qu'il est prêt
    pub fn air(&self, nom: &str, debut: f64, long: f64, fondu: f64) { self.airs(nom, None, debut, long, fondu); }
    /// le même, avec une seconde bande
    pub fn airs(&self, nom: &str, avec: Option<&str>, debut: f64, long: f64, fondu: f64) { let a = { let mut b = self.bandes.lock().unwrap(); b.vouloir(nom); if let Some(q) = avec { b.vouloir(q); } let a = Air { nom: nom.into(), bande: b.pretes.get(nom).cloned(), avec: avec.map(|q| q.into()), plein: avec.and_then(|q| b.pretes.get(q).cloned()), debut, long, fondu, t: 0., une: false }; b.air = Some(a.clone()); let (g, h) = (a.nom.clone(), a.avec.clone().unwrap_or_default()); if b.pretes.len() > 2 { b.pretes.retain(|n, _| *n == g || *n == h || !n.contains("/musique/") || n.contains("#")); b.demandees.retain(|n| *n == g || *n == h || n.contains('#')); } a }; self.dire(Ordre::Air(Some(a))); }
    pub fn silence(&self) { self.bandes.lock().unwrap().air = None; self.dire(Ordre::Air(None)); }
    /// la part de la seconde bande, de 0 à 1 ; `tau` : le temps pour y venir
    pub fn plein(&self, v: f64) { self.dire(Ordre::Plein(v, 1.6)); } pub fn plein_en(&self, v: f64, tau: f64) { self.dire(Ordre::Plein(v, tau)); }
    /// joue une bande déjà prête une seule fois, à partir de la seconde `debut`, à l'instant `t` exactement : la musique d'un jeu de rythme. Faux si elle n'est pas prête
    pub fn caler(&self, nom: &str, avec: Option<&str>, debut: f64, t: f64) -> bool { let a = { let mut b = self.bandes.lock().unwrap(); let Some(bande) = b.pretes.get(nom).cloned() else { return false }; let plein = avec.and_then(|q| b.pretes.get(q).cloned()); b.air = None; Air { nom: format!("{nom}@{t}"), bande: Some(bande), avec: None, plein, debut, long: 1e9, fondu: 0.1, t, une: true } }; self.dire(Ordre::Air(Some(a))); true }
    /// volume de la musique enregistrée
    pub fn niveau(&self, v: f64) { self.dire(Ordre::Niveau(v, 0.33)); } /// en `tau` secondes : 0.01 la coupe net
    pub fn niveau_en(&self, v: f64, tau: f64) { self.dire(Ordre::Niveau(v, tau)); }
    /// demande un enregistrement à garder ; `#` devant son nom : il ne sera pas jeté quand la musique change
    pub fn vouloir(&self, nom: &str) { self.bandes.lock().unwrap().vouloir(nom); }
    pub fn bande(&self, nom: &str) -> Option<Arc<Bande>> { self.bandes.lock().unwrap().pretes.get(nom).cloned() }
    pub fn doux(&self, oui: bool) { self.dire(Ordre::Doux(oui)); }
    /// 0 : musique et sons ; 1 : sons du jeu ; 2 : rien
    pub fn regler(&self, r: u8) { self.dire(Ordre::Reglage(r)); }
    /// le jeu se ferme : tout s'arrête et les enregistrements sont rendus
    pub fn vider(&self) { *self.bandes.lock().unwrap() = Bandes::default(); self.dire(Ordre::Vider); }
    /* ── pour l'application, qui sait décoder les fichiers ── */
    pub fn a_decoder(&self) -> Vec<String> { std::mem::take(&mut self.bandes.lock().unwrap().voulues) }
    pub fn fournir(&self, nom: &str, b: Bande) { let a = { let mut g = self.bandes.lock().unwrap(); if !g.demandees.iter().any(|n| n == nom) { return; } let b = Arc::new(b); g.pretes.insert(nom.into(), b.clone()); match &mut g.air { Some(a) if a.nom == nom => { a.bande = Some(b); Some(a.clone()) } Some(a) if a.avec.as_deref() == Some(nom) => { a.plein = Some(b); Some(a.clone()) } _ => None } }; if let Some(a) = a { self.dire(Ordre::Air(Some(a))); } }
}
impl Bandes { fn vouloir(&mut self, nom: &str) { if !self.demandees.iter().any(|n| n == nom) { self.demandees.push(nom.into()); self.voulues.push(nom.into()); } } }

/// filtre du second ordre, comme ceux du navigateur
#[derive(Clone, Copy, Default)] struct Tamis { b: [f64; 3], a: [f64; 2], x: [f64; 2], y: [f64; 2] }
impl Tamis {
    fn regler(&mut self, k: Filtre, f: f64, q: f64, sr: f64) { let w = TAU * (f / sr).clamp(1e-4, 0.49); let (s, c) = w.sin_cos(); let al = s / (2. * if k == Filtre::Bande { q.max(1e-3) } else { 10f64.powf(q / 20.) }); let n = 1. + al; self.b = match k { Filtre::Grave => [(1. - c) / 2. / n, (1. - c) / n, (1. - c) / 2. / n], Filtre::Aigu => [(1. + c) / 2. / n, -(1. + c) / n, (1. + c) / 2. / n], Filtre::Bande => [al / n, 0., -al / n] }; self.a = [-2. * c / n, (1. - al) / n]; }
    fn passer(&mut self, v: f64) -> f64 { let y = self.b[0] * v + self.b[1] * self.x[0] + self.b[2] * self.x[1] - self.a[0] * self.y[0] - self.a[1] * self.y[1]; self.x = [v, self.x[0]]; self.y = [y, self.y[0]]; y }
}
enum Corps { Ton(Forme, f64), Bruit(Filtre, f64, Tamis, usize) }
struct Voix { t: u64, i: u64, n: u64, a: f64, vol: f64, f: f64, k: f64, corps: Corps, nappe: bool, salle: bool, bus: Bus }
impl Voix { fn force(&self, i: f64, sr: f64) -> f64 { if self.nappe { let x = i / self.n as f64; return self.vol * if x < 0.296 { x / 0.296 } else if x < 0.555 { 1. - 0.3 * (x - 0.296) / 0.259 } else { 0.7 * (1. - x) / 0.445 }; } let (a, d) = (self.a * sr, self.n as f64); if i < a { 1e-4 + (self.vol - 1e-4) * i / a.max(1.) } else { self.vol * (1e-4f64 / self.vol.max(1e-4)).powf((i - a) / (d - a).max(1.)) } } }
struct Note { l: Lecture, p: f64, g: f64, grave: Tamis, fin: u64, lache: f64, t: u64, reste: f64 }
struct Fil { f: Filtre, freq: [f64; 2], q: f64, vol: [f64; 2], tau: f64, tamis: Tamis, i: usize }
/// scie, carré une octave plus bas, triangle une quinte plus haut, derrière un filtre grave
struct Ronfle { ph: [f64; 3], de: [f64; 3], vers: [f64; 4], tamis: Tamis }
struct Piste { part: u64, a: Air, p: f64, g: f64, but: f64, tau: f64, meurt: bool }
/// la salle : huit retards qui se répondent, amortis dans l'aigu ; à peu près la réverbération de 1,8 seconde de son.js
struct Salle { l: [Vec<f32>; 8], i: [usize; 8], bas: [f32; 8] }
impl Salle {
    fn neuve(sr: f64) -> Salle { let ms = [23.3, 29.7, 34.1, 37.9, 41.9, 46.3, 53.1, 59.7]; Salle { l: ms.map(|m| vec![0.; (m * sr / 1000.) as usize]), i: [0; 8], bas: [0.; 8] } }
    fn passer(&mut self, g: f32, d: f32) -> (f32, f32) { let mut o = [0f32; 8]; for k in 0..8 { let v = self.l[k][self.i[k]]; self.bas[k] += (v - self.bas[k]) * 0.62; o[k] = self.bas[k]; } let s = o.iter().sum::<f32>() * 0.25; for k in 0..8 { let n = self.l[k].len(); let r = 0.001f32.powf(n as f32 / 48000. / 1.25); self.l[k][self.i[k]] = (o[k] - s) * r + if k % 2 == 0 { g } else { d }; self.i[k] = (self.i[k] + 1) % n; } ((o[0] + o[2] - o[4] + o[6]) * 0.5, (o[1] - o[3] + o[5] + o[7]) * 0.5) }
}

pub struct Orgue { sr: f64, n: u64, file: Arc<Mutex<Vec<Ordre>>>, temps: Arc<AtomicU64>, voix: Vec<Voix>, notes: Vec<Note>, pistes: Vec<Piste>, niveau: f64, plein: [f64; 3], fils: [Option<Fil>; 4], ronfle: Option<Ronfle>, bruit: Vec<f32>, salle: Salle, env: f64, porte: [f64; 2], maitre: [f64; 2], doux: [f64; 2] }
/// l'orgue pour l'appareil, le son pour les jeux
pub fn ouvrir(taux: f64) -> (Orgue, Son) {
    let (file, temps) = (Arc::new(Mutex::new(vec![])), Arc::new(AtomicU64::new(0))); let mut g = 0x2545_f491_4f6c_dd1du64; let bruit = (0..(taux * 2.) as usize).map(|_| { g ^= g << 13; g ^= g >> 7; g ^= g << 17; ((g >> 40) as f32 / (1u64 << 24) as f32) * 2. - 1. }).collect();
    (Orgue { sr: taux, n: 0, file: file.clone(), temps: temps.clone(), voix: vec![], notes: vec![], pistes: vec![], niveau: 0.8, plein: [0., 0., 1.6], fils: [None, None, None, None], ronfle: None, bruit, salle: Salle::neuve(taux), env: 0., porte: [1.; 2], maitre: [0.8; 2], doux: [0.; 2] }, Son { file, temps, joue: Arc::new(AtomicBool::new(true)), taux, des: Arc::new(Mutex::new((g, HashMap::new()))), bandes: Default::default() })
}
impl Son { pub fn permettre(&self, oui: bool) { self.joue.store(oui, Relaxed); } }
impl Orgue {
    fn suivre(&mut self) {
        let ordres = match self.file.try_lock() { Ok(mut f) => std::mem::take(&mut *f), Err(_) => return }; let sr = self.sr; let quand = |t: f64, n: u64| ((t * sr) as u64).max(n);
        for o in ordres { match o {
            Ordre::Ton(o, t) => { let n = (o.dur * sr) as u64; if n > 0 && self.voix.len() < 240 { let k = if o.vers > 0. { (o.vers.max(1.) / o.f).ln() / n as f64 } else { 0. }; self.voix.push(Voix { t: quand(t, self.n), i: 0, n, a: o.attaque.min(o.dur), vol: o.vol, f: o.f, k, corps: Corps::Ton(o.forme, 0.), nappe: o.nappe, salle: o.salle, bus: o.bus }); } }
            Ordre::Bruit(o, t) => { let n = (o.dur * sr) as u64; if n > 0 && self.voix.len() < 240 { let k = if o.vers > 0. { (o.vers / o.f).ln() / n as f64 } else { 0. }; let i = (t.fract() * 7919.) as usize * 131 % self.bruit.len(); self.voix.push(Voix { t: quand(t, self.n), i: 0, n, a: o.attaque.min(o.dur), vol: o.vol, f: o.f, k, corps: Corps::Bruit(o.filtre, o.q, Tamis::default(), i), nappe: false, salle: o.salle, bus: o.bus }); } }
            Ordre::Lire(l) => if self.notes.len() < 160 { let t = quand(l.t, self.n); let mut grave = Tamis::default(); if l.grave > 0. { grave.regler(Filtre::Grave, l.grave, 0.3, sr); } self.notes.push(Note { p: l.debut * l.bande.taux, g: l.vol, grave, fin: t + (l.tenue * sr) as u64, lache: l.lache, t, reste: l.long * l.bande.taux, l }); },
            Ordre::Relacher(t, lache, f) => { let t = quand(t, self.n); for v in &mut self.notes { if v.l.famille & f != 0 && v.t < t && v.fin > t { v.fin = t; v.lache = lache; } } }
            Ordre::Air(None) => for p in &mut self.pistes { p.meurt = true; p.but = 0.; p.tau = 0.15; },
            Ordre::Air(Some(a)) => { if let Some(p) = self.pistes.iter_mut().find(|p| !p.meurt && p.a.nom == a.nom) { p.a.plein = a.plein; continue; } if a.bande.is_none() { continue; } for p in &mut self.pistes { p.meurt = true; p.but = 0.; p.tau = a.fondu / 4.; } let b = a.bande.as_ref().unwrap(); let (part, tau) = if a.une { (quand(a.t, self.n), 0.01) } else { (0, 0.5) }; self.pistes.push(Piste { part, p: a.debut * b.taux, g: 0., but: self.niveau, tau, meurt: false, a }); }
            Ordre::Niveau(v, tau) => if v != self.niveau { self.niveau = v; for p in self.pistes.iter_mut().filter(|p| !p.meurt) { p.but = v; p.tau = tau; } },
            Ordre::Plein(v, tau) => { self.plein[1] = v; self.plein[2] = tau; }
            Ordre::Souffle(k, f, fr, q, vol, tau) => { let Some(c) = self.fils.get_mut(k) else { continue }; match c { Some(c) => { c.f = f; c.freq[1] = fr; c.q = q; c.vol[1] = vol; c.tau = tau; } None if vol > 0. => *c = Some(Fil { f, freq: [fr; 2], q, vol: [0., vol], tau, tamis: Tamis::default(), i: k * 9973 }), None => {} } }
            Ordre::Ronfle(v) => match &mut self.ronfle { Some(r) => r.vers = v, None if v[1] > 0. => self.ronfle = Some(Ronfle { ph: [0.; 3], de: [v[0], 0., v[2]], vers: v, tamis: Tamis::default() }), None => {} },
            Ordre::Reglage(r) => { self.porte[1] = if r == 0 { 1. } else { 0. }; self.maitre[1] = if r == 2 { 0. } else { 0.8 }; }
            Ordre::Doux(v) => { self.doux[1] = if v { 1. } else { 0. }; }
            Ordre::Vider => { self.doux[1] = 0.; self.voix.clear(); self.notes.clear(); self.fils = [None, None, None, None]; self.ronfle = None; for p in &mut self.pistes { p.meurt = true; p.but = 0.; p.tau = 0.08; } }
        } }
    }
    /// écrit la suite du son, gauche et droite séparées
    pub fn remplir(&mut self, gauche: &mut [f32], droite: &mut [f32]) { let mut i = 0; while i < gauche.len() { let n = (gauche.len() - i).min(64); self.suivre(); self.bloc(&mut gauche[i..i + n], &mut droite[i..i + n]); i += n; } }
    fn bloc(&mut self, gauche: &mut [f32], droite: &mut [f32]) {
        let (sr, l, n0) = (self.sr, gauche.len(), self.n); // jeu, porte de la musique, direct, salle du jeu, salle de la musique : gauche et droite
        let mut m = [[[0f64; 2]; 64]; 6]; const JEU: usize = 0; const PORTE: usize = 1; const SALLE: usize = 2; const SALLE_M: usize = 3; const DOUX: usize = 4; const SALLE_D: usize = 5;
        let ranger = |b: Bus| match b { Bus::Jeu => (JEU, 0.9, SALLE), Bus::Musique => (PORTE, 0.5, SALLE_M), Bus::Porte => (PORTE, 1., SALLE_M), Bus::Direct => (JEU, 1., SALLE), Bus::Doux => (DOUX, 0.5, SALLE_D) }; let doux = self.doux[0]; let lent_d = 1. - (-(l as f64) / (if self.doux[1] > doux { 0.35 } else { 0.12 } * sr)).exp(); self.doux[0] += (self.doux[1] - doux) * lent_d; let fondu: [f64; 64] = std::array::from_fn(|x| doux + (self.doux[0] - doux) * x as f64 / l as f64);
        for v in &mut self.voix { let (b, g, s) = ranger(v.bus); let depart = v.t.saturating_sub(n0).min(l as u64) as usize; for x in depart..l { if v.i >= v.n { break; } let i = v.i as f64; let f = v.f * (v.k * i).exp(); let o = match &mut v.corps {
                Corps::Ton(k, ph) => { let d = f / sr; *ph = (*ph + d).fract(); let p = *ph; let coin = |t: f64| if t < d { let t = t / d; t + t - t * t - 1. } else if t > 1. - d { let t = (t - 1.) / d; t * t + t + t + 1. } else { 0. }; match k { Forme::Rond => (p * TAU).sin(), Forme::Triangle => 1. - 4. * ((p + 0.25).fract() - 0.5).abs(), Forme::Scie => 2. * p - 1. - coin(p), Forme::Carre => (if p < 0.5 { 1. } else { -1. }) + coin(p) - coin((p + 0.5).fract()) } }
                Corps::Bruit(k, q, t, r) => { if v.i % 16 == 0 { t.regler(*k, f, *q, sr); } *r = (*r + 1) % self.bruit.len(); t.passer(self.bruit[*r] as f64) } };
            let a = v.force(i, sr); v.i += 1; let o = o * a; m[b][x][0] += o * g; m[b][x][1] += o * g; if v.salle { m[s][x][0] += o; m[s][x][1] += o; } } }
        self.voix.retain(|v| v.i < v.n); for x in 0..l { for c in 0..2 { let d = m[DOUX][x][c] * fondu[x]; m[PORTE][x][c] += d; m[SALLE_M][x][c] += d * 0.22 + m[SALLE_D][x][c] * fondu[x]; } }
        for v in &mut self.notes { let (b, g, s) = ranger(v.l.bus); let pas = v.l.pas * v.l.bande.taux / sr; let depart = v.t.saturating_sub(n0).min(l as u64) as usize; let (pg, pd) = if v.l.cote == 0. { (1., 1.) } else { let a = (v.l.cote + 1.) * std::f64::consts::FRAC_PI_4; (a.cos(), a.sin()) }; let eteint = (-1. / (v.lache.max(0.005) * sr)).exp(); for x in depart..l { if v.reste <= 0. || v.g < 1e-5 { v.g = 0.; break; } if n0 + x as u64 >= v.fin { v.g *= eteint; } let (a, _) = v.l.bande.lire(v.p); v.p += pas; v.reste -= pas; let mut o = a as f64 * v.g; if v.l.grave > 0. { o = v.grave.passer(o); } m[b][x][0] += o * g * v.l.sec * pg; m[b][x][1] += o * g * v.l.sec * pd; m[s][x][0] += o * v.l.salle * pg; m[s][x][1] += o * v.l.salle * pd; } }
        self.notes.retain(|v| v.g > 1e-5 && v.reste > 0.);
        for c in self.fils.iter_mut().flatten() { let k = 1. - (-1. / (c.tau.max(0.005) * sr)).exp(); for x in 0..l { c.vol[0] += (c.vol[1] - c.vol[0]) * k; c.freq[0] += (c.freq[1] - c.freq[0]) * k; if x % 16 == 0 { c.tamis.regler(c.f, c.freq[0], c.q, sr); } c.i = (c.i + 1) % self.bruit.len(); let o = c.tamis.passer(self.bruit[c.i] as f64) * c.vol[0] * 0.9; m[JEU][x][0] += o; m[JEU][x][1] += o; } }
        if let Some(r) = &mut self.ronfle { let k = 1. - (-1. / (r.vers[3].max(0.005) * sr)).exp(); for x in 0..l { for i in 0..3 { r.de[i] += (r.vers[i] - r.de[i]) * k; } if x % 16 == 0 { r.tamis.regler(Filtre::Grave, r.de[2], 1., sr); } for (p, m) in r.ph.iter_mut().zip([1., 0.5, 1.5]) { *p = (*p + r.de[0] * m / sr).fract(); } let [a, b, c] = r.ph; let o = (2. * a - 1.) * 0.3 + if b < 0.5 { 0.16 } else { -0.16 } + (1. - 4. * (c - 0.5).abs()) * 0.5; let o = r.tamis.passer(o) * r.de[1] * 0.9; m[JEU][x][0] += o; m[JEU][x][1] += o; } if r.vers[1] == 0. && r.de[1] < 1e-5 { self.ronfle = None; } }
        for p in &mut self.pistes { let Some(b) = p.a.bande.clone() else { continue }; let pas = b.taux / sr; let fin = ((p.a.debut + p.a.long) * b.taux).min(b.long() - 1.); let k = 1. - (-1. / (p.tau.max(0.01) * sr)).exp(); let depart = p.part.saturating_sub(n0).min(l as u64) as usize; for v in &mut m[PORTE][depart..l] { p.g += (p.but - p.g) * k; let (mut g, mut d) = b.lire(p.p); if let Some(q) = &p.a.plein { let (a, z) = q.lire(p.p); let k = self.plein[0] as f32; g += a * k; d += z * k; } v[0] += g as f64 * p.g * 0.5; v[1] += d as f64 * p.g * 0.5; p.p += pas; if p.p >= fin { if p.a.une { p.meurt = true; p.g = 0.; break; } p.p -= p.a.long * b.taux; } } }
        self.plein[0] += (self.plein[1] - self.plein[0]) * (1. - (-(l as f64) / (self.plein[2].max(0.01) * sr)).exp()); self.pistes.retain(|p| !p.meurt || p.g > 1e-4);
        // la salle, les réglages, puis le compresseur : seuil −14 dB, genou de 30 dB, rapport 5, comme son.js
        let lent = 1. - (-1. / (0.03 * sr)).exp(); let (vite, relache) = (1. - (-1. / (0.003 * sr)).exp(), 1. - (-1. / (0.25 * sr)).exp());
        let courbe = |db: f64| { let g = 30.; let d = db + 14.; if d <= 0. { 0. } else if d < g { let p = 0.8 * d * d / (2. * g); -p } else { -(0.8 * (d - g / 2.)) } }; let plein = 10f64.powf(-courbe(0.) / 20. * 0.6);
        for x in 0..l { self.porte[0] += (self.porte[1] - self.porte[0]) * lent; self.maitre[0] += (self.maitre[1] - self.maitre[0]) * lent; let po = self.porte[0]; let r = self.salle.passer((m[SALLE][x][0] + m[SALLE_M][x][0] * po) as f32, (m[SALLE][x][1] + m[SALLE_M][x][1] * po) as f32);
            let s: [f64; 2] = std::array::from_fn(|c| (m[JEU][x][c] + m[PORTE][x][c] * po + [r.0, r.1][c] as f64 * 0.35 * 0.55) * self.maitre[0]); let haut = s[0].abs().max(s[1].abs()); self.env += (haut - self.env) * if haut > self.env { vite } else { relache }; let k = 10f64.powf(courbe(20. * self.env.max(1e-6).log10()) / 20.) * plein; let doux = |v: f64| if v.abs() < 0.9 { v } else { v.signum() * (0.9 + 0.1 * ((v.abs() - 0.9) * 10.).tanh()) }; gauche[x] = doux(s[0] * k) as f32; droite[x] = doux(s[1] * k) as f32; }
        self.n += l as u64; self.temps.store(self.n, Relaxed);
    }
}

/// les musiques enregistrées d'un jeu (`games/<jeu>/musique/<air>.m4a`), une à la fois, en boucle : (nom, durée de la boucle en secondes). Chaque fichier a un quart de seconde de marge au début
pub struct Disque { s: Son, jeu: &'static str, airs: &'static [(&'static str, f64)], fondu: f64, ici: &'static str }
impl Disque {
    pub fn nouveau(s: &Son, jeu: &'static str, airs: &'static [(&'static str, f64)], fondu: f64) -> Disque { Disque { s: s.clone(), jeu, airs, fondu, ici: "" } }
    /// met cet air, s'il ne joue pas déjà ; au volume donné par `niveau`
    pub fn air(&mut self, nom: &str) { let Some((n, d)) = self.airs.iter().find(|a| a.0 == nom) else { return }; if self.ici != *n { self.ici = n; self.s.air(&format!("{}/musique/{n}.m4a", self.jeu), 0.25, *d, self.fondu); } }
    pub fn niveau(&self, v: f64) { self.s.niveau(v); }
    /// met cet air et sa seconde bande, `<air>-plein.m4a`
    pub fn double(&mut self, nom: &str) { self.avec(nom, "plein"); } /// la même chose, quand la seconde bande a un autre nom
    pub fn avec(&mut self, nom: &str, suite: &str) { let Some((n, d)) = self.airs.iter().find(|a| a.0 == nom) else { return }; if self.ici != *n { self.ici = n; self.s.airs(&format!("{}/musique/{n}.m4a", self.jeu), Some(&format!("{}/musique/{n}-{suite}.m4a", self.jeu)), 0.25, *d, self.fondu); } }
    pub fn taire(&mut self) { self.ici = ""; self.s.silence(); }
}
/// les bruits que tous les jeux partagent dans son.js
impl Son {
    pub fn pas(&self) { let f = 700. + self.hasard() * 300.; self.bruit(Bruit { dur: 0.03, vol: 0.03, filtre: Filtre::Bande, f, ..BRUIT }); }
    pub fn clic(&self) { self.ton(Ton { f: 520., forme: Forme::Carre, dur: 0.05, vol: 0.09, ..TON }); }
    pub fn bon(&self) { self.ton(Ton { f: 520., forme: Forme::Carre, dur: 0.06, vol: 0.1, ..TON }); self.ton(Ton { f: 780., forme: Forme::Carre, dur: 0.1, vol: 0.1, at: 0.06, ..TON }); }
    pub fn non(&self) { self.ton(Ton { f: 170., forme: Forme::Scie, dur: 0.12, vol: 0.12, ..TON }); self.ton(Ton { f: 130., forme: Forme::Scie, dur: 0.18, vol: 0.12, at: 0.1, ..TON }); }
    pub fn alerte(&self) { self.ton(Ton { f: 900., forme: Forme::Carre, dur: 0.08, vol: 0.14, ..TON }); self.ton(Ton { f: 1350., forme: Forme::Carre, dur: 0.22, vol: 0.14, at: 0.08, ..TON }); }
    pub fn taiko(&self, vol: f64, f: f64, t: Option<f64>, bus: Bus) { self.ton(Ton { f: f * 1.7, vers: f * 0.55, dur: 0.5, vol, t, salle: true, bus, ..TON }); self.bruit(Bruit { dur: 0.05, vol: vol * 0.35, filtre: Filtre::Grave, f: 900., t, bus, ..BRUIT }); }
}

/// des pas réguliers, donnés un peu d'avance : `(numéro, instant)`
pub struct Mesure { pub bpm: f64, div: f64, n: u32, t: Option<f64> }
impl Mesure {
    pub fn nouvelle(bpm: f64, div: f64) -> Mesure { Mesure { bpm, div, n: 0, t: None } }
    pub fn arreter(&mut self) { self.t = None; self.n = 0; }
    pub fn suivre(&mut self, s: &Son, mut pas: impl FnMut(u32, f64)) { let m = s.maintenant(); let mut t = self.t.unwrap_or(m + 0.08); if (m - t).abs() > 0.5 { t = m + 0.05; } while t < m + 0.16 { pas(self.n, t); self.n += 1; t += 60. / self.bpm / self.div; } self.t = Some(t); }
}

#[cfg(test)] mod essais { use super::*;
    fn jouer(o: &mut Orgue, s: f64) -> Vec<f32> { let n = (s * o.sr) as usize; let (mut g, mut d) = (vec![0.; n], vec![0.; n]); for (a, b) in g.chunks_mut(512).zip(d.chunks_mut(512)) { o.remplir(a, b); } g }
    fn fort(v: &[f32]) -> f32 { (v.iter().map(|x| x * x).sum::<f32>() / v.len() as f32).sqrt() }
    #[test] fn un_ton_sonne_puis_se_tait() { let (mut o, s) = ouvrir(48000.); s.ton(Ton { f: 440., dur: 0.2, ..TON }); let v = jouer(&mut o, 0.6); assert!(fort(&v[..6000]) > 0.02); assert!(fort(&v[20000..]) < 1e-4); let c = v[..4800].windows(2).filter(|w| w[0] < 0. && w[1] >= 0.).count(); assert!((42..=46).contains(&c), "{c}"); }
    #[test] fn rien_ne_sature_ni_ne_deraille() { let (mut o, s) = ouvrir(48000.); for i in 0..200 { s.ton(Ton { f: 100. + i as f64 * 9., forme: Forme::Scie, vol: 0.9, dur: 1., salle: true, ..TON }); s.bruit(Bruit { vol: 0.9, dur: 1., vers: 300., salle: true, ..BRUIT }); } s.souffle(0, Filtre::Bande, 400., 0.6, 0.5, 0.05); let v = jouer(&mut o, 4.); assert!(v.iter().all(|x| x.is_finite() && x.abs() <= 1.)); }
    #[test] fn le_moteur_tourne_puis_se_tait() { let (mut o, s) = ouvrir(48000.); s.ronfle(90., 0.08, 700., 0.05); let v = jouer(&mut o, 0.5); assert!(fort(&v[12000..]) > 1e-3); s.taire_souffles(); jouer(&mut o, 1.); assert!(fort(&jouer(&mut o, 0.2)) < 1e-4); }
    #[test] fn une_bande_part_a_l_heure() { let (mut o, s) = ouvrir(48000.); let b = Bande { taux: 48000., voies: 1, v: vec![0.5; 48000] }; s.vouloir("a"); s.a_decoder(); assert!(!s.caler("a", None, 0., 0.5)); s.fournir("a", b); assert!(s.caler("a", None, 0.25, 0.5)); let v = jouer(&mut o, 2.); let de = v.iter().position(|x| x.abs() > 1e-4).unwrap() as f64 / 48000.; assert!((de - 0.5).abs() < 0.002, "{de}"); assert!(v[48000 * 13 / 10..].iter().all(|x| x.abs() < 1e-3)); }
    #[test] fn la_salle_s_eteint() { let (mut o, s) = ouvrir(48000.); s.ton(Ton { salle: true, ..TON }); jouer(&mut o, 0.3); let a = fort(&jouer(&mut o, 0.3)); assert!(a > 1e-4, "{a}"); jouer(&mut o, 2.5); assert!(fort(&jouer(&mut o, 0.3)) < a / 100.); }
    #[test] fn la_musique_boucle_et_change() { let (mut o, s) = ouvrir(48000.); let b = |v: f32| Bande { taux: 44100., voies: 2, v: vec![v; 44100 * 4] }; s.air("a", 0.5, 1., 1.6); assert_eq!(s.a_decoder(), ["a"]); s.fournir("a", b(0.4)); let v = jouer(&mut o, 5.); assert!(v[48000 * 4] > 0.05, "{}", v[48000 * 4]); s.silence(); assert!(fort(&jouer(&mut o, 3.)[48000 * 2..]) < 1e-3); }
    #[test] fn le_reglage_coupe_la_musique_seule() { let (mut o, s) = ouvrir(48000.); s.regler(1); jouer(&mut o, 0.5); s.ton(Ton { bus: Bus::Musique, ..TON }); assert!(fort(&jouer(&mut o, 0.2)) < 1e-4); s.ton(TON); assert!(fort(&jouer(&mut o, 0.2)) > 1e-3); }
}
