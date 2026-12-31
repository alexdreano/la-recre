//! Le cuisinier, un gros panda roux à la toque trop haute. Il s'applique, il tire la langue, il rate, il boude.
use libm::{acos, asin, cos, sin}; use std::f64::consts::PI; use vivant::*;
struct Bras { a: N, k: N, bl: N, phi: f64, wr: f64, lame: f64 } struct Oeil { w: N, p: N, li: N, x: f64, y: f64, t: f64 }
/// ce qu'il ressent : où est le tofu (−1 à 1), le couteau levé et le coup donné (0 à 1), sa rage, le temps qui lui reste à être content, dépité, surpris
#[derive(Clone, Copy, Default)] pub struct Etat { pub regard: f64, pub arme: f64, pub coup: f64, pub rage: f64, pub content: f64, pub depit: f64, pub surpris: f64, pub vx: f64 }
pub struct Chef { pub g: N, pub corps: N, pub tete: N, bras: Vec<Bras>, yeux: Vec<Oeil>, sourcils: Vec<N>, joues: Vec<Vec<Mat>>, oreilles: Vec<N>, toque: N, nuage: N, bouche: N, langue: N, queue: usize, poils: usize, tuyau: Tuyau, clin: f64, lid: f64, sl: f64, bo: f64, la: f64, br: f64, tq: f64, vt: f64, hum: f64, de: De }
impl Chef {
    pub fn nouveau(m: &mut Monde) -> Chef { let n = |a: &str| m.n(&format!("chef.{a}")); let forme = |x: N| m[x].maille.as_ref().unwrap().forme; Chef { g: n("g"), corps: n("body"), tete: n("head"), bras: (0..2).map(|i| Bras { a: n(&format!("arms.{i}.a")), k: n(&format!("arms.{i}.k")), bl: n(&format!("arms.{i}.bl")), phi: -0.8, wr: 0.8, lame: 0. }).collect(), yeux: (0..2).map(|i| Oeil { w: n(&format!("eyes.{i}.w")), p: n(&format!("eyes.{i}.p")), li: n(&format!("eyes.{i}.li")), x: 0., y: 0., t: 1. }).collect(), sourcils: m.liste("chef.brows"), joues: m.liste_mats("chef.joueM"), oreilles: m.liste("chef.oreilles"), toque: n("toque"), nuage: n("nuage"), bouche: n("mouth"), langue: n("langue"), queue: forme(n("queue")), poils: forme(n("poils")), tuyau: Tuyau { n: 30, k: 18, repere: V(0., 1., 0.) }, clin: 2., lid: 0.1, sl: 0., bo: 0.04, la: 0., br: 0., tq: 0., vt: 0., hum: 0., de: De::nouveau(5) } }
    pub fn couteau(&self, m: &mut Monde, i: usize, oui: bool) { m[self.bras[i].k].vu = oui; }
    /// les bras : `acte` celui qui prépare un coup et où il en est ; `pose` : ce qui reste de la frappe de chacun
    pub fn bouger(&mut self, m: &mut Monde, dt: f64, t: f64, acte: Option<(usize, f64)>, pose: [f64; 2], accueil: bool) {
        for (i, b) in self.bras.iter_mut().enumerate() {
            let s = if i > 0 { -1. } else { 1. }; let act = acte.is_some_and(|a| a.0 == i); let k = if act { acte.unwrap().1 } else { 0. }; let tient = m[b.k].vu; let (phi, wr) = if act { let up = (k * 1.9).min(1.); let e = up * up * (3. - 2. * up); let dn = if k > 0.87 { (k - 0.87) / 0.13 } else { 0. }; (-0.95 - e * 1.95 + dn * dn * 1.95, 0.6 + e * 0.55 - dn * 0.2) } else if pose[i] > 0. { (-0.92 - (1. - pose[i]) * 0.1, 0.92 - (1. - pose[i]) * 0.2) } else { (if tient { -1.15 } else { -0.62 } + if accueil { sin(t * 5. + i as f64) * 0.12 } else { 0. }, 0.62) };
            let v = if act || pose[i] > 0.5 { 1. } else { amorti(dt, 12.) }; b.phi += (phi - b.phi) * v; b.wr += (wr - b.wr) * v; m[b.a].r = V(b.phi, 0., if tient { 0. } else { s * 0.16 }); let but = if act && k < 0.87 { s * 0.8 * (k * 3.).min(1.) } else { 0. }; b.lame += (but - b.lame) * amorti(dt, 30.); m[b.bl].r.2 = b.lame;
        }
    }
    /// les pattes et la lame se posent sur la planche, elles ne la traversent jamais : le bras se relève juste assez, le poignet compense
    pub fn poser(&self, m: &mut Monde) {
        let place = mul(&m[self.g].ici(), &m[self.corps].ici()); let pen = m[self.corps].r.0; let e = 1.18; let bras = 2.75 * e;
        for b in &self.bras { let y0 = point(&place, m[b.a].p).1; let voulu = b.phi + pen; let th = voulu.min(-acos(borne((y0 - 0.66) / bras, -1., 1.))); let y = y0 - bras * cos(th); let lame = (voulu + b.wr).min(asin(borne((y - 0.04) / e / 3.25, -1., 1.)) - 0.136); m[b.a].r.0 = th - pen; m[b.k].r.0 = lame - th; }
    }
    pub fn vivre(&mut self, m: &mut Monde, dt: f64, t: f64, e: Etat) {
        self.clin -= dt; if self.clin < 0. { self.clin = self.de.entre(1.6, 4.6); } let k = amorti(dt, 14.); let (content, depit, surpris) = (e.content > 0., e.depit > 0., e.surpris > 0.); let cl = self.clin < 0.13 && e.arme < 0.3;
        let lid = if cl { 1. } else if content { 0.62 } else if surpris { -0.35 } else if depit { 0.42 } else { 0.12 + e.arme * 0.3 + e.rage * 0.08 }; let sl = if content { -0.3 } else if depit { -0.32 } else if surpris { -0.2 } else { 0.08 + e.arme * 0.34 + e.rage * 0.12 }; self.lid += (lid - self.lid) * amorti(dt, if cl { 40. } else { 16. }); self.sl += (sl - self.sl) * k;
        for (i, y) in self.yeux.iter_mut().enumerate() { let s = if i > 0 { 1. } else { -1. }; m[y.li].r = V(-1.05 + self.lid * 1.25, 0., s * self.sl * 0.9); y.x += (borne(e.regard * 0.13, -0.13, 0.13) - y.x) * k; y.y += (if surpris { 0.02 } else { -0.035 } - y.y) * k; y.t += (if surpris { 0.72 } else { 1. - e.arme * 0.12 } - y.t) * k; let p = &mut m[y.p]; p.p.0 = y.x; p.p.1 = y.y; p.taille(y.t); m[y.w].e.1 = 1.08 + if surpris { 0.12 } else { 0. }; }
        self.br += (if surpris { 0.16 } else if content { 0.1 } else if depit { 0.05 } else { -0.05 - e.arme * 0.08 } - self.br) * k; for (i, n) in self.sourcils.iter().enumerate() { m[*n].p.1 = 0.58 + self.br; m[*n].r.2 = if i > 0 { 1. } else { -1. } * self.sl * 0.95; }
        let bo = if e.coup > 0.35 { 0.19 } else if content { 0.15 + 0.03 * sin(t * 16.) } else if surpris { 0.13 } else { 0.035 }; self.bo += (bo - self.bo) * amorti(dt, 22.); let b = &mut m[self.bouche]; b.e = V(if surpris { 0.13 } else if content { 0.26 } else { 0.2 }, self.bo, 0.13); b.p.1 = -0.63 - self.bo * 0.45;
        self.la += (if e.arme > 0.12 && e.coup < 0.3 { 1. } else { 0. } - self.la) * amorti(dt, 12.); let l = &mut m[self.langue]; l.e = V(0.1, 0.15 * self.la + 0.001, 0.06); l.p = V(0.17 + 0.03 * sin(t * 5.), -0.66 - 0.07 * self.la, 1.26); l.r.2 = 0.35; l.vu = self.la > 0.06;
        for (i, n) in self.oreilles.iter().enumerate() { let s = if i > 0 { 1. } else { -1. }; m[*n].r.2 = -s * (0.22 + if depit { 0.55 } else { 0. } + e.arme * 0.14 + 0.05 * sin(t * 1.9 + s)); m[*n].r.0 = if sin(t * 2.3 + s * 2.) > 0.97 { -0.25 } else { 0. }; }
        let rose = 0.55 + 0.35 * (e.arme + e.rage * 0.6 + if content { 0.4 } else { 0. }).min(1.); for j in self.joues.iter().flatten() { m.regler(*j, "opacity", &[rose]); }
        // la toque ballotte à retardement
        let vise = borne(-e.vx * 0.035, -0.22, 0.22); self.vt += ((vise - self.tq) * 130. - self.vt * 9.) * dt; self.tq = borne(self.tq + self.vt * dt, -0.35, 0.35); m[self.toque].r.2 = -0.07 + self.tq; self.hum += (if e.coup > 0.5 { -0.13 } else { e.arme * 0.08 } - self.hum) * amorti(dt, 18.); m[self.nuage].e = V(1. - self.hum * 0.4, 1. + self.hum, 1. - self.hum * 0.4);
        // la queue s'enroule derrière lui
        let w = 1.6 + e.arme * 2.4; let p: Vec<[f64; 4]> = (0..8).map(|i| { let u = i as f64 / 7.; let s = sin(t * w - i as f64 * 0.55) * (0.1 + u * 0.42); [-1.1 - 2.55 * sin(u * 1.75) + s, -0.7 + u * 4.5 - 0.5 * sin(u * PI), -1.25 - 0.35 * sin(u * PI) + s * 0.3, [0.1, 0.4, 0.54, 0.62, 0.66, 0.64, 0.52, 0.][i]] }).collect();
        if let Ok([a, b]) = m.formes.get_disjoint_mut([self.queue, self.poils]) { self.tuyau.verser(&p, &mut [a, b]); }
    }
}
