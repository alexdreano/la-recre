//! Les cinq mondes, dessinés pas à pas de gauche à droite, sans image. Chaque tronçon (sol, pente, trou…) pose son repère : les objets qui suivent se placent par rapport à son début et à sa hauteur.
//! Après un changement : `cargo test --profile rapide` vérifie que tout reste atteignable, puis le décor se relève de nouveau.
use std::collections::HashMap;
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Sorte { Fixe, Va, Roue, Dalle, Fanion, Lum } #[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Espece { Pompon, Sauteur, Bogue, Bourdon }
/// une plateforme ; `mx`, `ex` : le milieu et l'étendue de tout son trajet
#[derive(Clone, Copy, Debug)] pub struct Plate { pub k: Sorte, pub x: f64, pub y: f64, pub w: f64, pub ax: f64, pub ay: f64, pub per: f64, pub ph: f64, pub r: f64, /// la fleur qui l'allume (ponts de lumière) ; la couleur (fanions)
    pub n: usize, pub rang: f64, pub mx: f64, pub ex: f64 }
#[derive(Clone, Copy, Debug)] pub struct Champi { pub x: f64, pub y: f64, pub r: f64, pub h: f64 }
#[derive(Clone, Copy, Debug)] pub struct Bete { pub k: Espece, pub x0: f64, pub x1: f64, pub y: f64, pub r: f64, pub h: f64, pub v: f64, pub ph: f64, pub ax: f64, pub ay: f64, pub per: f64, pub mx: f64, pub ex: f64 }
#[derive(Clone, Copy, Debug)] pub struct Vent { pub x: f64, pub y: f64, pub w: f64, pub h: f64, pub fx: f64, pub fy: f64, pub per: f64 }
#[derive(Clone, Copy, Debug)] pub struct Etoile { pub x: f64, pub y: f64, /// son rang, si c'est une grande
    pub grande: Option<usize> }
#[derive(Clone, Copy, Debug)] pub struct Voile { pub x: f64, pub y: f64, pub w: f64, pub h: f64 }
#[derive(Clone, Debug, Default)] pub struct Monde2D { pub l: i32, pub h: i32, /// une case : 0 vide, 1 pleine, 2 à 5 en pente
    pub g: Vec<u8>, pub gl: Vec<bool>, pub dep: (f64, f64), pub cloche: (f64, f64), /// sous cette hauteur, on est tombé
    pub bas: Vec<f64>, pub plates: Vec<Plate>, pub champis: Vec<Champi>, pub betes: Vec<Bete>, pub vents: Vec<Vent>, /// x, y, largeur
    pub ronces: Vec<(f64, f64, f64)>, pub etoiles: Vec<Etoile>, /// x, y, numéro
    pub fleurs: Vec<(f64, f64, usize)>, pub reps: Vec<(f64, f64)>, pub voiles: Vec<Voile> }
