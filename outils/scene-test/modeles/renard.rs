//! Le renard : vif et malin. Museau fin, grandes oreilles sombres, joues en pointe, pattes en chaussettes, et la plus belle queue du club.
use super::{champ::*, corps::*, maillage::*, *};

pub fn gabarit() -> Gabarit {
    Gabarit {
        hanche: [0.092, 0.35, 0.], genou: [0.108, 0.208, 0.024], cheville: [0.114, 0.08, -0.014], orteils: [0.126, 0.03, 0.066], bout_pied: [0.132, 0.03, 0.13],
        bassin: 0.37, ventre: 0.475, poitrine: 0.595, cou: 0.755, tete: [0., 0.815, 0.015], epaule: [0.146, 0.695, -0.004], bras: 0.17, avant: 0.16, paume: 0.064, doigt: 0.07,
        oreille: [0.15, 1.15, -0.012], milieu_oreille: [0.2, 1.272, -0.026], bout_oreille: [0.252, 1.42, -0.038],
        queue: vec![[0., 0.4, -0.13], [0., 0.385, -0.255], [0., 0.42, -0.38], [0., 0.505, -0.48], [0., 0.62, -0.545], [0., 0.745, -0.565], [0., 0.865, -0.54]], molle: 0.6, traine: vec![]
    }
}
fn rondeurs() -> Rondeurs {
    Rondeurs { bassin: V(0.172, 0.13, 0.156), ventre: V(0.182, 0.15, 0.172), poitrine: V(0.15, 0.135, 0.134), cou: 0.092, cuisse: 0.092, genou: 0.066, cheville: 0.053, pied: 0.064, epaule: 0.056, coude: 0.046, poignet: 0.04, main: 0.041, doigt: 0.0195, ourlet: 0.41, col: 0.775 }
}
const ROUX: &str = "#e2834a"; const FONCE: &str = "#b9622c"; const CREME: &str = "#fff1de"; const BRUN: &str = "#4a2a24"; const ROSE: &str = "#f0a08e";

