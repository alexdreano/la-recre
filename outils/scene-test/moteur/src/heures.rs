//! L'heure qu'il est dans un lieu : soleil ou lune, ciel, brume, lampes, image finale. Le décor préparé (`modeles/decor/jour.rs`) ne sait rien de l'heure : on passe de l'une à l'autre sans rien recalculer.
//! Trois moments au plus par lieu, un par direction de soleil préparée. Programmes : `commun/air.wgsl` et `commun/heures.wgsl`.
use crate::{chantier::{ombre, C}, geo::*, scene::*};
/// une couleur « #rrggbb », dans le calcul de la lumière
pub fn teinte(h: &str) -> C { [1, 3, 5].map(|i| { let v = u8::from_str_radix(&h[i..i + 2], 16).unwrap() as f32 / 255.; if v < 0.04045 { v / 12.92 } else { ((v + 0.055) / 1.055).powf(2.4) } }) }
pub fn forte(c: C, k: f32) -> C { c.map(|v| v * k) }
/// Un moment du jour
#[derive(Clone)] pub struct Moment { pub nom: &'static str, /// d'où vient la lumière principale, soleil ou lune, et ce qu'elle donne
    pub vers: V, pub soleil: C, /// lumière de rappel, sans ombre, et d'où elle vient
    pub contre: (C, V), /// le ciel : en haut, au milieu, à l'horizon, et la terre vue d'en haut
    pub haut: C, pub milieu: C, pub bas: C, pub terre: C, /// part du ciel dans la lumière, et couleur de ce qui n'en voit pas : l'herbe, les murs voisins
    pub ciel: f32, pub rebond: C, /// clarté autour de l'astre ; de 0, plein jour, à 1, nuit : étoiles et lune
    pub halo: C, pub nuit: f32, /// de 0 à 1
    pub lampes: f32, /// ce que le ciel et les lampes donnent en plus à ce qui bouge : la nuit, le héros reste plus clair que son fond
    pub heros: f32, /// (couleur, début, fin)
    pub brume: (C, f32, f32), pub finale: Finale, pub exposition: f32 }
/// La lumière de l'image en cours, telle que la carte graphique l'attend : à ranger dans `Etat::jour`
#[derive(Clone)] pub struct Jour { pub communs: Communs, pub hemi: Hemi, pub soleils: Vec<Soleil>, pub finale: Finale, pub ombre: Ombre, /// suite de la vue : trois soleils préparés, ciel, halo, rebond, soleil qui porte ombre, coin et taille de la carte des lampes
    pub suite: Vec<f32> }
