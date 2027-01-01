//! Le plan de chaque nuit : pièces, meubles, biscuits, pièges et gardiens. Aucun affichage. Copie fidèle de l'ancien `nuits.js` : la même graine donne la même maison, tirage par tirage.
use libm::{atan2, cos, hypot, sin}; use std::f64::consts::PI;
pub const LP: f64 = 10.; pub const PP: f64 = 8.; pub const MUR: f64 = 0.3; pub const RC: f64 = 0.42; pub const MAILLE: f64 = 0.5;
pub(crate) fn borne(v: f64, a: f64, b: f64) -> f64 { v.min(b).max(a) }

/// le hasard d'une maison
pub struct Hasard(i32);
impl Hasard {
    pub fn nouveau(g: i64) -> Self { Hasard(g as i32) }
    pub fn un(&mut self) -> f64 { self.0 = self.0.wrapping_add(0x6D2B79F5); let g = self.0; let mut t = (g ^ (g as u32 >> 15) as i32).wrapping_mul(1 | g); t = t.wrapping_add((t ^ (t as u32 >> 7) as i32).wrapping_mul(61 | t)) ^ t; (t ^ (t as u32 >> 14) as i32) as u32 as f64 / 4294967296. }
    pub fn entre(&mut self, a: f64, b: f64) -> f64 { a + self.un() * (b - a) }
    pub fn rang(&mut self, n: usize) -> usize { (self.un() * n as f64) as usize }
    pub fn pris<T: Clone>(&mut self, l: &[T]) -> T { let i = self.rang(l.len()); l[i].clone() }
    fn melange<T: Clone>(&mut self, l: &[T]) -> Vec<T> { let mut l = l.to_vec(); let mut i = l.len(); while i > 1 { let j = self.rang(i); i -= 1; l.swap(i, j); } l }
}

/* ── Difficulté : une ligne par nuit, puis la dernière qui continue de se durcir ── */
#[derive(Clone, Copy, Debug)] pub struct Reglages { pub plan: (usize, usize), pub biscuits: usize, pub robots: usize, pub perroquets: usize, pub lattes: usize, pub jouets: usize, pub oeil: bool, pub dur: f64 }
const fn r(plan: (usize, usize), biscuits: usize, robots: usize, perroquets: usize, lattes: usize, jouets: usize, oeil: bool) -> Reglages { Reglages { plan, biscuits, robots, perroquets, lattes, jouets, oeil, dur: 0. } }
/// plan, biscuits, robots, perroquets, lattes, jouets, œil du chien
const NUITS: [Reglages; 7] = [r((2, 1), 3, 0, 0, 1, 1, false), r((2, 1), 4, 1, 0, 1, 2, false), r((3, 1), 5, 1, 0, 2, 3, false), r((2, 2), 5, 1, 1, 3, 4, false), r((2, 2), 6, 2, 1, 4, 5, true), r((3, 2), 7, 2, 1, 5, 6, true), r((3, 2), 8, 2, 2, 6, 7, true)];
pub fn reglages(n: usize) -> Reglages { let mut r = NUITS[n.clamp(1, NUITS.len()) - 1]; if n > 9 { r.robots = 3; } r.dur = borne((n as f64 - 1.) / 11., 0., 1.); r }