struct Carte { cur: i32, h: f64, s: f64, b: f64, c: HashMap<(i32, i32), (u8, bool)>, o: Monde2D, glace: bool, haut: i32 }
const PLATE: Plate = Plate { k: Sorte::Fixe, x: 0., y: 0., w: 0., ax: 0., ay: 0., per: 0., ph: 0., r: 0., n: 0, rang: 0., mx: 0., ex: 0. };
impl Carte {
    fn nouvelle(h: f64) -> Carte { Carte { cur: 0, h, s: 0., b: h, c: HashMap::new(), o: Monde2D::default(), glace: false, haut: 0 } }
    fn gele(&mut self, v: bool) -> &mut Self { self.glace = v; self }
    fn met(&mut self, x: i32, y: i32, k: u8, gl: bool) { if y >= 0 { self.c.insert((x, y), (k, gl)); } }
    fn col(&mut self, x: i32, h: f64, k: u8) { let gl = self.glace; for y in 0..h as i32 { self.met(x, y, 1, gl); } if k > 0 { self.met(x, h as i32, k, gl); } if self.haut > 0 { for y in self.haut..46 { self.met(x, y, 1, false); } } }
    fn repere(&mut self, n: f64) -> &mut Self { self.s = self.cur as f64; self.b = self.h; self.cur += n as i32; self }
    fn sol(&mut self, n: f64) -> &mut Self { for i in 0..n as i32 { self.col(self.cur + i, self.h, 0); } self.repere(n) }
    fn pente(&mut self, d: f64) -> &mut Self { let n = d.abs() as i32 * 2; for i in 0..n { let q = (i >> 1) as f64; let impair = (i % 2) as u8; if d > 0. { self.col(self.cur + i, self.h + q, 2 + impair) } else { self.col(self.cur + i, self.h - 1. - q, 4 + impair) } } self.repere(n as f64); self.h += d; self }
    fn marche(&mut self, d: f64) -> &mut Self { self.h += d; self }
    fn trou(&mut self, n: f64) -> &mut Self { if self.haut > 0 { for i in 0..n as i32 { for y in self.haut..46 { self.met(self.cur + i, y, 1, false); } } } self.repere(n) }
    fn mur(&mut self, n: f64, d: f64) -> &mut Self { for i in 0..n as i32 { self.col(self.cur + i, self.h + d, 0); } self.repere(n) }
    /// plafond, au-dessus du sol actuel
    fn toit(&mut self, d: f64) -> &mut Self { self.haut = (self.h + d) as i32; self }
    fn bloc(&mut self, x: f64, y: f64, w: f64, h: f64) -> &mut Self { let gl = self.glace; for i in 0..w as i32 { for j in 0..h as i32 { self.met((self.s + x) as i32 + i, (self.b + y) as i32 + j, 1, gl); } } self }
    fn creuse(&mut self, x: f64, y: f64, w: f64, h: f64) -> &mut Self { for i in 0..w as i32 { for j in 0..h as i32 { self.c.remove(&((self.s + x) as i32 + i, (self.b + y) as i32 + j)); } } self }
    /// passage caché derrière une façade
    fn secret(&mut self, x: f64, y: f64, w: f64, h: f64) -> &mut Self { self.creuse(x, y, w, h); let v = Voile { x: self.s + x, y: self.b + y, w, h }; self.o.voiles.push(v); self }
    fn depart(&mut self, x: f64) -> &mut Self { self.o.dep = (self.s + x, self.b); self }
    fn e(&mut self, x: f64, y: f64, n: f64, px: f64, py: f64) -> &mut Self { for i in 0..n as i32 { let i = i as f64; self.o.etoiles.push(Etoile { x: self.s + (x + i * px), y: self.b + (y + i * py), grande: None }); } self }
    fn arc(&mut self, x: f64, y: f64, w: f64, h: f64, n: f64) -> &mut Self { for i in 0..n as i32 { let u = i as f64 / (n - 1.); self.o.etoiles.push(Etoile { x: self.s + (x + w * u), y: self.b + (y + 4. * h * u * (1. - u)), grande: None }); } self }
    #[allow(non_snake_case)] fn G(&mut self, x: f64, y: f64) -> &mut Self { self.o.etoiles.push(Etoile { x: self.s + x, y: self.b + y, grande: Some(0) }); self }
    fn plate(&mut self, x: f64, y: f64, p: Plate) -> &mut Self { self.o.plates.push(Plate { x: self.s + x, y: self.b + y, ..p }); self }
    fn pl(&mut self, x: f64, y: f64, w: f64) -> &mut Self { self.plate(x + w / 2., y, Plate { w, ..PLATE }) }
    #[allow(clippy::too_many_arguments)] fn va(&mut self, x: f64, y: f64, w: f64, ax: f64, ay: f64, per: f64, ph: f64) -> &mut Self { self.plate(x + w / 2., y, Plate { k: Sorte::Va, w, ax, ay, per, ph, ..PLATE }) }
    fn roue(&mut self, x: f64, y: f64, r: f64, n: f64, w: f64, per: f64) -> &mut Self { for i in 0..n as i32 { self.plate(x, y, Plate { k: Sorte::Roue, w, r, per, ph: i as f64 / n, ..PLATE }); } self }
    fn dalle(&mut self, x: f64, y: f64, w: f64) -> &mut Self { self.plate(x + w / 2., y, Plate { k: Sorte::Dalle, w, ..PLATE }) }
    fn fanion(&mut self, x: f64, y: f64, w: f64, g: f64) -> &mut Self { let (x, w) = (x - 0.3, w + 0.6); self.plate(x + w / 2., y, Plate { k: Sorte::Fanion, w, n: g as usize, ..PLATE }) }
    fn fleur(&mut self, x: f64, y: f64, n: f64) -> &mut Self { let f = (self.s + x, self.b + y, n as usize); self.o.fleurs.push(f); self }
    fn lum(&mut self, x: f64, y: f64, w: f64, n: f64, rang: f64) -> &mut Self { self.plate(x + w / 2., y, Plate { k: Sorte::Lum, w, n: n as usize, rang, ..PLATE }) }
    fn champi(&mut self, x: f64, r: f64, h: f64) -> &mut Self { let c = Champi { x: self.s + x, y: self.b, r, h }; self.o.champis.push(c); self }
    fn bete(&mut self, k: Espece, a: f64, b: f64, r: f64, h: f64, v: f64, ph: f64) -> &mut Self { let b = Bete { k, x0: self.s + a, x1: self.s + b, y: self.b, r, h, v, ph, ax: 0., ay: 0., per: 0., mx: 0., ex: 0. }; self.o.betes.push(b); self }
    fn pompon(&mut self, a: f64, b: f64, v: f64) -> &mut Self { self.bete(Espece::Pompon, a, b, 0.5, 0.85, v, 0.1) }
    fn sauteur(&mut self, a: f64, b: f64, v: f64) -> &mut Self { self.bete(Espece::Sauteur, a, b, 0.48, 0.95, v, (a * 0.37) % 1.) }
    fn bogue(&mut self, a: f64, b: f64, v: f64) -> &mut Self { self.bete(Espece::Bogue, a, b, 0.5, 0.95, v, 0.2) }
    fn bourdon(&mut self, x: f64, y: f64, ax: f64, ay: f64, per: f64, ph: f64) -> &mut Self { self.bete(Espece::Bourdon, x, x, 0.55, 0.9, 0., ph); let b = self.o.betes.last_mut().unwrap(); (b.y, b.ax, b.ay, b.per) = (self.b + y, ax, ay, per); self }
    #[allow(clippy::too_many_arguments)] fn vent(&mut self, x: f64, y: f64, w: f64, h: f64, fx: f64, fy: f64, per: f64) -> &mut Self { let v = Vent { x: self.s + x, y: self.b + y, w, h, fx, fy, per }; self.o.vents.push(v); self }
    fn ronces(&mut self, x: f64, w: f64) -> &mut Self { let r = (self.s + x, self.b, w); self.o.ronces.push(r); self }
    fn rep(&mut self, x: f64) -> &mut Self { let r = (self.s + x, self.b); self.o.reps.push(r); self }
    fn fin(&mut self, n: f64, x: f64) -> &mut Self { self.sol(n); self.o.cloche = (self.s + x, self.b); let d = if self.haut > 0 { self.haut as f64 - self.h } else { 13. }; self.mur(8., d) }
    fn pret(&mut self) -> Monde2D {
        const H: i32 = 46; let l = self.cur; let mut o = std::mem::take(&mut self.o); o.l = l; o.h = H; o.g = vec![0; (l * H) as usize]; o.gl = vec![false; (l * H) as usize]; for (&(x, y), &(v, i)) in &self.c { if x < l && y < H { o.g[(y * l + x) as usize] = v; o.gl[(y * l + x) as usize] = i; } }
        for p in &mut o.plates { p.mx = p.x + p.ax / 2.; p.ex = p.w / 2. + p.ax.abs() / 2. + p.r + 1.; } for e in &mut o.betes { e.mx = (e.x0 + e.x1) / 2.; e.ex = (e.x1 - e.x0) / 2. + e.ax.abs() + 1.2; } o.reps.sort_by(|a, b| a.0.total_cmp(&b.0)); for (n, e) in o.etoiles.iter_mut().filter(|e| e.grande.is_some()).enumerate() { e.grande = Some(n); }
        // cinq cases sous l'appui le plus bas des environs
        let mut bas = vec![99f64; l as usize]; let mut baisse = |a: f64, b: f64, y: f64| { let mut x = (a.floor() - 9.).max(0.); while x < (l as f64).min(b + 9.) { let v = &mut bas[x as usize]; *v = v.min(y - 5.) as f32 as f64; x += 1.; } };
        for x in 0..l { for y in (1..H).rev() { if o.g[(y * l + x) as usize] == 0 && o.g[((y - 1) * l + x) as usize] != 0 { baisse(x as f64, x as f64, y as f64); } } } for p in &o.plates { baisse(p.x - p.w / 2. - p.r + p.ax.min(0.), p.x + p.w / 2. + p.r + p.ax.max(0.), p.y - p.r + p.ay.min(0.)); } for z in &o.vents { if z.fy != 0. { baisse(z.x, z.x + z.w, z.y + 4.); } } for b in &mut bas { *b = b.max(-3.); } o.bas = bas; o
    }
}

