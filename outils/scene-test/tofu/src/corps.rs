//! Le héros, tout moelleux, ses tranches qui se sauvent sur leurs petits pieds, et les lignes qui annoncent le couteau.
use libm::{atan2, exp, sin}; use std::{collections::HashMap, f64::consts::PI}; use vivant::*;
pub const H: f64 = 1.2; pub const P: f64 = 1.15;
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Mine { Ok, Cool, Joie, Aie, Peur }
struct Oeil { o: N, n: N, w: N, a: N, c: N }
/// deux grands yeux, des joues, une bouche : le même visage pour le petit tofu et pour ses tranches
pub struct Visage { pub g: N, yeux: Vec<Oeil>, plis: Vec<N>, aie: Vec<N>, bouche: N, langue: N, sourire: N, goutte: N, pub mine: Mine, clin: f64, ouvre: f64, de: De }
impl Visage {
    /// `c` : les objets de la copie, si c'en est une
    pub fn nouveau(m: &Monde, nom: &str, c: Option<&HashMap<N, N>>, graine: u64) -> Visage { let n = |a: &str| { let n = m.n(&format!("{nom}.{a}")); c.map_or(n, |c| c[&n]) }; let l = |a: &str| (0..2).map(|i| n(&format!("{a}.{i}"))).collect(); Visage { g: n("g"), yeux: (0..2).map(|i| { let e = |a: &str| n(&format!("yeux.{i}.{a}")); Oeil { o: e("o"), n: e("n"), w: e("w"), a: e("a"), c: e("c") } }).collect(), plis: l("plis"), aie: l("ouch"), bouche: n("bouche"), langue: n("langue"), sourire: n("sourire"), goutte: n("goutte"), mine: Mine::Ok, clin: 1.5, ouvre: 0., de: De::nouveau(graine) } }
    pub fn vivre(&mut self, m: &mut Monde, dt: f64, t: f64, regard: f64, haut: f64) {
        self.clin -= dt; if self.clin < 0. { self.clin = self.de.entre(1.4, 4.4); } let rire = matches!(self.mine, Mine::Cool | Mine::Joie); let aie = self.mine == Mine::Aie; let peur = self.mine == Mine::Peur; let ferme = self.clin < 0.11 && !peur; let r = if peur { 0.52 } else { 1. };
        for y in &self.yeux { let o = &mut m[y.o]; o.vu = !rire && !aie; o.e.1 += (if ferme { 0.1 } else { 1. } - o.e.1) * amorti(dt, 45.); o.p.1 = if peur { sin(t * 40.) * 0.006 } else { 0. }; m[y.w].vu = peur; let n = &mut m[y.n]; n.e = V(0.108 * if peur { 0.6 } else { 1. }, 0.13 * if peur { 0.56 } else { 1. }, 0.06); n.p = V(regard * 0.03, haut * 0.03, 0.); m[y.a].p = V(0.034 * r + regard * 0.03, 0.05 * r + haut * 0.03, 0.05); m[y.c].p = V(-0.034 * r + regard * 0.03, -0.045 * r + haut * 0.03, 0.053); m[y.a].e = V(0.038 * r, 0.042 * r, 0.02); }
        for n in &self.plis { m[*n].vu = rire; } for n in &self.aie { m[*n].vu = aie; } let but = if aie { 0.095 } else if peur { 0.05 } else if self.mine == Mine::Joie { 0.075 } else { 0. }; self.ouvre += (but - self.ouvre) * amorti(dt, 26.); let a = self.ouvre;
        let b = &mut m[self.bouche]; b.vu = a > 0.012; b.e = V(if peur { 0.085 } else { 0.068 }, a.max(1e-4), 0.03); b.p.1 = -0.17 - if peur { sin(t * 34.) * 0.008 } else { 0. }; let l = &mut m[self.langue]; l.vu = a > 0.055; l.p.1 = -0.17 - a * 0.5; m[self.sourire].vu = a <= 0.012; let g = &mut m[self.goutte]; let u = (t * 0.9).fract(); g.vu = peur; g.p.1 = 0.2 - u * 0.22; g.taille(1. - u * 0.5);
    }
}