/* ── Pièces : (meuble, largeur, profondeur, hauteur) ; nord = contre le grand mur, cote = murs de gauche et de droite ── */
pub type Modele = (&'static str, f64, f64, f64);
pub struct Genre { pub nom: &'static str, pub parquet: bool, nord: &'static [Modele], cote: &'static [Modele], coin: &'static [Modele], centre: &'static [Modele], jouets: &'static [&'static str], tapis: Option<&'static str> }
const PLANTE: Modele = ("plante", 0.85, 0.85, 1.3); const LAMPADAIRE: Modele = ("lampadaire", 0.7, 0.7, 1.75); const COMMODE: Modele = ("commode", 1.6, 0.75, 1.05); const FAUTEUIL: Modele = ("fauteuil", 1.25, 1.15, 0.9); const MACHINE: Modele = ("machine", 1., 0.95, 1.); const JARDINIERE: Modele = ("jardiniere", 2.6, 0.8, 1.15); const PALMIER: Modele = ("palmier", 1.1, 1.1, 1.8); const BIBLIO: Modele = ("biblio", 2.1, 0.6, 1.75);
pub static GENRES: [Genre; 6] = [
    Genre { nom: "cuisine", parquet: false, nord: &[("comptoir", 3.4, 0.95, 0.95), ("frigo", 1.15, 0.95, 1.75), ("four", 1.2, 0.95, 1.)], cote: &[("buffet", 2., 0.75, 1.05)], coin: &[PLANTE], centre: &[("tablee", 2.3, 1.5, 0.78)], jouets: &["assiettes", "assiettes", "balle"], tapis: None },
    Genre { nom: "salon", parquet: true, nord: &[BIBLIO, ("aquarium", 1.9, 0.8, 1.35)], cote: &[("canape", 2.8, 1.15, 0.9), FAUTEUIL], coin: &[LAMPADAIRE, PLANTE], centre: &[("tablebasse", 1.7, 1., 0.45)], jouets: &["balle", "souris", "xylo"], tapis: Some("rond") },
    Genre { nom: "chambre", parquet: true, nord: &[("lit", 1.9, 2.6, 0.95), COMMODE], cote: &[("coffre", 1.5, 0.85, 0.7), COMMODE], coin: &[("tipi", 1.7, 1.7, 1.9)], centre: &[("cubes", 1., 1., 0.9)], jouets: &["canard", "xylo", "balle", "souris"], tapis: Some("etoile") },
    Genre { nom: "bain", parquet: false, nord: &[("baignoire", 2.7, 1.25, 0.8), ("lavabo", 1.3, 0.75, 1.), MACHINE], cote: &[("serviettes", 1.4, 0.55, 1.15), MACHINE], coin: &[("linge", 0.85, 0.85, 0.85)], centre: &[], jouets: &["canard", "canard", "canard"], tapis: Some("ovale") },
    Genre { nom: "veranda", parquet: false, nord: &[JARDINIERE, PALMIER], cote: &[("banc", 2., 0.8, 0.9), JARDINIERE], coin: &[PALMIER], centre: &[("fontaine", 1.7, 1.7, 0.8)], jouets: &["assiettes", "balle", "souris"], tapis: None },
    Genre { nom: "musique", parquet: true, nord: &[("piano", 2.5, 0.95, 1.3), BIBLIO], cote: &[("bureau", 2., 1., 0.85), FAUTEUIL], coin: &[("globe", 0.85, 0.85, 1.1), LAMPADAIRE], centre: &[], jouets: &["xylo", "xylo", "souris"], tapis: Some("raye") },
];

/* ── Géométrie ── */
#[derive(Clone, Copy, Debug, Default, PartialEq)] pub struct Zone { pub x: f64, pub z: f64, pub l: f64, pub p: f64 }
pub fn zone(x: f64, z: f64, l: f64, p: f64) -> Zone { Zone { x, z, l, p } }
pub type P2 = (f64, f64);
impl Zone { pub fn c(&self) -> P2 { (self.x, self.z) } fn t(self, l: f64, p: f64) -> Zone { Zone { l, p, ..self } } }
pub fn dist(a: P2, b: P2) -> f64 { hypot(a.0 - b.0, a.1 - b.1) }
pub fn dans(r: &Zone, x: f64, z: f64, m: f64) -> bool { (x - r.x).abs() < r.l / 2. + m && (z - r.z).abs() < r.p / 2. + m }
fn croise(a: &Zone, b: &Zone, m: f64) -> bool { (a.x - b.x).abs() < (a.l + b.l) / 2. + m && (a.z - b.z).abs() < (a.p + b.p) / 2. + m }
/// distance jusqu'au premier obstacle sur un rayon
pub fn rayon(l: &[Zone], x: f64, z: f64, dx: f64, dz: f64, mut max: f64) -> f64 {
    for r in l { let (ax, bx, az, bz) = ((r.x - r.l / 2. - x) / dx, (r.x + r.l / 2. - x) / dx, (r.z - r.p / 2. - z) / dz, (r.z + r.p / 2. - z) / dz); let (a, b) = (ax.min(bx).max(az.min(bz)), ax.max(bx).min(az.max(bz))); if b > 0. && a < b && a < max { max = a.max(0.); } } max
}
pub fn voit(l: &[Zone], a: P2, b: P2) -> bool { let d = dist(a, b); let u = |v: f64| if v == 0. { 1e-9 } else { v }; d < 0.01 || rayon(l, a.0, a.1, u((b.0 - a.0) / d), u((b.1 - a.1) / d), d) >= d - 0.001 }
/// repousse un cercle hors des obstacles : on glisse le long
pub fn pousser<'a>(l: impl Iterator<Item = &'a Zone> + Clone, q: &mut P2, r: f64) {
    let signe = |v: f64| if v < 0. { -1. } else { 1. };
    for _ in 0..2 { for o in l.clone() { let (px, pz) = (borne(q.0, o.x - o.l / 2., o.x + o.l / 2.), borne(q.1, o.z - o.p / 2., o.z + o.p / 2.)); let (dx, dz) = (q.0 - px, q.1 - pz); let d = hypot(dx, dz); if d >= r { continue; }
        if d > 1e-6 { *q = (px + dx / d * r, pz + dz / d * r); } else { let (gx, gz) = (o.l / 2. - (q.0 - o.x).abs(), o.p / 2. - (q.1 - o.z).abs()); if gx < gz { q.0 += signe(q.0 - o.x) * (gx + r); } else { q.1 += signe(q.1 - o.z) * (gz + r); } } } }
}

/* ── Quadrillage des endroits où l'on tient, et chemins ── */
#[derive(Clone, Default)] pub struct Grille { pub nx: usize, pub nz: usize, pub g: Vec<bool> }
impl Grille {
    pub fn nouvelle(l: f64, p: f64, obstacles: &[Zone]) -> Self { let (nx, nz) = ((l / MAILLE).round() as usize, (p / MAILLE).round() as usize); let mut s = Grille { nx, nz, g: vec![] }; s.g = (0..nx * nz).map(|i| { let q = s.point(i); !obstacles.iter().any(|o| dans(o, q.0, q.1, RC + 0.02)) }).collect(); s }
    pub fn point(&self, i: usize) -> P2 { (((i % self.nx) as f64 + 0.5) * MAILLE, ((i / self.nx) as f64 + 0.5) * MAILLE) }
    pub fn case(&self, x: f64, z: f64) -> usize { borne((x / MAILLE).floor(), 0., self.nx as f64 - 1.) as usize + self.nx * borne((z / MAILLE).floor(), 0., self.nz as f64 - 1.) as usize }
    pub fn libre(&self, x: f64, z: f64) -> bool { self.g[self.case(x, z)] }
    pub fn proche(&self, x: f64, z: f64) -> usize { let c = self.case(x, z); if self.g[c] { return c; } let (mut m, mut d) = (c, 1e9); for i in 0..self.g.len() { if self.g[i] { let q = self.point(i); let e = (q.0 - x) * (q.0 - x) + (q.1 - z) * (q.1 - z); if e < d { d = e; m = i; } } } m }
    /// distances depuis une case ; `cout` ajoute un malus, l'infini interdit
    pub fn depuis(&self, c: usize, cout: impl Fn(usize) -> f64) -> (Vec<f32>, Vec<i32>) {
        let (nx, nz) = (self.nx as i32, self.nz as i32); let n = self.g.len(); let (mut d, mut de) = (vec![f32::INFINITY; n], vec![-1; n]); let mut f: Vec<Vec<usize>> = vec![vec![c]]; d[c] = 0.; let g = |x: i32, z: i32| self.g[(x + z * nx) as usize]; let mut k = 0;
        while k < f.len() { let mut u = 0; while u < f[k].len() { let i = f[k][u]; u += 1; if ((d[i] as f64 * 2.).floor() as usize) < k { continue; } let (x, z) = (i as i32 % nx, i as i32 / nx);
            for (a, b) in [(1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)] { let (xx, zz) = (x + a, z + b); if xx < 0 || zz < 0 || xx >= nx || zz >= nz || !g(xx, zz) || (a != 0 && b != 0 && !(g(xx, z) && g(x, zz))) { continue; } let j = (xx + zz * nx) as usize; let e = d[i] as f64 + if a != 0 && b != 0 { 1.414 } else { 1. } * (1. + cout(j)); if e < d[j] as f64 { d[j] = e as f32; de[j] = i as i32; let w = (e * 2.).floor() as usize; if w >= f.len() { f.resize(w + 1, vec![]); } f[w].push(j); } } } k += 1; }
        (d, de)
    }
    pub fn chemin(&self, a: P2, b: P2, cout: impl Fn(usize) -> f64) -> Vec<P2> { let (i, j) = (self.proche(a.0, a.1), self.proche(b.0, b.1)); let (d, de) = self.depuis(i, cout); if d[j] == f32::INFINITY { return vec![]; } let mut r = vec![]; let mut k = j as i32; while k != i as i32 && k >= 0 { r.push(self.point(k as usize)); k = de[k as usize]; } r.reverse(); if self.libre(b.0, b.1) { r.pop(); r.push(b); } r }
}
/// le point le plus lointain du chemin qu'on peut viser tout droit
pub fn viser(gr: &Grille, q: P2, ch: &mut Vec<P2>) -> P2 { while ch.len() > 1 { let b = ch[1]; let n = (dist(b, q) / 0.2).ceil() as usize; if !(1..n).all(|i| { let k = i as f64 / n as f64; gr.libre(q.0 + (b.0 - q.0) * k, q.1 + (b.1 - q.1) * k) }) { break; } ch.remove(0); } ch[0] }

/* ── Fabrication d'une nuit : on recommence tant qu'elle n'est pas faisable ── */
#[derive(Clone, Copy, Debug, PartialEq)] pub enum Bord { Dedans, Cote, Nord, Sud }
#[derive(Clone, Debug)] pub struct Piece { pub c: usize, pub r: usize, pub genre: usize, pub x: f64, pub z: f64, pub ton: usize } impl Piece { pub fn zone(&self) -> Zone { zone(self.x, self.z, LP, PP) } pub fn g(&self) -> &'static Genre { &GENRES[self.genre] } }
#[derive(Clone, Copy, Debug)] pub struct Mur { pub o: Zone, pub v: bool, pub ext: Bord } #[derive(Clone, Copy, Debug)] pub struct Porte { pub o: Zone, pub v: bool, pub a: usize, pub b: usize }
#[derive(Clone, Copy, Debug)] pub struct Meuble { pub o: Zone, pub genre: &'static str, pub rot: f64, pub h: f64, pub entier: f64, pub piece: usize, pub w: f64, pub d: f64 }
#[derive(Clone, Copy, Debug)] pub struct Tapis { pub o: Zone, pub forme: &'static str } #[derive(Clone, Copy, Debug)] pub struct Latte { pub o: Zone, pub v: bool } #[derive(Clone, Copy, Debug)] pub struct Jouet { pub x: f64, pub z: f64, pub genre: &'static str, pub a: f64 } #[derive(Clone, Copy, Debug)] pub struct Carton { pub o: Zone, pub a: f64 }
#[derive(Clone, Copy, Debug)] pub struct Perroquet { pub o: Zone, pub a: f64, pub bal: f64, pub piece: usize, pub phase: f64 } #[derive(Clone, Copy, Debug)] pub struct Chien { pub o: Zone, pub piece: usize, pub a: f64 } #[derive(Clone, Copy, Debug)] pub struct Veilleuse { pub o: Zone, pub piece: usize }
pub struct Plan { pub n: usize, pub graine: i64, pub essais: usize, pub l: f64, pub p: f64, pub c: usize, pub q: usize, pub r: Reglages, pub pieces: Vec<Piece>, pub murs: Vec<Mur>, pub portes: Vec<Porte>, pub meubles: Vec<Meuble>, pub tapis: Vec<Tapis>, pub lattes: Vec<Latte>, pub jouets: Vec<Jouet>, pub cartons: Vec<Carton>, pub biscuits: Vec<P2>, pub robots: Vec<Vec<P2>>, pub perroquets: Vec<Perroquet>, pub veilleuses: Vec<Veilleuse>, pub panier: Zone, pub chien: Chien, pub solides: Vec<Zone>, pub opaques: Vec<Zone>, pub grille: Grille, pub ronde: Grille }
pub fn nuit(n: usize, graine: i64) -> Plan { for k in 0..400 { if let Some(mut m) = essai(n, Hasard::nouveau(graine + k * 7919)) { m.graine = graine; m.essais = k as usize + 1; return m; } } if n > 1 { nuit(n - 1, graine + 1) } else { nuit(1, graine + 1) } }

fn essai(n: usize, mut h: Hasard) -> Option<Plan> {
    let r = reglages(n); let (c, q) = r.plan; let (l, p) = (c as f64 * LP, q as f64 * PP); let cq = c * q;
    // des pièces toutes différentes ; au moins un parquet pour que ça grince
    let mut types = h.melange(&[0usize, 1, 2, 3, 4, 5]); types.truncate(cq); if !types.iter().any(|&t| GENRES[t].parquet) { types[0] = h.pris(&[1, 2, 5]); }
    let mut pieces = vec![]; for rr in 0..q { for cc in 0..c { pieces.push(Piece { c: cc, r: rr, genre: types[cc + rr * c], x: (cc as f64 + 0.5) * LP, z: (rr as f64 + 0.5) * PP, ton: h.rang(3) }); } }
    // portes : toutes les pièces communiquent, et souvent en boucle pour pouvoir s'échapper
    let mut paires = vec![]; for (i, a) in pieces.iter().enumerate() { if a.c < c - 1 { paires.push((i, i + 1)); } if a.r < q - 1 { paires.push((i, i + c)); } }
    let mut groupe: Vec<usize> = (0..cq).collect(); let mut portes: Vec<Porte> = vec![];
    for (a, b) in h.melange(&paires) { let (ga, gb) = (groupe[a], groupe[b]); if ga == gb && h.un() > 0.75 { continue; } for g in &mut groupe { if *g == gb { *g = ga; } } let (pa, pb) = (&pieces[a], &pieces[b]); let v = pa.r == pb.r; portes.push(Porte { o: if v { zone(pb.c as f64 * LP, pa.z + h.entre(-1.4, 1.6), MUR, 2.3) } else { zone(pa.x + h.entre(-2.4, 2.4), pb.r as f64 * PP, 2.3, MUR) }, v, a, b }); }
    // murs, coupés par les portes
    let mut murs = vec![]; let mut mur = |v: bool, k: f64, b: f64, ext: Bord| { let mut d: Vec<f64> = portes.iter().filter(|d| { let (x, y) = if v { (d.o.x, d.o.z) } else { (d.o.z, d.o.x) }; d.v == v && (x - k).abs() < 0.1 && y > 0. && y < b }).map(|d| if v { d.o.z } else { d.o.x }).collect(); d.sort_by(f64::total_cmp); let mut s = 0.; for e in d.iter().map(|d| (d - 1.15, d + 1.15)).chain([(b, b)]) { if e.0 - s > 0.05 { let m = (s + e.0) / 2.; murs.push(Mur { o: if v { zone(k, m, MUR, e.0 - s) } else { zone(m, k, e.0 - s, MUR) }, v, ext }); } s = e.1; } };
    for i in 0..=c { mur(true, i as f64 * LP, p, if i == 0 || i == c { Bord::Cote } else { Bord::Dedans }); } for i in 0..=q { mur(false, i as f64 * PP, l, if i == 0 { Bord::Nord } else if i == q { Bord::Sud } else { Bord::Dedans }); }
    let seuils: Vec<Zone> = portes.iter().map(|d| if d.v { d.o.t(3.4, 2.3) } else { d.o.t(2.3, 3.4) }).collect(); let mut reserve = seuils.clone();
    // le panier du chat, dans un coin du bas
    let dep = (if h.un() < 0.5 { 0 } else { c - 1 }) + (q - 1) * c; let cote = if pieces[dep].c == 0 && c > 1 { -1. } else { 1. }; let panier = zone(pieces[dep].x + cote * 3.5, pieces[dep].z + 2.4, 1.4, 1.4); reserve.push(panier.t(2.4, 2.4));
    // le chien, loin du panier et des portes
    let autres: Vec<usize> = (0..cq).filter(|&i| i != dep).collect(); let pc = h.pris(&autres); let mut chien = None;
    for _ in 0..40 { let o = zone(pieces[pc].x + h.entre(-2.6, 2.6), pieces[pc].z + h.entre(-1., 2.), 2., 1.7); if portes.iter().all(|d| dist(d.o.c(), o.c()) > 3.1) { chien = Some(Chien { o, piece: pc, a: if o.x > pieces[pc].x { -1. } else { 1. } * h.entre(0.3, 1.) }); break; } } let chien = chien?; reserve.push(chien.o.t(2.8, 2.5)); let cc = chien.o.c();
    // meubles
    let mut meubles: Vec<Meuble> = vec![]; #[derive(PartialEq, Clone, Copy)] enum Ou { N, O, E, Coin, C }
    let mut placer = |h: &mut Hasard, i: usize, (genre, lm, pr, haut): Modele, ou: Ou| { let p = &pieces[i]; for _ in 0..14 {
        let v = ou == Ou::O || ou == Ou::E; let (bx, bz) = (LP / 2. - MUR / 2., PP / 2. - MUR / 2.); let (x, z);
        match ou { Ou::N => { x = p.x + h.entre(-1., 1.) * (bx - lm / 2. - 0.05); z = p.z - bz + pr / 2. + 0.02; } Ou::O | Ou::E => { x = p.x + if ou == Ou::O { -1. } else { 1. } * (bx - pr / 2. - 0.02); z = p.z + h.entre(-0.8, 0.9) * (bz - lm / 2.); } Ou::Coin => { x = p.x + if h.un() < 0.5 { -1. } else { 1. } * (bx - lm / 2. - 0.08); z = p.z + if haut > 1.4 || h.un() < 0.6 { -1. } else { 1. } * (bz - pr / 2. - 0.08); } Ou::C => { x = p.x + h.entre(-1.6, 1.6); z = p.z + h.entre(-1., 1.); } }
        let o = if v { zone(x, z, pr, lm) } else { zone(x, z, lm, pr) };
        if reserve.iter().any(|r| croise(r, &o, 0.)) || meubles.iter().any(|f| croise(&f.o, &o, 1.05) && !(ou == Ou::N && f.rot == 0. && (f.o.z - f.o.p / 2. - o.z + o.p / 2.).abs() < 0.1 && !croise(&f.o, &o, 0.02) && !((f.o.x - o.x).abs() - (f.o.l + o.l) / 2. > 0.12))) { continue; }
        meubles.push(Meuble { o, genre, rot: match ou { Ou::O => PI / 2., Ou::E => -PI / 2., _ => 0. }, h: if p.r > 0 && ou != Ou::C { haut.min(1.2) } else { haut }, entier: haut, piece: i, w: lm, d: pr }); return; } };
    for i in 0..cq { let g = pieces[i].g(); for f in h.melange(g.nord) { placer(&mut h, i, f, Ou::N); } let ou = h.melange(&[Ou::O, Ou::E]); for (k, f) in h.melange(g.cote).into_iter().enumerate() { placer(&mut h, i, f, ou[k]); } for &f in g.coin { placer(&mut h, i, f, Ou::Coin); } if i != dep { for &f in g.centre { if h.un() < 0.8 { placer(&mut h, i, f, Ou::C); } } } }
    // perroquets : dans un angle du haut, ils surveillent toute la pièce
    let mut perroquets: Vec<Perroquet> = vec![]; let loin: Vec<usize> = autres.iter().copied().filter(|&i| i != pc).collect(); for i in h.melange(if loin.is_empty() { &autres } else { &loin }).into_iter().take(r.perroquets) { let p = &pieces[i]; for _ in 0..40 { let s = if h.un() < 0.5 { -1. } else { 1. }; let o = zone(p.x + s * h.entre(1.5, 3.9), p.z - h.entre(1., 2.4), 0.7, 0.7); if reserve.iter().any(|r| croise(r, &o, 0.)) || meubles.iter().any(|f| croise(&f.o, &o, 0.95)) { continue; } let a = atan2(p.x - o.x, p.z + 1.6 - o.z); perroquets.push(Perroquet { o, a, bal: h.entre(0.75, 1.), piece: i, phase: h.entre(0., 6.) }); break; } }
    let solides: Vec<Zone> = murs.iter().map(|m| m.o).chain(meubles.iter().map(|m| m.o)).chain(perroquets.iter().map(|m| m.o)).collect(); let opaques: Vec<Zone> = murs.iter().map(|m| m.o).chain(meubles.iter().filter(|f| f.h > 0.6).map(|f| f.o)).collect();
    // tapis : le chat y marche sans bruit
    let mut tapis = vec![]; for (i, p) in pieces.iter().enumerate() { if let Some(t) = p.g().tapis { let f = meubles.iter().find(|q| q.piece == i && (q.genre == "tablebasse" || q.genre == "cubes")).map(|f| f.o); let x = f.map_or_else(|| p.x + h.entre(-1.2, 1.2), |f| f.x); let z = f.map_or_else(|| p.z + h.entre(-0.3, 0.9), |f| f.z); let (l, pr) = match t { "raye" => (4.6, 2.8), "ovale" => (3., 1.9), _ => (4.4, 4.4) }; tapis.push(Tapis { forme: t, o: zone(borne(x, p.x - 4.7 + l / 2., p.x + 4.7 - l / 2.), borne(z, p.z - 3.7 + pr / 2., p.z + 3.7 - pr / 2.), l, pr) }); } }
    // un carton pour se cacher dans chaque pièce, sauf celle du départ
    let mut cartons: Vec<Carton> = vec![]; for (i, p) in pieces.iter().enumerate() { if i != dep || cq < 3 { for _ in 0..40 { let o = zone(p.x + h.entre(-3.8, 3.8), p.z + h.entre(-2.4, 3.), 1., 1.); let a = h.entre(-0.4, 0.4); if !solides.iter().any(|s| croise(s, &o, 0.95)) && !reserve.iter().any(|s| croise(s, &o, 0.)) && !cartons.iter().any(|s| croise(&s.o, &o, 1.2)) { cartons.push(Carton { o, a }); reserve.push(o.t(1.5, 1.5)); break; } } } }
    if cartons.len() < autres.len() { return None; }
    /* ── Faisable : en évitant largement le chien, on atteint tout sans toucher un carton ── */
    let grille = Grille::nouvelle(l, p, &solides); let ronde = Grille::nouvelle(l, p, &solides.iter().copied().chain(cartons.iter().map(|c| c.o)).collect::<Vec<_>>());
    let (d, _) = ronde.depuis(ronde.proche(panier.x, panier.z), |i| if dist(ronde.point(i), cc) < 2.1 { f64::INFINITY } else { 0. }); let acces = |i: usize| d[i] < f32::INFINITY;
    if portes.iter().any(|d| !acces(ronde.proche(d.o.x, d.o.z))) { return None; }
    let (mut tot, mut ok) = (0., 0.); for i in 0..d.len() { if ronde.g[i] && dist(ronde.point(i), cc) >= 2.1 { tot += 1.; if acces(i) { ok += 1.; } } } if ok / tot < 0.96 { return None; }
    let mut bon: Vec<(P2, f64)> = vec![]; for i in 0..d.len() { if acces(i) { let q = ronde.point(i); if !reserve.iter().any(|o| dans(o, q.0, q.1, 0.)) && dist(q, cc) > 2.9 && dist(q, panier.c()) > 3. { bon.push((q, d[i] as f64)); } } }
    // biscuits : bien répartis, plutôt loin du panier
    let mut ordre = h.melange(&autres); if cq < 3 { ordre.push(dep); } ordre.extend(h.melange(&autres)); let toutes: Vec<usize> = (0..cq).collect(); ordre.extend(h.melange(&toutes)); ordre.extend(h.melange(&toutes)); let mut biscuits: Vec<P2> = vec![];
    for k in 0..r.biscuits { let z = pieces[ordre[k % ordre.len()]].zone(); let l2: Vec<_> = bon.iter().filter(|(q, _)| dans(&z, q.0, q.1, -0.7) && biscuits.iter().all(|&b| dist(b, *q) > 2.2)).copied().collect(); if l2.is_empty() { return None; } let (mut best, mut s) = (l2[0].0, -1.); for _ in 0..7 { let (q, e) = h.pris(&l2); let v = biscuits.iter().map(|&b| dist(b, q)).fold(5., f64::min) + e * 0.04 + h.entre(0., 1.5); if v > s { s = v; best = q; } } biscuits.push(best); }
    // lattes qui grincent : en travers des portes et près des biscuits, sur le parquet seulement
    let mut lattes: Vec<Latte> = vec![]; let bonne = |o: &Zone, l: &[Latte]| !(solides.iter().any(|s| croise(s, o, -0.02)) || l.iter().any(|s| croise(&s.o, o, 0.5)) || croise(o, &panier, 0.3) || cartons.iter().any(|s| croise(&s.o, o, 0.1)) || biscuits.iter().any(|b| dans(o, b.0, b.1, 0.35)) || croise(o, &chien.o, 0.2));
    let bois: Vec<usize> = (0..cq).filter(|&i| pieces[i].g().parquet).collect(); let sb: Vec<(usize, usize)> = portes.iter().enumerate().flat_map(|(i, d)| [(i, d.a), (i, d.b)]).filter(|s| pieces[s.1].g().parquet).collect(); let sb = h.melange(&sb); let signe = |v: f64| if v < 0. { -1. } else if v > 0. { 1. } else { 0. };
    let (mut k, mut i) = (0, 0); while k < 60 && i < r.lattes {
        if k < sb.len() && h.un() < 0.75 { let (d, p) = (&portes[sb[k].0], &pieces[sb[k].1]); let o = if d.v { zone(d.o.x + signe(p.x - d.o.x) * 0.85, d.o.z, 1., 2.24) } else { zone(d.o.x, d.o.z + signe(p.z - d.o.z) * 0.85, 2.24, 1.) }; if bonne(&o, &lattes) { lattes.push(Latte { o, v: d.v }); i += 1; } }
        else { let p = &pieces[h.pris(&bois)]; let b = h.pris(&biscuits); let pres = dans(&p.zone(), b.0, b.1, 0.) && h.un() < 0.7; let v = h.un() < 0.5; let x = if pres { b.0 + h.entre(-1.8, 1.8) } else { p.x + h.entre(-3.6, 3.6) }; let z = if pres { b.1 + h.entre(-1.8, 1.8) } else { p.z + h.entre(-2.8, 2.8) }; let o = if v { zone(x, z, 1., 2.24) } else { zone(x, z, 2.24, 1.) }; if dans(&p.zone(), x, z, -1.2) && !tapis.iter().any(|t| croise(&t.o, &o, 0.)) && bonne(&o, &lattes) { lattes.push(Latte { o, v }); i += 1; } } k += 1; }
    // jouets et vaisselle : près des biscuits et des passages, jamais dans un goulet
    let mut jouets: Vec<Jouet> = vec![]; let (mut k, mut i) = (0, 0); while k < 120 && i < r.jouets { k += 1; let b = h.pris(&biscuits); let a = h.entre(0., 6.28); let ra = h.entre(1., 1.7); let q = if h.un() < 0.6 { (b.0 + cos(a) * ra, b.1 + sin(a) * ra) } else { h.pris(&bon).0 }; let Some(p) = pieces.iter().find(|o| dans(&o.zone(), q.0, q.1, 0.)) else { continue }; let o = zone(q.0, q.1, 0.5, 0.5);
        if !grille.libre(q.0, q.1) || solides.iter().any(|s| croise(s, &o, 0.45)) || lattes.iter().any(|s| croise(&s.o, &o, 0.15)) || jouets.iter().any(|j| dist((j.x, j.z), q) < 1.4) || biscuits.iter().any(|&b| dist(b, q) < 0.8) || seuils.iter().any(|s| croise(s, &o, 0.)) || cartons.iter().any(|s| croise(&s.o, &o, 0.4)) || dist(q, cc) < 2.2 || dist(q, panier.c()) < 2. { continue; } let genre = h.pris(p.g().jouets); jouets.push(Jouet { x: q.0, z: q.1, genre, a: h.entre(0., 6.) }); i += 1; }
    // rondes des robots : un tour de pièce, puis de deux pièces à la fois quand la nuit avance
    let pr = h.melange(&autres); let mut robots = vec![]; for k in 0..r.robots { let p = pr[k % pr.len()]; let v = if n > 4 && k == 0 { portes.iter().filter_map(|d| if d.a == p { Some(d.b) } else if d.b == p { Some(d.a) } else { None }).find(|&q| q != dep) } else { None }; let mut pts = vec![]; for u in std::iter::once(p).chain(v) { let u = &pieces[u]; for (sx, sz) in if k % 2 == 1 { [(1., 1.), (1., -1.), (-1., -1.), (-1., 1.)] } else { [(-1., 1.), (-1., -1.), (1., -1.), (1., 1.)] } { let l3: Vec<P2> = (0..d.len()).filter(|&i| acces(i)).map(|i| ronde.point(i)).filter(|&q| dans(&u.zone(), q.0, q.1, -0.8) && (q.0 - u.x) * sx > 0.8 && (q.1 - u.z) * sz > 0.5 && dist(q, cc) > 1.7 && dist(q, panier.c()) > 2.6).collect(); if !l3.is_empty() { pts.push(h.pris(&l3)); } } } if pts.len() < 3 { return None; } robots.push(pts); }
    // une veilleuse par pièce, contre un mur
    let veilleuses = pieces.iter().enumerate().map(|(piece, p)| { for k in 0..60 { let s = if h.un() < 0.5 { -1. } else { 1. }; let mut o = zone(p.x + s * h.entre(1., 4.55), p.z - 3.6, 0.4, 0.4); if k > 20 { o.x = p.x + s * 4.6; o.z = p.z + h.entre(-3., 3.4); } if !meubles.iter().any(|m| croise(&m.o, &o, 0.1)) && !seuils.iter().any(|m| croise(m, &o, 0.)) && !cartons.iter().any(|m| croise(&m.o, &o, 0.)) { return Veilleuse { o, piece }; } } Veilleuse { o: zone(p.x, p.z - 3.6, 0.4, 0.4), piece } }).collect();
    Some(Plan { n, graine: 0, essais: 0, l, p, c, q, r, pieces, murs, portes, meubles, tapis, lattes, jouets, cartons, biscuits, robots, perroquets, veilleuses, panier, chien, solides, opaques, grille, ronde })
}
impl Plan {
    pub fn piece(&self, x: f64, z: f64) -> &Piece { &self.pieces[borne((x / LP).floor(), 0., self.c as f64 - 1.) as usize + self.c * borne((z / PP).floor(), 0., self.q as f64 - 1.) as usize] }
    pub fn sol(&self, x: f64, z: f64) -> &'static str { for t in &self.tapis { let (a, b) = ((x - t.o.x) / (t.o.l / 2.), (z - t.o.z) / (t.o.p / 2.)); if if t.forme == "raye" { a.abs() < 1. && b.abs() < 1. } else { a * a + b * b < 1. } { return "tapis"; } } if self.piece(x, z).g().parquet { "parquet" } else { "carreau" } }
    /// tout ce qui compte, en nombres : pour comparer deux maisons
    pub fn empreinte(&self) -> Vec<f64> { let mut v = vec![self.essais as f64]; let z = |v: &mut Vec<f64>, o: &Zone| v.extend([o.x, o.z, o.l, o.p]); for p in &self.pieces { v.extend([p.genre as f64, p.ton as f64]); } for m in &self.murs { z(&mut v, &m.o); } for m in &self.meubles { z(&mut v, &m.o); v.push(m.h); } for m in &self.tapis { z(&mut v, &m.o); } for m in &self.lattes { z(&mut v, &m.o); } for m in &self.jouets { v.extend([m.x, m.z, m.a]); } for m in &self.cartons { z(&mut v, &m.o); v.push(m.a); } for m in &self.biscuits { v.extend([m.0, m.1]); } for m in &self.robots { for m in m { v.extend([m.0, m.1]); } } for m in &self.perroquets { v.extend([m.o.x, m.o.z, m.a, m.bal, m.phase]); } for m in &self.veilleuses { v.extend([m.o.x, m.o.z]); } z(&mut v, &self.panier); z(&mut v, &self.chien.o); v.push(self.chien.a); v }
}
