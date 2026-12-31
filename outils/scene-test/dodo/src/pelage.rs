//! Une partie du corps : peau, poils et mousse, qui partagent les mêmes sommets. Chacun se souvient de ce qui lui arrive.
//! `e` : boue, mousse, eau, poil gonflé ; `f` : purée, puis sens du poil ; `g` : le grain, et la longueur du poil. Quatre nombres par sommet.
use vivant::*;
#[derive(Clone, Copy, Default, Debug)] pub struct Etat { pub boue: f64, pub mousse: f64, pub mouille: f64, pub gonfle: f64, pub puree: f64, pub n: f64 }
pub struct Morceau { pub peau: N, pub poil: Option<N>, pub mousse: Option<N>, pub zone: String, pub e: Vec<f32>, pub f: Vec<f32>, pub g: Vec<f32>, long0: Vec<f32>, pub n: usize, pub touche: bool, sale: bool, pub rase: bool, somme: Etat }
impl Morceau {
    pub fn nouveau(m: &mut Monde, peau: N, poil: Option<N>, mousse: Option<N>, zone: &str) -> Morceau { let mut g = m.forme_de(peau).attributs["grain"].v.clone(); let n = g.len() / 4; // le relevé laisse vide un grain qui n'est que la place du sommet
        if g.iter().enumerate().all(|(i, v)| i % 4 == 3 || *v == 0.) { let p = m.forme_de(peau).attributs["position"].v.clone(); for (g, p) in g.chunks_exact_mut(4).zip(p.chunks_exact(3)) { g[..3].copy_from_slice(p); } } for o in [Some(peau), poil].into_iter().flatten() { m.forme_de(o).sommets("grain").copy_from_slice(&g); } Morceau { peau, poil, mousse, zone: zone.into(), e: vec![0.; n * 4], f: vec![0.; n * 4], long0: g.clone(), g, n, touche: true, sale: true, rase: false, somme: Etat::default() } }
    /// `f(i, k, e, f)` modifie les sommets proches du point `w` du monde ; `i` : le rang de ses quatre nombres ; `k` : 1 au centre, 0 au bord
    pub fn peindre(&mut self, m: &mut Monde, w: V, r: f64, f: &mut impl FnMut(usize, f32, &mut [f32], &mut [f32])) -> usize {
        let place = m[self.peau].monde; let q = point(&inverse(&place), w); let e = (0..3).map(|c| V(place[c * 4], place[c * 4 + 1], place[c * 4 + 2]).long()).fold(0., f64::max); let r2 = ((r / e) * (r / e)) as f32; let q = [q.0 as f32, q.1 as f32, q.2 as f32]; let mut n = 0;
        for (i, p) in m.forme_de(self.peau).attributs["position"].v.chunks_exact(3).enumerate() { let d = (p[0] - q[0]).powi(2) + (p[1] - q[1]).powi(2) + (p[2] - q[2]).powi(2); if d < r2 { let k = 1. - d / r2; f(i * 4, k * k * (3. - 2. * k), &mut self.e, &mut self.f); n += 1; } } if n > 0 { self.change(); } n
    }
    pub fn partout(&mut self, mut f: impl FnMut(usize, &mut [f32], &mut [f32])) { for i in 0..self.n { f(i * 4, &mut self.e, &mut self.f); } self.change(); }
    pub fn change(&mut self) { self.touche = true; self.sale = true; }
    pub fn compter(&mut self, m: &mut Monde) -> Etat { if self.touche { self.touche = false; let mut s = Etat { n: self.n as f64, ..Etat::default() }; for (e, f) in self.e.chunks_exact(4).zip(self.f.chunks_exact(4)) { if e[0] > 0.3 { s.boue += 1.; } if e[1] > 0.15 { s.mousse += 1.; } s.mouille += e[2] as f64; s.gonfle += e[3] as f64; if f[0] > 0.3 { s.puree += 1.; } } self.somme = s; if let Some(o) = self.mousse { m[o].vu = s.mousse > 0.; } } self.somme }
    /// le poil retrouve sa longueur
    pub fn repousser(&mut self) { self.g.copy_from_slice(&self.long0); self.rase = true; }
    /// l'étoffe couche le poil des sommets que `f(grain)` désigne : il est multiplié par le nombre rendu
    pub fn raser(&mut self, mut f: impl FnMut(usize, &[f32]) -> Option<f32>) { for (i, g) in self.g.chunks_exact_mut(4).enumerate() { if let Some(k) = f(i, g) { g[3] *= k; } } self.rase = true; }
    /// donne à la carte graphique ce qui a changé
    pub fn verser(&mut self, m: &mut Monde) {
        let (a, b) = (std::mem::take(&mut self.sale), std::mem::take(&mut self.rase)); if !a && !b { return; }
        for n in [Some(self.peau), self.poil].into_iter().flatten() { let f = m.forme_de(n); if a { for (nom, v) in [("etat", &self.e), ("etat2", &self.f)] { if f.attributs.contains_key(nom) { f.sommets(nom).copy_from_slice(v); } } } if b { f.sommets("grain").copy_from_slice(&self.g); } }
    }
}
