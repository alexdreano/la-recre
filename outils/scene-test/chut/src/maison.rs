//! La maison d'une nuit : sols, papiers peints, murs, meubles et jardin, bâtis ici d'après le plan. Le relevé n'apporte que les matières (`mod.…`). Formes et images sont refaites sur place d'une nuit à l'autre : rien ne s'accumule.
use crate::{aplats::*, meubles::*, nuits::*}; use libm::{cos, hypot, sin, sqrt}; use std::{collections::HashMap, f64::consts::PI}; use vivant::{volumes::o, *};
/// une couleur par pièce et par ton : sol, sol 2, papier peint, motif, soubassement
type Ton = [&'static str; 5]; const TONS: [[Ton; 3]; 6] = [
    [["#fff0dc", "#3fb6b0", "#ffcf9a", "#ff9d6b", "#fff3e2"], ["#fff0dc", "#ff7f7a", "#9fe6d8", "#4fc3b0", "#fff8ea"], ["#eef0ff", "#5b7bff", "#ffd98a", "#ffb347", "#fff6e6"]],
    [["#c47a4a", "#e09a62", "#6f6be0", "#8f8bff", "#c9c4ff"], ["#b8694e", "#d98a66", "#2f9a9f", "#4fc3c0", "#bff0e6"], ["#c98a55", "#e5ad72", "#d9567f", "#f07a9c", "#ffd3de"]],
    [["#d99a6c", "#f0b98a", "#8fb8ff", "#c4d9ff", "#fff4ea"], ["#cf8f7a", "#ecb29a", "#ffa3c4", "#ffd0e0", "#fff4f7"], ["#d4a06a", "#f0c48c", "#8fdcc0", "#c4f2df", "#fffaf0"]],
    [["#e6fbff", "#6fc6e8", "#8fd8f0", "#c4f0ff", "#ffffff"], ["#fff0f6", "#ff9cc0", "#ffc0d8", "#ffe2ee", "#ffffff"], ["#eefbf0", "#6fd0a8", "#a8ead0", "#d8f8ea", "#ffffff"]],
    [["#e88a5e", "#f2a87c", "#8fd6a0", "#5fb87a", "#fff6e0"], ["#d97a6a", "#eba08c", "#7fc8e0", "#4fa8c8", "#fff6e0"], ["#e0986a", "#f0b88c", "#c0d870", "#90b848", "#fffbe6"]],
    [["#8f5a6e", "#b07a88", "#e0785a", "#f59a78", "#ffdcc8"], ["#7a5a9a", "#9c7abc", "#e0a03f", "#ffc868", "#fff0cc"], ["#a0624a", "#c4825f", "#3f7fc4", "#66a3e6", "#cfe4ff"]]];