/* ── Le tofu ── */
/// où sont les rondelles d'oignon, le long du tofu entier
pub struct Tofu { pub g: N, corps: N, pub visage: Visage, bloc: N, ronds: Vec<N>, ou: Vec<f64>, membres: Vec<N>, pieds: Vec<N>, pousse: N, mou: R, s: V, pv: f64, pa: f64, pas: f64, l: f64 }
impl Tofu {
    pub fn nouveau(m: &Monde) -> Tofu { let n = |a: &str| m.n(&format!("tofu.{a}")); let l = |a: &str| m.liste(&format!("tofu.{a}")); Tofu { g: n("g"), corps: n("corps"), visage: Visage::nouveau(m, "tofu.F", None, 11), bloc: n("bloc"), ronds: l("ronds"), ou: m.plus["cibo"].as_array().map_or(vec![], |l| l.iter().filter_map(|v| v.as_f64()).collect()), membres: l("membres"), pieds: l("pieds"), pousse: n("pousse"), mou: m.partage("mou"), s: V(0., 0., 0.), pv: 0., pa: 0., pas: 0., l: 1.6 } }
    /// refait son corps entre ces deux bords
    pub fn tailler(&mut self, m: &mut Monde, g: f64, d: f64) {
        let w = d - g; self.l = w; Volume::arrondie(w, H, P, 6, (w * 0.32).min(0.17)).verser(m.forme_de(self.bloc)); m[self.bloc].p.1 = H / 2.; for (n, x) in self.ronds.iter().zip(&self.ou) { m[*n].vu = *x > g + 0.12 && *x < d - 0.12; m[*n].p.0 = x - (g + d) / 2.; }
        let k = (w * 0.9 / 1.12).min(1.); m[self.visage.g].taille(k); m[self.visage.g].p = V(0., H * 0.56, P / 2. + 0.005); for (i, n) in self.membres.iter().enumerate() { m[*n].p = V(if i > 0 { 1. } else { -1. } * (w / 2. + 0.01), H * 0.5, 0.12); } m[self.pousse].p = V(0., H - 0.02, 0.); m[self.pousse].taille(0.72 + 0.28 * k); let _ = self.corps;
    }
    /// `v` sa vitesse, `choc` de 0 à 1
    pub fn vivre(&mut self, m: &mut Monde, dt: f64, t: f64, v: f64, choc: f64, regard: f64, danger: bool) {
        let s = &mut self.s; s.0 += (-v * 0.016 - s.0) * amorti(dt, 16.); s.1 += (0.012 + choc * 0.07 - s.1) * amorti(dt, 12.); s.2 = t * if choc > 0.05 { 26. } else { 3.2 }; let s = *s; m.mettre(self.mou, &[s.0, s.1, s.2]);
        self.pv += ((-v * 0.07 - self.pa) * 160. - self.pv * 7.) * dt; self.pa = borne(self.pa + self.pv * dt, -1., 1.); let q = &mut m[self.pousse]; q.r = V(sin(t * 2.2) * 0.06, sin(t * 0.8) * 0.3, self.pa - s.0 * 1.6); q.p.0 = s.0 * H * H; m[self.visage.g].p.0 = s.0 * (H * 0.56) * (H * 0.56);
        let w = self.l; let vit = (v.abs() / 5.).min(1.); if vit > 0.05 { self.pas += dt * (6. + v.abs() * 2.4); } let k = (w / 0.7).min(1.); for (i, n) in self.pieds.iter().enumerate() { let q = if i > 0 { 1. } else { -1. }; let a = sin(self.pas + i as f64 * PI); let o = &mut m[*n]; o.p = V(q * (w * 0.24).min(0.34), a.max(0.) * 0.1 * vit, P / 2. - 0.12); o.r = V(0., borne(v * 0.1, -1., 1.), 0.); o.e = V(k, 1., 1.); }
        let leve = danger || self.visage.mine == Mine::Joie; for (i, n) in self.membres.iter().enumerate() { let q = if i > 0 { 1. } else { -1. }; let b = q * if leve { 2.5 + sin(t * 26. + i as f64) * 0.25 } else { 0.45 + vit * 0.5 + sin(t * 3.) * 0.08 }; let o = &mut m[*n]; o.r.2 += (b - o.r.2) * amorti(dt, 16.); o.p.0 = q * (w / 2. - 0.005) + s.0 * 0.36; }
        self.visage.vivre(m, dt, t, borne(regard, -1., 1.), 0.7);
    }
}

