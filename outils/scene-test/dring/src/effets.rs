//! Marchandises et pièces dessinées par lots, grains, bulles des clients, pancartes et repères au sol.
use crate::{boutiques::*, economie::*, peuple::Tirer}; use libm::{atan2, cos, exp, hypot, pow, sin}; use std::{collections::HashMap, f64::consts::PI, sync::Arc}; use vivant::*;
type P3 = [f64; 3];
/* ── Marchandises : un lot par sorte ── */
pub struct Biens { l: Vec<Option<N>>, n: Vec<usize> }
impl Biens {
    pub fn nouveaux(m: &Monde, id: &str) -> Biens { Biens { l: BIENS.iter().map(|b| m.cherche(&format!("{id}.b.{}", b.nom))).collect(), n: vec![0; BIENS.len()] } } pub fn debut(&mut self) { self.n.fill(0); }
    pub fn met(&mut self, m: &mut Monde, b: usize, p: P3, ry: f64, s: f64) { self.pose(m, b, p, V(0., ry, 0.), V(s, s, s)); }
    pub fn pose(&mut self, m: &mut Monde, b: usize, p: P3, r: V, e: V) { let Some(q) = self.l[b] else { return }; let g = m.maille(q); if self.n[b] >= g.combien() { return; } g.poser(self.n[b], &composer(V(p[0], p[1], p[2]), euler(r, *b"XYZ"), e)); self.n[b] += 1; }
    pub fn fin(&self, m: &mut Monde) { for (q, n) in self.l.iter().zip(&self.n) { if let Some(q) = q { m[*q].vu = *n > 0; m.maille(*q).nombre = *n; } } }
}
/* ── Pièces : tas, pluies et vols, un seul objet ── */
#[derive(Clone, Copy)] pub enum But3 { Ici(P3), /// l'épicier, qui bouge
    Joueur } struct Vol { de: P3, vers: But3, d: f64, h: f64, t: f64, a: f64 }
