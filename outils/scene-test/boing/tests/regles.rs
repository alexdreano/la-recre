//! Les coups enregistrés avec les règles JavaScript d'origine donnent les mêmes coups en Rust ; et chaque trou se finit, sans balle qui tourne sans fin.
use boing::{physique::*, robot::*, trous::trous};
#[test] fn memes_coups() {
    let trous = trous(); let (mut n, mut pareils) = (0, 0); let mut ecarts = vec![];
    for l in include_str!("coups.txt").lines() {
        let v: Vec<f64> = l.split(' ').map(|x| x.parse().unwrap()).collect(); let tr = &trous[v[0] as usize]; let mut b = Balle::neuve(tr); let (mut t, mut q, mut evs, mut corps) = (0., 0., vec![], vec![]);
        let mut i = 0; while (i as f64) < v[3] / PAS { b.pas(tr, t, None, &mut corps); t += PAS; i += 1; } b.frappe(v[1], v[2]);
        for n in 0..3000 { b.pas(tr, t, Some(&mut evs), &mut corps); t += PAS; if b.canon.is_some() { q += PAS; if q > v[4] { b.feu(tr, t); } } if b.finie != Fin::Non || n > 20 && b.au_repos() { break; } }
        let d = loin(b.p, [v[7], v[8], v[9]]); n += 1; if b.finie as usize as f64 == v[5] && d < 0.01 && evs.len() as f64 == v[10] { pareils += 1; } else { ecarts.push(format!("{} : fin {:?} contre {}, écart {d:.3}, {} faits contre {}", tr.id, b.finie, v[5], evs.len(), v[10])); }
    }
    println!("{pareils} coups pareils sur {n}"); for e in &ecarts { println!("  {e}"); } assert!(pareils as f64 >= n as f64 * 0.98, "les règles ne donnent plus les mêmes coups");
}
fn hasard(mut g: u64) -> impl FnMut() -> f64 { move || { g = g * 16807 % 2147483647; g as f64 / 2147483647. } }
/// comme l'ancien parcours.mjs : un robot essaie des centaines de coups depuis chaque place
#[test] fn chaque_trou_se_finit() {
    let mal: usize = std::thread::scope(|s| (0..18usize).map(|n| s.spawn(move || {
        let tr = &trous()[n]; let mut h = hasard(7 + n as u64); let depart = Balle::neuve(tr); let (mut un, mut etoile, mut coince) = (0, 0, 0); let mut poses = vec![];
        for _ in 0..700 { let c = Coup { a: (h() - 0.5) * 2.6, f: 0.08 + h() * 0.92, w: h() * 6., tir: h() * 5.5 }; let r = joue(tr, &depart, 0., c); un += (r.b.finie == Fin::Trou) as u32; etoile += r.etoile as u32; coince += r.sans_fin as u32; if r.b.finie == Fin::Non && !r.sans_fin && poses.len() < 40 { poses.push((r.b, r.t)); } }
        for i in 0..500 { if poses.is_empty() { break; } let (b, t) = &poses[i % poses.len()]; let c = Coup { a: h() * 6.28, f: 0.08 + h() * 0.92, w: h() * 6., tir: h() * 5.5 }; let r = joue(tr, b, *t, c); etoile += r.etoile as u32; coince += r.sans_fin as u32; assert!(r.b.p.iter().chain(&r.b.v).all(|x| x.is_finite())); }
        let mut finir = |flou: f64, essais: usize, t: f64| { let (mut b, mut t, mut m) = (Balle::neuve(tr), t, 0); while m < 9 && b.finie != Fin::Trou { let c = meilleur(tr, &b, t, &mut h, essais).unwrap(); let c = Coup { a: c.a + (h() - 0.5) * flou * 0.5, f: (c.f * (1. + (h() - 0.5) * flou * 0.8)).clamp(0.05, 1.), w: (c.w + (h() - 0.5) * flou).max(0.), tir: c.tir }; let r = joue(tr, &b, t, c); m += 1; t = r.t; if r.b.finie == Fin::Trou || r.b.finie == Fin::Non { b = r.b; } } (m, b.finie == Fin::Trou) };
        let (coups, fini) = finir(0., 400, 0.); let moy = [0.9, 0.5, 0.15].map(|f| (0..12).map(|k| finir(f, 60, k as f64 * 0.4).0).sum::<u32>() as f64 / 12.);
        let mut i = 0; while un == 0 && coups > 1 && i < 5000 { i += 1; let c = Coup { a: (h() - 0.5) * 2.6, f: 0.08 + h() * 0.92, w: h() * 6., tir: h() * 5.5 }; un += (joue(tr, &depart, 0., c).b.finie == Fin::Trou) as u32; }
        let ok = fini && coups <= tr.par && (un > 0 || coups == 1) && coince == 0 && etoile > 0; println!("{} {:2} {:11} par {} · robot {coups} · étoile {etoile} · sans fin {coince} · petit {:.1} moyen {:.1} habile {:.1}", if ok { "✓" } else { "✗" }, n + 1, tr.id, tr.par, moy[0], moy[1], moy[2]); !ok as usize
    })).collect::<Vec<_>>().into_iter().map(|h| h.join().unwrap()).sum()); assert_eq!(mal, 0, "trous à revoir");
}
