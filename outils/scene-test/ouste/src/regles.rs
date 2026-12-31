//! Les règles, sans affichage. On ne blesse personne : on fait fondre la mauvaise humeur des Ronchons, et eux essaient d'entamer notre sourire.
use crate::tables::*;
/// étoiles ; fenêtres de l'anneau, en secondes ; pouvoirs emportés par chacun
pub const MAX: f64 = 6.; pub const PARFAIT: f64 = 0.11; pub const BIEN: f64 = 0.24; pub const PLACES: usize = 3;
pub type Hasard = Box<dyn FnMut() -> f64>;
/// ce qui calme chaque plainte
pub fn remede(besoin: &str) -> Id { match besoin { "faim" => "gateau", "ennui" => "rire", "chaud" => "eau", "fatigue" => "musique", _ => "lumiere" } }
/// 2 parfait, 1 bien, 0 raté
pub fn juger(e: f64, large: f64) -> usize { if e.abs() <= PARFAIT * large { 2 } else if e.abs() <= BIEN * large { 1 } else { 0 } }
/// comme Math.round
pub fn arr(v: f64) -> f64 { (v + 0.5).floor() }
/// les états qu'on porte, et pour combien de tours
#[derive(Clone, Debug, Default, PartialEq)] pub struct Etats(pub Vec<(Id, i32)>);
impl Etats { pub fn a(&self, k: &str) -> bool { self.0.iter().any(|e| e.0 == k) } pub fn lu(&self, k: &str) -> i32 { self.0.iter().find(|e| e.0 == k).map_or(0, |e| e.1) } pub fn mettre(&mut self, k: Id, n: i32) { match self.0.iter_mut().find(|e| e.0 == k) { Some(e) => e.1 = n, None => self.0.push((k, n)) } } pub fn user(&mut self) { for e in &mut self.0 { e.1 -= 1; } self.0.retain(|e| e.1 > 0); } }
/// un ami ou un Ronchon pendant un combat
#[derive(Clone, Debug, Default)] pub struct Etre { pub id: Id, pub heros: bool, pub pv: f64, pub max: f64, pub force: f64, pub vit: f64, pub t: f64, pub e: Etats, /* amis */ pub genre: Id, pub base: Id, pub ultime: Id, pub pouvoirs: Vec<Id>, pub rangs: Vec<(Id, i32)>, pub ult: f64, pub effets: Effets, pub bulle: i32, pub charge: f64, pub reste: i32, pub neuf: bool, /* Ronchons */ pub i: usize, pub besoin: Id, pub besoins: Vec<Id>, pub manege: Vec<Id>, pub facon: Id, pub change: usize, pub chef: bool, pub tours: usize, pub fort: bool, pub vexe: bool }
#[derive(Clone, Debug)] pub struct Adverse { pub id: Id, pub pv: f64, pub force: f64, pub fort: f64 }
/// ce qui arrive à quelqu'un ; `a` : son rang dans `Combat::tous`
#[derive(Clone, Debug, Default, PartialEq)] pub struct Effet { pub a: usize, pub d: Option<f64>, pub juste: bool, pub note: usize, pub content: bool, pub met: Vec<Id>, pub soin: Option<f64>, pub reveil: bool, pub lave: bool, pub bulle: Option<i32>, pub presse: bool, pub perd: Option<f64>, pub esquive: bool, pub tient: bool, pub boude: bool, pub etoile: bool }
fn sur(a: usize) -> Effet { Effet { a, ..Default::default() } }
/// un pouvoir en cours ; `amis` : ceux qui le reçoivent
#[derive(Clone, Debug)] pub struct Lance { pub h: usize, pub g: &'static Geste, pub n: usize, pub f: f64, pub cible: Option<usize>, pub amis: Vec<usize>, pub notes: usize }
/// ce que prépare un Ronchon : `n` anneaux, 0 pour une manie
#[derive(Clone, Debug)] pub struct Attaque { pub a: usize, pub genre: Id, pub cibles: Vec<usize>, pub n: usize }
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Fini { Gagne, Perdu }
#[derive(Clone, Debug)] pub struct Conseil { pub g: Id, pub cible: Option<usize>, pub v: f64 }
/// les amis d'abord (`ne` en tout), puis les Ronchons
pub struct Combat { pub tous: Vec<Etre>, pub ne: usize, pub etoiles: f64, pub tour: Option<usize>, pub manche: usize, pub hasard: Hasard }
impl Combat {
    /// `dur` : dureté choisie
    pub fn nouveau(mut tous: Vec<Etre>, f: &[Adverse], dur: f64, hasard: Hasard) -> Combat {
        let ne = tous.len(); let etoiles = MAX.min(2. + tous.iter().map(|h| h.effets.etoile).sum::<f64>()); for (i, f) in f.iter().enumerate() { let q = ronchon(f.id); let k = if f.fort > 0. { f.fort } else { 1. }; let pv = arr(q.pv * f.pv * k * (0.6 + 0.4 * dur)); tous.push(Etre { id: q.id, i, pv, max: pv, force: q.force * f.force * (if k > 1. { 1.15 } else { 1. }) * dur, vit: q.vit, besoin: q.besoin, besoins: q.besoins.clone(), manege: q.manege.clone(), facon: q.facon, change: q.change, chef: q.chef > 0, fort: k > 1., ..Default::default() }); }
        for h in &mut tous[..ne] { h.e = Etats::default(); h.bulle = h.effets.bulle; h.charge = 0.; h.reste = h.effets.garde; if h.effets.elan > 0 { h.e.mettre("elan", 2); } h.neuf = true; } for a in &mut tous { a.t = 100. / a.vit * if a.heros { 0.5 } else { 1. } + a.i as f64 * 0.4; } Combat { tous, ne, etoiles, tour: None, manche: 0, hasard }
    }
    pub fn e(&self) -> std::ops::Range<usize> { 0..self.ne } pub fn r(&self) -> std::ops::Range<usize> { self.ne..self.tous.len() }
    pub fn amis(&self) -> Vec<usize> { self.e().filter(|a| self.tous[*a].pv > 0.).collect() } pub fn grognons(&self) -> Vec<usize> { self.r().filter(|a| self.tous[*a].pv > 0.).collect() }
    pub fn fini(&self) -> Option<Fini> { if self.grognons().is_empty() { Some(Fini::Gagne) } else if self.amis().is_empty() { Some(Fini::Perdu) } else { None } }
    fn parmi(&mut self, l: &[usize]) -> Option<usize> { let k = ((self.hasard)() * l.len() as f64) as usize; l.get(k).copied() }
    fn pas(&self, a: usize) -> f64 { let a = &self.tous[a]; 100. / a.vit * if a.e.a("ralenti") { 1.5 } else { 1. } }
    /// les prochains à jouer, sans rien changer
    pub fn ordre(&self, n: usize) -> Vec<usize> { let mut l: Vec<(usize, f64)> = self.amis().into_iter().chain(self.grognons()).map(|a| (a, self.tous[a].t)).collect(); let mut o = vec![]; while o.len() < n && !l.is_empty() { let mut m = 0; for i in 1..l.len() { if l[i].1 < l[m].1 { m = i; } } o.push(l[m].0); l[m].1 += self.pas(l[m].0); } o }
    pub fn suivant(&mut self) -> usize { let a = self.ordre(1)[0]; self.tous[a].t += self.pas(a); self.tour = Some(a); self.manche += 1; a }
    /// le début d'un tour : ce que font les états ; et pourquoi ce tour passe : « content », « etonne » ou « dort »
    pub fn debut(&mut self, a: usize) -> (Vec<Effet>, Option<Id>) {
        let mut l = vec![]; let moy = self.moyenne(); let q = &mut self.tous[a]; let mut rend = |q: &mut Etre, p: f64| { let av = q.pv; q.pv = q.max.min(q.pv + p); if q.pv > av { l.push(Effet { soin: Some(q.pv - av), ..sur(a) }); } }; if q.e.a("regain") { let p = arr(q.max * 0.1).max(1.); rend(q, p); } if q.effets.regen > 0. { let p = arr(q.max * q.effets.regen).max(1.); rend(q, p); }
        if q.e.a("fourire") { let d = arr((q.max * 0.07).min(moy * 0.75)).max(1.); q.pv = (q.pv - d).max(0.); l.push(Effet { d: Some(d), juste: true, content: q.pv == 0., ..sur(a) }); } let passe = if q.pv <= 0. { Some("content") } else if q.e.a("etonne") { Some("etonne") } else if q.e.a("dort") { Some("dort") } else { None }; if passe.is_some() { q.e.user(); } (l, passe)
    }
    fn moyenne(&self) -> f64 { self.tous[..self.ne].iter().map(|h| h.force).fold(0., |s, f| s + f) / self.ne as f64 * 1.4 }
    fn mettre(&mut self, a: usize, met: &[(Id, i32)], n: i32) -> Vec<Id> { let a = &mut self.tous[a]; let mut l = vec![]; for &(k, v) in met { if !bon(k) && a.chef && k == "etonne" && a.e.a("calme0") { continue; } if k == "etonne" && a.chef { a.e.mettre("calme0", 5); } let t = a.e.lu(k).max(v + n); a.e.mettre(k, t); l.push(k); } l }
    pub fn gestes(&self, h: usize) -> Vec<Id> { let h = &self.tous[h]; std::iter::once(h.base).chain(h.pouvoirs.iter().copied()).chain([h.ultime]).collect() }
    pub fn peut(&self, h: usize, g: &str) -> bool { let g = geste(g); if g.ultime > 0 { self.tous[h].ult >= 100. } else { g.cout <= self.etoiles } }
    pub fn force(&self, h: usize, g: &Geste) -> f64 { let h = &self.tous[h]; let rang = h.rangs.iter().find(|r| r.0 == g.id).map_or(1, |r| r.1.max(1)); h.force * (1. + 0.25 * (rang - 1) as f64) * if h.e.a("elan") { 1.35 } else { 1. } * if h.e.a("trempe") { 0.75 } else { 1. } * if h.neuf && h.effets.premier > 0. { 1. + h.effets.premier } else { 1. } * if g.genre == "lumiere" && g.charge == 0. && g.k > 0.5 && h.id == "comete" { 1. + 0.4 * h.charge } else { 1. } }
    /// un geste commence : on paie, et on sait déjà quels amis recevront chaque coup
    pub fn lancer(&mut self, h: usize, g: &str, cible: Option<usize>) -> Lance {
        let g = geste(g); if g.ultime > 0 { self.tous[h].ult = 0.; } else { self.etoiles -= g.cout; } let part = |a: usize| self.tous[a].pv / self.tous[a].max; let triste = self.e().reduce(|a, b| if part(b) < part(a) { b } else { a }).unwrap(); let f = self.force(h, g);
        Lance { h, g, n: g.anneaux(), f, cible, amis: match g.vise { "moi" => vec![h], "ami" => vec![if self.tous[triste].pv > 0. || g.soin > 0. { triste } else { self.amis()[0] }], "amis" => self.e().collect(), _ => vec![] }, notes: 0 }
    }
    /// les Ronchons que touche un anneau
    pub fn viser(&mut self, p: &Lance) -> Vec<usize> { match p.g.vise { "tous" => self.grognons(), "un" => p.cible.into_iter().collect(), _ => { let l = self.grognons(); self.parmi(&l).into_iter().collect() } } }
    /// un anneau : 0 raté, 1 bien, 2 parfait ; `vises` vient de `viser`. Rend ce qui arrive à chacun
    pub fn coup(&mut self, p: &mut Lance, i: usize, note: usize, vises: &[usize]) -> Vec<Effet> {
        let (h, g) = (p.h, p.g); let mut l = vec![]; let der = i + 1 == p.n; let amis = matches!(g.vise, "amis" | "ami" | "moi"); p.notes += note;
        if !amis { for &a in vises { if self.tous[a].pv <= 0. { continue; } let ej = self.tous[h].effets.juste; let q = &self.tous[a]; let juste = g.juste > 0 || remede(q.besoin) == g.genre; let b = p.f * g.k * [1., 1.3, 1.6][note] * if juste { 2. * (1. + ej) } else { 0.75 } * if q.e.a("tendre") { 1.35 } else { 1. } * if q.e.a("tetu") { 0.5 } else { 1. }; let d = arr(b * (0.95 + (self.hasard)() * 0.1)).max(1.); let q = &mut self.tous[a]; q.pv = (q.pv - d).max(0.);
            let mut o = Effet { d: Some(d), juste, note, content: q.pv == 0., ..sur(a) }; let mut met = false; if juste && note == 2 && g.met.is_empty() && !q.chef && q.pv > 0. && !q.vexe { q.vexe = true; q.e.mettre("etonne", 1); o.met = vec!["etonne"]; } else if !g.met.is_empty() && q.pv > 0. && der { o.met = self.mettre(a, &g.met, 0); met = true; } if met && g.met("ralenti") { let q = &mut self.tous[a]; q.t += 40. / q.vit; } l.push(o); } }
        else { let q = [1., 1.25, 1.5][note]; for a in p.amis.clone() { let mut o = sur(a); if g.soin > 0. { let v = arr(p.f * g.soin * q * (1. + self.tous[h].effets.soin)); let b = &mut self.tous[a]; let av = b.pv; b.pv = b.max.min(b.pv + v); o.soin = Some(b.pv - av); o.reveil = av == 0.; } let b = &mut self.tous[a]; if b.pv <= 0. { continue; } if g.lave > 0 { let n = b.e.0.len(); b.e.0.retain(|e| e.0 == "calme0" || bon(e.0)); o.lave = b.e.0.len() < n; } if g.bulle > 0 { b.bulle = b.bulle.max(g.bulle + (note == 2) as i32); o.bulle = Some(b.bulle); } if !g.met.is_empty() { o.met = self.mettre(a, &g.met, (note == 2) as i32); } if g.presse > 0 && a != h { let t = self.tous[h].t - 100. / self.tous[h].vit + 0.01; let b = &mut self.tous[a]; b.t = b.t.min(t); o.presse = true; } l.push(o); } }
        if der {
            if g.bulles > 0 { for a in self.amis() { let b = &mut self.tous[a]; b.bulle = b.bulle.max(g.bulles); l.push(Effet { bulle: Some(b.bulle), ..sur(a) }); } } if !g.apres.is_empty() { for a in self.amis() { let met = self.mettre(a, &g.apres, 0); l.push(Effet { met, ..sur(a) }); } }
            let rejoue = self.tous[h].effets.rejoue; if g.perd > 0. { let q = &mut self.tous[h]; let p = arr(q.max * g.perd); q.pv = (q.pv - p).max(1.); l.push(Effet { perd: Some(p), ..sur(h) }); } if g.hate > 0. { let q = &mut self.tous[h]; q.t -= 100. / q.vit * g.hate; } if rejoue > 0. && (self.hasard)() < rejoue { let q = &mut self.tous[h]; q.t -= 100. / q.vit * 0.6; }
            let fin = p.notes >= p.n * 2; let q = &mut self.tous[h]; self.etoiles = MAX.min(self.etoiles + g.etoiles + if g.id == q.base { 1. + if fin { 1. } else { 0. } } else { 0. }); if g.charge > 0. { q.charge = (q.charge + g.charge).min(3.); } else if q.id == "comete" && g.k > 0.5 { q.charge = 0.; } q.neuf = false; if g.ultime == 0 { q.ult = (q.ult + (20. + if fin { 7. } else { 0. }) * (1. + q.effets.ultime)).min(100.); } q.e.user();
        } l
    }
    pub fn preparer(&mut self, a: usize) -> Attaque {
        let q = &mut self.tous[a]; let genre = q.manege[q.tours % q.manege.len()]; q.tours += 1; let (v, r) = (self.amis(), self.grognons()); let rempart = v.iter().copied().find(|h| self.tous[*h].e.a("rempart")); let mut t = genre; if (t == "rale" || t == "console") && r.len() < 2 { t = "un"; } if t == "console" && !r.iter().any(|r| self.tous[*r].pv < self.tous[*r].max) { t = "un"; } if t == "chipe" && self.etoiles < 1. { t = "un"; }
        let part = |a: usize| self.tous[a].pv / self.tous[a].max; match t { "rale" => Attaque { a, genre: t, cibles: r, n: 0 }, "tetu" => Attaque { a, genre: t, cibles: vec![a], n: 0 }, "console" => Attaque { a, genre: t, cibles: vec![r.into_iter().reduce(|x, y| if part(y) < part(x) { y } else { x }).unwrap()], n: 0 }, "tous" => Attaque { a, genre: t, cibles: v, n: 1 }, _ => { let c = rempart.or_else(|| self.parmi(&v)); Attaque { a, genre: t, cibles: c.into_iter().collect(), n: if t == "deux" { 2 } else { 1 } } } }
    }
    /// une manie sans attaque
    pub fn manie(&mut self, p: &Attaque) -> Vec<Effet> { let l = match p.genre { "rale" => p.cibles.iter().map(|&r| Effet { met: self.mettre(r, &[("rale", 2)], 0), ..sur(r) }).collect(), "tetu" => vec![Effet { met: self.mettre(p.a, &[("tetu", 2)], 0), ..sur(p.a) }], _ => { let r = p.cibles[0]; let q = &mut self.tous[r]; let av = q.pv; q.pv = q.max.min(q.pv + arr(q.max * if q.chef { 0.05 } else { 0.2 })); vec![Effet { soin: Some(q.pv - av), ..sur(r) }] } }; self.tous[p.a].e.user(); l }
    /// anneau du joueur : 2 esquive, 1 encaisse la moitié, 0 tout. Rend aussi les étoiles chipées
    pub fn subir(&mut self, p: &Attaque, note: usize, i: usize) -> (Vec<Effet>, Option<f64>) {
        let k = match p.genre { "deux" => 0.62, "tous" => 0.72, "chipe" => 0.65, "endort" => 0.6, "mouille" | "gele" => 0.8, _ => 1. }; let (fa, rale) = (self.tous[p.a].force, self.tous[p.a].e.a("rale")); let vises: Vec<usize> = p.cibles.iter().copied().filter(|h| self.tous[*h].pv > 0.).collect(); let mut l = vec![];
        for h in vises { if self.tous[h].bulle > 0 { self.tous[h].bulle -= 1; l.push(Effet { bulle: Some(1), ..sur(h) }); continue; } let q = &self.tous[h]; let d = if note == 2 { 0. } else { let b = fa * k * if note > 0 { 0.5 } else { 1. } * if rale { 1.3 } else { 1. } * if q.e.a("rempart") { 0.5 } else { 1. } * (1. - q.effets.dur); arr(b * (0.9 + (self.hasard)() * 0.2)).max(1.) }; let q = &mut self.tous[h]; let mut r = q.pv - d; let mut o = Effet { d: Some(d), esquive: d == 0., ..sur(h) }; if r <= 0. && q.reste > 0 { q.reste -= 1; r = 1.; o.tient = true; } q.pv = r.max(0.); o.boude = q.pv == 0.; if q.pv == 0. { q.e = Etats::default(); q.charge = 0.; }
            q.ult = (q.ult + if d > 0. { 8. } else { 5. }).min(100.); if d == 0. && q.effets.esquive > 0 { self.etoiles = MAX.min(self.etoiles + 1.); o.etoile = true; } if d > 0. && self.tous[h].pv > 0. { if p.genre == "endort" && note == 0 { o.met = self.mettre(h, &[("dort", 1)], 0); } if p.genre == "mouille" { o.met = self.mettre(h, &[("trempe", 2)], 0); } if p.genre == "gele" { o.met = self.mettre(h, &[("ralenti", 2)], 0); let q = &mut self.tous[h]; q.t += 30. / q.vit; } } l.push(o); }
        let mut chipe = None; if p.genre == "chipe" && note < 2 && !l.first().is_some_and(|o| o.bulle.is_some()) { let c = self.etoiles.min(2.); self.etoiles -= c; chipe = Some(c); } if i + 1 >= p.n { self.tous[p.a].e.user(); } (l, chipe)
    }
    /// après son tour, un chef trouve une nouvelle raison de râler
    pub fn changer(&mut self, a: usize) -> Option<Id> { let q = &self.tous[a]; if q.change == 0 || q.pv == 0. || q.tours % q.change != 0 { return None; } let l: Vec<Id> = q.besoins.iter().copied().filter(|b| *b != q.besoin).collect(); let k = ((self.hasard)() * l.len() as f64) as usize; self.tous[a].besoin = l[k]; Some(l[k]) }
    /// le conseil d'un joueur sensé (essais, et main tendue au débutant)
    pub fn conseil(&self, h: usize) -> Conseil {
        let q = &self.tous; let r = self.grognons(); let ne = self.ne as f64; let bas = q[..self.ne].iter().fold(0., |s, a| s + a.pv / a.max) / ne; let mini = q[..self.ne].iter().map(|a| a.pv / a.max).fold(f64::MAX, f64::min); let mut best: Option<Conseil> = None; let moi = &q[h]; let na = self.amis().len() as f64;
        for id in self.gestes(h) {
            if !self.peut(h, id) { continue; } let g = geste(id); let f = self.force(h, g); let val = |a: usize| { let a = &q[a]; a.pv.min(f * g.k * g.anneaux() as f64 * 1.25 * if g.juste > 0 || remede(a.besoin) == g.genre { 2. } else { 0.75 } * if a.e.a("tendre") { 1.35 } else { 1. } * if a.e.a("tetu") { 0.5 } else { 1. }) }; let (mut v, mut cible) = (0., None);
            let etat = |a: usize| { let a = &q[a]; let mut s = 0.; for (k, _) in &g.met { if !a.e.a(k) { s += match *k { "etonne" => if a.chef && a.e.a("calme0") { 0. } else { a.force * 1.6 }, "fourire" => a.max * 0.16, "tendre" => f * 1.6, "ralenti" => a.force * 0.7, _ => 0. }; } } s };
            match g.vise { "un" => for &a in &r { let x = val(a) + etat(a) + if val(a) >= q[a].pv { q[a].force * 1.2 } else { 0. }; if x > v { v = x; cible = Some(a); } }, "tous" => v = r.iter().fold(0., |s, a| s + val(*a) + etat(*a) * 0.8), "hasard" => v = r.iter().fold(0., |s, a| s + val(*a)) / r.len() as f64, _ => {} }
            if g.soin > 0. { v += if g.vise == "ami" { (1. - mini) * 1.6 } else { (1. - bas) * 2.4 } * f * g.soin * if mini <= 0. { 1.6 } else { 1. } * if mini > 0.7 { 0.2 } else { 1. }; } if g.bulle > 0 || g.bulles > 0 { v += self.amis().iter().filter(|a| q[**a].bulle == 0).count() as f64 / ne * r.iter().fold(0., |s, r| s + q[*r].force) * if g.vise == "ami" { 0.5 } else { 1.1 } * if bas < 0.5 { 0.8 } else { 1. }; }
            if g.met("regain") && !moi.e.a("regain") { v += (1. - bas) * moi.max * 0.9; } if g.met("elan") && !moi.e.a("elan") { v += na * moi.force * 0.7; } if g.met("rempart") && !moi.e.a("rempart") && moi.pv / moi.max > 0.6 && mini < 0.5 { v += moi.force * 2.4; } if g.presse > 0 { v += (na - 1.) * moi.force * 0.9; } if g.etoiles > 0. { v = if self.etoiles < 3. { moi.force * 1.6 } else { 0. }; } if g.hate > 0. { v *= 1.4; } if g.perd > 0. && moi.pv / moi.max < 0.5 { v = 0.; } if id == moi.base { v += moi.force * 0.5; } v -= g.cout * moi.force * 0.35; if g.ultime > 0 { v *= 0.8; }
            if best.as_ref().is_none_or(|b| v > b.v) { best = Some(Conseil { g: id, cible, v }); }
        }
        let mut b = best.unwrap(); if geste(b.g).vise == "un" && b.cible.is_none() { b.cible = r.first().copied(); } b
    }
}
