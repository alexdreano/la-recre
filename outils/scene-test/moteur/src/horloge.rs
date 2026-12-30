//! Le temps d'un jeu : des pas toujours égaux, quel que soit l'écran. Même suite de touches, même résultat partout.
/// jamais plus que cela rattrapé d'un coup : après un arrêt, le jeu reprend, il ne court pas
pub const RATTRAPE: f64 = 0.1;
#[derive(Clone, Copy, Debug)] pub struct Horloge { pas: f64, reste: f64 }
impl Horloge {
    pub fn nouvelle(pas: f64) -> Horloge { Horloge { pas, reste: 0. } }
    /// `faire` une fois par pas écoulé. Rend où l'on en est entre le dernier pas et le suivant, de 0 à 1 : de quoi dessiner entre les deux
    pub fn avancer(&mut self, dt: f64, mut faire: impl FnMut(f64)) -> f64 {
        if dt.is_finite() { self.reste += dt.clamp(0., RATTRAPE); } while self.reste >= self.pas { self.reste -= self.pas; faire(self.pas); } self.reste / self.pas
    }
}
/// un hasard rejouable : même graine, même suite, sur tous les appareils
#[derive(Clone, Debug)] pub struct De(u64);
impl De {
    pub fn nouveau(graine: u64) -> De { De(graine.wrapping_mul(0x9e37_79b9_7f4a_7c15) ^ 0x1234_5678_9abc_def1) }
    /// de 0 (compris) à 1 (exclu)
    pub fn un(&mut self) -> f64 { self.0 = self.0.wrapping_add(0x9e37_79b9_7f4a_7c15); let mut z = self.0; z = (z ^ (z >> 30)).wrapping_mul(0xbf58_476d_1ce4_e5b9); z = (z ^ (z >> 27)).wrapping_mul(0x94d0_49bb_1331_11eb); ((z ^ (z >> 31)) >> 11) as f64 / (1u64 << 53) as f64 }
    pub fn entre(&mut self, a: f64, b: f64) -> f64 { a + (b - a) * self.un() }
}
#[cfg(test)] mod essais { use super::*;
    #[test] fn meme_nombre_de_pas_a_toutes_les_cadences() { for ips in [24., 30., 60., 90., 144.] { let mut h = Horloge::nouvelle(1. / 120.); let mut n = 0; for _ in 0..(ips * 10.) as usize { let a = h.avancer(1. / ips, |_| n += 1); assert!((0. ..1.0001).contains(&a)); } assert!((1199..=1200).contains(&n), "{ips} : {n}"); } }
    #[test] fn un_long_arret_ne_se_rattrape_pas() { let mut h = Horloge::nouvelle(0.01); let mut n = 0; h.avancer(30., |_| n += 1); h.avancer(f64::NAN, |_| n += 1); assert!(n <= 10); }
    #[test] fn le_hasard_se_rejoue() { let (mut a, mut b) = (De::nouveau(7), De::nouveau(7)); let mut m = 0.; for _ in 0..1000 { let v = a.un(); assert_eq!(v, b.un()); m += v; } assert!((m / 1000. - 0.5).abs() < 0.05); }
}
