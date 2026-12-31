//! Coupe un contour sans trou en triangles, dans le même ordre que Three.js (« earcut » de Mapbox, licence ISC) : une couleur donnée point par point s'étale alors pareil.
type P = [f64; 2];
#[derive(Clone, Copy)] struct Point { i: usize, p: P, av: usize, ap: usize }
struct Boucle { l: Vec<Point>, f: Vec<[usize; 3]> }
fn dans(a: P, b: P, c: P, p: P) -> bool { let k = |a: P, b: P| (a[0] - p[0]) * (b[1] - p[1]) >= (b[0] - p[0]) * (a[1] - p[1]); k(c, a) && k(a, b) && k(b, c) }
fn aire(p: P, q: P, r: P) -> f64 { (q[1] - p[1]) * (r[0] - q[0]) - (q[0] - p[0]) * (r[1] - q[1]) }
fn signe(v: f64) -> i8 { (v > 0.) as i8 - (v < 0.) as i8 }
fn sur(p: P, q: P, r: P) -> bool { (0..2).all(|k| q[k] <= p[k].max(r[k]) && q[k] >= p[k].min(r[k])) }
fn croisent(p: P, q: P, r: P, s: P) -> bool { let (a, b, c, d) = (signe(aire(p, q, r)), signe(aire(p, q, s)), signe(aire(r, s, p)), signe(aire(r, s, q))); a != b && c != d || a == 0 && sur(p, r, q) || b == 0 && sur(p, s, q) || c == 0 && sur(r, p, s) || d == 0 && sur(r, q, s) }
impl Boucle {
    fn p(&self, k: usize) -> P { self.l[k].p } fn av(&self, k: usize) -> usize { self.l[k].av } fn ap(&self, k: usize) -> usize { self.l[k].ap } fn coin(&self, k: usize) -> f64 { aire(self.p(self.av(k)), self.p(k), self.p(self.ap(k))) }
    fn oter(&mut self, k: usize) { let Point { av, ap, .. } = self.l[k]; self.l[ap].av = av; self.l[av].ap = ap; }
    fn garder(&mut self, a: usize, b: usize, c: usize) { self.f.push([a, b, c].map(|k| self.l[k].i)); }
    /// retire les points confondus ou alignés
    fn filtrer(&mut self, debut: usize, fin: usize) -> usize { let (mut p, mut fin) = (debut, fin); loop { if self.p(p) == self.p(self.ap(p)) || self.coin(p) == 0. { self.oter(p); p = self.av(p); fin = p; if p == self.ap(p) { return fin; } } else { p = self.ap(p); if p == fin { return fin; } } } }
    fn oreille(&self, k: usize) -> bool { if self.coin(k) >= 0. { return false; } let fin = self.av(k); let (a, b, c) = (self.p(fin), self.p(k), self.p(self.ap(k))); let mut p = self.ap(self.ap(k)); while p != fin { if dans(a, b, c, self.p(p)) && self.coin(p) >= 0. { return false; } p = self.ap(p); } true }
    fn couper(&mut self, k: usize, passe: u8) {
        let (mut k, mut arret) = (k, k); while self.av(k) != self.ap(k) { let (a, c) = (self.av(k), self.ap(k)); if self.oreille(k) { self.garder(a, k, c); self.oter(k); k = self.ap(c); arret = k; continue; } k = c; if k == arret { match passe { 0 => { let k = self.filtrer(k, k); self.couper(k, 1); } 1 => { let k = self.filtrer(k, k); let k = self.denouer(k); self.couper(k, 2); } _ => self.partager(k) } return; } }
    }
    /// deux bords voisins qui se croisent
    fn denouer(&mut self, k: usize) -> usize { let (mut debut, mut p) = (k, k); loop { let (a, n) = (self.av(p), self.ap(p)); let b = self.ap(n); if self.p(a) != self.p(b) && croisent(self.p(a), self.p(p), self.p(n), self.p(b)) && self.dedans(a, b) && self.dedans(b, a) { self.garder(a, p, b); self.oter(p); self.oter(n); debut = b; p = b; } p = self.ap(p); if p == debut { return self.filtrer(p, p); } } }
    /// coupe le contour en deux par une diagonale
    fn partager(&mut self, debut: usize) { let mut a = debut; loop { let mut b = self.ap(self.ap(a)); while b != self.av(a) { if self.l[a].i != self.l[b].i && self.diagonale(a, b) { let c = self.fendre(a, b); let n = self.ap(a); let a = self.filtrer(a, n); let n = self.ap(c); let c = self.filtrer(c, n); self.couper(a, 0); self.couper(c, 0); return; } b = self.ap(b); } a = self.ap(a); if a == debut { return; } } }
    fn fendre(&mut self, a: usize, b: usize) -> usize { let (a2, b2) = (self.l.len(), self.l.len() + 1); let (an, bp) = (self.ap(a), self.av(b)); self.l.push(Point { av: b2, ap: an, ..self.l[a] }); self.l.push(Point { av: bp, ap: a2, ..self.l[b] }); self.l[a].ap = b; self.l[b].av = a; self.l[an].av = a2; self.l[bp].ap = b2; b2 }
    fn dedans(&self, a: usize, b: usize) -> bool { let (p, q, av, ap) = (self.p(a), self.p(b), self.p(self.av(a)), self.p(self.ap(a))); if aire(av, p, ap) < 0. { aire(p, q, ap) >= 0. && aire(p, av, q) >= 0. } else { aire(p, q, av) < 0. || aire(p, ap, q) < 0. } }
    fn tour(&self, a: usize) -> impl Iterator<Item = usize> { let mut p = Some(a); std::iter::from_fn(move || { let r = p?; let n = self.ap(r); p = (n != a).then_some(n); Some(r) }) }
    fn diagonale(&self, a: usize, b: usize) -> bool {
        let i = |k: usize| self.l[k].i; let (ia, ib) = (i(a), i(b)); if i(self.ap(a)) == ib || i(self.av(a)) == ib { return false; } let (pa, pb) = (self.p(a), self.p(b)); if self.tour(a).any(|p| { let n = self.ap(p); i(p) != ia && i(n) != ia && i(p) != ib && i(n) != ib && croisent(self.p(p), self.p(n), pa, pb) }) { return false; }
        let milieu = || { let m = [(pa[0] + pb[0]) / 2., (pa[1] + pb[1]) / 2.]; self.tour(a).filter(|p| { let (p, n) = (self.p(*p), self.p(self.ap(*p))); (p[1] > m[1]) != (n[1] > m[1]) && m[0] < (n[0] - p[0]) * (m[1] - p[1]) / (n[1] - p[1]) + p[0] }).count() % 2 == 1 }; let bp = self.p(self.av(b));
        self.dedans(a, b) && self.dedans(b, a) && milieu() && (aire(self.p(self.av(a)), pa, bp) != 0. || aire(pa, bp, pb) != 0.) || pa == pb && self.coin(a) > 0. && self.coin(b) > 0.
    }
}
/// les triangles, par rang de point
pub fn trianguler(c: &[P]) -> Vec<[usize; 3]> {
    let n = c.len(); if n < 3 { return vec![]; } let s: f64 = (0..n).map(|i| { let (a, b) = (c[i], c[(i + n - 1) % n]); (b[0] - a[0]) * (a[1] + b[1]) }).sum(); let ordre: Vec<usize> = if s > 0. { (0..n).collect() } else { (0..n).rev().collect() };
    let mut b = Boucle { l: ordre.iter().enumerate().map(|(k, i)| Point { i: *i, p: c[*i], av: (k + n - 1) % n, ap: (k + 1) % n }).collect(), f: vec![] }; let mut k = n - 1; if b.p(k) == b.p(0) { b.oter(k); k = 0; } b.couper(k, 0); b.f
}
