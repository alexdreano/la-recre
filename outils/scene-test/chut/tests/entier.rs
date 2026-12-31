//! Le jeu complet, images et relevé compris : des nuits s'enchaînent, le monde ne grossit pas, l'image reste au même endroit de la maison.
use chut::*; use vivant::Regles;
fn jouer(fichier: &str, leger: bool, aspect: f64, graine: u64) {
    let f = std::fs::read(format!("../../../games/chut/rust/{fichier}.bin")).expect("relevé absent"); let mut j = ouvrir(&f, graine, leger, aspect).unwrap(); let poids = |j: &mut Chut| { let m = j.monde(); [m.noeuds.len(), m.formes.len(), m.matieres.len(), m.images.len()] };
    for _ in 0..60 { j.avancer(1. / 60., 0, aspect); } let mut l = vec![]; let sons = std::fs::read_to_string("../../../games/chut/musique.js").unwrap(); let mut vus = std::collections::BTreeSet::new();
    // chaque nuit de 1 à 9, deux fois : la seconde fois, tout ce qui sert existe déjà
    for tour in 0..2 { for n in 1..=9 { j.commencer(n, Some(n as i64)); j.auto = true; for i in 0..240 { j.avancer(1. / 60., 0, aspect); if i % 60 == 0 { let t = j.tableau(); assert!(t.iter().all(|v| v.is_finite()), "{t:?}"); assert!(t[0] != 1. || t[11].abs() < 1.3 && t[12].abs() < 1.3, "le chat sort de l'image : {t:?}"); j.image(); } } let o: Vec<Vec<serde_json::Value>> = serde_json::from_str(&j.faits()).unwrap(); assert!(o.iter().any(|x| x[0] == "nuit")); for x in o.iter().filter(|x| x[0] == "son") { let n = x[1].as_str().unwrap().to_string(); assert!(sons.contains(&format!(" {n}(")), "la page ne connaît pas le son {n}"); vus.insert(n); } } l.push(poids(&mut j)); println!("{fichier}, tour {tour} : nœuds, formes, matières, images {:?}", l[tour]); }
    println!("sons entendus : {vus:?}"); assert!((0..4).all(|i| l[1][i] <= l[0][i] + 12), "le monde grossit : {l:?}");
    // sans personne aux commandes puis avec un robot, jusqu'à la fin d'une partie
    j.commencer(6, Some(3)); j.auto = false; let mut t = 0; while j.ecran == Ecran::Jeu && t < 60 * 600 { j.avancer(1. / 60., if t % 400 < 200 { 2 } else { 1 }, aspect); t += 1; } println!("fin après {} s, écran {:?}", t / 60, j.ecran);
}
#[test] fn ordinateur() { jouer("complet", false, 1.6, 7); }
#[test] fn telephone_debout() { jouer("leger", true, 0.46, 11); }
