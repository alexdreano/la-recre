//! L'île à l'écran : dessine chaque case, regroupe par quartiers, fait rebondir ce qui change, tient la carte du sol et celle des lumières.
use crate::{ambiances::{Palette, palette}, batir::{self, Bouge, COTE, COULEURS, Ctx, TOURNE}, chemins::{base, ht}, formes::*, objets, plantes, regles::{COTES, Case, Ile, K, N, NN, Ou}}; use libm::{atan2, cos, exp, floor, hypot, sin}; use std::{collections::{BTreeMap, BTreeSet}, sync::Arc}; use vivant::{N as Nd, *};
const Q4: usize = 4; const NQ: usize = N / Q4; const MARGE: i32 = 4; const LARG: usize = N + 8; const FIN: f32 = 479.;
/// l'île n'est pas quadrillée : tout ondule un peu
pub fn onde(x: f64, z: f64) -> [f64; 2] { [x + 0.40 * sin(z * 0.43 + 1.1) + 0.24 * sin(x * 0.52 + z * 0.31), z + 0.40 * sin(x * 0.39 + 2.2) + 0.22 * sin(z * 0.55 - x * 0.27 + 0.5)] }
pub fn onde_v(v: V) -> V { let [x, z] = onde(v.0, v.2); V(x, v.1, z) }
/// l'inverse
pub fn droit(x: f64, z: f64) -> [f64; 2] { let (mut a, mut b) = (x, z); for _ in 0..6 { let [p, q] = onde(a, b); a += x - p; b += z - q; } [a, b] }
pub fn case_de(x: f64, z: f64) -> Option<usize> { let [a, b] = droit(x, z); let k = |v: f64| floor(v / COTE + N as f64 / 2.); let (i, j, n) = (k(a), k(b), N as f64); (i >= 0. && j >= 0. && i < n && j < n).then_some(j as usize * N + i as usize) }
pub fn mou(dt: f64, k: f64) -> f64 { 1. - exp(-dt * k) }

/* ── Dessiner une case ── */
/// remplit la case ; `seul` : l'objet sans son sol
pub fn dessiner(x: &mut Ctx, seul: bool) {
    let i = x.i; semer(i * 31 + 5); if !seul { batir::sol(x); } let k = x.c.k; if k == K::Rien { return; } semer(i * 53 + k.nom().len() * 7 + 9);
    match k { K::Maison => batir::maison(x), K::Chemin => batir::chemin(x), K::Barriere => batir::barriere(x), K::Potager => batir::potager(x), K::Arbre => plantes::arbre(x), K::Sapin => plantes::sapin(x), K::Fruitier => plantes::fruitier(x), K::Fleurs => plantes::fleurs(x), K::Champignon => plantes::champignon(x), K::Lanterne => objets::lanterne(x), K::Balancoire => objets::balancoire(x), K::Toboggan => objets::toboggan(x), K::Trampoline => objets::trampoline(x), K::Banc => objets::banc(x), K::Feu => objets::feu(x), K::Kiosque => objets::kiosque(x), K::Moulin => objets::moulin(x), K::Phare => objets::phare(x), K::Puits => objets::puits(x), K::Ruche => objets::ruche(x), K::Ballon => objets::ballon(x), K::Bateau => objets::bateau(x), _ => {} }
    if k == K::Maison && let Some(d) = x.ile.porte(i) { x.lueurs.push((V(x.cx + COTES[d][0] as f64 * 1.15, base(&x.c) + 0.7, x.cz + COTES[d][1] as f64 * 1.15), 1.35, true)); }
}
/// une forme prête pour la carte graphique : points, normales, couleurs, puis `mt` (volumes) ou `uv` et `souple` (feuillages) ; `pied` : d'où elle rebondit, et sous quel numéro
#[derive(Default, Clone)] pub struct Gel { pub p: Vec<f32>, pub n: Vec<f32>, pub c: Vec<f32>, pub t: Vec<f32>, pub u: Vec<f32>, pub s: Vec<f32>, pub ix: Vec<u32>, pub pied: [f32; 4] }
const F32: fn(&f64) -> f32 = |v| *v as f32;
impl Gel {
    pub fn tas(t: &Tas, pied: [f32; 4]) -> Gel { Gel { p: t.p.iter().map(F32).collect(), n: t.n.iter().map(F32).collect(), c: t.c.clone(), t: t.t.clone(), ix: t.ix.clone(), pied, ..Gel::default() } }
    pub fn feuilles(t: &Feuilles, pied: [f32; 4]) -> Gel { Gel { p: t.p.iter().map(F32).collect(), n: t.n.iter().map(F32).collect(), c: t.c.clone(), u: t.u.clone(), s: t.s.clone(), ix: t.ix.clone(), pied, ..Gel::default() } }
    /// déforme les points comme le reste de l'île, et tourne les normales avec
    fn courber(mut self) -> Gel { for (p, n) in self.p.chunks_exact_mut(3).zip(self.n.chunks_exact_mut(3)) { let (x, z) = (p[0] as f64, p[2] as f64); let (a, b) = (x * 0.52 + z * 0.31, z * 0.55 - x * 0.27 + 0.5); let (ca, cb, c1, c2) = (cos(a), cos(b), cos(z * 0.43 + 1.1), cos(x * 0.39 + 2.2)); let (xx, xz, zx, zz) = (1. + 0.1248 * ca, 0.172 * c1 + 0.0744 * ca, 0.156 * c2 - 0.0594 * cb, 1. + 0.121 * cb); let (nx, nz) = (n[0] as f64, n[2] as f64); let r = V(zz * nx - zx * nz, n[1] as f64 * (xx * zz - xz * zx), xx * nz - xz * nx); let l = r.long(); let r = r * if l == 0. { 1. } else { 1. / l }; p[0] = (x + 0.40 * sin(z * 0.43 + 1.1) + 0.24 * sin(a)) as f32; p[2] = (z + 0.40 * sin(x * 0.39 + 2.2) + 0.22 * sin(b)) as f32; n[0] = r.0 as f32; n[1] = r.1 as f32; n[2] = r.2 as f32; } self }
    fn nb(&self) -> usize { self.p.len() / 3 }
}
/// verse des morceaux, à la suite, dans une forme déjà donnée à la carte graphique
pub fn verser(f: &mut Forme, l: &[&Gel], feuilles: bool) {
    let nb = l.iter().map(|g| g.nb()).sum::<usize>().max(3); let mut a = |nom: &str, pas: usize, champ: fn(&Gel) -> &Vec<f32>| { let a = f.attributs.entry(nom.into()).or_insert_with(|| Attribut { pas, ex: false, v: vec![] }); a.v.clear(); a.v.reserve(nb * pas); for g in l { a.v.extend_from_slice(champ(g)); } a.v.resize(nb * pas, 0.); };
    a("position", 3, |g| &g.p); a("normal", 3, |g| &g.n); a("color", 3, |g| &g.c); if feuilles { a("uv", 2, |g| &g.u); a("souple", 1, |g| &g.s); } else { a("mt", 4, |g| &g.t); }
    let a = f.attributs.entry("pied".into()).or_insert_with(|| Attribut { pas: 4, ex: false, v: vec![] }); a.v.clear(); for g in l { for _ in 0..g.nb() { a.v.extend(g.pied); } } a.v.resize(nb * 4, 0.);
    f.indices.clear(); let mut o = 0; for g in l { f.indices.extend(g.ix.iter().map(|i| i + o)); o += g.nb() as u32; } if f.indices.is_empty() { f.indices.extend([0, 0, 0]); } f.tire = (0, None); f.mesurer(); f.changer();
}
/// un objet hors de l'île, qui ne rebondit pas
pub const LIBRE: [f32; 4] = [0., 0., 0., FIN];

