//! Les karts à l'écran : suspension, roues, regard du pilote, écharpe, flammes, fumée.
use crate::{course::*, effets::*, physique::*}; use libm::{floor, hypot, sin}; use std::f64::consts::PI; use vivant::*;
const YXZ: [u8; 3] = *b"YXZ"; const TONS: [&str; 4] = ["#ffffff", "#4ac3ff", "#ffa02e", "#ff5fd0"]; const GRIS: f64 = 0.35;
struct Roue { pivot: N, tourne: N, avant: bool, r: f64, x: f64, z: f64 }
/// les objets d'un kart relevé
struct Corps { g: N, corps: N, pil: N, tete: N, oreilles: Vec<(N, f64, f64)>, bras: Vec<N>, volant: N, feux: Mat, roues: Vec<Roue>, flammes: Vec<N>, mf: Vec<Mat>, pans: Vec<N> }
/// ce qui n'existe qu'à l'écran : ressorts et dernières traces
#[derive(Clone, Copy, Default)] struct Vue { ry: f64, rx: f64, rz: f64, rou: f64, vr: f64, tan: f64, vt: f64, h: f64, vh: f64, dy: f64, v0: f64, figure: f64, trace: [Option<V>; 2] }
pub struct Habit { o: Corps, v: Vue }
/// ce que l'image d'un kart doit savoir de la partie. `feu` : on attend le départ ; `gaz` : le joueur chauffe ses pneus
pub struct Moment<'a> { pub dt: f64, pub t: f64, pub oeil: V, pub feu: bool, pub gaz: bool, pub frein: bool, pub terre: &'a [&'static str; 2] }
impl Habit {
    /// `quoi` : « fins » pour le joueur, « autres » pour ses adversaires
    pub fn nouveau(m: &Monde, quoi: &str, k: usize) -> Habit {
        let n = |a: &str| m.n(&format!("{quoi}.{k}.{a}")); let l = |a: &str| m.liste(&format!("{quoi}.{k}.{a}")); let flammes = l("flammes"); let mut mf: Vec<Mat> = flammes.iter().map(|f| m.mat_de(*f)).collect(); mf.dedup_by_key(|a| a.0);
        let roues = l("pivots").into_iter().zip(l("roues")).map(|(pivot, tourne)| { let p = m[pivot].p; Roue { pivot, tourne, avant: p.2 > 0., r: p.1, x: p.0, z: p.2 } }).collect(); let oreilles = l("oreilles").into_iter().enumerate().map(|(i, n)| (n, m[n].r.2, if i == 0 { -1. } else { 1. })).collect();
        Habit { o: Corps { g: n("g"), corps: n("corps"), pil: n("pil"), tete: n("tete"), oreilles, bras: l("bras"), volant: n("volant"), feux: m.mat_de(n("feux")), roues, flammes, mf, pans: l("pans") }, v: Vue::default() }
    }
    pub fn poser(&mut self, k: &Kart) { let v = &mut self.v; v.ry = k.cap; v.rx = 0.; v.rz = 0.; v.figure = 0.; v.trace = [None; 2]; }
    pub fn tasser(&mut self, v: f64) { self.v.vh -= v; } pub fn pencher(&mut self, v: f64) { self.v.vr += v; }
    pub fn vivre(&mut self, w: &mut Monde, k: &Kart, moi: bool, q: &Moment, fx: &mut Effets) {
        let (o, v) = (&self.o, &mut self.v); let (dt, t) = (q.dt, q.t); let mou = |x: f64| amorti(dt, x); let kk = k.k as f64; let acc = (k.v - v.v0) / dt.max(0.001); v.v0 = k.v; let vit = borne(k.v.abs() / 26., 0., 1.3);
        let mut tour = 0.; if k.toupie > 0. { let u = 1. - k.toupie / 1.15; tour = k.sens * (1. - (1. - u) * (1. - u)) * PI * 4.; } v.figure = if k.figure > 0. { (v.figure.max(1.) + dt / 0.5).min(2.) } else { 0. }; if v.figure > 0. { tour += k.sens * (v.figure - 1.) * PI * 2.; } let figure = k.figure > 0.;
        v.dy += (-k.derive * 0.2 - v.dy) * mou(8.); v.ry += angle(k.cap - v.ry) * mou(30.); v.rx += (-k.pente - v.rx) * mou(15.); v.rz += (-k.devers - v.rz) * mou(15.); let place = V(k.x, k.y + 0.04, k.z); let r = V(v.rx, v.ry + v.dy + tour, v.rz); let e = hypot(k.x - q.oeil.0, k.z - q.oeil.2); { let g = &mut w[o.g]; g.p = place; g.r = r; g.ordre = YXZ; g.vu = moi || (e > 2.3 && e < 330.); }
        // caisse sur ressorts : roulis, tangage, tassement
        let ro = borne(-k.wz * k.v * 0.0042 - k.derive * 0.05, -0.17, 0.17); let ta = borne(-acc * 0.0035, -0.07, 0.09) - if k.turbo > 0. { 0.05 } else { 0. }; let res = |x: &mut f64, u: &mut f64, b: f64, r: f64, am: f64| { *u += ((b - *x) * r - *u * am) * dt; *x += *u * dt; }; res(&mut v.rou, &mut v.vr, ro, 170., 15.); res(&mut v.tan, &mut v.vt, ta, 150., 14.); res(&mut v.h, &mut v.vh, if k.sol { 0. } else { 0.06 }, 260., 17.); v.h = borne(v.h, -0.15, 0.14);
        let trem = if q.feu || k.v.abs() < 1. { 0.006 } else { 0.003 } * sin(t * 62. + kk) + if k.vib { 0.022 } else if k.herbe { 0.03 } else if k.pont { 0.008 } else { 0. } * vit * sin(t * 48. + kk * 2.); w[o.corps].p.1 = v.h + trem; w[o.corps].r = V(v.tan, 0., v.rou);
        for a in &o.roues { w[a.tourne].r.0 += k.v / a.r * dt * if k.toupie > 0. { 0.3 } else { 1. } + if q.feu && !a.avant && (!moi || q.gaz) { dt * 16. } else { 0. }; let p = &mut w[a.pivot]; if a.avant { p.r.1 = -k.braq * 0.5 + k.derive * 0.35; } p.p.1 = a.r - if k.sol { 0. } else { 0.09 } + if k.herbe || k.vib { sin(t * 40. + a.x * 3. + a.z) * 0.025 * vit } else { 0. }; }
        // pilote
        let br = k.braq + k.derive * 0.3; let fete = k.fini > 0.; let joie = sin(t * 7. + kk) * 0.5 + 0.5; w[o.volant].r.2 = br * 1.3; w[o.pil].r.2 = br * 0.13 - v.rou * 0.6; w[o.pil].p.1 = 0.5 + v.h * 0.5; let humeur = if k.toupie > 0. { Humeur::Sonne } else if fete || figure { Humeur::Joie } else if q.feu { Humeur::Effort } else { Humeur::Calme }; if let Some(s) = w.sculpte(o.tete) { s.vivre(dt, humeur, 0., 0., vit * 6.); }
        w[o.tete].r = V(-v.tan * 0.8 + if k.toupie > 0. { sin(t * 20.) * 0.15 } else { 0. }, -br * 0.38 + if q.feu { sin(t * 0.8 + kk * 2.) * 0.12 } else { 0. }, -br * 0.1); for (i, b) in o.bras.iter().enumerate() { let s = if i == 0 { -1. } else { 1. }; let b = &mut w[*b]; b.r.0 = s * br * 0.22 - if fete { 1.5 + joie * 0.4 } else if figure { 1.4 } else { 0. }; b.r.2 = if fete || figure { s * 0.25 } else { 0. }; }
        for (n, r0, s) in &o.oreilles { w[*n].r = V(-vit * 0.28 + sin(t * 15. + s) * 0.04 * vit - v.vh * 0.05, 0., r0 + v.vr * 0.04); } w.regler(o.feux, "emissive", &fois(teinte("#ff1f35"), if (moi && q.frein) || q.feu || k.toupie > 0. { 2.2 } else { GRIS }));
        let pres = moi || e < 45.; if pres { echarpe(w, &o.pans, t + kk, vit * 0.9, -k.braq * 0.5 - k.derive * 0.4); }
        // flammes
        let fl = k.turbo > 0. && k.toupie == 0.; for f in &o.flammes { let f = &mut w[*f]; f.vu = fl; if fl { f.e = V(1.75, 1.75, (0.7 + 0.25 * sin(t * 50. + kk)) * (0.5 + k.turbo).min(1.3)); } } if fl { let c = teinte(if k.force > 1. { "#ff3d0f" } else { "#ff7a14" }); for a in &o.mf { w.regler(*a, "uT", &[t]); w.regler(*a, "uC", &c); } }
        if !pres || dt <= 0. { return; }
        // roues arrière : fumée, étincelles, herbe, traces
        let ici = composer(place, euler(r, YXZ), V(1., 1., 1.)); for (n, s) in [1., -1.].into_iter().enumerate() {
            let a = point(&ici, V(s * 0.84, 0.03, -0.86)); let glisse = k.sol && !k.pont && !k.herbe && (k.derive != 0. || k.toupie > 0.2 || (q.feu && moi && q.gaz) || k.lat.abs() > 5.); let der = &mut v.trace[n]; if glisse { match *der { None => *der = Some(a), Some(b) => { let d = hypot(a.0 - b.0, a.2 - b.2); if d > 0.22 { if d < 3. { fx.trace(b, a, 0.15, 0.5); } *der = Some(a); } } } } else { *der = None; }
            let mut p = |taux: f64, f: &dyn Fn(&mut De) -> Grain| if fx.de.un() < taux * dt { let g = f(&mut fx.de); fx.lancer(a + V(0., 0.1, 0.), g); };
            if glisse { p(38., &|d| Grain { c: teinte("#f1eefb"), s: 0.3, s2: 1.05, v: V(k.vx * 0.25 + d.entre(-1., 1.), d.entre(0.4, 1.3), k.vz * 0.25 + d.entre(-1., 1.)), a: 0.34, d: d.entre(0.35, 0.65), fr: 2., ..GRAIN }); }
            if k.derive != 0. && k.etage > 0 { for _ in 0..2 { p(70., &|d| Grain { c: teinte(TONS[k.etage]), f: 1., s: d.entre(0.25, 0.5), s2: 0.06, v: V(k.vx * 0.55 + d.entre(-3., 3.), d.entre(1.5, 5.), k.vz * 0.55 + d.entre(-3., 3.)), g: 13., d: d.entre(0.25, 0.5), ..GRAIN }); } }
            if k.herbe && k.v.abs() > 3. { p(34., &|d| Grain { c: teinte(q.terre[(d.un() * 2.) as usize % 2]), s: 0.2, s2: 0.28, v: V(k.vx * 0.3 + d.entre(-2., 2.), d.entre(2., 5.), k.vz * 0.3 + d.entre(-2., 2.)), g: 13., d: 0.5, ..GRAIN }); }
            if fl { p(26., &|d| Grain { c: teinte(if k.force > 1. { "#ff7a2f" } else { "#ffd27a" }), f: 1., s: 0.7, s2: 0.15, v: V(k.vx * 0.4, d.entre(0.5, 1.5), k.vz * 0.4), d: 0.35, ..GRAIN }); }
        }
        if k.v.abs() < 8. && fx.de.un() < dt * 7. { fx.lancer(point(&ici, V(0.34, 0.75, -1.7)), Grain { s: 0.1, s2: 0.4, v: V(-sin(k.cap) * 1.2, 0.7, -libm::cos(k.cap) * 1.2), a: 0.3, d: 0.8, fr: 1., ..GRAIN }); }
    }
}
/// les deux pans de l'écharpe. `vent` : de 0 à 1 ; `dev` : courbe sur le côté
fn echarpe(w: &mut Monde, pans: &[N], t: f64, vent: f64, dev: f64) { for (i, n) in pans.iter().enumerate() { let s = if i == 0 { -1. } else { 1. }; let f = w.forme_de(*n); let k = (0.12 + vent).min(1.); for (i, p) in f.sommets("position").chunks_exact_mut(3).enumerate() { let l = floor(i as f64 / 2.) / 10. * 0.62; let u = sin(t * 13. - l * 11. + s) * 0.09 * l * (0.4 + vent * 1.6); p.copy_from_slice(&[(if i % 2 == 1 { 0.07 } else { -0.07 } + u * 0.9 - dev * l * 0.5 + s * l * 0.25) as f32, (-l * (1. - k * 0.86) + u) as f32, (-l * k) as f32]); } f.normales(); } }
/// boîtes, ballons, flaques, boucliers et plots
pub struct Surprises { gb: N, gc: N, boucliers: Vec<N>, plots: N, ballon: N, flaque: N, ballons: Vec<N>, flaques: Vec<N>, la: Vec<(f64, f64)> }
impl Surprises {
    pub fn nouvelles(m: &Monde) -> Surprises { Surprises { gb: m.n("gb"), gc: m.n("gc"), boucliers: m.liste("boucliers"), plots: m.n("plots"), ballon: m.n("ballon"), flaque: m.n("flaque"), ballons: vec![], flaques: vec![], la: vec![] } }
    /// un autre circuit, ou un nouveau départ : les boîtes sont toutes là
    pub fn garnir(&mut self, m: &mut Monde, c: &Course, de: &mut De) { self.la = c.boites.iter().map(|_| (1., de.entre(0., 6.))).collect(); for n in [self.gb, self.gc] { m.maille(n).nombre = c.boites.len(); } m.maille(self.plots).nombre = c.plots.len(); }
    pub fn dessiner(&mut self, m: &mut Monde, c: &Course, dt: f64, t: f64) {
        for (i, (b, (la, a))) in c.boites.iter().zip(&mut self.la).enumerate() { *la += (if b.t > 0. { 0. } else { 1. } - *la) * amorti(dt, 7.); let s = la.max(0.001); let p = V(b.x, b.y + sin(t * 2.2 + *a) * 0.1, b.z); let k = s * (1. + 0.03 * sin(t * 3. + *a)); m.maille(self.gb).poser(i, &composer(p, [0., 0., 0., 1.], V(k, k, k))); let k = s * 0.78; m.maille(self.gc).poser(i, &composer(p, euler(V(0.25, t * 1.4 + *a, 0.), *b"XYZ"), V(k, k, k))); }
        for (i, q) in c.plots.iter().enumerate() { m.maille(self.plots).poser(i, &composer(V(q.p[0], q.p[1], q.p[2]), euler(V(q.a, q.b, 0.), YXZ), V(1.15, 1.15, 1.15))); }
        for (n, k) in self.boucliers.iter().zip(&c.l) { let o = &mut m[*n]; o.vu = k.bulle > 0.; if !o.vu { continue; } o.p = V(k.x, k.y + 0.85, k.z); o.r.1 = t; let p = 1. + 0.03 * sin(t * 8.); o.e = V(p, 2. - p, p); let a = m.mat_de(*n); m.regler(a, "a", &[if k.bulle < 2. { 0.55 + 0.45 * sin(t * 16.) } else { 1. }]); }
        // les copies servent d'une fois sur l'autre
        for (l, modele, n) in [(&mut self.ballons, self.ballon, c.ballons.len()), (&mut self.flaques, self.flaque, c.flaques.len())] { while l.len() < n { let p = m[modele].parent.unwrap(); l.push(m.cloner(modele, p).0); } for (i, x) in l.iter().enumerate() { m[*x].vu = i < n; } }
        for (n, b) in self.ballons.iter().zip(&c.ballons) { let o = &mut m[*n]; o.p = V(b.x, b.y, b.z); o.ordre = YXZ; o.r = V(b.t * 11., c.p.cap(b.i), 0.); } for (n, f) in self.flaques.iter().zip(&c.flaques) { let o = &mut m[*n]; let e = (f.t * 4.).min(1.); o.p = V(f.x, f.y, f.z); o.ordre = YXZ; o.r = V(-f.pente, f.cap, 0.); o.taille(0.01 + e * (1.25 + 0.3 * sin(e * PI))); }
    }
}
