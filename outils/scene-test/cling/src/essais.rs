//! Les règles, sans affichage : cargo test --profile rapide
use crate::{niveaux::*, physique::*, pieces::*};

fn hexa(s: &str) -> f64 { f64::from_bits(u64::from_str_radix(s, 16).unwrap()) }
/// Les montages de tous les niveaux et 80 montages au hasard finissent au bit près comme dans la version JavaScript d'avant (`reference.txt` : fin, durée, cloche, billes rentrées, puis place et angle de chaque bille).
#[test]
fn comme_avant() {
    let niv = niveaux(); let mut n = 0;
    for l in include_str!("../reference.txt").lines() {
        let m: Vec<&str> = l.split(' ').collect(); let (niveau, poses, m) = if m[0] == "N" { let n = &niv[m[1].parse::<usize>().unwrap()]; (n.clone(), n.sols[m[2].parse::<usize>().unwrap()].clone(), &m[3..]) } else {
            let v = |s: &str| s.parse::<f64>().unwrap(); let poses = m[4].split(';').map(|q| { let q: Vec<&str> = q.split(',').collect(); pose(Genre::de(q[0]).unwrap(), v(q[1]), v(q[2]), v(q[3]), v(q[4])) }).collect();
            (Niveau { depart: [v(m[1]), 9.], but: [v(m[2]), 0.3], large: 1., cloche: Some([0., 5.]), n: 5, rythme: 0.6, suite: m[3].split(',').map(Matiere::de).collect(), fixes: vec![], attente: vec![], ..niv[0].clone() }, poses, &m[5..])
        };
        let mut e = Essai::neuf(&niveau, &poses); let fin = e.jouer(&niveau); let ici = l.get(..60).unwrap_or(l);
        assert_eq!(fin, match m[0] { "gagne" => Some(Fin::Gagne), "perdu" => Some(Fin::Perdu), _ => None }, "{ici}"); assert_eq!(e.m.t, hexa(m[1]), "{ici}"); assert_eq!((e.cloche as usize, e.rentrees), (m[2].parse().unwrap(), m[3].parse().unwrap()), "{ici}");
        for (b, q) in e.m.billes.iter().zip(&m[4..]) { let q: Vec<f64> = q.split(',').map(hexa).collect(); assert_eq!([b.x, b.y, b.a], q[..], "{ici}"); } assert_eq!(e.m.billes.len(), m.len() - 4); n += 1;
    }
    assert!(n > 120);
}
/// chaque niveau se finit avec ses montages, sans rien qui se touche ni qui manque ; le premier rapporte les trois étoiles ; aucun ne se gagne sans rien poser
#[test]
fn tout_se_finit() {
    for n in niveaux() {
        assert_ne!(Essai::neuf(&n, &[]).jouer(&n), Some(Fin::Gagne), "{} se gagne sans rien poser", n.nom);
        for (j, s) in n.sols.iter().enumerate() {
            let s: Vec<Pose> = s.iter().enumerate().map(|(i, p)| Pose { id: i as u32 + 1, ..*p }).collect();
            for p in &s { assert!(s.iter().filter(|q| q.k == p.k).count() <= n.stock.iter().find(|q| q.0 == p.k).map_or(0, |q| q.1), "{} : trop de {:?}", n.nom, p.k); if let Some(g) = gene(p, &obstacles(&n, &s, Some(p.id))) { assert!(g[2] <= 0.03, "{} : {:?} touche un autre objet", n.nom, p.k); } }
            let mut e = Essai::neuf(&n, &s); e.jouer(&n); let et = etoiles(&n, &e, s.len()); assert!(et & 1 == 1 && (j > 0 || et == 7), "{} : montage {j}, étoiles {et}", n.nom);
        }
    }
}

