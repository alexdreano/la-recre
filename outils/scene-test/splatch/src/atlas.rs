//! La peinture. Toutes les formes d'un monde sont dépliées dans une seule grande image ; une tache s'y dessine d'après la position, dans le monde, de chaque point : mille lancers ne coûtent pas plus cher qu'un seul.
//! Seuls les triangles proches de la tache sont envoyés au pinceau du socle, un exemplaire chacun.
use crate::monde::{diriger, echelle}; use vivant::*; use wgpu::{BlendComponent as C, BlendFactor as B, BlendOperation as O, BlendState, TextureFormat};
/// largeur du bourrelet de peinture, en unités du monde ; débord de chaque triangle, en points, pour qu'aucune couture ne se voie
const ATLAS: u32 = 2048; const BORD: f64 = 0.1; const DEBORD: f64 = 1.5; const PAR: usize = 10;
/// un triangle un peu agrandi, dans le repère de sa forme
struct Tri { p: [V; 3], n: [V; 3], uv: [[f32; 2]; 3], c: V, r: f64 }
struct Forme { n: N, mince: bool, tris: Vec<Tri>, sphere: (V, f64) }
pub enum Jet { /// centre, normale, rayon
    Tache(V, V, f64), /// un bout de coulure, de a vers b, d'un rayon, sur une seule forme
    Trait(V, V, f64, N) }
