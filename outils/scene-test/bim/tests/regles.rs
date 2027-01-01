//! Les règles : les mêmes parties que le jeu JavaScript d'origine, et des duels justes.
use bim::regles::*;
fn jouer(id: usize, graine: u32, n: [usize; 2], muets: bool) -> Option<(Duel, usize, usize)> { let mut d = Duel::nouveau(id, graine); let mut m = [Memo::default(), Memo::default()]; let (mut k, mut ev) = (0, 0); while !d.b.fini { k += 1; if k > 15600 { return None; } let e = if muets { [Main::default(); 2] } else { [d.robot(0, n[0], &mut m[0]), d.robot(1, n[1], &mut m[1])] }; d.pas(DT, e); ev += d.b.ev.len(); d.b.ev.clear(); } Some((d, k, ev)) }
/// `javascript.txt` : duel, graine, deux niveaux, gagnant, pas joués, points, événements ; écrit par le jeu JavaScript avant son retrait
#[test] fn comme_en_javascript() {
    let (mut pareils, mut total) = ([0; 11], [0; 11]); for l in include_str!("../essais/javascript.txt").lines() { let v: Vec<&str> = l.split(' ').collect(); let id = NOMS.iter().position(|n| *n == v[0]).unwrap(); let n = |i: usize| v[i].parse::<i64>().unwrap(); let (d, k, ev) = jouer(id, n(1) as u32, [n(2) as usize, n(3) as usize], false).unwrap(); total[id] += 1; pareils[id] += (d.b.gagnant as i64 == n(4) && k as i64 == n(5) && d.b.pts.map(|p| p as i64) == [n(6), n(7)] && ev as i64 == n(8)) as i32; }
    for i in 0..11 { println!("{:9} {} / {}", NOMS[i], pareils[i], total[i]); } assert_eq!(pareils, total);
}
#[test] fn les_deux_cotes_ont_les_memes_chances() {
    const N: u32 = 600; let mut rate = 0; for id in 0..11 {
        let (mut c, mut t) = ([0u32; 3], vec![]); for i in 0..N { let (d, k, _) = jouer(id, i * 7919 + 13, [i as usize % 3; 2], false).expect("bloqué"); c[(d.b.gagnant + 1) as usize] += 1; t.push(k as f64 * DT); } t.sort_by(f64::total_cmp); let z = (c[1] as f64 - c[2] as f64).abs() / ((c[1] + c[2]).max(1) as f64).sqrt();
        let force = |a: usize, b: usize| { let (mut w, mut n) = (0., 0.); for i in 0..N / 2 { let s = i as i32 % 2; let (d, ..) = jouer(id, (i + 500_000).wrapping_mul(7919).wrapping_add(13), if s > 0 { [b, a] } else { [a, b] }, false).unwrap(); if d.b.gagnant >= 0 { n += 1.; w += (d.b.gagnant == s) as i32 as f64; } } w / n }; let (f1, f2) = (force(1, 0), force(2, 1)); let ok = z < 3. && f1 > 0.55 && f2 > 0.55 && jouer(id, 3 * 7919 + 13, [0; 2], true).is_some(); rate += !ok as i32;
        let p = |v: u32| v as f64 / N as f64 * 100.; println!("{} {:9} gauche {:.1} % droite {:.1} % égalité {:.1} %, {:.1} s ({:.0}–{:.0}), moyen bat facile {:.1} %, difficile bat moyen {:.1} %", if ok { "✓" } else { "✗" }, NOMS[id], p(c[1]), p(c[2]), p(c[0]), t.iter().sum::<f64>() / N as f64, t[N as usize / 20], t[N as usize * 19 / 20], f1 * 100., f2 * 100.);
    } assert_eq!(rate, 0);
}