pub struct Pieces { q: N, n: usize, vols: Vec<Vol> }
impl Pieces {
    pub fn nouvelles(m: &Monde, id: &str) -> Pieces { Pieces { q: m.n(&format!("{id}.pi")), n: 0, vols: vec![] } } pub fn debut(&mut self) { self.n = 0; } pub fn vider(&mut self) { self.vols.clear(); }
    pub fn met(&mut self, m: &mut Monde, p: P3, ry: f64, s: f64, rx: f64) { let g = m.maille(self.q); if self.n >= g.combien() { return; } g.poser(self.n, &composer(V(p[0], p[1], p[2]), euler(V(rx, ry, 0.), *b"XYZ"), V(s, s, s))); self.n += 1; }
    pub fn tas(&mut self, m: &mut Monde, x: f64, z: f64, v: f64, id: f64) { let n = 46f64.min((pow(v, 0.62) * 1.5).ceil()) as usize; for i in 0..n { let a = i as f64 * 2.39996 + id; let (c, k) = ((i / 12) as f64, (i % 12) as f64); let r = 0.4 * ((k + 0.5) / 12.).sqrt() * (1. - c * 0.16); self.met(m, [x + cos(a) * r, 0.08 + c * 0.075 + 0.004 * k, z + sin(a) * r], a * 3., 1., 0.1 * sin(a * 5.)); } }
    pub fn vole(&mut self, d: &mut De, de: P3, vers: But3, duree: f64, h: f64, retard: f64) { if self.vols.len() < 200 { self.vols.push(Vol { de, vers, d: duree, h, t: -retard, a: d.entre(0., 6.) }); } }
    pub fn fin(&mut self, m: &mut Monde, joueur: P3, dt: f64) { let mut l = std::mem::take(&mut self.vols); l.retain_mut(|v| { v.t += dt; if v.t < 0. { return true; } let u = v.t / v.d; if u >= 1. { return false; } let b = match v.vers { But3::Ici(p) => p, But3::Joueur => joueur }; let e = u * u * (3. - 2. * u); let mut p = [0, 1, 2].map(|k| v.de[k] + (b[k] - v.de[k]) * e); p[1] += v.h * 4. * u * (1. - u); self.met(m, p, v.a + u * 6., 1.05, u * 7.); true }); self.vols = l; m[self.q].vu = self.n > 0; m.maille(self.q).nombre = self.n; }
}
/* ── Confettis, étoiles, miettes et vapeur ── */
#[derive(Clone, Copy, Default)] struct Grain { p: P3, v: P3, g: f64, gr: f64, r: f64, vr: f64, t: f64, k: f64, s: f64, vie: f64, f: f64, a: f64, c: P3 }
pub struct Grains { q: N, l: Vec<Grain>, max: usize }
impl Grains {
    pub fn nouveaux(m: &mut Monde) -> Grains { let q = m.n("grains"); let max = m.forme_de(q).sommets("position").len() / 3; let r = m.partage("gu.uEch"); m.hauteurs.push((r, 1.)); Grains { q, l: vec![], max } } pub fn vider(&mut self) { self.l.clear(); }
    fn met(&mut self, d: &mut De, mut g: Grain, c: &str) { if self.l.len() >= self.max { self.l.remove(0); } g.c = teinte(c); g.r = d.entre(0., 6.); if g.a == 0. { g.a = 1.; } self.l.push(g); }
    fn jet(d: &mut De, a: f64, b: f64, f: f64) -> (f64, f64) { let u = d.entre(0., 7.); let v = d.entre(a, b) * f; (cos(u) * v, sin(u) * v) }
    pub fn confettis(&mut self, d: &mut De, p: P3, n: usize, f: f64) { for _ in 0..n { let (vx, vz) = Self::jet(d, 0.6, 2.6, f); let g = Grain { p, v: [vx, d.entre(2., 5.) * f, vz], g: 6., s: d.entre(0.12, 0.2), vie: d.entre(1.1, 1.9), vr: d.entre(-9., 9.), f: 2.2, ..Default::default() }; let c = d.tire(&["#ff6f61", "#ffd24a", "#5fc4f0", "#ff9fc4", "#7fd88a", "#b79bff", "#ffffff"]); self.met(d, g, c); } }
    pub fn miettes(&mut self, d: &mut De, p: P3, n: usize, c: &[&str], f: f64) { for _ in 0..n { let (vx, vz) = Self::jet(d, 0.3, 1.2, f); let g = Grain { p, v: [vx, d.entre(1., 2.4) * f, vz], g: 7., s: d.entre(0.06, 0.11), vie: d.entre(0.4, 0.7), vr: d.entre(-9., 9.), ..Default::default() }; let c = d.tire(c); self.met(d, g, c); } }
    pub fn coeurs(&mut self, d: &mut De, p: P3, n: usize) { for i in 0..n { let g = Grain { p: [p[0] + d.entre(-0.25, 0.25), p[1] + d.entre(0., 0.2), p[2]], v: [d.entre(-0.3, 0.3), d.entre(0.7, 1.2), 0.], k: 2., s: d.entre(0.22, 0.34), vie: d.entre(0.9, 1.4), t: -(i as f64) * 0.09, ..Default::default() }; let c = d.tire(&["#ff5f86", "#ff86a8", "#ff6f61"]); self.met(d, g, c); } }
    pub fn etoiles(&mut self, d: &mut De, p: P3, n: usize) { for i in 0..n { let a = i as f64 / n as f64 * 2. * PI + d.entre(0., 0.5); let g = Grain { p: [p[0] + cos(a) * 0.2, p[1], p[2] + sin(a) * 0.2], v: [cos(a) * 1.1, d.entre(1., 1.8), sin(a) * 1.1], g: 2.4, k: 3., s: d.entre(0.17, 0.28), vie: d.entre(0.6, 0.9), ..Default::default() }; self.met(d, g, "#ffd24a"); } }
    pub fn vapeur(&mut self, d: &mut De, p: P3) { let g = Grain { p: [p[0] + d.entre(-0.08, 0.08), p[1], p[2] + d.entre(-0.05, 0.05)], v: [d.entre(-0.08, 0.12), d.entre(0.45, 0.75), 0.], k: 1., s: 0.26 * d.entre(0.8, 1.2), gr: 0.35, vie: d.entre(0.9, 1.5), a: 0.55, ..Default::default() }; self.met(d, g, "#fff6ec"); }
    pub fn poussiere(&mut self, d: &mut De, x: f64, z: f64) { let g = Grain { p: [x + d.entre(-0.12, 0.12), 0.08, z + d.entre(-0.1, 0.1)], v: [d.entre(-0.3, 0.3), d.entre(0.15, 0.4), d.entre(-0.2, 0.2)], k: 1., s: d.entre(0.16, 0.28), gr: 0.4, vie: d.entre(0.35, 0.6), a: 0.4, ..Default::default() }; self.met(d, g, "#fff4e0"); }
    pub fn vivre(&mut self, m: &mut Monde, dt: f64, fov: f64) {
        m.hauteurs[0].1 = 0.5 / libm::tan(fov * PI / 360.);
        self.l.retain_mut(|q| { q.t += dt; if q.t < 0. { return true; } if q.t > q.vie { return false; } q.v[1] -= q.g * dt; if q.f > 0. { let k = exp(-q.f * dt); q.v[0] *= k; q.v[2] *= k; q.v[1] = q.v[1].max(-1.3); } for k in 0..3 { q.p[k] += q.v[k] * dt; } q.r += q.vr * dt; q.s += q.gr * dt; if q.p[1] < 0.05 && q.g > 0. { q.p[1] = 0.05; q.v = [0.; 3]; } true });
        let l: Vec<&Grain> = self.l.iter().filter(|q| q.t >= 0.).take(self.max).collect(); let n = l.len(); let f = m.forme_de(self.q); let mut ecrire = |nom: &str, pas: usize, v: &dyn Fn(&Grain) -> [f64; 4]| { let s = f.sommets(nom); for (i, q) in l.iter().enumerate() { let x = v(q); for k in 0..pas { s[i * pas + k] = x[k] as f32; } } };
        if n > 0 { ecrire("position", 3, &|q| [q.p[0], q.p[1], q.p[2], 0.]); ecrire("co", 4, &|q| { let l = q.t / q.vie; [q.c[0], q.c[1], q.c[2], q.a * 1f64.min((1. - l) * 3.5).min(l * 9. + 0.2)] }); ecrire("de", 3, &|q| [q.s, q.k, q.r, 0.]); } m[self.q].vu = n > 0; m.maille(self.q).tire = (0, Some(n as u32));
    }
}
/* ── Peindre une bulle ou une pancarte ── */
#[derive(Clone)] pub struct Calque { l: usize, h: usize, o: Arc<Vec<u8>> }
impl Calque {
    pub fn lire(m: &Monde, i: usize) -> Calque { match &m.images[i].points { Points::Octets { l, h, o, .. } => Calque { l: *l as usize, h: *h as usize, o: o.clone() }, _ => Calque { l: 1, h: 1, o: Arc::new(vec![0; 4]) } } }
    /// colle l'image dans ce cadre, chaque point étant la moyenne de ce qu'il couvre
    pub fn coller(&self, p: &mut Peinture, x: usize, y: usize, l: usize, h: usize) {
        let (kx, ky) = (self.l as f64 / l as f64, self.h as f64 / h as f64); for j in 0..h { for i in 0..l { let (x0, x1, y0, y1) = (i as f64 * kx, (i + 1) as f64 * kx, j as f64 * ky, (j + 1) as f64 * ky); let (mut c, mut a, mut s) = ([0.; 3], 0., 0.); for v in y0 as usize..(y1.ceil() as usize).min(self.h) { let py = y1.min(v as f64 + 1.) - y0.max(v as f64); for u in x0 as usize..(x1.ceil() as usize).min(self.l) { let w = py * (x1.min(u as f64 + 1.) - x0.max(u as f64)); let o = &self.o[(v * self.l + u) * 4..][..4]; let b = o[3] as f64 / 255. * w; for k in 0..3 { c[k] += o[k] as f64 / 255. * b; } a += b; s += w; } } if a > 0. { p.mettre(x + i, y + j, c.map(|v| v / a), a / s); } } }
    }
}
fn hexa(c: P3) -> String { let e = |v: f64| { let v = if v <= 0.0031308 { v * 12.92 } else { 1.055 * pow(v, 1. / 2.4) - 0.055 }; (v.clamp(0., 1.) * 255.).round() as u8 }; format!("#{:02x}{:02x}{:02x}", e(c[0]), e(c[1]), e(c[2])) }
/// « 1234 », « 12,3 k », « 4,5 M »
pub fn court(v: f64) -> String { if v < 1e4 { format!("{v:.0}") } else if v < 1e6 { let n = format!("{:.*}", (v < 1e5) as usize, v / 1e3); format!("{} k", n.replace(".0", "").replace('.', ",")) } else { format!("{:.1} M", v / 1e6).replace('.', ",") } }
fn affiche(m: &mut Monde) -> (N, Mat) { let q = m.n("aff"); let p = m[q].parent.unwrap(); let (n, _) = m.cloner(q, p); let a = m.mats("affm")[0]; let a = m.copier_mat(a); for x in &mut m.maille(n).parts { x.2 = a; } m[n].vu = false; (n, a) }
/* ── Bulles : ce que veut un client, ou ce qu'il ressent ── */
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug)] pub enum Bulle { Boude, Coeur, Caisse, Note, Dodo, Zut, /// marchandise, combien, client célèbre
    Veut(usize, i32, bool) }
