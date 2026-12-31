//! Bouffées, étoiles, copeaux et miettes : deux réserves, réutilisées sans fin.
use libm::{cos, exp, sin}; use std::f64::consts::PI; use vivant::*;
#[derive(Clone, Copy, Default)] struct Point { reste: f64, duree: f64, p: V3, v: V3, g: f64, frein: f64, t: f64, etoile: bool, a: f64, va: f64, o: f64, gros: f64, c: [f64; 3] } type V3 = [f64; 3];
#[derive(Clone, Copy, Default)] struct Miette { reste: f64, p: V3, v: V3, r: f64, vr: f64, s: f64, tofu: bool }
pub struct Effets { points: N, l: Vec<Point>, i: usize, miettes: N, m: Vec<Miette>, j: usize, leger: bool, de: De }
const BOIS: [&str; 3] = ["#e8a860", "#c98242", "#f3c78a"]; const TOFU: [&str; 3] = ["#fff3dc", "#fffaf0", "#ffe9cc"];
impl Effets {
    pub fn nouveaux(m: &mut Monde, leger: bool) -> Effets { let (points, miettes) = (m.n("eclats"), m.n("mie")); let n = m.forme_de(points).attributs["position"].v.len() / 3; let k = m.maille(miettes).combien(); Effets { points, l: vec![Point::default(); n], i: 0, miettes, m: vec![Miette::default(); k], j: 0, leger, de: De::nouveau(77) } }
    fn un(&mut self, p: Point) { self.l[self.i] = Point { duree: p.reste, a: self.de.entre(0., 6.), ..p }; self.i = (self.i + 1) % self.l.len(); }
    /// petite bouffée ronde, au sol ou aux oreilles du cuisinier
    pub fn bouffee(&mut self, V(x, y, z): V, n: usize, k: f64, c: &str) { for _ in 0..n { let d = &mut self.de; let a = d.entre(0., 2. * PI); let p = Point { p: [x + cos(a) * 0.15 * k, y + d.entre(0., 0.1), z + d.entre(-0.1, 0.1)], v: [cos(a) * d.entre(0.6, 2.) * k, d.entre(0.3, 1.5) * k, sin(a) * d.entre(0.2, 0.9) * k], reste: d.entre(0.35, 0.7), t: d.entre(0.3, 0.6) * k, gros: 0.7 * k, c: teinte(c), o: 0.55, frein: 2.6, ..Default::default() }; self.un(p); } }
    pub fn etoiles(&mut self, V(x, y, z): V, n: usize, c: &[&str], force: f64) { for i in 0..n { let d = &mut self.de; let a = i as f64 / n as f64 * 2. * PI + d.entre(-0.2, 0.2); let v = d.entre(2., 4.2) * force; let p = Point { p: [x, y, z], v: [cos(a) * v, sin(a).abs() * v + 1.4, d.entre(-0.6, 0.6)], g: 5., reste: d.entre(0.5, 0.95), t: d.entre(0.22, 0.42), etoile: true, va: d.entre(-8., 8.), c: teinte(c[i % c.len()]), frein: 1.6, o: 1., ..Default::default() }; self.un(p); } }
    /// copeaux de bois ou miettes de tofu
    pub fn gerbe(&mut self, m: &mut Monde, V(x, y, z): V, n: usize, tofu: bool, force: f64) { let n = if self.leger { (n * 3).div_ceil(5) } else { n }; for i in 0..n { self.j = (self.j + 1) % self.m.len(); let d = &mut self.de; self.m[self.j] = Miette { p: [x + d.entre(-0.1, 0.1), y, z], v: [d.entre(-3., 3.) * force, d.entre(2., 7.) * force, d.entre(-1., 4.) * force], r: d.entre(0., 6.), vr: d.entre(-12., 12.), reste: d.entre(0.5, 1.), s: d.entre(0.6, 1.25), tofu }; m.maille(self.miettes).teindre(self.j, teinte(if tofu { TOFU } else { BOIS }[i % 3])); } }
    pub fn vivre(&mut self, m: &mut Monde, dt: f64) {
        let f = m.forme_de(self.points); let (mut p, mut c, mut s) = (Vec::with_capacity(self.l.len() * 3), Vec::with_capacity(self.l.len() * 4), Vec::with_capacity(self.l.len() * 3));
        for o in &mut self.l { if o.reste <= 0. { p.extend(o.p.map(|v| v as f32)); c.extend([0f32; 4]); s.extend([0f32; 3]); continue; } o.reste -= dt; let e = exp(-o.frein * dt); o.v = [o.v[0] * e, o.v[1] * e - o.g * dt, o.v[2] * e]; for k in 0..3 { o.p[k] += o.v[k] * dt; } o.a += o.va * dt; o.t += o.gros * dt; let u = (o.reste / o.duree).max(0.); p.extend(o.p.map(|v| v as f32)); c.extend([o.c[0] as f32, o.c[1] as f32, o.c[2] as f32, (o.o * (u * 2.5).min(1.)) as f32]); s.extend([(o.t * if o.etoile { 0.4 + 0.6 * u } else { 1. }) as f32, o.etoile as u8 as f32, o.a as f32]); }
        for (n, v) in [("position", &p), ("teinte", &c), ("forme", &s)] { f.serie(n).copy_from_slice(v); }
        let g = m.maille(self.miettes); for (i, c) in self.m.iter_mut().enumerate() { let mut e = V(0., 0., 0.); if c.reste > 0. { c.reste -= dt; c.v[1] -= 18. * dt; for k in 0..3 { c.p[k] += c.v[k] * dt; } if c.p[1] < 0.05 && c.p[0].abs() < 6.6 && c.p[2] < 6.3 && c.v[1] < 0. { c.p[1] = 0.05; c.v[1] *= -0.35; c.v[0] *= 0.6; c.vr *= 0.6; } c.r += c.vr * dt; let s = (c.reste * 5.).clamp(0., 1.) * c.s; e = if c.tofu { V(s, s * 2., s * 0.7) } else { V(s, s, s) }; } g.poser(i, &composer(V(c.p[0], c.p[1], c.p[2]), euler(V(c.r, c.r * 0.8, 0.), *b"XYZ"), e)); }
    }
    pub fn vider(&mut self) { self.l.fill(Point::default()); self.m.fill(Miette::default()); }
}