/// 1. La clairière : apprendre à sauter, rebondir sur les champignons
fn clairiere() -> Monde2D {
  let mut m = Carte::nouvelle(10.); m.mur(8., 13.).sol(13.).depart(3.).e(7., 1., 4., 1., 0.);
  m.pente(2.).e(1., 1.7, 2., 1.5, 0.75).sol(10.).pompon(4., 8., 1.2).arc(3., 1.6, 5., 1.4, 5.);
  m.trou(3.).arc(-0.5, 1.4, 4., 1.5, 5.).sol(12.).rep(2.).pl(4., 2., 3.).pl(8., 4., 3.).e(4.7, 2.8, 3., 0.8, 0.).e(8.7, 4.8, 3., 0.8, 0.).pl(3., 6., 3.).pl(-2., 8., 3.).G(-0.5, 9.);
  m.marche(-2.).sol(15.).pompon(3., 8., 1.5).champi(12.5, 1.05, 0.8).e(12.5, 3., 4., 0., 1.1);
  m.marche(5.).sol(10.).secret(0., -5., 8., 3.).e(1.5, -4.2, 4., 1.2, 0.).G(6.8, -4.).e(3., 1., 4., 1., 0.);
  m.pente(-3.).sol(7.).pompon(2., 6., 1.7).arc(1., 1.6, 5., 1.5, 5.);
  m.trou(9.).pl(3., 0., 3.).arc(-0.5, 1.3, 3.7, 1.4, 4.).arc(5.8, 1.3, 3.7, 1.4, 4.);
  m.sol(9.).rep(1.5).bourdon(6., 2.4, 0., 0.5, 3., 0.).e(6., 4.6, 3., 0., 0.9);
  m.trou(4.).sol(3.).champi(1.5, 1.05, 0.8).trou(4.).arc(-1.8, 3., 7.6, 3., 6.).sol(3.).champi(1.5, 1.05, 0.8).e(1.5, 4., 5., 0., 1.).trou(4.).sol(3.).champi(1.5, 1.05, 0.8).trou(4.).arc(-1.8, 3., 7.6, 3., 6.);
  m.sol(8.).rep(2.).bloc(-9., 6., 4., 1.).G(-7., 7.);
  m.pente(-2.).sol(9.).bogue(2., 8., 2.2).arc(3., 1.8, 4., 1.4, 5.).pente(3.).sol(5.).sauteur(3., 3., 1.1).trou(3.).arc(-0.5, 1.3, 4., 1.5, 5.).sol(3.).marche(2.).sol(3.).e(0.5, 1., 3., 1., 0.).marche(2.).sol(4.).e(0.5, 1., 3., 1., 0.);
  return m.pente(-3.).fin(16., 8.).pret();
}

