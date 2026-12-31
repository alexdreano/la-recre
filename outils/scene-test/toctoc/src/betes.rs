//! Les animaux : leurs formes et leurs peaux viennent du relevé, leurs gestes sont ici. Treize os ; la tête sculptée du moteur suit celui de la tête, sauf quand l'animal dort : il garde alors ses yeux clos à lui.
use crate::{formes::{PI, melo}, ile::mou, regles::HABITANTS}; use libm::sin; use vivant::{N as Nd, *};
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)] pub enum Geste { #[default] Repos, Marche, Saut, Joie, Dort, Assis, Frappe, Danse, Nage, Mange, Jardine, Glisse, Porte, Salue, Pense } use Geste::*;
#[derive(Clone, Copy)] struct Os { p: V, r: V, e: V }
pub struct Bete { pub g: Nd, poils: Option<Nd>, porte: Option<Nd>, os: R, nc: R, b: [Os; 13], oz: [f64; 2], /// taille de l'espèce, longueur des jambes
    t: f64, j: f64, aile: bool, pub taille: f64, pub hauteur: f64, clin: f64, lid: f64, bo: f64, am: f64, pas: f64, /// il ne regarde pas tous du même côté
    pub ph: f64, n: usize }
/// ce qu'il fait en ce moment
#[derive(Clone, Copy)] pub struct Tenue { pub geste: Geste, pub vit: f64, pub regard: [f64; 2] }
const NUL: V = V(0., 0., 0.); const UNS: V = V(1., 1., 1.); const RIEN: M = [0., 0., 0., 0., 0., 0., 0., 0., 0., 0., 0., 0., 0., 0., 0., 1.];
impl Bete {
    pub fn de(m: &Monde, id: usize, de: &mut De) -> Bete {
        let nom = HABITANTS[id].nom; let a = |s: &str| format!("betes.{nom}.{s}"); let f = &m.plus["betes"][nom]; let x = |v: &serde_json::Value| v.as_f64().unwrap_or(0.); let b = std::array::from_fn(|i| { let p = &f["repos"][i]; Os { p: V(x(&p[0]), x(&p[1]), x(&p[2])), r: NUL, e: UNS } }); let t = x(&f["t"]);
        Bete { g: m.n(&a("g")), poils: m.cherche(&a("poils")), porte: m.cherche(&a("porte")), os: m.partage(&a("os")), nc: m.partage(&a("nc")), b, oz: [x(&f["oz"][0]), x(&f["oz"][1])], t, j: x(&f["j"]), aile: f["aile"].as_bool().unwrap_or(false), taille: t * 0.9, hauteur: x(&f["hauteur"]), clin: de.un() * 3., lid: 0., bo: 0.02, am: 0., pas: de.un() * 6., ph: de.un() * 6., n: 0 }
    }
    /// il revient au repos, comme neuf
    pub fn remettre(&mut self, m: &mut Monde, de: &mut De) { for b in &mut self.b { b.r = NUL; b.e = UNS; } self.b[0].p.1 = 0.; self.clin = de.un() * 3.; self.pas = de.un() * 6.; self.ph = de.un() * 6.; self.am = 0.; self.lid = 0.; self.bo = 0.02; self.poser(m, 0.5, 0., Tenue { geste: Repos, vit: 0., regard: [0.; 2] }, de); }
    /// nombre de couches de poils : moins de loin. Du bout des poils vers la peau
    pub fn couches(&mut self, m: &mut Monde, n: usize) { if n == self.n { return; } self.n = n; let Some(p) = self.poils else { return }; m[p].vu = n > 0; m.mettre(self.nc, &[n.max(1) as f64]); let f = m.forme_de(p); f.nombre = Some(n.max(1)); for (i, v) in f.serie("couche").iter_mut().enumerate() { *v = n.saturating_sub(i) as f32; } }
    pub fn poser(&mut self, m: &mut Monde, dt: f64, t: f64, q: Tenue, de: &mut De) {
        let ge = q.geste; let k = mou(dt, 11.); let tt = t + self.ph; let marche = ge == Marche; if marche { self.pas += dt * (7. + q.vit * 4.2) / self.t.sqrt(); } let p = self.pas; let sp = sin(p); self.am = melo(self.am, marche as u8 as f64, k); let am = self.am; let j = self.j;
        let mut y = sp.abs() * 0.045 * am; let (mut rx, mut rz, mut ry) = (0.06 * am, sp * 0.055 * am, 0.); let (mut tx, mut ty, mut tz) = (q.regard[1], q.regard[0], sin(tt * 0.9) * 0.03); let (mut bg, mut bd) = (0.22 + sin(tt * 1.6) * 0.03, 0.22 + sin(tt * 1.6 + 1.) * 0.03); let mut ax = [-sp * 0.75 * am, sp * 0.75 * am]; let mut jx = [sp * 0.8 * am, -sp * 0.8 * am]; let (mut lid, mut bo) = (0., 0.02); let mut sy = 1. + sin(tt * 2.3) * 0.014; let mut qz = sin(tt * 2.1) * 0.12;
        match ge {
            Joie => { let u = sin(t * 6.5).abs(); y += u * 0.2; bg = 2.35 + sin(t * 14.) * 0.25; bd = bg; bo = 1.25; sy *= melo(0.9, 1.05, u); tz += sin(t * 6.5) * 0.1; qz = sin(t * 15.) * 0.4; jx = [-0.35 * u, 0.35 * u]; }
            Danse => { let u = sin(t * 5.2); y += u.abs() * 0.07; rz += u * 0.13; ry += sin(t * 2.6) * 0.5; bg = 1.3 + u * 0.8; bd = 1.3 - u * 0.8; bo = 1.; tz -= u * 0.14; jx = [u.max(0.) * -0.5, (-u).max(0.) * -0.5]; qz = u * 0.4; }
            Dort => { rx = 0.; tx = 0.32; ty = 0.12; tz = 0.16; lid = 1.; sy = 1. + sin(tt * 1.25) * 0.03; y -= j * 0.55 * self.t * 0.5; jx = [-1.35; 2]; bg = 0.1; bd = 0.1; ax = [-0.35; 2]; qz = 0.3; }
            Assis => { y -= j + 0.015; jx = [-1.4; 2]; ax = [-0.5; 2]; }
            Frappe => { let u = sin(t * 11.).max(0.) * if sin(t * 1.9) > -0.3 { 1. } else { 0. }; ax = [-0.2, -1.75 - u * 0.5]; bd = 0.05; rx = 0.05 + u * 0.04; bo = 0.5; }
            Nage => { y -= 0.24; rx = 0.12; ax = [sin(t * 4.5) * 0.7, sin(t * 4.5 + PI) * 0.7]; jx = [sin(t * 5.) * 0.5, -sin(t * 5.) * 0.5]; bg = 0.7; bd = 0.7; y += sin(tt * 1.7) * 0.02; }
            Mange => { ax = [-1.15 - sin(t * 5.).abs() * 0.25, -1.15 - sin(t * 5. + 1.).abs() * 0.25]; bg = -0.12; bd = -0.12; bo = 0.1 + 0.9 * sin(t * 6.).abs(); tx = 0.12; lid = 0.15; }
            Jardine => { let u = sin(t * 4.6); rx = 0.42 + u * 0.12; ax = [-1.0 - u * 0.5; 2]; bg = -0.05; bd = -0.05; tx = 0.1; }
            Saut => { ax = [-0.4; 2]; bg = 1.7; bd = 1.7; jx = [-0.55, 0.4]; bo = 1.; sy *= 1.05; }
            Glisse => { y -= j; jx = [-1.35; 2]; bg = 2.5; bd = 2.5; bo = 1.3; rx = -0.12; }
            Porte => { bg = 2.75; bd = 2.75; bo = 0.8; jx = [sin(tt * 3.) * 0.25, -sin(tt * 3.) * 0.25]; }
            Salue => { bd = 2.3 + sin(t * 11.) * 0.38; bo = 1.; tz = 0.1; }
            Pense => { bd = 0.; ax = [0., -2.0]; tz = 0.12; tx = -0.12; }
            Repos | Marche => {}
        }
        self.clin -= dt; if self.clin < 0. { self.clin = 1.6 + de.un() * 3.4; } if self.clin < 0.13 { lid = 1.; } self.lid += (lid - self.lid) * mou(dt, 32.); let f = |o: &mut f64, v: f64| *o += (v - *o) * k; f(&mut self.bo, bo); let b = &mut self.b;
        f(&mut b[0].p.1, y); f(&mut b[0].r.0, rx); f(&mut b[0].r.2, rz); f(&mut b[0].r.1, ry); let e = 1. / sy.sqrt(); b[0].e = V(e, sy, e); f(&mut b[1].r.0, tx); f(&mut b[1].r.1, ty.clamp(-1., 1.)); f(&mut b[1].r.2, tz);
        for (i, s, r, a) in [(2, -1., bg, ax[0]), (3, 1., bd, ax[1])] { f(&mut b[i].r.2, s * r); f(&mut b[i].r.0, a * if self.aile { 0.6 } else { 1. }); } f(&mut b[4].r.0, jx[0]); f(&mut b[5].r.0, jx[1]); b[6].r = V(0., qz, 0.); b[7].e.1 = self.lid.max(0.02); let ec = if self.lid > 0.45 { 0.001 } else { 1. }; b[11].e = V(ec, ec, ec); b[10].e = V(1., self.bo, 1.); let eo = if sin(tt * 3.1) > 0.96 { 0.16 } else { 0. }; let sau = b[0].p.1 * 0.8; b[8].r.2 = self.oz[0] + eo + sau; b[9].r.2 = self.oz[1] - eo - sau;
        let ici = |o: &Os| composer(o.p, euler(o.r, *b"XYZ"), o.e); let c = ici(&b[0]); let t1 = mul(&c, &ici(&b[1])); let mut l = [c; 13]; l[1] = t1; for i in 2..13 { l[i] = mul(if i < 7 { &c } else { &t1 }, &ici(&b[i])); } if self.lid < 0.06 { l[7] = RIEN; }
        if let Some(n) = self.porte { let eveil = ge != Dort; m[n].vu = eveil; if eveil { m[n].matrice = Some(t1); for i in [1, 7, 8, 9, 10, 11] { l[i] = RIEN; } if let Some(s) = m.sculpte(n) { s.vivre(dt, match ge { Joie | Danse | Salue | Glisse | Porte => Humeur::Joie, Frappe => Humeur::Effort, _ => Humeur::default() }, 0., 0., 0.); } } }
        let mut v = [0f64; 208]; for (o, m) in v.chunks_exact_mut(16).zip(&l) { o.copy_from_slice(m); } m.mettre(self.os, &v);
    }
}
