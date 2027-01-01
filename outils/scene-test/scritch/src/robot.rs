//! Un enfant qui touche à tout : il dessine, change d'outil, lance des objets, retourne sa feuille. Pour les essais, et quand personne ne joue.
use crate::*; const MOI: i32 = -9;
pub struct Robot { de: De, chemin: Vec<[f64; 2]>, k: usize, t: f64, adresse: f64, pub gestes: u32 }
impl Robot {
    /// `adresse` : de 0 (des gribouillis) à 1 (des courbes amples)
    pub fn nouveau(graine: u64, adresse: f64) -> Robot { Robot { de: De::nouveau(graine), chemin: vec![], k: 0, t: 0.4, adresse, gestes: 0 } }
    pub(crate) fn jouer(mut self, p: &mut Partie, dt: f64) -> Robot {
        if p.ecran == Ecran::Accueil { if !p.occupe() { p.commencer((self.de.un() * 6.) as usize); } return self; } if p.ecran != Ecran::Jeu { return self; } let t = p.t * 1000.;
        if self.k < self.chemin.len() { let [x, y] = self.chemin[self.k]; if self.k == 0 { p.appuyer(MOI, x, y, 0, t, None); } else { p.glisser(MOI, x, y, 0, t, None); } self.k += 1; if self.k == self.chemin.len() { p.lever(MOI, false); self.gestes += 1; } return self; }
        self.t -= dt; if self.t > 0. || p.occupe() { return self; } self.t = self.de.entre(0.1, 0.5); if p.en_spectacle() { if self.de.un() < 0.05 || p.spect.is_some_and(|s| s.fin) { p.a_toi(); } return self; } let r = self.de.un(); self.chemin.clear(); self.k = 0; let d = &mut self.de; let [l, h] = p.dims;
        if r < 0.55 { let n = if d.un() < 0.2 { 1 } else { d.entre(12., 60.) as usize }; let (mut x, mut y, mut a) = (d.entre(-0.45, 0.45) * l, d.entre(-0.45, 0.45) * h, d.un() * 6.283); let q = d.entre(-0.2, 0.2); for _ in 0..n { self.chemin.push(p.ecran_de(x, y)); a += q + d.entre(-1., 1.) * (1. - self.adresse); x += cos(a) * 0.16; y += sin(a) * 0.16; if x.abs() > l * 0.55 || y.abs() > h * 0.55 { a += 2.5; } } }
        else if r < 0.75 { let i = (d.un() * 12.) as usize; let v = p.at.cam.projeter(p.ph.objets[i].pos); self.chemin.push([v.0, v.1]); if d.un() < 0.4 { let b = [d.entre(-0.9, 0.9), d.entre(-0.9, 0.9)]; for k in 1..14 { let k = k as f64 / 13.; self.chemin.push([mel(v.0, b[0], k), mel(v.1, b[1], k)]); } } }
        else if r < 0.88 { let i = (d.un() * 16.) as usize; let k = p.palette(); let q = if i < 12 { k.godet(i) } else if i < 15 { k.taille(i - 12) } else { [0.; 2] }; let w = if i == 15 { p.boc_p + V(0., 0.5, 0.) } else { p.pal_p + V(q[0], 0.25, q[1]) * p.pal_k }; let v = p.at.cam.projeter(w); self.chemin.push([v.0, v.1]); } else if r < 0.93 { p.annuler(); } else if r < 0.95 { p.retablir(); } else if r < 0.97 { p.neuve(); } else if r < 0.985 { let s = (d.un() * 6.) as usize; p.changer(s); } else if r < 0.99 { p.ranger(); } else { let i = (d.un() * 10.) as usize; p.montrer(i); } self
    }
}
