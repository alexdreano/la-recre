//! Les contrôles automatiques de Paf, sans image. Chacun rend faux dès qu'une limite est dépassée.
use crate::paf::{regles::*, robot::*};
use std::thread;

#[derive(Default)] struct Bilan { gagne: bool, fini: bool, frappes: u32, points: u32, rates: u32, long: u32, secondes: f64, fautes: Vec<String>, raisons: std::collections::BTreeMap<String, u32> }
/// un match entier, avec ce qui ne doit jamais arriver à la balle
fn match_(niveau: usize, adresse: f64, graine: u64) -> Bilan {
    const DT: f64 = 1. / 60.; let mut de = De::nouveau(graine); let mut m = Match::nouveau(niveau, Box::new(move || de.tirer())); let mut r = Robot::nouveau(adresse, graine); let mut b = Bilan::default(); let mut calme = 0.;
    while !m.terminee && b.secondes < 1200. {
        let (t, f) = r.jouer(&m, DT); if let Some(c) = f { m.frapper(c, t); } m.avancer(DT, t); b.secondes += DT; let p = m.balle.p; let mut faute = |s: &str| if b.fautes.len() < 3 { b.fautes.push(format!("{s} à {:.1} s du match {graine} : balle en {p:.2?}", b.secondes)); };
        if p.iter().any(|v| !v.is_finite()) { faute("balle perdue"); break; } if p[1] < 0.07 { faute("balle sous le sol"); }
        if !m.balle.sortie && (p[0].abs() > 5.02 && p[2].abs() > 1. /* la porte, de part et d’autre du filet */ || p[2].abs() > 10.02) && p[1] < 2.9 { faute("balle dans une paroi"); }
        // un échange où personne ne touche plus la balle doit finir tout seul
        calme += DT; for f in &m.faits { match f { Fait::Frappe { .. } => { b.frappes += 1; calme = 0.; } Fait::Point { moi, dit, .. } => { b.points += 1; calme = 0.; *b.raisons.entry(format!("{} {dit}", if *moi { "moi" } else { "lui" })).or_default() += 1; } Fait::Rate { .. } => b.rates += 1, _ => {} } } if m.phase != Phase::Jeu { calme = 0.; } if calme > 8. { faute("balle coincée"); calme = 0.; }
    }
    b.gagne = m.jeux[0] > m.jeux[1]; b.fini = m.terminee; b.long = m.long; b
}
/// `robots` : trois adresses contre trois niveaux. Les parts de victoires restent proches de celles du Paf d'origine, et aucune balle ne se perd
pub fn robots(n: u64) -> bool {
    const ATTENDU: [[f64; 3]; 3] = [[82., 98., 100.], [20., 78., 100.], [12., 55., 100.]]; const ECART: f64 = 14.;
    let taches: Vec<_> = (0..9).map(|k| thread::spawn(move || (1..=n).map(|g| match_(k / 3, [0.35, 0.65, 0.95][k % 3], g)).collect::<Vec<_>>())).collect(); let mut bon = true;
    for (k, l) in taches.into_iter().enumerate() {
        let l = l.join().unwrap(); let part = l.iter().filter(|b| b.gagne).count() as f64 * 100. / n as f64; let points = l.iter().map(|b| b.points).sum::<u32>() as f64; let som = |f: fn(&Bilan) -> f64| l.iter().map(f).sum::<f64>();
        let fautes: Vec<_> = l.iter().flat_map(|b| &b.fautes).collect(); let finis = l.iter().all(|b| b.fini); let but = ATTENDU[k / 3][k % 3]; let ok = (part - but).abs() <= ECART && fautes.is_empty() && finis; bon &= ok;
        println!("{} {:9} adresse {} : {part:3.0} % gagnés (attendu {but:.0}), {:.1} frappes par point, {:.0} s par match, plus long échange {}, {:.1} coups dans le vide{}", if ok { "✓" } else { "✗" }, NIVEAUX[k / 3].nom, [0.35, 0.65, 0.95][k % 3], som(|b| b.frappes as f64) / points, som(|b| b.secondes) / n as f64, l.iter().map(|b| b.long).max().unwrap(), som(|b| b.rates as f64) / n as f64, if finis { "" } else { ", match sans fin" });
        if std::env::var("RAISONS").is_ok() { let mut t = std::collections::BTreeMap::<&String, u32>::new(); for b in &l { for (k, v) in &b.raisons { *t.entry(k).or_default() += v; } } println!("    {}", t.iter().map(|(k, v)| format!("{k} {:.0} %", *v as f64 * 100. / points)).collect::<Vec<_>>().join(", ")); }
        for f in fautes.iter().take(3) { println!("    {f}"); }
    }
    bon
}

