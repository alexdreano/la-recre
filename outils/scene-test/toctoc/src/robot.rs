//! Un joueur automatique : il construit ce que demande le prochain visiteur.
use crate::regles::*; use K::*;
/// une pose de plus pour l'animal `e` : la case touchée
pub fn construire(i: &mut Ile, e: usize) -> Option<usize> {
    let m = *i.manque(e, &i.compter()).first()?; let k = match m.k { Haut => Maison, Grand => Arbre, Pont => Chemin, Colline => Terre, k => k };
    // une place au hasard, mais toujours la même pour la même île
    let g = i.c.iter().fold(17usize, |a, c| (a * 31 + c.h as usize + c.k as usize * 7 + c.n as usize) % 1000003); let libre = |f: &dyn Fn(&Case, usize) -> bool| (0..NN).filter(|q| f(&i.c[*q], *q)).max_by(|a, b| hasard(*a + g).total_cmp(&hasard(*b + g))); let sec = |c: &Case, _: usize| c.h > 0 && c.k == Rien && !c.s;
    let ou = match m.k { Haut | Grand => (0..NN).filter(|q| i.c[*q].k == k && i.c[*q].n < k.max()).max_by_key(|q| i.c[*q].n).or_else(|| libre(&sec)), Pont => libre(&|c, _| c.h == 0 && c.k == Rien), Colline => libre(&|c, _| c.h == 1 && !c.s), _ if k == Maison => libre(&|c, _| c.k == Maison && c.n < 4).or_else(|| libre(&sec)), _ if k == Bateau => libre(&|c, _| c.h == 0 && c.k == Rien), _ => libre(&sec) }.or_else(|| libre(&|c, _| c.k == Rien && !c.s))?;
    let t = if k.teinte() { (hasard(ou * 3 + g) * 6.) as u8 } else { 0 }; i.poser(ou, k, t).then_some(ou)
}
/// comme le robot des essais de la page : au plus près du milieu. La case, et ce qu'on y pose
pub fn suivant(i: &Ile) -> Option<(usize, K)> {
    let e = i.espoir(&[])?; let m = *i.manque(e, &i.compter()).first()?; let k = match m.k { Haut => Maison, Grand => Arbre, Pont => Chemin, Colline => Terre, k => k }; let loin = |q: &usize| libm::hypot((q % N) as f64 - 5.5, (q / N) as f64 - 5.5);
    let mut l: Vec<usize> = (0..NN).filter(|q| { let c = &i.c[*q]; let nu = c.k == Rien; match m.k { Pont => c.h == 0 && nu, _ if k == Maison => c.k == Maison && c.n < if m.k == Haut { 6 } else { 3 } || c.h > 0 && !c.s && nu, Grand => c.k == Arbre && c.n < 3, _ if k == Terre || k == Eau => c.h == 1 && !c.s && nu, Bateau => c.h == 0 && nu, _ => c.h > 0 && !c.s && nu } }).collect();
    l.sort_by(|a, b| loin(a).total_cmp(&loin(b))); if m.k == Haut { l.sort_by_key(|q| std::cmp::Reverse(if i.c[*q].k == Maison { i.c[*q].n } else { 0 })); }
    match l.first() { Some(q) => Some((*q, k)), None => (0..NN).find(|q| i.c[*q].h == 0 && i.c[*q].k == Rien && (0..4).any(|d| i.voisin(*q, d).is_some_and(|j| i.c[j].h > 0))).map(|q| (q, Terre)) }
}
