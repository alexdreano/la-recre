//! La poupée : ce qu'elle porte, comment elle se tient, respire, cligne des yeux et s'étonne. Une seule poupée pour les deux personnages : le corps change, le squelette aussi.
use crate::{corps::{self, Corps, OS, PARENT, corps}, patron::{Coupe, Fiche, Patron}, regles::{Allure, CATS, Hasard, MOTIFS, Tenue, Vetement, port}}; use libm::{cos, exp, pow, sin}; use std::{collections::{HashMap, HashSet}, rc::Rc}; use vivant::*;
fn mel(a: f64, b: f64, t: f64) -> f64 { a + (b - a) * t } type A3 = [f64; 3];
const BRILLE: f64 = 1.3; const OREILLES: [&str; 9] = ["lisse", "ondule", "boucle", "carre", "court", "demi", "afro", "milong", "locks"];
const TISSUS: [&str; 21] = ["coton", "jersey", "maille", "cotes", "jean", "laine", "satin", "velours", "cuir", "verni", "doudoune", "paillettes", "fourrure", "metal", "verre", "perle", "gemme", "paille", "tulle", "caoutchouc", "lueur"];
/// les os qui posent, et leur repos
const POSENT: [(&str, A3); 14] = [("spine", [0.; 3]), ("chest", [0.; 3]), ("neck", [0.; 3]), ("head", [0.; 3]), ("armL", [0.02, 0., -0.40]), ("armR", [0.02, 0., 0.40]), ("foreL", [-0.16, 0., 0.05]), ("foreR", [-0.16, 0., -0.05]), ("handL", [0., 0., 0.06]), ("handR", [0., 0., -0.06]), ("thighL", [0., 0., 0.035]), ("thighR", [0., 0., -0.035]), ("shinL", [0.; 3]), ("shinR", [0.; 3])];
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Pose { Douce, Hanche, Coucou, Joie, Reverence, Star }
impl Pose {
    pub fn de(n: &str) -> Pose { match n { "hanche" => Pose::Hanche, "coucou" => Pose::Coucou, "joie" => Pose::Joie, "reverence" => Pose::Reverence, "star" => Pose::Star, _ => Pose::Douce } }
    fn os(self) -> &'static [(&'static str, A3)] { match self {
        Pose::Douce => &[("hips", [0., 0., 0.035]), ("spine", [0., 0., -0.04]), ("chest", [0., 0., -0.02]), ("head", [0.02, 0.06, 0.05]), ("armL", [0.10, 0., -0.36]), ("foreL", [-0.34, 0., 0.10]), ("armR", [-0.03, 0., 0.38]), ("foreR", [-0.22, 0., -0.10]), ("thighL", [-0.05, 0.05, 0.02]), ("shinL", [0.10, 0., 0.]), ("thighR", [0., 0., -0.055])],
        Pose::Hanche => &[("hips", [0., 0.05, -0.06]), ("spine", [0., 0., 0.06]), ("chest", [0., 0.03, 0.03]), ("head", [0., 0.08, -0.06]), ("armL", [0.35, 0.1, 0.16]), ("foreL", [-0.35, 0.2, -1.72]), ("handL", [0.1, 0., 0.35]), ("thighR", [-0.12, -0.05, 0.06]), ("shinR", [0.2, 0., 0.]), ("thighL", [0., 0., 0.08])],
        Pose::Coucou => &[("hips", [0., 0., 0.04]), ("spine", [0., 0., -0.04]), ("head", [0., -0.05, 0.10]), ("armR", [0.1, 0., -1.28]), ("foreR", [-0.15, 0.1, -0.95]), ("handR", [0., 0., 0.1]), ("thighL", [-0.08, 0.06, 0.]), ("shinL", [0.14, 0., 0.])],
        Pose::Joie => &[("hips", [0.; 3]), ("head", [-0.12, 0., 0.]), ("armL", [-0.15, 0., 1.55]), ("armR", [-0.15, 0., -1.55]), ("foreL", [-0.2, 0., 0.35]), ("foreR", [-0.2, 0., -0.35]), ("thighL", [-0.42, 0., 0.]), ("shinL", [0.75, 0., 0.])],
        Pose::Reverence => &[("hips", [0.05, 0., 0.]), ("spine", [0.12, 0., 0.]), ("chest", [0.05, 0., 0.]), ("head", [0.16, 0., 0.05]), ("armL", [0.1, 0., 0.12]), ("armR", [0.1, 0., -0.12]), ("foreL", [-0.35, 0., 0.25]), ("foreR", [-0.35, 0., -0.25]), ("thighL", [-0.12, 0.12, 0.]), ("shinL", [0.25, 0., 0.])],
        Pose::Star => &[("hips", [0., -0.12, 0.07]), ("spine", [0., 0.06, -0.07]), ("chest", [0., 0.05, -0.05]), ("head", [-0.03, 0.12, 0.06]), ("armR", [0.35, -0.1, -0.16]), ("foreR", [-0.35, -0.2, 1.72]), ("handR", [0.1, 0., -0.35]), ("armL", [0., 0., -0.26]), ("foreL", [-0.1, 0., 0.22]), ("thighL", [-0.16, 0.14, 0.02]), ("shinL", [0.26, 0., 0.])] } }
}
/// une petite réaction : elle regarde ce qui change et s'en réjouit
#[derive(Clone, Copy, Debug)] pub struct Envie { t: f64, d: f64, pub gx: Option<f64>, pub gy: Option<f64>, pub x: f64, pub y: f64, pub z: f64, pub bras: f64, pub saut: f64, pub bouche: f64 }
pub fn envie(cat: &str) -> Envie { let e = Envie { t: 0., d: 1.35, gx: None, gy: None, x: 0., y: 0., z: 0., bras: 0., saut: 0., bouche: 0.5 }; match cat { "haut" => Envie { gy: Some(-0.0036), x: 0.22, bras: 0.22, ..e }, "bas" => Envie { gy: Some(-0.0042), x: 0.30, bras: 0.16, ..e }, "ensemble" => Envie { gy: Some(-0.0038), x: 0.24, bras: 0.42, saut: 0.62, ..e }, "chaussures" => Envie { gy: Some(-0.0045), x: 0.36, bras: 0.1, ..e }, "collants" => Envie { gy: Some(-0.0042), x: 0.3, ..e }, "collier" => Envie { gy: Some(-0.004), x: 0.2, ..e }, "tete" => Envie { gy: Some(0.0036), x: -0.10, z: 0.07, ..e }, "boucles" => Envie { gx: Some(0.0052), y: 0.3, z: 0.06, ..e }, "lunettes" => Envie { x: 0.04, z: -0.09, bouche: 0.2, ..e }, "dos" => Envie { gx: Some(-0.0055), y: -0.42, bras: 0.3, ..e }, "mains" => Envie { gx: Some(-0.0045), gy: Some(-0.003), y: -0.22, x: 0.15, ..e }, _ => e } }
#[derive(Clone, Copy, Default)] struct Ressort { c: A3, v: A3 }
#[derive(Clone, Copy, Default)] struct Visage { ouv: f64, joie: f64, gx: f64, gy: f64, sou: f64, bou: f64, lev: f64, rx: f64, ry: f64 }
/// un morceau posé sur la poupée ; plusieurs peuvent partager la même forme (les couches d'une fourrure)
struct Morceau { n: N, mat: Mat, modele: Mat, forme: usize, tete: bool }
#[derive(Default)] struct Place { sig: String, l: Vec<Morceau>, fiches: Vec<(String, u8, bool)> }
/// ce qui a servi et resservira : la carte graphique n'a pas à tout refaire à chaque vêtement
#[derive(Default)] struct Reserve { formes: HashMap<usize, Vec<usize>>, mats: HashMap<Mat, Vec<Mat>> }
pub struct Poupee {
    pub m: String, corps: &'static Corps, pub racine: N, pub tour: N, os: Vec<N>, peau: Vec<N>, mats: HashMap<String, Mat>, poils: Vec<Mat>, cheveux: Mat, visage: Mat, motifs: Vec<(usize, f64)>, image: usize,
    patrons: Vec<(String, Rc<Patron>)>, manque: HashSet<String>, reserve: Reserve, places: HashMap<String, Place>, coiffe: Place, barbe: Place, corps_mis: bool,
    pub look: Option<Allure>, pub tenue: Tenue, voulu: Option<Allure>, pub pose: Pose, pub content: bool, pub regard: Option<[f64; 2]>, pub envie: Option<Envie>, pub h: Hasard,
    ressorts: [Ressort; 15], leve: f64, pied: f64, bras: f64, t: f64, cil: f64, fv: Visage, vsaut: f64, bond: f64, tasse: f64, nr: f64, er: [f64; 2], bal: [[f64; 2]; 3], bal_r: f64, bal_p: f64, pub ry: f64
}
/// Les couches de poils se recouvrent six à onze fois : la lumière complète du tissu, calculée pour chacune, faisait tomber la moitié des images dans les décors d'hiver. Elles prennent une lumière douce, et un point jeté ne calcule plus rien
const POILS: [[&str; 3]; 2] = [["uCo: f32,", "let N = normalize(n * vue);", "let N = normalize(n * vue); if (global.uCo > 0.) { let so = ombreVive(m, N); var l = mix(V.hemiTerre.rgb, V.hemiCiel.rgb, .5 * N.y + .5) * IPI + ciel(N, 1.) * r.z; for (var i = 0; i < 3; i++) { l += V.soleils[i].couleur.rgb * IPI * max(dot(N, V.soleils[i].vers.xyz), 0.) * select(1., so, i == 0); } return base * l; }"],
    ["uCo: f32,", "discard;", "discard; zz_couleur = vec4f(0.); return;"]];
