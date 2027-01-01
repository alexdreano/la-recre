//! Les personnages relevés, et leurs mouvements : les amis, sculptés par le moteur ; les Ronchons, dont le visage et le corps bougent morceau par morceau.
use crate::tables::*; use libm::{cos, exp, sin}; use std::{collections::HashMap, f64::consts::PI}; use vivant::*;
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Hu { Calme, Joie, Triste, Effort, Sonne, Grogne, Chatouille, Etonne, Touche, Prepare }
/// ce qu'une scène demande à un personnage ; ce qui n'est pas dit suit son humeur
#[derive(Clone, Copy, Default, Debug)] pub struct Cmd { pub hu: Option<Hu>, pub saut: Option<f64>, pub sq: Option<f64>, pub vite: bool, pub mains: Option<[V; 2]>, pub penche: [f64; 2], pub tete: Option<V>, pub joues: f64, pub tw: f64, pub plie: f64, pub calme: bool }
pub fn hu(h: Hu) -> Cmd { Cmd { hu: Some(h), ..Default::default() } }
pub struct Ami { pub g: N, tete: N, k: usize, pub mains: [V; 2] }
impl Ami {
    pub fn neuf(m: &mut Monde, id: Id) -> Ami { let g = m.n(&format!("amis.{id}.g")); let k = m.descendants(g).into_iter().find_map(|n| m[n].sculpte).expect("ami sculpté absent"); Ami { g, tete: m.n(&format!("amis.{id}.tete")), k, mains: [V(-0.24, 0.5, 0.16), V(0.24, 0.5, 0.16)] } }
    pub fn anime(&mut self, m: &mut Monde, dt: f64, vz: f64, saut: f64, d: &Cmd) {
        let humeur = match d.hu { Some(Hu::Joie) => Humeur::Joie, Some(Hu::Triste) => Humeur::Triste, Some(Hu::Effort) => Humeur::Effort, Some(Hu::Sonne) => Humeur::Sonne, _ => Humeur::Calme }; let b = &mut m.sculptes[self.k].bete;
        b.anime(dt, &Demande { vz, saut: d.saut.unwrap_or(saut), humeur, mains: d.mains.map_or([None; 2], |l| l.map(Some)), penche: d.penche, tete: d.tete, joues: d.joues, tw: d.tw, plie: d.plie, sq: d.sq, calme: d.calme, ..Default::default() });
        self.mains = b.tenues; let (t, r) = b.tete(); let o = &mut m[self.tete]; o.p = t; o.q = Some(qmatrice(&[r.0.0, r.0.1, r.0.2, 0., r.1.0, r.1.1, r.1.2, 0., r.2.0, r.2.1, r.2.2, 0., 0., 0., 0., 1.]));
    }
}
/// ce qu'une espèce a de particulier et qui bouge
#[derive(Clone)] enum Plus { Rien, Pinces(Vec<(N, Vec<N>)>), Dome(N, Vec<N>), Flamme(N), Gouttes(Vec<N>, bool), Cloches(N, Vec<N>), Soleil(N, Vec<N>, R) }
#[derive(Clone, Copy, Default)] struct Etat { sq: f64, f: f64, bo: f64, rx: f64, rz: f64, br: f64, ti: f64, ch: f64 }
pub struct Ronchon { pub id: Id, pub g: N, pub haut: f64, pub r: f64, pub chef: bool, tf: f64, corps: N, yeux: N, oeils: Vec<N>, joie: N, sour: Vec<N>, moue: N, bouche: N, bras: Vec<N>, fleur: N, mou: Option<N>, joues: Mat, plus: Plus, lu: f64, t: f64, cl: f64, p: Etat }
/// les Ronchons du relevé : le premier de chaque espèce, puis ses copies, gardées d'un combat à l'autre
#[derive(Default)] pub struct Reserve { libres: HashMap<Id, Vec<Ronchon>>, pris: HashMap<Id, usize> }
impl Reserve {
    pub fn prendre(&mut self, m: &mut Monde, id: Id, de: &mut De) -> Ronchon {
        let mut r = self.libres.entry(id).or_default().pop().unwrap_or_else(|| { let k = self.pris.entry(id).or_default(); *k += 1; Ronchon::neuf(m, id, *k > 1) }); r.t = de.entre(0., 9.); r.cl = 2.; r.lu = 0.12; r.p = Etat { sq: 1., bo: 0.1, ..Default::default() }; m[r.g].vu = true; m[r.g].taille(1.); r
    }
    pub fn rendre(&mut self, m: &mut Monde, r: Ronchon) { m[r.g].vu = false; self.libres.entry(r.id).or_default().push(r); }
}
impl Ronchon {
    fn neuf(m: &mut Monde, id: Id, copie: bool) -> Ronchon {
        let q = |s: &str| format!("eux.{id}.{s}"); let g = m.n(&q("g")); let mut joues = m.mats(&q("joues"))[0]; let (ici, vers) = if copie { let p = m[g].parent.unwrap(); let (n, l) = m.cloner(g, p); let vieux = joues; joues = m.copier_mat(joues); for d in m.descendants(n) { if let Some(a) = &mut m[d].maille { for x in &mut a.parts { if x.2 == vieux { x.2 = joues; } } } } (n, l) } else { (g, HashMap::new()) };
        let v = |n: N| vers.get(&n).copied().unwrap_or(n); let un = |s: &str| v(m.n(&q(s))); let tous = |s: &str| m.liste(&q(s)).into_iter().map(v).collect::<Vec<_>>(); let e = &m.plus["mesures"][id]; let nb = |k: &str| e[k].as_f64().unwrap();
        let plus = match id { "pincette" => Plus::Pinces((0..2).map(|i| (un(&format!("corps_.pinces.{i}.o")), tous(&format!("corps_.pinces.{i}.k")))).collect()), "meduse" => Plus::Dome(un("corps_.dome"), tous("corps_.bras")), "chandelle" => Plus::Flamme(un("corps_.flamme")), "soupir" | "grossoupir" => Plus::Gouttes(tous("corps_.gouttes"), id == "grossoupir"), "reveil" => Plus::Cloches(un("corps_.marteau"), tous("corps_.cloches")), "soleil" => Plus::Soleil(un("corps_.cour"), tous("corps_.rayons"), m.partage(&q("corps_.lu"))), _ => Plus::Rien };
        Ronchon { id, g: ici, haut: nb("haut"), r: nb("r"), chef: e["chef"] == true, tf: nb("fl"), corps: un("corps"), yeux: un("yeux"), oeils: tous("oeils"), joie: un("joie"), sour: tous("sour"), moue: un("moue"), bouche: un("bouche"), bras: tous("bras"), fleur: un("fleur"), mou: m.cherche(&q("mou")).map(v), joues, plus, lu: 0.12, t: 0., cl: 2., p: Etat::default() }
    }
    pub fn anime(&mut self, m: &mut Monde, dt: f64, fleuri: bool, h: Hu, d: &Cmd, de: &mut De) {
        self.t += dt; let t = self.t; let va = |v: &mut f64, b: f64, k: f64| { *v += (b - *v) * (1. - exp(-dt * k)); *v }; let p = &mut self.p; let (gai, et, pr, joie, chat, touche, l) = (h == Hu::Joie || h == Hu::Chatouille, h == Hu::Etonne, h == Hu::Prepare, h == Hu::Joie, h == Hu::Chatouille, h == Hu::Touche, self.chef); let si = |b: bool, v: f64| if b { v } else { 0. }; let ou = |b: bool, x: f64, y: f64| if b { x } else { y };
        let pas = si(d.vite, sin(t * ou(l, 6., 9.)).abs()); let trem = if pr { sin(t * 46.) * 0.016 } else { si(chat, sin(t * 38.) * 0.03) };
        let sq = va(&mut p.sq, d.sq.unwrap_or(1.) + si(pr, 0.1) - si(touche, 0.2) + pas * 0.1, 18.) + sin(t * ou(l, 1.7, 2.4)) * 0.022 + si(joie, sin(t * 9.) * 0.06); let rz = va(&mut p.rz, if joie { sin(t * 4.5) * 0.13 } else { si(chat, sin(t * 17.) * 0.16) } + si(d.vite, sin(t * ou(l, 6., 9.)) * 0.1), 20.); let rx = va(&mut p.rx, if d.vite { 0.16 } else if pr { -0.14 } else { -si(touche, 0.22) }, 12.);
        let o = &mut m[self.corps]; let k = 1. / sq.max(0.01).sqrt(); o.e = V(k, sq, k); o.p = V(trem, d.saut.unwrap_or(0.) + pas * ou(l, 0.14, 0.22) + si(joie, sin(t * 4.5).abs() * ou(l, 0.12, 0.16)), 0.); o.r.2 = rz; o.r.0 = rx;
        self.cl -= dt; if self.cl < -0.13 { self.cl = de.entre(1.8, 4.6); } m[self.yeux].vu = !gai; m[self.joie].vu = gai; for o in &self.oeils { m[*o].e.1 = if self.cl < 0. { 0.1 } else { ou(et, 1.25, 0.74) }; }
        let f = va(&mut p.f, ou(gai || et, 0., 1.), 14.); for (i, s) in self.sour.iter().enumerate() { let k = ou(i == 0, -1., 1.); let o = &mut m[*s]; o.r.2 = PI / 2. + k * (mel(-0.22, 0.48, f) + si(pr, 0.12)); o.p.1 = mel(0.215, 0.13, f) + si(pr, sin(t * 30.) * 0.004); o.p.0 = k * mel(0.14, 0.118, f); }
        let bo = va(&mut p.bo, if gai { 1.05 + 0.12 * sin(t * 14.) } else if et { 0.75 } else { ou(pr, 0.5, 0.05) }, 16.); let o = &mut m[self.bouche]; o.vu = bo > 0.16; o.e = V(ou(et, 0.7, 1.), bo, 1.); m[self.moue].vu = bo <= 0.16; let ch = va(&mut p.ch, if pr { 0.9 } else { ou(gai, 0.62, 0.32) }, 6.); m.regler(self.joues, "opacity", &[ch]);
        let br = va(&mut p.br, if joie { 1. } else if chat { 0.7 + 0.3 * sin(t * 30.) } else { si(pr, 0.55) }, 12.); for (i, b) in self.bras.iter().enumerate() { let s = ou(i == 0, -1., 1.); let o = &mut m[*b]; o.r.2 = s * (br * 2.3 + sin(t * 2.2 + s) * 0.05 + si(joie, sin(t * 14. + s) * 0.2)); o.r.0 = -si(pr, 0.4); }
        if let Some(n) = self.mou { let o = &mut m[n]; o.r.2 = sin(t * 2. + 0.5) * 0.035 - rz * 0.8; o.r.0 = -rx * 0.7 + ou(gai || et, -0.12, 0.1) * ou(l, 0.2, 1.); }
        match &self.plus {
            Plus::Rien => {}
            Plus::Pinces(q) => for (i, (o, k)) in q.iter().enumerate() { let s = ou(i == 0, -1., 1.); let v = if joie { 12. } else { ou(pr, 20., 3.) }; m[*o].r.2 = sin(t * 2. + s) * 0.08 - si(joie, s * 0.25); for (i, q) in k.iter().enumerate() { m[*q].r.2 = ou(i > 0, -1., 1.) * (0.12 + 0.16 * sin(t * v + s).max(0.)); } },
            Plus::Dome(o, b) => { let q = sin(t * 1.9 + 0.6); if let Some(c) = self.mou { m[c].p.1 = 0.66 + sin(t * 1.9) * 0.05; } m[*o].e = V(1. + q * 0.04, 1. - q * 0.06, 1. + q * 0.04); for (i, n) in b.iter().enumerate() { let i = i as f64; m[*n].r = V(sin(t * 1.9 + i) * 0.22, 0., cos(t * 1.9 + i * 1.3) * 0.22); } }
            Plus::Flamme(o) => { let k = if gai { 1.35 } else { ou(pr, 0.9, 0.55) }; let o = &mut m[*o]; o.e = V(k * (1. + 0.08 * sin(t * 13.)), k * (1. + 0.16 * sin(t * 9. + 1.)), k); o.r.2 = sin(t * 5.) * 0.12; }
            Plus::Gouttes(q, gros) => { if let Some(n) = self.mou { m[n].p.1 = if *gros { 0.25 + sin(t * 1.1) * 0.07 } else { 0.34 + sin(t * 1.6) * 0.06 }; } let n = q.len() as f64; for (i, q) in q.iter().enumerate() { let i = i as f64; let u = (t * ou(*gros, 0.55, 0.7) + i / n).fract(); let o = &mut m[*q]; o.vu = !gai; if *gros { o.p = V((i - 2.) * 0.5, 0.55 - u * 0.55, 0.1); o.taille(sin(u * PI) + 0.01); } else { o.p = V((i - 1.) * 0.3, 0.4 - u * 0.38, 0.04); o.taille(sin(u * PI) * 1.1 + 0.01); } } }
            Plus::Cloches(o, c) => { let k = if pr { 1. } else if joie { 0.6 } else { si(sin(t * 0.9) > 0.9, 0.5) }; m[*o].r.2 = sin(t * 44.) * 0.5 * k; for (i, n) in c.iter().enumerate() { m[*n].p.1 = 1.06 + sin(t * 44. + i as f64).abs() * 0.03 * k; } }
            Plus::Soleil(o, l, lu) => { va(&mut self.lu, if gai { 1. } else { ou(pr, 0.55, 0.12) }, 3.); m.mettre(*lu, &[self.lu]); m[*o].r.2 = t * ou(gai, 0.5, 0.08); for (i, n) in l.iter().enumerate() { m[*n].e.1 = ou(gai, 1.04, 0.82) + sin(t * ou(gai, 7., 2.) + i as f64 * 1.7) * 0.05; } }
        }
        let ti = va(&mut p.ti, fleuri as u8 as f64, 5.); let o = &mut m[self.fleur]; o.taille((ti * self.tf * (1. + 0.1 * sin(t * 5.))).max(0.001)); o.r.2 = sin(t * 3.) * 0.15;
    }
}
