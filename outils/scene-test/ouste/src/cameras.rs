//! Où se place la caméra, pour chaque moment.
use crate::theatre::*; use libm::{cos, exp, sin}; use vivant::*;
/// `c` : ce qu'on regarde ; `l`, `h` : ce qui doit tenir dans l'image ; `haut`, `bas` : la place de l'interface ; `dx` : décalage ; `vif` : la vitesse
#[derive(Clone, Copy)] pub struct Cadre { pub c: [f64; 3], pub az: f64, pub el: f64, pub l: f64, pub h: f64, pub haut: f64, pub bas: f64, pub dx: f64, pub vif: f64 }
const V0: Cadre = Cadre { c: [0.; 3], az: 0., el: 0.1, l: 5., h: 4., haut: 0., bas: 0., dx: 0., vif: 4. };
pub struct Oeil { c: V, e: V, pub d: f64, dx: f64, off: f64, neuf: bool }
impl Default for Oeil { fn default() -> Oeil { Oeil { c: V(0., 0., 0.), e: V(0., 0., 1.), d: 10., dx: 0., off: 0., neuf: true } } }
impl Th {
    pub fn cadrer(&mut self, b: Cadre, se: f64, dt: f64) {
        let aspect = self.l / self.h.max(1.); let fv = libm::tan(16f64.to_radians()); let d = (b.h / 2. / fv / (1. - b.haut - b.bas)).max(b.l / 2. / fv / aspect / (1. - b.dx.abs() * 1.6)); let o = &mut self.oeil; let k = if dt >= 9. || o.neuf { 1. } else { 1. - exp(-dt * b.vif) }; if o.neuf { o.dx = b.dx; } o.neuf = false;
        o.c = o.c.vers(V::from(b.c), k); o.d += (d - o.d) * k; o.e = o.e.vers(V(sin(b.az) * cos(b.el), sin(b.el), cos(b.az) * cos(b.el)), k); o.dx += (b.dx - o.dx) * k; o.off += ((b.bas - b.haut) / 2. - o.off) * k; let mut p = o.c + o.e.unit() * o.d; if se > 1e-5 { p.0 += (self.de.un() - 0.5) * se; p.1 += (self.de.un() - 0.5) * se; }
        let q = &mut self.cam; q.p = p; q.vers(o.c); q.fov = 32.; q.aspect = aspect; q.decale = [-o.dx, o.off];
    }
    pub fn filmer(&mut self, dt: f64) {
        let d = self.debout(); let x = self.x0(); let k = self.g.len().max(1) as f64; let (g, gz) = self.milieu(); let grand = self.gros(); let t = self.t; let Vue { nom, a, b } = self.vue; let ou = |a: f64, b: f64| if d { a } else { b }; let place = |i: A| { let o = &self.acteurs[i]; (o.x, o.z, o.x0, o.z0, o.saut, o.heros) };
        let mut v = match nom {
            "accueil" => Cadre { c: [g, 0.95, gz], az: ou(0.16, 0.2) + sin(t * 0.16) * 0.06, l: ou(3.9, 5.9), h: ou(3.5, 3.1), dx: ou(0., 0.2), haut: 0.1, bas: ou(0.42, 0.06), ..V0 },
            "marche" => if d { Cadre { c: [g + 0.9, 1.1, gz], az: 0.5, el: 0.2, l: 5.4, h: 5., bas: 0.16, vif: 5., ..V0 } } else { Cadre { c: [g + 1.8, 1.25, gz - 0.2], az: 0.34, el: 0.15, l: 9., h: 4.1, vif: 5., ..V0 } },
            "monde" => if d { Cadre { c: [x - 0.3, 1.05, -0.2], az: 0.3 + sin(t * 0.13) * 0.03, el: 0.16, l: 6.4, h: 5.2, haut: 0.13, bas: 0.22, vif: 2.4, ..V0 } } else { Cadre { c: [x - 0.1, 1.2, -0.3], az: 0.24 + sin(t * 0.13) * 0.03, el: 0.13, l: 8.8, h: 4.2, haut: 0.12, bas: 0.15, vif: 2.4, ..V0 } },
            "objet" => Cadre { c: [x + ou(0.5, 0.), 1.1, -0.6], az: 0.16, el: 0.12, l: ou(5.4, 7.4), h: 3.8, haut: 0.1, bas: ou(0.26, 0.18), vif: 2.6, ..V0 },
            "eux" => { let q = Cadre { l: ou(3.8, 5.4), haut: 0.13, bas: ou(0.3, 0.26), vif: 2.6, ..V0 }; if self.vendeur == Some(a) { Cadre { c: [x + 1.2, 0.9, -0.5], az: 0.1, h: 2.9, ..q } } else { let h = self.r.first().map_or(1.2, |r| self.haut(*r)); Cadre { c: [x + if self.r.len() > 1 { 2.2 } else { 2.4 }, h * 0.55, -0.4], az: -0.5, h: (h + 1.2).max(2.8), ..q } } }
            "parle" => { let (ax, az, ..) = place(a); Cadre { c: [mel(ax, g, 0.45) + 0.1, 1., mel(az, gz, 0.4)], az: 0.3, el: 0.09, l: ou(3.6, 4.8), h: 2.7, haut: 0.13, bas: ou(0.3, 0.26), vif: 2.8, ..V0 } }
            "heros" => { let (ax, az, _, _, s, _) = place(a); Cadre { c: [ax, 0.95 + s, az], az: 0.28, el: 0.06, l: ou(2.6, 3.4), h: 2.3, haut: 0.1, bas: 0.16, vif: 7., ..V0 } }
            "choix" => { let (ax, az, ..) = place(a); if d { Cadre { c: [mel(ax, x, 0.55), 0.9, az * 0.4 - 0.1], az: -1.12, el: 0.3, l: 4.9, h: 4.6, haut: 0.16, bas: 0.33, ..V0 } } else { Cadre { c: [mel(ax, x, 0.72) + 0.1, 1.05, az * 0.3 - 0.1], az: -0.52, el: 0.17, l: 7.4, h: 3.7, haut: 0.12, bas: 0.2, ..V0 } } }
            "duo" => { let (p, q) = (place(a), place(b)); let ha = |i: A, h: bool| if h { 1.5 } else { self.haut(i) }; let h = ha(a, p.5).max(ha(b, q.5)); let l = (p.0 - q.0).abs(); Cadre { c: [mel((p.0 + q.0) / 2., q.0, 0.1), h * 0.5, (p.1 + q.1) / 2.], az: if a == b && p.5 { -0.2 } else { ou(-0.8, -0.42) }, el: 0.13, l: if d { (l * 0.75 + 1.7).max(3.4) } else { (l + 2.6).max(5.4) }, h: h + 1.5, haut: 0.1, bas: ou(0.2, 0.14), vif: 3.4, ..V0 } }
            // l'attaquant et sa cible toujours entiers, du même côté que le reste du combat ; puis on se rapproche de celui qui est touché
            "danger" => { let (p, q) = (place(a), place(b)); let r = self.large(b); let l = (p.2 - q.2).abs() + 0.6 + r; let z = (p.3 + q.3) / 2.; if d { Cadre { c: [mel(p.2, q.2, 0.5), if grand { 1.3 } else { 0.9 }, z], az: -0.98, el: 0.28, l: l * 0.62 + 1.7, h: if grand { 5. } else { 4. }, haut: 0.2, bas: 0.26, vif: 3., ..V0 } } else { Cadre { c: [mel(p.2, q.2, 0.5) + (r - 0.5) * 0.5, if grand { 1.35 } else { 0.95 }, z], az: -0.16, el: 0.17, l: l + 2., h: if grand { 4.4 } else { 3.3 }, haut: 0.16, bas: 0.17, vif: 3., ..V0 } } }
            "impact" => { let p = place(a); if d { Cadre { c: [p.2 + 0.5, 0.95, p.3], az: -0.6, el: 0.2, l: 3.4, h: 3.4, haut: 0.22, bas: 0.26, vif: 6., ..V0 } } else { Cadre { c: [p.2 + 0.7, 0.95, p.3], az: -0.1, el: 0.14, l: 5., h: 2.9, haut: 0.2, bas: 0.18, vif: 6., ..V0 } } }
            "colere" => if d { Cadre { c: [x - 0.2, 1.5, -0.3], az: -0.98, el: 0.28, l: 5.4, h: 6., haut: 0.16, bas: 0.24, vif: 3., ..V0 } } else { Cadre { c: [x - 0.1, 1.5, -0.3], az: -0.16, el: 0.16, l: 9., h: 5., haut: 0.12, bas: 0.15, vif: 3., ..V0 } },
            "equipe" => Cadre { c: [x - 2.45, 0.95, 0.3], az: ou(0.2, 0.26), el: 0.12, l: ou(3.7, 5.4), h: 3.5, haut: 0.1, bas: ou(0.2, 0.14), vif: 3., ..V0 },
            "victoire" => Cadre { c: [x - 1.4 - k * 0.35, 0.95, 0.1], az: 0.34, el: 0.09, l: ou(3.2 + k * 0.35, 5.2), h: 3.5, haut: 0.14, bas: ou(0.24, 0.08), vif: 2.6, ..V0 },
            "fin" => if d { Cadre { c: [x + 0.35, 1.5, -0.8], az: 0.28 + sin(t * 0.14) * 0.05, l: 7.6, h: 4.8, bas: 0.42, haut: 0.05, vif: 1.6, ..V0 } } else { Cadre { c: [x + 0.5, 1.5, -0.8], az: 0.26 + sin(t * 0.14) * 0.05, el: 0.09, l: 10.2, h: 5.2, dx: 0.25, vif: 1.6, ..V0 } },
            _ => if d { Cadre { c: [x - 0.1, 1., -0.3], az: -1.12, el: 0.3, l: 4.8, h: 5.2, haut: 0.16, bas: 0.28, ..V0 } } else { Cadre { c: [x, 1.15, -0.3], az: -0.4, el: 0.16, l: 8.2, h: 4.3, haut: 0.12, bas: 0.16, ..V0 } },
        };
        if grand && matches!(nom, "large" | "choix") { let p = !d && self.h < 480.; v.h += if p { 2. } else { 1.1 }; v.c[1] += if p { 0.85 } else { 0.4 }; } v.c[1] += crate::lieux::sol(self.c, g, 0.) * 0.8; self.secousse *= exp(-dt * 7.); let s = self.secousse; self.cadrer(v, s, dt);
    }
}