fn ton(p: &Piece) -> Ton { TONS[p.genre][p.ton] }
fn hexa(a: &str, b: &str, t: f64) -> String { let c = melange(a, b, t).map(|v| (v * 255.).round() as u8); format!("#{:02x}{:02x}{:02x}", c[0], c[1], c[2]) }
const NUIT: &str = "#1a124d";
/// `e` : points par unité
pub fn peindre_sol(p: &Piece, e: f64, d: &mut Hasard) -> Points {
    let [a, b, ..] = ton(p); let (w, h) = (LP * e, PP * e); let blanc = encre("#ffffff"); let mut g = Aplat::nouveau(w as usize, h as usize, encre(a));
    if p.g().parquet { let t = 0.4 * e; for i in 0..20 { let y = i as f64 * t; let mut x = -d.entre(0., 2.) * e; while x < w { let l = d.entre(1.4, 2.8) * e; g.rect(x, y, l, t, melange(a, b, d.un()), 1.); for _ in 0..4 { let v = y + d.entre(0.1, 0.9) * t; let (r, s) = (d.entre(-4., 4.), d.entre(-4., 4.)); let q: Vec<P> = (0..=8).map(|k| { let u = k as f64 / 8.; let k = 1. - u; let (b1, b2) = (3. * k * k * u, 3. * k * u * u); [x + l * (b1 * 0.3 + b2 * 0.6 + u * u * u), v + r * b1 + s * b2] }).collect(); g.trait_(&q, 1.5, blanc, 0.063); } g.cadre(x, y, l, t, e * 0.022, encre("#3a1d3a"), 0.4); x += l; } } }
    else if p.genre == 0 { for i in 0..LP as usize { for j in 0..PP as usize { let (x, y) = (i as f64 * e, j as f64 * e); g.rect(x, y, e, e, melange(if (i + j) % 2 == 1 { a } else { b }, "#ffffff", d.un() * 0.1), 1.); g.contour(&[[x, y], [x + e * 0.5, y], [x, y + e * 0.5]], blanc, 0.133); g.cadre(x, y, e, e, e * 0.025, encre("#4a4a8a"), 0.25); } } }
    else if p.genre == 3 { let r = 0.29 * e; let (dx, dy) = (r * 1.732, r * 1.5); g.rect(0., 0., w, h, melange(a, "#5a7ab0", 0.25), 1.); let mut j = -1i32; while (j as f64) * dy < h + r { let mut i = -1i32; while (i as f64) * dx < w + dx { let (x, y) = (i as f64 * dx + if j & 1 == 1 { dx / 2. } else { 0. }, j as f64 * dy); let fleur = j % 3 == 0 && (i + (j / 3 & 1)) % 3 == 0; let c = if fleur { encre(b) } else { melange(a, b, d.un() * 0.1) }; let q: Vec<P> = (0..6).map(|k| { let t = k as f64 * PI / 3.; [x + sin(t) * r * 0.93, y + cos(t) * r * 0.93] }).collect(); g.contour(&q, c, 1.); i += 1; } j += 1; } }
    else { let s = 0.8 * e; for i in -1..14 { for j in -1..14 { let (x, y) = (i as f64 * s + s / 2., j as f64 * s + s / 2.); g.pave(x, y, s * 0.96, s * 0.08, melange(a, b, d.un())); if (i + j) % 2 == 0 { for (u, v) in [(1., 0.), (0., 1.), (-1., 0.), (0., -1.)] { let (rx, ry) = if u != 0. { (0.19, 0.09) } else { (0.09, 0.19) }; g.ellipse(x + u * s * 0.2, y + v * s * 0.2, s * rx, s * ry, 0., encre("#fff3d6"), 0.4); } } } } }
    for (cote, l) in [(0, 0.8), (1, 0.8), (2, 0.8), (3, 0.5)] { g.bord(cote, l * e, encre(NUIT), 0.549); } g.points()
}
pub fn peindre_mur(p: &Piece, d: &mut Hasard) -> Points {
    let [_, _, f, m, s] = ton(p); let (w, h, u) = (1400., 392., 140.); let mut g = Aplat::nouveau(1400, 392, encre(f)); let c = encre(m); let suite = |a: f64, n: f64, pas: f64| (0..).map(move |i| a + i as f64 * pas).take_while(move |v| *v < n);
    match p.genre {
        0 => for x in suite(0., w, 70.) { for y in suite(20., 270., 62.) { let x = x + if (y / 62.) as i32 & 1 == 1 { 35. } else { 0. }; for k in 0..4 { let t = k as f64 * 1.57; g.ellipse(x + cos(t) * 8., y + sin(t) * 8., 7., 7., 0., c, 1.); } } },
        1 => for x in suite(0., w, 56.) { g.rect(x, 0., 28., h, c, 1.); },
        2 => for x in suite(0., w, 84.) { for y in suite(20., 270., 58.) { g.etoile(x + if (y / 58.) as i32 & 1 == 1 { 42. } else { 0. }, y, 13., c); } },
        3 => for y in suite(12., 280., 36.) { let q: Vec<P> = suite(0., w + 1., 6.).map(|x| [x, y + sin(x / 26.) * 8.]).collect(); g.trait_(&q, 7., c, 1.); },
        4 => for _ in 0..150 { let (x, y, r) = (d.entre(0., w), d.entre(0., 280.), d.entre(0., 7.)); g.ellipse(x, y, 26., 9., r, c, 1.); },
        _ => for x in suite(0., w, 70.) { for y in suite(0., 280., 70.) { g.contour(&[[x + 35., y + 6.], [x + 62., y + 35.], [x + 35., y + 64.], [x + 8., y + 35.]], c, 1.); } },
    }
    let v = encre("#5a3f8c"); g.rect(0., h - 0.85 * u, w, 0.85 * u, encre(s), 1.); g.rect(0., h - 0.85 * u, w, 4., v, 0.18); for x in suite(8., w, 93.) { g.cadre(x, h - 0.7 * u, 78., 0.5 * u, 4., v, 0.149); } g.bord(3, h * 0.35, encre(NUIT), 0.439); g.points()
}

