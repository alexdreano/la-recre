//! Les gestes de cuisine. Chacun marche au doigt, à la souris et au clavier ; il appelle `fini` quand il est réussi. Réglages et formules : ceux du jeu Three.js.
use crate::{plat::R, *}; use libm::hypot; use Geste::*;
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)] enum E { #[default] Pret, Charge, Petit, Vol, Plafond, Chute, Rate, Nouvelle, Entre, Cuit, Sort, Fin }
#[derive(Clone, Copy, PartialEq, Debug)] enum But { Plat(Option<[f64; 2]>), Gueule, Bol }
pub struct Vol { n: N, k: usize, a: V, b: V, t: f64, d: f64, h: f64, rx: f64, rz: f64, but: But, faux: bool }
/// là où en est le geste en cours ; remis à neuf à chaque étape
#[derive(Default)] pub struct Etat {
    ph: E, v: f64, a: f64, c: f64, t: f64, b: f64, q: f64, w: f64, son: f64, /// au-dessus de zéro, le geste est réussi et se termine
    fin: f64, n: usize, x: f64, y: f64, dx: f64, dz: f64, px: f64, x0: f64, x1: f64, xl: f64, y0: f64, haut: bool, pic: f64, duree: f64, vise: f64, choc: f64, t0: u64, brule: bool, fait: bool, /// passage automatique au clavier : angle ou place, avancement
    r: Option<(f64, f64, f64, f64)>, avant: Option<(f64, f64)>, cote: f64, rg: usize, on: bool, robot: Option<f64>, sel: Option<usize>, reste: Vec<usize>, tot: usize, pris: usize, pause: f64, pub vol: Vec<Vol>, pub prise: Option<(usize, N)>
}
fn fleche(c: Touche) -> f64 { match c { Touche::G => PI, Touche::D => 0., Touche::H => PI / 2., Touche::B => -PI / 2. } }
impl Partie {
    fn dirs(&self) -> f64 { let t = |c: Touche| if self.tenues[c as usize] { 1. } else { 0. }; t(Touche::D) - t(Touche::G) } fn dirs_y(&self) -> f64 { let t = |c: Touche| if self.tenues[c as usize] { 1. } else { 0. }; t(Touche::B) - t(Touche::H) } fn sens(&self) -> f64 { let d = self.dirs(); if d != 0. { d } else { self.dirs_y() } }
    fn montre(&mut self, o: O, x: f64, z: f64, ry: f64) { let y = self.y(); self.c.montre(&mut self.m, o, x, y, z, ry); } fn sortir(&mut self, o: O) { self.c.sortir(&self.m, o); }
    fn gicle(&mut self, x: f64, y: f64, z: f64, n: usize, c: &str, f: f64) { self.c.gicle(&mut self.m, x, y, z, n, c, f); } fn au(&mut self) -> &mut Noeud { let g = self.gp(); &mut self.m[g] }
    fn reussi(&mut self) { self.g.fin = 0.001; self.c.range(); self.son("parfait"); }
    /// le bord finit de s'arrondir tout seul
    fn arrondir(&mut self, dt: f64) { self.g.fin += dt; let a = amorti(dt, 12.); for r in &mut self.p().rim { *r += (1. - *r) * a; } self.modeler(); if self.g.fin > 0.3 { self.etaler(1.); self.fini(0.05); } }
    pub fn debut(&mut self, g: Geste) {
        self.g = Etat::default(); let y = self.y(); match g {
            Pate => { self.sortir(O::Raclette); self.etaler(0.02); self.son("flop"); self.gicle(0., y + 0.1, 0., 8, "#ffdf9a", 0.5); }
            Sauce => { self.g.w = 0.1; self.sortir(O::Cuillere); self.montre(O::Cuillere, 0., 0., 0.); for _ in 0..4 { self.p().peins(SAUCE, 0., 0., 0.34, 0.4); } self.son("flop"); }
            Roule => { self.etaler(0.42); self.sortir(O::Rouleau); self.montre(O::Rouleau, 0., -0.2, 0.); self.son("flop"); }
            Saute(n) => { self.g.n = n; self.c.range(); if self.com.pizza { self.etaler(0.6); } }
            Garnit => { self.c.range(); self.g.reste = self.com.bols.iter().map(|k| self.com.liste.iter().find(|q| q.0 == *k).map_or(0, |q| q.1)).collect(); self.g.tot = self.g.reste.iter().sum(); self.dresser_bols(); self.g.sel = self.g.reste.iter().position(|n| *n > 0); }
            Fromage | Sucre => { let f = g == Fromage; self.g.cote = -1.; let o = if f { O::Rape } else { O::Sucrier }; self.sortir(o); if f { self.c.rappelle(O::Fromage); self.montre(O::Fromage, 0., 0., 0.); let g = self.gp(); self.c.fils_sur(&mut self.m, g); } self.montre(o, 0., 0., 0.); }
            Creme => { self.sortir(O::Poche); let i = self.plat.unwrap(); self.plats[i].chantilly(&mut self.m); self.montre(O::Poche, 0., 0., 0.); }
            Four => { self.g.duree = (5. - self.s.n as f64 * 0.13).max(3.1); self.c.range(); }
            Coupe(n) => { self.g.n = n; self.sortir(O::Roulette); self.montre(O::Roulette, -1.6, 0., 0.); }
            Sert => { self.c.range(); self.assiette(); self.b().hum = Hum::Attend; }
        }
    }
    pub fn maj(&mut self, g: Geste, dt: f64) {
        let y = self.y(); match g {
            Pate => { self.g.v += dt; let p = self.p(); p.dessous = (p.dessous + dt * 0.1).min(0.6); let v = self.g.v; if v < 0.4 { return self.etaler(0.02 + 0.33 * doux(0., 0.4, v)); } if self.g.fin > 0. { return self.arrondir(dt); } let d = self.sens(); if d != 0. { let r = self.p().moyen().max(0.35) * R * 0.85; self.g.a -= d * dt * 7.5; let a = self.g.a; self.racler(cos(a) * r, -sin(a) * r, dt * 6.2); } else if !self.m[self.c.outils[O::Raclette as usize].n].vu { self.montre(O::Raclette, 0.3, 0., 0.); } self.p().lisse(0.25); self.modeler(); if self.p().moyen() > 0.925 { self.reussi(); self.c.etincelles(0., y + 0.2, 0., 10, "#ffd75a"); } }
            Sauce => { if self.g.fin > 0. { self.g.fin += dt; if self.g.fin > 0.22 { self.fini(0.05); } return; } let d = self.sens(); if d != 0. { self.g.a -= d * dt * 9.; self.g.w = (self.g.w + dt * 0.37).min(0.72); let (a, w) = (self.g.a, self.g.w); self.napper(cos(a) * w * R, -sin(a) * w * R, dt * 8. * w + dt); } }
            Roule => { if self.g.fin > 0. { return self.arrondir(dt); } if let Some((a, t, ..)) = self.g.r { let t = t + dt / 0.2; self.g.r = if t >= 1. { None } else { Some((a, t, 0., 0.)) }; let l = (-0.5 + t.min(1.) * 1.5) * R * self.p().moyen(); self.rouler(cos(a) * l, -sin(a) * l, a, dt * 7.); } self.p().lisse(0.3); self.modeler(); if self.p().rim.iter().all(|r| *r > 0.84) { self.reussi(); self.c.etincelles(0., y + 0.2, 0., 10, "#fff"); } }
            Saute(_) => self.sauter(dt), Garnit => self.lancer(dt),
            Fromage | Sucre => {
                if self.g.fin > 0. { self.g.fin += dt; if self.g.fin > 0.35 { self.fini(0.05); } return; } if let Some((de, a, z, t)) = self.g.r { let t = t + dt / 0.16; self.g.r = if t >= 1. { None } else { Some((de, a, z, t)) }; self.raper(g, (de + (a - de) * t.min(1.)) * R * 0.78, z, dt * 11.); }
                if g == Fromage && self.c.dehors(&self.m, O::Fromage) { let b = self.c.outils[O::Rape as usize].but; let q = self.g.q; let f = &mut self.c.outils[O::Fromage as usize].but; f.1 = b.1 + 0.08; f.2 = b.2 + sin(q * 9.) * 0.16; }
            }
            Creme => {
                self.g.t += dt; if self.g.on { self.g.c += dt * 0.62; self.g.b += dt; if self.g.b > 0.08 { self.g.b = 0.; let c = self.g.c; self.son_de("presse", c); } }
                let (k, t) = (self.g.c, self.g.t); let v = k.max(0.001); let l = (0.55 + v * 0.75) * (v * 5.).min(1.); let h = self.p().hauteur(0., 0.); if let Some(n) = self.p().creme { let q = &mut self.m[n]; q.e = V(l, v * 1.15, l); q.r.1 = k * 5.; q.r.2 = if k > 0.9 { sin(t * 30.) * (k - 0.9) * 0.3 } else { 0. }; }
                if self.g.fin <= 0. { let tr = if self.g.on { sin(t * 40.) * 0.02 } else { 0. }; self.montre(O::Poche, tr, 0., 0.); let o = &mut self.c.outils[O::Poche as usize]; o.but.1 = y + h + v * 1.05 + 0.05; self.m[o.n].r.2 = 0.12; self.jauger(k / 1.2, [0.55 / 1.2, 0.92 / 1.2], [0.68 / 1.2, 0.82 / 1.2], false); }
                if self.g.c > 1.17 && self.g.fin <= 0. { self.faute(1); self.b().creme = true; self.mine(Hum::Surpris, 1.2); self.son("pouf"); self.dire("surpris"); self.gicle(0., 1.3, 0., 40, "#fffaf0", 1.7); self.secouer(0.25); self.g.c = 0.4; self.refermer(); } if self.g.fin > 0. { self.g.fin += dt; if self.g.fin > 0.35 { self.fini(0.05); } }
            }
            Four => self.cuire(dt),
            Coupe(_) => { if let Some((a, t, ..)) = self.g.r { let t = t + dt / 0.2; self.g.r = Some((a, t, 0., 0.)); let k = (t.min(1.) * 2. - 1.) * 1.5; self.montre(O::Roulette, cos(a) * k, -sin(a) * k, a); if t >= 1. { self.g.r = None; self.trancher(a); } } if self.g.fin > 0. { self.g.fin += dt; if self.g.fin > 0.25 { self.g.fin = 0.; self.fini(0.05); } } }
            Sert => { self.g.v += dt; let v = self.g.v; let z = if self.g.fait { -1.72 * libm::pow((v / 0.3).min(1.), 0.7) } else { 0. }; self.au().p.2 = z; let a = self.c.supports[ASSIETTE]; self.m[a].p.2 = z; if self.g.fait { if v >= 0.3 { self.fini(0.05); } } else if self.d.un() < dt * 5. { self.c.vapeur(0., 0.3, 0., 1, 1.); } self.b().regard = V(0., 0.2, z); }
        }
    }
    /* ── Un passage de l'ustensile ; `q` : le chemin parcouru ── */
    fn racler(&mut self, x: f64, z: f64, q: f64) { let r = hypot(x, z) / R; if r > 1.5 || self.g.v < 0.4 { return; } let a = angle(x, z); self.g.a = a; let k = (1.05 / r.max(0.01)).min(1.) * 0.85; self.montre(O::Raclette, x * k, z * k, a); self.p().pousse((a + 2. * PI) % (2. * PI), 0.62, q * 0.36); self.g.son += q; if self.g.son > 0.5 { self.g.son = 0.; self.son("frotte"); self.agir(); } }
    fn napper(&mut self, x: f64, z: f64, q: f64) { let r = hypot(x, z) / R; if r > 1.5 { return; } let k = (0.78 / r.max(0.01)).min(1.); let (x, z) = (x * k, z * k); let (a, b) = self.g.avant.unwrap_or((x, z)); let n = (hypot(x - a, z - b) / 0.12).ceil().max(1.) as usize; for i in 1..=n { let i = i as f64 / n as f64; self.p().peins(SAUCE, a + (x - a) * i, b + (z - b) * i, 0.4, 0.42); } self.g.avant = Some((x, z)); self.g.a = angle(x, z); let ry = sin(self.g.a) * 0.5; self.montre(O::Cuillere, x, z, ry); self.g.son += q; if self.g.son > 0.5 { self.g.son = 0.; self.son_de("frotte", 0.8); self.agir(); } if self.p().couvert(SAUCE, 110) > 0.87 { self.p().remplis(SAUCE, 0.8); self.reussi(); } }
    fn rouler(&mut self, x: f64, z: f64, a: f64, q: f64) { if hypot(x, z) > R * 1.6 { return; } self.montre(O::Rouleau, x, z, a + PI / 2.); let c = (a + 4. * PI) % (2. * PI); let p = self.p(); p.pousse(c, 0.68, q * 0.2); p.pousse((c + PI) % (2. * PI), 0.68, q * 0.2); self.g.son += q; if self.g.son > 0.9 { self.g.son = 0.; self.son("roule"); self.agir(); if self.d.un() < 0.6 { let y = self.y() + 0.1; self.c.souffle(Bouffee { p: V(x, y, z), v: V(0., 0.4, 0.), t: 0.5, a: 0.25, vie: 0.8, c: "#fff6e6", ..BOUFFEE }); } } }
    fn raper(&mut self, g: Geste, x: f64, z: f64, q: f64) {
        let r = hypot(x, z) / R; if r > 1.7 || self.g.fin > 0. { return; } let k = (0.8 / r.max(0.01)).min(1.); let (x, z) = (x * k, z * k); let f = g == Fromage; let o = if f { O::Rape } else { O::Sucrier }; self.montre(o, x, z, 0.); if f { self.montre(O::Fromage, x, z, 0.); } let n = self.c.outils[o as usize].n; self.m[n].r.2 = sin(self.g.q * 14.) * 0.16; self.g.q += q; self.g.son += q;
        while self.g.q > self.g.n as f64 * 0.1 { self.g.n += 1; if f { for _ in 0..3 { let (c, e) = (x + self.d.entre(-0.36, 0.36), z + self.d.entre(-0.36, 0.36)); if hypot(c, e) < R * 0.82 { let h = self.p().hauteur(c, e) + self.d.entre(0., 0.05); self.c.filament(&mut self.m, c, e, 0.75, h); } } self.p().peins(FROMAGE, x, z, 0.42, 0.3); } else { let (a, b) = (x + self.d.entre(-0.3, 0.3), z + self.d.entre(-0.3, 0.3)); self.p().peins(POUDRE, a, b, 0.36, 0.2); let y = self.y() + 0.5; for _ in 0..3 { let p = V(x + self.d.entre(-0.12, 0.12), y, z + self.d.entre(-0.12, 0.12)); self.c.souffle(Bouffee { p, v: V(0., -1.6, 0.), t: 0.06, a: 0.9, vie: 0.3, grossit: 0., c: "#fff", ..BOUFFEE }); } } }
        if self.g.son > 0.4 { self.g.son = 0.; self.son(if f { "rape" } else { "sucre" }); self.agir(); } let (canal, seuil, but) = if f { (FROMAGE, 90, 0.84) } else { (POUDRE, 45, 0.72) }; if self.p().couvert(canal, seuil) > but { if f { self.p().remplis(FROMAGE, 0.72); } self.reussi(); }
    }
    fn trancher(&mut self, a: f64) { self.p().coupe(a); self.son("coupe"); self.agir(); self.g.rg += 1; let y = self.y() + 0.2; self.gicle(0., y, 0., 8, "#ffd98a", 0.8); if self.g.rg >= self.g.n { self.c.range(); self.g.fin = 0.001; } }
    fn refermer(&mut self) { self.g.fin = 0.001; self.g.on = false; self.c.range(); self.sans_jauge(); }
    fn servir(&mut self) { if self.g.fait || self.g.v < 0.1 { return; } self.g.fait = true; self.g.v = 0.; self.son("sonnette"); self.agir(); }
    /* ── Faire sauter et rattraper : la crêpe, ou la pâte à pizza qui s'élargit en l'air ── */
    fn sauter(&mut self, dt: f64) {
        let crepe = !self.com.pizza; self.g.t += dt; self.voir(Vue::Table); let h = self.y(); let sup = self.c.supports[self.support.unwrap()]; let gx = self.g.x;
        if crepe && self.g.ph != E::Nouvelle { let cuit = matches!(self.g.ph, E::Pret | E::Charge); let p = self.p(); p.dessous = (p.dessous + dt * if cuit { 0.085 } else { 0. }).min(1.9); if self.p().dessous > 1.25 && self.d.un() < dt * 14. { self.c.fumee(gx, h + 0.15, 0., 1); } }
        if self.g.ph == E::Charge { self.g.c = (self.g.c + dt * (0.95 + (self.s.n as f64 * 0.03).min(0.4))).min(1.08); let c = self.g.c; self.jauger(c / 1.08, [0.42 / 1.08, 0.82 / 1.08], [0.55 / 1.08, 0.69 / 1.08], false); if c > 0.82 { self.m[sup].r.2 = sin(self.g.t * 60.) * 0.02; } self.g.b += dt; if self.g.b > 0.09 { self.g.b = 0.; self.son_de("presse", c * 0.8); } }
        let vol = matches!(self.g.ph, E::Vol | E::Plafond | E::Chute); if vol { self.voir(if self.g.ph == E::Vol && !self.g.haut { Vue::Vol } else { Vue::Haut }); let d = self.dirs(); let (o, s) = (self.doigt, &mut self.g); if d != 0. { s.x += d * dt * 4.6; } else if o.bas && o.apres > s.t0 { vers(&mut s.x, s.x1 + (o.x - o.x0) * 1.25, 30., dt); } else if o.souris && o.bouge_a > s.t0 { vers(&mut s.x, o.x, 18., dt); } s.x = borne(s.x, -2.3, 2.3); } else { vers(&mut self.g.x, 0., 7., dt); vers(&mut self.g.dx, 0., 7., dt); }
        self.g.v += dt; let v = self.g.v; let t = self.g.t; match self.g.ph {
            E::Petit => { let k = v / 0.45; let s = sin(k.min(1.) * PI); self.g.y = s * 0.7; self.au().r.0 = -s * 1.1; self.p().pli = V(-0.12 * sin(k * PI), 0.1, t * 20.); if k >= 1. { self.g.ph = E::Pret; self.g.y = 0.; self.au().r.0 = 0.; self.p().pli = V::default(); self.son("flop"); } }
            E::Vol if self.g.haut => { let k = v / 0.5; self.g.y = (PLAFOND - 0.14 - h).min(k * (PLAFOND - 0.1 - h)); self.au().r.0 = -PI * k.min(1.); vers(&mut self.g.px, 0., 4., dt); if k >= 1. { self.g.ph = E::Plafond; self.g.v = 0.; self.son("plafond"); self.secouer(0.3); self.gicle(0., PLAFOND - 0.3, 0., 16, if crepe { "#ffd48a" } else { "#fff3da" }, 0.9); self.mine(Hum::Surpris, 0.); self.dire("surpris"); } }
            E::Vol => { let k = v / self.g.duree; let (pic, but) = (self.g.pic, self.g.vise); self.g.y = 4. * pic * k * (1. - k); self.g.px = self.g.x0 + (self.g.xl - self.g.x0) * k; if crepe { self.au().r.0 = -PI * if pic > 3. { 3. } else { 1. } * (k * 1.04).min(1.); } else { self.au().r.1 += dt * 13.; let a = amorti(dt, 5.); for r in &mut self.p().rim { *r += (but - *r) * a; } self.modeler(); } self.p().pli = V((if k < 0.5 { -0.16 } else { 0.1 }) * sin(k * PI), 0.07, t * 14.); if k >= 1. { self.retomber(false); } }
            E::Plafond => { self.au().r.0 = -PI; let e = doux(0.7, 1.25, v); self.p().pli = V(-0.02 + e * 0.28, 0.02 + 0.03 * e, t * 3.); self.g.y = PLAFOND - 0.14 - h - e * 0.3; if v > 1.3 { self.g.ph = E::Chute; self.g.v = 0.; self.g.y0 = self.g.y; self.g.xl = tire(&mut self.d, &[-1., 1.]) * self.d.entre(0.3, 0.8); self.son("decolle"); } }
            E::Chute => { self.g.y = self.g.y0 * (1. - v * v); self.g.px = self.g.xl * v; self.au().r.0 = -PI; self.p().pli = V(0.2 * (1. - v), 0.1, t * 12.); if v >= 1. { self.retomber(true); } }
            _ => {}
        }
        if self.g.ph == E::Rate { let k = (self.g.v / 0.55).min(1.); let px = self.g.px; let b = self.b(); let (bx, by) = (b.x, b.y + 1.32 + b.haut); let q = self.au(); q.p = V(px * (1. - k) + bx * k, h * (1. - k) + by * k + sin(k * PI) * 1.7, -3.95 * k); q.r.0 = -PI * 2. * k; self.p().pli = V(-0.32 * k, 0.03, 1.); if k >= 1. { self.chapeauter(); self.son("chapeau"); self.g.ph = E::Nouvelle; self.g.v = 0.; self.g.y = 0.; self.g.px = 0.; } return self.viser(None, 0.); }
        if self.g.ph == E::Nouvelle { let v = self.g.v; let q = self.au(); q.p = V(0., h, 0.); q.taille(if v > 0.85 { 1. } else { doux(0.25, 0.8, v).max(0.001) }); if v > 0.85 { self.g.ph = E::Pret; } self.m[sup].p.0 = 0.; return; }
        let s = &mut self.g; s.choc *= exp(-dt * 9.); let charge = s.ph == E::Charge; let sy = h - if charge { s.c * 0.22 } else { 0. } + s.choc; let vole = vol || s.ph == E::Petit; let (x, dx, px, y, c) = (s.x, s.dx, s.px, s.y, s.c); let q = &mut self.m[sup]; q.p.0 = x; q.p.1 = sy; if charge { q.r.0 = c * 0.06; } else { vers(&mut q.r.0, 0., 12., dt); q.r.2 = 0.; } let p = V(if vol { px } else { x + dx }, sy + if vole { y + 0.02 } else { 0. }, 0.); self.au().p = p;
        let vol = matches!(self.g.ph, E::Vol | E::Plafond | E::Chute); let (chute, haut, xl, v, d) = (self.g.ph == E::Chute, self.g.haut, self.g.xl, self.g.v, self.g.duree); if chute { self.viser(Some(xl), v.min(1.)); } else if vol && !haut { self.viser(Some(xl), (v / d).min(1.)); } else { self.viser(None, 0.); } self.b().regard = V(p.0, p.1, 0.);
    }
    fn envoyer(&mut self) {
        if self.g.ph != E::Charge { return; } self.sans_jauge(); self.agir(); if self.g.c < 0.12 { self.g.ph = E::Pret; return; } let n = self.s.n as f64; let moyen = self.p().moyen(); let rang = self.rang; let s = &mut self.g; s.v = 0.; s.x0 = s.x; s.px = s.x; if s.c < 0.42 { s.ph = E::Petit; return self.son_de("saute", 0.); }
        s.t0 = rang; s.x1 = s.x; s.ph = E::Vol; s.haut = s.c > 0.82; s.pic = 1.9 + (s.c - 0.42) * 4.; s.duree = (1.25 - n * 0.02).max(0.95) + (s.pic - 2.) * 0.1; s.xl = if n < 2. { 0. } else { tire(&mut self.d, &[-1., 1.]) * self.d.entre(0.4, (0.7 + n * 0.09).min(1.7)) }; s.vise = (moyen + 0.42 / s.n as f64).min(1.); s.choc = 0.3; let c = s.c; self.son_de("saute", c); let y = self.y(); self.c.vapeur(0., y, 0., 3, 1.);
    }
    fn retomber(&mut self, plafond: bool) {
        self.viser(None, 0.); self.p().pli = V::default(); let e = (self.g.px - self.g.x).abs(); self.g.haut = false; if e > 0.82 { self.g.ph = E::Rate; self.g.v = 0.; return self.faute(1); } self.son("flop"); let s = &mut self.g; s.choc = -0.14; s.ph = E::Pret; s.y = 0.; s.dx = s.px - s.x; let (x, c) = (s.x, s.c); self.au().r.0 = 0.; let y = self.y() + 0.1; self.c.vapeur(x, y, 0., 6, 1.);
        if !self.com.pizza { let p = self.p(); let (d, c) = (p.dessous, p.cuit); p.cuit = d.max(0.72); p.dessous = c.max(0.35); p.cru = 0.; if d > 1.45 && !self.g.brule { self.g.brule = true; self.faute(1); } } else if self.g.vise >= 1. { self.etaler(1.); }
        if c > 0.55 && c < 0.69 && e < 0.35 || plafond { self.parfait(x); } self.g.n = self.g.n.saturating_sub(1); if self.g.n == 0 { self.g.fait = true; self.fini(0.12); }
    }
    /* ── Lancer les garnitures ── */
    fn ouverts(&self) -> Vec<usize> { (0..self.com.bols.len()).filter(|i| !self.c.bols[*i].ferme).collect() }
    fn lancer(&mut self, dt: f64) {
        self.g.t += dt; self.g.pause -= dt; let (t, sel) = (self.g.t, self.g.sel); let montre = !self.leger || self.clavier; for i in 0..self.c.bols.len() { let ici = sel == Some(i); let oui = ici && montre && !self.c.bols[i].ferme; self.c.halo(&mut self.m, i, oui, dt); for (j, (n, y)) in self.c.bols[i].dedans.iter().enumerate() { self.m[*n].p.1 = y + if ici { sin(t * 5. + j as f64).abs() * 0.06 } else { 0. }; } }
        if let Some((i, n)) = self.g.prise { if self.doigt.bas { let but = V(self.doigt.x, self.y() + 0.55, self.doigt.z); let q = &mut self.m[n]; q.p = q.p.vers(but, amorti(dt, 34.)); q.r.1 += dt * 2.; let p = q.p; self.b().regard = p; } else { self.g.prise = None; self.jeter_un(i, But::Bol, Some(n), 0.25); } }
        for mut v in std::mem::take(&mut self.g.vol) {
            v.t += dt / v.d; let k = v.t.min(1.); let q = &mut self.m[v.n]; q.p = v.a.vers(v.b, k); q.p.1 += sin(k * PI) * v.h; q.r.0 = (1. - k) * v.rx; q.r.2 = (1. - k) * v.rz; let (p, ry) = (q.p, q.r.1); self.b().regard = p; if k < 1. { self.g.vol.push(v); continue; } self.retirer(v.n); let c = self.eclat(v.k);
            match v.but { But::Bol => {} But::Gueule => { self.b().mach = 0.7; self.son("croque"); self.gicle(0., 1.6, -2.9, 5, c, 0.6); } But::Plat(_) => { self.poser(v.k, [v.b.0, v.b.2], ry); let y = self.y() + 0.2; self.gicle(v.b.0, y, v.b.2, 7, c, 0.75); let n = self.g.n; self.g.n += 1; self.son_de("plop", n as f64); if v.faux { self.faute(1); self.mine(Hum::Beurk, 0.9); self.son("beurk"); } } }
        }
        if self.g.vol.is_empty() && self.g.prise.is_none() && self.g.reste.iter().all(|n| *n == 0) { self.c.ranger_bols(); for i in 0..self.c.bols.len() { self.c.halo(&mut self.m, i, false, 1.); } self.fini(0.05); }
    }
    fn jeter_un(&mut self, i: usize, but: But, n: Option<N>, d: f64) {
        let k = self.com.bols[i]; let b = self.m[self.c.bols[i].g].p; let n = n.unwrap_or_else(|| self.objet(k, V(b.0, 0.5, b.2))); self.agir(); self.son("lance"); let mut faux = false;
        let c = match but { But::Gueule => V(0., 1.45, -3.), But::Bol => V(b.0, 0.3, b.2), But::Plat(l) => { if self.g.reste[i] > 0 { self.g.reste[i] -= 1; let r = self.g.reste[i]; self.compter(k, r); if r == 0 { self.fermer(i); } } else { faux = true; } let [x, z] = l.unwrap_or_else(|| Plat::place(self.g.pris, self.g.tot.max(1))); self.g.pris += 1; V(x, self.y() + self.p().hauteur(x, z), z) } };
        let (rx, rz) = (self.d.entre(-7., 7.), self.d.entre(-7., 7.)); self.g.vol.push(Vol { n, k, a: self.m[n].p, b: c, t: 0., d, h: if but == But::Bol { 0.2 } else { 1.1 }, rx, rz, but, faux });
    }
    fn fermer(&mut self, i: usize) { self.c.bols[i].ferme = true; if self.g.sel == Some(i) { let l = self.ouverts(); self.g.sel = l.iter().find(|j| self.g.reste[**j] > 0).or(l.first()).copied(); } }
    fn lacher_garniture(&mut self) {
        let Some((i, n)) = self.g.prise.take() else { return }; if self.c.bols[i].ferme { return self.retirer(n); } let d = self.doigt; let n = Some(n); let (x, z) = (d.x + d.vx * 0.04, d.z + d.vz * 0.04); if d.long < 16. { return self.jeter_un(i, But::Plat(None), n, 0.42); } if d.z < -1.55 && d.x.abs() < 2. { return self.jeter_un(i, But::Gueule, n, 0.36); }
        let r = hypot(x, z); if r < R * 1.5 || z < 0. && d.vz < -1.5 { let k = (R * 0.74 / r.max(0.01)).min(1.); return self.jeter_un(i, But::Plat(Some([x * k, z * k])), n, if d.vz < -2. { 0.34 } else { 0.2 }); } if d.vz < -1.5 { return self.jeter_un(i, But::Plat(None), n, 0.36); } self.jeter_un(i, But::Bol, n, 0.25);
    }
    /* ── Le four : enfourner, surveiller, sortir ── */
    fn cuire(&mut self, dt: f64) {
        let h = self.y(); self.g.v += dt; let v = self.g.v; if self.g.ph == E::Pret { self.au().p = V(0., h, sin(v * 4.) * 0.03); return; } self.voir(if self.g.ph == E::Sort && v > 0.15 { Vue::Table } else { Vue::Four }); let a = V(0., h, 0.);
        if self.g.ph == E::Entre { let k = doux(0., 1., v / 0.65); let b = V(FOUR.0, 0.3, 1.); self.au().p = if k > 0.55 { b.vers(FOUR, (k - 0.55) / 0.45) } else { a.vers(b, (k * 1.8).min(1.)) }; if v >= 0.65 { self.g.ph = E::Cuit; self.g.v = 0.; } }
        if self.g.ph == E::Cuit {
            self.au().p = FOUR; self.g.c += dt / self.g.duree; let c = self.g.c; let p = self.p(); p.cuit = if c < 0.92 { c * 1.08 } else { 0.994 + (c - 0.92) * 2.7 }; p.fonte = doux(0.12, 0.55, c); p.gonfle = doux(0.08, 0.65, c); if c < 0.7 { self.modeler(); } self.jauger(c / 1.3, [0.62 / 1.3, 0.95 / 1.3], [0.74 / 1.3, 0.87 / 1.3], true); if self.d.un() < dt * 20. { self.son("feu"); self.son_de("gresille", 0.7); }
            if c > 0.4 && self.d.un() < dt * 7. { self.c.vapeur(FOUR.0, 0.5, -1.2, 1, 1.); } if c > 0.97 && self.d.un() < dt * 26. { self.c.fumee(FOUR.0, 0.5, -0.9, 1); } if c > 0.74 && !self.g.fait { self.g.fait = true; self.son("cuit"); } if c > 1.3 { self.son("pouf"); self.c.fumee(FOUR.0, 0.6, -0.2, 14); self.c.etincelles(FOUR.0, 0.5, -0.6, 24, "#ff8a3a"); self.secouer(0.35); self.defourner(); }
        }
        if self.g.ph == E::Sort {
            let v = self.g.v; let k = doux(0., 1., v / 0.6); let b = V(FOUR.0 - 0.6, 0.5, 0.9); self.au().p = if k > 0.5 { b.vers(a, (k - 0.5) * 2.) } else { FOUR.vers(b, k * 2.) }; if v < 0.6 { return; } self.au().p = a; self.g.ph = E::Fin; self.son("flop"); let c = self.g.c; self.assiette();
            if c > 1.07 { self.faute(2); self.b().suie = true; self.mine(Hum::Surpris, 1.3); self.c.fumee(0., 0.4, -1., 12); } else if c > 0.95 { self.faute(1); } else if c < 0.45 { self.faute(1); self.mine(Hum::Beurk, 0.7); } else if c > 0.74 && c < 0.87 { self.parfait(0.); } self.c.vapeur(0., 0.3, 0., 8, 1.); self.fini(0.05);
        }
    }
    fn defourner(&mut self) { self.g.ph = E::Sort; self.g.v = 0.; self.sans_jauge(); self.son("enfourne"); }
    fn enfourner(&mut self) { self.agir(); if self.g.ph == E::Pret { self.g.ph = E::Entre; self.g.v = 0.; self.son("enfourne"); } else if self.g.ph == E::Cuit && self.g.c > 0.1 { self.defourner(); } }
    /* ── Ce que fait la main ── */
    pub fn bouger(&mut self, g: Geste) {
        let d = self.doigt; if !d.bas { return; } match g {
            Pate if self.g.fin <= 0. => self.racler(d.x, d.z, d.trajet), Sauce if self.g.fin <= 0. && d.trajet > 0.004 => self.napper(d.x, d.z, d.trajet), Fromage | Sucre if self.g.fin <= 0. => self.raper(g, d.x, d.z, d.trajet),
            Roule if self.g.fin <= 0. => { self.g.dx = self.g.dx * 0.7 + d.dx; self.g.dz = self.g.dz * 0.7 + d.dz; if d.trajet > 0.002 { let a = angle(self.g.dx, self.g.dz); self.rouler(d.x, d.z, a, d.trajet); } }
            Coupe(_) if !self.g.fait && self.g.fin <= 0. && self.g.r.is_none() => { let (x, z) = (d.x - d.x0, d.z - d.z0); let (a, l) = (angle(x, z), hypot(x, z)); if l > 0.1 { self.montre(O::Roulette, d.x, d.z, a); } if l > R * 1.15 && (x * d.z0 - z * d.x0).abs() / l < 0.6 { self.g.fait = true; self.trancher(a); } } _ => {}
        }
    }
    pub fn appui(&mut self, g: Geste, doigt: bool) {
        match g {
            Saute(_) => if self.g.ph == E::Pret { self.g.ph = E::Charge; self.g.c = 0.; self.g.b = 0.; } else if self.doigt.bas { self.g.x1 = self.g.x; },
            Garnit if doigt => { let Some(i) = self.bol_sous() else { return }; if self.g.prise.is_some() { return; } self.g.sel = Some(i); let b = self.m[self.c.bols[i].g].p; let n = self.objet(self.com.bols[i], V(b.0, 0.5, b.2)); self.g.prise = Some((i, n)); self.son("choix"); }
            Garnit => if let (Some(i), true) = (self.g.sel, self.g.pause <= 0.) { self.g.pause = 0.13; self.jeter_un(i, But::Plat(None), None, 0.42); }, Creme => if self.g.fin <= 0. { self.g.on = true; self.agir(); }, Four if !doigt => self.enfourner(), Sert if !doigt => self.servir(), _ => {}
        }
    }
    pub fn lache(&mut self, g: Geste, doigt: bool) {
        match g { Sauce => self.g.avant = None, Saute(_) => self.envoyer(), Garnit if doigt => self.lacher_garniture(), Coupe(_) => self.g.fait = false, Creme if self.g.on => { self.g.on = false; let c = self.g.c; if c >= 0.55 { self.son_de("plop", 6.); if c > 0.68 && c < 0.82 { self.parfait(0.); } self.refermer(); } } _ => {} }
    }
    pub fn taper(&mut self, g: Geste) { match g { Four => self.enfourner(), Sert => self.servir(), _ => {} } }
    pub fn glisser(&mut self, g: Geste, c: Touche) { match g { Four if self.g.ph == E::Pret && matches!(c, Touche::H | Touche::D) || self.g.ph == E::Cuit => if g == Four { self.enfourner() }, Sert if c == Touche::H => self.servir(), _ => {} } }
    pub fn toucher(&mut self, g: Geste, c: Touche) {
        let cote = matches!(c, Touche::G | Touche::D); match g {
            Roule if self.g.fin <= 0. => self.g.r = Some((fleche(c), 0., 0., 0.)),
            Garnit if cote => { let l = self.ouverts(); if l.is_empty() { return; } let i = l.iter().position(|i| Some(*i) == self.g.sel).unwrap_or(0) + l.len(); self.g.sel = Some(l[(if c == Touche::D { i + 1 } else { i - 1 }) % l.len()]); self.son("choix"); self.agir(); } Garnit if c == Touche::H => self.appui(g, false),
            Fromage | Sucre if cote && self.g.fin <= 0. && self.g.r.is_none() => { let a = if c == Touche::G { -1. } else { 1. }; if a == self.g.cote && self.g.rg > 0 { return; } self.g.r = Some((self.g.cote, a, [-0.05, -0.6, 0.6, -0.3, 0.35][self.g.rg % 5] * R, 0.)); self.g.rg += 1; self.g.cote = a; }
            Four if !cote => self.enfourner(), Coupe(n) if self.g.r.is_none() && self.g.fin <= 0. => self.g.r = Some((PI / 4. + self.g.rg as f64 * PI / n as f64, 0., 0., 0.)), Sert if c == Touche::H => self.servir(), _ => {}
        }
    }
    /// où la main montre le geste : place sur la table, et si elle appuie
    pub fn montrer(&self, g: Geste, t: f64) -> Option<[f64; 4]> {
        let bas = |b: bool| if b { 1. } else { 0. }; Some(match g {
            Pate => [cos(t * 4.2) * 0.85, 0., sin(t * 4.2) * 0.85, 1.], Sauce => { let u = (t * 0.55) % 1.; let r = 0.15 + u * 0.75; [cos(u * 15.) * r, 0., sin(u * 15.) * r, 1.] } Roule => { let k = sin(t * 5.) * 0.9; if (t / 2.5).floor() % 2. > 0. { [k, 0., 0., 1.] } else { [0., 0., k, 1.] } }
            Saute(_) => { let k = t % 1.5; [0., 0.1, 0.4 + if k < 0.75 { 0. } else { -(k - 0.75) * 1.6 }, bas(k < 0.75)] } Garnit => { let i = (0..self.com.bols.len()).find(|j| self.g.reste[*j] > 0 && !self.c.bols[*j].ferme).unwrap_or(0); let b = self.m[self.c.bols[i].g].p; let k = (t % 1.3) / 1.3; let m = doux(0.25, 0.75, k); [b.0 * (1. - m * 0.8), 0., b.2 * (1. - m), bas(k > 0.12 && k < 0.75)] }
            Fromage | Sucre => [sin(t * 8.) * 0.8, 0., sin(t * 1.3) * 0.5, 1.], Creme => [0., 0.1, 0.5, bas(t % 1.6 < 1.1)], Four => { let k = (t % 1.2) / 1.2; if self.g.ph == E::Pret { [0., 0., 0.7 - k * 1.7, bas(k < 0.7)] } else if self.g.ph == E::Cuit && self.g.c > 0.7 { [FOUR.0, 0., 0.3 + k, bas(k < 0.7)] } else { return None; } }
            Coupe(n) => { let k = (t % 1.1) / 1.1; let a = 0.78 + self.g.rg as f64 * PI / n as f64; let m = (k * 2. - 1.) * 1.3; [cos(a) * m, 0., -sin(a) * m, bas(k > 0.1 && k < 0.9)] } Sert => { let k = (t % 1.1) / 1.1; [0., 0., 0.9 - k * 2.4, bas(k < 0.75)] }
        })
    }
    /// un joueur automatique ; `rate` : sa part de gestes ratés
    pub fn robot(&mut self, g: Geste) {
        let n = self.np; if self.g.robot.is_none() && matches!(g, Saute(_) | Creme | Four) && !(g == Creme && self.g.c <= 0. || matches!(g, Saute(_)) && self.g.ph != E::Charge || g == Four && self.g.ph != E::Cuit) { let r = self.rate(); self.g.robot = Some(match g { Saute(_) => if r { 0.95 } else { 0.6 }, Creme => if r { 2. } else { 0.75 }, _ => if r { 1.2 } else { 0.8 } }); } let but = self.g.robot.unwrap_or(9.);
        match g {
            Pate | Sauce => self.tenues[Touche::D as usize] = true, Roule => if n % 16 == 0 { self.toucher(g, [Touche::G, Touche::H, Touche::D, Touche::B][(n / 16) % 4]); },
            Saute(_) => { if self.g.fait { return; } match self.g.ph { E::Pret => self.espace(true), E::Charge if self.g.c > but => { self.g.robot = None; self.espace(false); } E::Vol | E::Chute => { let e = self.g.xl - self.g.x; if e.abs() > 0.1 { self.tenues[if e > 0. { Touche::D } else { Touche::G } as usize] = true; } } _ => {} } }
            Garnit => { if n % 18 != 0 { return; } if self.rate() && self.d.un() < 0.3 { return self.appui(g, false); } if self.g.sel.is_some_and(|i| self.g.reste[i] > 0) { self.appui(g, false); } else { self.toucher(g, Touche::D); } }
            Fromage | Sucre => if n % 14 == 0 { self.toucher(g, if n % 28 != 0 { Touche::G } else { Touche::D }); }, Creme => if !self.g.on && self.g.fin <= 0. { self.espace(true); } else if self.g.c > but { self.espace(false); },
            Four => if self.g.ph == E::Pret || self.g.ph == E::Cuit && self.g.c > but { self.espace(true); self.espace(false); }, Coupe(_) => if n % 20 == 0 { self.toucher(g, Touche::D); }, Sert => if self.g.v > 0.3 { self.espace(true); self.espace(false); }
        }
    }
}
