//! Le parcours, sans affichage. Il s'écrit au fur et à mesure, toujours avec un passage : les essais de `robot.rs` le prouvent.
//! Tout est une fonction de la distance parcourue S : la vitesse, la place des pastèques qui roulent, la hauteur du chemin. Même graine, même course.
use libm::{cos, exp, log2, sin}; use std::{collections::VecDeque, f64::consts::PI}; use vivant::borne;
pub const VOIE: f64 = 2.3; pub const TR: f64 = 24.; pub const LONG: f64 = TR * 18.; pub const VUE: f64 = 190.; pub const LIEUX: [&str; 5] = ["marche", "port", "vignes", "neige", "fete"]; pub const PORT: usize = 1;
/// battements par minute, les mêmes que ceux de la musique : les fruits tombent en croches
const TEMPO: [f64; 5] = [126., 116., 108., 104., 132.];
/// ni l'un ni l'autre ne plafonne
pub fn niveau(s: f64) -> f64 { log2(1. + s.max(0.) / 480.) } pub fn vitesse(s: f64) -> f64 { 11.5 + 3.9 * niveau(s) }
/// hauteur des toits, hauteur du vol ; durée du vol et de la pastèque géante, en secondes à la vitesse du départ
pub const TOIT: f64 = 2.5; pub const HV: f64 = 6.4; pub const VOL: f64 = 6.2; pub const MELON: f64 = 5.6;
/// une boule attend, puis roule vers nous quand on arrive à 46 m du point de rencontre
pub const ROULE: f64 = 0.75; pub const LACHE: f64 = 46.;
fn tri(v: f64) -> f64 { 3. * (v / 3. + 0.5).floor() } fn doux1(v: f64) -> f64 { let v = borne(v, 0., 1.); v * v * (3. - 2. * v) }
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Genre { /// on saute : cageots, jarres, tonneau couché
    Bas, /// on se baisse : linge, tapis, guirlande
    Haut, /// on change de voie : charrette, étal
    Plein, /// on court dessus
    Toit, /// on y monte
    Rampe, /// toile tendue : on s'envole
    Rebond, /// elle roule vers nous : on saute ou on s'écarte
    Boule, /// un sac se balance d'une voie à l'autre
    Balance }
use Genre::*;
impl Genre { /// bas et haut de ce qui cogne, longueur, demi-largeur
    fn mesures(self) -> [f64; 4] { match self { Bas => [0., 0.78, 0.9, 0.8], Haut => [1.12, 2.9, 0.3, 0.95], Plein => [0., 2.3, 3., 0.85], Toit => [0., TOIT, 12., 1.02], Rampe => [0., TOIT, 6., 1.02], Rebond => [0., 0.55, 2., 1.05], Boule => [0., 1., 1.1, 0.6], Balance => [0.3, 2.6, 1., 0.62] } } }
#[derive(Clone, Copy, Debug)] pub struct Ob { pub id: u32, pub t: Genre, pub l: i32, pub s: f64, pub long: f64, pub b: f64, pub h: f64, pub e: f64, pub v: f64, pub lieu: usize, /// balancement
    pub w: f64, /// l'heure où la toile a servi
    pub ti: f64 }
impl Ob { /// son début et son écart, quand on est à la distance S
    pub fn place(&self, s: f64) -> (f64, f64) { let x = self.l as f64 * VOIE; match self.t { Boule => (self.s + ROULE * borne(self.s - s, -30., LACHE), x), Balance => (self.s, x * 1.02 * cos((self.s - s) * self.w)), _ => (self.s, x) } } }
