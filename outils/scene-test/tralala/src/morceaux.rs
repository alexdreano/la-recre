//! Les cinq morceaux de « Tralala » : mélodies, accords, et la partition que l'on joue. Les mêmes notes servent à `games/tralala/morceaux.js`, qui ne sert plus qu'à enregistrer l'orchestre : changer l'un, c'est changer l'autre.
//! Une mesure = 16 pas. Une note s'écrit nom + octave + /durée en pas ; octave et durée restent valables pour les suivantes. « - » : silence. Deux accords dans la mesure : « C|G » ; « D/F# » : la basse après la barre.
use std::collections::HashSet;
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Style { Doux, Pop, Fete, Fin, Galop, Pas, Nuage, Rock }
use Style::*;
type Section = (Style, &'static str, &'static [&'static [&'static str]], i32, f64);
const ODE_A: &[&str] = &["F#4/4 F# G A", "A4/4 G F# E", "D4/4 D E F#", "F#4/6 E/2 E/8"]; const ODE_A2: &[&str] = &["F#4/4 F# G A", "A4/4 G F# E", "D4/4 D E F#", "E4/6 D/2 D/8"]; const ODE_B: &[&str] = &["E4/4 E F# D", "E4/4 F#/2 G F#/4 D", "E4/4 F#/2 G F#/4 E", "D4/4 E A3/8"];
const ODE_V: &[&str] = &["F#5/2 A F# A G B A F#", "A5/2 F# G E F# D E C#", "D5/2 F# D F# E G F# A", "F#5/6 E/2 E/8", "F#5/2 A F# A G B A F#", "A5/2 F# G E F# D E C#", "D5/2 F# A F# G E C# E", "D5/4 A4 D5/8"];
const C_A: &str = "D|G A7|D/F# Bm7|E7 A|A7"; const C_A2: &str = "D|G A7|D/F# Bm7|Em7 A7|D"; const C_B: &str = "A7|D/F# A7/C#|Bm A7|F#7/A# Bm7|A7"; const C_V: &str = "D|G A7|D/F# Bm7|Em7 A|A7 D|G A7|D/F# D|A7 D";
const CAN: &[&str] = &["C5/8 D/2 F E D", "G5/4 G G/2 A E F", "D5/4 D D/2 F E D", "C5/2 C6 B5 A G F E D"]; const CAN_C: &[&str] = &["E5/4 E D/2 E F/4", "D5/4 D C/2 D E/4", "C5/4 C B4/2 C5 D/4", "B4/2 C5 D B4 G/8"]; const C_CAN: &str = "C|G7/B C|F Dm7|G7 Am|G7"; const C_CAN_C: &str = "C|G7 G/B|C Am|G D7|G";
const ROI: &[&str] = &["A3/2 B C4 D E C E/4", "D#4/2 B3 D#4/4 D/2 Bb3 D4/4", "A3/2 B C4 D E C E A", "G4/2 E C E G/8"]; const ROI_M: &[&str] = &["E4/2 F# G# A B G# B/4", "C5/2 G#4 C5/4 B4/2 G# B/4", "E4/2 F# G# A B G# B/4", "C5/2 G#4 C5/4 B4/8"]; const C_ROI: &str = "Am B7|Bb Am C"; const C_ROI_M: &str = "E E+|E E E+|E";
const LUNE: &[&str] = &["C5/4 C C D", "E5/8 D", "C5/4 E D D", "C5/16"]; const LUNE_B: &[&str] = &["D5/4 D D D", "A4/8 A", "D5/4 C B4 A", "G4/16"]; const LUNE_V: &[&str] = &["C5/2 G4 C5 G4 C5 E D/4", "E5/2 G E/4 D/2 F D/4", "C5/2 E G E D F D B4", "C5/4 G4 C5/8"];
const C_L: &str = "C|Am7 Em7|G Dm7|G7 C"; const C_L2: &str = "C/E|F C/G|G7 Am7|G7 F|C"; const C_LB: &str = "G|G/B Am7|D7 D7/F#|G G|G7"; const C_LV: &str = "C|Am7 C/E|G7 Am7|G7 C";
const RIFF: &[&str] = &["E4/3 G A/2 B/3 A G/2", "E4/3 G A/2 D5/4 B4", "E4/3 G A/2 B/3 A G/2", "A4/2 G E/4 D/2 E/6"]; const COUPLET: &[&str] = &["E4/4 G/2 E A/4 G", "B4/6 A/2 G E/4 -/2", "E4/4 G/2 E A/4 B", "D5/4 B4 A/8", "E4/4 G/2 E A/4 G", "B4/6 A/2 G E/4 -/2", "G4/4 A/2 B D5/4 B4", "E5/4 D/2 B4 A G E/4"];
const REFRAIN: &[&str] = &["G5/8 E/4 G", "D5/8 B4/4 D5", "F#5/6 E/2 D/4 A4", "B4/4 D5 E/8", "G5/8 E/2 G C6/4", "B5/8 G/4 D", "A5/4 F# A F#", "E5/12"]; const SOLO: &[&str] = &["E5/2 G B G E G B G", "C5/2 E G E C E G C6", "D5/2 F# A F# D F# A D6", "E6/6 D/2 B5/4 G", "E5/2 G A G B A G F#", "G5/2 B A G B C6 B5 A", "A5/2 F# D F# A B C6 D", "E6/12"]; const C_REF: &str = "Cmaj7 G/B D Em7 Cmaj7 G/B D Em";
/// identifiant, nom, tempo de départ et d'arrivée, sections (style, accords, mesures, transposition, écart entre deux notes)
const E: f64 = 0.29;
const LISTE: [(&str, &str, f64, f64, &[Section]); 5] = [
    ("ode", "Hymne à la joie", 128., 128., &[(Doux, C_A, &[ODE_A], 0, E), (Pop, C_A2, &[ODE_A2], 0, E), (Pop, C_B, &[ODE_B], 0, E), (Pop, C_A2, &[ODE_A2], 0, E), (Fete, C_V, &[ODE_V], 0, E), (Doux, C_B, &[ODE_B], 0, E), (Fete, C_A, &[ODE_A], 12, E), (Fete, C_A2, &[ODE_A2], 12, E), (Fin, "D", &[&["D5/14"]], 0, E)]),
    ("cancan", "Cancan", 138., 138., &[(Galop, C_CAN, &[CAN], 0, E), (Galop, C_CAN, &[CAN], 0, E), (Doux, C_CAN_C, &[CAN_C], 0, E), (Galop, C_CAN_C, &[CAN_C], 0, E), (Fete, C_CAN, &[CAN], 0, E), (Fete, C_CAN, &[CAN], 0, 0.2), (Doux, C_CAN_C, &[CAN_C], 0, E), (Fete, C_CAN, &[CAN], 0, E), (Fete, C_CAN, &[CAN], 0, 0.2), (Fin, "C", &[&["C6/14"]], 0, E)]),
    ("roi", "Le roi de la montagne", 98., 162., &[(Pas, C_ROI, &[ROI], 0, E), (Pas, C_ROI_M, &[ROI_M], 0, E), (Pas, C_ROI, &[ROI], 12, E), (Galop, C_ROI_M, &[ROI_M], 0, E), (Galop, C_ROI, &[ROI], 12, E), (Fete, C_ROI_M, &[ROI_M], 0, E), (Fete, C_ROI, &[ROI], 12, E), (Fete, C_ROI, &[ROI], 12, E), (Fin, "Am", &[&["A5/14"]], 0, E)]),
    ("lune", "Au clair de la lune", 106., 106., &[(Doux, C_L, &[LUNE], 0, E), (Nuage, C_L2, &[LUNE], 0, E), (Nuage, C_LB, &[LUNE_B], 0, E), (Nuage, C_L2, &[LUNE], 0, E), (Pop, C_LV, &[LUNE_V], 0, E), (Pop, C_LV, &[LUNE_V], 0, E), (Nuage, C_LB, &[LUNE_B], 0, E), (Pop, C_LV, &[LUNE_V], 0, E), (Fin, "C", &[&["C5/14"]], 0, E)]),
    ("huit", "Grand Huit", 132., 132., &[(Pas, "Em7 Em7|G Cmaj7 Am7|Em7", &[RIFF], 0, E), (Rock, "Em7|Am7 G|Em7 Em7|Am7 G|D Em7|Am7 G|Em7 C|G Am7|Em", &[COUPLET], 0, E), (Fete, C_REF, &[REFRAIN], 0, E), (Rock, "Em7 Cmaj7 D Em7 Em7 G D Em", &[SOLO], 0, E), (Fete, C_REF, &[REFRAIN], 0, E), (Fin, "Em", &[&["E5/14"]], 0, E)]),
];
pub const MORCEAUX: usize = LISTE.len(); pub fn rang(id: &str) -> Option<usize> { LISTE.iter().position(|m| m.0 == id) }
#[derive(Clone, Copy, PartialEq, Debug)] pub struct Accord { pub pc: i32, pub sons: [i32; 4], pub n: usize, pub basse: i32 }
impl Accord { pub fn sons(&self) -> &[i32] { &self.sons[..self.n] } }
/// une note de la mélodie : son pas, sa hauteur, sa durée en pas, sa section
#[derive(Clone, Copy, PartialEq, Debug)] pub struct Son { pub pas: usize, pub n: i32, pub l: usize, pub k: usize }
#[derive(Clone, Copy, Debug)] pub struct Mesure { pub style: Style, pub k: usize, pub debut: usize, pub ch: [Accord; 2] }
#[derive(Clone, Debug)] pub struct Morceau { pub id: &'static str, pub nom: &'static str, pub mesures: Vec<Mesure>, pub sons: Vec<Son>, pub pas: usize, /// l'instant de chaque pas (le tempo peut accélérer)
    pub t: Vec<f64>, pub duree: f64, ecarts: Vec<(Style, f64)> }
