//! Les objets d'un monde : blancs au départ, chacun s'éveille quand il est assez peint.
use crate::{air::Air, objets}; use vivant::*;
const BLANC: [f64; 3] = [0.92, 0.92, 0.935]; const OMBRE: usize = 1024;
/// un point de contrôle, dans le repère de sa forme
pub struct Point { pub p: V, pub n: V, pub ok: bool }
pub struct Piece { pub n: N, pub pts: Vec<Point> }
pub struct Detail { pub n: N, mats: Vec<Mat>, c: [f64; 3], lueur: f64, pousse: bool }
pub struct Elem { pub sorte: String, pub v: usize, pub corps: N, pub piv: Vec<N>, pub pieces: Vec<Piece>, yeux: Vec<(N, f64, Vec<N>)>, pub details: Vec<Detail>, pub mat: Vec<Mat>, pub libre: Vec<Mat>, /// part des points à couvrir pour l'éveiller
    pub seuil: f64, pub sol: bool, /// une forme fine : la peinture la traverse
    pub mince: bool, pub centre: V, pub rayon: f64, pub angle: f64, pub eveille: bool, pub k: f64, vk: f64, pub t: f64, pub choc: f64, pub vc: f64, pub a: f64, pub r: f64, cligne: f64, pub appel: f64, /// se signale : il reste blanc depuis longtemps
    pub sig: bool, pub bouge: bool, pub coups: Vec<(usize, usize)>, pub fait: usize, pub total: usize, /// rayon et force du lavis d'éveil, force de l'appel
    pub front: f64, pub lueur: f64 }
