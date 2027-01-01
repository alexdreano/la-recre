//! Les règles de l'île : ce qu'on pose et comment ça s'emboîte, qui vient habiter et pourquoi, l'annulation, la sauvegarde.
use std::collections::HashMap;
pub const N: usize = 12; pub const NN: usize = N * N; pub const NIV: u8 = 3; pub const ETAGES: u8 = 6; pub const TEINTES: u8 = 6;
/// devant, droite, derrière, gauche
pub const COTES: [[i32; 2]; 4] = [[0, 1], [1, 0], [0, -1], [-1, 0]];
pub fn hasard(i: usize) -> f64 { let mut x = ((i as u64 + 11) * 2654435761) as u32; x ^= x >> 15; x = x.wrapping_mul(2246822519); (x ^ x >> 13) as f64 / 4294967296. }
/// ce qui tient sur une case, dans l'ordre des sauvegardes ; puis le sol, puis ce que l'on compte pour les animaux
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Default, PartialOrd, Ord)] #[repr(u8)] pub enum K { #[default] Rien, Chemin, Maison, Barriere, Lanterne, Arbre, Sapin, Fruitier, Fleurs, Potager, Champignon, Balancoire, Toboggan, Trampoline, Banc, Feu, Kiosque, Moulin, Phare, Puits, Ruche, Ballon, Bateau, Terre, Eau, Haut, Grand, Pont, Colline }
use K::*;
pub const TOUTES: [K; 29] = [Rien, Chemin, Maison, Barriere, Lanterne, Arbre, Sapin, Fruitier, Fleurs, Potager, Champignon, Balancoire, Toboggan, Trampoline, Banc, Feu, Kiosque, Moulin, Phare, Puits, Ruche, Ballon, Bateau, Terre, Eau, Haut, Grand, Pont, Colline];
const NOMS: [&str; 29] = ["", "chemin", "maison", "barriere", "lanterne", "arbre", "sapin", "fruitier", "fleurs", "potager", "champignon", "balancoire", "toboggan", "trampoline", "banc", "feu", "kiosque", "moulin", "phare", "puits", "ruche", "ballon", "bateau", "terre", "eau", "haut", "grand", "pont", "colline"];
impl K {
    pub fn nom(self) -> &'static str { NOMS[self as usize] } pub fn de(nom: &str) -> Option<K> { NOMS.iter().position(|n| *n == nom).map(|i| TOUTES[i]) }
    /// se pose d'un seul geste, en glissant
    pub fn trait_(self) -> bool { matches!(self, Terre | Eau | Chemin | Barriere | Fleurs | Potager) }
    /// grandit quand on le repose dessus, jusque-là
    pub fn max(self) -> u8 { match self { Maison => ETAGES, Arbre | Sapin => 3, Fruitier | Champignon => 2, _ => 1 } }
    pub fn teinte(self) -> bool { matches!(self, Maison | Barriere | Fleurs | Champignon | Balancoire | Toboggan | Trampoline | Banc | Kiosque | Moulin | Phare | Ruche | Ballon | Bateau) }
    /// 1 : tient aussi sur l'eau ; 2 : seulement sur l'eau
    pub fn eau(self) -> u8 { match self { Chemin | Maison => 1, Bateau => 2, _ => 0 } }
    /// une case où l'on peut marcher
    pub fn libre(self) -> bool { matches!(self, Rien | Chemin | Fleurs | Potager | Champignon | Lanterne | Arbre | Sapin | Fruitier | Barriere) }
    pub fn existe(self) -> bool { self != Rien && self <= Eau }
}
#[derive(Clone, Copy, PartialEq, Eq, Debug)] pub enum Logis { Maison, Eau, Arbre, Phare, Terrier }
impl Logis { fn k(self) -> K { match self { Logis::Maison => Maison, Logis::Eau => Eau, Logis::Arbre => Arbre, Logis::Phare => Phare, Logis::Terrier => Terre } } }
#[derive(Clone, Copy, PartialEq, Eq, Debug, Hash, PartialOrd, Ord)] pub enum Ou { Pre, Lagon, Automne, Neige }
pub const ILES: [Ou; 4] = [Ou::Pre, Ou::Lagon, Ou::Automne, Ou::Neige];
impl Ou { pub fn nom(self) -> &'static str { ["pre", "lagon", "automne", "neige"][self as usize] } pub fn de(n: &str) -> Option<Ou> { ILES.into_iter().find(|i| i.nom() == n) } }
/// un animal : où il dort, ce qu'il lui faut pour venir, ses envies une fois installé, et s'il sort le soir
pub struct Habitant { pub nom: &'static str, pub logis: Logis, pub veut: &'static [(K, u32)], pub aime: [K; 3], pub nuit: bool, pub ile: Option<Ou> }
const fn h(nom: &'static str, logis: Logis, veut: &'static [(K, u32)], aime: [K; 3]) -> Habitant { Habitant { nom, logis, veut, aime, nuit: false, ile: None } }
const fn nuit(h: Habitant) -> Habitant { Habitant { nuit: true, ..h } } const fn sur(h: Habitant, i: Ou) -> Habitant { Habitant { ile: Some(i), ..h } }
pub const HABITANTS: [Habitant; 28] = [
    h("souris", Logis::Maison, &[(Maison, 1)], [Fleurs, Champignon, Banc]), h("lapin", Logis::Maison, &[(Potager, 2)], [Potager, Fleurs, Trampoline]), h("canard", Logis::Eau, &[(Eau, 2)], [Eau, Bateau, Fleurs]), h("ecureuil", Logis::Arbre, &[(Arbre, 3)], [Arbre, Sapin, Toboggan]),
    nuit(h("herisson", Logis::Maison, &[(Fleurs, 4)], [Fleurs, Champignon, Lanterne])), h("renard", Logis::Maison, &[(Sapin, 3)], [Sapin, Feu, Ruche]), h("grenouille", Logis::Eau, &[(Eau, 3), (Champignon, 2)], [Champignon, Eau, Trampoline]), h("ours", Logis::Maison, &[(Ruche, 1)], [Ruche, Sapin, Banc]),
    nuit(h("chat", Logis::Maison, &[(Haut, 3), (Lanterne, 1)], [Lanterne, Bateau, Maison])), h("tortue", Logis::Maison, &[(Chemin, 8)], [Chemin, Puits, Fleurs]), h("cochon", Logis::Maison, &[(Banc, 1)], [Potager, Fruitier, Banc]), h("mouton", Logis::Maison, &[(Barriere, 5)], [Barriere, Fleurs, Moulin]),
    nuit(h("raton", Logis::Maison, &[(Feu, 1)], [Feu, Puits, Lanterne])), h("singe", Logis::Maison, &[(Balancoire, 1), (Fruitier, 1)], [Fruitier, Balancoire, Kiosque]), h("castor", Logis::Maison, &[(Pont, 3)], [Chemin, Eau, Arbre]), nuit(h("hibou", Logis::Arbre, &[(Grand, 1)], [Arbre, Phare, Lanterne])),
    h("taupe", Logis::Terrier, &[(Colline, 3)], [Terre, Potager, Champignon]), h("loutre", Logis::Maison, &[(Bateau, 1)], [Bateau, Eau, Toboggan]), h("kangourou", Logis::Maison, &[(Trampoline, 1)], [Trampoline, Terre, Ballon]), h("macareux", Logis::Phare, &[(Phare, 1)], [Phare, Bateau, Terre]),
    sur(h("vache", Logis::Maison, &[(Moulin, 1)], [Fleurs, Moulin, Kiosque]), Ou::Pre), sur(h("elephant", Logis::Maison, &[(Puits, 1)], [Puits, Fruitier, Ballon]), Ou::Pre), sur(h("flamant", Logis::Eau, &[(Eau, 7)], [Eau, Fleurs, Kiosque]), Ou::Lagon), sur(h("girafe", Logis::Maison, &[(Haut, 5)], [Maison, Arbre, Phare]), Ou::Lagon),
    sur(h("cerf", Logis::Maison, &[(Kiosque, 1)], [Kiosque, Arbre, Champignon]), Ou::Automne), sur(h("panda", Logis::Arbre, &[(Ballon, 1)], [Ballon, Balancoire, Arbre]), Ou::Automne), sur(h("pingouin", Logis::Maison, &[(Toboggan, 1)], [Toboggan, Bateau, Terre]), Ou::Neige), sur(h("ourson", Logis::Maison, &[(Feu, 1), (Sapin, 4)], [Sapin, Puits, Maison]), Ou::Neige)];
pub fn habitants_de(ile: Ou) -> impl Iterator<Item = usize> { (0..HABITANTS.len()).filter(move |h| HABITANTS[*h].ile.is_none_or(|i| i == ile)) }
pub fn habitant(nom: &str) -> Option<usize> { HABITANTS.iter().position(|h| h.nom == nom) }
/// les îles de départ : # terre, 2 et 3 collines, ~ bassin, a A arbre, s S sapin, f fleurs, o fruitier
const PLANS: [[&str; N]; 4] = [
    ["............", "............", "...sA##.....", "..S22###a...", "..#22####...", "..####f###..", "..a######A..", "..##~~###f..", "...#~~###...", "...#####....", "....a##.....", "............"],
    ["............", ".......a#...", "..A##..##...", ".a####......", ".#####..##..", "..####f####.", "...#######A.", "...##~####..", "..f#~~###...", "..a#~##.....", "....##......", "............"],
    ["............", "....a##.....", "..A2332#....", "..#2332##...", "..#22####A..", "..#######a..", "...####~##..", "..o####~###.", "..#####~~#..", "...a####....", ".....##.....", "............"],
    ["............", "......S.....", "...S####....", "..s#22##S...", "..##22###s..", "...##S####..", "..#######2..", "..s##~~##2..", "...##~~###..", "....####S...", ".....s#.....", "............"]];
/// hauteur, bassin, objet, taille, couleur
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)] pub struct Case { pub h: u8, pub s: bool, pub k: K, pub n: u8, pub c: u8 }
impl Case { fn vider(&mut self) { self.k = Rien; self.n = 0; self.c = 0; }
    /// une maison posée sur la mer est au niveau du rivage : elle se soude à celles du bord
    pub fn niv(&self) -> u8 { self.h.max(1) } }
