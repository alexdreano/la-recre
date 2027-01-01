//! Le petit gourmand de billes, tiré au hasard. Il attend derrière la tasse, suit la bille des yeux, saute de joie ou se cache.
use libm::sin;
use vivant::*;

pub const ESPECES: [&str; 5] = ["hamster", "souris", "ecureuil", "lapin", "raton"];
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Humeur2 { Attend, Suit, Joie, Triste, Peur }
use Humeur2::*;
struct Oeil { n: N, r: N, pa: N }
struct Corps { g: N, corps: N, tete: N, bouche: N, yeux: Vec<Oeil>, bras: Vec<N>, oreilles: Vec<(N, f64)>, queue: Option<N> }
pub struct Bete { tous: Vec<Corps>, pub espece: usize, pub p: V, hu: Humeur2, t: f64, clin: f64, lid: f64, rx: f64, ry: f64, y: f64, vy: f64, bo: f64, br: f64 }
impl Bete {
    pub fn neuve(m: &Monde) -> Bete {
        let tous = ESPECES.iter().map(|e| {
            let n = |s: &str| m.n(&format!("betes.{e}.{s}")); let l = |s: &str| m.liste(&format!("betes.{e}.{s}"));
            let yeux = (0..2).map(|i| Oeil { n: n(&format!("yeux.{i}.n")), r: n(&format!("yeux.{i}.r")), pa: n(&format!("yeux.{i}.pa")) }).collect();
            Corps { g: n("g"), corps: n("corps"), tete: n("tete"), bouche: n("bouche"), yeux, bras: l("bras"), oreilles: l("oreilles").into_iter().map(|o| (o, m[o].r.2)).collect(), queue: m.cherche(&format!("betes.{e}.queue")) }
        }).collect();
        Bete { tous, espece: 0, p: V(0., 0., 0.), hu: Attend, t: 0., clin: 1.5, lid: 0., rx: 0., ry: 0., y: 0., vy: 0., bo: 0.02, br: 0. }
    }
    /// change d'animal ; il repart au repos
    pub fn choisir(&mut self, m: &mut Monde, espece: usize) {
        for (i, c) in self.tous.iter().enumerate() { m[c.g].vu = i == espece; }
        (self.espece, self.hu, self.t, self.clin, self.lid, self.rx, self.ry, self.y, self.vy, self.bo, self.br) = (espece, Attend, 0., 1.5, 0., 0., 0., 0., 0., 0.02, 0.);
    }
    pub fn humeur(&mut self, h: Humeur2) { self.hu = h; self.t = 0.; if h == Joie { self.vy = 4.6; } }
    /// `cx`, `cy` : ce qu'il regarde, dans le monde
    pub fn vivre(&mut self, m: &mut Monde, dt: f64, t: f64, cx: f64, cy: f64, de: &mut De) {
        let c = &self.tous[self.espece]; m[c.g].p = self.p; self.t += dt; let et = self.t;
        let (triste, joie, peur, suit) = (self.hu == Triste, self.hu == Joie, self.hu == Peur, self.hu == Suit);
        let (dx, dy, k) = (cx - self.p.0, cy - self.p.1 - 1., amorti(dt, 9.)); let l = V(dx, dy, 2.6).long();
        let vx = if triste { sin(et * 2.2) * 0.12 } else { borne(dx / l, -0.85, 0.85) }; let vy = if triste { -0.45 } else { borne(dy / l, -0.6, 0.9) };
        self.ry += (vx * 0.75 - self.ry) * k; self.rx += (-vy * 0.5 - self.rx) * k; m[c.tete].r = V(self.rx, self.ry, if joie { sin(et * 11.) * 0.12 } else { sin(t * 0.9) * 0.03 });
        self.clin -= dt; if self.clin < 0. { self.clin = de.entre(1.4, 4.4); }
        let lid = if self.clin < 0.12 { 1. } else if joie { 0.04 } else if triste { 0.34 } else if peur { -0.2 } else { 0.08 }; self.lid += (lid - self.lid) * amorti(dt, 30.);
        for y in &c.yeux { m[y.pa].r.0 = -1.35 + self.lid * 1.5; m[y.r].p = V(borne(vx * 0.03, -0.03, 0.03), borne(vy * 0.03, -0.02, 0.03), 0.); m[y.n].e = V(if peur { 0.92 * 1.12 } else { 0.92 }, if peur { 1.08 * 1.14 } else { 1.08 }, 0.6); }
        let bo = if joie { 0.11 } else if peur { 0.06 } else if suit { 0.035 } else { 0.018 }; self.bo += (bo - self.bo) * k; m[c.bouche].e = V(if triste { 0.05 } else { 0.09 }, self.bo, 0.06); m[c.bouche].p.1 = if triste { -0.27 } else { -0.25 };
        if joie { self.vy -= 17. * dt; self.y += self.vy * dt; if self.y < 0. { self.y = 0.; self.vy = if et < 3.2 { 3.4 } else { 0. }; } } else { self.y = (self.y - dt * 4.).max(0.); }
        let res = 1. + sin(t * 2.4) * 0.014 - if self.y > 0. || !joie { 0. } else { 0.06 }; let large = 1. / res.sqrt(); let o = &mut m[c.corps]; o.p.1 = self.y; o.e = V(large, res, large); o.r.2 = if joie { sin(et * 9.) * 0.08 } else { 0. };
        let br = if joie { 2.05 + sin(et * 16.) * 0.25 } else if triste { 0.15 } else if suit { 0.9 } else { 0.35 }; self.br += (br - self.br) * k;
        for (n, s) in c.bras.iter().zip([-1., 1.]) { m[*n].r = V(if suit { -0.75 } else { -0.35 }, 0., s * self.br); }
        for ((n, z), s) in c.oreilles.iter().zip([-1., 1.]) { m[*n].r.2 = z - if triste { s * 0.55 } else { 0. } + s * sin(t * 2. + s) * 0.03 + if joie { sin(et * 18.) * 0.08 } else { 0. }; }
        if let Some(q) = c.queue { m[q].r.2 = sin(t * 1.6) * 0.06; }
        let h = if joie { Humeur::Joie } else if triste { Humeur::Triste } else if peur { Humeur::Peur } else { Humeur::Calme }; if let Some(s) = m.sculpte(c.g) { s.vivre(dt, h, 0., self.y, 0.); }
    }
}
