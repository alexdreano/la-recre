//! Le squelette commun aux animaux de Paf : noms des os, mesures d'une espèce, pose de repos. Partagé par la sculpture (`modeles/`) et par le jeu.
//! D est la droite de l'animal, du côté −x quand il regarde vers +z. Chaque os a son repère : l'origine à l'articulation, y le long de l'os.
use crate::geo::*;
use serde::{Deserialize, Serialize};

pub const BASSIN: usize = 0;
pub const VENTRE: usize = 1;
pub const POITRINE: usize = 2;
pub const COU: usize = 3;
pub const TETE: usize = 4;
pub const MACHOIRE: usize = 5;
/// deux os par oreille ; D puis G
pub const OREILLES: [usize; 2] = [6, 8];
pub const SOURCILS: [usize; 2] = [10, 11];
/// bras, avant-bras, main, puis pouce et trois doigts de deux os
pub const BRAS: [usize; 2] = [12, 23];
pub const AVANT: usize = 1;
pub const MAIN: usize = 2;
pub const DOIGTS: usize = 3;
/// cuisse, tibia, pied, orteils
pub const JAMBES: [usize; 2] = [34, 38];
pub const QUEUE: usize = 42;
pub const N_QUEUE: usize = 6;
pub const N_OS: usize = QUEUE + N_QUEUE;
pub const TRAINE: usize = N_OS;
/// les deux dernières places du squelette portent l'expression et le vent dans les poils
pub const VISAGE: usize = 62;

/// les mesures d'une espèce, au repos (côté gauche, x positif ; l'autre en miroir)
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Gabarit {
    pub hanche: [f64; 3], pub genou: [f64; 3], pub cheville: [f64; 3], pub orteils: [f64; 3], pub bout_pied: [f64; 3],
    pub bassin: f64, pub ventre: f64, pub poitrine: f64, pub cou: f64, pub tete: [f64; 3],
    pub epaule: [f64; 3], pub bras: f64, pub avant: f64, /// du poignet à la racine des doigts
    pub paume: f64, pub doigt: f64,
    pub oreille: [f64; 3], pub milieu_oreille: [f64; 3], pub bout_oreille: [f64; 3],
    pub queue: Vec<[f64; 3]>, /// 0 : la queue se tient toute seule, 1 : elle pend et suit
    pub molle: f64, /// ce qui traîne derrière, une écharpe par exemple : cinq points, quatre os à partir de `TRAINE`. Vide : rien
    #[serde(default, skip_serializing_if = "Vec::is_empty")] pub traine: Vec<[f64; 3]>,
}
/// où pointent les bras au repos
pub const REPOS_BRAS: V = V(0.76, -0.65, 0.);

impl Gabarit {
    /// le repère de chaque os au repos
    pub fn repos(&self) -> Vec<Rep> {
        let mut o = vec![ICI; N_OS]; let v = |a: [f64; 3]| V::from(a); let droit = |y: f64| Rep { r: DROIT, p: V(0., y, 0.) };
        o[BASSIN] = droit(self.bassin); o[VENTRE] = droit(self.ventre); o[POITRINE] = droit(self.poitrine); o[COU] = droit(self.cou);
        o[TETE] = Rep { r: DROIT, p: v(self.tete) }; o[MACHOIRE] = Rep { r: DROIT, p: v(self.tete) + V(0., -0.05, 0.08) };
        for (k, s) in [(0, -1.), (1, 1.)] {
            let c = |a: V| V(a.0 * s, a.1, a.2); let w = |a: [f64; 3]| c(V::from(a));
            let os = |a: V, b: V, x: V| Rep { r: Rot::selon(b - a, x), p: a };
            let (a, b, t) = (w(self.oreille), w(self.milieu_oreille), w(self.bout_oreille));
            o[OREILLES[k]] = os(a, b, V(1., 0., 0.)); o[OREILLES[k] + 1] = os(b, t, V(1., 0., 0.));
            o[SOURCILS[k]] = Rep { r: DROIT, p: v(self.tete) };
            // membres : z du côté où pointe l'articulation, coude derrière, genou devant
            let e = w(self.epaule); let d = c(REPOS_BRAS.unit()); 
            let (cou, poi) = (e + d * self.bras, e + d * (self.bras + self.avant)); let m = BRAS[k];
            o[m] = membre(e, cou, V(0., 0., -1.)); o[m + AVANT] = membre(cou, poi, V(0., 0., -1.)); o[m + MAIN] = Rep { r: main_au_repos(s), p: poi };
            for f in 0..4 { let (p, q, r) = self.doigt_au_repos(f); let h = o[m + MAIN]; let g = |v: V| h * V(v.0 * s, v.1, v.2); let n = h.r.2; o[m + DOIGTS + f * 2] = os(g(p), g(q), n); o[m + DOIGTS + f * 2 + 1] = os(g(q), g(r), n); }
            let j = JAMBES[k];
            o[j] = membre(w(self.hanche), w(self.genou), V(0., 0., 1.)); o[j + 1] = membre(w(self.genou), w(self.cheville), V(0., 0., 1.));
            o[j + 2] = Rep { r: DROIT, p: w(self.cheville) }; o[j + 3] = Rep { r: DROIT, p: w(self.orteils) };
        }
        for i in 0..N_QUEUE { let (a, b) = (v(self.queue[i]), v(self.queue[i + 1])); o[QUEUE + i] = Rep { r: Rot::selon(b - a, V(1., 0., 0.)), p: a }; }
        o.extend(self.traine.windows(2).map(|w| Rep { r: Rot::selon(v(w[1]) - v(w[0]), V(1., 0., 0.)), p: v(w[0]) })); o
    }
    /// un doigt dans le repère de la main (y vers les doigts, x vers le pouce, à multiplier par −1 pour la droite, −z vers la paume) : racine, pli, bout. 0 : le pouce
    pub fn doigt_au_repos(&self, f: usize) -> (V, V, V) {
        let l = self.doigt; let (p, d, k) = match f { 0 => (V(0.5, 0.18, -0.1), V(0.92, 0.55, -0.15), 0.95), 1 => (V(0.52, 0.86, 0.), V(0.34, 1., 0.), 1.), 2 => (V(0., 0.98, 0.), V(0., 1., 0.), 1.08), _ => (V(-0.52, 0.84, 0.), V(-0.36, 1., 0.), 0.92) };
        let p = p * self.paume; let d = d.unit() * (l * k * 0.5); (p, p + d, p + d * 2.)
    }
    pub fn n_queue(&self) -> usize { N_QUEUE }
}
/// le repère d'un os de membre, de `a` à `b` ; z vers `pointe`
pub fn membre(a: V, b: V, pointe: V) -> Rep { Rep { r: Rot::selon(b - a, (b - a).croix(pointe)), p: a } }
/// la main au repos (x est du côté du pouce pour la gauche, à l'opposé pour la droite) : les doigts dans le prolongement du bras, la paume vers le bas et le corps, le pouce devant
pub fn main_au_repos(s: f64) -> Rot { let y = V(REPOS_BRAS.0 * s, REPOS_BRAS.1, 0.).unit(); let x = V(0., 0., 1.) * s; Rot::selon(y, x) }

/// un volume de choc : une capsule (ou une sphère), attachée à un os, décrite au repos
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Volume { pub quoi: String, pub os: usize, pub a: [f64; 3], pub b: [f64; 3], pub r: f64, pub r2: f64 }