fn m(a: f32, b: f32, k: f32) -> f32 { a + (b - a) * k } fn mc(a: C, b: C, k: f32) -> C { std::array::from_fn(|i| m(a[i], b[i], k)) }
/// `heure` : 0 le premier moment, 1 le deuxième, 1.5 à mi-chemin du troisième ; après le dernier, on revient au premier. `centre`, `rayon` : là où ce qui bouge fait de l'ombre. `lampes` : zone de la carte des lampes, `sol` : celle de l'image du sol
pub fn jour(l: &[Moment], heure: f64, centre: V, rayon: f64, sol: [f32; 4], lampes: [f32; 4]) -> Jour {
    let n = l.len(); let h = heure.rem_euclid(n as f64); let i = h as usize % n; let j = (i + 1) % n; passage((&l[i], i), (&l[j], j), h - i as f64, l, centre, rayon, sol, lampes)
}
/// D'un moment à un autre, `k` de 0 à 1. Le nombre qui accompagne chacun dit laquelle des trois directions de soleil préparées est la sienne : un lieu peut avoir autant de moments qu'il veut (Plouf : neuf), tant que leurs soleils viennent de trois côtés au plus. `cotes` : un moment par direction
#[allow(clippy::too_many_arguments)] pub fn passage((a, i): (&Moment, usize), (b, j): (&Moment, usize), k: f64, cotes: &[Moment], centre: V, rayon: f64, sol: [f32; 4], lampes: [f32; 4]) -> Jour {
    let k = doux(0., 1., k) as f32; let c = |f: fn(&Moment) -> C| mc(f(a), f(b), k); let v = |f: fn(&Moment) -> f32| m(f(a), f(b), k); let t = |v: V, w: f32| [v.0 as f32, v.1 as f32, v.2 as f32, w];
    // le soleil préparé ne tourne pas : l'un s'éteint pendant que l'autre s'allume. Le plus fort des deux porte l'ombre de ce qui bouge
    let de = |q: usize| -> C { let (x, y) = (if q == i { 1. - k } else { 0. }, if q == j { k } else { 0. }); std::array::from_fn(|n| a.soleil[n] * x + b.soleil[n] * y) }; let maitre = if k < 0.5 { i } else { j }; let autre = if k < 0.5 { j } else { i };
    let mut suite = vec![]; for q in 0..3 { let v = if q == i { Some(a.vers) } else if q == j { Some(b.vers) } else { cotes.get(q).map(|m| m.vers) }; let c = de(q); suite.extend([c[0], c[1], c[2], 0.]); suite.extend(t(v.map_or(HAUT, |v| v.unit()), 0.)); }
    let q = |c: C, w: f32| [c[0], c[1], c[2], w]; let nuit = v(|m| m.nuit); for x in [q(c(|m| m.haut), nuit), q(c(|m| m.milieu), v(|m| m.lampes)), q(c(|m| m.bas), v(|m| m.ciel)), q(c(|m| m.terre), 0.), q(c(|m| m.halo), 0.), q(c(|m| m.rebond), v(|m| m.heros))] { suite.extend(x); } suite.extend(std::array::from_fn::<f32, 4, _>(|q| (q == maitre) as u8 as f32)); suite.extend(lampes);
    let f = |g: fn(&Finale) -> f32| m(g(&a.finale), g(&b.finale), k); let vers = if k < 0.5 { a.vers } else { b.vers }.unit(); let astre = t(vers, 0.); let astre = [astre[0], astre[1], astre[2]];
    let soleil = |vers: V, c: C| { let v = t(vers.unit(), 0.); Soleil { couleur: c, vers: [v[0], v[1], v[2]] } }; let contre = { let v = t(a.contre.1.unit().vers(b.contre.1.unit(), k as f64).unit(), 0.); Soleil { couleur: mc(a.contre.0, b.contre.0, k), vers: [v[0], v[1], v[2]] } };
    let second = soleil(if k < 0.5 { b.vers } else { a.vers }, if autre == maitre { [0.; 3] } else { de(autre) });
    let (brume, de_, fin) = (c(|m| m.brume.0), v(|m| m.brume.1), v(|m| m.brume.2)); let mut o = ombre(vers, rayon, centre); o.zone = sol; let fort = v(|m| m.ciel);
    Jour { communs: Communs { haut: forte(c(|m| m.haut), fort), bas: forte(c(|m| m.bas), fort), sol: forte(mc(a.soleil, b.soleil, k), 0.25).map(|v| v.min(1.)), astre, trans: 1., brume: [brume[0], brume[1], brume[2], de_, fin], exposition: v(|m| m.exposition), env_force: 1. }, hemi: Hemi { ciel: [0.; 3], terre: [0.; 3] }, soleils: vec![soleil(vers, de(maitre)), second, contre], finale: Finale { net: f(|f| f.net), vite: f(|f| f.vite), fond: f(|f| f.fond), flou: f(|f| f.flou), eclat: f(|f| f.eclat), sat: f(|f| f.sat), ombre: mc(a.finale.ombre, b.finale.ombre, k) }, ombre: o, suite }
}
/// trois moments d'un parc fleuri : matin, couchant, soir aux lampions. Un point de départ, à régler pour chaque lieu
pub fn parc() -> Vec<Moment> {
    let t = teinte; let f = |net: f32, eclat: f32, sat: f32, o: &str| Finale { net, vite: 14., fond: 70., flou: 2.6, eclat, sat, ombre: t(o) };
    vec![Moment { nom: "matin", vers: V(-0.42, 0.62, 0.55), soleil: forte(t("#ffedc8"), 3.7), contre: (forte(t("#cfe4ff"), 0.5), V(0.5, 0.35, -0.8)), haut: t("#2f8fe6"), milieu: t("#8ccdf6"), bas: t("#fff0d4"), terre: t("#d8b9a0"), ciel: 0.92, rebond: forte(t("#e8bfa0"), 0.34), halo: forte(t("#ffedc8"), 0.9), nuit: 0., lampes: 0., heros: 1.05, brume: (t("#cfe6f2"), 30., 200.), finale: f(12., 0.5, 1.12, "#2a3a7c"), exposition: 1. },
        Moment { nom: "couchant", vers: V(0.86, 0.36, 0.5), soleil: forte(t("#ffb872"), 4.7), contre: (forte(t("#c79bff"), 0.7), V(-0.6, 0.3, -0.7)), haut: t("#3f74d0"), milieu: t("#f0a0a8"), bas: t("#ffcb7c"), terre: t("#c88a80"), ciel: 0.74, rebond: forte(t("#e08a72"), 0.30), halo: forte(t("#ffbf7d"), 1.), nuit: 0.1, lampes: 0.35, heros: 1.08, brume: (t("#f6bd9c"), 30., 220.), finale: f(12., 0.6, 1.1, "#2c2468"), exposition: 1. },
        Moment { nom: "soir", vers: V(-0.62, 0.55, -0.56), soleil: forte(t("#a9bcff"), 1.5), contre: (forte(t("#ffc49a"), 1.7), V(0.5, 0.4, 0.75)), haut: t("#141c62"), milieu: t("#46389e"), bas: t("#c968a4"), terre: t("#4a3a86"), ciel: 0.95, rebond: forte(t("#8a5a96"), 0.42), halo: forte(t("#8a9aff"), 0.35), nuit: 1., lampes: 1., heros: 1.7, brume: (t("#5a4a94"), 24., 180.), finale: f(12., 0.9, 1.12, "#140f40"), exposition: 1.05 }]
}
