//! Les robots montent vers la lune : tout se finit, et les parties restent celles de la version JavaScript d'origine.
use crate::regles::*;
/// l'empreinte d'une suite de nombres
fn mele(h: &mut u64, v: i64) { *h = (*h ^ v as u64).wrapping_mul(0x100000001b3); }
#[test] fn chaque_clairiere_se_finit() {
    for n in 0..TOUR * 4 { for g in 1..=60u64 {
        let c = Clairiere::nouvelle(n, TYPES[g as usize % TYPES.len()], g * 37); let d = c.simple(c.depart).d; assert!(c.objets.l.iter().all(|o| d[o.0] < 1e8), "clairière {n}, graine {g}"); let nb = |k| c.objets.des(k).len();
        match c.typ { "poussin" => assert!(nb(Genre::Poussin) == 1 && nb(Genre::Nid) == 1), "etoile" => assert!(c.etoile.as_ref().unwrap().l.iter().filter(|i| d[**i] < 1e8).count() >= 6), _ => assert_eq!(nb(Genre::Lampion), 3) }
    } }
}
/// 288 parties jouées aussi en JavaScript : mêmes places, même flamme, pas après pas. Changer une règle change ce nombre : le relever alors ici
#[test] fn memes_parties_que_l_original() {
    let mut h = 0xcbf29ce484222325; for total in [0, 60, 500] { for a in [0.4, 0.7, 1.] { for g in 1..=32 { let (p, pas) = jouer(g, a, total, 36, ANIMAUX[g as usize % 9], |p| for v in [p.i as i64, p.flamme as i64, p.reserve as i64, p.lampions as i64] { mele(&mut h, v) }); mele(&mut h, p.passees as i64); mele(&mut h, pas as i64); } } } assert_eq!(h, EMPREINTE);
}
const EMPREINTE: u64 = 0x4e7549e4cc5863;
#[test] fn mieux_jouer_mene_plus_loin() {
    let monte = |a: f64, total: i32| (1..=60).map(|g| jouer(g, a, total, 48, ANIMAUX[g as usize % 9], |_| {}).0.passees as f64).sum::<f64>() / 60.; let l: Vec<[f64; 3]> = [0, 60, 400].map(|t| [0., 0.7, 1.].map(|a| monte(a, t))).to_vec(); println!("clairières traversées, par découvertes puis adresse : {l:.1?}"); for v in &l { assert!(v[0] < v[1] && v[1] < v[2]); } assert!(l[0][2] < l[2][2]);
}
#[test] fn une_partie_se_reprend() { let p = (1..40).map(|g| jouer(g, 1., 500, 4, "raton", |_| {}).0).find(|p| p.fini.is_none() && p.passees == 4).unwrap(); let q = Partie::reprise(p.resume()); assert_eq!((p.flamme, p.max, p.n, &p.c.sol), (q.flamme, q.max, q.n, &q.c.sol)); }
/// ce que `decor.js` posait : nombre de points, de triangles et de cartes, puis des sommes pondérées des places, normales, couleurs, numéros et octets
pub fn empreinte_decor(n: usize, graine: u64, leger: bool) -> Vec<f64> {
    let c = Clairiere::nouvelle(n, "simple", graine); let (k, libres) = crate::decor::clairiere(&c, &crate::ambiances::AMBIANCES[c.monde], leger); let som = |v: &[f32]| v.iter().enumerate().map(|(i, v)| *v as f64 * (i % 97 + 1) as f64).sum::<f64>(); let o = &k.f.o;
    vec![(k.t.p.len() / 3) as f64, (k.t.i.len() / 3) as f64, (o.len() / 28) as f64, libres.len() as f64, som(&k.t.p), som(&k.t.n), som(&k.t.c), som(&k.t.t), k.t.i.iter().enumerate().map(|(i, v)| *v as f64 * (i % 97 + 1) as f64).sum(), o.chunks(28).map(|c| f32::from_le_bytes(c[..4].try_into().unwrap()) as f64 + f32::from_le_bytes(c[4..8].try_into().unwrap()) as f64 * 2. + f32::from_le_bytes(c[8..12].try_into().unwrap()) as f64 * 3. + f32::from_le_bytes(c[12..16].try_into().unwrap()) as f64 * 5.).sum(), o.chunks(28).map(|c| (16..27).filter(|i| *i != 23 && *i != 25).map(|i| c[i] as f64 * i as f64).sum::<f64>()).sum()]
}
/// les nombres viennent du jeu JavaScript, mêmes clairières
#[test] fn decor_comme_avant() { for (n, g, r) in [(0, 7, [33846., 53536., 61947., 37., -5572470.05, 109493.62, 1681584.18, 11726556.73, 132242824183., -1143437.67, 761348884.]), (0, 5, [36045., 56876., 36837., 37., -4571496.51, 107485.72, 1774301.2, 19321853.42, 150556096064., -725480.44, 454087073.]), (3, 7, [162432., 164736., 862., 42., -55797817.45, 83626.58, 10546538.11, 320258520.08, 1967023116150., 6437.78, 7296057.])] { for (a, b) in empreinte_decor(n, g, g == 5).iter().zip(r) { assert!((a - b).abs() < 0.02 + b.abs() * 1e-7, "{n} {g} : {a}, avant {b}"); } } }
