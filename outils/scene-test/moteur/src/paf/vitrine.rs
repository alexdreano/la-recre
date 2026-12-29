//! La galerie : un seul animal, avec les formes, les matières et les gestes du jeu, au bord de mer ou sur un fond uni. Rien n'est copié : une espèce, une couleur ou un geste changés dans le moteur changent ici.
//! Affichage dans app/animaux/galerie.js.
use super::*;
/// ce qu'on peut demander : nom pour la page, titre
pub const GESTES: [(&str, &str); 9] = [("repos", "Repos"), ("course", "Course"), ("droit", "Coup droit"), ("revers", "Revers"), ("smash", "Smash"), ("lob", "Lob"), ("service", "Service"), ("joie", "Joie"), ("depit", "Dépit")];
const PLACE: V = [0., 0., 4.4];
pub struct Vitrine { pub qui: Perso, corps: Animal, geste: usize, t: f64, balle: Option<V> }
/// d'où on regarde : tour, hauteur du regard (angles), distance, et hauteur du point visé
#[derive(Clone, Copy)] pub struct Vue { pub tour: f64, pub monte: f64, pub loin: f64, pub vise: f64 }

impl Vitrine {
    /// ce que fait l'animal à cet instant : les mêmes nombres que pendant un match
    fn etat(&self, vue: &Vue) -> animal::Etat {
        const CYCLE: f64 = 2.; const COUP: f64 = 0.8; let t = self.t; let sin = libm::sin; let mut d = animal::Etat { pose: 0., regard: None, droit: true, frappe: [0., 1., 0.6], ..de_face() };
        let (genre, f, droit, lobe) = match GESTES[self.geste].0 {
            "repos" => { d.pose = 1.; d.regard = Some([sin(vue.tour) * 3., 1.2, libm::cos(vue.tour) * 3.]); return d; } "course" => { d.vx = sin(t * 0.8) * 1.6; d.vz = 4.4; return d; } "joie" => { d.joie = 1.; return d; } "depit" => { d.joie = -1.; return d; }
            "service" => { d.tient = true; d.balle = Some([-0.33, 0.55 + sin(t * 5.).abs() * 0.5, 0.35]); return d; }
            "revers" => (Coup::Drive, [0.72, 0.95, 0.5], false, false), "smash" => (Coup::Smash, [-0.28, 1.95, 0.42], true, false), "lob" => (Coup::Lob, [-0.6, 0.55, 0.5], true, true), _ => (Coup::Drive, [-0.72, 0.95, 0.5], true, false) };
        let u = t % CYCLE; (d.genre, d.frappe, d.droit, d.lobe) = (genre, f, droit, lobe);
        // la balle arrive, la raquette s'arme ; puis la frappe, et elle repart
        if u < COUP { let k = 1. - u / COUP; d.arme = borne(u / 0.45, 0., 1.); d.balle = Some([f[0] * (1. - k), f[1] + k * if genre == Coup::Smash { 1.6 } else { -0.2 } + sin(k * PI) * 0.5, f[2] + k * 4.5]); }
        else { let v = u - COUP; d.coup = (1. - v * 2.6).max(0.); d.arme = (1. - v * 5.).max(0.); d.balle = Some([f[0] * (1. - v), f[1] + v * match genre { Coup::Lob => 5., Coup::Smash => -2.2, _ => 1.4 } - v * v * 2., f[2] + v * if genre == Coup::Lob { 3.5 } else { 9. }]); } d
    }
    pub fn avancer(&mut self, dt: f64, geste: usize, vue: &Vue, alea: &mut dyn FnMut() -> f64) {
        let geste = geste.min(GESTES.len() - 1); if geste != self.geste { self.geste = geste; self.t = 0.; } self.t += dt; let d = self.etat(vue); self.corps.animer(dt, &d, (PLACE, 0.), alea); self.balle = d.balle.map(|b| add(PLACE, [b[0], b[1].max(R), b[2]]));
    }
}
impl Partie {
    /// noms des espèces, couleurs et gestes, en JSON
    pub fn catalogue(&self) -> String { serde_json::json!({ "especes": self.especes().collect::<Vec<_>>(), "camps": CAMPS.concat(), "gestes": GESTES, "tenues": [["bandeau", "Bandeau"], ["visiere", "Visière"]] }).to_string() }
    pub fn vitrine(&self, espece: usize, camp: usize, visiere: bool) -> Vitrine {
        let espece = espece.min(self.l.especes.len() - 1); let e = &self.l.especes[espece]; let mut v = Vitrine { qui: Perso { espece, camp: CAMPS.concat()[camp % 6], visiere }, corps: Animal::nouveau(e.oreilles, e.queue, e.os.clone(), 1., 2.), geste: 0, t: 0., balle: None };
        for _ in 0..20 { v.avancer(0.03, 0, &Vue { tour: 0.2, monte: 0., loin: 5., vise: 1. }, &mut || 0.5); } v
    }
    /// l'image à dessiner. `fond` : couleur unie, ou le bord de mer du jeu
    pub fn montrer(&self, v: &Vitrine, vue: &Vue, aspect: f64, fond: Option<[f32; 3]>) -> Etat {
        let mut s = self.etat.clone(); let e = &self.l.especes[v.qui.espece]; if fond.is_some() { s.vus.fill(false); } for o in self.l.especes.iter().flat_map(|e| e.dessins.iter().chain(&e.raquette)) { s.vus[*o] = false; } for x in &self.l.especes { s.os[x.squelette].clear(); } for n in ["balle", "couture", "lueur", "ombre", "repere", "sillage", "grains"] { s.vus[self.o(n)] = false; }
        let c = teinte(v.qui.camp); for o in e.dessins.iter().chain(&e.raquette) { s.vus[*o] = true; s.teintes[*o] = c; } for o in &e.poils { s.couches[*o] = Some(9); } s.retraits[e.tenue] = if v.qui.visiere { 0 } else { e.visiere };
        let m = self.matiere[&e.raquette[0]]; let clair = c.map(|v| v + (1. - v) * 0.55); s.uniformes.retain(|u| u.0 != m); s.uniformes.push((m, [c, [1.; 3], clair, [1.; 3], c].concat()));
        s.os[e.squelette] = e.peau.iter().flat_map(|k| v.corps.articulations[*k]).collect(); for f in &mut s.attributs[..4] { f.change = false; } for (f, n) in s.attributs[..2].iter_mut().zip([&v.corps.places, &v.corps.normales]) { f.geometrie = self.geometries[v.qui.espece]; f.nombres.clone_from(n); f.change = true; }
        for o in &e.raquette { s.matrices[*o] = v.corps.raquette; } for o in [e.souple, e.poils.iter().copied().find(|o| *o == e.souple + 1).unwrap_or(e.souple)] { s.matrices[o] = v.corps.articulations[0]; }
        if let Some(p) = v.balle { let place = poser(p, xyz(v.t * 7., 0., v.t * 3.), UN); for n in ["balle", "couture", "lueur"] { let o = self.o(n); s.vus[o] = true; if n == "lueur" { for k in 0..3 { s.matrices[o][12 + k] = p[k] as f32; } } else { s.matrices[o] = place; } } if fond.is_none() { let o = self.o("ombre"); s.vus[o] = true; s.matrices[o] = poser([p[0], 0.016, p[2]], rot(0, 0.), [1. + p[1] * 0.2; 3]); } }
        let d = vue.loin * (0.82 / aspect).max(1.); let but = add(PLACE, [0., vue.vise, 0.]); let o = add(but, [libm::sin(vue.tour) * libm::cos(vue.monte) * d, libm::sin(vue.monte) * d, libm::cos(vue.tour) * libm::cos(vue.monte) * d]); let o = [o[0], o[1].max(0.12), o[2]];
        (s.vue, s.projection) = regarder(o, but, 32., aspect); s.oeil = o.map(|v| v as f32); s.net = Some((d + 1.5) as f32); (s.ombre, s.reflet) = (true, fond.is_none());
        s.studio = fond.map(|fond| Studio { fond, hemi: Hemi { ciel: teinte("#ffffff").map(|v| v * 1.9), terre: teinte("#b9a6d8").map(|v| v * 1.9) }, soleils: vec![Soleil { couleur: teinte("#fff4e4").map(|v| v * 2.6), vers: unit([-1., 2., 3.]).map(|v| v as f32) }] }); s
    }
    /// une vignette : la tête, de trois quarts, sur la couleur donnée. À dessiner en carré, couleurs brutes
    pub fn vignette(&self, espece: usize, fond: [f32; 3]) -> Etat {
        let v = self.vitrine(espece, 0, false); let e = &self.l.especes[v.qui.espece]; let longue = e.oreilles == Oreilles::Longue; let y = e.os.iter().position(|o| o.role == "tete").map_or(1.3, |k| v.corps.articulations[k][13] as f64) + if longue { 0.12 } else { 0.04 };
        self.montrer(&v, &Vue { tour: -0.2, monte: 0.04, loin: if longue { 2.4 } else { 1.8 }, vise: y }, 1., Some(fond))
    }
}