/// un habitant installé : son espèce, sa case (−1 : il campe), ses joies
#[derive(Clone, Copy, PartialEq, Debug)] pub struct Gens { pub id: usize, pub l: i32, pub j: u32 }
/// ce qui manque : n fois k, il y en a déjà a
#[derive(Clone, Copy, PartialEq, Debug)] pub struct Manque { pub k: K, pub n: u32, pub a: u32, pub logis: bool }
pub struct Compte(pub [u32; 29], /** étages en tout */ pub u32);
#[derive(Clone)] pub struct Ile { pub id: Ou, pub c: Vec<Case>, pub gens: Vec<Gens>, passe: Vec<Vec<(usize, Case)>>, trait_: Option<Vec<(usize, Case)>>, pub coeurs: u32 }
impl Ile {
    pub fn vide(id: Ou) -> Ile { Ile { id, c: vec![Case::default(); NN], gens: vec![], passe: vec![], trait_: None, coeurs: 0 } }
    pub fn neuve(id: Ou) -> Ile { let mut i = Ile::vide(id); for (z, l) in PLANS[id as usize].iter().enumerate() { for (x, q) in l.bytes().enumerate() { if q == b'.' { continue; } let c = &mut i.c[z * N + x]; c.h = match q { b'2' => 2, b'3' => 3, _ => 1 }; c.s = q == b'~'; if let Some((k, n)) = match q { b'a' => Some((Arbre, 1)), b'A' => Some((Arbre, 2)), b's' => Some((Sapin, 1)), b'S' => Some((Sapin, 2)), b'f' => Some((Fleurs, 1)), b'o' => Some((Fruitier, 1)), _ => None } { c.k = k; c.n = n; c.c = (k == Fleurs) as u8; } } } i }
    pub fn ou(&self, x: i32, z: i32) -> Option<&Case> { let n = N as i32; (x >= 0 && z >= 0 && x < n && z < n).then(|| &self.c[(z * n + x) as usize]) }
    pub fn voisin(&self, i: usize, d: usize) -> Option<usize> { let (x, z) = ((i % N) as i32 + COTES[d][0], (i / N) as i32 + COTES[d][1]); let n = N as i32; (x >= 0 && z >= 0 && x < n && z < n).then_some((z * n + x) as usize) }
    pub fn mouille(&self, i: usize) -> bool { let c = self.c[i]; c.h == 0 || c.s }
    /* ── Poser, enlever, déplacer : rien n'est interdit, l'île s'adapte ── */
    /// ce que deviendrait la case, ou rien si ça ne change pas
    pub fn apres(&self, i: usize, k: K, t: u8) -> Option<Case> {
        let c = self.c[i]; let mut r = c; if !k.existe() { return None; }
        if k == Terre { if c.s { r.s = false; } else if c.h < NIV { r.h += 1; } else { return None; } if r.k == Bateau { r.vider(); } return Some(r); }
        if k == Eau { if c.h == 0 || c.s { return None; } r.s = true; if r.k != Rien && r.k.eau() == 0 { r.vider(); } return Some(r); }
        if c.k == k { if k.max() > 1 && c.n < k.max() { r.n += 1; if k.teinte() { r.c = t; } return Some(r); } if k.teinte() && c.c != t { r.c = t; return Some(r); } return None; }
        if matches!(c.k, Maison | Phare | Moulin) { return None; } // les grands bâtiments ne disparaissent pas par mégarde : il faut la gomme
        r = Ile::tient(r, k); r.k = k; r.n = 1; r.c = if k.teinte() { t } else { 0 }; Some(r)
    }
    /// le sol qu'il faut sous un objet
    fn tient(mut r: Case, k: K) -> Case { if k == Rien { return r; } match k.eau() { 2 => { if r.h > 0 { r.s = true; } } 0 => { r.s = false; r.h = r.h.max(1); } _ => {} } r }
    pub fn sans(&self, i: usize) -> Option<Case> { let mut r = self.c[i]; if r.k == Maison && r.n > 1 { r.n -= 1; } else if r.k != Rien { r.vider(); } else if r.s { r.s = false; } else if r.h > 0 { r.h -= 1; } else { return None; } Some(r) }
    fn noter(&mut self, l: Vec<(usize, Case)>) -> bool { let mut d = vec![]; for (i, r) in l { if self.c[i] != r { d.push((i, self.c[i])); self.c[i] = r; } } if d.is_empty() { return false; } match &mut self.trait_ { Some(t) => t.extend(d), None => { self.passe.push(d); if self.passe.len() > 300 { self.passe.remove(0); } } } true }
    pub fn poser(&mut self, i: usize, k: K, t: u8) -> bool { self.apres(i, k, t).is_some_and(|r| self.noter(vec![(i, r)])) }
    pub fn enlever(&mut self, i: usize) -> bool { self.sans(i).is_some_and(|r| self.noter(vec![(i, r)])) }
    /// un objet change de case ; s'il y en avait un à l'arrivée, ils échangent leur place
    pub fn deplacer(&mut self, a: usize, b: usize) -> bool { let (ca, cb) = (self.c[a], self.c[b]); if a == b || ca.k == Rien { return false; } let met = |c: Case, o: Case| Case { k: o.k, n: o.n, c: o.c, ..Ile::tient(c, o.k) }; let ok = self.noter(vec![(b, met(cb, ca)), (a, met(ca, cb))]); if ok { for g in &mut self.gens { if g.l == a as i32 { g.l = b as i32; } else if g.l == b as i32 { g.l = a as i32; } } } ok }
    /// un geste continu s'annule d'un seul coup
    pub fn debut(&mut self) { self.trait_ = Some(vec![]); } pub fn fin(&mut self) { if let Some(t) = self.trait_.take() && !t.is_empty() { self.passe.push(t); } }
    pub fn annulable(&self) -> bool { !self.passe.is_empty() }
    /// les cases rendues à leur état d'avant
    pub fn annuler(&mut self) -> Option<Vec<usize>> { self.fin(); let d = self.passe.pop()?; for (i, av) in d.iter().rev() { self.c[*i] = *av; } let mut l = vec![]; for (i, _) in d { if !l.contains(&i) { l.push(i); } } Some(l) }
    pub fn tout_effacer(&mut self) -> bool { let c = Ile::neuve(self.id).c; self.noter(c.into_iter().enumerate().collect()) }
    /* ── Comment les cases s'accordent ── */
    /// côté de la porte : vers un chemin, sinon vers un bout de terrain libre, sinon n'importe quel mur extérieur
    pub fn porte(&self, i: usize) -> Option<usize> {
        let c = self.c[i]; if c.k != Maison { return None; } let (mut m, mut best) = (None, 0.); for d in 0..4 { let v = self.voisin(i, d).map(|j| self.c[j]); if v.is_some_and(|v| v.k == Maison && v.niv() == c.niv()) { continue; } let mut p = 1.; if let Some(v) = v { let dh = (v.h as f64 - c.h as f64).abs(); p = if v.k == Chemin { 60. - 9. * dh + if v.h > 0 { 3. } else { 0. } } else if v.h > 0 && !v.s { (if v.k == Rien { 30. } else if v.k.libre() { 24. } else { 9. }) - 6. * dh } else { 3. }; } p += [0.6, 0.5, 0.1, 0.3][d]; if p > best { best = p; m = Some(d); } } m
    }
    /// toutes les cases d'un même bâtiment
    pub fn batisse(&self, i: usize) -> Vec<usize> { let mut l = vec![i]; let mut a = 0; while a < l.len() { for d in 0..4 { if let Some(j) = self.voisin(l[a], d) && !l.contains(&j) && self.c[j].k == Maison && self.c[j].niv() == self.c[i].niv() { l.push(j); } } a += 1; } l }
    pub fn entree(&self, i: usize) -> Option<usize> { if self.c.get(i)?.k != Maison { return None; } self.batisse(i).into_iter().find(|j| self.porte(*j).is_some()) }
    pub fn relie(&self, i: usize, d: usize) -> bool { let c = self.c[i]; let Some(j) = self.voisin(i, d) else { return false }; let v = self.c[j]; if c.k == Chemin { v.k == Chemin && v.niv().abs_diff(c.niv()) < 2 || v.k == Maison && self.porte(j) == Some((d + 2) % 4) } else { v.k == c.k && v.h == c.h } }
    /* ── Qui peut venir ── */
    pub fn compter(&self) -> Compte { let mut s = Compte([0; 29], 0); for (i, c) in self.c.iter().enumerate() { let n = &mut s.0; n[Terre as usize] += (c.h > 0) as u32; n[Colline as usize] += (c.h > 1) as u32; n[Eau as usize] += c.s as u32; if c.k == Rien { continue; } n[c.k as usize] += 1; if c.k == Maison { s.1 += c.n as u32; n[Haut as usize] = n[Haut as usize].max(c.n as u32); } n[Grand as usize] += (c.k == Arbre && c.n == 3) as u32; n[Pont as usize] += (c.k == Chemin && self.mouille(i)) as u32; } s }
    fn places(s: &Compte, l: Logis) -> u32 { match l { Logis::Maison => s.1, Logis::Eau => s.0[Eau as usize], Logis::Arbre => s.0[Arbre as usize], Logis::Phare => s.0[Phare as usize] * 2, Logis::Terrier => 99 } }
    pub fn ici(&self, id: usize) -> bool { self.gens.iter().any(|g| g.id == id) }
    pub fn manque(&self, id: usize, s: &Compte) -> Vec<Manque> { let h = &HABITANTS[id]; let mut l: Vec<Manque> = h.veut.iter().filter(|(k, n)| s.0[*k as usize] < *n).map(|(k, n)| Manque { k: *k, n: *n, a: s.0[*k as usize], logis: false }).collect(); let pris = self.gens.iter().filter(|g| HABITANTS[g.id].logis == h.logis).count() as u32; let p = Ile::places(s, h.logis); if p <= pris && !l.iter().any(|m| m.k == h.logis.k()) { l.push(Manque { k: h.logis.k(), n: p + 1, a: p, logis: true }); } l }
    pub fn absents(&self) -> Vec<usize> { habitants_de(self.id).filter(|h| !self.ici(*h)).collect() }
    pub fn prets(&self) -> Vec<usize> { let s = self.compter(); self.absents().into_iter().filter(|h| self.manque(*h, &s).is_empty()).collect() }
    /// le prochain visiteur à encourager : celui à qui il manque le moins de choses
    pub fn espoir(&self, sauf: &[usize]) -> Option<usize> { let s = self.compter(); let (mut m, mut best) = (None, 1e9); for (r, h) in self.absents().into_iter().enumerate() { if sauf.contains(&h) { continue; } let l = self.manque(h, &s); if l.is_empty() { continue; } let p = l.iter().map(|l| 1. + (l.n - l.a) as f64 * if matches!(l.k, Chemin | Fleurs) { 0.3 } else { 0.7 }).sum::<f64>() + r as f64 * 0.35; if p < best { best = p; m = Some(h); } } m }
    /// chacun a son logis ; quand le sien disparaît, il en prend un autre, sinon il campe sans jamais partir
    pub fn loger(&mut self) {
        let mut pris: HashMap<usize, u8> = HashMap::new(); let libre = |me: &Ile, pris: &HashMap<usize, u8>, id: usize, i: usize| { let c = me.c[i]; let p = pris.get(&i).copied().unwrap_or(0); match HABITANTS[id].logis { Logis::Maison => c.k == Maison && p < c.n && me.entree(i).is_some(), Logis::Eau => c.s && c.k == Rien && p < 1, Logis::Arbre => c.k == Arbre && p < 1, Logis::Phare => c.k == Phare && p < 2, Logis::Terrier => c.h > 1 && !c.s && c.k == Rien && p < 1 } };
        let mut reste = vec![]; for g in 0..self.gens.len() { let q = self.gens[g]; if q.l >= 0 && libre(self, &pris, q.id, q.l as usize) { *pris.entry(q.l as usize).or_default() += 1; } else { reste.push(g); } }
        for g in reste { let id = self.gens[g].id; let (mut m, mut best) = (-1, -1.); for i in 0..NN { if libre(self, &pris, id, i) { let c = self.c[i]; let p = hasard(i * 7 + id * 131) + if c.k == Arbre && HABITANTS[id].nom == "hibou" { c.n as f64 } else { 0. } - pris.get(&i).copied().unwrap_or(0) as f64 * 0.4; if p > best { best = p; m = i as i32; } } } self.gens[g].l = m; if m >= 0 { *pris.entry(m as usize).or_default() += 1; } }
    }
    pub fn accueillir(&mut self, id: usize) -> bool { if self.ici(id) { return false; } self.gens.push(Gens { id, l: -1, j: 0 }); self.loger(); true }
    /* ── Sauvegarde : un texte court, avec de quoi vérifier qu'il est entier ── */
    pub fn ecrire(&self) -> String { let mut t: String = self.c.iter().map(|c| format!("{}{}{}{}{}", c.h, c.s as u8, b36(c.k as u32), c.n, c.c)).collect(); t += "|"; t += &self.gens.iter().map(|g| format!("{}.{}.{}", b36(g.id as u32), g.l, g.j)).collect::<Vec<_>>().join(","); t += &format!("|{}", self.coeurs); format!("1|{}|{t}|{}", self.id.nom(), somme(&format!("{}{t}", self.id.nom()))) }
    pub fn lire(texte: &str, id: Ou) -> Option<Ile> {
        let p: Vec<&str> = texte.split('|').collect(); if p.len() != 6 || p[0] != "1" || p[1] != id.nom() || p[2].len() != NN * 5 || !texte.is_ascii() || somme(&format!("{}{}", p[1], p[2..5].join("|"))) != p[5] { return None; }
        let mut i = Ile::vide(id); let b = |v: u8, a: u8, z: u8| (v as char).to_digit(10).map_or(a, |v| (v as u8).clamp(a, z)); for (q, c) in p[2].as_bytes().chunks_exact(5).zip(&mut i.c) { let k = (q[2] as char).to_digit(36).filter(|k| (1..=22).contains(k)).map_or(Rien, |k| TOUTES[k as usize]); c.h = b(q[0], 0, NIV); c.s = c.h > 0 && b(q[1], 0, 1) == 1; if k != Rien { c.k = k; c.n = b(q[3], 1, k.max()); c.c = if k.teinte() { b(q[4], 0, TEINTES - 1) } else { 0 }; *c = Ile::tient(*c, k); } }
        for g in p[3].split(',') { let mut e = g.split('.'); let (Some(a), l, j) = (e.next().and_then(|a| usize::from_str_radix(a, 36).ok()), e.next(), e.next()) else { continue }; if habitants_de(id).any(|h| h == a) && !i.ici(a) { let f = |v: Option<&str>, a: i64, z: i64| v.and_then(|v| v.parse::<i64>().ok()).unwrap_or(a).clamp(a, z); i.gens.push(Gens { id: a, l: f(l, -1, NN as i64 - 1) as i32, j: f(j, 0, 1000000) as u32 }); } }
        i.coeurs = p[4].parse::<i64>().unwrap_or(0).clamp(0, 10000000) as u32; i.loger(); Some(i)
    }
}
fn b36(mut n: u32) -> String { let mut s = vec![]; loop { s.push(char::from_digit(n % 36, 36).unwrap()); n /= 36; if n == 0 { break; } } s.iter().rev().collect() }
fn somme(t: &str) -> String { b36(t.bytes().fold(5381u32, |a, b| a.wrapping_mul(33) ^ b as u32)) }

