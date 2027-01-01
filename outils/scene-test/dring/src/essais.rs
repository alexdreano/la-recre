//! La mise en scène, sans carte graphique : tout ce qui se voit, du début à la fin de chaque boutique.
use super::*;
fn fichier(nom: &str) -> Vec<u8> { std::fs::read(format!("{}/../../../games/dring/rust/{nom}.bin", env!("CARGO_MANIFEST_DIR"))).expect("relevé absent") }
fn jeu(id: &str) -> Dring { ouvrir(&[fichier("leger"), fichier(&format!("{id}-leger"))].concat(), 5, true, 1.6).unwrap() }
/// rien de perdu dans l'espace : positions et tailles sont de vrais nombres
fn sain(j: &mut Dring) { let s = j.l.as_ref().unwrap().racine; j.m.tout_placer(s); for (i, n) in j.m.noeuds.iter().enumerate() { assert!(n.p.0.is_finite() && n.p.1.is_finite() && n.p.2.is_finite() && n.e.0.is_finite() && n.r.1.is_finite(), "objet {i} : {:?} {:?}", n.p, n.e); } assert!(j.cam.p.0.is_finite() && j.image().passes.len() == 1); }
fn tenir(id: &str) {
    let mut j = jeu(id); sain(&mut j); j.charger(false, ""); j.jouer(true); let total = j.g.total(); let mut noeuds = 0; let mut vu = HashMap::<String, usize>::new(); let mut fini = None; j.robot = Some(0.9);
    for k in 0..100 * 60 * 4 { // cent minutes, quatre images par seconde ; les règles gardent leur pas
        for _ in 0..15 { j.avance(1. / 60.); } j.suite(0.25_f64.min(0.05)); for f in serde_json::from_str::<Vec<Vec<serde_json::Value>>>(&j.faits()).unwrap() { *vu.entry(f[0].as_str().unwrap().into()).or_default() += 1; assert!(f[1..].iter().all(|x| x.is_number()), "{f:?}"); }
        if k == 20 * 240 { noeuds = j.m.noeuds.len(); } if k % 2400 == 0 { sain(&mut j); } if fini.is_none() && j.g.agrandis() == total { fini = Some(k / 240); if k > 21 * 240 { break; } }
    }
    println!("{id} : tout construit en {fini:?} min, {noeuds} puis {} objets, {vu:?}", j.m.noeuds.len()); assert!(fini.is_some()); for q in ["pose", "prend", "achete", "paie", "ramasse", "agrandi", "salle", "voyage", "dring", "ravi", "garder", "grandir", "souris", "livraison", "pointe", "celebre", "pluie"] { assert!(vu.contains_key(q), "{id} : jamais « {q} »"); }
    assert!(j.m.noeuds.len() < noeuds + 400, "les objets s'accumulent"); let s = j.sauver(); let r = relire(&s); let g = j.g.sauver(); assert!(r.faits == g.faits && r.paye.len() == g.paye.len() && (r.stats.temps - g.stats.temps).abs() < 1e-6 && r.stats.gagne == g.stats.gagne && (r.bourse - g.bourse).abs() < 1e-6); j.charger(false, &s); assert_eq!((j.g.agrandis(), j.g.stats.ravis), (r.faits.len() - LIBRES + r.etoiles as usize, r.stats.ravis)); j.vivre(1.); sain(&mut j);
}
#[test] fn village() { tenir("village"); } #[test] fn port() { tenir("port"); } #[test] fn montagne() { tenir("montagne"); } #[test] fn marche() { tenir("marche"); }
/// d'une boutique à l'autre et retour, trois tours : rien ne reste de la précédente
#[test] fn voyage() {
    let mut j = jeu("village"); let mut avant = 0;
    for tour in 0..3 { for (de, a) in [("village", "port"), ("port", "montagne"), ("montagne", "marche"), ("marche", "village")] { j.charger(false, ""); j.construire(12); j.vivre(2.); j.quitter(); assert!(j.m.oublier(de).is_some()); assert!(j.m.cherche(&format!("{de}.trou")).is_none()); j.m.joindre(&fichier(&format!("{a}-leger"))).unwrap(); j.entrer(a).unwrap(); j.charger(true, ""); j.vivre(1.); sain(&mut j); assert_eq!(j.g.b.id, a); } let n = [j.l.as_ref().unwrap().racine, j.m.scenes[j.commun].racine].map(|r| j.m.descendants(r).len()).iter().sum::<usize>(); println!("tour {tour} : {n} objets"); if tour == 1 { avant = n; } if tour == 2 { assert!(n <= avant + 60); } }
}
/// les vieilles sauvegardes du navigateur se relisent, même abîmées
#[test] fn sauvegardes() { let g = relire(r#"{"faits":["tomates"],"paye":{"oeufs":12.5},"etoiles":2,"stats":{"ravis":41,"boudeurs":3,"vendus":90,"gagne":812,"temps":300.5},"bourse":77}"#); assert_eq!((g.faits.len(), g.etoiles, g.stats.ravis, g.bourse), (1, 2, 41., 77.)); assert_eq!(g.paye.iter().find(|p| p.0 == "oeufs").map(|p| p.1), Some(12.5)); for t in ["", "{}", "null", "[1", r#"{"faits":null,"bourse":"x"}"#] { assert!(relire(t).faits.is_empty()); } }