/* ── Les coupes laissées dans la planche ── */
const N: u32 = 1024;
const PROGRAMMES: &str = "struct Q { @builtin(position) p: vec4f, @location(0) v: vec2f, @location(1) @interpolate(flat) s: vec4f, @location(2) @interpolate(flat) t: vec2f }
@vertex fn trait_(@builtin(vertex_index) i: u32, @location(0) s: vec4f, @location(1) t: vec4f) -> Q { let d = normalize(s.zw - s.xy + vec2f(1e-5, 0.)); let n = vec2f(-d.y, d.x); let w = t.x * .5 + 2.; let q = mix(s.xy - d * w, s.zw + d * w, f32(i >> 1u)) + n * w * (f32(i & 1u) * 2. - 1.); return Q(vec4f(q.x / 512. - 1., 1. - q.y / 512., 0., 1.), q, s, t.xy); }
@fragment fn bois(e: Q) -> @location(0) vec4f { let d = e.s.zw - e.s.xy; let k = clamp(dot(e.v - e.s.xy, d) / max(dot(d, d), 1e-6), 0., 1.); let r = distance(e.v, e.s.xy + d * k); return vec4f(vec3f(e.t.y), clamp(e.t.x * .5 - r + .5, 0., 1.)); }
@fragment fn efface() -> @location(0) vec4f { return vec4f(0., 0., 0., 48. / 255.); }";
/// peintes sur la carte graphique : chaque nouvelle coupe efface un peu les anciennes
pub struct Planche { image: usize, outils: Option<(Pinceau, wgpu::Texture)>, attente: Vec<[f64; 4]>, neuve: bool }
impl Planche {
    pub fn nouvelle(m: &Monde) -> Planche { Planche { image: m.textures["bois"][0], outils: None, attente: vec![], neuve: true } }
    pub fn neuve(&mut self) { self.neuve = true; self.attente.clear(); } pub fn entailler(&mut self, l: [f64; 4]) { self.attente.push(l); }
    pub fn peindre(&mut self, m: &Monde, t: &mut Toile) {
        use wgpu::BlendFactor as B; if self.attente.is_empty() && !self.neuve { return; } if self.outils.is_none() { let p = Pinceau::nouveau(t, PROGRAMMES); let i = p.image(N, N, wgpu::TextureFormat::Rgba8Unorm, true); t.confier(m, self.image, i.clone()); self.outils = Some((p, i)); }
        let (p, i) = self.outils.as_mut().unwrap(); if std::mem::take(&mut self.neuve) { p.vider(i, [0., 0., 0., 1.]); } let fondu = Some(pinceau::fondre(B::SrcAlpha, B::OneMinusSrcAlpha, B::One, B::OneMinusSrcAlpha));
        for [x0, z0, x1, z1] in self.attente.drain(..) { let n = N as f64; let u = |x: f64| ((x / 13.4 + 0.5) * n) as f32; let v = |z: f64| ((0.5 - (z + 0.2) / 13.2) * n) as f32; let s = [u(x0), v(z0), u(x1), v(z1)]; p.tracer(&Trace { points: "efface", vers: &[i], fondu, ..Default::default() }); let l: Vec<f32> = [[5., 0.4], [2.2, 1.]].iter().flat_map(|c| s.into_iter().chain([c[0], c[1], 0., 0.])).collect(); p.tracer(&Trace { sommets: "trait_", points: "bois", vers: &[i], fondu, exemplaires: &l, par: 2, ..Default::default() }); }
        p.finir(); t.reduire(self.image);
    }
}