#[derive(Clone, Copy, Debug)] pub struct Fruit { pub id: u32, pub s: f64, pub x: f64, pub y: f64, /// sa note, le nombre de notes de sa phrase, la phrase
    pub k: usize, pub n: usize, pub ph: u32, pub ciel: bool, pub lieu: usize, /// l'heure où l'aimant l'a pris
    pub tv: f64 }
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Surprise { Parapluie, Aimant, Bulle, Melon, Ressort }
pub const SURPRISES: [&str; 5] = ["parapluie", "aimant", "bulle", "melon", "ressort"];
#[derive(Clone, Copy, Debug)] pub struct Objet { pub id: u32, pub k: Surprise, pub l: i32, pub s: f64 }
#[derive(Clone, Copy, PartialEq, Eq)] enum Figure { Toits, Rebonds, Descente, Boules, Balances }
#[derive(Clone, Copy, PartialEq, Eq)] enum Acte { Rien, Saute, Baisse }
#[derive(Clone, Copy)] struct Etape { s: f64, l: i32, a: Acte }
/// un nœud du chemin tous les 4 m ; cap et pente glissent vers des valeurs tirées pour chaque lieu
pub const PASN: f64 = 4.; /// cap maximal, pente la plus forte en descente, en montée
const RELIEF: [[f64; 3]; 5] = [[0.55, -0.2, 0.03], [0.5, 0., 0.], [0.62, -0.17, 0.14], [0.6, -0.25, -0.02], [0.55, -0.12, 0.07]];
struct Tirage(u64); impl Tirage { fn nouveau(g: u64, a: u64, b: u64) -> Tirage { Tirage((g * a + b) % 2147483646 + 1) } fn un(&mut self) -> f64 { self.0 = self.0 * 16807 % 2147483647; self.0 as f64 / 2147483647. } fn un_de<T: Copy>(&mut self, l: &[T]) -> T { l[(self.un() * l.len() as f64) as usize] } fn meler<T>(&mut self, l: &mut [T]) { for i in (1..l.len()).rev() { let j = (self.un() * (i + 1) as f64) as usize; l.swap(i, j); } } fn signe(&mut self) -> i32 { if self.un() < 0.5 { -1 } else { 1 } } }
pub struct Parcours { g: Tirage, gr: Tirage, pub depart: usize, pub obs: Vec<Ob>, pub fruits: Vec<Fruit>, pub objets: Vec<Objet>, noeuds: VecDeque<[f64; 5]>, n0: usize, libres: Vec<(f64, f64)>, id: u32, phrase: u32, s: f64, c: i32, flou: bool, avant: Acte, chemin: Vec<Etape>, sf: f64, rest: u32, k: usize, neuf: bool, compte: u32, prochain: u32, proch_objet: i32, sac: Vec<Figure>, sac_o: Vec<Surprise>, deja: bool, vol_fin: f64, cap: f64, pente: f64, v_cap: f64, but_cap: f64, but_pente: f64, relief_s: f64, ici: [f64; 3] }
impl Parcours {
    pub fn nouveau(graine: u64, depart: usize) -> Parcours { let mut p = Parcours { g: Tirage::nouveau(graine, 7919, 17), gr: Tirage::nouveau(graine, 104729, 5), depart, obs: vec![], fruits: vec![], objets: vec![], noeuds: VecDeque::new(), n0: 0, libres: vec![], id: 0, phrase: 0, s: 46., c: 0, flou: false, avant: Acte::Rien, chemin: vec![Etape { s: 0., l: 0, a: Acte::Rien }], sf: 16., rest: 8, k: 0, neuf: false, compte: 0, prochain: 3, proch_objet: 1, sac: vec![], sac_o: vec![], deja: false, vol_fin: 0., cap: 0., pente: 0., v_cap: 0., but_cap: 0., but_pente: 0., relief_s: 60., ici: [0.; 3] }; p.relief(VUE + 40.); p.jusque(VUE); p }
    pub fn lieu(&self, s: f64) -> usize { (self.depart + (s.max(0.) / LONG) as usize) % 5 }
    fn relief(&mut self, fin: f64) {
        while (self.n0 + self.noeuds.len()) as f64 * PASN < fin {
            let s = (self.n0 + self.noeuds.len()) as f64 * PASN; let [k, d, m] = RELIEF[self.lieu(s + 30.)]; let g = &mut self.gr;
            if s >= self.relief_s { let v = g.un(); let f = if v < 0.2 { 0.15 } else { 0.45 + 0.55 * g.un() }; self.but_cap = if self.but_cap > 0. { -1. } else { 1. } * k * f; let r = g.un(); self.but_pente = if r < 0.58 { d * (0.45 + 0.55 * g.un()) } else if r < 0.78 { d * 0.15 } else { m * (0.5 + 0.5 * g.un()) }; self.relief_s = s + 44. + 40. * g.un(); }
            let q = s % LONG; let plat = self.lieu(s + 70.) == PORT || self.lieu(s - 20.) == PORT; let bp = if plat || q > LONG - 26. || q < 14. { 0. } else { self.but_pente };
            self.v_cap += borne((self.but_cap - self.cap) * 0.2 - self.v_cap, -0.014, 0.014); self.v_cap = borne(self.v_cap, -0.062, 0.062); self.cap += self.v_cap; self.pente += borne((bp - self.pente) * 0.2, -0.03, 0.03);
            let [x, y, z] = self.ici; self.noeuds.push_back([x, y, z, self.cap, self.pente]); self.ici = [x + sin(self.cap) * PASN, y + self.pente * PASN, z + cos(self.cap) * PASN];
        }
    }
    /// le point du chemin à la distance s : x, y, z, cap, pente
    pub fn point(&self, s: f64) -> [f64; 5] { let k = (s / PASN - self.n0 as f64).max(0.); let i = (k as usize).min(self.noeuds.len() - 2); let f = k - i as f64; let (a, b) = (self.noeuds[i], self.noeuds[i + 1]); let mut r = std::array::from_fn(|j| a[j] + (b[j] - a[j]) * f); if s < 0. { r[0] = s * sin(a[3]); r[2] = s * cos(a[3]); r[1] = 0.; } r }
    /* ── Écriture ── */
    fn met(&mut self, t: Genre, l: i32, s: f64) -> &mut Ob { let [b, h, long, e] = t.mesures(); let o = Ob { id: self.id, t, l, s, long, b, h, e, v: self.g.un(), lieu: self.lieu(s), w: 0., ti: -99. }; self.id += 1; self.obs.push(o); self.obs.last_mut().unwrap() }
    fn fruit(&mut self, s: f64, x: f64, y: f64, k: usize, n: usize, ciel: bool) { let lieu = self.lieu(s); self.fruits.push(Fruit { id: self.id, s, x, y, k, n, ph: self.phrase, ciel, lieu, tv: -9. }); self.id += 1; }
    /// une place hors des zones réservées : atterrissages, portes entre deux lieux
    fn passe(&mut self, mut s: f64, l: f64) -> f64 {
        let mut av = -1.; for _ in 0..9 { if av == s { break; } av = s; for i in 0..self.libres.len() { let (a, b) = self.libres[i]; if s + l > a && s < b { s = b; self.flou = true; } } let q = s % LONG; let f = vitesse(s) * 0.9 + 4.; if q > LONG - 13. - l { s += LONG - q + f; } else if q < f && s > LONG / 2. { s += f - q; } } s
    }
    pub fn jusque(&mut self, fin: f64) { while self.s < fin { self.suite(); } self.semer(self.s - 1.); self.relief(fin + 40.); }
    pub fn oublier(&mut self, s: f64) {
        let a = s - 24.; fn tri<T>(l: &mut Vec<T>, f: impl Fn(&T) -> bool) { let i = l.iter().take_while(|o| f(o)).count(); if i > 12 { l.drain(..i); } } tri(&mut self.obs, |o| o.s + o.long < a); tri(&mut self.fruits, |o| o.s < a); tri(&mut self.objets, |o| o.s < a);
        while self.noeuds.len() > 8 && (self.n0 + 6) as f64 * PASN < s - 30. { self.noeuds.pop_front(); self.n0 += 1; } self.libres.retain(|l| l.1 > s); while self.chemin.len() > 3 && self.chemin[2].s < s - 60. && self.chemin[2].s < self.sf - 60. { self.chemin.remove(0); }
    }
    fn suite(&mut self) { let n = niveau(self.s); self.compte += 1; if self.compte >= self.prochain { self.compte = 0; self.prochain = 4 + (self.g.un() * 3.) as u32; self.figure(n); } else { self.proch_objet -= 1; if self.proch_objet < 0 { self.proch_objet = 7 + (self.g.un() * 4.) as i32; self.surprise(n); } else { self.rang(n); } } }
    /// un rang : au plus deux voies fermées sur trois ; le chemin sûr c change d'une ou deux voies, selon le temps qu'il reste
    fn rang(&mut self, n: f64) {
        let act = if self.avant != Acte::Rien { 0.12 } else { 0. }; let v = vitesse(self.s); let ecart = 0.62 + 0.78 * exp(-n * 0.5) + (self.g.un() - 0.5) * 0.14; let g = ecart.max(0.6 + act) + if self.flou { 0.75 } else { 0. }; let s = self.passe(self.s + g * v, 4.); let t = (s - self.s) / v;
        let port = t > 0.95; let mut c = if self.flou { 0 } else { self.c }; let g = &mut self.g; if g.un() < 0.72 { let w = g.signe(); c = (c + w * if port && g.un() < 0.3 { 2 } else { 1 }).clamp(-1, 1); } if self.flou && t < 1.1 { c = 0; }
        let large = g.un() < 0.07 + 0.03 * n.min(4.); let mut r: [Option<Genre>; 3] = [None; 3]; let mut a = None;
        if large { a = Some(if g.un() < 0.5 { Bas } else { Haut }); r = [a; 3]; } else {
            if g.un() < (0.16 + 0.16 * n).min(0.74) { a = Some(if g.un() < 0.55 { Bas } else { Haut }); } r[(c + 1) as usize] = a; let p = (0.5 + 0.17 * n).min(1.); let mut k = 0;
            for l in -1..=1 { if l != c && g.un() < p { let w = g.un(); r[(l + 1) as usize] = Some(if w < 0.34 + 0.1 * n.min(3.) { Plein } else if w < 0.72 { Bas } else { Haut }); k += 1; } }
            if k == 0 && a.is_none() { let l = if c != 0 { 0 } else { g.signe() }; r[(l + 1) as usize] = Some(g.un_de(&[Plein, Bas, Haut])); }
        }
        let peau = g.un(); for l in -1..=1 { if let Some(t) = r[(l + 1) as usize] { let o = self.met(t, l, s); if large { o.v = peau; } } }
        let a = match a { Some(Bas) => Acte::Saute, Some(_) => Acte::Baisse, None => Acte::Rien }; self.route(s, c, a); self.s = s + if r.contains(&Some(Plein)) { 3. } else { 0.9 }; self.c = c; self.avant = a; self.flou = false;
    }
    fn route(&mut self, s: f64, l: i32, a: Acte) { self.chemin.push(Etape { s, l, a }); }
    /* ── Les figures ── */
    fn figure(&mut self, n: f64) {
        use Figure::*; if self.sac.is_empty() { self.sac = vec![Toits, Rebonds, Descente, Boules, Toits, Rebonds]; if n > 0.5 { self.sac.extend([Balances, Boules]); } if n > 1.2 { self.sac.extend([Balances, Boules]); } self.g.meler(&mut self.sac); }
        let mut f = self.sac.pop().unwrap(); if f == Balances && self.s < self.vol_fin + 20. { f = Boules; } /* jamais de poutre dans le ciel pendant un vol */ match f { Toits => self.toits(n), Rebonds => self.rebond(n), Descente => self.descente(), Boules => self.boules(n), Balances => self.balance(n) }
    }
    /// une figure entière doit tenir hors des zones réservées
    fn debut(&mut self, l: f64) -> f64 { let s = self.s + vitesse(self.s) * if self.flou { 1.7 } else { 1.15 }; self.passe(s, l) }
    fn fini(&mut self, s: f64, l: i32) { self.s = s; self.flou = true; self.avant = Acte::Rien; self.c = l; }
    fn toits(&mut self, n: f64) {
        let v = vitesse(self.s); let l1 = tri((v * 1.25).max(12.)); let trou = v * 0.34; let deux = n > 0.7 && self.g.un() < 0.75; let l2 = if deux { tri((v * 1.05).max(11.)) } else { 0. }; let tot = 6. + l1 + if deux { trou + l2 } else { 0. }; let s = self.debut(tot + v); let a = (self.c + self.g.signe()).clamp(-1, 1);
        // a : voie du toit ; g : voie au sol toujours sûre ; m : la troisième
        let g = if a == 0 { if self.c != 0 { self.c } else { self.g.signe() } } else { 0 }; let m = -a - g; self.met(Rampe, a, s); self.met(Toit, a, s + 6.).long = l1; if deux { self.met(Toit, a, s + 6. + l1 + trou).long = l2; }
        self.met(Plein, m, s + v * 0.5); if n > 0.4 { self.met(Bas, g, s + v); } if n > 1.4 { let t = if self.g.un() < 0.5 { Bas } else { Haut }; self.met(t, g, s + v * 2.1); } if n > 1. { self.met(Bas, m, s + v * 1.6); }
        self.souffler(s - 3.); let mut k = 0; let e = self.pas_f(s); self.phrase += 1; let mut d = 2.; while d < tot - 1. { let u = if d < 6. { d / 6. * TOIT } else { TOIT }; let dt = d - 6. - l1; let saut = if deux && dt > -v * 0.16 && dt < trou + v * 0.14 { let u = (dt + v * 0.16) / (trou + v * 0.3); 4. * u * (1. - u) * 1.5 } else { 0. }; self.fruit(s + d, a as f64 * VOIE, u + 0.75 + saut, k, 0, false); k += 1; d += e; } self.regle(k);
        self.route(s + 1., a, Acte::Rien); self.route(s + tot, a, Acte::Rien); self.sf = s + tot + v * 0.4; self.fini(s + tot + v * 0.15, a);
    }
    fn rebond(&mut self, n: f64) {
        let v = vitesse(self.s); let t = 2. * 15.4 / 30.; let dd = t * v; let s = self.debut(dd + v); let a = if self.flou { 0 } else { (self.c + self.g.un_de(&[-1, 0, 1])).clamp(-1, 1) }; let g = if a == 0 { self.g.signe() } else { 0 }; let m = -a - g; let perche = n > 0.8 && self.g.un() < 0.5; // perché : la toile envoie sur un toit sans rampe
        self.met(Rebond, a, s); let q = self.g.un_de(&[Plein, Bas]); self.met(q, m, s + v * 0.3); if n > 0.6 { self.met(Bas, g, s + v * 0.75); } let l = if perche { v * 1.1 } else { 0. }; if perche { self.met(Toit, a, s + dd * 0.62).long = tri(dd * 0.3 + l); } else { self.met(Plein, a, s + dd * 0.5 - 1.5); }
        self.souffler(s - 3.); self.phrase += 1; let mut k = 0; let e = self.pas_f(s); let mut d = 1.4; while d < dd * 0.97 + l { let u = d / dd; let y = if u < 1. { 15.4 * t * u - 15. * (t * u) * (t * u) } else { 0. }; self.fruit(s + d, a as f64 * VOIE, y.max(if perche && d > dd * 0.6 { TOIT } else { 0. }) + 0.75, k, 0, false); k += 1; d += e; } self.regle(k);
        self.route(s, a, Acte::Rien); self.route(s + dd + l, a, Acte::Rien); self.sf = s + dd + l + v * 0.3; self.fini(s + dd + l + v * 0.1, a);
    }
    /// un grand moment sans obstacle : les fruits dansent d'une voie à l'autre
    fn descente(&mut self) {
        let v = vitesse(self.s); let t = 3.4; let s = self.debut(t * v); self.souffler(s); self.phrase += 1; let e = self.pas_f(s) * 0.82; let mut k = 0; let w = self.g.signe() as f64; let ph = self.g.un_de(&[1.3, 0.9]); let mut d = 0.; while d < t * v { self.fruit(s + d, w * VOIE * sin(d / v * PI * ph * 0.8), 0.75, k, 0, false); k += 1; d += e; } self.regle(k);
        self.route(s, 0, Acte::Rien); self.route(s + t * v, 0, Acte::Rien); self.sf = s + t * v + v * 0.4; self.fini(s + t * v, 0);
    }
    /// les pastèques dévalent : à chaque vague, une ou deux boules, toujours une voie libre
    fn boules(&mut self, n: f64) {
        let v = vitesse(self.s); let nb = 3 + (1. + n + self.g.un() * 2.).min(5.) as usize; let g = (1.15 - 0.12 * n).max(0.72); let s = self.debut((nb as f64 * g + 2.) * v); let mut c: i32 = 0; let mut cb: i32 = 0; self.souffler(s - v * 0.5); self.route(s - v * 0.4, 0, Acte::Rien);
        for i in 0..nb { let q = s + i as f64 * g * v; c = (c + self.g.un_de(&[-1, 1, if c != 0 { -c * 2 } else { 1 }])).clamp(-1, 1); if i > 0 && (c - cb).abs() > 1 { c = 0; } cb = c; let l: Vec<i32> = (-1..=1).filter(|l| *l != c).collect(); if self.g.un() < 0.25 + 0.2 * n { for l in l { self.met(Boule, l, q); } } else { let l = self.g.un_de(&l); self.met(Boule, l, q); } self.route(q, c, Acte::Rien); }
        let fin = s + (nb - 1) as f64 * g * v; self.fini(fin + (LACHE * ROULE - v * 0.9).max(2.), c); self.flou = false;
    }
    fn balance(&mut self, n: f64) {
        let v = vitesse(self.s); let nb = 1 + (self.g.un() * (1. + n)).min(3.) as usize; let g = (1.2 - 0.1 * n).max(0.8); let s = self.debut(nb as f64 * g * v); let mut c = if self.flou { 0 } else { self.c };
        for i in 0..nb { let q = s + i as f64 * g * v; let l = if c != 0 { c } else { self.g.signe() }; self.met(Balance, l, q).w = PI / (v * (0.95 + 0.1 * i as f64)); let d = if l == c { 0 } else { c }; if n > 1. { let t = if self.g.un() < 0.5 { Bas } else { Plein }; self.met(t, -l, q); } self.route(q, d, Acte::Rien); c = d; }
        self.s = s + (nb - 1) as f64 * g * v + 3.; self.c = c; self.flou = false; self.avant = Acte::Rien;
    }
    /* ── Les surprises, posées sur le chemin sûr ── */
    fn surprise(&mut self, _n: f64) {
        use Surprise::*; if self.sac_o.is_empty() { self.sac_o = vec![Parapluie, Aimant, Bulle, Melon, Ressort]; self.g.meler(&mut self.sac_o); if !self.deja { self.deja = true; self.sac_o.push(Bulle); } }
        let mut k = self.sac_o.pop().unwrap(); let v = vitesse(self.s); // on ne vole pas à travers la porte d'un lieu
        if k == Parapluie && self.s % LONG + v * (VOL + 2.5) > LONG - 16. { if self.sac_o.is_empty() { self.sac_o.push(Parapluie); k = Aimant; } else { std::mem::swap(&mut k, &mut self.sac_o[0]); } }
        let s = self.passe(self.s + v * 0.75, 3.); let c = if self.flou { 0 } else { self.c }; self.objets.push(Objet { id: self.id, k, l: c, s }); self.id += 1; self.route(s, c, Acte::Rien); self.s = s; self.c = c; self.flou = false; self.avant = Acte::Rien;
        if k == Parapluie { let d1 = v * VOL; self.vol_fin = s + d1; self.libres.push((s + d1 - v * 0.25, s + d1 + v)); self.phrase += 1; let e = self.pas_f(s) * 0.8; let mut i = 0; let w = self.g.signe() as f64; let mut d = v * 0.9; while d < d1 - v * 0.5 { self.fruit(s + d, w * VOIE * borne(1.7 * sin((d / v - 0.9) * 1.45), -1., 1.), HV + 0.7, i, 0, true); i += 1; d += e; } self.regle(i); }
        if k == Melon { self.libres.push((s + v * MELON - v * 0.2, s + v * MELON + v * 0.9)); }
    }
    /* ── Les fruits : des phrases de huit notes le long du chemin sûr, qui montrent où passer ── */
    fn pas_f(&self, s: f64) -> f64 { vitesse(s) * 30. / TEMPO[self.lieu(s)] }
    fn regle(&mut self, n: usize) { let ph = self.phrase; for f in self.fruits.iter_mut().rev().take_while(|f| f.ph == ph) { f.n = n; } }
    fn souffler(&mut self, s: f64) { self.semer(s); self.k = 0; self.rest = 2; }
    /// pose les fruits en croches jusqu'à fin
    fn semer(&mut self, fin: f64) {
        let fin = fin.min(self.chemin.last().unwrap().s - 1.); while self.sf < fin {
            let s = self.sf; self.sf += self.pas_f(s); if self.rest > 0 { self.rest -= 1; self.k = 0; self.neuf = true; continue; } if self.neuf { self.phrase += 1; self.neuf = false; }
            let ch = &self.chemin; let mut i = ch.len() - 1; while i > 0 && ch[i].s > s { i -= 1; } let (a, b) = (ch[i], ch[(i + 1).min(ch.len() - 1)]); let v = vitesse(s); let d = (b.s - a.s - 3.2).max(0.1); let u = doux1((s - a.s - 3.2 - (d - v * 0.5).max(0.) * 0.35) / d.min(v * 0.5)); let x = (a.l as f64 + (b.l - a.l) as f64 * u) * VOIE; let mut y: f64 = 0.75;
            for q in [a, b] { if q.a == Acte::Saute { let t = (s - q.s - 0.45).abs() / (v * 0.32); if t < 1. { y = y.max(0.75 + 1.5 * (1. - t * t)); } } else if q.a == Acte::Baisse && (s - q.s).abs() < v * 0.3 { y = 0.5; } }
            if self.obs.iter().any(|o| o.s < s + 0.8 && o.s + o.long > s - 0.8 && (o.l as f64 * VOIE - x).abs() < 1.4 && o.t != Boule && o.t != Balance && !(o.h < y || o.b > y)) { self.rest = 1; self.regle(self.k); continue; }
            self.fruit(s, x, y, self.k, 8, false); self.k += 1; if self.k >= 8 { self.k = 0; self.rest = 2 + (self.g.un() * 5.) as u32; }
        }
    }
}
