//! Ce que portent les animaux : des pièces posées sur le corps, prises dans la même peau (aucun dessin de plus). Chacune dit où elle est, et le poil se couche dessous. Un jeu choisit : `sculpter_en("ours", &Tenue::nue().avec(Habit::Sac, "#22a7a0", "#fff0da"))`.
use super::{champ::*, corps::*, maillage::*, *}; use std::f64::consts::{PI, TAU};
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Habit { /// haut sans manches, à la couleur du camp
    Maillot, /// bandeau et poignets d'éponge, à la couleur du camp
    Eponges, /// maillot rayé : la couleur du camp, et la seconde
    Rayures, Echarpe, Foulard, Bonnet, Lunettes, Sac, Baskets }
/// des habits, chacun avec ses deux couleurs
#[derive(Clone)] pub struct Tenue(pub Vec<(Habit, C3, C3)>); type C3 = [f64; 3];
type D<'a> = &'a (dyn Fn(V) -> f64 + Sync);
impl Tenue {
    pub fn nue() -> Tenue { Tenue(vec![]) }
    /// celle de Paf
    pub fn sport() -> Tenue { Tenue(vec![(Habit::Maillot, [1.; 3], [1.; 3]), (Habit::Eponges, [1.; 3], [1.; 3])]) }
    pub fn avec(mut self, h: Habit, a: &str, b: &str) -> Tenue { self.0.push((h, hexa(a), hexa(b))); self }
    pub fn a(&self, h: Habit) -> bool { self.0.iter().any(|x| x.0 == h) }
    pub fn maillot(&self) -> bool { self.a(Habit::Maillot) || self.a(Habit::Rayures) }
    /// `crane` : la tête sans les oreilles ; `t`, `taille` : son origine et son agrandissement ; `oeil` : le gauche
    pub fn poser(&self, crane: D, t: V, taille: f64, oeil: V, c: &Corps, m: &mut Modele) {
        let g = c.g.clone(); let corps = m.sommets.len();
        for (h, a, b) in self.0.clone() { let (g, r) = (&g, &c.r); let tete = libre(TETE, |_| 0.); let dos = libre(POITRINE, |_| 0.);
            match h {
                Habit::Maillot | Habit::Eponges => {}
                Habit::Rayures => { m.yeux[3] = 13.5; m.bouche[7] = f32::from_bits(u32::from_le_bytes([(b[0].sqrt() * 255.) as u8, (b[1].sqrt() * 255.) as u8, (b[2].sqrt() * 255.) as u8, 0x3f])); }
                Habit::Echarpe => {
                    let o = V(0., g.cou + 0.012, 0.012); let rot = Rot::x(0.16) * Rot::z(0.05); let i = rot.inv(); let l = r.cou + 0.034; let plis = |a: f64, k: f64| 0.005 * (a * 9. + k * 2.).sin();
                    let tour = move |p: V| { let q = i * (p - o); let a = q.2.atan2(q.0); let e = |y: f64, r1: f64, ep: f64, k: f64| V((q.0 * q.0 + q.2 * q.2).sqrt() - r1, (q.1 - y) * 1.05, 0.).long() - ep - plis(a, k); fondre(e(-0.022, l + 0.012, 0.036, 0.), e(0.026, l, 0.034, 1.), 0.008) };
                    let n = o + V(0.085, -0.03, 0.115); let noeud = tournee(POITRINE, n, V(0.042, 0.036, 0.034), Rot::z(0.4)); let entier = |p: V| fondre(tour(p), (noeud.d)(p), 0.008);
                    let os = [libre(COU, move |p| 0.5 * (o.1 + 0.01 - p.1).max(0.)), libre(POITRINE, move |p| 0.5 * (p.1 - o.1 + 0.02).max(0.))]; piece(m, &entier, o, V(0.23, 0.1, 0.24), 0.0075, os.iter().collect(), &move |p| { let q = i * (p - o); raie((q.2.atan2(q.0) / TAU * 13.).rem_euclid(1.), a, b) });
                    // les deux bouts : ils partent du nœud et flottent dans le dos ; le jeu les mène avec quatre os
                    let depart = o + V(-0.06, 0.0, -0.13); m.gabarit.traine = (0..5).map(|k| { let u = k as f64 / 4.; [depart.0 - 0.05 * u, depart.1 - 0.05 * u - 0.10 * u * u, depart.2 - 0.03 - 0.44 * u] }).collect(); let p: Vec<V> = m.gabarit.traine.iter().map(|v| V::from(*v)).collect(); let long: Vec<Bout> = (0..4).map(|k| { let (x, y) = (p[k], p[k + 1]); libre(TRAINE + k, move |q| { let u = b01((q - x).dot(y - x) / (y - x).dot(y - x)); (q - x.vers(y, u)).long() }) }).collect();
                    let u_de = { let p = p.clone(); move |q: V| { let mut mieux = (1e9, 0., NUL); for k in 0..4 { let (x, y) = (p[k], p[k + 1]); let u = b01((q - x).dot(y - x) / (y - x).dot(y - x)); let d = (q - x.vers(y, u)).long(); if d < mieux.0 { mieux = (d, (k as f64 + u) / 4., q - x.vers(y, u)); } } mieux } };
                    let pan = { let f = u_de.clone(); move |q: V| { let (_, u, e) = f(q); let large = mel(0.034, 0.056, doux(0., 0.5, u)); let e = V(e.0, e.1 + 0.006 * (u * 14.).sin(), e.2); V((e.0.abs() - large).max(0.), e.1 * 1.0, e.2).long() - 0.0125 } }; let centre = p[2];
                    piece(m, &pan, centre, V(0.14, 0.18, 0.32), 0.0085, long.iter().collect(), &move |q| { let u = u_de(q).1; if u > 0.93 { b } else { raie((u * 6.5).rem_euclid(1.), a, b) } });
                }
                Habit::Foulard => {
                    let o = V(0., g.cou + 0.004, 0.012); let rot = Rot::x(0.2); let i = rot.inv(); let l = r.cou + 0.03; let bas = V(0., r.col - 0.115, r.poitrine.2 + 0.018); let tronc = c.tout.clone();
                    let f = move |p: V| { let q = i * (p - o); let anneau = V((q.0 * q.0 + q.2 * q.2).sqrt() - l, q.1, 0.).long() - 0.027 - 0.004 * (q.2.atan2(q.0) * 7.).sin(); // la pointe : un triangle plaqué sur la poitrine
                        let h = (o.1 - p.1) / (o.1 - bas.1); let bord = (p.0.abs() - 0.118 * (1. - h).max(0.)) * 0.75; let pointe = if p.2 > 0. { tailler(tailler((tronc(p) - 0.013).abs() - 0.0075, bord, 0.012), (p.1 - o.1) * 0.9, 0.01) } else { 1. }; fondre(anneau, pointe, 0.018) };
                    let n = o + V(0., 0.0, -l - 0.012); let noeud = [boule(COU, n, V(0.03, 0.026, 0.024)), tournee(COU, n + V(0.045, -0.028, -0.012), V(0.045, 0.018, 0.012), Rot::z(-0.7)), tournee(COU, n + V(-0.045, -0.028, -0.012), V(0.045, 0.018, 0.012), Rot::z(0.7))]; let tout = |p: V| noeud.iter().fold(f(p), |d, b| fondre(d, (b.d)(p), 0.008));
                    let os = [libre(COU, move |p| 0.5 * (o.1 - 0.01 - p.1).max(0.)), libre(POITRINE, move |p| 0.5 * (p.1 - o.1 + 0.05).max(0.))]; piece(m, &tout, o - V(0., 0.05, 0.), V(0.22, 0.16, 0.25), 0.0075, os.iter().collect(), &move |p| { let q = V(p.0 * 26., (p.1 + 0.003) * 26., 0.); let pois = V((q.0 + 0.5 * (q.1.floor().rem_euclid(2.))).rem_euclid(1.) - 0.5, q.1.rem_euclid(1.) - 0.5, 0.).long(); if p.2 > 0.05 && pois < 0.2 { b } else { a } });
                }
                Habit::Bonnet => {
                    // la laine suit le crâne, au-dessus du front ; le revers est plus épais, le pompon retombe
                    let h = move |p: V| (p.1 - t.1) / taille - 0.262 - 0.10 * (p.2 - t.2) / taille; let laine = move |p: V| { let a = (p.2 - t.2).atan2(p.0); 0.003 * (a * 34.).sin() }; let som = { let mut y = t.1 + 0.7; while crane(V(0., y, t.2 - 0.02)) > 0. { y -= 0.002; } y };
                    let cone_ = move |p: V| d_cone(p, V(0., som - 0.02, t.2 - 0.03), V(0.012, som + 0.045, t.2 - 0.05), 0.13, 0.05); let f = move |p: V| { let k = h(p); let cal = tailler(fondre(crane(p) - 0.024 - laine(p), cone_(p), 0.06), -k * taille, 0.01); let revers = (((crane(p) - 0.03).abs() - 0.012).max(0.)).hypot(((k - 0.018).abs() * taille - 0.024).max(0.)) - 0.012 - laine(p) * 0.8; fondre(cal, revers, 0.006) };
                    piece(m, &f, V(0., som - 0.08, t.2), V(0.33, 0.21, 0.33), 0.0095, vec![&tete], &move |p| { let k = h(p); if k < 0.052 { b } else { raie(((k - 0.052) * 9.).rem_euclid(1.), b, a) } }); let o = V(0.018, som + 0.082, t.2 - 0.055); let pom = move |p: V| { let q = p - o; let n = q.unit(); q.long() - 0.05 - 0.006 * (n.0 * 11.).sin() * (n.1 * 11.).sin() * (n.2 * 11.).cos() }; piece(m, &pom, o, V(0.07, 0.07, 0.07), 0.007, vec![&tete], &move |_| b);
                }
                Habit::Lunettes => {
                    // remontées sur le front
                    let haut = oeil.1 + 0.118 * taille / 1.16; let centre = |s: f64| place_oeil(crane, V(0.084 * s, haut, t.2), NUL); let normale = |p: V| pente(crane, p).unit(); let l: Vec<(V, Rot)> = [-1., 1.].iter().map(|s| { let p = centre(*s); let n = normale(p); (p + n * 0.010, Rot::face(n, HAUT)) }).collect(); let l2 = l.clone();
                    let cadre = move |p: V| { let mut d = 1e9f64; for (o, r) in &l { let q = r.inv() * (p - *o); d = d.min(V((q.0 * q.0 + q.1 * q.1).sqrt() - 0.062, q.2 * 0.9, 0.).long() - 0.0165); } let q = p - (l[0].0 + l[1].0) * 0.5; d.min(V((q.0.abs() - 0.02).max(0.), q.1, q.2 + 0.0).long() - 0.013) }; let o = V(0., haut, l2[0].0.2);
                    piece(m, &cadre, o, V(0.18, 0.1, 0.09), 0.0068, vec![&tete], &move |_| a); let debut = m.sommets.len(); let verres = move |p: V| { let mut d = 1e9f64; for (o, r) in &l2 { let q = r.inv() * (p - *o); d = d.min((V(q.0 / 0.058, q.1 / 0.058, q.2 / 0.024).long() - 1.) * 0.024); } d }; piece(m, &verres, o, V(0.18, 0.1, 0.09), 0.0068, vec![&tete], &move |_| b); for s in &mut m.sommets[debut..] { s.genre[0] = Genre::Truffe as u8; }
                    let sangle = move |p: V| { let q = p - t; let h = p.1 - haut + 0.42 * (oeil.2 - p.2).max(0.) * 0.6 - 0.02; let devant = doux(0.14, 0.10, p.0.abs()) * doux(0., 0.05, q.2); ((((crane(p) - 0.006).abs() - 0.004).max(0.)).hypot((h.abs() - 0.014).max(0.)) - 0.006) + devant * 0.05 }; let fonce = fois(a, 0.45); piece(m, &sangle, V(0., haut - 0.05, t.2), V(0.33, 0.24, 0.33), 0.0085, vec![&tete], &move |_| fonce);
                }
                Habit::Sac => {
                    let fond = c.tout.clone(); let z = { let mut z = -0.4; while fond(V(0., 0.6, z)) > 0. { z += 0.002; } z }; let o = V(0., 0.605, z - 0.052); let boite = |p: V, c: V, d: V, r: f64| { let q = p - c; let q = V((q.0.abs() - d.0 + r).max(0.), (q.1.abs() - d.1 + r).max(0.), (q.2.abs() - d.2 + r).max(0.)); q.long() - r };
                    let sac = move |p: V| { let q = p - o; let large = 1. - 0.25 * q.1.max(0.) / 0.13; boite(V(q.0 / large, q.1, q.2), NUL, V(0.118, 0.135, 0.068), 0.055) }; let rabat = move |p: V| { let d = sac(p); tailler((d - 0.004).abs() - 0.007, o.1 + 0.035 - 0.03 * (1. - ((p.0) / 0.12).powi(2)) - p.1, 0.006) }; let poche = move |p: V| boite(p, o + V(0., -0.055, -0.058), V(0.078, 0.052, 0.034), 0.026);
                    let bretelle = { let t = c.tout.clone(); move |p: V| { let x = p.0.abs() - 0.088 - 0.10 * (0.7 - p.1).max(0.) * doux(0.02, 0.1, p.2); let d = (t(p) - 0.010).abs() - 0.010; let v = tailler(tailler(d, x.abs() - 0.022, 0.012), 0.53 - p.1, 0.006); let q = p - V(0., 0.6, 0.); if q.2 < z { 1. } else { v } } }; let anse = move |p: V| { let q = p - (o + V(0., 0.137, 0.02)); V((q.0 * q.0 + q.1.max(0.).powi(2)).sqrt() - 0.026, q.2, q.1.min(0.)).long() - 0.0085 };
                    let tout = |p: V| sac(p).min(rabat(p)).min(poche(p)).min(anse(p)); for s in [-1., 1.] { piece(m, &bretelle, V(0.1 * s, 0.63, -0.02), V(0.1, 0.2, 0.25), 0.0068, vec![&dos], &move |_| b); } piece(m, &tout, V(0., 0.63, -0.14), V(0.24, 0.24, 0.22), 0.0085, vec![&dos], &|p| { let (s, r, po, br) = (sac(p), rabat(p), poche(p), anse(p)); if po < s.min(r).min(br) + 0.001 { fois(b, 0.94) } else if r < s && r < br { fois(a, 0.86) } else if br < s { b } else { a } });
                    let bouton = boule(POITRINE, o + V(0., 0.012, -0.074), V(0.015, 0.015, 0.009)); piece(m, &*bouton.d, o + V(0., 0.012, -0.074), V(0.03, 0.03, 0.03), 0.0045, vec![&dos], &|_| [0.72, 0.42, 0.09]);
                }
                Habit::Baskets => for k in 0..2 { let s = [-1., 1.][k]; let pied = &c.jambes[k]; let (j, ch) = (JAMBES[k], cote(g.cheville, s)); let forme = |p: V| { let mut d = (pied[2].d)(p); for b in &pied[3..] { d = fondre(d, (b.d)(p), 0.05); } d };
                    let tige = |p: V| { let haut = p.1 - 0.108 - 0.10 * (ch.2 - p.2).clamp(0., 0.06); let col = V((p.0 - ch.0) / 1., (p.2 - ch.2 + 0.004) / 1.05, 0.).long() - r.cheville - 0.017; let creux = tailler(col.abs() - 0.008, haut, 0.008); let d = fondre(tailler(forme(p) - 0.013, haut, 0.012), tailler(creux, 0.05 - p.1, 0.01), 0.012); d.max(0.012 - p.1) }; // la semelle déborde un peu, arrondie
                    let semelle = |p: V| { let q = V(p.0, 0.045, p.2); let d = forme(q) - 0.019; (d + 0.008).max(0.).hypot(((p.1 - 0.013).abs() - 0.012).max(0.)) - 0.012 }; 
                    let lacets = |p: V| { let z = (p.2 - ch.2 - 0.03) / 0.022; p.1 > 0.075 && (p.0 - ch.0 - 0.012 * s).abs() < 0.026 && z > -0.3 && z < 3.2 && z.rem_euclid(1.) < 0.5 }; let creme = hexa("#fff3e0"); let bout = g.bout_pied[2]; let os = [libre(j + 2, { let o = V::from(g.orteils); move |p| 0.6 * (p.2 - o.2 + 0.012).max(0.) }), libre(j + 3, { let o = V::from(g.orteils); move |p| 0.6 * (o.2 - p.2 + 0.012).max(0.) })];
                    let (o, d) = (V(ch.0 + 0.015 * s, 0.07, 0.045), V(0.125, 0.085, 0.175)); piece(m, &semelle, o - V(0., 0.062, 0.), V(d.0, 0.048, d.2), 0.0075, os.iter().collect(), &move |_| creme); piece(m, &tige, o, d, 0.0072, os.iter().collect(), &move |p| if lacets(p) { creme } else if p.2 > bout - 0.018 + 0.1 * (p.1 - 0.05) || p.2 < ch.2 - 0.052 { b } else { a }); },
            } }
        // le poil se couche sous le tissu, sans être coupé net
        if m.sommets.len() > corps { let habits: Vec<V> = m.sommets[corps..].iter().map(|s| V(s.place[0] as f64, s.place[1] as f64, s.place[2] as f64)).collect(); let case = |v: V| [(v.0 / 0.03).floor() as i32, (v.1 / 0.03).floor() as i32, (v.2 / 0.03).floor() as i32]; let mut l: std::collections::HashMap<[i32; 3], Vec<V>> = Default::default(); for h in habits { l.entry(case(h)).or_default().push(h); }
            for s in &mut m.sommets[..corps] { if s.poil[3] == 0 || !(s.genre[0] == Genre::Poil as u8 || s.genre[0] == Genre::Bouche as u8 || s.genre[0] == Genre::Tissu as u8) { continue; } let p = V(s.place[0] as f64, s.place[1] as f64, s.place[2] as f64); let k = case(p); let mut d = 1e9f64; for x in -1..=1 { for y in -1..=1 { for z in -1..=1 { if let Some(l) = l.get(&[k[0] + x, k[1] + y, k[2] + z]) { for h in l { d = d.min((*h - p).long()); } } } } } if d < 0.03 { s.poil[3] = (s.poil[3] as f64 * doux(0.010, 0.030, d) * 0.9 + s.poil[3] as f64 * 0.1) as u8; } } }
    }
}
fn fois(c: C3, k: f64) -> C3 { c.map(|v| v * k) }
/// une raie sur deux
fn raie(u: f64, a: C3, b: C3) -> C3 { melc(a, b, doux(0.46, 0.54, u) * doux(1., 0.92, u) + doux(0.08, 0., u) * 0.) }
/// une pièce d'étoffe, dans une boîte autour de `o`
fn piece(m: &mut Modele, f: D, o: V, d: V, pas: f64, os: Vec<&Bout>, couleur: &(dyn Fn(V) -> C3 + Sync)) { let _ = PI; let filet = mailler(f, o - d, o + d, pas, 3); if filet.p.is_empty() { return; } habiller(Morceau { filet, bouts: os, creux: Some(f), souplesse: 0.014, peindre: Box::new(move |p, _| Peau { couleur: couleur(p), poil: 0., peigne: NUL, genre: Genre::Etoffe, bord: 0.05 }) }, m); }
