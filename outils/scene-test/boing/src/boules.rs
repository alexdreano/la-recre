//! Les joueurs : des animaux en costume de balle de golf. Ils roulent pour de vrai, puis se remettent debout, clignent des yeux, s'écrasent quand on les pousse et se dandinent quand ils sont contents.
use crate::physique::{Balle, R}; use libm::sin; use std::f64::consts::PI; use vivant::*;
/// dans l'ordre des portraits de la page (img/betes.webp)
pub const NOMS: [&str; 8] = ["lapin", "renard", "chat", "panda", "grenouille", "koala", "poussin", "cochon"];
pub struct Boule { pub k: usize, pub g: N, corps: N, tourne: N, yeux: Vec<N>, paup: Vec<N>, rire: N, sourire: N, ore: Vec<(N, f64)>, pieds: Vec<N>, mains: Vec<N>, q: Q, pub joie: bool, pub surprise: bool, pub cache: bool, deb: f64, clin: f64, sq: f64, vq: f64, yaw: f64, tt: f64 }
/// comment se tenir : où tourner la tête, à quel point on tire en arrière et vers où ; `fixe` : ne roule pas
#[derive(Clone, Copy, Default)] pub struct Tenue { pub regard: f64, pub vise: f64, pub dir: f64, pub fixe: bool }
fn yxz(x: f64, y: f64, z: f64) -> Q { euler(V(x, y, z), *b"YXZ") }
impl Boule {
    pub fn nouvelle(m: &Monde, k: usize, de: &mut De) -> Boule {
        let c = format!("boules.{}", NOMS[k]); let n = |s: &str| m.n(&format!("{c}.{s}")); let l = |s: &str| m.liste(&format!("{c}.{s}"));
        Boule { k, g: n("g"), corps: n("corps"), tourne: n("tourne"), yeux: l("yeux"), paup: l("paup"), rire: n("rire"), sourire: n("sourire"), ore: l("ore").into_iter().map(|o| (o, m[o].r.2)).collect(), pieds: l("pieds"), mains: l("mains"), q: [0., 0., 0., 1.], joie: false, surprise: false, cache: false, deb: 1., clin: de.entre(1., 4.), sq: 0., vq: 0., yaw: PI, tt: 0. }
    }
    fn bec(&self) -> bool { NOMS[self.k] == "poussin" }
    /// les oreilles qui grandissent un peu quand elles se redressent
    fn oreilles(&self) -> f64 { if matches!(NOMS[self.k], "renard" | "chat" | "panda" | "cochon") { 1.28 } else { 1. } }
    pub fn tape(&mut self, f: f64) { self.vq -= 5.5 * f; }
    pub fn debout(&mut self, a: f64) { self.q = yxz(0., a, 0.); self.yaw = a; self.deb = 1.; self.sq = 0.; self.vq = 0.; }
    pub fn vivre(&mut self, m: &mut Monde, de: &mut De, b: &Balle, dt: f64, t: Tenue) {
        self.tt += dt; let tt = self.tt; let Tenue { regard, vise, dir, fixe } = t; let (vx, vz) = (b.v[0], b.v[2]); let vh = vx.hypot(vz); let v = if b.sol { b.rel } else { vh }; let bouge = !fixe && (v > 0.55 || !b.sol); self.deb += ((if bouge { 0. } else { 1. }) - self.deb) * amorti(dt, if bouge { 16. } else { 6. }); let deb = self.deb;
        if bouge && vh > 0.1 { self.q = qmul(qaxe(V(vz / vh, 0., -vx / vh), vh * dt / R), self.q); } else if !bouge { self.q = qentre(self.q, yxz(vise * -0.22 + if self.joie { 0.1 * sin(tt * 14.) } else { 0.03 * sin(tt * 1.7) }, regard, if self.joie { 0.28 * sin(tt * 9.) } else { 0.035 * sin(tt * 1.1) }), amorti(dt, 7.)); self.yaw = regard; }
        m[self.tourne].q = Some(self.q);
        // ressort : l'animal s'écrase et rebondit ; en visant, il s'aplatit vers l'arrière
        self.vq += (-self.sq * 260. - self.vq * 13.) * dt; self.sq += self.vq * dt; let s = borne(self.sq, -0.42, 0.42); let res = 0.02 * sin(tt * 2.4) * deb; let hop = if self.joie { sin(tt * 7.).abs() * 0.5 } else { 0. };
        let l = R * (1. - s * 0.5 + vise * 0.1 - res * 0.5); m[self.corps].e = V(l, R * (1. + s + res - vise * 0.16), l); m[self.g].p = V(b.p[0] - sin(dir) * vise * 0.1 + if vise > 0.75 { sin(tt * 70.) * 0.012 * vise } else { 0. }, b.p[1], b.p[2] + libm::cos(dir) * vise * 0.1); m[self.corps].p.1 = R * (1. + s - vise * 0.16) + deb * 0.045 + hop * R * 1.5;
        self.clin -= dt; if self.clin < -0.13 { self.clin = de.entre(1.6, 5.); } let ferme = self.clin < 0. || vise > 0.35 || v > 9. && bouge; let gai = self.joie && !ferme; let rond = bouge || self.surprise; let plein = !(ferme || self.joie && sin(tt * 3.) > -0.2);
        for i in 0..2 { m[self.yeux[i]].vu = plein; m[self.paup[i]].vu = !plein; m[self.yeux[i]].taille(if rond { 1.18 } else { 1. }); m[self.paup[i]].e.1 = if self.joie { 1. } else { -0.7 }; }
        let ri = gai || rond || self.joie; if !self.bec() { m[self.rire].vu = ri; m[self.sourire].vu = !ri; m[self.rire].taille(if self.joie || gai { 1.2 } else { 0.72 }); }
        for i in 0..2 { let f = i as f64; let s = f * 2. - 1.; let p = &mut m[self.pieds[i]]; p.taille(deb.max(0.001)); p.p.1 = -0.98 + if self.joie { sin(tt * 14. + f * PI).max(0.) * 0.15 } else { 0. }; let p = &mut m[self.mains[i]]; p.taille(deb.max(0.001)); p.p = V(s * (0.97 + if self.joie { 0.1 } else { 0. }), if self.joie { 0.45 + 0.2 * sin(tt * 14. + f) } else { -0.16 }, 0.36);
            if let Some(&(o, z)) = self.ore.get(i) { let k = self.oreilles(); let o = &mut m[o]; o.r.0 = mel(-1.1, vise * -0.7 + 0.06 * sin(tt * 2. + f), deb); o.r.2 = z + if self.joie { 0.2 * sin(tt * 14. + f * 2.) } else { 0.05 * sin(tt * 1.4 + f) }; o.taille(mel(0.72, 1., deb) * k); } }
        m[self.g].vu = !self.cache;
    }
    /// pour une nouvelle partie
    pub fn remettre(&mut self) { self.joie = false; self.surprise = false; self.cache = false; self.debout(PI); }
}