/// 2. Le grand vent : courants d'air, rafales et ballons
fn vent() -> Monde2D {
  let mut m = Carte::nouvelle(14.); m.mur(8., 13.).sol(11.).depart(3.).e(6., 1., 4., 1., 0.).trou(4.).arc(-0.4, 1.4, 4.8, 1.5, 5.).sol(7.).pompon(2., 6., 1.5);
  m.sol(7.).vent(2., 0., 4., 13., 0., 9., 0.).e(4., 2., 6., 0., 1.4).bloc(-4., 11., 4., 1.).G(-2., 12.).marche(7.).sol(9.).rep(3.).e(4., 1., 4., 1., 0.).bourdon(7.5, 2.2, 0., 0.5, 3., 0.);
  m.trou(11.).va(0.6, 0., 3., 6.6, 0., 6., 0.).e(2.5, 1.2, 5., 1.6, 0.).sol(5.);
  m.marche(-2.).sol(10.).bogue(3., 9., 2.6).e(3., 3., 5., 1.3, 0.).trou(4.).arc(-0.4, 1.4, 4.8, 1.4, 5.).sol(6.).rep(2.);
  m.trou(16.).vent(1., -7., 14., 11., 0., 8.5, 0.).e(2., 1., 4., 1.2, 0.5).e(6.8, 2., 4., 1.2, -0.7).e(11.2, 0., 3., 1.1, 0.7);
  m.sol(10.).secret(0., -6., 8., 3.).e(1.5, -5., 4., 1.2, 0.).G(6.8, -5.).pompon(3., 9., 1.8);
  m.sol(14.).rep(1.5).vent(4., 0., 22., 9., -4.6, 0., 4.4).e(5., 1., 3., 1., 0.).ronces(9., 2.).arc(8., 1.8, 4., 1.3, 5.).trou(4.).arc(-0.4, 1.4, 4.8, 1.4, 5.).sol(8.).sauteur(3., 6., 1.1);
  m.trou(14.).va(1., -2., 3., 0., 7., 5., 0.).va(5.5, 5., 3., 0., -6., 5., 0.).va(10., -1., 3., 0., 9., 5.6, 0.).e(2.5, 1., 4., 0., 1.3).e(7., 1., 4., 0., 1.3).bloc(5., 10., 4., 1.).G(7., 11.).e(11.5, 1., 5., 0., 1.3);
  m.marche(5.).sol(8.).rep(2.).e(4., 1., 3., 1., 0.).trou(17.).bourdon(3.2, 0.4, 0., 0.4, 3., 0.).bourdon(7.6, 0.8, 0., 0.4, 3., 0.3).bourdon(12.2, 0.6, 0., 0.4, 3., 0.6).arc(0.4, 2.4, 2.6, 0.8, 3.).arc(4.2, 2.8, 3., 0.8, 3.).arc(8.6, 3., 3., 0.8, 3.);
  m.sol(7.).rep(1.5).trou(12.).vent(3., -6., 6., 16., 0., 9., 0.).e(6., 0., 6., 0., 1.5).marche(5.).sol(6.).e(2., 1., 3., 1., 0.);
  return m.pente(-2.).fin(16., 8.).pret();
}