/// deux morceaux qui se touchent, le plus profond qu'on ait vu
type Pires = std::collections::BTreeMap<String, (f64, u32, String)>;
/// un match entier entre deux animaux sculptés : tout ce qui se traverse, à chaque image
fn corps_match(s: &crate::scene::Scene, qui: [usize; 2], niveau: usize, graine: u64) -> (Pires, u64, f64) {
    use crate::{geo::*, paf::{partie::*, squelette::*, volumes::*}}; use std::{cell::RefCell, rc::Rc};
    let paroi = |n: V| if n.1 > 0.5 { "sol" } else if n.0 != 0. { "vitre de côté" } else if n.2.abs() > 0. { "filet ou fond" } else { "court" }; let mut ou = [[0.; 3]; 2];
    const DT: f64 = 1. / 60.; let mut de = De::nouveau(graine); let mut p = Partie::nouvelle(s, Rc::new(RefCell::new(move |_| de.tirer()))).unwrap(); p.distribuer((0..2).map(|i| Perso { espece: qui[i], camp: CAMPS[i][0], visiere: false }).collect(), [(0., 0.), (1., 1.)]); p.commencer(niveau); let mut r = Robot::nouveau([0.5, 0.8][graine as usize % 2], graine); let mut pires = Pires::new(); let mut n = 0u64; let mut glisse = 0f64; let mut pieds: Vec<[V; 2]> = vec![]; let mut gestes = [NUL; 2]; let mut touches = (0u32, 0u32); let mut derniers = [0f64; 2]; let mut mains: Vec<[V; 2]> = vec![]; let mut sauts = std::collections::BTreeMap::new(); let mut queues: Vec<V> = vec![]; let mut vites: Vec<f64> = vec![];
    while p.ecran == Ecran::Jeu && n < 60 * 600 {
        let (t, f) = r.jouer(p.m.as_ref().unwrap(), DT); if let Some(c) = f { p.frapper(c, t); } p.avancer(DT, t, 1.6); n += 1; if p.ecran != Ecran::Jeu { break; } for i in 0..2 { if let Some(e) = &p.m.as_ref().unwrap().joueurs[i].elan { derniers[i] = e.duree; } }
        for (i, v) in p.vies().enumerate() {
            // au moment de la frappe, la balle est sur le tamis, à 8 cm près
            if p.faits.iter().any(|f| matches!(f, Fait::Frappe { moi, .. } if *moi == (i == 0))) { let j = &p.m.as_ref().unwrap().joueurs[i]; let sd = if i == 0 { 1. } else { -1. }; let b = V(j.p[0] - j.ou[0] * sd, j.ou[1], j.p[2] - j.ou[2] * sd); let d = tamis(&v.raquette, &Capsule { a: b, b, r: crate::paf::physique::R, r2: crate::paf::physique::R }).0; if std::env::var("TOUCHES").is_ok() { let q = v.pose[0].inv(); let r = Rep { r: Rot::y(if i == 0 { std::f64::consts::PI } else { 0. }), p: V(j.p[0], 0., j.p[2]) }.inv(); let (l, c, w) = (r * b, r * v.raquette.centre(), q * v.pose[BRAS[0] + MAIN].p); println!("touche {d:.3} {:?} balle ({:.2} {:.2} {:.2}) ecart ({:.2} {:.2} {:.2}) main ({:.2} {:.2} {:.2}) vit ({:.1} {:.1}) duree {:.2} place ({:.1} {:.1}) voulue {:.2} match {graine} {:.2} j{i}", j.coup, l.0, l.1, l.2, c.0 - l.0, c.1 - l.1, c.2 - l.2, w.0, w.1, w.2, j.v[0], j.v[2], derniers[i], j.p[0], j.p[2], (v.voulue - v.pose[POITRINE].inv() * v.raquette.centre()).long(), n as f64 * DT); } if d < 0.08 { touches.0 += 1; } else { touches.1 += 1; } }
            let l: Vec<(&str, usize, Capsule)> = v.b.volumes.iter().zip(v.capsules(&v.pose, |_| true)).map(|(v, c)| (v.quoi.as_str(), v.os, c)).collect(); let etat = || { let m = p.m.as_ref().unwrap(); let j = &m.joueurs[i]; format!("match {graine}, {:.2} s, joueur {i}, {:?}{}", n as f64 * DT, j.coup, if j.elan.is_some() { " en route" } else { "" }) };
            let mut note = |a: &str, b: &str, d: f64| if d < 0. { let e = pires.entry(format!("{a} / {b}")).or_insert((0., 0, String::new())); if d < -0.01 { e.1 += 1; if let Ok(q) = std::env::var("CAS") { if q == format!("{a} / {b}") { let r = v.pose[0].inv(); let l = |i: usize| { let q = r * v.pose[i].p; format!("({:.2} {:.2} {:.2})", q.0, q.1, q.2) }; println!("{:.1} {} | jambes {} {} {} / {} {} {} | bras g {} {} {} | raq {:?} | vol {:?} {:?}", d * 100., etat(), l(JAMBES[0]), l(JAMBES[0] + 1), l(JAMBES[0] + 2), l(JAMBES[1]), l(JAMBES[1] + 1), l(JAMBES[1] + 2), l(BRAS[1]), l(BRAS[1] + AVANT), l(BRAS[1] + MAIN), r * v.raquette.p, v.pieds[0].vol, v.pieds[1].vol); } } } if d < e.0 { e.0 = d; e.2 = etat(); } };
            let droite = |os: usize| (BRAS[0]..BRAS[1]).contains(&os) || (JAMBES[0]..JAMBES[1]).contains(&os); let bras = |q: &str| matches!(q, "bras" | "avant-bras" | "main"); let jambe = |q: &str| matches!(q, "cuisse" | "tibia" | "pied");
            for (k, a) in l.iter().enumerate() {
                if !(droite(a.1) && bras(a.0)) { note("raquette", a.0, raquette(&v.raquette, &a.2).0); } else if a.0 != "main" { note("raquette", "bras qui la tient", tamis(&v.raquette, &a.2).0); }
                for (q, r) in [(a.2.a, a.2.r), (a.2.b, a.2.r2)] { let (d, n) = court(q, r); note(a.0, paroi(n), d); }
                for b in &l[k + 1..] { let (x, y) = (a.0, b.0); let paire = |f: &dyn Fn(&str, &str) -> bool| f(x, y) || f(y, x); let memes = droite(a.1) == droite(b.1);
                    let voir = paire(&|x, y| matches!(x, "avant-bras" | "main") && matches!(y, "tronc" | "tete" | "oreille")) || bras(x) && bras(y) && !memes && x != "bras" && y != "bras" || jambe(x) && jambe(y) && !memes && !(x == "cuisse" && y == "cuisse") || paire(&|x, y| x == "oreille" && matches!(y, "tronc" | "bras")) || (x == "queue" && a.1 >= QUEUE + 2 || y == "queue" && b.1 >= QUEUE + 2) && x != y; if voir { note(x, y, entre(&a.2, &b.2).0); } }
            }
            for (q, r) in points_raquette(&v.raquette) { let (d, n) = court(q, r); note("raquette", paroi(n), d); }
            if let Ok(q) = std::env::var("PAS") { let l: Vec<f64> = q.split(' ').map(|x| x.parse().unwrap()).collect(); if l[0] as u64 == graine && l[1] as usize == i && (n as f64 * DT - l[2]).abs() < 0.25 { let j = &p.m.as_ref().unwrap().joueurs[i]; println!("pas {:.2} p ({:.2} {:.2}) v ({:.1} {:.1}) pieds {:?} {:?}", n as f64 * DT, j.p[0], j.p[2], j.v[0], j.v[2], v.pieds[0], v.pieds[1]); } }
            // un pied à plat ne bouge pas
            let f = [0, 1].map(|k| v.pose[JAMBES[k] + 3].p); let ici = p.m.as_ref().unwrap().joueurs[i].p; let saute = libm::hypot(ici[0] - ou[i][0], ici[2] - ou[i][2]) > 0.3; ou[i] = ici;
            // ni la raquette ni la main ne sautent d'une image à l'autre, vues depuis le corps
            let r = v.pose[POITRINE].inv(); let vues = [r * v.raquette.centre(), r * v.pose[BRAS[1] + MAIN].p]; if let Some(a) = mains.get(i) { for (k, seuil) in [(0, 0.55), (1, 0.35)] { let d: f64 = (vues[k] - a[k] as V).long(); if k == 0 && std::env::var("SUIVI").ok() == Some(format!("{graine} {i}")) { let c = vues[0]; println!("suivi {:.2} v {:.2} raq ({:.2} {:.2} {:.2}) voulue ({:.2} {:.2} {:.2}) {}", n as f64 * DT, d, c.0, c.1, c.2, v.voulue.0, v.voulue.1, v.voulue.2, etat()); } if d > seuil && !saute { *sauts.entry(["raquette", "main gauche"][k]).or_insert(0u32) += 1; if std::env::var("SAUTS").is_ok() { println!("saut {:.2} geste {:.2} {} {}", d, (v.voulue - gestes[i]).long(), ["raquette", "main"][k], etat()); } } } mains[i] = vues; } else { mains.push(vues); } gestes[i] = v.voulue;
            // le bout de la queue, par rapport au bassin : ni bond d'une image à l'autre, ni agitation sans fin
            let bout = v.pose[QUEUE + N_QUEUE - 1].p - v.pose[BASSIN].p; if let Some(a) = queues.get(i) { let d: f64 = (bout - *a).long() / DT; if !saute { vites.push(d); if d > 9. && std::env::var("QUEUES").is_ok() { println!("pointe {d:.1} {} {}", v.b.nom, etat()); } } } if i < queues.len() { queues[i] = bout; } else { queues.push(bout); }
            if let Some(a) = pieds.get(i) { if !saute { for k in 0..2 { if a[k].1 < 0.0325 && f[k].1 < 0.0325 { let d = f[k] - a[k]; let d = V(d.0, 0., d.2).long(); glisse = glisse.max(d); if d > 0.003 { if std::env::var("PIEDS").is_ok() && n % 7 == 0 { println!("{d:.3} {:?} vit {:?} os {:?}", v.pieds[k], p.m.as_ref().unwrap().joueurs[i].v, f[k]); } note("pied posé", "glisse", -0.01 - d); } } } } pieds[i] = f; } else { pieds.push(f); }
        }
    }
    pires.insert("queue / vive".into(), (0., vites.iter().filter(|v| **v > 9.).count() as u32, String::new())); pires.insert("queue / vue".into(), (0., vites.len() as u32, String::new()));
    for (k, c) in sauts { pires.insert(format!("saut / {k}"), (0., c, String::new())); } pires.insert("touche / bonne".into(), (0., touches.0, String::new())); pires.insert("touche / ratée".into(), (0., touches.1, String::new()));
    (pires, n, glisse)
}
/// `corps` : des matchs entiers entre les animaux sculptés, chacun son tour. Rien ne doit se traverser de plus d'un centimètre, aucun pied posé ne doit glisser
/// DES=6 devant `corps 6` ne rejoue que le match 6
pub fn corps(n: u64) -> bool {
    let s = std::sync::Arc::new(crate::paf::paquet::reunir(&std::fs::read("../../../games/paf/rust/paf.bin").unwrap(), &[], &std::fs::read("jeu/betes.bin").unwrap()).and_then(|o| crate::paf::paquet::ouvrir(&o)).unwrap()); let noms: Vec<String> = s.d.jeu["especes"].as_array().unwrap().iter().map(|e| e["nom"].as_str().unwrap().into()).collect(); let faits: Vec<usize> = (0..noms.len()).filter(|i| s.betes.iter().any(|b| b.nom == noms[*i])).collect();
    let suivant = std::sync::Arc::new(std::sync::atomic::AtomicU64::new(std::env::var("DES").map_or(1, |d| d.parse().unwrap()))); let fils = thread::available_parallelism().map_or(4, |n| n.get()).saturating_sub(2).max(1); let l: Vec<_> = (0..fils).map(|_| { let (s, f, k) = (s.clone(), faits.clone(), suivant.clone()); thread::spawn(move || { let mut r = vec![]; loop { let g = k.fetch_add(1, std::sync::atomic::Ordering::Relaxed); if g > n { return r; } let i = g as usize; r.push(corps_match(&s, [f[i % f.len()], f[(i * 2 + 1 + i / f.len()) % f.len()]], i % 3, g)); } }) }).collect();
    let mut tout = Pires::new(); let (mut images, mut glisse) = (0, 0f64); for (p, k, g) in l.into_iter().flat_map(|l| l.join().unwrap()) { images += k; glisse = glisse.max(g); for (q, (d, c, o)) in p { let e = tout.entry(q).or_insert((0., 0, String::new())); e.1 += c; if d < e.0 { e.0 = d; e.2 = o; } } }
    let mut v: Vec<_> = tout.into_iter().collect(); v.sort_by(|a, b| a.1.0.total_cmp(&b.1.0)); let mut prendre = |k: &str| v.iter().position(|x| x.0 == k).map_or(0, |i| v.remove(i).1.1); let (raq, main, oui, non) = (prendre("saut / raquette"), prendre("saut / main gauche"), prendre("touche / bonne"), prendre("touche / ratée")); let (vive, vue) = (prendre("queue / vive"), prendre("queue / vue")); let calme = vive as u64 * 100 < vue as u64; let doux = (raq + main) as u64 * 15000 < images * 2;
    let juste = oui * 100 >= (oui + non) * 96; println!("  {} à-coups : {raq} de la raquette, {main} de la main gauche (au plus un pour 15 000 images par joueur)\n  {} balle sur le tamis à la frappe : {oui} sur {} (au moins 96 %)", if doux { "✓" } else { "✗" }, if juste { "✓" } else { "✗" }, oui + non);
    println!("  {} bout de la queue à plus de 9 m/s : {:.2} % des images (moins de 1 %)", if calme { "✓" } else { "✗" }, vive as f64 * 100. / vue.max(1) as f64); let bon = doux && juste && calme && v.iter().all(|x| x.1.1 == 0) && glisse < 0.003; println!("{} {n} matchs, {images} images, animaux : {}", if bon { "✓" } else { "✗" }, faits.iter().map(|i| noms[*i].as_str()).collect::<Vec<_>>().join(", ")); println!("  {} pied posé : glisse d'au plus {:.1} mm par image", if glisse < 0.003 { "✓" } else { "✗" }, glisse * 1000.);
    for (q, (d, c, o)) in v.iter().take(24) { println!("  {} {q} : {:.1} cm au pire, {c} images au-delà de 1 cm ({o})", if *c == 0 { "✓" } else { "✗" }, -d * 100.); } bon
}