/* ── Ce qui bouge dans une case ── */
pub struct Vie { pub quoi: Bouge, pub n: Nd, forme: usize, pub p: V, pub elan: f64, pub angle: f64, pub vol: f64, pub actif: bool }
/// place, rayon, plus faible au pas d'une porte
type Lueur = (V, f64, bool);
#[derive(Default)] pub struct Cas { pub k: K, pub c: Case, pub cx: f64, pub cz: f64, /// objet et sol, feuillage de l'un et de l'autre, eau
    gel: [Gel; 5], pub vie: Vec<Vie>, pub fumees: Vec<(V, f64)>, pub lueurs: Vec<Lueur>, pub phares: Vec<V>, pub jets: Vec<V>, pub abeilles: Vec<V> }
#[derive(Clone, Copy)] struct Bond { t: f64, f: f64, tombe: f64 }
struct Porte { i: usize, pivot: Nd, t: f64, duree: f64 }
/// une forme et sa matière : 0 volumes, 1 feuillages, 2 eau
#[derive(Clone, Copy, PartialEq, Eq)] pub enum Genre { Volume = 0, Feuille = 1, Eau = 2 }
pub struct Vue { pub g: Nd, pub mats: [Mat; 3], uniques: Vec<Mat>, quartiers: Vec<[Option<(Nd, usize)>; 3]>, pub cases: Vec<Cas>, cles: Vec<Vec<u8>>, sale: BTreeSet<usize>, ouvertes: BTreeSet<usize>, portes: Vec<Porte>, forme_porte: [Option<usize>; 6], libres: Vec<usize>, bonds: BTreeMap<usize, Bond>, bd: Vec<f32>, cartes: [usize; 2], ici: usize, lum: usize, img_bond: usize, passe: f64, u_passe: R, recu: bool, pub a: &'static Palette, pub leger: bool }
const K12: usize = 12; const W: usize = LARG * K12; const WL: usize = 128;
fn largeur(k: K) -> Option<[f64; 3]> { Some(match k { K::Maison => [0.50, 0.22, 0.95], K::Moulin => [0.40, 0.2, 0.9], K::Phare => [0.36, 0.2, 0.8], K::Kiosque => [0.46, 0.15, 0.8], K::Puits => [0.45, 0.12, 0.7], K::Arbre => [0.12, 0.36, 0.55], K::Sapin => [0.1, 0.34, 0.6], K::Fruitier => [0.1, 0.34, 0.45], K::Champignon => [0.12, 0.3, 0.5], K::Banc => [0.3, 0.2, 0.5], K::Feu => [0.24, 0.2, 0.5], K::Trampoline => [0.36, 0.14, 0.8], K::Ballon => [0.38, 0.1, 0.5], K::Ruche => [0.25, 0.2, 0.5], K::Toboggan => [0.2, 0.25, 0.4], K::Balancoire => [0.1, 0.4, 0.3], K::Lanterne => [0.05, 0.14, 0.6], K::Barriere => [0.05, 0.2, 0.3], _ => return None }) }
/// la distance au plus proche point nul, en deux passages
fn distance(d: &mut [f32]) { let mut f = |q: usize, o: isize, w: f32| { let v = d[(q as isize + o) as usize] + w; if v < d[q] { d[q] = v; } }; let l = W as isize; for b in 1..W - 1 { for a in 1..W - 1 { let q = b * W + a; f(q, -1, 1.); f(q, -l, 1.); f(q, -l - 1, 1.414); f(q, 1 - l, 1.414); } } for b in (1..W - 1).rev() { for a in (1..W - 1).rev() { let q = b * W + a; f(q, 1, 1.); f(q, l, 1.); f(q, l + 1, 1.414); f(q, l - 1, 1.414); } } }
/// la carte du sol : distance à la mer, chemins, ombres douces, bassins
pub fn carte(ile: &Ile, neige: bool) -> Vec<u8> {
    let k = K12 as f64; let mut o = vec![0u8; W * W * 4]; let ter = |x: i32, z: i32| ile.ou(x, z).is_some_and(|c| c.h > 0); let inf = 1e3; let (mut d1, mut d2, mut dp) = (vec![0f32; W * W], vec![0f32; W * W], vec![0f32; W * W]);
    for b in 0..W { for a in 0..W { let (x, z) = ((a / K12) as i32 - MARGE, (b / K12) as i32 - MARGE); let q = b * W + a; let mut t = ter(x, z); if t { let (u, v) = (((a % K12) as f64 + 0.5) / k - 0.5, ((b % K12) as f64 + 0.5) / k - 0.5); let (sx, sz) = (if u > 0. { 1 } else { -1 }, if v > 0. { 1 } else { -1 }); if u.abs() > 0.25 && v.abs() > 0.25 && !ter(x + sx, z) && !ter(x, z + sz) && hypot(u.abs() - 0.25, v.abs() - 0.25) > 0.25 { t = false; } } d1[q] = if t { 0. } else { inf }; d2[q] = if t { inf } else { 0. }; dp[q] = if ile.ou(x, z).is_some_and(|c| c.h > 0 && c.s) { inf } else { 0. }; } } for d in [&mut d1, &mut d2, &mut dp] { distance(d); }
    for q in 0..W * W { let s = if d1[q] > 0. { (d1[q] as f64).min(99.) - 0.5 } else { -((d2[q] as f64).min(99.) - 0.5) }; o[q * 4] = (b01(0.5 + s / k / 6.) * 255.) as u8; o[q * 4 + 3] = (b01((dp[q] as f64 - 0.5) / k / 0.5 - 0.28) * 255.) as u8; }
    for i in 0..NN { let c = ile.c[i]; if c.h == 0 || c.s { continue; } let (gx, gz) = ((i % N) as i32, (i / N) as i32); let l: [bool; 4] = std::array::from_fn(|d| c.k == K::Chemin && ile.relie(i, d)); let mut v8: Vec<(f64, f64, Option<[f64; 3]>, f64, bool)> = vec![]; for b in -1..2 { for a in -1..2 { let Some(v) = ile.ou(gx + a, gz + b) else { continue }; if v.h > c.h { v8.push((a as f64, b as f64, None, 1., false)); } else if v.h == c.h && !v.s && let Some(l) = largeur(v.k) { v8.push((a as f64, b as f64, Some(l), if v.k == K::Arbre { 0.6 + v.n as f64 * 0.25 } else { 1. }, v.k == K::Maison)); } } }
        for b in 0..K12 { for a in 0..K12 { let (u, v) = ((a as f64 + 0.5) / k - 0.5, (b as f64 + 0.5) / k - 0.5); let q = ((gz + MARGE) as usize * K12 + b) * W + (gx + MARGE) as usize * K12 + a; let mut s = 0f64; for (x, z, l, f, maison) in &v8 { let r = if *maison { 0.38 } else if l.is_some() { 0. } else { 0.5 }; let d = hypot(((u - x).abs() - r).max(0.), ((v - z).abs() - r).max(0.)); s = s.max(match l { None => 0.75 * douce(0.36, 0., d), Some(_) if *maison => 0.95 * douce(0.30, 0., d), Some(l) => l[2] * douce(l[0] * f + l[1], l[0] * f * 0.6, d) }); }
            o[q * 4 + 2] = (s * 255.) as u8; if c.k == K::Chemin { let mut d = hypot(u, v) - 0.08; for j in 0..4 { let (cx, cz) = (COTES[j][0] as f64, COTES[j][1] as f64); if l[j] && u * cx + v * cz > 0. { d = d.min((u * cz + v * cx).abs()); } } o[q * 4 + 1] = (douce(0.42, 0.20, d) * 255.) as u8; } o[q * 4 + 3] = if c.h == 1 { (douce(0.50, 0.10, d2[q] as f64 / k) * 235. * if neige { 0.4 } else { 1. }) as u8 } else { 0 }; } }
    } o
}
fn octets(l: usize, o: Vec<u8>) -> Points { Points::Octets { l: l as u32, h: l as u32, srgb: false, o: Arc::new(o) } }
fn demi(v: f32) -> [u8; 2] { let b = v.to_bits(); let s = (b >> 16 & 0x8000) as u16; let e = (b >> 23 & 255) as i32 - 112; let m = b & 0x7fffff; let r = if e >= 31 { s | 0x7bff } else if e > 0 { (s | (e as u16) << 10 | (m >> 13) as u16) + (m >> 12 & 1) as u16 } else if e > -10 { s | ((m | 0x800000) >> (14 - e)) as u16 } else { s }; r.to_le_bytes() }
fn mat_unique(m: &Monde, noms: &[&str]) -> Vec<Mat> { let mut l = vec![]; for n in noms { for x in m.mats(n) { if !l.contains(&x) { l.push(x); } } } l }

impl Vue {
    pub fn nouvelle(m: &mut Monde, scene: Nd, leger: bool) -> Vue {
        let mats = ["m.volume", "m.feuille", "m.eau"].map(|n| m.mats(n)[0]); let g = m.groupe(Some(scene)); let c = m.textures["cartes"].clone(); let uniques = mat_unique(m, &["m.volume", "m.feuille", "m.eau", "m.mer"]);
        Vue { g, mats, uniques, quartiers: vec![[None; 3]; NQ * NQ], cases: (0..NN).map(|_| Cas::default()).collect(), cles: vec![vec![]; NN], sale: BTreeSet::new(), ouvertes: BTreeSet::new(), portes: vec![], forme_porte: [None; 6], libres: vec![], bonds: BTreeMap::new(), bd: vec![0.; 48 * 10 * 4], cartes: [c[0], c[1]], ici: 0, lum: m.textures["lum"][0], img_bond: m.textures["bond"][0], passe: 1., u_passe: m.partage("U.uPasse"), recu: true, a: palette(Ou::Pre), leger }
    }
    pub fn bondir(&mut self, id: usize, f: f64, attente: f64, tombe: f64) { self.bonds.insert(id, Bond { t: -attente, f, tombe }); }
    fn cle(&self, ile: &Ile, i: usize) -> Vec<u8> { let (x, z) = ((i % N) as i32, (i / N) as i32); let mut s = Vec::with_capacity(64); s.push(self.ouvertes.contains(&i) as u8); for b in -1..2 { for a in -1..2 { match ile.ou(x + a, z + b) { None => s.push(255), Some(c) => { s.extend([c.h, c.s as u8, c.k as u8]); if a != 0 || b != 0 { if c.k == K::Maison { s.push(c.n); } } else { s.extend([c.n, c.c]); } } } } } match ile.c[i].k { K::Maison => s.push(ile.porte(i).map_or(9, |d| d as u8)), K::Chemin => for d in 0..4 { s.push(ile.relie(i, d) as u8); }, _ => {} } s }
    fn prendre(&mut self, m: &mut Monde, g: &Gel, feuilles: bool) -> usize { let i = self.libres.pop().unwrap_or_else(|| m.ajouter_forme(Forme::default())); if feuilles != m.formes[i].attributs.contains_key("uv") { m.formes[i].attributs.clear(); } verser(&mut m.formes[i], &[g], feuilles); i }
    fn refaire(&mut self, m: &mut Monde, ile: &Ile, i: usize) {
        let avant = std::mem::take(&mut self.cases[i]); for v in &avant.vie { m.oter(v.n); self.libres.push(v.forme); }
        let mut x = Ctx::de(ile, i, self.a, if self.leger { 0.6 } else { 1. }); x.ouvert = self.ouvertes.contains(&i); dessiner(&mut x, false); let [cx, cz] = onde(x.cx, x.cz).map(|v| v as f32); let y = base(&x.c) as f32; let (h, s) = ([cx, y, cz, i as f32], [cx, 0., cz, (NN + i) as f32]);
        let gel = [Gel::tas(&x.t, h).courber(), Gel::tas(&x.s, s).courber(), Gel::feuilles(&x.f, h).courber(), Gel::feuilles(&x.fs, s).courber(), Gel::tas(&x.w, s).courber()]; let mut vie = vec![];
        for v in std::mem::take(&mut x.vie) { let forme = self.prendre(m, &Gel::tas(&v.tas, LIBRE), false); let n = m.objet(forme, self.mats[0], self.g); let p = onde_v(v.p); m[n].ombre = true; m[n].p = p; m[n].r.1 = v.ry; let vieux = avant.vie.iter().find(|o| o.quoi == v.quoi && avant.k == x.c.k); vie.push(Vie { quoi: v.quoi, n, forme, p: v.p, elan: vieux.map_or(0., |o| o.elan), angle: 0., vol: vieux.map_or(0., |o| o.vol), actif: false }); }
        self.cases[i] = Cas { k: x.c.k, c: x.c, cx: x.cx, cz: x.cz, gel, vie, fumees: x.fumees, lueurs: x.lueurs, phares: x.phares, jets: x.jets, abeilles: x.abeilles }; self.sale.insert(i / N / Q4 * NQ + i % N / Q4);
    }
    fn regrouper(&mut self, m: &mut Monde, q: usize) {
        for (g, rangs) in [(0, &[0usize, 1][..]), (1, &[2, 3]), (2, &[4])] { let mut l = vec![]; for b in 0..Q4 { for a in 0..Q4 { let x = &self.cases[(q / NQ * Q4 + b) * N + q % NQ * Q4 + a]; l.extend(rangs.iter().map(|r| &x.gel[*r]).filter(|g| g.nb() > 0)); } }
            if l.is_empty() { if let Some((n, _)) = self.quartiers[q][g] { m[n].vu = false; } continue; } let (n, f) = *self.quartiers[q][g].get_or_insert_with(|| { let f = m.ajouter_forme(Forme::default()); let n = m.objet(f, self.mats[g], self.g); m[n].ombre = g != 2; (n, f) }); m[n].vu = true; verser(&mut m.formes[f], &l, g == 1); }
    }
    fn cartographier(&mut self, m: &mut Monde, ile: &Ile, net: bool) { self.ici = 1 - self.ici; let i = self.cartes[self.ici]; m.repeindre(i, octets(W, carte(ile, self.a.neige))); let avant = if net { i } else { self.cartes[1 - self.ici] }; for a in &self.uniques { m.montrer(*a, "uCarte", Some(i)); m.montrer(*a, "uCarte0", Some(avant)); } self.passe = if net { 1. } else { 0. }; m.mettre(self.u_passe, &[self.passe]); }
    fn eclairer(&mut self, m: &mut Monde) { let mut h = vec![0f64; WL * WL]; let w = WL as f64; for (v, r, faible) in self.cases.iter().flat_map(|x| &x.lueurs) { let [a, b] = onde(v.0, v.2); let r = r * 2.1; let c = |v: f64| ((v / 40. + 0.5) * w).max(0.) as usize; for v in c(b - r)..=c(b + r).min(WL - 1) { for u in c(a - r)..=c(a + r).min(WL - 1) { let d = hypot((u as f64 + 0.5) / w * 40. - 20. - a, (v as f64 + 0.5) / w * 40. - 20. - b) / r; if d < 1. { h[v * WL + u] += (1. - d) * (1. - d) * if *faible { 0.8 } else { 1. }; } } } } let mut o = vec![0u8; WL * WL * 4]; for (o, h) in o.chunks_exact_mut(4).zip(h) { let v = (h * 175.).min(255.) as u8; o[..3].fill(v); } m.repeindre(self.lum, octets(WL, o)); }
    /// une autre île, ou la même recommencée
    pub fn charger(&mut self, m: &mut Monde, ile: &Ile) {
        self.a = palette(ile.id); let a = self.a; self.fermer(m); self.ouvertes.clear(); self.bonds.clear(); let mut u = |n: &str, c: C3| { let r = m.partage(n); m.mettre(r, &c); }; for (n, s) in ["U.uH1", "U.uH2", "U.uH3"].iter().zip(a.sol) { u(n, c(s)); } u("U.uSable", c(a.sable)); u("U.uRoc1", c(a.roche[0])); u("U.uRoc2", c(a.roche[1])); u("U.uPave", c(if a.neige { "#c9bfd6" } else { "#e9cfa6" })); let r = m.partage("U.uNeige"); m.mettre(r, &[a.neige as u8 as f64]);
        for i in 0..NN { self.cles[i] = self.cle(ile, i); self.refaire(m, ile, i); } for q in 0..NQ * NQ { self.regrouper(m, q); } self.sale.clear(); self.cartographier(m, ile, true); self.eclairer(m); self.recu = true;
    }
    fn fermer(&mut self, m: &mut Monde) { for p in self.portes.drain(..) { m.oter(p.pivot); } }
    /// redessine ce qui a changé autour des cases `l` ; rend le nombre de cases refaites
    pub fn maj(&mut self, m: &mut Monde, ile: &Ile, l: &[usize], voisins: bool) -> usize {
        let mut vu = BTreeSet::new(); let mut n = 0; for &i in l { for b in -2..3 { for a in -2..3 { let (x, z) = ((i % N) as i32 + a, (i / N) as i32 + b); if ile.ou(x, z).is_none() { continue; } let j = z as usize * N + x as usize; if !vu.insert(j) { continue; } let k = self.cle(ile, j); if k == self.cles[j] { continue; } self.cles[j] = k; self.refaire(m, ile, j); n += 1; let kj = ile.c[j].k; if voisins && !l.contains(&j) && matches!(kj, K::Maison | K::Chemin | K::Barriere | K::Potager) && kj == ile.c[i].k { self.bondir(j, 0.3, 0.05, 0.); } } } }
        for q in std::mem::take(&mut self.sale) { self.regrouper(m, q); } self.cartographier(m, ile, false); self.eclairer(m); self.recu = true; n
    }
    /// la porte de la maison `i` s'ouvre un moment, puis se referme
    pub fn ouvrir(&mut self, m: &mut Monde, ile: &Ile, i: usize, duree: f64) {
        let Some(d) = ile.porte(i) else { return }; if !self.ouvertes.insert(i) { return; } self.maj(m, ile, &[i], false); let x = &self.cases[i]; let (dx, dz) = (COTES[d][0] as f64, COTES[d][1] as f64); let ry = TOURNE[d]; let (cx, cz) = (x.cx + dx * 0.86, x.cz + dz * 0.86); let (co, si) = (0.27 * cos(ry), 0.27 * sin(ry)); let [a, b] = onde(cx - co, cz + si); let [a2, b2] = onde(cx + co, cz - si); let c = ile.c[i].c as usize % 6;
        let f = *self.forme_porte[c].get_or_insert_with(|| { let mut t = Tas { ph: 2., ..Tas::default() }; batir::porte_battante(&mut t, COULEURS[c].v, 0., 0.); for q in t.p.chunks_exact_mut(3) { q[0] += 0.27; } let mut f = Forme::default(); verser(&mut f, &[&Gel::tas(&t, LIBRE)], false); m.ajouter_forme(f) }); let pivot = m.groupe(Some(self.g)); let n = m.objet(f, self.mats[0], pivot); m[n].ombre = true; m[pivot].p = V(a, base(&ile.c[i]) + 0.02, b); m[pivot].r.1 = atan2(-(b2 - b), a2 - a); self.portes.push(Porte { i, pivot, t: 0., duree });
    }
    pub fn vivant(&mut self, i: usize, quoi: Bouge) -> Option<&mut Vie> { self.cases[i].vie.iter_mut().find(|v| v.quoi == quoi) }
    /// rend vrai quand une ombre a bougé
    pub fn avancer(&mut self, m: &mut Monde, ile: &Ile, dt: f64, t: f64) -> bool {
        if self.passe < 1. { self.passe = (self.passe + dt * 2.6).min(1.); m.mettre(self.u_passe, &[self.passe]); if self.passe == 1. { let i = self.cartes[self.ici]; for a in &self.uniques { m.montrer(*a, "uCarte0", Some(i)); } } }
        let actif = !self.bonds.is_empty(); if actif { self.bd.fill(0.); let bd = &mut self.bd; self.bonds.retain(|id, b| { b.t += dt; let (e, o) = (b.t, id * 4); let v = if e < 0. { if b.tombe > 0. { [0., -0.999, -0.999] } else { [0.; 3] } } else if e > 1.1 { return false; } else if b.tombe > 0. && e < 0.16 { let k = e / 0.16; [(1. - k * k) * 1.5 * b.tombe, 0.22 * k, melo(-0.55, -0.08, k)] } else { let u = e - if b.tombe > 0. { 0.16 } else { 0. }; let a = exp(-u * 5.4) * b.f; [0., -0.30 * a * cos(u * 17.), 0.17 * a * cos(u * 17.)] }; for (k, v) in v.iter().enumerate() { bd[o + k] = *v as f32; } true }); m.repeindre(self.img_bond, Points::Demis { l: 48, h: 10, o: Arc::new(self.bd.iter().flat_map(|v| demi(*v)).collect()) }); }
        for (i, x) in self.cases.iter_mut().enumerate() { let k = i as f64; for v in &mut x.vie { let o = &mut m[v.n]; let mut e = V(1., 1., 1.); match v.quoi {
            Bouge::Balancoire => { v.elan = melo(v.elan, if v.actif { 0.62 } else { 0.07 }, 1. - exp(-dt * 0.9)); v.angle = sin(t * 2.3 + k) * v.elan; o.r.0 = v.angle; }
            Bouge::Feu => { e = V(1. + sin(t * 11.) * 0.07, 1. + sin(t * 13. + 1.) * 0.13 + sin(t * 7.3) * 0.08, 1. + cos(t * 12.) * 0.07); o.r.1 = sin(t * 3.) * 0.3; }
            Bouge::Moulin => o.r.2 -= dt * 0.75,
            Bouge::Ballon => { v.vol = melo(v.vol, if v.actif { 2.6 } else { 0.12 }, 1. - exp(-dt * 0.8)); o.p.1 = v.p.1 + v.vol + sin(t * 0.9 + k) * 0.07; o.r = V(sin(t * 0.7) * 0.025, o.r.1 + dt * 0.08, cos(t * 0.6) * 0.025); }
            Bouge::Bateau => { o.p.1 = v.p.1 + sin(t * 1.3 + k) * 0.035; o.r.2 = sin(t * 1.1 + k) * 0.06; o.r.0 = sin(t * 0.9 + k * 2.) * 0.04; }
        } if self.bonds.contains_key(&i) { let b = &self.bd[i * 4..]; e = e * (1. + if b[1] < -0.9 { -0.999 } else { b[2] as f64 }).max(0.001); } o.e = e; } }
        let mut finies = vec![]; self.portes.retain_mut(|a| { a.t += dt; let o = if a.t < 0.45 { douce(0., 0.45, a.t) * 1.08 } else if a.t < a.duree { 1. + 0.08 * exp(-(a.t - 0.45) * 5.) * cos((a.t - 0.45) * 12.) } else { douce(a.duree + 0.4, a.duree, a.t) }; let g = m[a.pivot].enfants[0]; m[g].r.1 = -o * 1.75; if a.t > a.duree + 0.42 { m.oter(a.pivot); finies.push(a.i); false } else { true } }); for i in finies { self.ouvertes.remove(&i); self.maj(m, ile, &[i], false); }
        let r = self.recu || actif; self.recu = false; r
    }
}
/// un élément tout seul, comme sous le doigt : ses formes, chacune à sa place, l'objet au centre
pub fn maquette(k: K, n: u8, c: u8, id: Ou) -> Vec<(Genre, Gel, V, f64)> {
    let mut j = Ile::vide(id); let i = 6 * N + 6; let voisin = |j: &mut Ile, h: u8| for q in [i - 1, i + 1] { j.c[q] = Case { h, k: K::Chemin, n: 1, ..Case::default() }; }; j.c[i].h = 1; match k { K::Pont => { j.c[i] = Case { h: 0, k: K::Chemin, n: 1, ..Case::default() }; voisin(&mut j, 0); } K::Colline => j.c[i].h = 2, K::Terre => {} K::Eau => j.c[i].s = true, K::Chemin => { j.c[i].k = k; j.c[i].n = 1; voisin(&mut j, 1); } K::Bateau => j.c[i] = Case { h: 0, k, n: 1, c, s: false }, _ => { j.c[i].k = k; j.c[i].n = n; j.c[i].c = c; } }
    let h = j.c[i].h; let mut x = Ctx::de(&j, i, palette(id), 1.); dessiner(&mut x, !matches!(k, K::Terre | K::Eau | K::Chemin | K::Pont | K::Colline)); let o = V(-x.cx, -if h > 0 { ht(1) } else { 0. }, -x.cz);
    let mut l = vec![(Genre::Volume, Gel::tas(&x.t, LIBRE), o, 0.), (Genre::Volume, Gel::tas(&x.s, LIBRE), o, 0.), (Genre::Feuille, Gel::feuilles(&x.f, LIBRE), o, 0.), (Genre::Feuille, Gel::feuilles(&x.fs, LIBRE), o, 0.), (Genre::Eau, Gel::tas(&x.w, LIBRE), o, 0.)]; l.retain(|q| !q.1.ix.is_empty()); for v in &x.vie { l.push((Genre::Volume, Gel::tas(&v.tas, LIBRE), o + v.p, v.ry)); } l
}

/* ── Les lointains : îlots, voiliers qui passent, mouettes ── */
const RP: f64 = 44.; const PLAT: f64 = 13.5;
/// la mer s'incurve au loin : l'horizon est tout près
pub fn chute(r: f64) -> f64 { if r > PLAT { -(r - PLAT) * (r - PLAT) / (2. * RP) } else { 0. } }
struct Voile { n: Nd, r: f64, v: f64, a0: f64, a: f64 } struct Mouette { n: Nd, f: usize, ailes: [f32; 8], bouts: [bool; 8] }
pub struct Loin { g: Nd, formes: Vec<usize>, voiles: Vec<Voile>, mouettes: Vec<Mouette> }
impl Loin {
    pub fn nouveau(m: &mut Monde, scene: Nd) -> Loin { Loin { g: m.groupe(Some(scene)), formes: vec![], voiles: vec![], mouettes: vec![] } }
    fn objet(&mut self, m: &mut Monde, r: usize, g: &Gel, mat: Mat, feuilles: bool, parent: Nd) -> Nd { while self.formes.len() <= r { self.formes.push(m.ajouter_forme(Forme::default())); } let f = self.formes[r]; verser(&mut m.formes[f], &[g], feuilles); m.objet(f, mat, parent) }
    pub fn charger(&mut self, m: &mut Monde, id: Ou, mats: [Mat; 3], leger: bool) {
        for n in m[self.g].enfants.clone() { m.oter(n); } self.voiles.clear(); self.mouettes.clear(); let a = palette(id); let vide = Ile::vide(id); semer(id.nom().len() * 91 + 3); let mut rang = 0;
        for (az, r, s) in [(-0.42, 33., 1.5), (0.36, 36., 1.9), (1.15, 32., 1.3), (2.05, 35., 1.7), (2.9, 33., 1.4), (3.9, 36., 1.8), (4.75, 32., 1.5), (-0.05, 43., 2.4)] {
            let mut x = Ctx::de(&vide, 0, a, if leger { 0.5 } else { 0.8 }); for k in 0..5 { let q = k as f64 * 2.4; let d = if k > 0 { 0.95 } else { 0. }; let h = if k > 0 { rnd(0.5, 1.0) } else { 1.35 }; let w = rnd(0.75, 1.05); x.t.met(&boule(16), mt::ROCHE, "#fff", cos(q) * d, h * 0.25, sin(q) * d, O { s: V(w, h, w * 0.9), ry: q, ..D }); x.t.met(&boule(14), mt::PEINT, if k % 2 == 1 { a.sol[0] } else { a.sol[1] }, cos(q) * d, h * 0.25 + h * 0.30, sin(q) * d, O { s: V(w * 0.93, h * 0.75, w * 0.84), ry: q, ..D }); } for t in x.t.t.chunks_exact_mut(4) { if t[2] == mt::ROCHE as f32 { t[3] = -0.8; } }
            let der = alea() < 0.5; for (arbre, p, q, n) in [(true, 0.1, 0.1, 1), (false, -0.85, 0.5, 1), (der, 0.85, -0.45, 1)] { x.cx = p; x.cz = q; x.c = Case { h: 1, s: false, k: K::Arbre, n, c: 0 }; let (y0, f0) = (x.t.p.len(), x.f.p.len()); if arbre { plantes::arbre(&mut x); } else { plantes::sapin(&mut x); } let dy = if q == 0.1 { 0.82 } else { 0.35 } - 0.1; for v in x.t.p[y0..].iter_mut().skip(1).step_by(3) { *v += dy; } for v in x.f.p[f0..].iter_mut().skip(1).step_by(3) { *v += dy; } }
            let g = m.groupe(Some(self.g)); self.objet(m, rang, &Gel::tas(&x.t, LIBRE), mats[0], false, g); self.objet(m, rang + 1, &Gel::feuilles(&x.f, LIBRE), mats[1], true, g); rang += 2; let (px, pz) = (sin(az) * r, -cos(az) * r); let k = (r - PLAT) / RP; m[g].p = V(px, chute(r) - 0.1, pz); m[g].q = Some(qvers(V(0., 1., 0.), V(px / r * k, 1., pz / r * k).unit())); m[g].taille(s);
        }
        for (r, v, c, a0) in [(27., 0.012, 0, 0.3), (31., -0.009, 1, 2.4), (29., 0.008, 4, 4.4)] { let t = voilier(id, c); let n = self.objet(m, rang, &t, mats[0], false, self.g); rang += 1; m[n].taille(1.35); self.voiles.push(Voile { n, r, v, a0, a: a0 }); }
        for _ in 0..5 { let mut l = Feuilles::default(); for s in [-1., 1.] { l.ou = V(s * 0.24, 0., 0.); l.q = euler(V(-PI / 2., 0., 0.), *b"YXZ"); l.carte(V(0., 1., 0.), c("#ffffff"), cas::PLEIN, 0.5, 0.15, [0.; 2]); } l.met(&boule(8), "#ffffff", 0., 0., 0., O { s: V(0.07, 0.07, 0.22), souple: 0., ..D }); l.met(&cone(0.03, 0.1, 6), "#ffa64a", 0., 0., 0.2, O { rx: PI / 2., souple: 0., ..D }); let g = Gel::feuilles(&l, LIBRE); let n = self.objet(m, rang, &g, mats[1], true, self.g); self.mouettes.push(Mouette { n, f: self.formes[rang], ailes: std::array::from_fn(|i| g.p[i * 3 + 1]), bouts: std::array::from_fn(|i| g.p[i * 3].abs() > 0.3) }); rang += 1; }
    }
    pub fn avancer(&mut self, m: &mut Monde, dt: f64, t: f64, soir: f64) {
        for b in &mut self.voiles { b.a += b.v * dt; let o = &mut m[b.n]; o.p = V(sin(b.a) * b.r, chute(b.r) + sin(t + b.a0) * 0.05, -cos(b.a) * b.r); o.r = V(sin(t * 0.9 + b.a0) * 0.05, -b.a + if b.v > 0. { PI / 2. } else { -PI / 2. } + PI, sin(t * 1.1 + b.a0) * 0.06); }
        for (k, b) in self.mouettes.iter().enumerate() { let q = k as f64; let vu = soir < 0.8; m[b.n].vu = vu; if !vu { continue; } let (r, h, s) = (7. + q * 2.6, 5.5 + q * 0.8, if k % 2 == 1 { 1. } else { -1. }); let v = (0.16 - q * 0.012) * s; let a = t * v + q * 1.7; let pl = if sin(t * 1.1 + q * 2.) > 0.2 { sin(t * 9. + q) * 0.16 } else { 0.06 }; let p = m.formes[b.f].sommets("position"); for i in 0..8 { p[i * 3 + 1] = b.ailes[i] + if b.bouts[i] { pl as f32 } else { 0. }; } let o = &mut m[b.n]; o.p = V(cos(a) * r, h + sin(t * 0.5 + q) * 0.6, sin(a) * r); o.r = V(0., -a + if v > 0. { 0. } else { PI }, s * 0.3); }
    }
}
/// un petit voilier tout seul
pub fn voilier(id: Ou, c: u8) -> Gel { let v = Ile::vide(id); let mut x = Ctx::de(&v, 0, palette(id), 1.); x.cx = 0.; x.cz = 0.; x.c = Case { h: 0, s: false, k: K::Bateau, n: 1, c }; objets::bateau(&mut x); Gel::tas(&x.vie[0].tas, LIBRE) }

