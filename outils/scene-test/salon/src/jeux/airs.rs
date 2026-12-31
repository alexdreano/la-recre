//! Les airs de Plouf : les quatre mélodies de games/plouf/airs.js, une note par bond, un accord par mesure.
const A: [(&str, &str); 4] = [
    ("matin", "C E5 G5 A5 G5|Am7 E5 D5 C5 D5|Fmaj7 C5 A4 C5 F5|G E5 D5 B4 D5|C/E E5 G5 A5 C6|Am7 B5 A5 G5 E5|Dm7 F5 A5 G5 F5|G7 E5 D5 B4 G4|C E5 G5 A5 G5|Am7 E5 D5 C5 D5|Fmaj7 C5 A4 C5 F5|Em7 G5 E5 D5 B4|F A5 C6 B5 A5|Fm G#5 G5 F5 C5|C/G E5 G5 E5 D5|C B4 D5 C5 C5|F A4 C5 F5 A5|G G5 F5 D5 B4|Em G4 B4 E5 G5|Am E5 D5 C5 A4|Dm7 D5 F5 A5 C6|G7 B5 A5 G5 F5|Cmaj7 E5 G5 B5 G5|A7 E5 C#5 E5 G5|F A4 C5 F5 A5|G B5 A5 G5 D5|Em7 G5 E5 B4 E5|Am C6 B5 A5 E5|Dm7 F5 E5 D5 A4|Dm7/G C5 D5 F5 A5|C G5 E5 C5 D5|C E5 C5 G4 C5"),
    ("soir", "Fmaj7 C5 F5 A5 G5|C/E G5 E5 C5 E5|Dm7 F5 D5 A4 D5|A#maj7 D5 C5 A#4 C5|Gm7 A#4 D5 F5 G5|C7 E5 G5 A#5 G5|Fmaj7 A5 G5 F5 C5|C D5 E5 G5 E5|Fmaj7 C5 F5 A5 G5|C/E G5 E5 C5 E5|Dm7 F5 D5 A4 D5|A#maj7 D5 C5 A#4 C5|Gm7 D5 G5 A#5 A5|C7 G5 E5 D5 C5|F F5 A5 C6 A5|F F5 C5 A4 C5|A#maj7 D5 F5 A5 A#5|C G5 E5 C5 G5|Am7 A5 G5 E5 C5|Dm D5 F5 A5 F5|Gm7 A#4 D5 G5 A#5|C7 A5 G5 E5 D5|Fmaj7 C5 E5 A5 G5|D7 F#5 A5 C6 A5|Gm7 A#5 A5 G5 D5|A#m6 C#5 F5 G5 F5|F/C A5 F5 C5 F5|Dm7 A4 D5 F5 A5|Gm7 G5 F5 D5 A#4|C7 E5 G5 D5 E5|F F5 A5 G5 F5|F C5 A4 F4 C5"),
    ("nuit", "Em9 B4 E5 F#5 G5|Cmaj7 B5 G5 E5 D5|G D5 G5 B5 A5|D F#5 A5 F#5 E5|Em G5 F#5 E5 B4|Am7 C5 E5 G5 A5|Cmaj7 G5 E5 B4 C5|B7 D#5 F#5 B5 F#5|Em9 B4 E5 F#5 G5|Cmaj7 B5 G5 E5 D5|G D5 G5 B5 A5|D/F# A5 F#5 D5 E5|C E5 G5 C6 B5|Am A5 E5 C5 E5|G/B B4 D5 G5 F#5|Em E5 B4 G4 B4|Cmaj7 E5 G5 B5 C6|D A5 F#5 D5 A5|Bm7 B5 F#5 D5 F#5|Em G5 E5 B4 E5|Am7 A4 C5 E5 G5|D7 F#5 E5 D5 C5|Gmaj7 B4 D5 F#5 G5|E7 G#5 B5 G#5 E5|Am C6 B5 A5 E5|Cm D#5 G5 C6 G5|G/D B5 G5 D5 G5|Em E5 G5 B5 G5|Am7 E5 C5 A4 C5|B7 B4 D#5 F#5 A5|Em G5 F#5 E5 B4|Em E5 G5 B4 E5"),
    ("orage", "Am A4 C5 E5 A5|F A5 G5 F5 C5|C E5 G5 C6 B5|G B5 G5 D5 G5|Dm A5 F5 D5 F5|Am/C E5 C5 A4 C5|Dm7 D5 F5 E5 D5|E7 G#4 B4 E5 B4|Am A4 C5 E5 A5|F A5 G5 F5 C5|C E5 G5 C6 B5|Em7 B5 G5 E5 D5|Fmaj7 C5 F5 A5 C6|G B5 A5 G5 D5|E7 E5 G#5 B5 G#5|Am A5 E5 C5 A4|Fmaj7 F5 A5 C6 A5|G G5 B5 A5 G5|Am7 E5 A5 C6 A5|C G5 E5 C5 E5|Dm F5 A5 F5 D5|Am E5 C5 E5 A5|A#maj7 D5 F5 A#5 A5|E7 G#5 E5 B4 E5|F A5 C6 A5 F5|G B5 G5 D5 G5|C/E G5 C6 B5 G5|Am A5 E5 C5 E5|Dm7 D5 F5 A5 C6|E7 B5 G#5 E5 D5|Am C5 E5 A5 E5|Am A4 E5 C5 A4"),
];
/// une mesure : quatre notes de chant, les voix de l'accord, la basse, un contrechant de deux notes
#[derive(Clone, Debug)] pub struct Mes { pub chant: [f64; 4], pub v: Vec<f64>, pub b: f64, pub contre: [f64; 2] }
fn classe(s: &str) -> i32 { let b = s.as_bytes(); let n = match b[0] { b'C' => 0, b'D' => 2, b'E' => 4, b'F' => 5, b'G' => 7, b'A' => 9, _ => 11 }; (n + (b.get(1) == Some(&b'#')) as i32) % 12 }
fn haut(s: &str) -> i32 { classe(s) + 12 * ((s.as_bytes()[s.len() - 1] - b'0') as i32 + 1) }
/// les voix bougent le moins possible d'un accord à l'autre
fn accord(s: &str, av: &[i32]) -> (Vec<i32>, i32) {
    let (n, b) = s.split_once('/').map_or((s, None), |(n, b)| (n, Some(b))); let r = if n.as_bytes().get(1) == Some(&b'#') { &n[..2] } else { &n[..1] };
    let g: &[i32] = match &n[r.len()..] { "" => &[0, 4, 7], "m" => &[0, 3, 7], "maj7" => &[0, 4, 7, 11], "m7" => &[0, 3, 7, 10], "m9" => &[2, 3, 7, 10], "m6" => &[0, 3, 7, 9], _ => &[0, 4, 7, 10] };
    let l: Vec<Vec<i32>> = g.iter().map(|i| (52..=72).filter(|k| k % 12 == (classe(r) + i) % 12).collect()).collect(); let mut m = 1e9; let mut mieux = vec![];
    let mut essai = vec![0; l.len()]; 'tout: loop {
        let mut t: Vec<i32> = essai.iter().zip(&l).map(|(i, l)| l[*i]).collect(); t.sort(); let mut c = 0.; for j in 0..t.len() { c += (t[j] - av[j.min(av.len() - 1)]).abs() as f64; if j > 0 && t[j] - t[j - 1] < 2 { c += 40.; } } let (a, z) = (t[0], t[t.len() - 1]); if z - a > 14 { c += 6.; } c += ((a + z) as f64 / 2. - 62.).abs() * 0.4; if c < m { m = c; mieux = t; }
        let mut j = l.len(); loop { if j == 0 { break 'tout; } j -= 1; essai[j] += 1; if essai[j] < l[j].len() { break; } essai[j] = 0; } }
    let g = classe(b.unwrap_or(r)) + 36; (mieux, if g > 44 { g - 12 } else { g })
}
pub fn air(nom: &str) -> Vec<Mes> {
    let t = A.iter().find(|a| a.0 == nom).unwrap_or(&A[0]).1; let (mut av, mut c) = (vec![55, 60, 64, 67], 55);
    t.split('|').map(|s| { let mut m = s.split(' '); let (v, b) = accord(m.next().unwrap(), &av); let chant: Vec<i32> = m.map(haut).collect(); av = v.clone();
        let contre = [0usize, 2].map(|k| { let (mut m, mut r) = (1e9, c); for q in 48..=64 { if v.iter().any(|v| (v - q) % 12 == 0) { let e = ((q - c) as f64 - if k > 0 { 2.5 } else { -1. }).abs() + if q == c { 1.5 } else { 0. } + if (q - chant[k]) % 12 == 0 { 2.5 } else { 0. }; if e < m { m = e; r = q; } } } c = r; r as f64 });
        Mes { chant: std::array::from_fn(|i| chant[i] as f64), v: v.iter().map(|v| *v as f64).collect(), b: b as f64, contre } }).collect()
}
#[cfg(test)] mod essais { #[test] fn trente_deux_mesures() { for (n, _) in super::A { let l = super::air(n); assert_eq!(l.len(), 32); for m in l { assert!(m.v.len() >= 3 && m.b >= 33. && m.b <= 44. && m.v.windows(2).all(|w| w[0] <= w[1]), "{n} {m:?}"); } } } }
