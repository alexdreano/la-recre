//! La galerie : un seul animal, avec les formes, les matières et les gestes du jeu, détouré sous une lumière à lui, ou sur le terrain du jeu. Rien n'est copié : une espèce, une couleur ou un geste changés dans le moteur changent ici.
//! Affichage dans app/animaux/galerie.js.
use super::*; use crate::geo::{NUL, Rep as Repere, Rot, V as P};
/// ce qu'on peut demander : nom pour la page, titre
pub const GESTES: [(&str, &str); 9] = [("repos", "Repos"), ("course", "Course"), ("droit", "Coup droit"), ("revers", "Revers"), ("smash", "Smash"), ("lob", "Lob"), ("service", "Service"), ("joie", "Joie"), ("depit", "Dépit")];
const PLACE: V = [0., 0., 4.4];
/// angle de vue, en hauteur : app/animaux/galerie.js s'en sert pour poser l'ombre
const OUVERTURE: f64 = 32.;
/// couches de poils : l'animal est montré de près
const COUCHES: u32 = 16;
/// ce qu'il y a derrière : le terrain du jeu (scène entière), ou rien, sous quatre couleurs de lumière (ciel, sol, soleil, contre-jour)
pub enum Fond { Terrain, Vide([[f32; 3]; 4]) }
pub fn lumiere(t: &str) -> [[f32; 3]; 4] { let mut l = [[1.; 3]; 4]; for (l, c) in l.iter_mut().zip(t.split(' ')) { *l = teinte(c); } l }
pub struct Vitrine { pub qui: Perso, vie: Vie, geste: usize, t: f64, pub balle: Option<P>, /// la carte du jeu : il regarde ce point quoi qu'il fasse
    pub fixe: Option<P> }
/// d'où on regarde : tour, hauteur du regard (angles), distance, et hauteur du point visé
#[derive(Clone, Copy)] pub struct Vue { pub tour: f64, pub monte: f64, pub loin: f64, pub vise: f64, /// où l'animal au repos regarde, dans son repère ; None : vers la caméra
    pub regard: Option<V> }

