//! Photographie le jeu sans navigateur : [DECOR=noel] [VUE='{"m":"h","vue":"visage"}'] cargo run --profile rapide -- photo dossier [secondes] [largeur hauteur]
use froufrou::*; use vivant::*;
fn main() {
    let lire = |n: &str| std::fs::read(format!("{}/../../../games/froufrou/{n}.bin", env!("CARGO_MANIFEST_DIR"))).unwrap_or_else(|_| panic!("{n} absent")); let lieu = std::env::var("DECOR").unwrap_or("hiver".into()); let v = std::env::var("VUE").ok().map(|v| serde_json::from_str::<serde_json::Value>(&v).expect("VUE"));
    photographier("froufrou", "commun", |f, a, joue| { let mut o = f.to_vec(); o.extend(lire(&format!("rust/{lieu}"))); let mut s = ouvrir(&o, 7, std::env::var("LEGER").is_ok(), a).unwrap(); if joue { s.niveau(false); s.atelier(); } if let Some(v) = &v { s.essayer(v); } loop { let l = s.manque(); if l.is_empty() { break s; } for n in l { s.donner(&n, &lire(&format!("rust/habits/{n}"))).unwrap(); } } });
}
