//! Les cartes dorées : gagner la Grande Coupe permet d'en dorer une et de lui choisir un des deux pouvoirs en plus.
use crate::{cartes::*, regles::*};
/// le moment où le plus se produit : chaque fois que la carte lance son pouvoir, au départ de la manche, à chaque coup ordinaire qui touche, quand elle s'endort, quand elle se relève
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Quand { Pouvoir, Debut, Coup, Dodo, Releve }
/// k remplace les réglages du pouvoir d'origine ; quand : rien, si la dorure ne change que ses règles
#[derive(Clone, Copy, Debug, Default)] pub struct Doree { pub quand: Option<Quand>, pub k: Option<[f64; 3]>, pub vies: Option<u32>, pub loin: bool }
/// `or` : 1 ou 2
pub fn doree(id: usize, or: usize) -> Doree {
    let r = Doree::default(); let q = |q| Doree { quand: Some(q), ..r }; use Quand::*;
    match (CARTES[id].id, or) { ("herisson", 1) => Doree { loin: true, ..r }, ("grenouille", 1) => Doree { k: Some([1.25, 4., 0.]), ..r }, ("lapin", 1) => Doree { k: Some([1., 4., 0.]), ..r }, ("chat", 1) => Doree { vies: Some(2), ..r }, ("flamant", 2) => Doree { k: Some([0.5, 6.5, 0.]), ..r }, ("herisson" | "tortue" | "girafe", 2) => q(Debut), ("castor", 2) => q(Dodo), ("chat", 2) => q(Releve), ("girafe", 1) => q(Coup), _ => q(Pouvoir) }
}
impl Combat {
    fn face(&self, u: usize) -> Vec<usize> { self.camp(1 - self.u[u].i) } fn amis(&self, u: usize) -> Vec<usize> { self.camp(self.u[u].i) }
    fn voisins(&self, u: usize) -> Vec<usize> { let a = &self.u[u]; self.amis(u).into_iter().filter(|w| { let b = &self.u[*w]; *w != u && if b.der == a.der { b.col.abs_diff(a.col) == 1 } else { b.col == a.col } }).collect() }
    fn fatigues(&self, mut l: Vec<usize>) -> Vec<usize> { let p = |w: &usize| self.u[*w].pv / self.u[*w].max; l.sort_by(|a, b| p(a).total_cmp(&p(b))); l }
    fn costauds(&self, mut l: Vec<usize>) -> Vec<usize> { let p = |w: &usize| self.u[*w].f / self.u[*w].c().cad; l.sort_by(|a, b| p(b).total_cmp(&p(a))); l }
    fn devant_de(&self, l: Vec<usize>) -> Vec<usize> { let d: Vec<usize> = l.iter().copied().filter(|w| !self.u[*w].der).collect(); if d.is_empty() { l } else { d } }
    fn derriere_de(&self, l: Vec<usize>) -> Vec<usize> { l.into_iter().filter(|w| self.u[*w].der).collect() }
    fn muscler(&mut self, w: usize, k: f64) { let x = &mut self.u[w]; x.f += x.f0 * k; self.dire(Evt::Force { v: w }); }
    fn tape(&mut self, u: usize, l: Vec<usize>, k: f64, d: f64) { for (j, w) in l.into_iter().enumerate() { self.apres(d + j as f64 * 0.08, move |c| { let n = c.u[u].f * k; c.touche(Some(u), w, n, FORT); }); } }
    fn tous(&mut self, d: f64, l: Vec<usize>, f: impl Fn(&mut Combat, usize) + 'static) { self.apres(d, move |c| for w in &l { f(c, *w); }); }
    /// ce que fait la dorure : u la carte, v celui qu'elle vise, l ceux que son pouvoir touche
    pub fn effet(&mut self, u: usize, v: usize, l: &[usize]) {
        let kp = self.u[u].kp; let autres = |c: &Combat, m: Vec<usize>| -> Vec<usize> { let _ = c; m.into_iter().filter(|w| !l.contains(w)).collect() };
        match (self.u[u].c().id, self.u[u].or) {
            ("ecureuil", 1) => { let w = autres(self, self.face(u)); self.tape(u, w, 0.5, 0.55); } ("ecureuil", _) => self.apres(0.6, move |c| { let n = 34. * c.u[u].kp; c.soin(u, n); }),
            ("herisson", _) => for w in self.voisins(u) { self.protege(w, 22. * kp); },
            ("grenouille", _) => self.tous(0.8, l.to_vec(), |c, w| { c.u[w].lent = 3.; c.u[w].lent_k = 0.4; }),
            ("canard", 1) => if let Some(w) = autres(self, self.fatigues(self.amis(u))).first().copied() { self.apres(0.5, move |c| c.soin(w, 30. * kp)); }, ("canard", _) => self.tous(0.5, l.to_vec(), move |c, w| c.protege(w, 17. * kp)),
            ("lapin", _) => self.u[u].vit += 0.16,
            ("singe", 1) => if let Some(w) = autres(self, self.face(u)).first().copied() { self.apres(0.55, move |c| c.figer(w, 1.2)); }, ("singe", _) => self.apres(0.6, move |c| c.muscler(u, 0.25)),
            ("souris", 1) => if let Some(w) = self.costauds(self.amis(u)).into_iter().find(|w| *w != u) { self.apres(0.6, move |c| c.muscler(w, 0.16)); }, ("souris", _) => self.apres(0.6, move |c| c.soin(u, 26. * kp)),
            ("tortue", 1) => self.apres(0.3, move |c| for w in c.voisins(u) { c.protege(w, 13. * kp); }), ("tortue", _) => self.protege(u, 62. * kp),
            ("renard", 1) => if let Some(w) = autres(self, self.fatigues(self.face(u))).first().copied() { self.tape(u, vec![w], 0.9, 0.55); }, ("renard", _) => self.apres(0.6, move |c| c.protege(u, 13. * kp)),
            ("cochon", 1) => self.apres(0.5, move |c| for w in c.voisins(u) { c.soin(w, 17. * kp); }), ("cochon", _) => self.apres(0.6, move |c| c.muscler(u, 0.3)),
            ("castor", 1) => { let l = l.to_vec(); self.apres(0.4, move |c| for w in c.amis(u) { if !l.contains(&w) { c.protege(w, 28. * kp); } }); } ("castor", _) => for w in self.amis(u) { self.protege(w, 34. * kp); },
            ("kangourou", 1) => { let w = self.devant_de(self.face(u)).into_iter().filter(|w| *w != v).collect(); self.tape(u, w, 0.6, 0.55); } ("kangourou", _) => self.apres(0.55, move |c| c.figer(v, 1.3)),
            ("mouton", 1) => if let Some(w) = self.costauds(self.face(u)).into_iter().find(|w| *w != v) { self.apres(0.5, move |c| c.figer(w, 1.3)); }, ("mouton", _) => self.apres(0.5, move |c| for w in c.amis(u) { c.soin(w, 11. * kp); }),
            ("loutre", 1) => { let f = self.face(u); if let Some(w) = f.iter().find(|w| self.u[**w].col != self.u[v].col) { let k = self.u[*w].col; let m = f.iter().copied().filter(|x| self.u[*x].col == k).collect(); self.tape(u, m, 0.8, 0.55); } } ("loutre", _) => self.apres(0.6, move |c| for w in c.voisins(u) { c.soin(w, 19. * kp); }),
            ("hibou", 1) => if let Some(w) = autres(self, self.costauds(self.face(u))).first().copied() { self.apres(0.5, move |c| c.figer(w, 1.3)); }, ("hibou", _) => self.apres(0.5, move |c| for w in c.amis(u) { let w = &mut c.u[w]; w.fige = 0.; w.elan = 3.; w.elan_k = 0.3; }),
            ("girafe", 1) => if let Some(w) = self.face(u).into_iter().find(|w| *w != v && self.u[*w].der == self.u[v].der) { let n = self.u[u].f * 0.38; self.touche(Some(u), w, n, Coup { tir: true, ..COUP }); }, ("girafe", _) => { let f = self.face(u); let d = self.derriere_de(f.clone()); self.tape(u, if d.is_empty() { f } else { d }, 1.1, 0.55); }
            ("pingouin", 1) => self.apres(0.5, move |c| for w in c.derriere_de(c.face(u)) { c.u[w].lent = 3.; c.u[w].lent_k = 0.35; }), ("pingouin", _) => self.apres(0.4, move |c| c.protege(u, 17. * kp)),
            ("chat", _) => for w in self.devant_de(self.face(u)) { self.figer(w, 1.8); },
            ("ours", 1) => self.apres(0.5, move |c| for w in c.amis(u) { c.soin(w, 11. * kp); }), ("ours", _) => if let Some(w) = self.devant_de(self.face(u)).into_iter().find(|w| *w != v) { self.apres(0.5, move |c| { let n = c.u[u].f; c.touche(Some(u), w, n, FORT); c.figer(w, 1.1); }); },
            ("flamant", _) => self.apres(0.4, move |c| for w in c.amis(u) { c.muscler(w, 0.08); }),
            ("vache", 1) => self.apres(0.5, move |c| for w in c.amis(u) { c.protege(w, 9. * kp); }), ("vache", _) => { let w = self.costauds(self.amis(u))[0]; self.apres(0.5, move |c| c.muscler(w, 0.2)); }
            ("panda", 1) => self.apres(0.5, move |c| for w in c.voisins(u) { c.soin(w, 18. * kp); }), ("panda", _) => self.apres(0.7, move |c| { let w = if c.u[v].ko { c.cible(u).unwrap_or(v) } else { v }; let n = c.u[u].f * 1.3; c.touche(Some(u), w, n, Coup { gros: true, ..FORT }); }),
            ("cerf", 1) => self.apres(0.5, move |c| for w in c.amis(u) { c.soin(w, 11. * kp); }), ("cerf", _) => { let l = self.devant_de(self.face(u)); self.tape(u, l, 0.85, 0.55); }
            ("elephant", 1) => { let l = l.to_vec(); self.apres(0.5, move |c| for w in c.face(u) { if !l.contains(&w) { c.figer(w, 0.6); } }); } ("elephant", _) => self.apres(0.6, move |c| for w in c.amis(u) { c.soin(w, 12. * kp); }),
            _ => {}
        }
    }
}