/// 3. Le lac gelé : glisser, garder son élan, ne pas traîner sur la glace mince
fn glace() -> Monde2D {
  let mut m = Carte::nouvelle(12.); m.mur(8., 13.).sol(9.).depart(3.).e(5., 1., 3., 1., 0.); m.gele(true).sol(12.).e(1., 1., 4., 1.4, 0.).pompon(6., 11., 2.);
  m.gele(false).trou(3.).arc(-0.5, 1.3, 4., 1.4, 5.).sol(3.); m.gele(true).marche(2.).sol(9.).sauteur(4., 7., 1.1).e(3., 3.4, 4., 1., 0.); m.gele(false).trou(3.).sol(5.).rep(2.);
  m.trou(13.).dalle(1., 0., 2.4).dalle(5.3, 0., 2.4).dalle(9.6, 0., 2.4).arc(1.6, 1.2, 1.2, 0.5, 3.).arc(5.9, 1.2, 1.2, 0.5, 3.).arc(10.2, 1.2, 1.2, 0.5, 3.).sol(8.).champi(6., 1.05, 0.8).e(6., 3., 3., 0., 1.);
  m.marche(5.).sol(11.).rep(3.).secret(0., -5., 9., 3.).e(1.5, -4., 4., 1.3, 0.).G(7.7, -4.); m.e(6., 1., 3., 1., 0.);
  m.gele(true).pente(-7.).e(1., 1.1, 7., 2., -1.).sol(5.).trou(7.).arc(-0.6, 1.6, 8., 2., 7.).sol(12.).ronces(8., 1.4).arc(6.7, 1.8, 4., 1.3, 5.);
  m.gele(false).sol(5.).rep(2.); m.gele(true).marche(2.).sol(5.).pompon(1., 4., 2.).marche(2.).sol(5.).e(1., 1., 3., 1., 0.); m.gele(false).pl(-1., 3., 3.).pl(3., 6., 3.).e(3.7, 7., 3., 0.8, 0.).dalle(-2., 8., 2.4).dalle(-6., 9., 2.4).bloc(-12., 10., 4., 1.).G(-10., 11.);
  m.trou(16.).dalle(1., 0., 2.).dalle(4.6, 1., 2.).dalle(8.2, 2., 2.).dalle(11.8, 2., 2.).e(2., 1.3, 1., 1., 0.).e(5.6, 2.3, 1., 1., 0.).e(9.2, 3.3, 1., 1., 0.).e(12.8, 3.3, 1., 1., 0.).bourdon(7.4, 4.6, 0., 0.5, 3., 0.); m.marche(2.).sol(6.).rep(2.);
  m.gele(true).sol(14.).bogue(3., 12., 2.4).e(3., 3.2, 6., 1.5, 0.).bourdon(8., 2.8, 1.5, 0.3, 3.4, 0.).pente(-3.).sol(4.).trou(6.).arc(-0.5, 1.6, 7., 1.7, 6.).sol(4.); m.gele(false).sol(4.).champi(2., 1.05, 0.8).e(2., 3., 5., 0., 1.1);
  m.marche(5.).sol(3.).marche(-2.); m.gele(true).sol(8.).sauteur(2., 6., 2.).secret(0., -5., 8., 3.).e(1.5, -4., 4., 1.2, 0.).G(6.7, -4.).creuse(8., -5., 3., 5.); m.gele(false).trou(3.).marche(-1.); m.gele(true).sol(7.).rep(2.).e(3., 1., 3., 1., 0.);
  m.gele(false); return m.pente(2.).fin(16., 8.).pret();
}