/* ── Les tranches ── */
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Fait { Vole, Pose, Fuit, Danse }
/// un modèle de tranche, repris de l'une à l'autre : sa forme et sa matière sont à lui
struct Modele { g: N, c: N, visage: Visage, bloc: N, pieds: Vec<N>, mat: Mat, pris: bool }
pub struct Tranche { i: usize, pub x: f64, y: f64, z: f64, v: V, vr: f64, ry: f64, rz: f64, ph: f64, t: f64, saut: f64, vite: f64, sens: f64, reste: bool, fait: Fait }
/// ce que la tranche vient de faire, à raconter
pub enum Bruit { Retombe(V) }
#[derive(Default)] pub struct Tranches { modeles: Vec<Modele>, pub l: Vec<Tranche> }
impl Tranches {
    fn libre(&mut self, m: &mut Monde, racine: N) -> usize {
        if let Some(i) = self.modeles.iter().position(|q| !q.pris) { return i; } let (g, c) = m.cloner(m.n("tranche.g"), racine); let n = |m: &Monde, a: &str| c[&m.n(&format!("tranche.{a}"))]; let (corps, bloc) = (n(m, "c"), n(m, "b")); let pieds: Vec<N> = (0..2).map(|i| n(m, &format!("p.{i}"))).collect(); let mat = m.mat_de(bloc); let mat = m.copier_mat(mat); let forme = m.ajouter_forme(Volume::arrondie(0.6, H, P, 5, 0.14).forme()); m.maille(bloc).forme = forme; for n in pieds.iter().chain([&bloc]) { m.maille(*n).parts[0].2 = mat; }
        let k = self.modeles.len(); self.modeles.push(Modele { g, c: corps, visage: Visage::nouveau(m, "tranche.F", Some(&c), 31 + k as u64), bloc, pieds, mat, pris: false }); k
    }
    /// de quoi couper deux fois de suite sans attendre
    pub fn preparer(&mut self, m: &mut Monde, racine: N, n: usize) { let l: Vec<usize> = (0..n).map(|_| { let i = self.libre(m, racine); self.modeles[i].pris = true; i }).collect(); for i in l { self.modeles[i].pris = false; m[self.modeles[i].g].vu = false; } }
    /// `l` : sa largeur ; `reste` : elle danse au lieu de se sauver
    pub fn lancer(&mut self, m: &mut Monde, racine: N, x: f64, z: f64, l: f64, v: V, sens: f64, reste: bool) {
        let i = self.libre(m, racine); let q = &mut self.modeles[i]; q.pris = true; let w = l.max(0.24); Volume::arrondie(w, H, P, 5, (w * 0.33).min(0.14)).verser(m.forme_de(q.bloc)); let k = (w * 0.9 / 1.12).min(1.); m[q.g].vu = true; m[q.visage.g].e = V(k.max(0.26), k.max(0.42), k.max(0.42)); m[q.visage.g].p = V(0., H * 0.1, P / 2. + 0.005); q.visage.mine = Mine::Aie; q.visage.ouvre = 0.; for (j, n) in q.pieds.iter().enumerate() { let s = if j > 0 { 1. } else { -1. }; m[*n].p = V(s * (w * 0.28).clamp(0.08, 0.3), -H / 2., P / 2. - 0.16); m[*n].taille((0.5 + w).min(1.)); }
        self.l.push(Tranche { i, x, y: H / 2., z, v, vr: -sens * 2. * PI / 0.85, ry: 0., rz: 0., ph: 0., t: 0., saut: 0., vite: 0., sens, reste, fait: Fait::Vole });
    }
    pub fn vider(&mut self, m: &mut Monde) { for t in self.l.drain(..) { let q = &mut self.modeles[t.i]; q.pris = false; m[q.g].vu = false; } }
    /// elle vole en salto, retombe sur ses pieds, s'étonne, puis file se cacher
    pub fn vivre(&mut self, m: &mut Monde, dt: f64, temps: f64) -> Vec<Bruit> {
        let mut faits = vec![]; let modeles = &mut self.modeles; self.l.retain_mut(|k| {
            let q = &mut modeles[k.i]; k.t += dt; let b = H / 2.; let sol = if k.x.abs() < 6.8 { 0. } else { -0.7 }; let mut sq = 1.;
            match k.fait {
                Fait::Vole => { k.v.1 -= 15. * dt; k.x += k.v.0 * dt; k.y += k.v.1 * dt; k.z = (k.z + k.v.2 * dt).min(5.6); k.rz += k.vr * dt; if k.rz.abs() > 2. * PI { k.rz = 0.; k.vr = 0.; } if k.y < sol + b && k.v.1 < 0. { k.y = sol + b; k.fait = Fait::Pose; k.t = 0.; k.rz = 0.; q.visage.mine = Mine::Peur; faits.push(Bruit::Retombe(V(k.x, sol + 0.1, k.z + 0.4))); } }
                Fait::Pose => { sq = 1. - 0.32 * exp(-k.t * 9.) * libm::cos(k.t * 26.); if k.t > 0.42 { k.fait = if k.reste { Fait::Danse } else { Fait::Fuit }; k.t = 0.; q.visage.mine = if k.reste { Mine::Joie } else { Mine::Cool }; } }
                Fait::Fuit => { k.vite = (k.vite + dt * 14.).min(6.5); k.x += k.sens * k.vite * dt; k.ph += dt * 15.; let h = sin(k.ph).abs(); k.y = (k.y - dt * 7.).max(sol + b); k.saut = h * 0.22; k.ry += (k.sens * 0.95 - k.ry) * (dt * 9.).min(1.); k.rz = -k.sens * 0.1 + sin(k.ph) * 0.07; sq = 0.92 + h * 0.14; }
                Fait::Danse => { k.ph += dt * 7.5; let h = sin(k.ph + if k.sens > 0. { 0.9 } else { 0. }).abs(); k.saut = h * 0.42; sq = 0.88 + h * 0.2; k.ry = -k.sens * 0.35; k.rz = sin(k.ph) * 0.09; }
            }
            let fini = k.fait == Fait::Fuit && k.x.abs() > 14.; if fini { q.pris = false; m[q.g].vu = false; return false; }
            m[q.g].p = V(k.x, k.y - b, k.z); let c = &mut m[q.c]; c.p.1 = b * sq + k.saut; c.e = V(1. + (1. - sq) * 0.6, sq, 1. + (1. - sq) * 0.6); c.r = V(0., k.ry, k.rz); m.regler(q.mat, "uSk", &[0., 0.02 + 0.05 * exp(-k.t * 5.), temps * 20.]); for (i, n) in q.pieds.iter().enumerate() { m[*n].p.2 = P / 2. - 0.16 + if k.fait == Fait::Fuit { sin(k.ph + i as f64 * PI) * 0.16 } else { 0. }; } q.visage.vivre(m, dt, temps, 0., 0.); true
        }); faits
    }
}

