//! Ce qui bouge dans chaque meuble : flammes, louches, vaches, moulins. Un modèle du relevé par poste, copié à chaque achat.
use crate::{boutiques::*, economie::Meuble}; use libm::{cos, sin}; use std::f64::consts::PI; use vivant::*;
/// quelle décoration porte chaque numéro, boutique par boutique
const DECOS: [[&str; 5]; 4] = [["fleurs", "fanions", "fontaine", "epouvantail", "horloge"], ["bouees", "lanternes", "tortue", "voiles", "hamac"], ["traineau", "lampions", "bonhomme", "igloo", "poele"], ["moulins", "lanternes", "arbre", "dragon", "lucioles"]];
enum Vie { Rien, Oeuf(N, N), Bete(N, N), Miel(Vec<N>), Four(Vec<N>, Vec<Mat>, Vec<Mat>), Pot(N, Vec<N>), Tole(Vec<N>, Vec<Mat>), Cuve(N), Presse(N), Boite(N, N, N), Glaciere(N), Metier(N, N), Tourne(N), Sucrerie(Vec<N>, Vec<Vec<Mat>>, N), Etabli(N), Fontaine(N), Horloge(N, Vec<N>), Suspendus(Vec<(N, N, f64)>), Fruits(Vec<(N, N, f64)>), Hamac(N), Poele(N), Moulins(Vec<N>), Dragon(Vec<N>), Penche, Tourner }
/// un fruit à cueillir : place, taille, deux angles
#[derive(Clone, Copy, Default)] pub struct Fruit { pub p: [f64; 3], pub s: f64, pub rx: f64, pub ry: Option<f64> }
pub struct Vue { pub g: Option<N>, pub plateau: Option<N>, pub ens: Option<N>, ens_k: f64, pub fruits: Vec<Fruit>, pub saute: bool, pub flotte: bool, /// combien l'œil en voit déjà, un par un ; ce qui vole encore vers l'étal ou vers l'entrée
    pub sf: Vec<Option<f64>>, pub vol_n: i32, pub vol_e: i32, pub tas: f64, vie: Vie }