#[cfg(test)] mod essais { use super::*;
    struct H(u64); impl H { fn n(&mut self, n: usize) -> usize { self.0 = self.0 * 16807 % 2147483647; (self.0 % n as u64) as usize } }
    fn coherent(i: &Ile) { for q in 0..NN { let c = i.c[q]; assert!(c.h <= 3 && (!c.s || c.h > 0)); if c.k == Rien { assert!(c.n == 0 && c.c == 0); continue; } assert!(c.n >= 1 && c.n <= c.k.max() && c.c < TEINTES); if c.k.eau() == 0 { assert!(c.h > 0 && !c.s); } if c.k.eau() == 2 { assert!(i.mouille(q)); } if let Some(d) = i.porte(q) { assert!(i.voisin(q, d).is_none_or(|v| i.c[v].k != Maison || i.c[v].niv() != c.niv())); } } }
    #[test] fn tout_reste_coherent_s_annule_et_se_relit() {
        let mut h = H(7); let poses: Vec<K> = TOUTES.into_iter().filter(|k| k.existe()).collect(); for p in 0..160 { let id = ILES[p % 4]; let mut i = Ile::neuve(id); let mut pas = vec![i.c.clone()]; for q in 0..220 { let a = h.n(NN); let t = h.n(100); let ok = if t < 72 { let k = poses[h.n(poses.len())]; i.poser(a, k, h.n(6) as u8) } else if t < 84 { i.enlever(a) } else if t < 94 { i.deplacer(a, h.n(NN)) } else { i.debut(); for r in 0..5 { i.poser((a + r) % NN, Chemin, 0); } i.fin(); i.c != *pas.last().unwrap() }; assert_eq!(ok, i.c != *pas.last().unwrap()); if ok { pas.push(i.c.clone()); }
                if q % 11 == 0 { let l = i.prets(); if !l.is_empty() { assert!(i.accueillir(l[h.n(l.len())])); } i.loger(); for q in 0..NN { let n = i.gens.iter().filter(|g| g.l == q as i32).count(); let c = i.c[q]; assert!(n <= if c.k == Maison { c.n as usize } else if c.k == Phare { 2 } else { 1 }); } } } coherent(&i);
            i.loger(); let t = i.ecrire(); let l = Ile::lire(&t, id).unwrap(); assert!(l.c == i.c && l.ecrire() == t); for _ in 0..12 { let a = h.n(t.len()); let m = format!("{}{}{}", &t[..a], ["z", "0", "|", "9", "."][h.n(5)], &t[a + 1..]); if m != t { assert!(Ile::lire(&m, id).is_none()); } } assert!(Ile::lire(&t[..h.n(t.len())], id).is_none());
            while pas.len() > 1 { assert_eq!(i.c, pas.pop().unwrap()); i.annuler(); } assert_eq!(i.c, pas[0]); }
        for t in ["", "1|pre", "{}", "1|pre||||"] { assert!(Ile::lire(t, Ou::Pre).is_none()); }
    }
    #[test] fn on_peut_accueillir_tout_le_monde() { for id in ILES { let mut i = Ile::neuve(id); for _ in 0..400 { if i.absents().is_empty() { break; } if let Some(p) = i.prets().first() { i.accueillir(*p); continue; } let e = i.espoir(&[]).unwrap(); assert!(crate::robot::construire(&mut i, e).is_some()); } assert!(i.absents().is_empty(), "{id:?} : {:?}", i.absents()); } }
    #[test] fn chaque_element_sert_a_un_animal() { for k in TOUTES.into_iter().filter(|k| k.existe()) { assert!(HABITANTS.iter().any(|h| h.aime.contains(&k) || h.veut.iter().any(|v| v.0 == k)), "{k:?}"); } }
}