/* ── Les lignes du couteau ── */
struct Trait { ruban: N, vague: N, mat: Mat, id: u32 }
#[derive(Default)] pub struct Traits { l: Vec<Trait> }
impl Traits {
    fn un(&mut self, m: &mut Monde, racine: N) -> usize { if let Some(i) = self.l.iter().position(|t| t.id == 0) { return i; } let (a, b) = (m.n("ligne.m"), m.n("ligne.b")); let (ruban, vague) = (m.cloner(a, racine).0, m.cloner(b, racine).0); let mat = m.mat_de(ruban); let mat = m.copier_mat(mat); m.maille(ruban).parts[0].2 = mat; m[ruban].ordre = *b"YXZ"; m[ruban].q = None; m[ruban].toujours = true; m[ruban].vu = false; m[vague].vu = false; self.l.push(Trait { ruban, vague, mat, id: 0 }); self.l.len() - 1 }
    pub fn preparer(&mut self, m: &mut Monde, racine: N, n: usize) { for i in 0..n { let k = self.un(m, racine); self.l[k].id = u32::MAX - i as u32; } for t in &mut self.l { t.id = 0; } }
    /// montre exactement ces lignes
    pub fn montrer<'a>(&mut self, m: &mut Monde, racine: N, lignes: impl Iterator<Item = &'a crate::regles::Ligne>, de: &mut De) {
        let mut vus = vec![false; self.l.len()]; for l in lignes {
            let i = match self.l.iter().position(|t| t.id == l.id) { Some(i) => i, None => { let i = self.un(m, racine); if i == vus.len() { vus.push(false); } let t = &mut self.l[i]; t.id = l.id; let n = &mut m[t.ruban]; n.p = V((l.x0 + l.x1) / 2., 0.035, (l.z0 + l.z1) / 2.); n.r = V(-PI / 2., atan2(l.x0 - l.x1, l.z0 - l.z1), 0.); n.e.1 = l.long(); m.regler(t.mat, "uL", &[l.long()]); i } }; vus[i] = true; let t = &self.l[i]; m[t.ruban].vu = true;
            if !l.tombee { m.regler(t.mat, "uW", &[(0.35 + l.annonce * 4.).min(1.)]); m.regler(t.mat, "uK", &[l.annonce]); m.regler(t.mat, "uF", &[0.]); m.regler(t.mat, "uA", &[1.]); m[t.vague].vu = false; }
            else { let (f, a) = l.trace(); m.regler(t.mat, "uW", &[0.]); m.regler(t.mat, "uF", &[f]); m.regler(t.mat, "uA", &[a]); let z = l.z0 + (l.z1 - l.z0) * f.min(1.); let n = &mut m[t.vague]; n.vu = f < 1.; n.p = V(l.a(z), 0., z); n.e.1 = de.entre(0.85, 1.15); }
        }
        for (t, vu) in self.l.iter_mut().zip(vus) { if !vu && t.id != 0 { t.id = 0; m[t.ruban].vu = false; m[t.vague].vu = false; } }
    }
}