/// 4. La grotte : les fleurs-lanternes éclairent le noir et font naître des ponts
fn grotte() -> Monde2D {
  let mut m = Carte::nouvelle(16.); m.toit(11.).mur(8., 11.).sol(13.).depart(3.).e(6., 1., 3., 1., 0.).fleur(11., 1., 0.);
  m.trou(9.).lum(0.5, 0., 2.5, 0., 0.).lum(3.3, 0., 2.5, 0., 1.).lum(6., 0., 2.5, 0., 2.).e(1.7, 1.2, 4., 1.9, 0.); m.sol(10.).pompon(4., 9., 1.5).arc(3., 1.7, 5., 1.4, 5.).rep(1.5);
  m.marche(-4.).sol(12.).champi(9.5, 1.05, 0.8).e(9.5, 3., 4., 0., 1.).sauteur(3., 6., 1.1).e(2., 3.6, 4., 1.2, 0.); m.marche(5.).sol(9.).rep(2.).secret(0., -5., 8., 3.).e(1.4, -4., 4., 1.2, 0.).G(6.7, -4.).fleur(6.5, 1., 1.).e(3., 1., 3., 1., 0.);
  m.trou(16.).lum(1., 1., 2.4, 1., 0.).lum(4.6, 2.5, 2.4, 1., 2.).lum(8.2, 1.5, 2.4, 1., 4.).lum(12., 0.5, 2.4, 1., 6.).e(2.2, 2.2, 1., 1., 0.).e(5.8, 3.7, 1., 1., 0.).e(9.4, 2.7, 1., 1., 0.).e(13.2, 1.7, 1., 1., 0.).bourdon(7.6, 4.3, 0., 0.4, 3., 0.);
  m.sol(7.).rep(2.).e(3., 1., 3., 1., 0.).marche(-3.).sol(18.).bogue(3., 10., 2.4).ronces(12., 2.).arc(11., 1.8, 4., 1.3, 5.).e(4., 3.4, 5., 1.4, 0.);
  m.toit(17.); m.sol(15.).pl(3., 2.5, 3.).pl(8., 5., 3.).pl(3., 7.5, 3.).e(3.7, 3.4, 3., 0.8, 0.).e(8.7, 5.9, 3., 0.8, 0.).e(3.7, 8.4, 3., 0.8, 0.).fleur(-0.6, 12., 2.).bloc(-3., 10., 4., 1.).lum(3., 10.3, 2.6, 2., 0.).lum(7.5, 11., 2.6, 2., 2.).e(4.3, 11.4, 1., 1., 0.).e(8.8, 12.2, 1., 1., 0.);
  m.bloc(11., 0., 4., 11.).bloc(-10., 10., 3., 1.).G(-8.6, 11.8).lum(-6.2, 11., 2.4, 2., 1.); m.h += 11.; m.toit(9.).sol(8.).rep(2.).pompon(4., 7., 1.5).arc(3., 1.7, 4., 1.4, 5.);
  m.pente(-4.).trou(4.).sol(3.).champi(1.5, 1.05, 0.8).trou(5.).arc(-1.8, 3.4, 8.6, 2.6, 6.).sol(3.).champi(1.5, 1.05, 0.8).trou(5.).arc(-1.8, 3.4, 8.6, 2.6, 6.).sol(6.).rep(2.).fleur(4.5, 1., 3.);
  m.trou(15.).lum(1., 0., 2.2, 3., 0.).lum(5., 1.5, 2.2, 3., 2.).lum(9., 0., 2.2, 3., 4.).lum(12., 1.5, 2.2, 3., 6.).e(2.1, 1.2, 1., 1., 0.).e(6.1, 2.7, 1., 1., 0.).e(10.1, 1.2, 1., 1., 0.).e(13., 2.7, 1., 1., 0.).bourdon(4., 3., 0.5, 0.5, 3., 0.);
  m.sol(11.).sauteur(3., 5., 1.1).sauteur(7., 9., 1.1).e(3., 3.6, 5., 1.2, 0.).secret(0., -5., 9., 3.).e(1.5, -4., 4., 1.3, 0.).G(7.7, -4.); m.pl(-3.5, -5., 3.);
  m.pente(-3.); return m.fin(16., 8.).pret();
}