#[derive(Clone, Copy)] pub struct Lampion { pub x: f64, pub y: f64, pub z: f64, pub c: [f64; 3], pub k: f64 }
pub struct Biscuit { pub g: N, pub k: N, pub lueur: N, pub mat: Mat }
/// un jouet : son support, ce qui roule dedans, son ombre
pub struct Jouet { pub g: N, pub o: N, pub ombre: N }
/// une matière et son image, resservies à chaque nuit
struct Peau { mat: Mat, image: usize }
#[derive(Default)] struct Peaux(Vec<Peau>);
impl Peaux { fn prendre(&mut self, m: &mut Monde, i: usize, modele: Mat, p: Points) -> Mat { if i < self.0.len() { m.repeindre(self.0[i].image, p); } else { let mat = m.copier_mat(modele); let image = m.ajouter_image(p, 0); m.montrer(mat, "map", Some(image)); self.0.push(Peau { mat, image }); } self.0[i].mat } }
pub struct Maison { racine: N, nuit: N, fixes: [N; 4], touffes: N, lucio: N, verre: N, formes: HashMap<&'static str, (usize, Option<usize>)>, sols: [Peaux; 2], murs: Peaux, lueurs: Vec<Mat>, prises: usize, leger: bool,
    pub sources: Vec<Lampion>, pub biscuits: Vec<Biscuit>, pub jouets: Vec<Jouet>, pub lattes: Vec<N>, pub cartons: Vec<N>, pub panier: Option<N>, pub appel: Option<Mat> }
