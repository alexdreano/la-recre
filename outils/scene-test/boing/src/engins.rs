//! Les machines des dix-huit trous. Leur place et leur rythme viennent de `trous` : ici on ne fait que les bouger, aux mêmes mesures.
use crate::{physique::*, trous::*}; use libm::{atan2, cos, sin}; use std::f64::consts::PI; use vivant::*;
type Mats = Vec<Mat>;
struct Tasse { g: N, sucre: N, fu: Vec<N>, mats: Vec<Mats>, c: f64, w: f64 }
struct Bulle { x: f64, z: f64, a: f64, s: f64 }
struct Goutte { x: f64, v: f64, a: f64 }
/// ce que chaque trou a de vivant ; les petits nombres sont des élans qui retombent
enum Genre { Rien, Escargot { g: N, corps: N, tete: N, cq: N, peur: f64 }, Moulin(N), Taupes(Vec<(N, f64)>), Arrosoir { g: N, fr: N, gt: N, p: Vec<Goutte>, jet: f64, r: f64 }, Plongeon(N, f64), Citrouille(N, f64), Flans(Vec<(N, f64)>), Grille { g: N, lev: N, to: Vec<N>, fu: Vec<(N, Mats)>, ch: f64, pop: f64 }, Tasses(Vec<Tasse>), Donut(N, f64), Biscuits(N, Vec<Bulle>), Gateau { b: Vec<N>, fl: Vec<(N, Mats)> }, Planetes(Vec<(N, N, N, f64)>), Cometes(Vec<N>), Canon { g: N, fut: N, vis: N, r: f64, plein: bool }, Soucoupe { g: N, pi: N, lp: Vec<N>, rd: N, vol: f64, pret: bool }, Portes(Vec<(N, f64, f64)>), Baladeur { a: N, g: N, p: Vec<N>, b: Vec<N> } }
pub struct Engin(Genre);
const COMETES: [[f64; 2]; 4] = [[-2.6, 2.4], [7.9, 1.9], [2.2, 1.7], [8., 2.6]];
fn gonfle(m: &mut Monde, g: N, k: f64) { m[g].e = V(1. + k, 1. - k, 1. + k); }
fn baisse(v: &mut f64, d: f64) -> f64 { *v = (*v - d).max(0.); *v }
fn voile(m: &mut Monde, a: &Mats, o: f64) { for a in a { m.regler(*a, "opacity", &[o]); } }
impl Engin {
    pub fn nouveau(m: &mut Monde, tr: &Trou, d: &mut De) -> Engin {
        let c = format!("t.{}.engin", tr.n); let n = |s: &str| m.n(&format!("{c}.{s}")); let l = |s: &str| m.liste(&format!("{c}.{s}")); let lm = |s: &str| m.liste_mats(&format!("{c}.{s}")); let zero = |l: Vec<N>| l.into_iter().map(|n| (n, 0.)).collect::<Vec<_>>();
        let g = match tr.id {
            "escargot" => Genre::Escargot { g: n("g"), corps: n("corps"), tete: n("tete"), cq: n("cq"), peur: 0. }, "moulin" => Genre::Moulin(n("ai")), "taupes" => Genre::Taupes(zero(l("B"))),
            "arrosoir" => { let gt = n("gt"); let k = m[gt].maille.as_ref().unwrap().combien(); Genre::Arrosoir { g: n("g"), fr: n("fr"), gt, p: (0..k).map(|_| Goutte { x: d.entre(-1., 1.), v: d.entre(3., 5.2), a: d.entre(0., 1.2) }).collect(), jet: 0., r: 0. } }
            "plongeon" => Genre::Plongeon(n("g"), 0.), "citrouille" => Genre::Citrouille(n("g"), 0.), "flans" => Genre::Flans(zero(l("B"))),
            "grille" => Genre::Grille { g: n("g"), lev: n("lev"), to: l("to"), fu: l("fu").into_iter().zip(lm("mats")).collect(), ch: 0., pop: 0. },
            "tasses" => Genre::Tasses(tr.maneges.iter().enumerate().map(|(i, q)| Tasse { g: n(&format!("B.{i}.g")), sucre: n(&format!("B.{i}.sucre")), fu: l(&format!("B.{i}.fu")), mats: lm(&format!("B.{i}.mats")), c: 0., w: q.w }).collect()),
            "donut" => Genre::Donut(n("g"), 0.), "biscuits" => { let b = n("b"); let k = m[b].maille.as_ref().unwrap().combien(); Genre::Biscuits(b, (0..k).map(|_| Bulle { x: d.entre(-5., 5.), z: d.entre(-12.5, -6.4), a: d.un(), s: d.entre(0.6, 1.6) }).collect()) }
            "gateau" => Genre::Gateau { b: l("B"), fl: (0..).map_while(|i| Some((m.cherche(&format!("{c}.fl.{i}.h"))?, m.mats(&format!("{c}.fl.{i}.m"))))).collect() }, "planetes" => Genre::Planetes((0..2).map(|i| (n(&format!("B.{i}.g")), n(&format!("B.{i}.b")), n(&format!("B.{i}.an")), 0.)).collect()), "cometes" => Genre::Cometes(l("B")),
            "canon" => Genre::Canon { g: n("g"), fut: n("fut"), vis: n("vis"), r: 0., plein: false }, "soucoupe" => Genre::Soucoupe { g: n("g"), pi: n("pi"), lp: l("Lp"), rd: n("rd"), vol: 0., pret: false },
            // la porte du milieu ramène près du départ : sa sortie est plus petite
            "portes" => Genre::Portes(l("B").into_iter().enumerate().map(|(i, n)| (n, 0., if i == 3 { 0.8 } else { 1. })).collect()), "baladeur" => Genre::Baladeur { a: n("a"), g: n("g"), p: l("P"), b: l("B") }, _ => Genre::Rien,
        }; Engin(g)
    }
    /// la machine réagit à ce qui arrive à la balle
    pub fn entendre(&mut self, e: &Ev) {
        match &mut self.0 {
            Genre::Escargot { peur, .. } => if e.t == "choc" { *peur = 1.4; }, Genre::Taupes(b) => if e.genre == "taupe" { b[e.id as usize].1 = 1.; }, Genre::Flans(b) => if e.genre == "flan" { b[e.id as usize].1 = 1.; },
            Genre::Arrosoir { jet, r, .. } => { if e.t == "entre" { *r = 1.; } if e.t == "sort" { *jet = 1.4; } } Genre::Plongeon(_, s) => if matches!(e.t, "eau" | "trou") { *s = 1.6; }, Genre::Citrouille(_, c) => if e.t == "choc" { *c = 1.; },
            Genre::Grille { ch, pop, .. } => { if e.t == "entre" { *ch = 1.15; } if e.t == "lance" { *ch = 0.; *pop = 1.; } } Genre::Tasses(b) => if e.genre == "tasse" { for b in b { b.c = 1.; } }, Genre::Donut(_, v) => if e.t == "entre" { *v = 1.4; }, Genre::Planetes(b) => if e.t == "choc" { for b in b { b.3 = 1.; } },
            Genre::Canon { r, plein, .. } => { if e.t == "canon" { *plein = true; } if e.t == "feu" { *plein = false; *r = 1.; } } Genre::Soucoupe { vol, .. } => if e.t == "entre" { *vol = 1.; }, Genre::Portes(b) => if e.genre == "porte" { for (i, b) in b.iter_mut().enumerate() { if (i / 2) as i32 == e.id { b.1 = 1.; } } }, _ => {}
        }
    }
    /// `suit` : la balle, quand elle roule
    pub fn vivre(&mut self, m: &mut Monde, tr: &Trou, t: f64, dt: f64, suit: Option<&Balle>) {
        match &mut self.0 {
            Genre::Escargot { g, corps, tete, cq, peur } => { let p = baisse(peur, dt); let v = cos(t * 0.5); let k = doux(0., 0.5, p); m[*g].p = V(escargot(t), 0.07, -9.2); let y = m[*g].r.1; m[*g].r.1 += (if v > 0. { 0. } else { PI } - y) * (dt * 4.).min(1.); m[*corps].e = V(1. - k * 0.55, 1. - k * 0.4 + 0.05 * sin(t * 7.), 1.); m[*tete].p = V(mel(0.78, 0.2, k), mel(0.62 + 0.04 * sin(t * 7.), 0.3, k), 0.); m[*tete].taille(1. - k * 0.5); m[*cq].r.2 = 0.06 * sin(t * 7.) + if p > 0. { 0.12 * sin(t * 50.) * k } else { 0. }; m[*cq].p.1 = 0.62 - k * 0.1; }
            Genre::Moulin(ai) => m[*ai].r.2 = moulin(t) + PI,
            Genre::Taupes(b) => for (i, (g, c)) in b.iter_mut().enumerate() { let s = sortie(i, t); let c = baisse(c, dt * 1.6); let f = i as f64; m[*g].p.1 = mel(-1.45, 0.06, s) + 0.05 * sin(t * 5. + f) * s; m[*g].vu = s > 0.; let k = sin(c * 22.) * c; m[*g].e = V(1. + k * 0.22, 1. - k * 0.25, 1. + k * 0.22); m[*g].r.1 = 0.5 * sin(t * 1.5 + f * 2.) + c * 6.; },
            Genre::Arrosoir { g, fr, gt, p, jet, r } => { let r = baisse(r, dt * 0.8); let jet = baisse(jet, dt); let k = r * sin(t * 40.) * 0.035; gonfle(m, *g, k); m[*fr].e.1 = 1. + k * 3.; let d = if jet > 0. { 1. } else { 0.32 }; let n = p.len() as f64; let l = m.maille(*gt); for (i, q) in p.iter().enumerate() { let u = (t * 0.8 + q.a) % 1.05; let s = if (i as f64) < n * d { 1. - u * 0.4 } else { 0. }; l.poser(i, &composer(V(q.x * (0.35 + u * 1.1) * (0.5 + d * 0.5), 3.05 + u * 0.4 - 7.5 * u * u * 0.5, -13.6 - q.v * u * (0.55 + d * 0.3)), [0., 0., 0., 1.], V(s, s, s))); } }
            Genre::Plongeon(g, s) => { let s = baisse(s, dt); m[*g].p.1 = -0.46 + 0.03 * sin(t * 1.7) + sin(t * 9.).abs() * 0.5 * s.min(1.); m[*g].r.2 = 0.03 * sin(t * 1.3); }
            Genre::Citrouille(g, c) => { let c = baisse(c, dt * 1.8); m[*g].r.1 = -0.85 * t; gonfle(m, *g, sin(c * 20.) * c * 0.1 + 0.02 * sin(t * 3.)); }
            Genre::Flans(b) => for (i, (g, c)) in b.iter_mut().enumerate() { let c = baisse(c, dt * 0.9); gonfle(m, *g, 0.24 * c * sin(c * 34.) + 0.018 * sin(t * 3.4 + i as f64)); m[*g].r.2 = 0.1 * c * sin(c * 27.); },
            Genre::Grille { g, lev, to, fu, ch, pop } => { m[*g].p.0 = grille_pain(t); if *ch > 0. { *ch = (*ch - dt).max(0.001); } let chaud = *ch > 0.; let pop = baisse(pop, dt * 0.9); let k = if chaud { sin(t * 60.) * 0.012 } else { pop * sin(pop * 26.) * 0.1 }; m[*g].e = V(1. + k, 1. - k, 1.); m[*g].r.2 = if chaud { sin(t * 47.) * 0.012 } else { 0. }; m[*lev].p.1 = if chaud { 0.35 } else { 1.4 }; for o in to { m[*o].p.1 = if chaud { 0.75 } else { 1.3 + 2.4 * pop * (1. - pop) * 2. }; } for (i, (h, a)) in fu.iter().enumerate() { let u = (t * 0.5 + i as f64 / 5.) % 1.; m[*h].p = V(sin(i as f64 * 9. + t) * 0.7, 2.3 + u * 1.6, -8.); m[*h].taille(0.5 + u); voile(m, a, if chaud { 0.5 } else { 0.14 } * sin(u * PI)); } }
            Genre::Tasses(b) => for b in b { m[b.g].r.1 = -b.w * t; m[b.sucre].p.1 = 0.03 * sin(t * 2.3); for (i, (h, a)) in b.fu.iter().zip(&b.mats).enumerate() { let u = (t * 0.4 + i as f64 / 3.) % 1.; m[*h].p = V(0.25 * sin(u * 5. + i as f64), 1.3 + u * 1.3, 0.); m[*h].taille(0.6 + u * 0.8); voile(m, a, 0.22 * sin(u * PI)); } let c = baisse(&mut b.c, dt * 2.); m[b.g].r.2 = 0.07 * c * sin(c * 24.); },
            Genre::Donut(g, v) => { let k = baisse(v, dt) * 0.02 * sin(t * 30.); m[*g].e = V(1. + k, 1. - k, 1.); }
            Genre::Biscuits(b, l) => for (i, q) in l.iter().enumerate() { let u = (t * 0.5 + q.a) % 1.; let s = q.s * sin(u * PI) * if u > 0.95 { 0.3 } else { 1. }; m.maille(*b).poser(i, &composer(V(q.x, -0.56 + u * 0.1, q.z), [0., 0., 0., 1.], V(s, s, s))); },
            Genre::Gateau { b, fl } => { for (i, g) in b.iter().enumerate() { let [x, z, a] = fraise(i, t); let f = i as f64; m[*g].p = V(x, 0.65 + sin(t * 5. + f).abs() * 0.1, z); m[*g].r = V(0., -a, 0.1 * sin(t * 5. + f)); } for (i, (h, a)) in fl.iter().enumerate() { let i = i as f64; let f = 1. + 0.14 * sin(t * 13. + i * 2.) + 0.08 * sin(t * 23. + i); m[*h].e.1 = f; voile(m, a, 0.42 * f); } }
            Genre::Planetes(l) => for (i, (g, b, an, c)) in l.iter_mut().enumerate() { let c = baisse(c, dt * 1.7); let f = i as f64; m[*b].r.1 = t * 0.5; m[*an].r.1 = t * 0.3; m[*g].p.1 = PLANETES[i].c * 0.82 + 0.05 * sin(t * 1.3 + f * 2.); m[*g].r.2 = 0.08 * sin(t * 0.9 + f) + c * 0.12 * sin(c * 24.); },
            Genre::Cometes(l) => for (i, g) in l.iter().enumerate() { let f = i as f64; m[*g].p.1 = COMETES[i][1] + 0.25 * sin(t * 1.1 + f * 2.); m[*g].p.0 = COMETES[i][0] + 0.3 * sin(t * 0.7 + f); m[*g].r.2 = 0.15 * sin(t * 1.4 + f); },
            Genre::Canon { g, fut, vis, r, plein } => { let Some(q) = canon(tr, 0) else { return }; let r = baisse(r, dt * 2.4); let a = (q.angle)(t); m[*g].r.1 = -a; m[*fut].p.2 = r * 0.5; gonfle(m, *fut, r * 0.2 * sin(r * 14.) + if *plein { 0.03 * sin(t * 18.) } else { 0. }); let d = 0.9 + q.v * (q.vy + (q.vy * q.vy + 30. * 1.15).sqrt()) / 15.; m[*vis].vu = *plein; m[*vis].p = V(sin(a) * d, 0.06, -7.2 - cos(a) * d); m[*vis].taille(1.2 + 0.15 * sin(t * 8.)); }
            Genre::Soucoupe { g, pi, lp, rd, vol, pret } => {
                let [x, z] = soucoupe(t); let porte = suit.filter(|b| b.rail.is_some()); *vol += (if porte.is_some() { 1. } else { 0. } - *vol) * (dt * if porte.is_some() { 9. } else { 2. }).min(1.); let (but, k) = match porte { Some(b) => (V(b.p[0], (b.p[1] + 2.1).max(3.1), b.p[2]), (dt * 14.).min(1.)), None => (V(x, 3.1, z), (dt * 3.5).min(1.)) };
                if !*pret { m[*g].p = V(x, 3.1, z); *pret = true; } else if porte.is_none() && *vol < 0.02 { m[*g].p = V(x, 3.1 + 0.08 * sin(t * 2.4), z); } else { m[*g].p = m[*g].p.vers(but, k); }
                m[*g].r.1 = t * 1.2; m[*pi].r.1 = -t * 1.2 + 0.4 * sin(t); m[*g].r.2 = 0.07 * sin(t * 1.7); for (i, h) in lp.iter().enumerate() { m[*h].taille(0.8 + 0.5 * sin(t * 6. + i as f64 * 1.3).max(0.)); } let p = m[*g].p; m[*rd].vu = porte.is_none(); m[*rd].p = V(p.0, 0.045, p.2); m[*rd].taille(1. + 0.05 * sin(t * 6.));
            }
            Genre::Portes(b) => for (i, (g, c, s)) in b.iter_mut().enumerate() { let c = baisse(c, dt * 2.); m[*g].taille(*s * (1. + 0.3 * c * sin(c * 16.) + 0.02 * sin(t * 2. + i as f64))); },
            // le trou porte des baskets
            Genre::Baladeur { a, g, p, b } => { let [x, z] = baladeur(t); let (vx, vz) = (1.25 * cos(t * 0.5), 1.1 * cos(t)); m[*g].p = V(x, 0., z); for (i, o) in p.iter().enumerate() { let q = i as f64 / 6. * 2. * PI + 0.52; let s = t * 9. + i as f64 * PI; m[*o].p = V(cos(q) * 0.74 + vx * 0.07 * sin(s), 0.03 + cos(s).max(0.) * 0.09, sin(q) * 0.74 + vz * 0.07 * sin(s)); m[*o].r.1 = atan2(vx, vz); } m[*a].p.1 = 0.07 + sin(t * 9.).abs() * 0.03; for (i, q) in b.iter().enumerate() { m[*q].r.1 = -comete(i, t); } }
            Genre::Rien => {}
        }
    }
}