fn nb(v: &serde_json::Value) -> f64 { v.as_f64().unwrap_or(0.) } fn trois(v: &serde_json::Value) -> [f64; 3] { std::array::from_fn(|k| nb(&v[k])) }
/// une direction, dans le monde
pub fn diriger(m: &M, v: V) -> V { V(m[0] * v.0 + m[4] * v.1 + m[8] * v.2, m[1] * v.0 + m[5] * v.1 + m[9] * v.2, m[2] * v.0 + m[6] * v.1 + m[10] * v.2).unit() }
pub fn echelle(m: &M) -> f64 { (0..3).map(|c| V(m[c * 4], m[c * 4 + 1], m[c * 4 + 2]).long()).fold(0., f64::max) }
/// ce qu'il faut pour remettre un monde à neuf
pub struct Neuf(Vec<(N, V, V, V, bool)>);
impl Neuf { pub fn de(m: &Monde, g: N) -> Neuf { Neuf(m.descendants(g).into_iter().skip(1).map(|n| (n, m[n].p, m[n].r, m[n].e, m[n].vu)).collect()) } pub fn remettre(&self, m: &mut Monde) { for (n, p, r, e, vu) in &self.0 { let o = &mut m[*n]; (o.p, o.r, o.e, o.vu) = (*p, *r, *e, *vu); } } }
/// bâtit la liste des objets du monde `i`
pub fn lire(m: &mut Monde, i: usize, de: &mut De) -> Vec<Elem> {
    let d = m.plus["mondes"][i].clone(); let ao = m.textures["ao"][i]; let ombre = match &m.images[ao].points { Points::Octets { o, .. } => o.clone(), _ => panic!("ombres du monde {i} absentes") }; let g = m.n(&format!("mondes.{i}.G")); m.tout_placer(g);
    d["els"].as_array().unwrap().iter().enumerate().map(|(j, x)| {
        let q = format!("mondes.{i}.els.{j}."); let nom = |s: &str| format!("{q}{s}"); let oui = |s: &str| x[s].as_bool().unwrap_or(false); let c = trois(&x["centre"]); let centre = V(c[0], c[1], c[2]);
        let details = m.liste(&nom("details")).into_iter().zip(m.liste_mats(&nom("dmats"))).enumerate().map(|(k, (n, mats))| { let d = &x["details"][k]; Detail { n, mats, c: trois(&d["c"]), lueur: nb(&d["lueur"]), pousse: d["pousse"].as_bool().unwrap_or(false) } }).collect();
        let yeux = m.liste(&nom("yeux")).into_iter().enumerate().map(|(k, n)| (n, nb(&x["yeux"][k]), m[n].enfants.clone())).collect(); let pieces: Vec<Piece> = m.liste(&nom("meshes")).into_iter().map(|n| Piece { n, pts: points(m, n, &ombre, de) }).collect();
        let e = Elem { sorte: x["type"].as_str().unwrap_or("").into(), v: nb(&x["v"]) as usize, corps: m.n(&nom("corps")), piv: m.liste(&nom("pivots")), yeux, details, mat: m.mats(&nom("mat")), libre: m.liste_mats(&nom("libre")).concat(), seuil: nb(&x["seuil"]), sol: oui("sol"), mince: oui("mince"), centre, rayon: nb(&x["rayon"]), angle: libm::atan2(centre.0, centre.2), eveille: false, k: 0., vk: 0., t: 0., choc: 0., vc: 0., a: de.un() * 6., r: 0., cligne: 1., appel: 0., sig: false, bouge: false, coups: vec![], fait: 0, total: pieces.iter().map(|p| p.pts.len()).sum(), pieces, front: -9., lueur: 0. };
        for a in e.mat.clone() { m.regler(a, "uFR", &[-9.]); m.regler(a, "uAppel", &[0.]); m.regler(a, "emissive", &[0.; 3]); } for a in e.libre.clone() { m.regler(a, "opacity", &[0.]); } e.habiller(m); e
    }).collect()
}
/// des points répartis selon la surface ; ceux que rien n'éclaire sont cachés, on ne les compte pas
fn points(m: &mut Monde, n: N, ombre: &[u8], de: &mut De) -> Vec<Point> {
    let e = { let w = &m[n].monde; V(w[0], w[1], w[2]).long() }; let f = m.forme_de(n); let (p, no, u, ix) = (&f.attributs["position"].v, &f.attributs["normal"].v, &f.attributs["uv"].v, &f.indices); let s3 = |l: &[f32], i: u32| { let i = i as usize * 3; V(l[i] as f64, l[i + 1] as f64, l[i + 2] as f64) }; let mut s = 0.; let cum: Vec<f64> = ix.chunks_exact(3).map(|t| { let a = s3(p, t[0]); s += (s3(p, t[1]) - a).croix(s3(p, t[2]) - a).long() / 2.; s }).collect();
    let nb = (s * e * e * 7.).round().clamp(14., 420.) as usize; let mut t = 0; let mut l = vec![];
    for i in 0..nb { let w = (i as f64 + 0.5) / nb as f64 * s; while t + 1 < cum.len() && cum[t] < w { t += 1; } let (mut r, mut q) = (de.un(), de.un()); if r + q > 1. { r = 1. - r; q = 1. - q; } let k = &ix[t * 3..t * 3 + 3]; let mix = |l: &[f32]| s3(l, k[0]) * (1. - r - q) + s3(l, k[1]) * r + s3(l, k[2]) * q; let uv = |c: usize| { let g = |j: usize| u[k[j] as usize * 2 + c] as f64; ((g(0) * (1. - r - q) + g(1) * r + g(2) * q) * OMBRE as f64) as usize }; let o = (uv(1).min(OMBRE - 1) * OMBRE + uv(0).min(OMBRE - 1)) * 4; if ombre[o] < 46 { continue; } l.push(Point { p: mix(p), n: mix(no).unit(), ok: false }); } l
}
impl Elem {
    /// yeux et petites pièces, selon l'éveil
    pub fn habiller(&self, m: &mut Monde) {
        let k = b01(self.k); for (n, r, reflets) in &self.yeux { m[*n].e = V(*r, r * mel(0.16, 1., k) * self.cligne, r * 0.6); for x in reflets { m[*x].vu = k > 0.5; } }
        for d in &self.details { let c = melc(BLANC, d.c, k); for a in &d.mats { m.regler(*a, "diffuse", &c); if d.lueur > 0. { m.regler(*a, "emissive", &fois(d.c, k * d.lueur)); } } if d.pousse { m[d.n].vu = self.k > 0.02; m[d.n].taille(self.k.max(0.01)); } }
    }
    pub fn avancer(&mut self, m: &mut Monde, dt: f64, air: &mut Air, de: &mut De) {
        self.vc += (-self.choc * 210. - self.vc * 11.) * dt; self.choc += self.vc * dt; // rebond d'un coup reçu
        if self.eveille { self.t += dt; self.vk += ((1. - self.k) * 60. - self.vk * 7.) * dt; self.k += self.vk * dt; self.cligne = if (self.t + self.a) % 4.1 < 0.14 { 0.15 } else { 1. }; if self.t < 2.5 || !self.yeux.is_empty() { self.habiller(m); } }
        if self.eveille || self.choc.abs() > 0.001 || self.bouge { objets::animer(self, m, dt, air, de); self.bouge = self.choc.abs() > 0.001; }
        let c = self.choc + self.appel; m[self.corps].e = V(1. + c * 0.5, 1. - c, 1. + c * 0.5);
    }
    pub fn vif(&self) -> bool { self.eveille || self.bouge || self.appel > 0.002 }
}
