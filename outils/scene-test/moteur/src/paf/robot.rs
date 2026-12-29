//! Un joueur automatique, plus ou moins adroit : il ne voit que ce que voit un joueur, et n'agit que par les touches. Sert à mesurer la difficulté et à jouer les matchs des contrôles.
use super::regles::*;
/// hasard simple et rejouable
pub struct De(u64);
impl De {
    pub fn nouveau(graine: u64) -> De { De((graine * 7919 + 13) % 2147483647) }
    pub fn tirer(&mut self) -> f64 { self.0 = self.0 * 16807 % 2147483647; self.0 as f64 / 2147483647. }
}
/// `adresse` de 0 à 1 : réaction, précision de la place et du moment, coups croisés
pub struct Robot { adresse: f64, de: De, vu: u32, ecart: [f64; 3], retard: f64, presse: f64, attend: f64, vise: f64 }
impl Robot {
    pub fn nouveau(adresse: f64, graine: u64) -> Robot { Robot { adresse, de: De::nouveau(graine * 13 + 5), vu: 0, ecart: [0.; 3], retard: 0., presse: 0., attend: 0., vise: 0. } }
    /// les touches de cette image, et la frappe s'il appuie. `dt` : durée de l'image
    pub fn jouer(&mut self, m: &Match, dt: f64) -> (Touches, Option<Coup>) {
        let (mut t, mut frappe) = (Touches::default(), None);
        if m.balle.tient == Some(0) { self.attend += dt; if self.attend > 0.5 { self.attend = 0.; frappe = Some(Coup::Rien); } }
        if !m.repere.vu || m.phase != Phase::Jeu { return (t, frappe); }
        if self.vu != m.echange {
            self.vu = m.echange; let k = 1. - self.adresse; for (e, l) in self.ecart.iter_mut().zip([1.6, 1.6, 0.4]) { *e = (self.de.tirer() * 2. - 1.) * k * l; }
            self.retard = k * 0.45; self.presse = 0.; self.vise = if self.de.tirer() < self.adresse { if m.joueurs[1].p[0] > 0. { -1. } else { 1. } } else { (self.de.tirer() * 3.).floor() - 1. };
        }
        self.retard -= dt; self.presse -= dt; let me = m.joueurs[0].p; let (x, z) = (m.repere.p[0] + self.ecart[0] - me[0], m.repere.p[2] + 0.3 + self.ecart[1] - me[2]);
        if m.repere.u < 0.2 + self.ecart[2] && self.presse <= 0. { self.presse = 0.5; frappe = Some(if self.de.tirer() < 0.08 { Coup::Lob } else { Coup::Rien }); }
        if self.presse > 0.1 { t.gauche = self.vise < 0.; t.droite = self.vise > 0.; } else if self.retard < 0. { t = Touches { gauche: x < -0.5, droite: x > 0.5, haut: z < -0.5, bas: z > 0.5 }; }
        (t, frappe)
    }
}