const PETITS: [&str; 11] = ["biscuit", "carton", "assiette", "balle", "canard", "souris", "xylo", "assiettes", "panier", "bocal", "latte"];
impl Maison {
    pub fn nouvelle(m: &mut Monde, leger: bool) -> Maison {
        let s = m.scene("lieu"); let racine = m.scenes[s].racine; let mut formes = HashMap::new(); for n in PETITS.into_iter().chain(["latte-v"]) { let mut q = Maquette::default(); match n { "latte" => latte(&mut q, false), "latte-v" => latte(&mut q, true), _ => petit(&mut q, n) } let lum = (!q.lum.p.is_empty()).then(|| m.ajouter_forme(q.lum.forme())); formes.insert(n, (m.ajouter_forme(q.mat.forme()), lum)); }
        let mut fixe = |nom: &str, ombre: bool| { let c = m.n(nom); let (n, _) = m.cloner(c, racine); let f = m.ajouter_forme(Volume::default().forme()); m.maille(n).forme = f; m[n].ombre = ombre; n }; let fixes = [fixe("mod.mat", true), fixe("mod.lum", false), fixe("mod.mat", false), fixe("mod.lum", false)];
        Maison { nuit: m.groupe(Some(racine)), racine, fixes, touffes: m.n("touffes"), lucio: m.n("lucio"), verre: m.n("verre"), formes, sols: Default::default(), murs: Peaux::default(), lueurs: vec![], prises: 0, leger, sources: vec![], biscuits: vec![], jouets: vec![], lattes: vec![], cartons: vec![], panier: None, appel: None }
    }
    /// un petit objet, neuf, sur les formes communes
    pub fn objet(&self, m: &mut Monde, nom: &str, parent: N) -> N { let (f, lum) = self.formes[nom]; let g = m.groupe(Some(parent)); for (f, c) in [(Some(f), "mod.mat"), (lum, "mod.lum")] { if let Some(f) = f { let c = m.n(c); let (n, _) = m.cloner(c, g); m.maille(n).forme = f; } } g }
    fn pose(&self, m: &mut Monde, modele: &str, p: V, e: V, ry: f64) -> N { let c = m.n(modele); let (n, _) = m.cloner(c, self.nuit); let o = &mut m[n]; o.p = p; o.e = e; o.r = V(0., ry, 0.); n }
    fn ombre(&self, m: &mut Monde, q: P2, l: f64, p: f64, y: f64) -> N { self.pose(m, "mod.omb", V(q.0, y, q.1), V(l, 1., p), 0.) }
    fn lueur(&mut self, m: &mut Monde, c: [f64; 3], a: f64, q: P2, l: f64, y: f64) -> (N, Mat) { let n = self.pose(m, "mod.lueur", V(q.0, y, q.1), V(l, 1., l), 0.); if self.prises == self.lueurs.len() { let b = m.mat_de(n); self.lueurs.push(m.copier_mat(b)); } let b = self.lueurs[self.prises]; self.prises += 1; m.regler(b, "diffuse", &c); m.regler(b, "opacity", &[a]); m.maille(n).parts[0].2 = b; (n, b) }
    /// tout refaire pour ce plan. `bocal` : à l'accueil, où il trône
    pub fn batir(&mut self, m: &mut Monde, p: &Plan, bocal: Option<(P2, f64)>) {
        m.donner(self.verre, self.racine); m[self.verre].vu = false; m.oter(self.nuit); self.nuit = m.groupe(Some(self.racine)); self.prises = 0; self.sources.clear(); self.biscuits.clear(); self.jouets.clear(); self.lattes.clear(); self.cartons.clear(); self.panier = None; self.appel = None;
        let mut de = Hasard::nouveau(p.graine.wrapping_mul(31) + 7); let d = &mut de; let (mut a, mut b) = (Maquette::default(), Maquette::default()); let e = if self.leger { 72. } else { 104. }; const B: &str = "#fffaf0"; let z0 = MUR / 2.; let mut vus = [0, 0];
        for (i, q) in p.pieces.iter().enumerate() {
            let [_, _, fond, _, bas] = ton(q); let k = q.g().parquet as usize; let nom = ["mod.carreau", "mod.parquet"][k]; let s = self.pose(m, nom, V(q.x, 0., q.z), V(LP, 1., PP), 0.); let modele = m.mat_de(s); let t = self.sols[k].prendre(m, vus[k], modele, peindre_sol(q, e, d)); vus[k] += 1; m.maille(s).parts[0].2 = t;
            if q.r != 0 { let (x, z) = (d.entre(-2., 2.), d.entre(-1., 0.6)); self.pose(m, "mod.rai", V(q.x + x, 0.032, q.z + z), V(2.2, 1., 3.), 0.2); continue; }
            let w = self.pose(m, "mod.mur", V(q.x, 1.4, z0 + 0.012), V(1., 1., 1.), 0.); let modele = m.mat_de(w); let t = self.murs.prendre(m, i, modele, peindre_mur(q, d)); m.maille(w).parts[0].2 = t; a.boite(LP, 0.12, 0.1, q.x, 2.72, z0 + 0.03, B, o().r(0.03)); a.boite(LP, 0.16, 0.05, q.x, 0., z0 + 0.02, B, o().r(0.015)); a.boite(LP, 0.06, 0.06, q.x, 0.84, z0 + 0.03, B, o().r(0.015));
            let l: &[f64] = if bocal.is_some() { &[0.55] } else { &[-2.3, 2.3] }; for (i, dx) in l.iter().enumerate() { let x = q.x + dx; self.pose(m, if bocal.is_some() || i == q.c % 2 { "mod.fen.0" } else { "mod.fen.1" }, V(x, 1.82, z0 + 0.03), V(1., 1., 1.), 0.);
                for s in [-1., 1.] { a.boite(0.1, 1.56, 0.12, x + s * 0.74, 1.04, z0 + 0.05, B, o().r(0.02)); a.boite(1.58, 0.1, 0.12, x, 1.77 + s * 0.7, z0 + 0.05, B, o().r(0.02)); a.boite(0.34, 1.62, 0.1, x + s * 0.95, 0.98, z0 + 0.1, &hexa(fond, "#ff5a8c", 0.55), o().r(0.05).n(2)); a.boite(0.16, 1.6, 0.13, x + s * 0.83, 0.99, z0 + 0.09, &hexa(fond, "#ff5a8c", 0.7), o().r(0.06).n(2)); }
                a.boite(0.05, 1.4, 0.06, x, 1.12, z0 + 0.05, B, o().r(0.01)); a.boite(1.4, 0.05, 0.06, x, 1.8, z0 + 0.05, B, o().r(0.01)); a.boite(1.8, 0.07, 0.24, x, 1., z0 + 0.1, B, o().r(0.02)); a.cyl(0.025, 0.025, 2.3, x, 1.45, z0 + 0.16, "#ffd257", o().rz(-PI / 2.).n(8)); self.pose(m, "mod.rai", V(x - 0.5, 0.032, q.z - 1.3), V(2.1, 1., 3.1), 0.2); self.pose(m, "mod.rays", V(x, 0., 0.), V(1., 1., 1.), 0.); }
            // un petit tableau et une guirlande de loupiotes
            let tx = q.x + if bocal.is_some() { 2.35 } else { 0. }; self.pose(m, &format!("mod.tableaux.{}", (q.c as i64 * 2 + p.graine).rem_euclid(4)), V(tx, 1.86, z0 + 0.09), V(1., 1., 1.), 0.); a.boite(1.08, 0.9, 0.07, tx, 1.41, z0 + 0.045, &hexa(bas, "#ffb347", 0.6), o().r(0.03));
            let t = LP / 4.; for i in 0..4 { let x = q.x - LP / 2. + i as f64 * t; let f = |v: f64| 2.66 - sin(v * PI) * 0.17; a.fil(&[0., 0.25, 0.5, 0.75, 1.].map(|v| [x + v * t, f(v), z0 + 0.27]), 0.012, "#3b3170", o().n(14)); for j in 0..5 { let v = (j as f64 + 0.5) / 5.; a.boule(0.052, x + v * t, f(v) - 0.06, z0 + 0.27, ["#ffd257", "#ff8fb8", "#7fe3ff", "#a8f0a0", "#ffb070"][(i + j) % 5], o().sy(1.25).n(12).lum(1.25)); } }
        }
        self.cloisons(p, &mut a);
        for f in &p.meubles {
            a.poser(f.o.x, 0., f.o.z, f.rot, 1.); meuble(&mut a, d, f.genre, f.w, f.d, f.h, (f.o.x * 7. + f.o.z * 3.) as usize % 3); self.ombre(m, f.o.c(), f.o.l * 1.42, f.o.p * 1.42, 0.036);
            let s = match f.genre { "lampadaire" => ("#ffb45c", 1.5, 1.), "aquarium" => ("#3fd0ff", 1., 1.), "four" => ("#ff8a3a", 0.5, 0.7), "machine" => ("#5fd0ff", 0.5, 0.5), "piano" => ("#ffc06a", 1.6, 0.6), _ => continue }; self.sources.push(Lampion { x: f.o.x + sin(f.rot) * 0.7, y: s.1, z: f.o.z + cos(f.rot) * 0.7, c: teinte(s.0), k: s.2 });
        }
        for (i, v) in p.veilleuses.iter().enumerate() { let k = (i as i64 + p.graine).rem_euclid(4) as usize; a.poser(v.o.x, 0.02, v.o.z, 0., 1.25); veilleuse(&mut a, k); self.sources.push(Lampion { x: v.o.x, y: 0.75, z: v.o.z + 0.3, c: teinte(VEILLEUSES[k]), k: 1.15 }); }
        a.poser(0., 0., 0., 0., 1.); for t in &p.tapis { self.pose(m, &format!("mod.{}", t.forme), V(t.o.x, 0.024, t.o.z), V(t.o.l, 1., t.o.p), 0.); } for s in self.sources.clone() { self.lueur(m, s.c, 0.15 * s.k, (s.x, s.z), 6. * sqrt(s.k), 0.05); }
        // panier, couche du chien, cartons
        if bocal.is_none() { let q = p.panier.c(); let n = self.objet(m, "panier", self.nuit); m[n].p = V(q.0, 0., q.1); self.panier = Some(n); self.ombre(m, q, 2., 2., 0.036); self.appel = Some(self.lueur(m, teinte("#ffd257"), 0., q, 4.6, 0.06).1); }
        let c = p.chien.o.c(); a.poser(c.0, 0., c.1, p.chien.a, 1.); petit(&mut a, "couche"); a.poser(0., 0., 0., 0., 1.); self.ombre(m, c, 2.9, 2.6, 0.036);
        for c in &p.cartons { let n = self.objet(m, "carton", self.nuit); m[n].p = V(c.o.x, 0., c.o.z); m[n].r = V(0., c.a, 0.); self.ombre(m, c.o.c(), 1.6, 1.6, 0.036); self.cartons.push(n); }
        for l in &p.lattes { let n = self.objet(m, if l.v { "latte-v" } else { "latte" }, self.nuit); m[n].p = V(l.o.x, 0., l.o.z); self.ombre(m, l.o.c(), l.o.l * 1.25, l.o.p * 1.25, 0.034); self.lattes.push(n); }
        for j in &p.jouets { let g = m.groupe(Some(self.nuit)); let n = self.objet(m, j.genre, g); if j.genre == "balle" { m[n].p.1 = 0.2; for e in m[n].enfants.clone() { m[e].p.1 = -0.2; } } let c = &mut m[g]; c.p = V(j.x, 0.02, j.z); c.r = V(0., j.a, 0.); c.taille(if j.genre == "xylo" { 1.1 } else { 1.3 }); let ombre = self.ombre(m, (j.x, j.z), 0.85, 0.85, 0.055); self.jouets.push(Jouet { g, o: n, ombre }); }
        for q in &p.biscuits { let g = m.groupe(Some(self.nuit)); m[g].p = V(q.0, 0.03, q.1); let t = self.objet(m, "assiette", g); m[t].taille(1.05); let k = self.objet(m, "biscuit", g); m[k].taille(1.7); let (lueur, mat) = self.lueur(m, teinte("#ffb84d"), 0.75, *q, 2.3, 0.065); self.biscuits.push(Biscuit { g, k, lueur, mat }); }
        if let Some((q, e)) = bocal { let g = self.objet(m, "bocal", self.nuit); m[g].p = V(q.0, 0., q.1); m[g].taille(e); for i in 0..15 { let i = i as f64; let k = self.objet(m, "biscuit", g); let c = &mut m[k]; c.taille(1.05); c.p = V(cos(i * 2.2) * 0.17, 0.1 + i * 0.052, sin(i * 2.2) * 0.17); c.r = V(d.entre(-0.5, 0.5), d.entre(0., 6.), d.entre(-0.5, 0.5)); } m.donner(self.verre, g); m[self.verre].vu = true; }
        self.jardin(m, p, &mut b, d); a.mat = a.mat.peindre(|c, q| { let k = 0.62 + 0.38 * doux(0., 0.75, q.1); *c = [c[0] * k, c[1] * k, c[2] * (k * 0.85 + 0.15)]; });
        for (n, v) in self.fixes.into_iter().zip([a.mat, a.lum, b.mat, b.lum]) { v.verser(m.forme_de(n)); }
    }
    /// murs bas : on voit toute la maison d'en haut. Puis les portes
    fn cloisons(&self, p: &Plan, a: &mut Maquette) {
        for w in &p.murs { let nord = w.ext == Bord::Nord; let h = if nord { 2.8 } else if w.ext == Bord::Sud { 0.5 } else { 0.95 }; let (x, z, l, q) = (w.o.x, w.o.z, w.o.l, w.o.p); let v = |a: f64, b: f64| if w.v { a } else { b };
            a.boite(l + v(0., MUR), h, q + v(MUR, 0.), x, -0.1, z - if nord { 0.02 } else { 0. }, "#fff3e4", o().r(0.04)); if nord { continue; } a.boite(l + v(0.08, MUR + 0.06), 0.07, q + v(MUR + 0.06, 0.08), x, h - 0.12, z, "#ffffff", o().r(0.03));
            for r in &p.pieces { let s = v(r.x - x, r.z - z).signum(); if v((r.x - x).abs() - LP / 2., (r.z - z).abs() - PP / 2.).abs() > 0.1 { continue; } let (c, d, pc, pd) = (v(z, x), v(q, l) / 2., v(r.z, r.x), v(PP, LP) / 2.); let (i, j) = ((c - d).max(pc - pd), (c + d).min(pc + pd)); if j - i < 0.1 { continue; } let (t, k) = (j - i - 0.02, (i + j) / 2.); let [_, _, fond, _, bas] = ton(r); for (y, e, c) in [(0., 0.3, bas), (0.3, h - 0.42, fond)] { if e > 0.02 { if w.v { a.boite(0.04, e, t, x + s * MUR / 2., y, k, c, o().r(0.008)); } else { a.boite(t, e, 0.04, k, y, z + s * MUR / 2., c, o().r(0.008)); } } } }
        }
        for d in &p.portes { let v = |a: f64, b: f64| if d.v { a } else { b }; for s in [-1., 1.] { let (x, z) = (d.o.x + v(0., s * 1.15), d.o.z + v(s * 1.15, 0.)); a.boite(0.36, 1.1, 0.36, x, 0., z, "#ffd8a8", o().r(0.05).n(2)); a.boule(0.13, x, 1.18, z, "#ffb02e", o().n(14)); } a.boite(v(MUR + 0.1, 2.2), 0.03, v(2.2, MUR + 0.1), d.o.x, 0., d.o.z, "#ffd8a8", o().r(0.01)); }
    }
    /// clôture blanche, massifs, allée de pierres, champignons qui luisent, arbres ronds derrière, herbe et lucioles
    fn jardin(&mut self, m: &mut Monde, p: &Plan, b: &mut Maquette, d: &mut Hasard) {
        const E: f64 = 3.1; const C: &str = "#e9e6ff"; const L: &str = "#cfcaf2"; let (x0, x1, z0, z1) = (-E, p.l + E, -E, p.p + E); let dehors = |x: f64, z: f64, d: f64| x < -d || x > p.l + d || z < -d || z > p.p + d; let porte = p.l * 0.5;
        for (ax, az, bx, bz) in [(x0, z0, x1, z0), (x0, z1, x1, z1), (x0, z0, x0, z1), (x1, z0, x1, z1)] {
            let l = hypot(bx - ax, bz - az); let n = (l / 0.42).round() as usize; let v = ax == bx; let devant = az == z1 && !v; for i in 0..=n { let t = i as f64 / n as f64; let (x, z) = (ax + (bx - ax) * t, az + (bz - az) * t); if devant && (x - porte).abs() < 0.75 { continue; } b.boite(if v { 0.06 } else { 0.2 }, 0.72, if v { 0.2 } else { 0.06 }, x, -0.12, z, C, o().r(0.025)); b.volume(Volume::cone(0.14, 0.16, 4, 1, false), x, 0.67, z, C, o().ry(PI / 4.).sx(if v { 0.4 } else { 1. }).sz(if v { 1. } else { 0.4 })); }
            for y in [0.12, 0.42] { if v { b.boite(0.05, 0.08, l, ax, y, (az + bz) / 2., L, o().r(0.02)); } else if devant { for (q, r) in [(ax, porte - 0.8), (porte + 0.8, bx)] { b.boite(r - q, 0.08, 0.05, (q + r) / 2., y, az, L, o().r(0.02)); } } else { b.boite(l, 0.08, 0.05, (ax + bx) / 2., y, az, L, o().r(0.02)); } }
        }
        for i in 0..9 { let t = i as f64; b.cyl(0.34, 0.31, 0.07, porte + sin(t * 1.7) * 0.2, -0.13, p.p + 0.65 + t * 0.68, ["#8f93c4", "#a5a4d6", "#7f86b8"][i % 3], o().n(9).sx(d.entre(0.9, 1.25)).ry(t)); }
        // massifs fleuris contre la maison et la clôture
        let mut massif = |d: &mut Hasard, x: f64, z: f64, e: f64| { let c = d.pris(&["#1f7f78", "#2c9474", "#2a6f96"]); let f = d.pris(&[["#ff8fc0", "#ffd0e4"], ["#ffd257", "#fff0b0"], ["#ffffff", "#cfd6ff"], ["#ff8a6b", "#ffc9a8"]]); for _ in 0..4 { let r = d.entre(0.24, 0.4) * e; let (u, w) = (d.entre(-0.42, 0.42), d.entre(-0.2, 0.2)); b.boule(r, x + u * e, 0.08, z + w * e, c, o().n(18).sy(0.85).deg("#5fd0a0")); } for _ in 0..9 { let (a, r) = (d.entre(0., 6.3), d.entre(0.1, 0.5) * e); let (u, w, y) = (x + cos(a) * r, z + sin(a) * r * 0.6, d.entre(0.3, 0.46) * e); for q in 0..5 { let q = q as f64 * 1.257; b.boule(0.034, u + cos(q) * 0.04, y, w + sin(q) * 0.04, f[0], o().n(6).sy(0.5)); } b.boule(0.026, u, y + 0.015, w, f[1], o().n(6)); } };
        let mut x = 0.8; while x < p.l { if (x - porte).abs() > 1. { let e = d.entre(0.8, 1.05); massif(d, x, p.p + 0.62, e); } x += d.entre(1.7, 2.6); } let mut z = 1.; while z < p.p { massif(d, -0.75, z, 1.); massif(d, p.l + 0.75, z, 1.); z += d.entre(2., 3.2); }
        for i in 0..if self.leger { 8 } else { 16 } { let s = i % 3; let x = match s { 0 => x0 + 0.5, 1 => x1 - 0.5, _ => d.entre(x0, x1) }; let z = if s == 2 { z1 - 0.5 } else { d.entre(0., z1 - 1.) }; massif(d, x, z, 0.8); }
        for i in 0..7 { let (x, z) = loop { let (x, z) = (d.entre(x0 + 0.5, x1 - 0.5), d.entre(0.5, z1 - 0.5)); if dehors(x, z, 0.7) && (x - porte).abs() >= 0.8 { break (x, z); } }; let c = ["#7fe3ff", "#ff9fd0", "#c9a6ff"][i % 3]; for (dx, dz, e) in [(0., 0., 1.), (0.2, 0.1, 0.6), (-0.13, 0.16, 0.45)] { b.cyl(0.045 * e, 0.035 * e, 0.2 * e, x + dx, -0.12, z + dz, "#f4ecff", o().n(8)); b.volume(Volume::calotte(0.13 * e, 16, 8, PI / 2.), x + dx, -0.12 + 0.18 * e, z + dz, c, o().lum(1.25).sy(0.85)); } self.lueur(m, teinte(c), 0.3, (x, z), 2.6, -0.09); }
        for i in 0..if self.leger { 14 } else { 26 } { let s = i % 4; let x = match s { 0 => x0 - d.entre(1., 5.), 1 => x1 + d.entre(1., 5.), _ => d.entre(x0 - 4., x1 + 4.) }; let z = if s < 2 { d.entre(-6., z1) } else { z0 - d.entre(0.9, 5.) }; let t = d.entre(1.2, 2.4); b.cyl(0.17, 0.11, t + 0.3, x, -0.12, z, "#5a3f7a", o().n(9)); for k in 0..5 { let u = k as f64; b.boule(d.entre(0.6, 0.95), x + cos(u * 1.4) * 0.45, t + (k % 3) as f64 * 0.38, z + sin(u * 1.4) * 0.4, ["#1f7f88", "#2c9474", "#3a68b8"][i % 3], o().n(if self.leger { 14 } else { 22 }).deg("#6fd6b0")); } }
        let h = m.maille(self.touffes); for i in 0..h.combien() { let (x, z) = loop { let (x, z) = (d.entre(x0 - 3., x1 + 3.), d.entre(z0 - 2., z1 + 3.)); if dehors(x, z, 0.3) && !(z > p.p && (x - porte).abs() < 0.5) { break (x, z); } }; let (r, k) = (d.entre(0., 6.3), d.entre(0.7, 1.35)); h.poser(i, &composer(V(x, -0.12, z), euler(V(0., r, 0.), *b"XYZ"), V(k, k, k))); h.teindre(i, teinte(["#2f9484", "#3aa88a", "#2a8496", "#58bf96"][i % 4])); } m.forme_de(self.touffes).sphere = None;
        for (i, q) in m.forme_de(self.lucio).sommets("position").chunks_exact_mut(3).enumerate() { let s = i % 4; let t = d.entre(0.8, 5.); q.copy_from_slice(&[match s { 0 => -t, 1 => p.l + t, _ => d.entre(-4., p.l + 4.) }, d.entre(0.4, 1.3), match s { 2 => -t - 1., 3 => p.p + t, _ => d.entre(-2., p.p + 3.) }].map(|v| v as f32)); }
    }
}
/// l'accueil : la cuisine, la lune, et le bocal tant convoité
pub const BOCAL: (P2, f64) = ((5.45, 3.85), 0.82);
pub fn vitrine() -> Plan {
    let mut p = nuit(1, 1); let f = |genre, x: f64, z: f64, w: f64, d: f64, h: f64| Meuble { o: zone(x, z, w, d), genre, rot: 0., h, entier: 0., piece: 0, w, d }; let mur = |x, z, l, p, v, ext| Mur { o: zone(x, z, l, p), v, ext };
    (p.n, p.graine, p.l, p.p, p.c, p.q) = (0, 1, LP, PP, 1, 1); p.pieces = vec![Piece { c: 0, r: 0, genre: 0, x: 5., z: 4., ton: 0 }]; p.murs = vec![mur(5., 0., LP, MUR, false, Bord::Nord), mur(0., 4., MUR, PP, true, Bord::Cote), mur(10., 4., MUR, PP, true, Bord::Cote)]; p.meubles = vec![f("comptoir", 2.5, 0.68, 3.4, 0.95, 0.95), f("four", 7.6, 0.68, 1.2, 0.95, 1.), f("frigo", 8.95, 0.68, 1.15, 0.95, 1.75), f("plante", 0.75, 1., 0.85, 0.85, 1.3)];
    p.portes.clear(); p.tapis.clear(); p.lattes.clear(); p.cartons.clear(); p.biscuits.clear(); p.robots.clear(); p.perroquets.clear(); p.solides.clear(); p.opaques.clear(); p.jouets = vec![crate::nuits::Jouet { x: 3.35, z: 3.9, genre: "canard", a: 0.6 }]; p.veilleuses = vec![Veilleuse { o: zone(4.6, 0.5, 0., 0.), piece: 0 }]; p.chien = Chien { o: zone(6.85, 1.95, 0., 0.), piece: 0, a: -0.05 }; p
}
#[cfg(test)] mod essais { use super::*;
    #[test] fn les_peintures_vont_vite() { let mut d = Hasard::nouveau(3); for g in 0..6 { let p = Piece { c: 0, r: 0, genre: g, x: 0., z: 0., ton: 0 }; let t = std::time::Instant::now(); let s = peindre_sol(&p, 104., &mut d); let u = t.elapsed(); let m = peindre_mur(&p, &mut d); println!("{} : sol {:?}, mur {:?}", GENRES[g].nom, u, t.elapsed() - u); if let Ok(q) = std::env::var("PEINTURES") { for (n, s) in [("sol", s), ("mur", m)] { let Points::Octets { l, h, o, .. } = s else { panic!() }; let mut f = format!("P6 {l} {h} 255\n").into_bytes(); f.extend(o.chunks(4).flat_map(|c| [c[0], c[1], c[2]])); std::fs::write(format!("{q}/{n}{g}.ppm"), f).unwrap(); } } } }
}
