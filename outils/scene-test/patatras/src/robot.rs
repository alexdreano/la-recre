//! Des joueurs automatiques, pour mesurer et comparer avec le JavaScript. Ils ne décident que tous les dixièmes de seconde, comme une main.
use crate::regles::touches::*; use scene_paf::horloge::De;
/// une suite de touches tirée au hasard : la même des deux côtés. `adresse` de 0 (tape n'importe quoi) à 1 (pousse, saute peu, laisse finir ses figures)
pub fn suite(graine: u64, adresse: f64, secondes: f64) -> Vec<u32> {
    let mut d = De::nouveau(graine); let mut v = vec![]; let n = (secondes * 60.) as usize; let mut t; while v.len() < n { t = if d.un() < 0.86 { HAUT } else if d.un() < 0.3 { BAS } else { 0 }; let q = d.un(); if q < 0.5 - 0.15 * adresse { t |= if d.un() < 0.5 { GAUCHE } else { DROITE }; }
        let duree = 6 * (2 + (d.un() * 9.) as usize); if d.un() < 0.42 - 0.12 * adresse { for _ in 0..duree { v.push(t | SAUT); } // on lâche : ça saute. Puis peut-être une figure
            let r = d.un(); let dir = [0, GAUCHE, DROITE, HAUT, BAS][(d.un() * 5.) as usize]; let vol = 6 * (3 + (d.un() * (5. - 3. * adresse)) as usize); for k in 0..vol { v.push(if r < 0.35 { if (6..12).contains(&k) { dir | FLIP } else { 0 } } else if r < 0.6 { if k > 6 { t & !HAUT | PRISE } else { t } } else if adresse > 0.5 { 0 } else { t }); } for _ in 0..18 { v.push(if adresse > 0.5 { 0 } else { t }); } } else { for _ in 0..duree { v.push(t); } } } v.truncate(n); v
}
