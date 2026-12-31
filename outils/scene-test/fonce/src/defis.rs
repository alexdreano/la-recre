//! Les défis, trois à la fois. Un défi réussi laisse la place au suivant ; tous les trois défis, un chapeau. Les phrases sont à la page.
use crate::{coureur::CHAPEAUX, parcours::LIEUX}; use serde_json::{Value, json};
/// nom, paliers, sur une seule course ?
type Genre = (&'static str, &'static [u32], bool);
/// dans l'ordre où ils arrivent
const GENRES: [Genre; 11] = [("dessus", &[10, 20, 35, 60, 90], false), ("fruits", &[40, 80, 130, 200, 300, 450], true), ("rebond", &[2, 5, 9, 15, 25], false), ("dessous", &[8, 16, 30, 50, 80], false), ("loin", &[300, 600, 900, 1300, 1800, 2500], true), ("air", &[1, 3, 5, 8, 12], false), ("toit", &[2, 5, 9, 15, 25], false), ("frole", &[3, 8, 15, 30], false), ("vol", &[1, 3, 6, 10], false), ("lieu", &[1, 2, 3, 4], true), ("ecrase", &[4, 10, 20, 40], false)];
const SUITE: [usize; 5] = [1, 2, 3, 4, 0]; const PAR: usize = 3;
#[derive(Clone, Debug, PartialEq)] pub struct Defi { g: usize, pub n: u32, pub v: u32, pub q: Option<usize>, pub ok: bool }
impl Defi { pub fn nom(&self) -> &'static str { GENRES[self.g].0 } }
#[derive(Clone, Debug)] pub struct Defis { faits: usize, suite: usize, rang: [usize; 11], pub liste: Vec<Defi> }
impl Defis {
    /// reprend une sauvegarde ; illisible, on repart du début
    pub fn lire(t: &str) -> Defis { let mut d = Defis::relire(t).unwrap_or(Defis { faits: 0, suite: 0, rang: [0; 11], liste: vec![] }); while d.liste.len() < 3 { let n = d.neuf(); d.liste.push(n); } d }
    fn relire(t: &str) -> Option<Defis> { let v: Value = serde_json::from_str(t).ok()?; let u = |v: &Value| v.as_f64().map(|x| x.max(0.) as usize); let l = v["l"].as_array()?; if l.len() != 3 { return None; } let liste = l.iter().map(|d| Some(Defi { g: GENRES.iter().position(|g| Some(g.0) == d["k"].as_str())?, n: u(&d["n"])? as u32, v: u(&d["v"])? as u32, q: d["q"].as_str().and_then(|q| LIEUX.iter().position(|l| *l == q)), ok: d["ok"].as_bool().unwrap_or(false) })).collect::<Option<Vec<_>>>()?; Some(Defis { faits: u(&v["faits"])?, suite: u(&v["suite"])?, rang: std::array::from_fn(|i| u(&v["rang"][GENRES[i].0]).unwrap_or(0)), liste }) }
    /// la sauvegarde, telle que le jeu l'écrit depuis toujours
    pub fn ecrire(&self) -> String { let rang: serde_json::Map<String, Value> = (0..11).filter(|i| self.rang[*i] > 0).map(|i| (GENRES[i].0.into(), self.rang[i].into())).collect(); let l: Vec<Value> = self.liste.iter().map(|d| { let mut o = json!({ "k": d.nom(), "n": d.n, "v": d.v }); if let Some(q) = d.q { o["q"] = LIEUX[q].into(); } if d.ok { o["ok"] = true.into(); } o }).collect(); json!({ "faits": self.faits, "suite": self.suite, "rang": rang, "l": l }).to_string() }
    fn neuf(&mut self) -> Defi { loop { let g = self.suite % 11; self.suite += 1; if self.liste.iter().any(|d| d.g == g) { continue; } let r = self.rang[g]; self.rang[g] += 1; let p = GENRES[g].1; let lieu = GENRES[g].0 == "lieu"; return Defi { g, n: if lieu { 1 } else if r < p.len() { p[r] } else { p[p.len() - 1] * (r - p.len() + 2) as u32 }, v: 0, q: lieu.then(|| SUITE[r % 5]), ok: false }; } }
    /// les chapeaux gagnés, en nombre ; ce qui manque pour le prochain, 0 s'il n'y en a plus
    pub fn chapeaux(&self) -> usize { (self.faits / PAR).min(CHAPEAUX.len()) } pub fn reste(&self) -> usize { if self.faits / PAR < CHAPEAUX.len() { PAR - self.faits % PAR } else { 0 } }
    pub fn debut(&mut self) { for d in &mut self.liste { if GENRES[d.g].2 { d.v = 0; } } }
    /// avance un défi ; rend celui qui vient d'être réussi, et le chapeau gagné avec
    pub fn note(&mut self, k: &str, v: u32, q: Option<usize>) -> Option<(Defi, Option<usize>)> { let d = self.liste.iter_mut().find(|d| d.nom() == k && !d.ok && (d.q.is_none() || d.q == q))?; d.v = if GENRES[d.g].2 && k != "lieu" { d.v.max(v) } else { d.v + v }; if d.v < d.n { return None; } d.v = d.n; d.ok = true; let d = d.clone(); self.faits += 1; Some((d, (self.faits % PAR == 0 && self.faits / PAR <= CHAPEAUX.len()).then(|| self.faits / PAR - 1))) }
    pub fn fin(&mut self) { for i in 0..3 { if self.liste[i].ok { self.liste[i].g = usize::MAX; self.liste[i] = self.neuf(); } } }
}
#[cfg(test)] mod essais { use super::*;
    #[test] fn une_sauvegarde_revient_telle_quelle() { let mut d = Defis::lire(""); assert_eq!(d.liste.iter().map(|d| d.nom()).collect::<Vec<_>>(), ["dessus", "fruits", "rebond"]); d.note("fruits", 12, None); assert!(d.note("rebond", 1, None).is_none()); assert_eq!(d.note("rebond", 1, None).unwrap().1, None); let t = d.ecrire(); assert_eq!(Defis::lire(&t).ecrire(), t); d.fin(); assert_eq!(d.liste[2].nom(), "dessous"); assert_eq!(d.reste(), 2); assert_eq!(Defis::lire("{\"l\":[1,2,3]}").faits, 0); }
    #[test] fn les_defis_ne_manquent_jamais() { let mut d = Defis::lire(""); let mut c = vec![]; for _ in 0..200 { for i in 0..3 { let (k, n, q) = (d.liste[i].nom(), d.liste[i].n, d.liste[i].q); if let Some((_, Some(h))) = d.note(k, n, q) { c.push(h); } } d.fin(); assert!(d.liste.iter().all(|x| !x.ok)); } assert_eq!(c, (0..8).collect::<Vec<_>>()); assert_eq!(d.reste(), 0); }
}
