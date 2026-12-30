//! Le corps que les espèces partagent : tronc, bras, jambes, mains, maillot. Une espèce en change les mesures, les couleurs et l'épaisseur ; sa tête et sa queue sont à elle.
use super::{champ::*, maillage::*, *};
use std::sync::Arc;

/// les rondeurs d'une espèce
#[derive(Clone)]
pub struct Rondeurs { pub bassin: V, pub ventre: V, pub poitrine: V, pub cou: f64, pub cuisse: f64, pub genou: f64, pub cheville: f64, pub pied: f64, pub epaule: f64, pub coude: f64, pub poignet: f64, pub main: f64, pub doigt: f64, /// bas du maillot, encolure
    pub ourlet: f64, pub col: f64 }
type F = Arc<dyn Fn(V) -> f64 + Sync + Send>;
pub struct Corps { pub g: Gabarit, pub tronc: Vec<Bout>, pub membres: [Vec<Bout>; 2], pub jambes: [Vec<Bout>; 2], pub nu: F, pub maillot: F, pub coupe: F, pub tout: F, pub r: Rondeurs }

pub fn cote(v: [f64; 3], s: f64) -> V { V(v[0] * s, v[1], v[2]) }
fn tronc(g: &Gabarit, r: &Rondeurs) -> Vec<(f64, Bout)> {
    vec![(0., boule(BASSIN, V(0., g.bassin + 0.03, 0.), r.bassin)), (0.09, boule(VENTRE, V(0., g.ventre + 0.03, 0.018), r.ventre)), (0.09, boule(POITRINE, V(0., g.poitrine + 0.05, 0.), r.poitrine)), (0.05, cone(COU, V(0., g.cou, 0.), V(0., g.tete[1] - 0.12, 0.012), r.cou, r.cou * 0.96))]
}
fn bras(g: &Gabarit, r: &Rondeurs, k: usize) -> Vec<(f64, Bout)> {
    let s = [-1., 1.][k]; let e = cote(g.epaule, s); let d = V(REPOS_BRAS.0 * s, REPOS_BRAS.1, 0.).unit(); let (c, p) = (e + d * g.bras, e + d * (g.bras + g.avant)); let m = BRAS[k];
    vec![(0., cone(m, e, c, r.epaule, r.coude)), (0.02, cone(m + AVANT, c, p + d * 0.02, r.coude, r.poignet))]
}
fn jambe(g: &Gabarit, r: &Rondeurs, k: usize) -> Vec<(f64, Bout)> {
    let s = [-1., 1.][k]; let (h, n, c, o, b) = (cote(g.hanche, s), cote(g.genou, s), cote(g.cheville, s), cote(g.orteils, s), cote(g.bout_pied, s)); let j = JAMBES[k]; let q = r.pied;
    let talon = V(c.0, q * 0.86, c.2 - 0.02); let mut l = vec![(0., cone(j, h, n, r.cuisse, r.genou)), (0.03, cone(j + 1, n, c, r.genou, r.cheville)), (0.04, cone(j + 2, talon, V(o.0, q * 0.8, o.2), q * 0.92, q)), (0.03, boule(j + 3, V(b.0, q * 0.72, b.2 - q * 0.5), V(q * 1.12, q * 0.78, q)))];
    for x in [-0.62, 0., 0.62] { l.push((0.012, boule(j + 3, V(b.0 + x * q, q * 0.62, b.2 + q * (0.28 - x.abs() * 0.22)), V(q * 0.4, q * 0.52, q * 0.5)))); } l
}
/// plat dessous : le pied repose sur le sol
fn poser(d: f64, p: V) -> f64 { tailler(d, 0.004 - p.1, 0.02) }