impl Vitrine {
    /// hauteur des pieds au-dessus du sol
    pub fn saut(&self) -> f64 { let g = &self.vie.b.gabarit; super::super::squelette::JAMBES.iter().map(|j| self.vie.pose[j + 2].p.1 - g.cheville[1]).fold(9., f64::min).max(0.) }
    /// ce que veut l'animal à cet instant : les mêmes demandes que pendant un match
    fn envie(&self, vue: &Vue, dt: f64) -> Envie {
        let sin = libm::sin; let t = self.t; let ici = P::from(PLACE); let mut e = Envie { p: ici, v: NUL, ry: 0., coup: None, balle: None, joie: 0., service: None, accueil: None, regard: ici + P::from(vue.regard.unwrap_or([sin(vue.tour) * 3., 1.2, libm::cos(vue.tour) * 3.])), sorte: self.qui.espece };
        let nom = GESTES[self.geste].0; let (coup, ou, frappe, cycle) = match nom {
            "repos" => { e.accueil = Some(0); return e; } "course" => { e.v = P(sin(t * 0.8) * 1.6, 0., 4.4); e.p += e.v * dt; return e; } "joie" => { e.joie = 1.; return e; } "depit" => { e.joie = -1.; return e; }
            "revers" => (Coup::Drive, P(0.62, 0.85, 0.4), 0.8, 2.), "smash" => (Coup::Smash, P(-0.2, 1.95, 0.4), 0.8, 2.), "lob" => (Coup::Lob, P(-0.6, 0.6, 0.4), 0.8, 2.), "service" => (Coup::Service, P(-0.62, 0.72, 0.42), 1.8, 3.), _ => (Coup::Drive, P(-0.62, 0.85, 0.4), 0.8, 2.) };
        // la balle arrive, la raquette s'arme ; puis la frappe, et elle repart. Au service, elle rebondit d'abord dans la main
        let u = t % cycle; let reste = frappe - u; let sert = nom == "service"; let main = P(0.02, 0.84, 0.4);
        e.balle = Some(ici + if reste < 0. { let v = -reste; ou + P(0., v * match coup { Coup::Lob => 5., Coup::Smash => -2.2, _ => 1.4 } - v * v * 2., v * if coup == Coup::Lob { 3.5 } else { 9. }) } else if sert { let k = b01(1. - reste / 0.35); let b = P(main.0, R + (main.1 - R) * sin(t * 5.).abs(), main.2); b.vers(ou, k) } else { let k = reste / frappe; P(ou.0 * (1. - k), ou.1 + k * if coup == Coup::Smash { 1.6 } else { -0.2 } + sin(k * PI) * 0.5, ou.2 + k * 4.5) });
        if sert && reste > 0.35 { e.service = Some(ici + main); } else if reste < 0.45 { e.coup = Some((coup, ici + ou, if reste >= 0. { reste.max(1e-4) } else { reste })); } e.regard = self.fixe.unwrap_or(e.balle.unwrap()); e
    }
    pub fn avancer(&mut self, dt: f64, geste: usize, vue: &Vue, alea: &mut dyn FnMut() -> f64) {
        let geste = geste.min(GESTES.len() - 1); if geste != self.geste { self.geste = geste; self.t = 0.; } if dt <= 0. { return; } self.t += dt; let e = self.envie(vue, dt); self.vie.animer(dt, &e, alea);
        // il court sur place : c'est le sol qui recule
        self.vie.decaler(P::from(PLACE) - e.p); self.balle = e.balle.map(|b| P(b.0, b.1.max(R), b.2));
    }
}
impl Partie {
    /// noms des espèces, couleurs et gestes, en JSON
    pub fn catalogue(&self) -> String { serde_json::json!({ "especes": self.especes().collect::<Vec<_>>(), "camps": CAMPS.concat(), "gestes": GESTES }).to_string() }
    pub fn vitrine(&self, espece: usize, camp: usize, visiere: bool) -> Vitrine {
        let espece = espece.min(self.l.especes.len() - 1); let nom = &self.l.especes[espece].nom; let b = self.betes.iter().find(|b| b.nom == *nom).unwrap_or(&self.betes[0]).clone(); let mut v = Vitrine { qui: Perso { espece, camp: CAMPS.concat()[camp % 6], visiere }, vie: Vie::nouvelle(b, 2.), geste: 0, t: 0., balle: None, fixe: None };
        for _ in 0..20 { v.avancer(0.03, 0, &Vue { tour: 0.2, monte: 0., loin: 5., vise: 1., regard: None }, &mut || 0.5); } v
    }
    /// l'image à dessiner. `soleil` : d'où vient la lumière du jeu, la seule qui fasse de l'ombre. Sans décor, tout tourne ensemble pour qu'elle arrive de trois quarts sur l'animal
    pub fn montrer(&self, v: &Vitrine, vue: &Vue, aspect: f64, fond: &Fond, soleil: [f32; 3]) -> Etat {
        let vide = !matches!(fond, Fond::Terrain); let cap = if vide { libm::atan2(soleil[0] as f64, soleil[2] as f64) + 0.75 } else { 0. }; let tourne = Rep { r: rot(1, cap), p: sub(PLACE, app(&rot(1, cap), PLACE)) }; let monde = |m: &[f32; 16]| -> [f32; 16] { if m[15] == 0. { *m } else { let c = |k: usize| [m[k] as f64, m[k + 1] as f64, m[k + 2] as f64]; sortir(&dans(&tourne, &Rep { r: [c(0), c(4), c(8)], p: c(12) })) } };
        let mut s = self.etat.clone(); let e = &self.l.especes[v.qui.espece]; if vide { s.vus.fill(false); } for o in self.l.especes.iter().flat_map(|e| e.dessins.iter().chain(&e.raquette)) { s.vus[*o] = false; } for b in &self.betes { for o in [b.peau, b.poils] { s.vus[o] = false; } s.os[b.squelette].clear(); } for n in ["balle", "couture", "lueur", "ombre", "repere", "sillage", "grains"] { s.vus[self.o(n)] = false; }
        let c = teinte(v.qui.camp); let b = &v.vie.b; for o in e.raquette.iter().chain([&b.peau, &b.poils]) { s.vus[*o] = true; s.teintes[*o] = c; } s.couches[b.poils] = Some(COUCHES);
        let m = self.matiere[&e.raquette[0]]; let clair = c.map(|v| v + (1. - v) * 0.55); s.uniformes.retain(|u| u.0 != m); s.uniformes.push((m, [c, [1.; 3], clair, [1.; 3], c].concat()));
        let tour = Rot::y(cap); let ici = P::from(PLACE); let tour = Repere { r: tour, p: ici - tour * ici }; let pose: Vec<Repere> = v.vie.pose.iter().map(|o| tour * *o).collect(); s.os[b.squelette] = b.matrices(&pose, &v.vie.visage, tour.r * v.vie.souffle, COUCHES); for f in &mut s.attributs { f.change = f.change && !vide; } for o in &e.raquette { s.matrices[*o] = (tour * v.vie.raquette.rep()).m4(); }
        if let Some(p) = v.balle.map(<[f64; 3]>::from) { let place = monde(&poser(p, xyz(v.t * 7., 0., v.t * 3.), UN)); for n in ["balle", "couture", "lueur"] { let o = self.o(n); s.vus[o] = !vide || n != "lueur"; if n == "lueur" { for k in 0..3 { s.matrices[o][12 + k] = p[k] as f32; } } else { s.matrices[o] = place; } } if !vide { let o = self.o("ombre"); s.vus[o] = true; s.matrices[o] = poser([p[0], 0.016, p[2]], rot(0, 0.), [1. + p[1] * 0.2; 3]); } }
        let d = vue.loin * if vide { 1. } else { (0.82 / aspect).max(1.) }; let but = add(PLACE, [0., vue.vise, 0.]); let a = vue.tour + cap; let o = add(but, [libm::sin(a) * libm::cos(vue.monte) * d, libm::sin(vue.monte) * d, libm::cos(a) * libm::cos(vue.monte) * d]); let o = [o[0], o[1].max(0.12), o[2]];
        (s.vue, s.projection) = regarder(o, but, OUVERTURE, aspect); s.oeil = o.map(|v| v as f32); s.net = Some((d + if vide { 30. } else { 1.5 }) as f32); (s.ombre, s.reflet) = (true, !vide); s.studio = None;
        if let Fond::Vide([ciel, terre, cle, contre]) = fond { let k = |c: &[f32; 3], k: f32| c.map(|v| v * k); let vers = |a: f64, y: f64| unit([libm::sin(cap + a), y, libm::cos(cap + a)]).map(|v| v as f32);
            s.studio = Some(Studio { fond: [0.; 3], decoupe: true, hemi: Hemi { ciel: k(ciel, 2.2), terre: k(terre, 1.9) }, soleils: vec![Soleil { couleur: k(cle, 3.4), vers: soleil }, Soleil { couleur: k(contre, 4.2), vers: vers(2.5, 0.55) }, Soleil { couleur: k(contre, 1.8), vers: vers(-2.2, 0.2) }] }); } s
    }
}