#[derive(Clone, Copy)] pub struct Dit { pub id: u32, pub k: Bulle, pub p: P3, pub t: f64, pub tremble: bool } struct Prise { i: usize, k: Option<Bulle>, e: f64 }
pub struct Bulles { l: Vec<(N, Mat)>, libres: Vec<usize>, prises: HashMap<u32, Prise>, peintes: HashMap<(usize, i32, bool), usize>, images: Vec<usize>, fond: Calque, faces: Vec<usize>, police: Police, photos: Vec<Option<Calque>> }
impl Bulles {
    pub fn nouvelles(m: &mut Monde) -> Bulles { let l: Vec<_> = (0..30).map(|_| affiche(m)).collect(); let faces = m.textures["bulles"].clone(); for (_, a) in &l { m.montrer(*a, "map", Some(faces[0])); } Bulles { libres: (0..l.len()).collect(), l, prises: HashMap::new(), peintes: HashMap::new(), images: vec![], fond: Calque::lire(m, m.textures["fonds"][0]), faces, police: m.polices["prix"].clone(), photos: vec![] } }
    /// une autre boutique : d'autres marchandises
    pub fn garnir(&mut self, m: &mut Monde, id: &str) { self.vider(m); let l = m.textures[&format!("{id}.photo")].clone(); let r = &m.lieu(id).unwrap().plus["biens"]; self.photos = BIENS.iter().map(|b| r[b.nom].as_u64().map(|i| Calque::lire(m, l[i as usize]))).collect(); }
    pub fn vider(&mut self, m: &mut Monde) { for (n, _) in &self.l { m[*n].vu = false; } self.libres = (0..self.l.len()).collect(); self.prises.clear(); for (_, a) in &self.l { m.montrer(*a, "map", Some(self.faces[0])); } self.images.extend(self.peintes.drain().map(|x| x.1)); }
    fn image(&mut self, m: &mut Monde, k: Bulle, neuve: &mut bool) -> Option<usize> {
        let (b, q, v) = match k { Bulle::Veut(b, q, v) => (b, q, v), Bulle::Boude => return Some(self.faces[0]), Bulle::Coeur => return Some(self.faces[1]), Bulle::Caisse => return Some(self.faces[2]), Bulle::Note => return Some(self.faces[3]), Bulle::Dodo => return Some(self.faces[4]), Bulle::Zut => return Some(self.faces[5]) }; if let Some(i) = self.peintes.get(&(b, q, v)) { return Some(*i); } if *neuve { return None; } *neuve = true; // une seule à la fois : l'image n'attend pas
        let mut p = Peinture::nouvelle(self.fond.l, self.fond.h); self.fond.coller(&mut p, 0, 0, self.fond.l, self.fond.h); let c = if v { "#ffdf7a".to_string() } else { hexa(melc(teinte(BIENS[b].c), [1.; 3], 0.74)) }; p.pave(21., 19., 182., 176., 62., &c, 1.); if let Some(f) = &self.photos[b] { f.coller(&mut p, 34, 24, 156, 156); } if q > 1 { p.ellipse(170., 56., 35., 35., "#ff6f5a", 1.); p.mot(&self.police, &q.to_string(), 170., 59.5, 50., "#ffffff"); }
        let o = p.retournee().points(true); let i = match self.images.pop() { Some(i) => { m.repeindre(i, o); i } None => m.ajouter_image(o, 0) }; self.peintes.insert((b, q, v), i); Some(i)
    }
    pub fn vivre(&mut self, m: &mut Monde, l: &[Dit], t: f64, dt: f64) {
        let mut neuve = false; for o in l { if !self.prises.contains_key(&o.id) { let Some(i) = self.libres.pop() else { continue }; self.prises.insert(o.id, Prise { i, k: None, e: 0. }); } let (i, k) = { let s = &self.prises[&o.id]; (s.i, s.k) }; let (n, a) = self.l[i];
            if k != Some(o.k) { if let Some(x) = self.image(m, o.k, &mut neuve) { m.montrer(a, "map", Some(x)); let s = self.prises.get_mut(&o.id).unwrap(); s.k = Some(o.k); s.e = 0.3; } } let s = self.prises.get_mut(&o.id).unwrap(); if s.k.is_none() { m[n].vu = false; continue; } s.e = (s.e + dt * 5.).min(1.); let e = if s.e < 1. { 1. + 0.25 * sin(s.e * PI) } else { 1. }; let g = o.t * s.e.sqrt() * e; let q = &mut m[n]; q.vu = true; q.e = V(g * 0.875, g, 1.); q.p = V(o.p[0], o.p[1], o.p[2]); m.regler(a, "rotation", &[if o.tremble { sin(t * 22.) * 0.09 } else { 0. }]); }
        let partis: Vec<u32> = self.prises.keys().copied().filter(|i| !l.iter().any(|o| o.id == *i)).collect(); for i in partis { let s = self.prises.remove(&i).unwrap(); m[self.l[s.i].0].vu = false; self.libres.push(s.i); }
    }
}
/* ── Emplacements à acheter : un tapis lumineux qui se remplit, une pancarte avec la photo et le prix ── */
struct Zone { i: usize, k: usize, ok: bool, dit: String, fond: Option<Peinture>, attente: f64, e: f64, s: f64, plein: f64, y: f64 }
pub struct Pancartes { l: Vec<Zone>, aff: Vec<(N, Mat, usize)>, sols: Vec<(N, Vec<Mat>)>, fonds: [Calque; 2], police: Police, photos: Vec<Calque>, monnaie: Option<Calque> }
impl Pancartes {
    pub fn nouvelles(m: &mut Monde) -> Pancartes { let f = m.textures["fonds"].clone(); let fonds = [Calque::lire(m, f[1]), Calque::lire(m, f[2])]; let aff = (0..3).map(|_| { let (n, a) = affiche(m); let i = m.ajouter_image(Peinture::nouvelle(256, 320).points(true), 0); m.montrer(a, "map", Some(i)); (n, a, i) }).collect(); Pancartes { l: vec![], aff, sols: vec![], fonds, police: m.polices["prix"].clone(), photos: vec![], monnaie: None } }
    pub fn garnir(&mut self, m: &mut Monde, b: &Boutique) { let id = b.id; let l = m.textures[&format!("{id}.photo")].clone(); let r = m.lieu(id).unwrap().plus.clone(); let un = |v: &serde_json::Value| Calque::lire(m, l[v.as_u64().unwrap_or(0) as usize]); self.photos = b.postes.iter().map(|p| p.id).chain(["etoile"]).map(|p| un(&r["postes"][p])).collect(); self.monnaie = Some(un(&r["monnaie"])); self.sols = m.liste(&format!("{id}.z")).into_iter().zip(m.liste_mats(&format!("{id}.zm"))).collect(); self.l.clear(); for (n, _, _) in &self.aff { m[*n].vu = false; } }
    pub fn vider(&mut self, m: &mut Monde) { self.l.clear(); for n in self.sols.iter().map(|s| s.0).chain(self.aff.iter().map(|a| a.0)) { m[n].vu = false; } }
    /// la boutique s'en va : ses tapis aussi
    pub fn quitter(&mut self, m: &mut Monde) { self.vider(m); self.sols.clear(); }
    pub fn maj(&mut self, m: &mut Monde, g: &Epicerie) {
        let (sols, aff) = (&self.sols, &self.aff); self.l.retain(|z| { let r = g.zones.contains(&z.i); if !r { m[sols[z.k].0].vu = false; m[aff[z.k].0].vu = false; } r });
        for i in &g.zones { if self.l.iter().any(|z| z.i == *i) { continue; } let k = (0..3).find(|k| !self.l.iter().any(|z| z.k == *k)).unwrap(); let p = &g.postes[*i]; let [w, d] = g.demi_zone(*i); let (w, d) = (w - 0.06, d - 0.06); let (n, a) = (self.sols[k].0, self.sols[k].1.clone()); m[n].p = V(p.x, 0.025, p.z); let f = m.forme_de(n); for s in f.sommets("position").chunks_exact_mut(3) { s[0] = s[0].signum() * (w + 0.15) as f32; s[2] = s[2].signum() * (d + 0.15) as f32; } f.mesurer(); for a in a { m.regler(a, "uD", &[w, d]); m.regler(a, "uA", &[0.]); } m[self.aff[k].0].p = V(p.x, 0.55, p.z - 0.1); self.l.push(Zone { i: *i, k, ok: false, dit: String::new(), fond: None, attente: 0., e: 0., s: 1., plein: 0., y: 0.55 }); }
    }
    pub fn vivre(&mut self, m: &mut Monde, g: &Epicerie, t: f64, dt: f64) {
        for z in &mut self.l { let p = &g.postes[z.i]; let d = g.paye[z.i]; let reste = p.prix - d; let ok = reste <= g.bourse; let ici = g.paie == Some(z.i) || hypot(g.j.x - p.x, g.j.z - p.z) < 1.1; z.attente -= dt; let (n, _, image) = self.aff[z.k];
            if ok != z.ok || z.fond.is_none() { z.ok = ok; z.dit.clear(); let mut q = Peinture::nouvelle(256, 320); self.fonds[ok as usize].coller(&mut q, 0, 0, 256, 320); self.photos[z.i].coller(&mut q, 46, 24, 164, 164); if matches!(p.quoi, Quoi::Bras | Quoi::Pas | Quoi::Etalage | Quoi::Engrais | Quoi::AideCap | Quoi::AideVit) { q.ellipse(198., 52., 27., 27., "#4fbf6a", 1.); q.pave(184., 47., 28., 10., 0., "#ffffff", 1.); q.pave(193., 38., 10., 28., 0., "#ffffff", 1.); } z.fond = Some(q); }
            let mot = court(reste.max(0.)); if mot != z.dit && (z.dit.is_empty() || z.attente <= 0.) { z.attente = 0.06; let mut q = z.fond.clone().unwrap(); let px = if mot.chars().count() > 5 { 46. } else { 56. }; let l = self.police.largeur(&mot) * px / self.police.taille; let x = 128. - (l + 50.) / 2.; if let Some(c) = &self.monnaie { c.coller(&mut q, (x - 6.).max(0.) as usize, 200, 54, 54); } q.mot(&self.police, &mot, x + 50. + l / 2., 228. + px * 0.07, px, "#4a2a4a"); m.repeindre(image, q.retournee().points(true)); z.dit = mot; }
            z.e = (z.e + dt * 2.5).min(1.); let e = 1. - pow(1. - z.e, 3.); z.plein += (d / p.prix - z.plein) * (dt * 14.).min(1.); for a in &self.sols[z.k].1 { m.regler(*a, "uA", &[e]); m.regler(*a, "uP", &[z.plein]); m.regler(*a, "uV", &[if ok { 0.5 + 0.5 * sin(t * 5.) } else { 0. }]); } m[self.sols[z.k].0].vu = true;
            z.s += (if ici { 0.92 } else if ok { 1.12 + 0.05 * sin(t * 5.) } else { 0.9 } - z.s) * (dt * 9.).min(1.); let s = z.s * e; z.y = if ici { 1.75 } else { 0.5 } * 0.25 + z.y * 0.75 + if ok { sin(t * 5.) * 0.004 } else { 0. }; let o = &mut m[n]; o.vu = true; o.e = V(1.02 * s, 1.275 * s, 1.); o.p.1 = z.y; }
    }
}
/* ── La flèche d'aide : au-dessus de ce qu'il faut faire, et aux pieds de l'épicier quand c'est loin ── */
pub struct Fleche { h: N, p: N, e: f64, loin: bool }
impl Fleche {
    pub fn nouvelle(m: &Monde) -> Fleche { Fleche { h: m.n("fleche.h"), p: m.n("fleche.p"), e: 0., loin: false } }
    pub fn vivre(&mut self, m: &mut Monde, c: Option<P3>, j: &crate::chemins::Marche, t: f64, dt: f64) { self.e += (c.is_some() as i32 as f64 - self.e) * (dt * 7.).min(1.); let vu = self.e > 0.02; m[self.h].vu = vu; m[self.p].vu = vu; if !vu { return; } if let Some([x, y, z]) = c { m[self.h].p = V(x, y + sin(t * 4.).abs() * 0.28, z); let (dx, dz) = (x - j.x, z - j.z); let a = atan2(dx, dz); let o = &mut m[self.p]; o.p = V(j.x + sin(a) * 0.95, 0.14, j.z + cos(a) * 0.95); o.r = V(-PI / 2., a, 0.); o.ordre = *b"YXZ"; self.loin = hypot(dx, dz) > 2.4; } let o = &mut m[self.h]; o.r.1 = t * 2.2; o.taille(self.e); m[self.p].taille(0.62 * self.e * self.loin as i32 as f64 + 0.001); }
}