/// `maillot` : le haut sans manches, soudé au corps ; sinon le corps est nu
pub fn corps(g: Gabarit, r: Rondeurs, maillot: bool) -> Corps { let c = corps_(g, r); if maillot { return c; } Corps { coupe: Arc::new(|_| 1.), maillot: Arc::new(|_| 9.), tout: c.nu.clone(), ..c } }
fn corps_(g: Gabarit, r: Rondeurs) -> Corps {
    let f = |l: Vec<(f64, Bout)>| Arc::new(l); let (t, b, j) = (f(tronc(&g, &r)), [0, 1].map(|k| f(bras(&g, &r, k))), [0, 1].map(|k| f(jambe(&g, &r, k))));
    let nu: F = { let (t, b, j) = (t.clone(), b.clone(), j.clone()); Arc::new(move |p| { let d = argile(&t, p); let k = (p.0 > 0.) as usize; let a = fondre(d, argile(&b[k], p), 0.035); let q = fondre(d, poser(argile(&j[k], p), p), 0.05); a.min(q).min(poser(argile(&j[1 - k], p), p)) }) };
    // ce que le tissu laisse à nu : emmanchures, encolure plus basse devant, dessous de l'ourlet. Négatif sous le tissu
    let coupe: F = { let (g, r) = (g.clone(), r.clone()); Arc::new(move |p| { let haut = V(p.0.abs(), p.1, p.2); let e = V::from(g.epaule); let d = REPOS_BRAS.unit(); let manche = r.epaule + 0.021 - d_cone(haut, e + d * 0.05 + V(0.018, -0.004, 0.), e + d * 0.7, 0., 0.); let col = (p.1 - (r.col - 0.35 * p.2.max(0.)) - 0.1 * p.0.abs()) * 0.9; let bas = (r.ourlet + 0.25 * p.0 * p.0 - p.1) * 0.95; manche.max(col).max(bas) }) };
    let maillot: F = { let (t, g, r, coupe) = (t.clone(), g.clone(), r.clone(), coupe.clone()); Arc::new(move |p| { let haut = V(p.0.abs(), p.1, p.2); let e = V::from(g.epaule); let d = REPOS_BRAS.unit();
        let evase = doux(r.ourlet + 0.13, r.ourlet, p.1); let mut m = argile(&t[..3], p) - 0.012 - 0.02 * evase * evase; m = fondre(m, d_cone(haut, e - V(0.05, 0.012, 0.), e + d * 0.03, r.epaule + 0.017, r.epaule + 0.014), 0.035); tailler(m, coupe(p), 0.01) }) };
    let tout: F = { let (n, m) = (nu.clone(), maillot.clone()); Arc::new(move |p| n(p).min(m(p))) };
    let plat = |l: Vec<(f64, Bout)>| l.into_iter().map(|b| b.1).collect::<Vec<_>>();
    Corps { tronc: plat(tronc(&g, &r)), membres: [0, 1].map(|k| plat(bras(&g, &r, k))), jambes: [0, 1].map(|k| plat(jambe(&g, &r, k))), nu, maillot, coupe, tout, g, r }
}
/// le corps nu et son maillot, d'un seul tenant
pub fn poser_corps<'a>(c: &'a Corps, peindre: &'a (dyn Fn(V, V) -> Peau + Sync), vers: &mut Modele) {
    let t = c.tout.clone(); let filet = mailler(&move |p| t(p), V(-0.62, -0.02, -0.34), V(0.62, c.g.tete[1], 0.36), 0.0125, 5);
    let bouts: Vec<&Bout> = c.tronc.iter().chain(c.membres.iter().flatten()).chain(c.jambes.iter().flatten()).collect(); let (coupe, tout) = (c.coupe.clone(), c.tout.clone()); let creux = move |p: V| tout(p);
    // la carte graphique découpe tissu et poils au pixel près, là où `bord` passe par zéro
    habiller(Morceau { filet, bouts, creux: Some(&creux), souplesse: 0.022, peindre: Box::new(move |p, n| { let bord = (-coupe(p)).clamp(-0.05, 0.05); let mut q = peindre(p, n); q.bord = bord; if bord > 0.012 { q.genre = Genre::Tissu; q.poil = 0.; } else { q.poil *= doux(0.004, 0.012, -bord).max(0.3); } q }) }, vers);
}
/// une main gantée de poils courts : paume, pouce et trois doigts
pub fn poser_mains(g: &Gabarit, r: &Rondeurs, peindre: &(dyn Fn(V, V) -> Peau + Sync), eponge: bool, vers: &mut Modele) {
    let repos = g.repos();
    for k in 0..2 {
        let s = [-1., 1.][k]; let m = BRAS[k]; let h = repos[m + MAIN]; let au = |v: V| h * V(v.0 * s, v.1, v.2); let q = r.main;
        let mut l = vec![(0., cone(m + MAIN, au(V(0., -0.02, 0.)), au(V(0., g.paume * 0.35, 0.)), r.poignet * 0.94, q * 0.86)), (0.02, tournee(m + MAIN, au(V(0., g.paume * 0.62, 0.)), V(q * 1.08, q, q * 0.72), h.r))];
        for f in 0..4 { let (a, b, c) = g.doigt_au_repos(f); let d = r.doigt * [1.1, 1., 1.05, 0.94][f]; l.push((0.014, cone(m + DOIGTS + f * 2, au(a), au(b), d, d * 0.98))); l.push((0.004, cone(m + DOIGTS + f * 2 + 1, au(b), au(c), d * 0.98, d * 0.86))); }
        let l = Arc::new(l); let c = au(V(0., g.paume, 0.)); let e = g.paume + g.doigt + 0.05; let f = { let l = l.clone(); move |p: V| argile(&l, p) };
        // les doigts ne se fondent pas entre eux : chacun rejoint la paume, puis tout est réuni
        let sep = { let l = l.clone(); move |p: V| { let paume = fondre((l[0].1.d)(p), (l[1].1.d)(p), 0.02); (0..4).map(|i| { let d = fondre((l[2 + i * 2].1.d)(p), (l[3 + i * 2].1.d)(p), 0.004); fondre(paume, d, 0.014) }).fold(paume, |a, b| fondre(a, b, 0.003)) } }; let _ = f;
        let filet = mailler(&sep, c - V(e, e, e), c + V(e, e, e), 0.0066, 4);
        habiller(Morceau { filet, bouts: l.iter().map(|b| &b.1).collect(), creux: Some(&sep), souplesse: 0.006, peindre: Box::new(peindre) }, vers);
        // le bracelet d'éponge, à la couleur du camp, couvre la jointure
        if !eponge { continue; } let d = h.r.1; let (a, b) = (h.p - d * 0.048, h.p + d * 0.004); let anneau = move |p: V| { let u = (p - a).dot(d) / (b - a).long(); let w = (p - a).le_long(d).long(); let l = (b - a).long(); tailler(((w - (r.poignet + 0.004)).abs() - 0.009).max(0.).hypot(((u - 0.5).abs() * l - l * 0.5 + 0.009).max(0.)) - 0.009, -1., 0.001) };
        let filet = mailler(&anneau, h.p - V(0.1, 0.1, 0.1), h.p + V(0.1, 0.1, 0.1), 0.006, 3); let os = libre(m + AVANT, |_| 0.);
        habiller(Morceau { filet, bouts: vec![&os], creux: None, souplesse: 0.01, peindre: Box::new(|_, _| Peau { couleur: [1.; 3], poil: 0., peigne: NUL, genre: Genre::Eponge, bord: 0.05 }) }, vers);
    }
}
/// un œil : une calotte bombée ; le dessin est fait par la carte graphique, dans son repère (u, v) rangé dans `poil`
/// `centre` : où est l'œil, vu de face ; il est posé sur la surface de `tete`, à peine enfoncé
pub fn place_oeil(tete: &dyn Fn(V) -> f64, centre: V, r: V) -> V { let mut z = centre.2 + 0.3; while tete(V(centre.0, centre.1, z)) > 0. && z > centre.2 - 0.3 { z -= 0.001; } V(centre.0, centre.1, z - r.2 * 0.42) }
pub fn poser_yeux(centre: V, vers_ou: V, r: V, vers: &mut Modele) {
    for s in [-1., 1.] {
        let c = V(centre.0 * s, centre.1, centre.2); let o = Rot::face(V(vers_ou.0 * s, vers_ou.1, vers_ou.2), HAUT); let filet = nappe(28, 12, |u, v| { let a = u * std::f64::consts::TAU; let k = (v * 1.45).min(1.45); let (sn, cs) = (k.sin(), k.cos()); c + o * V(a.cos() * sn * r.0, a.sin() * sn * r.1, cs * r.2) });
        let base = vers.sommets.len() as u32; for (p, _) in filet.p.iter().zip(&filet.n) { let l = o.inv() * (*p - c); let n = (o * V(l.0 / r.0 / r.0, l.1 / r.1 / r.1, l.2 / r.2 / r.2)).unit(); let signe = |v: f64| ((v * 0.5 + 0.5).clamp(0., 1.) * 255.).round() as u8;
            vers.sommets.push(Sommet { place: [p.0 as f32, p.1 as f32, p.2 as f32], normale: [n.0 as f32, n.1 as f32, n.2 as f32], couleur: [255; 4], poil: [signe(l.0 / r.0), signe(l.1 / r.1), if s > 0. { 255 } else { 0 }, 0], genre: [Genre::Oeil as u8, 0, 0, 0], bord: 0., os: [TETE as u8, 0, 0, 0], poids: [255, 0, 0, 0] }); }
        vers.lisses.extend(filet.t.iter().map(|t| t.map(|i| i + base)));
    }
}
