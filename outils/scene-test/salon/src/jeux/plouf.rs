//! Plouf : chaque bond joue une note et mène l'orchestre jusqu'au suivant. Repris de games/plouf/rust/jeu.js et musique.js.
use super::airs::{Mes, air}; use crate::{cadre::*, son::*}; use plouf::vue::Partie; use scene_paf::table::Regles; use std::{collections::HashMap, sync::Arc};
/// l'air de chaque heure, et de combien de demi-tons il monte ; après la neuvième, les quatre dernières reviennent
const AIRS: [(&str, f64); 9] = [("matin", 0.), ("matin", 2.), ("soir", 0.), ("soir", -2.), ("nuit", 0.), ("orage", 0.), ("orage", 2.), ("nuit", 3.), ("orage", -2.)];
fn rang(n: usize) -> usize { if n < 9 { n } else { 5 + (n - 5) % 4 } }
/// notes enregistrées (de, à, tous les), durée d'une case, durée tenue, gain rendu
struct Pupitre { nom: &'static str, de: f64, a: f64, pas: f64, case: f64, gain: f64 }
const CORDES: usize = 0; const PIANO: usize = 1; const BASSE: usize = 2; const FLUTE: usize = 3; const COR: usize = 4; const CHOEUR: usize = 5;
const BANQUE: [Pupitre; 6] = [Pupitre { nom: "cordes", de: 38., a: 82., pas: 4., case: 6.5, gain: 1.6 }, Pupitre { nom: "piano", de: 36., a: 88., pas: 4., case: 2.6, gain: 1. }, Pupitre { nom: "basse", de: 29., a: 53., pas: 4., case: 4., gain: 1. }, Pupitre { nom: "flute", de: 62., a: 90., pas: 4., case: 2.8, gain: 1. }, Pupitre { nom: "cor", de: 46., a: 70., pas: 4., case: 4., gain: 1. }, Pupitre { nom: "choeur", de: 50., a: 78., pas: 4., case: 6.5, gain: 1.4 }];
struct Orchestre { s: Son, frappes: HashMap<(bool, i32), Arc<Bande>>, bandes: [Option<Arc<Bande>>; 6], airs: HashMap<&'static str, Vec<Mes>>, nom: &'static str, ton: f64, suivant: Option<(&'static str, f64)>, pas: usize, m: Mes, ailes: usize }
fn piste(k: usize) -> String { format!("#plouf/musique/{}.m4a", BANQUE[k].nom) }
/// marimba ou cloche douce, calculés ici pour partir sans retard
fn frappe(cloche: bool, n: f64, s: &Son) -> Bande {
    let sr = 44100.; let l = (if cloche { 2.6 } else { 1.7 } * sr) as usize; let f = midi(n); let p: Vec<[f64; 3]> = if cloche { vec![[1., 1., 0.85], [2., 0.28, 0.55], [3.01, 0.09, 0.3], [4.2, 0.03, 0.14]] } else { vec![[1., 1., 0.62 - (n - 60.) * 0.008], [3.93, 0.2, 0.11], [9.6, 0.035, 0.035], [2., 0.05, 0.3]] }; let mut d = vec![0f64; l];
    for [r, v, tau] in p { if f * r > 7000. { continue; } let w = std::f64::consts::TAU * f * r / sr; let c = 2. * w.cos(); let e = (-1. / (tau * 0.42 * sr)).exp(); let (mut y1, mut y2, mut g) = (0., -w.sin(), v); for x in &mut d { let y = c * y1 - y2; y2 = y1; y1 = y; *x += y * g; g *= e; } }
    if !cloche { let mut b = 0.; for (i, x) in d.iter_mut().take(900).enumerate() { b += (s.hasard() * 2. - 1. - b) * 0.08; *x += b * 0.3 * (1. - i as f64 / 900.).powi(2); } } for (i, x) in d.iter_mut().take(110).enumerate() { *x *= i as f64 / 110.; } for i in l - 4000..l { d[i] *= (l - i) as f64 / 4000.; } Bande { taux: sr, voies: 1, v: d.into_iter().map(|v| v as f32).collect() }
}
impl Orchestre {
    fn nouveau(s: Son) -> Orchestre { for k in 0..6 { s.vouloir(&piste(k)); } let airs: HashMap<_, _> = ["matin", "soir", "nuit", "orage"].into_iter().map(|n| (n, air(n))).collect(); let m = airs["matin"][0].clone(); Orchestre { s, frappes: HashMap::new(), bandes: Default::default(), airs, nom: "matin", ton: 0., suivant: None, pas: 0, m, ailes: 0 } }
    fn air(&mut self, k: usize, net: bool) { self.suivant = Some(AIRS[rang(k)]); if net { self.pas = 0; } }
    fn frapper(&mut self, cloche: bool, n: f64, vol: f64, at: f64, cote: f64, musique: bool) { let n = n.clamp(33., 100.); let s = &self.s; let bande = self.frappes.entry((cloche, n as i32)).or_insert_with(|| Arc::new(frappe(cloche, n, s))).clone(); s.lire(Lecture { bande, debut: 0., long: 3., pas: 1., vol, t: s.maintenant() + at, tenue: 9., lache: 0.1, cote, sec: 0.6, salle: 0.4, grave: 5200., bus: if musique { Bus::Porte } else { Bus::Direct }, famille: 0 }); }
    /// une note tenue par un musicien, qu'on peut relâcher plus tôt
    fn jouer(&mut self, k: usize, n: f64, vol: f64, at: f64, d: f64, lache: f64) { if self.bandes[k].is_none() { self.bandes[k] = self.s.bande(&piste(k)); } let Some(bande) = self.bandes[k].clone() else { return }; let b = &BANQUE[k]; let i = ((n - b.de) / b.pas).round().clamp(0., ((b.a - b.de) / b.pas).floor()); let r = 2f64.powf((n - b.de - i * b.pas) / 12.); self.s.lire(Lecture { bande, debut: i * b.case + 0.096, long: b.case - 0.12, pas: r, vol: vol * b.gain, t: self.s.maintenant() + at, tenue: d.min((b.case - 0.35) / r), lache, cote: 0., sec: 0.6, salle: 0., grave: 5200., bus: Bus::Porte, famille: 1 << k }); }
    fn relacher(&self, at: f64, lache: f64, l: &[usize]) { self.s.relacher(self.s.maintenant() + at, lache, l.iter().fold(0, |a, k| a | 1 << k)); }
    fn avancer(&mut self) -> usize { if self.pas % 4 == 0 && let Some((n, t)) = self.suivant.take() { self.nom = n; self.ton = t; self.pas = 0; } let l = &self.airs[self.nom]; self.m = l[(self.pas / 4) % l.len()].clone(); let i = self.pas % (l.len() * 4); self.pas += 1; i }
    fn tambour(&self, at: f64, vol: f64) { let f = midi(self.m.b + 12. + self.ton); self.s.ton(Ton { f: f * 1.05, vers: f * 0.94, dur: 0.7, vol: vol * 0.6, at, attaque: 0.012, salle: true, bus: Bus::Porte, ..TON }); }
    /// l'orchestre pendant un bond de `d` secondes ; `n` : nombre de couronnes, chacune fait entrer un pupitre
    fn orchestre(&mut self, i: usize, d: f64, n: usize, force: f64) {
        let (q, m, t) = (i % 4, self.m.clone(), self.ton); let dur = n > 4; let der = *m.v.last().unwrap();
        if q == 0 { self.relacher(0., 0.22, &[CORDES, CHOEUR]); let l = d * 4. + 0.5; for (k, v) in m.v.iter().enumerate() { self.jouer(CORDES, v + t, if i >= 64 { 0.46 } else { 0.4 } * force * if k > 0 { 1. } else { 1.1 }, 0., l, 0.3); } if n > 0 { self.jouer(CORDES, der + 12. + t, 0.13 * force, 0., l, 0.3); } if n > 2 { for v in &m.v[m.v.len() - 3..] { self.jouer(CHOEUR, v + t, 0.26 * force, 0., l, 0.35); } } if dur { self.jouer(CORDES, m.b + 12. + t, 0.34 * force, 0., l, 0.3); } }
        if q % 2 == 0 { self.relacher(0., 0.08, &[BASSE, COR]); let b = if q > 0 && i & 4 == 0 { m.b + if m.b < 36. { 7. } else { -5. } } else { m.b }; self.jouer(BASSE, b + t + if m.b + t < 29. { 12. } else { 0. }, 0.16 * force, 0., d * 1.85, 0.1); if n > 1 { self.jouer(COR, m.contre[q / 2] + t, 0.3 * force, 0., d * 1.95, 0.16); } }
        let mut a = vec![m.b + 12.]; a.extend(&m.v); let (x, y) = [(0, 2), (3, 1), (2, 4), (3, 2)][q]; let de = |k: usize| a[k.min(a.len() - 1)]; self.jouer(PIANO, de(x) + t, 0.46 * force, 0., d * 1.4, 0.3); if d > 0.44 { self.jouer(PIANO, de(y) + 12. + t, 0.3 * force, d / 2., d, 0.3); } else if q % 2 == 0 { self.jouer(PIANO, a[1] + 12. + t, 0.24 * force, d / 2., d, 0.3); }
        if n > 3 && !dur { self.frapper(true, m.v[(i * 2) % m.v.len()] + 12. + t, 0.05 * force, d / 2., 0.4, true); } if dur && q == 0 { self.tambour(0., 0.2 * force); } if dur && q == 3 { self.tambour(d / 2., 0.1 * force); }
    }
    /// un bond : sa note, puis l'accompagnement ; rend la note
    fn bond(&mut self, d: f64, n: usize, parfait: bool, serie: f64) -> f64 {
        let i = self.avancer(); let m = self.m.chant[i % 4] + self.ton; self.frapper(false, m, 0.52, 0., 0., false); self.frapper(false, m - 12., 0.17, 0., 0., false); if parfait { self.frapper(true, if m > 81. { m } else { m + 12. }, 0.13, 0., 0.2, false); } if serie > 1. && let Some(h) = self.m.v.iter().map(|v| v + 12. + self.ton).filter(|v| *v < m - 2.).last() { self.frapper(false, h, 0.16 + (serie * 0.015).min(0.08), 0., -0.25, false); }
        if n > 0 && (i >= 64 || i % 32 >= 16) { self.jouer(FLUTE, m, 0.34, 0., d * 0.94, 0.09); } if n > 2 && i >= 64 { self.jouer(CORDES, m, 0.24, 0., d, 0.12); } self.orchestre(i, d, n, 1.); m
    }
    fn vol(&mut self, d: f64, n: usize) { let i = self.avancer(); self.orchestre(i, d, n.max(2), 1.05); let m = self.m.chant[i % 4] + self.ton; self.frapper(false, m, 0.2, 0., 0., false); self.jouer(FLUTE, m, 0.55, 0., d * 0.95, 0.1); }
    /// à la fin d'une partie, l'air continue tout bas
    fn calme(&mut self, n: usize) { let i = self.avancer(); self.orchestre(i, 0.82, n.min(2), 0.62); let m = self.m.chant[i % 4] + self.ton; if i % 32 < 16 { self.jouer(PIANO, m, 0.5, 0., 0.8, 0.2); } else { self.jouer(FLUTE, m, 0.16, 0., 0.8, 0.2); } }
    fn taire(&self, l: f64) { self.relacher(0., l, &[0, 1, 2, 3, 4, 5]); }
    fn voix(&self) -> Vec<f64> { self.m.v.iter().copied().chain(self.m.v.iter().map(|v| v + 12.)).collect() }
    fn t(&self, f: f64, vers: f64, dur: f64, vol: f64, at: f64, attaque: f64) { self.s.ton(Ton { f, vers, dur, vol, at, attaque, ..TON }); }
    fn grave(&self, f: f64, vers: f64, dur: f64, vol: f64, attaque: f64) { self.s.bruit(Bruit { f, vers, dur, vol, attaque, filtre: Filtre::Grave, ..BRUIT }); }
    fn fait(&mut self, f: &Fait) { let t = self.ton; match f.nom.as_str() {
        "langue" => self.t(260., 620., 0.1, 0.13, 0., 0.015),
        "gober" => { self.t(380., 190., 0.09, 0.16, 0., 0.006); let (n, k) = (self.voix(), (f.n(0) - 1.).max(0.) as usize); self.frapper(true, n[k % n.len()] + 12. + t, 0.17, 0.04, 0., false); self.frapper(false, n[(k + 2) % n.len()] + 12. + t, 0.18, 0.11, 0., false); }
        "frelon" => { self.t(210., 95., 0.2, 0.24, 0., 0.008); let v = self.m.v.clone(); for (j, k) in [0usize, 2, 3].into_iter().enumerate() { self.frapper(false, v[k.min(v.len() - 1)] + 12. + t, 0.26, 0.05 + j as f64 * 0.07, 0., false); } }
        "fleur" if f.n(0) < 5. => { let n = self.voix(); for j in 0..3 { self.frapper(true, n[(f.n(0) as usize + j).min(n.len() - 1)] + 12. + t, 0.16, j as f64 * 0.075, j as f64 * 0.2 - 0.2, false); } }
        "couronne" => { let mut n = vec![self.m.b + 12.]; n.extend(self.voix()); n.push(self.m.v[0] + 24.); let l = n.len() as f64; for (j, v) in n.into_iter().enumerate() { let x = j as f64; self.frapper(false, v + t, 0.3, x * 0.07, x / l - 0.5, false); if j > 2 { self.frapper(true, v + t, 0.1, x * 0.07 + 0.035, 0.5 - x / l, false); } } for v in self.m.v.clone() { self.jouer(COR, v + t, 0.22, 0.1, 1.6, 0.4); } }
        "libellule" => { for (j, v) in self.voix().into_iter().enumerate() { self.frapper(false, v + t, 0.26, j as f64 * 0.055, j as f64 * 0.12 - 0.4, false); } self.s.bruit(Bruit { dur: 0.6, vol: 0.07, filtre: Filtre::Bande, f: 500., vers: 1100., attaque: 0.2, ..BRUIT }); }
        "lumiere" => { let n = self.voix(); let v = n[self.ailes % n.len()]; self.ailes += 1; self.frapper(true, v + 12. + t, 0.16, 0., 0., false); }
        "croque" => { self.t(170., 62., 0.18, 0.4, 0., 0.004); for (n, k) in [(45., 0.), (40., 0.09), (36., 0.2)] { self.frapper(false, n, 0.42, k, 0., false); } self.grave(900., 0., 0.08, 0.2, 0.004); }
        "choc" => for (n, k) in [(52., 0.), (48., 0.08), (43., 0.17), (36., 0.28)] { self.frapper(false, n, 0.36, k, 0., false); },
        "chute" => { self.t(330., 120., 0.36, 0.16, 0., 0.02); self.taire(0.5); }
        "plouf" => { let k = if f.n(0) > 0. { f.n(0) } else { 1. }; self.grave(1100., 200., 0.5, 0.3 * k, 0.012); self.t(170., 62., 0.32, 0.3 * k, 0., 0.01); self.t(240., 520., 0.12, 0.13 * k, 0.16, 0.015); self.t(320., 690., 0.09, 0.08 * k, 0.27, 0.012); }
        "remonte" => self.t(170., 440., 0.34, 0.16, 0., 0.03), _ => {} } }
    fn tonnerre(&self) { self.s.bruit(Bruit { dur: 1.9, vol: 0.24, filtre: Filtre::Grave, f: 190., vers: 50., at: 0.35, attaque: 0.12, salle: true, ..BRUIT }); }
    fn fin(&mut self, neuf: bool) { let v = self.voix(); let t = self.ton; let l: &[usize] = if neuf { &[0, 1, 2, 3, 4, 5, 6] } else { &[4, 2, 1, 0] }; for (j, k) in l.iter().enumerate() { let n = v[(*k).min(v.len() - 1)] + t; let at = 0.15 + j as f64 * 0.13; self.frapper(false, n, 0.32, at, 0., false); if neuf { self.frapper(true, n + 12., 0.1, at, 0., false); } } }
}
struct Plouf { p: Partie, o: Orchestre, calme: f64, eclair: f64, auto: Option<f64> }
pub fn ouvrir(o: &[u8], graine: u64, c: &mut Cadre) -> super::Ouvert { let (s, p) = plouf::vue::ouvrir(o, graine)?; Ok((Decor::Scene(Box::new(s)), Box::new(Plouf { p, o: Orchestre::nouveau(c.son.clone()), calme: 0., eclair: 0., auto: None }))) }
fn ton_record(c: &Cadre) -> String { if c.best > 0. { format!("Ton record : {}", nf(c.best)) } else { String::new() } }
impl Plouf { fn fin(&mut self, c: &mut Cadre) { let t = self.p.tableau(); let neuf = c.record(t[0]); c.vue.phase = Phase::Fin; self.calme = 2.4; c.fiche(Fiche { titre: nf(t[0]), record: if neuf { "Nouveau record !".into() } else { ton_record(c) }, lignes: vec![format!("{} saut{}, {} couronne{}", t[4], s(t[4]), t[3], s(t[3]))], rangs: vec![vec![principal("rejouer", "Rejouer"), quitter()]], ..Fiche::default() }); self.o.fin(neuf); } }
impl Jeu for Plouf {
    fn image(&mut self) -> Image<'_> { Image::Scene(self.p.etat()) }
    fn accueil(&mut self, c: &mut Cadre) -> Fiche { c.vue.capsules.clear(); self.o.air(0, true); Fiche { titre: "Plouf".into(), lignes: vec!["Chaque bond joue une note.".into(), "Cinq fleurs, et le ciel change.".into()], gestes: vec![geste("cote", "se déplacer"), geste("a", "tirer la langue : lucioles, libellules, frelons")], record: ton_record(c), rangs: vec![vec![principal("jouer", "Jouer"), quitter()]], ..Fiche::default() } }
    fn commencer(&mut self, _: &mut Cadre) { self.p.commencer(); self.o.air(0, true); }
    fn pause(&mut self, oui: bool, _: &mut Cadre) { self.p.pause(oui); if oui { self.p.viser(None); self.o.taire(0.25); } }
    fn avancer(&mut self, dt: f64, k: &Commandes, aspect: f64, c: &mut Cadre) {
        let (x, _) = k.pousse(); let t = (x < -0.35) as u32 | ((x > 0.35) as u32) << 1 | ((k.neuve(Touche::A) || k.neuve(Touche::Haut)) as u32) << 2; if c.vue.phase == Phase::Jeu && let Some(a) = self.auto { self.p.robot(a); } self.p.avancer(dt, t, aspect);
        for f in faits(&self.p) { match f.nom.as_str() {
            "bond" => { let m = self.o.bond(f.n(0), f.n(4) as usize, f.oui(1), f.n(2)); self.o.grave(620., 0., 0.07, 0.1, 0.006); self.p.teindre(((m - 60.) / 2.4).round().clamp(0., 9.) as usize); if f.oui(1) && f.n(2) > 1. { c.mot(&format!("Parfait ×{}", (f.n(2) + 1.).min(6.))); } if f.oui(3) { self.o.t(150., 420., 0.34, 0.2, 0., 0.02); let t = self.o.ton; for (k, v) in self.o.m.v.clone().into_iter().enumerate() { let k = k as f64; self.o.frapper(false, v + 12. + t, 0.2, 0.05 + k * 0.06, k * 0.15 - 0.2, false); } } }
            "alerte" => c.mot(match f.mot(0) { "piege" => "Plante carnivore !", "frelon" => "Frelon ! Tire la langue", _ => "Brochet !" }), "heure" => self.o.air(f.n(0) as usize, false), "vol" => self.o.vol(f.n(0), f.n(1) as usize), "fin" => self.fin(c),
            _ => { if f.nom == "libellule" { c.gros("En vol !"); } if f.nom == "couronne" { c.gros("Couronne complète !"); } self.o.fait(&f); } } }
        let t = self.p.tableau(); if t[8] > self.eclair + 0.5 { self.o.tonnerre(); } self.eclair = t[8];
        match c.vue.phase { Phase::Jeu => c.vue.capsules = vec![capsule("gauche", "feuille", nf(t[0].floor())), jauge("droite", "coeur", t[1] as u32, 3), jauge("centre", "fleur", t[2] as u32, 5)], Phase::Fin => { self.calme -= dt; if self.calme <= 0. { self.calme += 0.82; self.o.calme(t[3] as usize); } } _ => {} }
    }
    fn sortir(&mut self, c: &mut Cadre) { if c.vue.phase != Phase::Accueil { c.record(self.p.tableau()[0]); } self.o.taire(0.3); }
    fn robot(&mut self, a: f64) { self.auto = (a >= 0.).then_some(a); }
}