impl Vue {
    pub fn nouvelle(m: &mut Monde, b: &Boutique, k: &Meuble, racine: N) -> Vue {
        let id = b.id; let plus = m.lieu(id).unwrap().plus.clone(); let mut v = Vue { g: None, plateau: None, ens: None, ens_k: 0., fruits: vec![], saute: false, flotte: false, sf: vec![], vol_n: 0, vol_e: 0, tas: k.tas, vie: Vie::Rien }; let Some(cle) = plus["vues"][k.p.id].as_str() else { return v }; let base = format!("{id}.V.{cle}"); let (g, c) = { let q = m.n(&format!("{base}.g")); m.cloner(q, racine) }; m[g].vu = true; v.g = Some(g); if !plus["absolus"].as_array().is_some_and(|l| l.iter().any(|a| a == cle)) { m[g].p = V(k.p.x, 0., k.p.z); }
        let un = |m: &Monde, n: &str| m.cherche(&format!("{base}.{n}")).map(|q| c[&q]); let plusieurs = |m: &Monde, n: &str| m.liste(&format!("{base}.{n}")).into_iter().map(|q| c[&q]).collect::<Vec<N>>(); let o = |n: &str| un(m, n).unwrap_or_else(|| panic!("{base}.{n} absent"));
        let o = &o; let mm = |n: &str| m.mats(&format!("{base}.{n}")); let paires = |k_: &str, axe: usize| plusieurs(m, k_).into_iter().zip(plusieurs(m, "h")).map(|(a, b)| { let p = m[a].p; (a, b, [p.0, p.1][axe]) }).collect::<Vec<_>>();
        v.vie = match k.p.g {
            Genre::Source => match BIENS[k.p.bien].nom { "oeuf" => Vie::Oeuf(o("p"), o("tete")), "lait" | "laine" => Vie::Bete(o("corps"), o("k")), "miel" => Vie::Miel(plusieurs(m, "ab")), _ => Vie::Rien },
            Genre::Atelier => match k.p.id { "cuve" => Vie::Cuve(o("p")), "presse" => Vie::Presse(o("p")), "boite" => Vie::Boite(o("r"), o("a"), o("k")), "glaciere" => Vie::Glaciere(o("k")), "metier" => Vie::Metier(o("w"), o("n")), "tourne" => Vie::Tourne(o("n")), "sucrerie" => Vie::Sucrerie(plusieurs(m, "p"), m.liste_mats(&format!("{base}.pm")), o("k")), "chaudron" | "marmite" | "chocolatiere" => Vie::Pot(o("c"), plusieurs(m, "f")), n if n.starts_with("four") => Vie::Four(plusieurs(m, "f"), mm("hm"), mm("bm")), _ if un(m, "h").is_some() => Vie::Tole(plusieurs(m, "f"), mm("hm")), _ => Vie::Etabli(o("m")) },
            Genre::Plus => match DECOS[Boutique::rang(id).unwrap()][k.p.id.chars().find_map(|c| c.to_digit(10)).unwrap() as usize - 1] { "fontaine" => Vie::Fontaine(o("j")), "horloge" => Vie::Horloge(o("p"), plusieurs(m, "a")), "lanternes" | "lampions" => Vie::Suspendus(paires("k", 0)), "arbre" => Vie::Fruits(paires("k", 1)), "hamac" => Vie::Hamac(o("m")), "poele" => Vie::Poele(o("f")), "moulins" => Vie::Moulins(plusieurs(m, "r")), "dragon" => Vie::Dragon(plusieurs(m, "b")), "epouvantail" => Vie::Penche, "tortue" => Vie::Tourner, _ => Vie::Rien }, _ => Vie::Rien };
        v.ens = un(m, "ens"); if k.p.g == Genre::Caisse { let q = m.n(&format!("{id}.V.plateau.g")); let (n, _) = m.cloner(q, racine); m[n].vu = true; m[n].p = V(k.plateau[0], 0., k.plateau[1]); v.plateau = Some(n); }
        let f = &plus["fruits"][cle]; let nb = |x: &serde_json::Value| x.as_f64(); v.saute = f["saute"] == true; v.flotte = f["flotte"] == true; if let Some(l) = f["fruits"].as_array() { v.fruits = l.iter().map(|q| Fruit { p: [0, 1, 2].map(|i| nb(&q[i]).unwrap_or(0.)), s: nb(&q[3]).unwrap_or(1.), rx: nb(&q[4]).unwrap_or(0.), ry: nb(&q[5]) }).collect(); } v
    }
    /// rend l'endroit d'où s'échappe un peu de vapeur
    pub fn animer(&self, w: &mut Monde, m: &Meuble, t: f64) -> Option<[f64; 3]> {
        let a = m.actif; let ou = |x: f64, y: f64| if a { x } else { y }; let (x, z) = (m.p.x, m.p.z); let opaque = |w: &mut Monde, l: &[Mat], v: f64| for q in l { w.regler(*q, "opacity", &[v]); };
        match &self.vie { Vie::Rien => {}
            Vie::Oeuf(p, tete) => { let o = &mut w[*p]; o.p.1 = 0.28 + sin(t * 2.2 + x).abs() * 0.02; o.r.1 = sin(t * 0.6 + x) * 0.3; w[*tete].r.0 = sin(t * 3.1 + x * 2.).max(0.) * 0.4; }
            Vie::Bete(corps, k) => { let o = &mut w[*k]; o.r.0 = 0.12 + sin(t * 0.9 + x) * 0.14; o.r.2 = sin(t * 0.6 + z) * 0.1; w[*corps].e = V(1., 1. + sin(t * 2. + x) * 0.012, 1.); }
            Vie::Miel(l) => for (i, n) in l.iter().enumerate() { let i = i as f64; let u = t * (1.1 + i * 0.2) + i * 2.; let o = &mut w[*n]; o.p = V(cos(u) * (0.55 + 0.1 * i), 0.9 + sin(u * 2.3) * 0.22, sin(u) * 0.5); o.r.1 = -u - PI / 2.; },
            Vie::Four(f, h, b) => { let k = ou(1., 0.45); for (i, n) in f.iter().enumerate() { w[*n].e = V(1., k * (0.9 + 0.2 * sin(t * 9. + i as f64 * 2.)), 1.); } opaque(w, h, (0.22 + 0.3 * k) * (0.9 + 0.1 * sin(t * 13.))); for q in b { w.regler(*q, "diffuse", &fois(teinte("#ff6a20"), 0.6 + 0.9 * k)); } return a.then_some([0.12, 2.2, -0.2]); }
            Vie::Pot(c, f) => { w[*c].r.1 = t * ou(3.2, 0.25); for (i, n) in f.iter().enumerate() { w[*n].e.1 = ou(1., 0.55) * (0.9 + 0.2 * sin(t * 9. + i as f64 * 2.)); } return a.then_some([0., 1.45, 0.]); }
            Vie::Tole(f, h) => { for (i, n) in f.iter().enumerate() { w[*n].e = V(1., ou(1.1, 0.5) * (0.85 + 0.25 * sin(t * 10. + i as f64 * 2.)), 1.); } opaque(w, h, ou(0.5, 0.25)); return a.then_some([0., 1.1, 0.]); }
            Vie::Cuve(p) => { let o = &mut w[*p]; o.r.1 = t * ou(4.5, 0.2); o.p.1 = 1.22 + if a { sin(t * 5.) * 0.05 } else { 0. }; return a.then_some([0., 1.4, 0.]); }
            Vie::Presse(p) => { let o = &mut w[*p]; o.p.1 = if a { 1.36 - 0.16 * (0.5 - 0.5 * cos(m.fait * PI * 4.)) } else { 1.42 }; o.r.1 = ou(t * 3., 0.); }
            Vie::Boite(r, b, k) => { w[*r].r.2 = ou(-t * 5., 0.); w[*b].r.2 = if a { sin(t * 12.) * 0.8 } else { 0.9 }; w[*k].p.1 = if a { sin(t * 16.).abs() * 0.012 } else { 0. }; return a.then_some([0.36, 1.6, -0.12]); }
            Vie::Glaciere(k) => w[*k].r.1 = t * ou(6., 0.1), Vie::Metier(r, n) => { let s = if a { 0.3 + m.fait * 0.9 } else { 0.5 }; w[*r].e.1 = s; let o = &mut w[*n]; o.p.1 = 0.86 + 0.5 * s; o.p.0 = if a { sin(t * 7.) * 0.42 } else { -0.4 }; }
            Vie::Tourne(n) => { let o = &mut w[*n]; o.r.1 = t * ou(9., 0.3); o.taille(if a { 0.5 + m.fait * 0.6 } else { 0.45 }); }
            Vie::Sucrerie(p, pm, k) => { for (i, n) in p.iter().enumerate() { let u = t * 2.4 + i as f64 * 2.1; w[*n].p = V(cos(u) * 0.55, 1.3 + sin(u * 1.7) * 0.3, sin(u) * 0.5); opaque(w, &pm[i], ou(0.9, 0.15)); } w[*k].e = V(1., 1. + if a { sin(t * 12.) * 0.03 } else { 0. }, 1.); }
            Vie::Etabli(n) => { let o = &mut w[*n]; o.r.2 = if a { 0.5 - sin(t * 7.).abs() * 0.75 } else { -0.05 }; o.p.1 = ou(1.12, 0.92); }
            Vie::Fontaine(j) => { let g = w.maille(*j); let n = g.nombre; for i in 0..n { let u = (t * 0.9 + i as f64 / n as f64 * 5.) % 1.; let b = i as f64 * 2.39996; let s = 1.2 - u * 0.5; g.poser(i, &composer(V(cos(b) * (0.08 + u * 0.5), 1.1 + u * 1.15 - 1.95 * u * u, sin(b) * (0.08 + u * 0.5)), [0., 0., 0., 1.], V(s, s, s))); } }
            Vie::Horloge(p, l) => { w[*p].r.2 = sin(t * 2.6) * 0.28; w[l[1]].r.2 = -t * 0.5; w[l[0]].r.2 = -t * 0.04; }
            Vie::Suspendus(l) => for (i, (k, h, x0)) in l.iter().enumerate() { let v = x0 + sin(t * 1.3 + i as f64) * 0.04; w[*k].p.0 = v; w[*h].p.0 = v; }, Vie::Fruits(l) => for (i, (k, h, y)) in l.iter().enumerate() { let v = y + sin(t * 1.4 + i as f64 * 2.) * 0.05; w[*k].p.1 = v; w[*h].p.1 = v; },
            Vie::Hamac(n) => w[*n].r.0 = sin(t * 1.1) * 0.12, Vie::Poele(f) => { w[*f].e.1 = 0.9 + 0.2 * sin(t * 9.); return Some([0.05, 1.2, 0.05]); }
            Vie::Moulins(l) => for (i, n) in l.iter().enumerate() { let i = i as f64; w[*n].r.2 = -t * (2. + i * 0.4) + sin(t + i); }, Vie::Dragon(l) => for (i, n) in l.iter().enumerate() { let i = i as f64; w[*n].p = V(-0.75 + i * 0.15, 1.45 + sin(t * 2.4 - i * 0.6) * 0.2, cos(t * 1.7 - i * 0.5) * 0.12); },
            Vie::Penche => w[self.g.unwrap()].r.2 = sin(t * 1.2) * 0.03, Vie::Tourner => w[self.g.unwrap()].r.1 = sin(t * 0.4) * 0.25 } None
    }
    /// l'enseigne se penche quand l'épicier passe derrière
    pub fn enseigne(&mut self, w: &mut Monde, derriere: bool, x: f64, t: f64, dt: f64) { let Some(n) = self.ens else { return }; self.ens_k += (derriere as i32 as f64 - self.ens_k) * (dt * 9.).min(1.); let o = &mut w[n]; o.taille(1. - self.ens_k * 0.55); o.r.0 = sin(t * 1.2 + x * 3.) * 0.02 + self.ens_k * 0.5; }
    /// il apparaît en rebondissant ; rend sa taille
    pub fn naitre(&self, w: &mut Monde, ne: f64) -> f64 { let e = if ne < 1. { 1. + sin(ne * PI * 2.4) * 0.28 * (1. - ne) - (1. - (ne * 4.).min(1.)) } else { 1. }; if let Some(g) = self.g { w[g].e = V(e, if ne < 1. { e * (1. + 0.25 * sin(ne * PI * 3.) * (1. - ne)) } else { 1. }, e); } if let Some(p) = self.plateau { w[p].taille(e.max(0.001)); } e }
    pub fn oter(&self, w: &mut Monde) { for n in [self.g, self.plateau].into_iter().flatten() { w.oter(n); } }
}
/// où se range le rang `i` d'un étal, d'un plateau d'atelier
pub fn place_etal(i: usize) -> [f64; 3] { let i = i.min(14); let r = i / 5; [[0., -1., 1., -2., 2.][i % 5] * 0.31 + if r % 2 == 1 { 0.02 } else { 0. }, 0.6 + r as f64 * 0.15, 0.24 - r as f64 * 0.25] }
pub fn place_plateau(i: usize) -> ([f64; 3], usize) { ([((i % 4 % 2) as f64 - 0.5) * 0.28, 0.82, if i % 4 > 1 { 0.5 } else { -0.5 } * 0.36], i >> 2) }