/// une note à jouer : son instant, sa piste, la durée où on la tient, sa hauteur ; `suite` : les petites notes qu'on ne touche pas et qui la suivent toutes seules
#[derive(Clone, Debug, PartialEq)] pub struct Note { pub t: f64, pub v: usize, pub tenue: f64, pub k: usize, pub n: i32, pub pas: usize, pub deux: bool, pub suite: Vec<(f64, i32)> }
fn hauteur(s: &str) -> i32 { let b = s.as_bytes(); (match b[0] { b'C' => 0, b'D' => 2, b'E' => 4, b'F' => 5, b'G' => 7, b'A' => 9, _ => 11 }) + match b.get(1) { Some(b'#') => 1, Some(b'b') => -1, _ => 0 } }
fn nom(s: &str) -> usize { if matches!(s.as_bytes().get(1), Some(b'#' | b'b')) { 2 } else { 1 } }
fn accord(s: &str) -> Accord { let (a, b) = s.split_once('/').unwrap_or((s, "")); let i = nom(a); let pc = (hauteur(a) + 12) % 12; let (g, n): ([i32; 4], usize) = match &a[i..] { "" => ([0, 4, 7, 0], 3), "m" => ([0, 3, 7, 0], 3), "maj7" => ([0, 4, 7, 11], 4), "m7" => ([0, 3, 7, 10], 4), "7" => ([0, 4, 7, 10], 4), "sus4" => ([0, 5, 7, 0], 3), "+" => ([0, 4, 8, 0], 3), x => panic!("accord {x}") }; Accord { pc, sons: g.map(|v| (pc + v) % 12), n, basse: (hauteur(if b.is_empty() { a } else { b }) + 12) % 12 } }
fn accords(s: &str) -> Vec<[Accord; 2]> { s.split(' ').map(|m| { let a: Vec<Accord> = m.split('|').map(accord).collect(); [a[0], a.get(1).copied().unwrap_or(a[0])] }).collect() }
impl Morceau {
    pub fn nouveau(i: usize) -> Morceau {
        let (id, nom_, lent, vif, sections) = LISTE[i]; let (mut mesures, mut sons, mut ecarts) = (vec![], vec![], vec![]);
        for (k, (style, ch, blocs, trans, ecart)) in sections.iter().enumerate() { let ch = accords(ch); let debut = mesures.len(); ecarts.push((*style, *ecart)); let (mut oct, mut dur) = (4i32, 4usize); for (i, m) in blocs.iter().flat_map(|b| b.iter()).enumerate() { let mut p = 0; for t in m.split_whitespace() { let (a, d) = t.split_once('/').unwrap_or((t, "")); if !d.is_empty() { dur = d.parse().unwrap(); } if a != "-" { let j = nom(a); if a.len() > j { oct = a[j..].parse().unwrap(); } sons.push(Son { pas: mesures.len() * 16 + p, n: 12 * (oct + 1) + hauteur(a) + trans, l: dur, k }); } p += dur; } mesures.push(Mesure { style: *style, k, debut, ch: ch[i % ch.len()] }); } }
        let pas = mesures.len() * 16; let mut t = vec![0.]; for i in 0..pas + 32 { t.push(t[i] + 15. / (lent + (vif - lent) * (i as f64 / pas as f64).min(1.))); } Morceau { id, nom: nom_, mesures, sons, pas, duree: t[pas], t, ecarts }
    }
    /// le dernier pas commencé à l'instant `t`
    fn rang(&self, t: f64, fin: usize) -> usize { let (mut a, mut b) = (0, fin); while b - a > 1 { let c = (a + b) / 2; if self.t[c] <= t { a = c } else { b = c } } a }
    pub fn pas_a(&self, t: f64) -> usize { self.rang(t, self.pas) }
    /// la position en temps (noires) à l'instant `t`, pour battre la mesure
    pub fn battement(&self, t: f64) -> f64 { if t <= 0. { return t / (self.t[1] * 4.); } let a = self.rang(t, self.t.len() - 1); (a as f64 + ((t - self.t[a]) / (self.t[a + 1] - self.t[a])).min(1.)) / 4. }
    pub fn accord(&self, pas: usize) -> Accord { self.mesures[(pas >> 4).min(self.mesures.len() - 1)].ch[(pas % 16 >= 8) as usize] }
    /// une note double : la deuxième lame joue une note de l'accord, une tierce au moins au-dessous ou au-dessus
    fn voisin(&self, n: &Son, bas: bool) -> i32 { let a = self.accord(n.pas); let s = if bas { -1 } else { 1 }; (3..13).map(|d| n.n + s * d).find(|k| a.sons().contains(&(k % 12))).unwrap_or(n.n + 12 * s) }
    /// La partition : la hauteur donne la piste, grave à gauche. On garde d'abord les temps forts, puis les autres notes s'il y a la place.
    pub fn partition(&self) -> Vec<Note> {
        let mut out: Vec<Note> = vec![]; let t = |n: &Son| self.t[n.pas];
        for (k, &(style, ecart)) in self.ecarts.iter().enumerate() {
            let l: Vec<Son> = self.sons.iter().filter(|n| n.k == k).copied().collect(); let mut hs: Vec<i32> = l.iter().map(|n| n.n).collect(); hs.sort(); hs.dedup(); let mut pris: Vec<Son> = vec![]; let avant = out.last().map(|n| n.t);
            for poids in [8, 4, 2, 1] { for n in &l { if n.pas % poids == 0 && !pris.contains(n) && pris.iter().all(|q| (t(q) - t(n)).abs() >= ecart - 0.001) && avant.is_none_or(|a| t(n) - a >= 0.27) { pris.push(*n); } } }
            pris.sort_by_key(|n| n.pas); let mut av: Option<Son> = None; let mut vp = 1i32;
            for (i, n) in pris.iter().enumerate() {
                let r = hs.iter().position(|h| *h == n.n).unwrap(); let mut v = if hs.len() < 4 { (r as i32 + (hs.len() < 3) as i32).min(3) } else { ((r as f64 / hs.len() as f64 * 4.) as i32).min(3) };
                if let Some(a) = av { if v == vp && a.n != n.n { v += if n.n > a.n { if v < 3 { 1 } else { -1 } } else if v > 0 { -1 } else { 1 }; } }
                let libre = pris.get(i + 1).map_or(self.t[self.pas.min(n.pas + n.l)], t) - t(n) - 0.3; let tenue = if n.l >= 7 { (self.t[(self.t.len() - 1).min(n.pas + n.l - 1)] - t(n)).min(libre) } else { 0. };
                let e = Note { t: t(n), v: v as usize, tenue: if tenue > 0.35 { tenue } else { 0. }, k, n: n.n, pas: n.pas, deux: false, suite: vec![] }; out.push(e.clone());
                if style == Fete && n.pas % 32 == 0 || style == Fin { let bas = v > 1; out.push(Note { v: (if bas { v - 2 } else { v + 2 }) as usize, n: self.voisin(n, bas), deux: true, ..e }); } av = Some(*n); vp = v;
            }
        }
        let joue: HashSet<usize> = out.iter().map(|e| e.pas).collect(); let une: Vec<usize> = (0..out.len()).filter(|i| !out[*i].deux).collect(); let mut i = 0; for n in &self.sons { if joue.contains(&n.pas) { continue; } while i < une.len() - 1 && out[une[i + 1]].pas < n.pas { i += 1; } out[une[i]].suite.push((self.t[n.pas], n.n)); } out
    }
}
#[cfg(test)] mod essais { use super::*;
    /// `node -e` peut comparer : chaque morceau, note par note, comme `partition` de morceaux.js
    #[test] fn les_partitions() { for i in 0..MORCEAUX { let m = Morceau::nouveau(i); let p = m.partition(); assert!(p.len() > 60 && p.windows(2).all(|a| a[0].t <= a[1].t) && p.iter().all(|n| n.v < 4)); if std::env::var("LISTE").is_ok() { for n in &p { println!("§{} {:.6} {} {:.6} {} {} {} {}", m.id, n.t, n.v, n.tenue, n.n, n.pas, n.deux, n.suite.iter().map(|s| format!("{:.6}:{}", s.0, s.1)).collect::<Vec<_>>().join(",")); } println!("§{} {:.6}", m.id, m.duree); } } }
}