/// 5. La fête : plateformes de couleur, grande roue, tambours
fn fete() -> Monde2D {
  let mut m = Carte::nouvelle(12.); m.mur(8., 13.).sol(12.).depart(3.).e(6., 1., 4., 1., 0.).trou(10.).fanion(1., 0., 3.4, 0.).fanion(5.6, 0., 3.4, 1.).e(1.7, 1.2, 3., 1., 0.).e(6.3, 1.2, 3., 1., 0.);
  m.sol(8.).rep(2.).pompon(4., 7., 1.5).arc(3., 1.7, 4., 1.4, 5.).trou(12.).fanion(1., 1., 3., 1.).fanion(4.6, 3., 3., 0.).fanion(8.2, 5., 3., 1.).e(2.5, 2.2, 2., 1., 0.).e(6., 4.2, 2., 1., 0.).e(9.6, 6.2, 2., 1., 0.);
  m.marche(6.).sol(7.).rep(2.).e(4., 1., 2., 1., 0.).trou(14.).roue(7., 0., 4.6, 6., 2.4, 13.).e(4.6, 3., 3., 2.4, 0.).e(7., 6.4, 1., 1., 0.).e(7., 0., 1., 1., 0.); m.pl(5.5, 7.4, 3.).G(7., 8.4);
  m.sol(12.).rep(2.).bogue(4., 11., 2.8).e(4., 3.3, 5., 1.4, 0.).trou(4.).sol(3.).champi(1.5, 1.05, 0.8).trou(4.).arc(-1.8, 3., 7.6, 3., 6.).marche(2.).sol(3.).champi(1.5, 1.05, 0.8).trou(4.).arc(-1.8, 3., 7.6, 3., 6.).marche(1.).sol(8.).rep(3.).secret(0., -7., 7., 3.).creuse(-1., -7., 1., 3.).e(1.3, -6., 3., 1.2, 0.).G(5.6, -6.).pl(-3., -7., 3.).sauteur(5., 7., 1.1);
  m.trou(17.).va(0.6, 0., 2.6, 5., 0., 5., 0.).va(7.2, 1., 2.6, 0., 4., 4.4, 0.).va(11., 3., 2.6, 3., 0., 5., 0.5).e(2., 1.2, 4., 1.6, 0.).e(8.5, 2.4, 3., 0., 1.4).e(12., 4.2, 4., 1.2, 0.);
  m.marche(3.).sol(7.).rep(2.).sauteur(4., 6., 1.1).trou(18.).fanion(1., 0., 2.8, 0.).pl(4.7, 1., 2.8).fanion(8.4, 2., 2.8, 1.).pl(11.8, 1., 3.2).e(2.4, 1.2, 1., 1., 0.).e(6.2, 2.2, 1., 1., 0.).e(9.8, 3.2, 1., 1., 0.).e(13.2, 2.2, 1., 1., 0.).bourdon(15.9, 1.4, 0., 0.4, 3., 0.); m.sol(9.).rep(2.).pompon(4., 6., 2.).pompon(5., 8., 1.6).arc(3., 2.8, 5., 1.2, 5.);
  m.trou(18.).roue(5.5, 2., 4.2, 5., 2.4, 11.).roue(13.5, 4., 3.4, 4., 2.4, 10.).e(5.5, 7.6, 1., 1., 0.).e(5.5, 2., 1., 1., 0.).e(13.5, 4., 1., 1., 0.).e(12., 9., 3., 1.5, 0.).pl(16.4, 9.6, 3.).G(18., 10.6); m.marche(5.).sol(7.).rep(2.).e(3., 1., 3., 1., 0.);
  m.pente(-4.); return m.fin(18., 9.).pret();
}

/// identifiant (aussi le nom de son relevé), nom, couleur
pub const MONDES: [(&str, &str, &str); 5] = [("clairiere", "La clairière", "#8fe08a"), ("vent", "Le grand vent", "#ffb08a"), ("glace", "Le lac gelé", "#8fe6f2"), ("grotte", "La grotte", "#b79bff"), ("fete", "La fête", "#ff8fb1")];
pub fn faire(i: usize) -> Monde2D { [clairiere, vent, glace, grotte, fete][i]() }