/* ── La partie entière, avec son décor ── */
mod partie {
    use crate::{niveaux::niveaux, pieces::{GENRES, Genre}, scene::Rect, *};
    use vivant::Regles;
    fn neuve(graine: u64) -> Partie { let mut p = ouvrir(include_bytes!("../../../../games/cling/rust/leger.bin"), graine, true, 1.6).unwrap(); p.sc.ecran(1280., 800., 1.); p.viser(Rect { x: 150., y: 6., l: 1000., h: 788. }, true); p }
    fn avancer(p: &mut Partie, s: f64) { for _ in 0..(s * 60.) as usize { p.avancer(1. / 60., 0, 1.6); } }
    fn sain(p: &Partie) { let c = p.camera(); assert!([c.p.0, c.p.1, c.p.2].iter().chain(&c.decale).chain(&p.billes()).chain(&p.contour()).chain(&p.tableau()).all(|v| v.is_finite()), "un nombre infini"); }
    /// le robot pose le montage enregistré : chaque niveau se gagne avec ses trois étoiles, et rien ne s'accumule
    #[test]
    fn le_robot_gagne_partout() {
        let mut p = neuve(3); let mut plus = 0;
        for tour in 0..2 { for i in 0..24 { p.commencer(i, false); p.robot(0.); let mut t = 0.; while p.ecran != Ecran::Fin && t < 40. { avancer(&mut p, 0.5); sain(&p); t += 0.5; } assert_eq!(p.ecran, Ecran::Fin, "niveau {}", i + 1); let f: String = p.faits(); assert!(f.contains("[\"fini\",7.0]"), "niveau {} : {}", i + 1, &f[f.len().saturating_sub(200)..]); if tour == 0 { plus = plus.max(p.sc.compte()); } } }
        assert!(p.sc.compte() <= plus, "des objets restent : {} puis {plus}", p.sc.compte());
    }
    /// sans rien poser, on rate, on revient aux objets, et l'aide arrive au troisième essai
    #[test]
    fn rater_ramene_aux_objets() { let mut p = neuve(5); p.commencer(9, false); for k in 1..=3 { assert!(!p.aide()); p.espace(); assert_eq!(p.phase, Phase::Essai); let mut t = 0.; while p.phase != Phase::Pose && t < 40. { avancer(&mut p, 0.25); t += 0.25; } assert_eq!((p.phase, p.essais), (Phase::Pose, k)); } assert!(p.aide()); p.pouce(); assert!(p.at.conseil.is_some()); }
    #[test]
    fn meme_graine_meme_partie() { let jouer = || { let mut p = neuve(11); p.commencer(20, false); p.robot(0.); avancer(&mut p, 4.); let c = p.camera(); (p.billes(), [c.p.0, c.p.1, c.p.2], p.faits()) }; assert_eq!(jouer(), jouer()); }
    /// l'essai de la partie, ralenti compris, finit comme l'essai seul
    #[test]
    fn meme_essai_que_la_reference() { let mut p = neuve(1); let n = niveaux(); for i in [0, 7, 13, 23] { p.commencer(i, false); p.robot(0.); while p.heure().1.is_none() { avancer(&mut p, 0.05); } let mut e = crate::pieces::Essai::neuf(&n[i], &n[i].sols[0]); e.jouer(&n[i]); assert_eq!(p.heure().1, e.fin); } }
    /// au doigt et à la souris : sortir un objet, le poser, le tourner, le retourner, annuler, l'enlever
    #[test]
    fn construire_a_la_main() {
        let mut p = neuve(2); p.commencer(9, false); let k = Genre::Rail; let avant = p.reste(k); p.at.plateau = Rect { x: 1160., y: 100., l: 100., h: 300. }; let [x, y] = p.sc.vers_ecran(-1., 3.); assert!(p.saisir(k, 1, 1200., 150., false)); p.glisser(1, 1100., 200., false); p.glisser(1, x, y, false); assert!(p.at.glisse()); p.deposer(1, x, y, false);
        assert_eq!((p.poses.len(), p.reste(k)), (1, avant - 1)); assert!((p.poses[0].x + 1.).hypot(p.poses[0].y - 3.) < 0.1, "{:?}", p.poses[0]); assert!(!p.contour().is_empty());
        let c = p.contour(); p.pivoter(1, c[5], c[6]); p.glisser(1, c[2] + 60., c[3] + 60., false); p.deposer(1, 0., 0., false); assert!(p.poses[0].a != 0.); p.annuler(); assert_eq!(p.poses[0].a, 0.); assert!(p.touche("KeyQ", false, false, false) || p.at.sel.is_none());
        // posé sur le plateau, l'objet y retourne
        let [x, y] = p.sc.vers_ecran(p.poses[0].x, p.poses[0].y); p.prendre(2, x, y, true); p.glisser(2, x + 40., y, true); p.glisser(2, 1200., 200., true); assert!(p.sc.loupe.is_some()); p.deposer(2, 1200., 200., false); assert!(p.poses.is_empty() && p.sc.loupe.is_none()); p.annuler(); assert_eq!(p.poses.len(), 1);
        // interrompu, le geste ne change rien
        let a = p.poses.clone(); p.prendre(3, x, y, false); p.glisser(3, x + 90., y - 50., false); p.pause(true); assert_eq!(p.poses[0].x, a[0].x); p.pause(false); p.vider(); assert!(p.poses.is_empty()); avancer(&mut p, 1.); sain(&p);
    }
    #[test]
    fn le_bac_se_garde_et_se_reprend() { let mut p = neuve(4); p.bac(""); for k in GENRES { p.ajouter(k); } let n = p.poses.len(); assert!(n > 14, "{n}"); p.autre_bille(); p.autre_lieu(); let g = p.garder_bac(); p.bac(&g); assert_eq!((p.poses.len(), p.garder_bac()), (n, g)); p.espace(); for _ in 0..20 { p.espace(); } avancer(&mut p, 30.); sain(&p); assert!(p.sc.billes.len() <= 14); p.bac("{\"poses\":[{\"k\":\"rien\"},{\"k\":\"rail\",\"x\":1e9,\"y\":2}],\"depart\":[null,3]}"); assert_eq!(p.poses.len(), 1); avancer(&mut p, 1.); sain(&p); }
    /// n'importe quels gestes, dans n'importe quel ordre
    #[test]
    fn rien_ne_casse_au_hasard() {
        let mut p = neuve(8); let mut d = vivant::De::nouveau(99); let mut plus = 0;
        for i in 0..6000 { let (x, y) = (d.un() * 1280., d.un() * 800.); let g = GENRES[(d.un() * 17.9) as usize]; match (d.un() * 22.) as usize { 0 => p.commencer((d.un() * 23.9) as usize, d.un() < 0.5), 1 => { let g = p.garder_bac(); p.bac(&g); } 2 => p.pause(d.un() < 0.5), 3 => p.espace(), 4 => p.annuler(), 5 => p.pouce(), 6 => { p.saisir(g, 1, x, y, d.un() < 0.5); } 7..=11 => p.glisser(1, x, y, d.un() < 0.5), 12 | 13 => p.deposer(1, x, y, d.un() < 0.2), 14 => p.prendre(1, x, y, false), 15 => p.ajouter(g), 16 => { p.touche(["Tab", "ArrowLeft", "ArrowUp", "KeyQ", "KeyF", "Delete", "Escape"][(d.un() * 6.9) as usize], d.un() < 0.3, false, false); } 17 => p.outil(['g', 'd', 'f', 'x'][(d.un() * 3.9) as usize], true), 18 => p.molette(x, y, 1., false), 19 => p.pivoter(1, x, y), 20 => p.mode = (d.un() * 2.9) as usize, _ => { if d.un() < 0.1 { p.accueil(); } } } for _ in 0..2 { p.avancer(0.03, 0, 1.6); } sain(&p); p.avant(); p.faits(); if i > 1000 { plus = plus.max(p.sc.compte()); } }
        assert!(plus < 4000, "{plus}");
    }
}
