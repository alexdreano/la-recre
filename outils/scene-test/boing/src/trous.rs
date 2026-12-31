//! Les dix-huit trous. Trois parcours de six : le potager, le goûter, les étoiles. Un gag par trou.
//! Chaque trou : pistes (forme, relief, bords ouverts), obstacles qui bougent (selon le temps), machines, départ, trou, étoile et chemin suivi par la caméra.
use crate::physique::{Forme::*, Relief::*, *};
use std::{f64::consts::PI, rc::Rc};
const H: f64 = 1.3;
fn rond(x: f64, z: f64, r: f64) -> Corps { mur(x, z, x, z, r) }
fn mur(x0: f64, z0: f64, x1: f64, z1: f64, r: f64) -> Corps { Corps { a: [x0, z0], b: [x1, z1], r, y0: 0., y1: H, va: [0.; 2], vb: [0.; 2], e: 0.6, boing: 0., id: -1, genre: "" } }
impl Corps {
    fn va(mut self, v: P2) -> Self { self.va = v; self.vb = v; self }
    fn haut(mut self, y1: f64) -> Self { self.y1 = y1; self }
    fn est(mut self, genre: &'static str, id: usize) -> Self { self.genre = genre; self.id = id as i32; self }
    fn e(mut self, e: f64) -> Self { self.e = e; self }
    fn boing(mut self, b: f64) -> Self { self.boing = b; self }
}
pub const TAUPES: [P2; 8] = [[-2.1, -4.], [0., -5.6], [2.1, -4.], [-1.5, -8.3], [1.6, -8.2], [0., -11.], [-2.4, -11.6], [2.4, -11.4]];
/// une taupe qui sort et rentre : 0 rentrée, 1 sortie
pub fn sortie(i: usize, t: f64) -> f64 { let u = (t * 0.3 + i as f64 * 0.37).rem_euclid(1.); if u < 0.06 { u / 0.06 } else if u < 0.42 { 1. } else if u < 0.5 { (0.5 - u) / 0.08 } else { 0. } }
pub const FLANS: [P3; 6] = [[-1.9, -4.8, 0.75], [1.9, -4.8, 0.75], [0., -7.5, 0.9], [-2.5, -10., 0.75], [2.5, -10., 0.75], [0., -11.6, 0.5]];
pub const PLANETES: [Astre; 2] = [Astre { x: -2.1, z: -5.4, r: 4.2, f: 20., c: 0.85 }, Astre { x: 2.3, z: -10.2, r: 4.4, f: 22., c: 1. }];
/// les portes magiques : d'où (x, z), vers où (x, z)
pub const PORTES: [(P2, P2); 3] = [([-2.3, -5.4], [2.3, -10.7]), ([0., -5.8], [0., 1.4]), ([2.3, -5.4], [-2.3, -10.7])];
pub fn moulin(t: f64) -> f64 { t * 0.72 }
pub fn fraise(i: usize, t: f64) -> P3 { let a = t * 0.55 + i as f64 * PI * 2. / 3.; [a.cos() * 3.25, -10. + a.sin() * 3.25, a] }
pub fn grille_pain(t: f64) -> f64 { 1.35 * (t * 0.8).sin() }
pub fn escargot(t: f64) -> f64 { 1.25 * (t * 0.5).sin() }
pub fn soucoupe(t: f64) -> P2 { [1.5 * (t * 0.8).sin(), -5.6 + 0.7 * (t * 1.6).sin()] }
pub fn baladeur(t: f64) -> P2 { [2.5 * (t * 0.5).sin(), -14.2 + 1.1 * t.sin()] }
pub fn comete(i: usize, t: f64) -> f64 { if i > 0 { -t * 1.15 } else { t * 1.15 } }
fn radeau(i: f64, t: f64) -> P3 { [1.75 * (t * 0.75 + i * PI).sin(), 0., 0.] }

pub const LIEUX: [&str; 3] = ["potager", "gouter", "etoiles"];
fn p(forme: Vec<Forme>) -> Piste { Piste { forme, relief: vec![], ouvert: vec![], y: 0., bouge: None } }
impl Piste {
    fn relief(mut self, r: Vec<Relief>) -> Self { self.relief = r; self }
    fn ouvert(mut self, o: Vec<Forme>) -> Self { self.ouvert = o; self }
}
fn ruban(p: &[P2], l: f64) -> Forme { Ruban(p.to_vec(), l) }
fn rect(x: f64, z: f64, l: f64, h: f64, r: f64) -> Forme { Rect(x, z, l, h, r, 0.) }
fn trou(id: &'static str, par: u32, depart: P2, but: P2, etoile: P3, pistes: Vec<Piste>) -> Trou { Trou { n: 0, id, par, depart, trou: But::Fixe([but[0], but[1], 0.]), etoile, vole: false, route: vec![], pistes, corps: |_, _| {}, rails: vec![], maneges: vec![], elans: vec![], astres: vec![], eau: None, bas: None } }
fn rail(genre: &'static str, entre: Entre, sens: Option<P2>, suite: Suite) -> Rail { Rail { id: 0, genre, entre, sens, suite } }
const DEVANT: Option<P2> = Some([0., -1.]);

pub fn trous() -> Vec<Trou> {
    let boucle: Vec<P3> = [[-0.2, 0., -7.2]].into_iter().chain((0..=14).map(|i| { let u = i as f64 / 14.; let a = u * 2. * PI; [-0.45 + u * 0.9, 1.85 * (1. - a.cos()), -8. - 1.85 * a.sin()] })).chain([[0.45, 0., -9.4]]).collect();
    vec![
        /* ── Le potager ── */
        Trou { corps: |t, l| { let x = escargot(t); let v = 1.25 * 0.5 * (t * 0.5).cos(); l.push(mur(x - 0.42, -9.2, x + 0.42, -9.2, 0.4).va([v, 0.]).e(0.5).est("mou", 0)); },
            ..trou("escargot", 2, [0., 0.], [0., -12.6], [1.4, 0., -11.2], vec![p(vec![ruban(&[[0., 0.], [0., -12.4]], 4.4)]).relief(vec![Dos(-5.2, 2.3, 0.55)])]) },
        Trou { route: vec![[0., 0.], [0., -12.9], [5.7, -12.9]], corps: |t, l| { l.extend([mur(-2.1, -6.9, -1.3, -6.9, 0.68).haut(4.), mur(1.3, -6.9, 2.1, -6.9, 0.68).haut(4.), mur(-2.2, -11.3, 1.1, -14.6, 0.16)]); let a = (moulin(t) + PI / 4.).rem_euclid(PI / 2.) - PI / 4.; if a.abs() < 0.55 { l.push(rond(2.6 * a.sin(), -5.7, 0.26).va([2.6 * 0.72 * a.cos(), 0.]).e(0.4).est("bois", 0)); } },
            ..trou("moulin", 2, [0., 0.], [5.7, -12.9], [-1.3, 0., -9.4], vec![p(vec![ruban(&[[0., 0.], [0., -12.9], [5.6, -12.9]], 4.)])]) },
        Trou { corps: |t, l| for (i, q) in TAUPES.iter().enumerate() { let s = sortie(i, t); if s > 0.3 { l.push(rond(q[0], q[1], 0.5 * s).boing(4.6).est("taupe", i).haut(0.9)); } },
            ..trou("taupes", 2, [0., 0.4], [0., -14.], [2.7, 0., -14.], vec![p(vec![rect(0., -7., 7.4, 17., 1.8)])]) },
        Trou { route: vec![[0., 0.], [0., -7.], [0., -17.], [1., -19.6]], eau: Some(-0.5), corps: |_, l| l.extend([mur(-2.1, -5.6, -0.95, -7.5, 0.2), mur(2.1, -5.6, 0.95, -7.5, 0.2)]),
            rails: vec![rail("tuyau", Entre::Ici(0., -7.5, 0.75), DEVANT, Suite::Rail { c: Rc::new(courbe(&[[0., 0., -7.4], [0., 0.25, -9.], [0., 0.9, -10.6], [0., 2.1, -12.], [0., 3., -13.2]])), v: 7., libre: false, sort: Some((3., 0.38)), sortie: Some([0., -0.25, -1.]), canon: None })],
            ..trou("arrosoir", 2, [0., 0.], [1., -19.6], [-1.9, 0., -19.4], vec![p(vec![ruban(&[[0., 0.], [0., -6.]], 4.2)]), p(vec![Disque(0., -18.6, 3.5)]).relief(vec![Cuve(1., -19.6, 3., 0.28)])]) },
        Trou { vole: true, eau: Some(-0.5), ..trou("plongeon", 2, [0., 0.2], [0., -19.4], [1., 2.5, -10.2], vec![
            p(vec![rect(0., -3.4, 3.6, 9.4, 0.5)]).relief(vec![Tremplin(0., -4.6, 0., -8.1, 1.25)]).ouvert(vec![rect(0., -8.2, 3.2, 1.2, 0.1)]), p(vec![rect(0., -16.7, 5.6, 10., 1.6)]).relief(vec![Cuve(0., -19.4, 3.4, 0.3)]).ouvert(vec![rect(0., -11.8, 4.2, 1.4, 0.1)])]) },
        Trou { maneges: vec![Manege { piste: 0, x: 0., z: -8., r: 3.4, w: 0.85 }], elans: vec![(rect(5., -8., 2.2, 2., 0.3), [-8., 0.])], corps: |_, l| l.push(rond(0., -8., 1.35).haut(2.).e(0.7).est("mou", 0)),
            ..trou("citrouille", 3, [0., 0.4], [0., -15.6], [-6.7, 0., -8.], vec![p(vec![ruban(&[[0., 0.4], [0., -6.]], 3.2), Disque(0., -8., 3.7), ruban(&[[0., -8.], [-6.8, -8.]], 2.5), ruban(&[[0., -8.], [6.4, -8.]], 2.5), ruban(&[[0., -8.], [0., -15.6]], 2.8)])]) },
        /* ── Le goûter ── */
        Trou { corps: |_, l| for (i, f) in FLANS.iter().enumerate() { l.push(rond(f[0], f[1], f[2]).boing(6.4).est("flan", i)); },
            ..trou("flans", 2, [0., 0.6], [0., -14.], [-3., 0., -13.4], vec![p(vec![ruban(&[[0., 0.6], [0., -3.]], 3.4), rect(0., -8.8, 8.4, 13.6, 2.6)])]) },
        Trou { trou: But::Fixe([0., -21., 2.2]), route: vec![[0., 0.], [0., -8.], [0., -17.], [0., -21.]], corps: |t, l| { let x = grille_pain(t); let v = 1.35 * 0.8 * (t * 0.8).cos(); for (a, b, z, r) in [(-1.35, -0.85, -7.5, 0.45), (0.85, 1.35, -7.5, 0.45), (-1., 1., -8.3, 0.3)] { l.push(mur(x + a, z, x + b, z, r).va([v, 0.]).haut(2.1).est("metal", 0)); } },
            rails: vec![rail("grille", Entre::Suit(|t| [grille_pain(t), -7.3], 0.62), None, Suite::Saut { attend: 1.15, de: |t| [grille_pain(t + 1.15), 2.35, -7.9], vers: |t| [grille_pain(t + 1.15) * 1.25, 2.2, -17.4], t: 1.35 })],
            ..trou("grille", 2, [0., 0.], [0., -21.], [2.2, 2.2, -18.6], vec![p(vec![rect(0., -3.4, 6., 10., 1.4)]), Piste { y: 2.2, ..p(vec![Disque(0., -19.4, 3.9)]).relief(vec![Cuve(0., -21., 3., 0.25)]) }]) },
        Trou { route: vec![[-1., 0.4], [-1., -3.6], [2.6, -7.5], [0., -17.8]], maneges: vec![Manege { piste: 0, x: -1., z: -6.6, r: 2.8, w: 0.9 }, Manege { piste: 0, x: 2.7, z: -11.4, r: 2.8, w: -1.05 }], corps: |_, l| l.extend([rond(-1., -6.6, 1.).haut(1.6).est("tasse", 0), rond(2.7, -11.4, 1.).haut(1.6).est("tasse", 1)]),
            ..trou("tasses", 3, [-1., 0.4], [0., -17.8], [4.9, 0., -13.], vec![p(vec![ruban(&[[-1., 0.4], [-1., -5.]], 3.2), Disque(-1., -6.6, 3.), Disque(2.7, -11.4, 3.), ruban(&[[-1., -6.6], [2.7, -11.4]], 2.2), ruban(&[[2.7, -11.4], [0., -17.6]], 2.8)])]) },
        Trou { elans: vec![(rect(0., -4., 1.7, 2., 0.3), [0., -12.8])], corps: |_, l| l.extend([mur(-1.8, -6., -0.95, -7.4, 0.2), mur(1.8, -6., 0.95, -7.4, 0.2), mur(-1.8, -9.6, -0.2, -9.6, 0.3), mur(1.2, -9.6, 1.8, -9.6, 0.15)]),
            rails: vec![rail("boucle", Entre::Ici(0., -7.5, 0.8), DEVANT, Suite::Rail { c: Rc::new(courbe(&boucle)), v: 7., libre: true, sort: None, sortie: None, canon: None })],
            ..trou("donut", 2, [0., 0.6], [0.45, -18.8], [-1.2, 0., -5.2], vec![p(vec![ruban(&[[0., 0.6], [0., -16.]], 3.6), Disque(0., -18.2, 3.4)]).relief(vec![Cuve(0.45, -18.8, 2.6, 0.35)])]) },
        Trou { eau: Some(-0.5), ..trou("biscuits", 3, [0., 0.], [0., -18.4], [2.3, 0., -16.], { let b = |i: f64, f: fn(f64) -> P3| Piste { bouge: Some(f), ..p(vec![rect(0., -7.7 - i * 3.2, 3.2, 3., 0.3)]).ouvert(vec![rect(0., -6.2 - i * 3.2, 2.9, 1., 0.1), rect(0., -9.2 - i * 3.2, 2.9, 1., 0.1)]) };
            vec![p(vec![rect(0., -2.2, 6., 7.6, 1.)]).ouvert(vec![rect(0., -6., 5.4, 1.2, 0.1)]), b(0., |t| radeau(0., t)), b(1., |t| radeau(1., t)), p(vec![rect(0., -16.6, 7., 8., 1.4)]).ouvert(vec![rect(0., -12.8, 5., 1.2, 0.1)]).relief(vec![Cuve(0., -18.4, 3., 0.25)])] }) },
        Trou { trou: But::Fixe([0., -10., 1.2]), corps: |t, l| for i in 0..3 { let [x, z, a] = fraise(i, t); l.push(Corps { y0: 0.6, ..rond(x, z, 0.34).haut(1.5).va([-a.sin() * 1.79, a.cos() * 1.79]).est("mou", i) }); },
            ..trou("gateau", 3, [0., 0.6], [0., -10.], [0., 0.65, -13.25], vec![p(vec![ruban(&[[0., 0.6], [0., -7.]], 3.8), Disque(0., -10., 6.4)]).relief(vec![Gateau(0., -10., vec![[3.8, 5., 0.65], [1.6, 2.7, 0.55]])])]) },
        /* ── Les étoiles ── */
        Trou { astres: PLANETES.into(), corps: |_, l| for (i, q) in PLANETES.iter().enumerate() { l.push(rond(q.x, q.z, q.c).haut(2.).e(0.55).est("mou", i)); },
            ..trou("planetes", 2, [0., 0.4], [-1.8, -15.2], [3.2, 0., -14.4], vec![p(vec![rect(0., -8., 9., 19., 3.)])]) },
        Trou { route: vec![[0., 0.], [0., -7.], [5., -10.5], [5., -15.5], [-0.6, -19.6]], elans: vec![(rect(0., -3.6, 1.7, 2., 0.3), [0., -9.5]), (Rect(2.6, -8.8, 1.7, 2., 0.3, 0.96), [7., -4.9]), (rect(5., -13., 1.7, 2., 0.3), [0., -8.])],
            ..trou("cometes", 2, [0., 0.], [-0.6, -19.6], [6.2, 0., -14.6], vec![p(vec![ruban(&[[0., 0.], [0., -7.], [5., -10.5], [5., -15.5], [-0.4, -19.4]], 3.8)]).relief(vec![Talus(0.45, 1.1)])]) },
        Trou { route: vec![[0., 0.4], [0., -6.], [0., -20.]], bas: Some(-3.), corps: |_, l| l.extend([mur(-2.2, -4.6, -1., -6.4, 0.2), mur(2.2, -4.6, 1., -6.4, 0.2)]),
            rails: vec![rail("canon", Entre::Ici(0., -6.2, 0.85), DEVANT, Suite::Rail { c: Rc::new(courbe(&[[0., 0., -6.1], [0., 0.5, -6.6], [0., 0.4, -7.]])), v: 5., libre: false, sort: None, sortie: None, canon: Some(Canon { x: 0., y: 0.3, z: -7.2, angle: |t| 0.72 * (t * 1.15).sin(), v: 8.1, vy: 8.2 }) })],
            ..trou("canon", 2, [0., 0.4], [0., -20.], [-7.3, 0., -17.], vec![p(vec![ruban(&[[0., 0.4], [0., -5.]], 4.4)]), p(vec![Disque(0., -19.4, 3.3), Disque(-7.2, -17., 2.5), Disque(7.2, -17., 2.5), ruban(&[[-7.2, -17.], [0., -19.4]], 1.9), ruban(&[[7.2, -17.], [0., -19.4]], 1.9)]).relief(vec![Cuve(0., -20., 3., 0.4), Cuve(-7.2, -17., 2.4, 0.25), Cuve(7.2, -17., 2.4, 0.25)])]) },
        Trou { route: vec![[0., 0.6], [0., -6.], [0., -17.], [0., -19.6]], bas: Some(-3.), rails: vec![rail("soucoupe", Entre::Suit(soucoupe, 1.05), None, Suite::Vole { v: 8.5, c: |p| { let x = p[0] * 1.3; vec![p, [p[0], 1.6, p[2]], [p[0], 3., p[2] - 1.], [x, 3.4, -12.], [x, 3., -18.], [x, 1.2, -18.8]] } })],
            ..trou("soucoupe", 2, [0., 0.6], [0., -19.6], [2.3, 0., -18.4], vec![p(vec![rect(0., -3.2, 6., 10.4, 1.8)]), p(vec![Disque(0., -18.8, 3.7)]).relief(vec![Cuve(0., -19.6, 3.2, 0.4)])]) },
        Trou { route: vec![[0., 0.6], [2.3, -5.4], [2.3, -5.5], [-2.3, -10.7], [-2.2, -17.2]], bas: Some(-3.), corps: |_, l| l.extend([mur(0.3, -13.6, 3.6, -13.6, 0.22), mur(-1.15, -3.2, -1.15, -6., 0.16), mur(1.15, -3.2, 1.15, -6., 0.16)]),
            rails: PORTES.iter().enumerate().map(|(i, (d, v))| Rail { id: i as i32, ..rail("porte", Entre::Ici(d[0], d[1], 0.6), DEVANT, Suite::Porte(v[0], v[1], 0.)) }).collect(),
            ..trou("portes", 2, [0., 0.6], [-2.2, -17.2], [2.5, 0., -16.9], vec![p(vec![rect(0., -2.4, 7.4, 9.4, 1.8)]), p(vec![rect(0., -14., 7.4, 9.6, 1.8)])]) },
        Trou { trou: But::Bouge(baladeur), route: vec![[0., 0.8], [0., -14.2]], corps: |t, l| for i in 0..2 { let a = comete(i, t); let (w, x) = if i > 0 { (-1.15, 2.05) } else { (1.15, -2.05) }; let (z, h) = (-6.4, 1.35); let (s, c) = (a.sin() * h, a.cos() * h); let v = [-s * w, c * w]; l.push(Corps { va: [-v[0], -v[1]], vb: v, ..mur(x - c, z - s, x + c, z + s, 0.24).haut(1.).est("mou", i) }); },
            ..trou("baladeur", 2, [0., 0.8], [0., 0.], [0., 0., -9.6], vec![p(vec![rect(0., -7.6, 8.6, 19.6, 2.8)])]) },
    ].into_iter().enumerate().map(|(i, t)| t.preparer(i)).collect()
}