impl Poupee {
    /// `peu` : une fourrure de six couches au lieu de onze, pour les petits appareils
    pub fn nouvelle(m: &mut Monde, graine: u32, peu: bool) -> Poupee { m.retouches.extend(POILS);
        let nom = |v: &serde_json::Value| v.as_str().unwrap_or("").to_string(); let noms: Vec<String> = m.plus["motifs"].as_array().unwrap().iter().map(nom).collect(); let ech: Vec<f64> = m.plus["echelles"].as_array().unwrap().iter().map(|v| v.as_f64().unwrap()).collect(); let im = m.textures["motifs"].clone(); let motifs = MOTIFS.iter().map(|n| { let i = noms.iter().position(|x| x == n).unwrap(); (im[i], ech[i]) }).collect();
        let mats = TISSUS.iter().map(|k| (k.to_string(), m.mats(&format!("tissu.{k}"))[0])).collect();
        let os = m.liste("os"); let peau = m.liste("corps"); for n in &peau { m.maille(*n).tire = (0, None); m[*n].toujours = true; }
        Poupee { m: String::new(), corps: corps("f"), racine: m.n("racine"), tour: m.n("tour"), os, peau, mats, poils: m.liste_mats(if peu { "poilPeu" } else { "poil" }).into_iter().map(|v| v[0]).collect(), cheveux: m.mats("cheveux")[0], visage: m.mats("visage")[0], motifs, image: m.textures["visage"][0], patrons: vec![], manque: HashSet::new(), reserve: Reserve::default(), places: HashMap::new(), coiffe: Place::default(), barbe: Place::default(), corps_mis: false, look: None, tenue: Tenue::new(), voulu: None, pose: Pose::Douce, content: false, regard: None, envie: None, h: Hasard(graine), ressorts: [Ressort::default(); 15], leve: 0., pied: 0., bras: 0., t: 0., cil: 2., fv: Visage { ouv: 1., sou: 0.35, ..Default::default() }, vsaut: 0., bond: 0., tasse: 0., nr: 0., er: [0.; 2], bal: [[0.; 2]; 3], bal_r: 0., bal_p: 0., ry: 0. }
    }
    fn homme(&self) -> bool { self.m == "h" }
    /* ── Ce qu'il faut aller chercher ── */
    /// les fichiers qui manquent pour montrer ce qui est demandé
    pub fn manque(&self) -> Vec<String> { let mut l: Vec<String> = self.manque.iter().cloned().collect(); l.sort(); l }
    pub fn donner(&mut self, m: &mut Monde, nom: &str, o: &[u8]) -> Result<(), String> { let p = Patron::lire(o)?; self.patrons.retain(|x| x.0 != nom); self.patrons.push((nom.into(), Rc::new(p))); if self.patrons.len() > 48 { self.patrons.remove(0); } self.manque.remove(nom); self.habiller(m); Ok(()) }
    fn patron(&mut self, nom: String) -> Option<Rc<Patron>> { match self.patrons.iter().position(|x| x.0 == nom) { Some(i) => { let p = self.patrons.remove(i); let r = p.1.clone(); self.patrons.push(p); Some(r) } None => { self.manque.insert(nom); None } } }
    /* ── Matières et formes, prises dans la réserve ── */
    fn prendre(&mut self, m: &mut Monde, modele: Mat) -> Mat { self.reserve.mats.get_mut(&modele).and_then(|l| l.pop()).unwrap_or_else(|| m.copier_mat(modele)) }
    fn former(&mut self, m: &mut Monde, modele: Mat, f: Forme) -> usize { let p = m.matieres[modele.0 as usize].programme; match self.reserve.formes.get_mut(&p).and_then(|l| l.pop()) { Some(i) => { let v = &mut m.formes[i]; v.attributs = f.attributs; v.indices = f.indices; v.sphere = f.sphere; v.changer(); i } None => m.ajouter_forme(f) } }
    fn rendre(&mut self, m: &mut Monde, l: Vec<Morceau>) { for q in l { m.oter(q.n); self.reserve.mats.entry(q.modele).or_default().push(q.mat); if q.tete { self.reserve.formes.entry(m.matieres[q.modele.0 as usize].programme).or_default().push(q.forme); } } }
    fn poser(&mut self, m: &mut Monde, forme: usize, modele: Mat, tete: bool, ombre: bool) -> Morceau { let mat = self.prendre(m, modele); let n = m.objet(forme, mat, self.tour); let o = &mut m[n]; o.toujours = true; o.ombre = ombre; o.calques = 3; let fat = self.rondeur(); let g = m.maille(n); g.squelette = Some(0); g.morphe = fat; Morceau { n, mat, modele, forme, tete } }
    /// l'épaisseur du corps : de mince à rond
    fn rondeur(&self) -> f64 { mel(-0.38, 1., self.look.as_ref().map_or(0.28, |l| l.girth)) }
    /// les morceaux d'un tissu : la forme, et ses couches de poils
    fn coudre(&mut self, m: &mut Monde, f: Forme, tissu: &str) -> Vec<Morceau> { let modele = self.mats[tissu]; let i = self.former(m, modele, f); let mut l = vec![self.poser(m, i, modele, true, !matches!(tissu, "verre" | "tulle"))]; if tissu == "fourrure" { for q in self.poils.clone() { l.push(self.poser(m, i, q, false, false)); } } l }
    fn teindre(&self, m: &mut Monde, mat: Mat, c: [&str; 2], pat: &str, uv: bool, tissu: &str) { let (im, e) = self.motifs[MOTIFS.iter().position(|x| *x == pat).unwrap_or(0)]; m.regler(mat, "uC1", &teinte(c[0])); m.regler(mat, "uC2", &teinte(c[1])); m.regler(mat, "uPS", &[e]); m.regler(mat, "uUV", &[uv as u8 as f64]); m.montrer(mat, "uPat", Some(im)); if tissu == "lueur" { m.regler(mat, "emissive", &teinte(c[0]).map(|v| v * BRILLE)); } }
    /* ── S'habiller ── */
    /// change de personnage : tout est à remettre
    pub fn choisir(&mut self, m: &mut Monde, qui: &str) {
        if self.m == qui { return; } self.m = qui.into(); self.corps = corps(qui); let vieux: Vec<Vec<Morceau>> = self.places.drain().map(|p| p.1.l).collect(); for l in vieux { self.rendre(m, l); } let c = std::mem::take(&mut self.coiffe); self.rendre(m, c.l); let b = std::mem::take(&mut self.barbe); self.rendre(m, b.l); self.manque.clear(); self.look = None; self.voulu = None; self.tenue.clear(); self.corps_mis = false; self.ressorts = [Ressort::default(); 15]; for (i, (_, r)) in POSENT.iter().enumerate() { self.ressorts[i].c = *r; }
        self.pose = Pose::Douce; self.content = false; (self.leve, self.pied, self.bras, self.vsaut, self.bond, self.tasse) = (0., 0., 0., 0., 0., 0.); self.fv = Visage { ouv: 1., sou: 0.35, ..Default::default() }; self.envie = None; for n in &self.peau { m[*n].vu = false; }
        let c = self.corps; for i in 0..OS.len() { let a = c.os(i); let b = PARENT[i].map_or([0.; 3], |p| c.os(p)); m[self.os[i]].p = V(a[0] - b[0], a[1] - b[1], a[2] - b[2]); } let inv: Vec<M> = (0..OS.len()).map(|i| { let a = c.os(i); composer(V(-a[0], -a[1], -a[2]), [0., 0., 0., 1.], V(1., 1., 1.)) }).collect(); m.os[0].inverses = inv;
        let j = m.mat_de(self.peau[1]); m.regler(j, "uC1", &teinte(if qui == "h" { "#5f86b8" } else { "#fdf3f0" })); m.regler(self.visage, "uH", &[(qui == "h") as u8 as f64]);
    }
    pub fn porter(&mut self, m: &mut Monde, l: &Allure, o: &Tenue) { self.voulu = Some(l.clone()); self.tenue = o.clone(); self.habiller(m); }
    fn habiller(&mut self, m: &mut Monde) {
        let Some(l) = self.voulu.clone() else { return }; self.manque.clear(); let c = self.corps; let qui = self.m.clone();
        if !self.corps_mis && let Some(p) = self.patron(format!("{qui}-corps")) { for (i, k) in ["skin", "suit", "head"].into_iter().enumerate() { let mut g = p.vue(k).unwrap()[0].coupe.clone(); if k == "head" { g.uv = g.pos.chunks_exact(3).flat_map(|p| [p[0] / 0.26 + 0.5, (p[1] - 1.610) / 0.30 + 0.53]).collect(); } let f = c.articuler(&g, "body"); let v = m.forme_de(self.peau[i]); v.attributs = f.attributs; v.indices = f.indices; v.sphere = f.sphere; v.changer(); m[self.peau[i]].vu = true; } self.corps_mis = true; }
        self.allure(m, &l); let o = self.tenue.clone(); let p = port(&qui, &o);
        for cat in CATS { let Some(w) = o.get(cat) else { if let Some(v) = self.places.remove(cat) { self.rendre(m, v.l); } continue; }; let haut = cat == "haut"; let coup = match (haut && p.rentre, p.jupe) { (true, true) => "t", (true, false) => "p", _ => "" }; let couvert = cat == "bas" && p.dessus; let over = if matches!(cat, "collier" | "dos") { p.over } else { 0. }; let vol = if cat == "dos" { p.vol } else { 0 };
            let sig = format!("{} {coup} {couvert} {over:.4} {vol}", w.id); if self.places.get(cat).is_none_or(|x| x.sig != sig) { let Some(q) = self.patron(format!("{qui}-{cat}-{}", w.id)) else { continue }; if let Some(v) = self.places.remove(cat) { self.rendre(m, v.l); } let mut n = Place { sig, ..Default::default() }; for (f, g) in q.porter(coup, over, vol) { if g.n() == 0 || (f.taille > 0 && couvert) { continue; } let genre = if !f.k.is_empty() { &f.k[..] } else if matches!(cat, "tete" | "boucles" | "lunettes") { "headfix" } else { "body" }; let l = self.coudre(m, c.articuler(&g, genre), &f.f); for _ in 0..l.len() { n.fiches.push((couleur(&f), f.uv, f.pat > 0)); } n.l.extend(l); } self.places.insert(cat.into(), n); }
            self.recolorer(m, cat, w); }
        self.coiffer(m, &l, if p.epais > 0.04 { 3 } else if p.epais > 0.015 { 2 } else if p.epais > 0.005 { 1 } else { 0 }, &o); self.raser(m, &l);
    }
    fn recolorer(&self, m: &mut Monde, cat: &str, w: &Vetement) { let v = &self.places[cat]; for (q, (c, uv, pat)) in v.l.iter().zip(&v.fiches) { let c1 = match &c[..] { "1" => &w.c1, "2" => &w.c2, _ => c }; let t = self.mats.iter().find(|x| *x.1 == q.modele).map_or("", |x| x.0); self.teindre(m, q.mat, [c1, &w.c2], if *pat { &w.pat } else { "uni" }, *uv > 0, t); } }
    fn coiffer(&mut self, m: &mut Monde, l: &Allure, cran: usize, o: &Tenue) {
        let chapeau = self.places.get("tete").map(|p| p.sig.split(' ').next().unwrap().to_string()).unwrap_or_default(); let bord = corps::chapeau(&chapeau); let ear = o.contains_key("boucles") && OREILLES.contains(&&l.hair[..]); let sig = format!("{} {} {cran} {ear} {}", l.hair, l.fringe, if bord.is_some() { &chapeau } else { "" });
        if self.coiffe.sig != sig { let Some(p) = self.patron(format!("{}-cheveux-{}", self.m, l.hair)) else { return }; let v = std::mem::take(&mut self.coiffe); self.rendre(m, v.l); let un = |k: &str| p.vue(k).and_then(|v| v.first()).map(|x| x.coupe.clone()).unwrap_or_default(); let mut g = un(&format!("o{cran}")); joindre(&mut g, &un(&l.fringe)); let mut b = un(&format!("b{cran}")); let mut n = Place { sig, ..Default::default() };
            for (g, modele) in [(&mut g, self.cheveux), (&mut b, self.mats["satin"])] { if g.n() == 0 { continue; } if bord.is_some() || ear { corps::aplatir(g, bord, ear); } let f = self.corps.articuler(g, "hair"); let i = self.former(m, modele, f); let q = self.poser(m, i, modele, true, true); n.l.push(q); } self.coiffe = n; }
        let ruban = o.get("haut").map_or("#ff8fb8", |w| &w.c1); for (i, q) in self.coiffe.l.iter().enumerate() { if q.modele == self.cheveux { m.regler(q.mat, "uC1", &teinte(&l.hair_color)); m.regler(q.mat, "uC2", &teinte(&l.hair_tip)); } else if i > 0 { self.teindre(m, q.mat, [ruban, "#ffffff"], "uni", false, "satin"); } }
    }
    fn raser(&mut self, m: &mut Monde, l: &Allure) {
        let b = l.barbe.as_deref().filter(|b| self.homme() && !matches!(*b, "sans" | "naissante")).unwrap_or("").to_string(); if self.barbe.sig != b { let p = if b.is_empty() { None } else { match self.patron(format!("h-barbe-{b}")) { Some(p) => Some(p), None => return } }; let v = std::mem::take(&mut self.barbe); self.rendre(m, v.l); self.barbe.sig = b; if let Some(p) = p { let modele = self.cheveux; let f = self.corps.articuler(&p.vue("").unwrap()[0].coupe, "hair"); let i = self.former(m, modele, f); let q = self.poser(m, i, modele, true, true); self.barbe.l.push(q); } }
        for q in &self.barbe.l { for k in ["uC1", "uC2"] { m.regler(q.mat, k, &teinte(&l.hair_color)); } }
    }
    /// le visage, la peau, la taille et la silhouette
    fn allure(&mut self, m: &mut Monde, l: &Allure) {
        let avant = self.look.replace(l.clone()); let visage = |l: &Allure| (l.skin.clone(), l.freckles, (l.barbe.as_deref() == Some("naissante")).then(|| l.hair_color.clone())); let h = self.homme();
        if avant.as_ref().map(visage) != Some(visage(l)) { let s = teint(&l.skin); let p = m.mat_de(self.peau[0]); m.regler(p, "diffuse", &teinte(s)); m.repeindre(self.image, peindre(s, l.freckles, h, visage(l).2.map(|c| melanger(&c, "#2a1712", 0.3)))); }
        let v = self.visage; m.regler(v, "uIris", &teinte(&l.eyes)); m.regler(v, "uLev", &teinte(&melanger(&l.lips, &l.skin, if h { 0.5 } else { 0.12 }))); m.regler(v, "uSour", &teinte(&melanger(&l.hair_color, "#2a1712", 0.4))); m.regler(v, "uFa", &[l.shadow.is_some() as u8 as f64]); if let Some(s) = &l.shadow { m.regler(v, "uFard", &teinte(s)); }
        let r = self.rondeur(); let l_: Vec<N> = self.places.values().chain([&self.coiffe, &self.barbe]).flat_map(|p| p.l.iter().map(|q| q.n)).chain(self.peau.iter().copied()).collect(); for n in l_ { m.maille(n).morphe = r; }
        let e = self.echelle(); m[self.racine].taille(e); let t = self.os[4]; m[t].taille(if h { 1.20 } else { 1.27 } * pow(1. / e, 0.55)); m[t].p.1 = corps::CRANE[1] - corps::COU[1] - if h { 0.010 } else { 0.020 };
    }
    pub fn echelle(&self) -> f64 { mel(0.90, 1.08, self.look.as_ref().map_or(0.5, |l| l.height)) + if self.homme() { 0.045 } else { 0. } }
    pub fn reagir(&mut self, e: Envie) { self.envie = Some(e); if e.saut > 0. { self.vsaut = self.vsaut.max(e.saut); } }
    /* ── Vivre ── */
    pub fn vivre(&mut self, m: &mut Monde, dt: f64) {
        self.t += dt; let t = self.t; let k = 1. - exp(-dt * 5.); let pose = self.pose; let p = pose.os(); let o = port(&self.m, &self.tenue); if let Some(e) = &mut self.envie { e.t += dt; if e.t > e.d { self.envie = None; } } let e = self.envie; let ev = e.map_or(0., |e| sin((e.t / 0.3).min(1.) * 1.571) * (1. - ((e.t - e.d + 0.5) / 0.5).clamp(0., 1.)));
        let leve = o.talon.map_or(o.leve, |a| corps::talon(a) + 0.005); self.leve = mel(self.leve, leve, k); self.pied = mel(self.pied, o.talon.unwrap_or(0.), k); self.bras = mel(self.bras, o.bras + self.rondeur().max(0.) * 0.13, k);
        if self.bond > 0. || self.vsaut > 0. { self.vsaut -= dt * 5.2; } self.bond = (self.bond + self.vsaut * dt).max(0.); if self.bond == 0. && self.vsaut < 0. { self.tasse = (-self.vsaut * 0.05).min(0.05); self.vsaut = 0.; } self.tasse *= exp(-dt * 9.);
        let mut r = [[0f64; 3]; 19]; let place = |n: &str| OS.iter().position(|x| *x == n).unwrap();
        for i in 0..15 { let (n, repos) = if i < 14 { POSENT[i] } else { ("hips", [0.; 3]) }; let but = p.iter().find(|x| x.0 == n).map(|x| x.1); let arm = n.starts_with("arm"); let gauche = n.ends_with('L'); let s = if gauche { 1. } else { -1. }; let w = if n.starts_with("fore") || n.starts_with("hand") { 62. } else if arm { 48. } else { 38. }; let h = dt.min(0.034); let q = &mut self.ressorts[i]; for j in 0..3 { q.v[j] += (but.map_or(repos[j], |b| b[j]) - q.c[j]) * w * h; q.v[j] *= exp(-h * 8.6); q.c[j] += q.v[j] * h; } let [mut x, mut y, mut z] = q.c;
            if n.starts_with("thigh") || n.starts_with("shin") { x *= o.pas; } if arm && but.is_none() { z += s * self.bras; } if arm && but.is_some() && z.abs() < 0.5 && pose != Pose::Reverence { z += s * self.bras * if pose == Pose::Douce { 1. } else { 0.4 }; }
            match n { "chest" => { x += sin(t * 1.7) * 0.014; z += sin(t * 0.62 + 1.) * 0.006; } "spine" => { z += sin(t * 0.8) * 0.013; y += sin(t * 0.37) * 0.018; } "neck" => x -= sin(t * 1.7) * 0.006, "head" => { x += sin(t * 0.7) * 0.018 - self.fv.ry * 0.9 + ev * e.map_or(0., |e| e.x); y += sin(t * 0.43) * 0.05 + self.fv.rx * 1.1 + ev * e.map_or(0., |e| e.y); z += sin(t * 0.55) * 0.024 + ev * e.map_or(0., |e| e.z); } "hips" => { y += sin(t * 0.5) * 0.018; z += sin(t * 0.8 + 0.6) * 0.006; } _ => {} }
            if arm { z += s * (sin(t * 1.7) * 0.012 + ev * e.map_or(0., |e| e.bras)); } if n.starts_with("fore") { z += sin(t * 1.1 + if gauche { 0. } else { 1.4 }) * 0.016; } if n == "foreR" && pose == Pose::Coucou { z += sin(t * 7.) * 0.26; } if n.starts_with("thigh") { x -= self.tasse * 3.; } if n.starts_with("shin") { x += self.tasse * 6.; } r[place(n)] = [x, y, z]; }
        // les pieds restent à plat, la jambe compense
        let joie = pose == Pose::Joie; for g in [8, 15] { let (a, b) = (r[g], r[g + 1]); r[g + 2] = [self.pied - if joie { 0. } else { a[0] + b[0] }, 0., if joie { 0. } else { -(a[2] + r[0][2]) }]; r[g + 3] = [-self.pied, 0., 0.]; }
        for (n, a) in self.os.iter().zip(&r) { m[*n].r = V(a[0], a[1], a[2]); m[*n].q = None; } let bas = (1. - cos(r[15][0])).max(0.) * 0.4; m[self.os[0]].p.1 = corps::HANCHES[1] + self.leve - bas - if pose == Pose::Hanche { 0.004 } else { 0. } - self.tasse * 0.4; let g = &mut m[self.tour]; g.p.1 = self.bond; g.r = V(0., self.ry, 0.); g.q = None; self.expression(m, dt, ev); self.onduler(m, dt);
    }
    /// les longueurs traînent derrière chaque mouvement
    fn onduler(&mut self, m: &mut Monde, dt: f64) { let d = dt.max(0.008); let vr = ((self.ry - self.bal_r) / d).clamp(-7., 7.); let vp = ((self.bond - self.bal_p) / d).clamp(-2., 2.); self.bal_r = self.ry; self.bal_p = self.bond; let s = dt.min(0.034); for (b, but) in self.bal.iter_mut().zip([-vr * 0.004, -vp * 0.014, vr.abs() * 0.002]) { b[1] += (but - b[0]) * 70. * s; b[1] *= exp(-s * 5.); b[0] = (b[0] + b[1] * s).clamp(-0.035, 0.035); } if let Some(q) = self.coiffe.l.first() { m.regler(q.mat, "uBal", &self.bal.map(|b| b[0])); } }
    fn expression(&mut self, m: &mut Monde, dt: f64, ev: f64) {
        let (t, joie, e) = (self.t, self.content, self.envie); self.cil -= dt; if self.cil < -0.16 { self.cil = if self.h.chance(0.18) { 0.12 } else { 1.8 + self.h.suivant() * 3.4 }; } let ouv = if self.cil < 0. { (self.cil + 0.08).abs() / 0.08 } else { 1. }; let ouv = ouv * ouv * (3. - 2. * ouv); let plis = joie && t % 3.6 < 1.7;
        self.nr -= dt; if self.nr < 0. { self.nr = 0.7 + self.h.suivant() * 2.6; self.er = if self.h.chance(0.55) { [0.; 2] } else { [(self.h.suivant() - 0.5) * 0.006, (self.h.suivant() - 0.5) * 0.0026] }; } let r = self.regard; let vers = |k: usize, l: f64| r.map_or(0., |r| r[k].clamp(-1., 1.) * l); let gx = e.and_then(|e| e.gx).unwrap_or(vers(0, 0.0062)) + self.er[0]; let gy = e.and_then(|e| e.gy).unwrap_or(vers(1, 0.0040)) + self.er[1];
        let f = &mut self.fv; let a = |v: &mut f64, but: f64, w: f64| *v = mel(*v, but, 1. - exp(-dt * w)); a(&mut f.ouv, if plis { 0. } else { 1. }, 14.); a(&mut f.joie, if plis { 1. } else if joie { 0.5 } else { 0.5 * ev }, 10.); a(&mut f.gx, gx, 22.); a(&mut f.gy, gy, 22.); a(&mut f.rx, (r.map_or(0., |r| r[0]) * 0.16).clamp(-0.2, 0.2) + e.and_then(|e| e.gx).unwrap_or(0.) * 12., 3.5); a(&mut f.ry, (r.map_or(0., |r| r[1]) * 0.10).clamp(-0.12, 0.12) + e.and_then(|e| e.gy).unwrap_or(0.) * 14., 3.5);
        a(&mut f.sou, if joie { 1. } else { 0.42 + ev * 0.58 }, 8.); a(&mut f.bou, if joie { 0.62 + 0.10 * sin(t * 5.) } else { ev * e.map_or(0.5, |e| e.bouche) }, 9.); a(&mut f.lev, if joie { 0.7 } else { ev * 0.9 }, 8.); let y = f.ouv.min(ouv); m.regler(self.visage, "uOeil", &[y, y, f.joie, 0.]); m.regler(self.visage, "uReg", &[f.gx, f.gy]); m.regler(self.visage, "uBou", &[f.sou, f.bou, f.lev, 0.]);
    }
    /// combien de formes, de matières et d'objets elle emploie, réserve comprise : ne doit pas grandir sans fin
    pub fn poids(&self, m: &Monde) -> [usize; 3] { [m.formes.len(), m.matieres.len(), m.noeuds.len()] }
}
fn couleur(f: &Fiche) -> String { f.c.as_str().map_or_else(|| f.c.to_string(), String::from) }
/// deux coupes en une
fn joindre(a: &mut Coupe, b: &Coupe) { let n = a.n() as u32; a.pos.extend(&b.pos); a.nor.extend(&b.nor); a.uv.extend(&b.uv); a.tip.extend(&b.tip); a.sh.extend(&b.sh); a.idx.extend(b.idx.iter().map(|i| i + n)); }
/// les peaux les plus foncées sont un peu éclaircies à l'image, pour que le visage garde son relief
fn teint(c: &str) -> &str { match c { "#3f2218" => "#5b3323", "#57301f" => "#68392a", _ => c } }
fn octets(c: &str) -> A3 { brute(c).map(|v| (v * 255.).round()) }
pub fn melanger(a: &str, b: &str, t: f64) -> String { let (p, q) = (octets(a), octets(b)); let v = |k: usize| (mel(p[k], q[k], t) + 0.5).floor() as u8; format!("#{:02x}{:02x}{:02x}", v(0), v(1), v(2)) }
/* ── Le visage peint : joues, ombres, taches de rousseur, barbe naissante ── */
struct Feuille { s: usize, o: Vec<u8> }
impl Feuille {
    fn mettre(&mut self, x: usize, y: usize, c: A3, a: f64) { let i = ((self.s - 1 - y) * self.s + x) * 4; for k in 0..3 { self.o[i + k] = (self.o[i + k] as f64 * (1. - a) + c[k] * a + 0.5) as u8; } }
    fn couvrir(&mut self, x: f64, y: f64, rx: f64, ry: f64, c: A3, f: impl Fn(f64, f64) -> f64) { let s = self.s as f64; let b = |v: f64| v.clamp(0., s) as usize; for j in b((y - ry).floor())..b((y + ry).ceil()) { for i in b((x - rx).floor())..b((x + rx).ceil()) { let a = f(i as f64 + 0.5 - x, j as f64 + 0.5 - y); if a > 0. { self.mettre(i, j, c, a.min(1.)); } } } }
}
fn peindre(peau: &str, rousseur: bool, h: bool, ombre: Option<String>) -> Points {
    const S: usize = 2048; let s = S as f64; let (k, ky) = (s / 0.26, s / 0.30); let c = octets(peau); let mut f = Feuille { s: S, o: vec![255; S * S * 4] }; for p in f.o.chunks_exact_mut(4) { for j in 0..3 { p[j] = c[j] as u8; } } let sombre = c.iter().sum::<f64>() / 765. < 0.5; let sh = |f: f64| [(c[0] * f).floor(), (c[1] * f * 0.93).floor(), (c[2] * f * 0.9).floor()]; let px = |x: f64| (x / 0.26 + 0.5) * s; let py = |y: f64| (1. - (y / 0.30 + 0.53)) * s;
    let mut tache = |x: f64, y: f64, rx: f64, ry: f64, c: A3, a: f64| { let (rx, ry) = (rx * k, ry * ky); f.couvrir(px(x), py(y), rx, ry, c, |u, v| (1. - libm::hypot(u / rx, v / ry)) * a); }; let joue = if sombre { [190., 60., 60.] } else { [255., 105., 120.] }; let d = if h { 0.5 } else { 1. };
    for q in [-1., 1.] { tache(q * 0.060, -0.044, 0.036, 0.027, joue, if sombre { 0.16 } else { 0.44 } * d); tache(q * 0.058, -0.040, 0.015, 0.010, joue, if sombre { 0.05 } else { 0.16 } * d); tache(q * 0.042, 0.012, 0.036, 0.026, sh(0.74), 0.16); tache(q * 0.0075, -0.0375, 0.004, 0.0026, sh(0.5), 0.4); }
    tache(0., -0.045, 0.013, 0.006, sh(0.7), 0.12); tache(0., -0.022, 0.006, 0.018, [255.; 3], if sombre { 0.10 } else { 0.22 }); tache(0., -0.034, 0.008, 0.006, joue, 0.22); tache(0., -0.094, 0.016, 0.007, sh(0.7), 0.35);
    if h { tache(0., -0.040, 0.030, 0.009, sh(0.72), 0.16); for q in [-1., 1.] { tache(q * 0.070, -0.075, 0.022, 0.030, sh(0.72), 0.22); } }
    let suite = |q: &mut i64| { *q = *q * 16807 % 2147483647; *q as f64 / 2147483647. };
    if let Some(b) = ombre { let b = octets(&b); for q in [-1., 1.] { tache(q * 0.060, -0.078, 0.034, 0.036, b, 0.30); tache(q * 0.026, -0.100, 0.036, 0.026, b, 0.34); tache(q * 0.014, -0.053, 0.020, 0.009, b, 0.34); tache(q * 0.082, -0.045, 0.016, 0.040, b, 0.22); }
        let mut q = 11; for _ in 0..2600 { let x = (suite(&mut q) - 0.5) * 0.2; let y = -0.040 - suite(&mut q) * 0.10; if !corps::duvet(x.abs(), y) { continue; } let (x0, y0, w, h) = (px(x), py(y), 0.0007 * k, 0.0011 * k); let part = |a: f64, l: f64, v: f64| ((v + 0.5).min(a + l) - (v - 0.5).max(a)).clamp(0., 1.); f.couvrir(x0 + w / 2., y0 + h / 2., w / 2. + 1., h / 2. + 1., b, |u, v| part(0., w, u + w / 2.) * part(0., h, v + h / 2.) * 0.42); } }
    if rousseur { let mut q = 7; for _ in 0..54 { let x = (suite(&mut q) - 0.5) * 0.12; let y = -0.027 - suite(&mut q) * 0.024 + x.abs() * 0.1; let r = (0.0006 + suite(&mut q) * 0.0007) * k; f.couvrir(px(x), py(y), r + 1., r + 1., sh(0.6), |u, v| (r - libm::hypot(u, v) + 0.5).clamp(0., 1.) * 0.5); } }
    Points::Octets { l: S as u32, h: S as u32, srgb: true, o: std::sync::Arc::new(f.o) }
}