pub fn modele(tenue: &Tenue) -> Modele {
    let g = gabarit(); let r = rondeurs(); let c = corps(g.clone(), r.clone(), tenue.maillot()); let mut m = Modele::nouveau("renard", g.clone());
    let (roux, fonce, creme, brun, rose) = (hexa(ROUX), hexa(FONCE), hexa(CREME), hexa(BRUN), hexa(ROSE));
    let c3 = |c: [f64; 3]| c.map(|v| v as f32); let (p, o) = (c3(hexa("#d9692a")), c3(hexa("#c8792c"))); m.bouche = [0.066, 0.062, 0.12, 0.024, p[0], p[1], p[2], 0.]; m.yeux = [o[0], o[1], o[2], 0.];
    /* corps */
    let (e, d) = (V::from(g.epaule), REPOS_BRAS.unit()); let l_bras = g.bras + g.avant;
    let peau = move |p: V, n: V| {
        let a = V(p.0.abs(), p.1, p.2); let u = (a - e).dot(d) / l_bras; let au_bras = u > 0.12 && (a - e).le_long(d).long() < 0.075;
        let (couleur, poil, peigne) = if au_bras { (melc(roux, brun, doux(0.5, 0.66, u + 0.02 * (p.2 * 90.).sin())), mel(0.02, 0.012, doux(0.4, 0.7, u)), V(d.0 * p.0.signum(), d.1, d.2)) }
        else if p.1 < 0.32 { let bas = doux(0.2, 0.13, p.1 + 0.012 * (p.0 * 80. + p.2 * 60.).sin()); (melc(melc(roux, creme, 0.65 * doux(0.0, 0.09, -(a.0 - 0.1)) * doux(-0.05, 0.03, p.2)), brun, bas), mel(0.022, 0.011, bas) * doux(0.0, 0.035, p.1), V(0., -1., 0.15)) }
        else { let creme_ = doux(0.02, -0.02, V(a.0, (p.1 - 0.52) * 0.55, 0.).long() - 0.1) * doux(0.02, 0.08, p.2); (melc(melc(roux, fonce, doux(-0.05, -0.16, p.2) * 0.5), creme, creme_), mel(0.026, 0.045, doux(0.72, 0.8, p.1)), V(0., -1., 0.1)) };
        let _ = n; Peau { couleur, poil, peigne, genre: Genre::Poil, bord: -0.05 }
    };
    poser_corps(&c, &peau, &mut m);
    /* mains */
    let paume = hexa("#7a4a40"); poser_mains(&g, &r, &move |_, _| Peau { couleur: melc(brun, paume, 0.12), poil: 0.007, peigne: V(0., -1., 0.), genre: Genre::Poil, bord: -0.05 }, tenue.a(Habit::Eponges), &mut m);
    /* tête */
    const T: f64 = 1.16; let t = V::from(g.tete); let au = move |x: f64, y: f64, z: f64| t + V(x, y, z) * T; let au1 = au; let au = move |x: f64, y: f64, z: f64| t + V(x, y, z); let mut l: Vec<(f64, Bout)> = vec![
        (0., boule(TETE, au(0., 0.158, -0.018), V(0.22, 0.186, 0.192))), (0.07, boule(TETE, au(0., 0.225, 0.045), V(0.165, 0.115, 0.135)))];
    for s in [-1., 1.] { let a = move |x: f64, y: f64, z: f64| au(x * s, y, z);
        l.push((0.07, boule(TETE, a(0.125, 0.085, 0.055), V(0.115, 0.092, 0.105)))); // joue
        l.push((0.06, cone(TETE, a(0.17, 0.075, 0.01), a(0.268, 0.026, -0.018), 0.066, 0.016))); // sa pointe
        l.push((0.035, boule(TETE, a(0.036, 0.074, 0.212), V(0.044, 0.035, 0.042)))); } // babine
    l.push((0.05, cone(TETE, au(0., 0.1, 0.13), au(0., 0.1, 0.235), 0.082, 0.037))); l.push((0.026, cone(MACHOIRE, au(0., 0.042, 0.13), au(0., 0.04, 0.204), 0.045, 0.024)));
    let mut l: Vec<(f64, Bout)> = l.into_iter().map(|(k, b)| (k * T, grossir(b, t, T))).collect(); l.push((0.04, cone(COU, V(0., g.cou - 0.03, 0.), t + V(0., 0.03, 0.), r.cou * 0.9, r.cou * 0.95)));
    let oreille = |s: f64, k: usize| { let (a, b, c) = (cote(g.oreille, s), cote(g.milieu_oreille, s), cote(g.bout_oreille, s)); let axe = (c - a).unit(); let devant = V(0.42 * s, 0., 1.); let o = Rot::selon(axe, axe.croix(devant)); let h = (c - a).long(); let i = o.inv();
        let forme = move |p: V, gras: f64, z0: f64| { let q = i * (p - a); let u = q.1 / h; let large = (0.118 * (1. - u.max(-0.3)).max(0.).powf(0.72) * (1. - 0.12 * (1. - u))).max(0.006) * gras; let z = q.2 - z0 + 0.03 * (q.0 / 0.09).powi(2); // creusée : le bord revient vers l'avant
            let w = V(q.0 / large, (u - 0.36) / 0.72, z / (0.034 * gras.max(0.6))).long(); (w - 1.) * 0.026 };
        let pli = move |p: V| (i * (p - b)).1; (k, move |p: V| { let plein = forme(p, 1., 0.); let vide = forme(p, 0.76, 0.03); tailler(plein, -vide, 0.014) }, move |p: V| forme(p, 0.84, 0.024), pli) };
    let or = [oreille(-1., OREILLES[0]), oreille(1., OREILLES[1])]; let dedans = [or[0].2, or[1].2]; let mut bouts_oreilles = vec![];
    for (k, f, _, pli) in or { bouts_oreilles.push(libre(k, move |p| f(p) + 0.6 * pli(p).max(0.))); bouts_oreilles.push(libre(k + 1, move |p| f(p) - 0.6 * pli(p).min(0.))); }
    let l = std::sync::Arc::new(l); let (f0, f1) = (or[0].1, or[1].1); let brut = { let l = l.clone(); move |p: V| argile(&l, p) }; let ry = V(0.047, 0.061, 0.034); let oeil = place_oeil(&brut, au1(0.092, 0.155, 0.13), ry);
    // l'œil a son creux
    let crane = move |p: V| { let q = (V(p.0.abs(), p.1, p.2) - oeil).fois(V(1. / (ry.0 + 0.005), 1. / (ry.1 + 0.005), 1. / (ry.2 + 0.004))); tailler(brut(p), (1. - q.long()) * 0.04, 0.012) }; let tete = { let c = crane.clone(); move |p: V| { let o = if p.0 < 0. { f0(p) } else { f1(p) }; fondre(c(p), o, 0.035) } };
    let filet = mailler(&tete, V(-0.38, t.1 - 0.16, -0.3), V(0.38, t.1 + 0.68, 0.42), 0.0105, 5); let tete2 = tete.clone(); let crane2 = crane.clone(); let crane2b = crane.clone();
    let mut bouts: Vec<&Bout> = l.iter().map(|b| &b.1).collect(); bouts.extend(&bouts_oreilles);
    habiller(Morceau { filet, bouts, creux: Some(&tete2), souplesse: 0.02, peindre: Box::new(move |p, n| {
        let q = (p - t) * (1. / T); let a = V(q.0.abs(), q.1, q.2); let s = (p.0 > 0.) as usize; let oreille = crane2(p) > 0.02 && q.1 > 0.2;
        if oreille { let u = (q.1 - 0.29) / 0.22; let creux = dedans[s](p) < 0.012 && n.2 > -0.1; let bout = doux(0.35, 0.62, u);
            return if creux { Peau { couleur: melc(rose, creme, 0.35 + 0.5 * doux(0.7, 0.0, u)), poil: mel(0.034, 0.006, doux(-0.1, 0.5, u)), peigne: V(q.0.signum() * -0.3, 1., 0.35), genre: Genre::Poil, bord: -0.05 } } else { Peau { couleur: melc(fonce, brun, bout), poil: 0.012, peigne: V(0., 1., -0.2), genre: Genre::Poil, bord: -0.05 } }; }
        // le masque : museau, joues et menton crème, le front descend en pointe entre les yeux
        let ligne = 0.118 + 0.05 * doux(0.06, 0.2, a.0) - 0.075 * doux(0.05, 0.0, a.0) * doux(0.27, 0.16, a.2) - 0.02 * doux(0.0, -0.12, a.2) - 0.1 * doux(-0.03, -0.12, a.2);
        let clair = doux(ligne + 0.018, ligne - 0.018, a.1 + 0.006 * (p.0 * 95.).sin()); let mut couleur = melc(melc(roux, fonce, 0.55 * doux(0.03, 0., a.0) * doux(0.1, 0.3, a.1)), creme, clair);
        let mut poil = mel(0.017, 0.045, doux(0.11, 0.24, a.0) * doux(0.2, 0.08, a.1)); poil = mel(poil, 0.008, doux(0.14, 0.21, a.2)); poil = mel(poil, 0.036, doux(0.2, 0.28, a.1) * doux(0.07, 0.0, a.0) * doux(-0.05, 0.05, a.2));
        { let o = V(p.0.abs(), p.1, p.2) - oeil; poil *= doux(0.98, 1.35, V(o.0 / ry.0, o.1 / ry.1, 0.).long() + 10. * doux(0.0, -0.06, o.2)); } if a.1 < -0.02 { couleur = creme; poil = 0.04; }
        let arriere = V(q.0 * 1.6, (q.1 - 0.1) * 0.9 - 0.03, -0.75 - 0.6 * a.2.max(0.)); let peigne = if a.1 > 0.2 && a.2 > -0.05 { V(q.0 * 2., 0.5, -0.9) } else { arriere.unit() + V(0., -0.35 * doux(0.12, 0., a.1), 0.) };
        Peau { couleur, poil, peigne, genre: Genre::Bouche, bord: -0.05 } }) }, &mut m);
    /* truffe */
    let nez = au1(0., 0.118, 0.262); let truffe = move |p: V| { let q = p - nez; let a = (boule(TETE, NUL, V(0.036 - 0.35 * (-q.1).max(0.), 0.026, 0.025)).d)(q); let trou = V((q.0.abs() - 0.0155) / 0.7, q.1 + 0.004, q.2 - 0.026).long() - 0.0072; tailler(a, -trou, 0.006) }; let os = libre(TETE, |_| 0.);
    habiller(Morceau { filet: mailler(&truffe, nez - V(0.05, 0.05, 0.05), nez + V(0.05, 0.05, 0.05), 0.0045, 3), bouts: vec![&os], creux: None, souplesse: 0.01, peindre: Box::new(|_, _| Peau { couleur: hexa("#2a1a1e"), poil: 0., peigne: NUL, genre: Genre::Truffe, bord: -0.05 }) }, &mut m);
    /* yeux, sourcils */
    poser_yeux(oeil, V(0.34, 0.04, 1.), ry, &mut m);
    for (k, s) in [(0, -1.), (1, 1.)] { let c = V(oeil.0 * s, oeil.1 + 0.092, 0.); let c = V(c.0, c.1, place_oeil(&crane2b, c, V(0., 0., 0.)).2 + 0.002); let o = Rot::face(V(0.4 * s, 0.3, 1.), HAUT) * Rot::z(-0.16 * s); let b = tournee(SOURCILS[k], c, V(0.034, 0.0115, 0.012), o);
        let filet = mailler(&b.d, c - V(0.05, 0.05, 0.05), c + V(0.05, 0.05, 0.05), 0.0055, 3); habiller(Morceau { filet, bouts: vec![&b], creux: None, souplesse: 0.01, peindre: Box::new(move |_, _| Peau { couleur: melc(brun, fonce, 0.25), poil: 0.007, peigne: V(s, 0.3, 0.), genre: Genre::Poil, bord: -0.05 }) }, &mut m); }
    /* bandeau : posé sur le crâne, sous les oreilles derrière, sur le front devant */
    let c2 = crane.clone(); let bandeau = move |p: V| { let q = p - t; let h = q.1 - 0.315 - 0.14 * q.2 + 0.09 * doux(0.05, -0.14, q.2); let d = c2(p); (((d - 0.004).abs() - 0.008).max(0.).hypot((h.abs() - 0.015).max(0.)) - 0.007).max(-0.02) };
    let os = libre(TETE, |_| 0.); if tenue.a(Habit::Eponges) { habiller(Morceau { filet: mailler(&bandeau, V(-0.3, t.1 + 0.1, -0.28), V(0.3, t.1 + 0.42, 0.3), 0.0085, 3), bouts: vec![&os], creux: None, souplesse: 0.01, peindre: Box::new(|_, _| Peau { couleur: [1.; 3], poil: 0., peigne: NUL, genre: Genre::Eponge, bord: 0.05 }) }, &mut m); }
    tenue.poser(&crane2b, t, T, oeil, &c, &mut m);
    /* queue : mince à la base, ventrue, pointe blanche */
    let q: Vec<V> = g.queue.iter().map(|p| V::from(*p)).collect(); let gros = [0.04, 0.06, 0.092, 0.112, 0.108, 0.076, 0.022]; let queue: Vec<(f64, Bout)> = (0..N_QUEUE).map(|i| (0.05, cone(QUEUE + i, q[i], q[i + 1], gros[i], gros[i + 1]))).collect(); let queue = std::sync::Arc::new(queue); let f = { let l = queue.clone(); move |p: V| argile(&l, p) };
    let filet = mailler(&f, V(-0.2, 0.24, -0.74), V(0.2, 0.95, -0.05), 0.016, 5); let q2 = q.clone();
    habiller(Morceau { filet, bouts: queue.iter().map(|b| &b.1).collect(), creux: None, souplesse: 0.035, peindre: Box::new(move |p, _| {
        let (mut mieux, mut u, mut sens) = (1e9, 0., V(0., 0., -1.)); for i in 0..N_QUEUE { let (a, b) = (q2[i], q2[i + 1]); let k = b01((p - a).dot(b - a) / (b - a).dot(b - a)); let d = (p - a.vers(b, k)).long(); if d < mieux { mieux = d; u = (i as f64 + k) / N_QUEUE as f64; sens = (b - a).unit(); } }
        let blanc = doux(0.7, 0.8, u + 0.035 * ((p.0 * 70.).sin() * (p.1 * 60. + p.2 * 40.).cos())); Peau { couleur: melc(melc(roux, fonce, 0.55 * doux(0.75, 0.45, u) * doux(0.1, 0.3, u)), creme, blanc), poil: mel(0.02, 0.06, doux(0.02, 0.35, u)) * mel(1., 0.8, doux(0.85, 1., u)), peigne: sens, genre: Genre::Poil, bord: -0.05 } }) }, &mut m);
    /* volumes de choc, décrits à part du dessin */
    let mut v = |quoi: &str, os: usize, a: V, b: V, r: f64, r2: f64| m.volumes.push(Volume { quoi: quoi.into(), os, a: a.into(), b: b.into(), r, r2 });
    v("tronc", BASSIN, V(-0.03, 0.4, 0.), V(0.03, 0.4, 0.), 0.145, 0.145); v("tronc", VENTRE, V(0., 0.505, 0.016), V(0., 0.545, 0.012), 0.178, 0.17); v("tronc", POITRINE, V(-0.035, 0.645, 0.), V(0.035, 0.645, 0.), 0.13, 0.13);
    v("tete", TETE, au1(0., 0.16, -0.012), au1(0., 0.19, 0.01), 0.23, 0.21); v("tete", TETE, au1(-0.12, 0.08, 0.05), au1(0.12, 0.08, 0.05), 0.112, 0.112); v("tete", TETE, au1(0., 0.09, 0.14), au1(0., 0.095, 0.25), 0.082, 0.042);
    for (k, s) in [(0, -1.), (1, 1.)] {
        v("oreille", OREILLES[k], cote(g.oreille, s), cote(g.milieu_oreille, s), 0.055, 0.045); v("oreille", OREILLES[k] + 1, cote(g.milieu_oreille, s), cote(g.bout_oreille, s), 0.045, 0.014);
        let (e, d) = (cote(g.epaule, s), V(d.0 * s, d.1, d.2)); let (co, po) = (e + d * g.bras, e + d * l_bras); v("bras", BRAS[k], e, co, r.epaule, r.coude); v("avant-bras", BRAS[k] + AVANT, co, po, r.coude, r.poignet + 0.008); v("main", BRAS[k] + MAIN, po + d * 0.02, po + d * 0.08, 0.042, 0.04);
        v("cuisse", JAMBES[k], cote(g.hanche, s), cote(g.genou, s), r.cuisse, r.genou); v("tibia", JAMBES[k] + 1, cote(g.genou, s), cote(g.cheville, s), r.genou, r.cheville); v("pied", JAMBES[k] + 2, V(g.cheville[0] * s, 0.056, -0.028), V(g.orteils[0] * s, 0.054, 0.05), 0.05, 0.05); v("pied", JAMBES[k] + 3, V(g.orteils[0] * s, 0.052, 0.07), V(g.bout_pied[0] * s, 0.05, 0.112), 0.046, 0.044);
    }
    for i in 0..N_QUEUE { v("queue", QUEUE + i, q[i], q[i + 1], gros[i], gros[i + 1]); }
    m
}