/// `allure` : la vitesse et l'élan des corps, fente comprise, tels qu'on les voit. Un animal ne part pas comme une flèche, surtout au moment de frapper
pub fn allure(n: u64) -> bool {
    use crate::paf::partie::*; use std::{cell::RefCell, rc::Rc}; let s = std::sync::Arc::new(crate::paf::paquet::ouvrir(&std::fs::read("../../../games/paf/rust/paf.bin").unwrap()).unwrap()); const DT: f64 = 1. / 60.;
    let l: Vec<_> = (1..=n).map(|g| { let s = s.clone(); thread::spawn(move || { let mut v: [Vec<(f64, f64)>; 4] = Default::default(); let mut de = De::nouveau(g); let mut p = Partie::nouvelle(&s, Rc::new(RefCell::new(move |_| de.tirer()))).unwrap(); p.commencer(g as usize % 3); let mut r = Robot::nouveau(0.8, g); let mut avant = [None; 2]; let mut sauts = 0;
        for _ in 0..60 * 150 { if p.ecran != Ecran::Jeu { break; } let (t, f) = r.jouer(p.m.as_ref().unwrap(), DT); if let Some(c) = f { p.frapper(c, t); } p.avancer(DT, t, 1.6); if p.ecran != Ecran::Jeu { break; } let Some(m) = &p.m else { break }; for (i, q) in p.vies().enumerate() { let c = q.corps(); let j = &m.joueurs[i]; if let Some((o, u)) = avant[i] { let w: crate::geo::V = (c - o) * (1. / DT); let a = (w - u).long() / DT; let k = i * 2 + (j.elan.is_some() || j.frappe > 0.3) as usize; if w.long() > 12. { sauts += 1; } else { v[k].push((w.long(), a)); } avant[i] = Some((c, w)); } else { avant[i] = Some((c, crate::geo::NUL)); } } } (v, sauts) }) }).collect::<Vec<_>>().into_iter().map(|t| t.join().unwrap()).collect(); let mut bon = true; let sauts: u32 = l.iter().map(|x| x.1).sum();
    for (k, nom) in ["moi, en course", "moi, en frappant", "l'autre, en course", "l'autre, en frappant"].iter().enumerate() { let (mut v, mut a): (Vec<f64>, Vec<f64>) = l.iter().flat_map(|x| &x.0[k]).copied().unzip(); v.sort_by(f64::total_cmp); a.sort_by(f64::total_cmp); let q = |l: &[f64], p: f64| l[((l.len() - 1) as f64 * p) as usize]; let (v99, a99) = (q(&v, 0.99), q(&a, 0.99)); let ok = v99 < 6.3 && a99 < [60., 80.][k % 2]; bon &= ok; println!("{} {nom:21} : vitesse {:.1} m/s d'ordinaire, {v99:.1} au pire centième, {:.1} au plus ; élan {:.0}, {a99:.0} et {:.0} m/s²", if ok { "✓" } else { "✗" }, q(&v, 0.5), q(&v, 1.), q(&a, 0.5), q(&a, 1.)); }
    println!("{} {sauts} déplacements d'un bloc", if sauts == 0 { "✓" } else { "✗" }); bon && sauts == 0
}