#[derive(Default)] pub struct Atlas { formes: Vec<Forme>, attente: Vec<(Jet, [f64; 3])>, tris: Vec<f32>, vider: bool, pinceau: Option<Pinceau>, image: Option<wgpu::Texture>, pub atlas: usize, pub motif: usize }
fn agrandir(p: [V; 3], n: [V; 3], uv: [[f64; 2]; 3]) -> Tri {
    let t = ATLAS as f64; let q = uv.map(|a| [a[0] * t, a[1] * t]); let d = |a: [f64; 2], b: [f64; 2]| libm::hypot(b[0] - a[0], b[1] - a[1]); let aire = ((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1])).abs();
    let h: [f64; 3] = std::array::from_fn(|i| DEBORD / (aire / d(q[(i + 1) % 3], q[(i + 2) % 3]).max(1e-6)).max(1e-4)); // part de la hauteur opposée à chaque coin
    // chaque côté recule de DEBORD : le coin i va loin des deux autres ; un coin très pointu est retenu
    let poids: [[f64; 3]; 3] = std::array::from_fn(|i| { let mut w: [f64; 3] = std::array::from_fn(|j| if i == j { h[(i + 1) % 3] + h[(i + 2) % 3] } else { -h[j] }); let l = libm::hypot((0..3).map(|j| w[j] * q[j][0]).sum(), (0..3).map(|j| w[j] * q[j][1]).sum()); let k = (DEBORD * 2.5 / l.max(1e-9)).min(1.); for (j, w) in w.iter_mut().enumerate() { *w = *w * k + (i == j) as i32 as f64; } w });
    let melange = |v: [V; 3], w: [f64; 3]| v[0] * w[0] + v[1] * w[1] + v[2] * w[2]; let p = poids.map(|w| melange(p, w)); let n = poids.map(|w| melange(n, w).unit()); let c = (p[0] + p[1] + p[2]) * (1. / 3.);
    Tri { p, n, uv: poids.map(|w| std::array::from_fn(|k| (0..3).map(|j| w[j] * uv[j][k]).sum::<f64>() as f32)), c, r: p.iter().map(|x| (*x - c).long()).fold(0., f64::max) }
}
impl Atlas {
    pub fn neuf(m: &Monde) -> Atlas { Atlas { atlas: m.textures["atlas"][0], motif: m.textures["motif"][0], vider: true, ..Default::default() } }
    /// les formes d'un monde neuf ; tout redevient blanc
    pub fn charger(&mut self, m: &mut Monde, l: Vec<(N, bool)>) {
        self.attente.clear(); self.tris.clear(); self.vider = true; self.formes = l.into_iter().map(|(n, mince)| { let f = m.forme_de(n); let (p, no, u) = (&f.attributs["position"].v, &f.attributs["normal"].v, &f.attributs["uv"].v); let v3 = |l: &[f32], i: u32| { let i = i as usize * 3; V(l[i] as f64, l[i + 1] as f64, l[i + 2] as f64) }; let tris = f.indices.chunks_exact(3).map(|t| { let k = |j: usize| t[j]; agrandir([0, 1, 2].map(|j| v3(p, k(j))), [0, 1, 2].map(|j| v3(no, k(j))), [0, 1, 2].map(|j| { let i = k(j) as usize * 2; [u[i] as f64, u[i + 1] as f64] })) }).collect(); f.sphere.is_none().then(|| f.mesurer()); let sphere = f.sphere.unwrap_or((V(0., 0., 0.), 1e3)); Forme { n, mince, tris, sphere } }).collect();
    }
    pub fn poser(&mut self, j: Jet, c: [f64; 3]) { self.attente.push((j, c)); }
    /// cherche ce que touche chaque jet, là où les formes sont maintenant
    pub fn avancer(&mut self, m: &Monde, de: &mut De) {
        for (j, c) in std::mem::take(&mut self.attente) {
            let (a, b, large, seule) = match j { Jet::Tache(p, n, r) => ([p.0, p.1, p.2, r], [n.0, n.1, n.2, de.un() * 6.283], r * 1.6, None), Jet::Trait(p, q, r, n) => { let d = q - p; ([p.0, p.1, p.2, r], [d.0, d.1, d.2, -9.], r + BORD + d.long(), Some(n)) } }; let motif = (de.un() * 8.).floor(); let o = V(a[0], a[1], a[2]);
            for f in &self.formes { if seule.is_some_and(|n| n != f.n) { continue; } let w = m[f.n].monde; let e = echelle(&w); if (point(&w, f.sphere.0) - o).long() > f.sphere.1 * e + large { continue; } let l = point(&inverse(&w), o); let r = large / e * 1.05;
                for t in &f.tris { if (t.c - l).long() > t.r + r { continue; } for k in 0..3 { let p = point(&w, t.p[k]); self.tris.extend([p.0 as f32, p.1 as f32, p.2 as f32, t.uv[k][0]]); } for k in 0..3 { let n = diriger(&w, t.n[k]); self.tris.extend([n.0 as f32, n.1 as f32, n.2 as f32, t.uv[k][1]]); } self.tris.extend(a.iter().chain(&b).chain(&c).map(|v| *v as f32)); self.tris.extend([motif as f32, if f.mince { 2. } else { 0. }, 0., 0., 0.]); } }
        }
    }
    #[cfg(test)] pub fn tris_vides(&mut self) { self.tris.clear(); }
    /// triangles qui attendent d'être peints
    pub fn attend(&self) -> usize { self.tris.len() / PAR / 4 }
    pub fn peindre(&mut self, t: &mut Toile, m: &Monde) {
        if !self.vider && self.tris.is_empty() { return; } let p = self.pinceau.get_or_insert_with(|| Pinceau::nouveau(t, TEXTE)); let image = self.image.get_or_insert_with(|| { let i = p.image(ATLAS, ATLAS, TextureFormat::Rgba8Unorm, false); t.confier(m, self.atlas, i.clone()); i }); if std::mem::take(&mut self.vider) { p.vider(image, [1., 1., 1., 0.]); }
        let Some(motif) = t.texture(self.motif) else { return }; let c = |src_factor, dst_factor, operation| C { src_factor, dst_factor, operation }; // la couleur se pose par-dessus ; l'épaisseur garde la plus forte
        let couleur = BlendState { color: c(B::One, B::OneMinusSrcAlpha, O::Add), alpha: c(B::Zero, B::One, O::Add) }; let epaisseur = BlendState { color: c(B::Zero, B::One, O::Add), alpha: c(B::One, B::One, O::Max) };
        for l in self.tris.chunks(PAR * 4 * 16000) { for (points, fondu) in [("couleur", couleur), ("epaisseur", epaisseur)] { p.tracer(&Trace { sommets: "triangle", points, vers: &[image], fondu: Some(fondu), images: &[motif], exemplaires: l, par: PAR, ..Default::default() }); } } p.finir(); self.tris.clear();
    }
}
const TEXTE: &str = "
struct T { @location(0) p0: vec4f, @location(1) p1: vec4f, @location(2) p2: vec4f, @location(3) n0: vec4f, @location(4) n1: vec4f, @location(5) n2: vec4f, @location(6) a: vec4f, @location(7) b: vec4f, @location(8) c: vec4f, @location(9) d: vec4f }
struct S { @builtin(position) o: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) @interpolate(flat) a: vec4f, @location(3) @interpolate(flat) b: vec4f, @location(4) @interpolate(flat) c: vec4f, @location(5) @interpolate(flat) mince: f32 }
@vertex fn triangle(@builtin(vertex_index) i: u32, t: T) -> S { var p = t.p0; var n = t.n0; if (i == 1u) { p = t.p1; n = t.n1; } if (i > 1u) { p = t.p2; n = t.n2; } return S(vec4f(p.w * 2. - 1., 1. - n.w * 2., 0., 1.), p.xyz, n.xyz, t.a, t.b, t.c, t.d.x); }
fn champ(s: S) -> f32 {
  let d = s.p - s.a.xyz; let r = s.a.w; var sd = 0.;
  if (s.b.w < -5.) { sd = r - length(d - s.b.xyz * clamp(dot(d, s.b.xyz) / max(dot(s.b.xyz, s.b.xyz), 1e-6), 0., 1.)); }
  else {
    let n = s.b.xyz; let t = normalize(cross(n, select(vec3f(1., 0., 0.), vec3f(0., 1., 0.), abs(n.y) < .9))); let e = cross(n, t); let l = length(d); var q = vec2f(dot(d, t), dot(d, e)); q *= min(l / max(length(q), 1e-4), 1.4) / r;
    let ec = max(0., abs(dot(d, n)) - .3 * r) * .7; let al = dot(normalize(s.n), n); let ro = .8 * r - l; let c = cos(s.b.w); let i = sin(s.b.w); q = vec2f(c * q.x - i * q.y, i * q.x + c * q.y); if (max(abs(q.x), abs(q.y)) > 1.57) { return 0.; }
    q = q / 3.2 + .5; let k = s.c.w; sd = (lu(t0, (q + vec2f(k % 4., floor(k / 4.))) / vec2f(4., 2.)).r - .5) * .7 * r; sd = mix(ro, sd - ec, smoothstep(.25, .7, abs(al))); sd = min(sd, (al + .15 + s.mince) * .4);
  }
  return clamp(.5 + sd / .2, 0., 1.);
}
@fragment fn couleur(s: S) -> @location(0) vec4f { let w = smoothstep(.26, .32, champ(s)); if (w < .004) { discard; } return vec4f(s.c.rgb * w, w); }
@fragment fn epaisseur(s: S) -> @location(0) vec4f { let h = champ(s); if (h < .004) { discard; } return vec4f(0., 0., 0., h); }
";
#[cfg(test)] mod essais { use super::*;
    #[test] fn un_triangle_agrandi_reste_dans_son_plan() { let z = V(0., 0., 1.); let uv = [[0.1, 0.1], [0.2, 0.1], [0.1, 0.2]]; let t = agrandir([V(0., 0., 0.), V(1., 0., 0.), V(0., 1., 0.)], [z; 3], uv); for k in 0..3 { let (p, q) = (t.p[k], t.uv[k]); assert!((q[0] as f64 - 0.1 - p.0 * 0.1).abs() < 1e-6 && (q[1] as f64 - 0.1 - p.1 * 0.1).abs() < 1e-6 && p.2 == 0.); } assert!(t.uv[0][0] < 0.1 && t.uv[1][0] > 0.2); let plat = agrandir([V(0., 0., 0.), V(1., 0., 0.), V(2., 0., 0.)], [z; 3], [[0.1, 0.1], [0.2, 0.1], [0.3, 0.1]]); assert!(plat.uv.iter().flatten().all(|v| v.is_finite() && (0.09..0.31).contains(v))); }
}
