//! Ce qui bouge dans un monde : plateformes, roues, étoiles, champignons, moulinets, fleurs-lanternes, bêtes, cloche, papillons. Le reste du décor vient du relevé et ne bouge pas.
use crate::{mondes::*, physique::*}; use libm::{cos, sin}; use std::f64::consts::PI; use vivant::*; use crate::mondes::Sorte;
/// la lumière d'un monde : ciel haut, horizon, soleil, reflet du sol, coin de l'image ; soleil, ciel, brume, nuages, aurore, noir, nuit ; place du soleil ; lueurs, couleurs, flou des lointains
pub struct Air { pub haut: &'static str, pub bas: &'static str, pub sol: &'static str, pub terre: &'static str, pub coin: &'static str, pub force: f64, pub ciel: f64, pub brume: f64, pub nuages: f64, pub aurore: f64, pub noir: bool, pub nuit: f64, pub astre: V, pub eclat: f64, pub sat: f64, pub flou: f64 }
pub const AIRS: [Air; 5] = [
    Air { haut: "#1a78ee", bas: "#bfe9fb", sol: "#ffedc4", terre: "#8fd07a", coin: "#1f2a6b", force: 3.3, ciel: 1.15, brume: 0.9, nuages: 0.5, aurore: 0., noir: false, nuit: 0., astre: V(-0.5, 0.5, -1.), eclat: 0.55, sat: 1.14, flou: 3.2 },
    Air { haut: "#2f5cf0", bas: "#ffbfae", sol: "#ffd9a8", terre: "#c58fd0", coin: "#4a1f7a", force: 3.2, ciel: 1.15, brume: 0.8, nuages: 0.3, aurore: 0., noir: false, nuit: 0., astre: V(0.42, 0.17, -1.), eclat: 0.7, sat: 1.12, flou: 3.2 },
    Air { haut: "#0d2f94", bas: "#8fdcf2", sol: "#ffd9e0", terre: "#8fb0ff", coin: "#101f6b", force: 2.5, ciel: 1.5, brume: 1., nuages: 0.25, aurore: 1., noir: false, nuit: 0., astre: V(-0.7, 0.16, -1.), eclat: 0.75, sat: 1.12, flou: 3.2 },
    Air { haut: "#0f1040", bas: "#1f4f8f", sol: "#8fb7ff", terre: "#3a2f8a", coin: "#0a0830", force: 0.45, ciel: 0.7, brume: 0.5, nuages: 0., aurore: 0., noir: true, nuit: 0., astre: V(0., 1., -1.), eclat: 1.05, sat: 1.15, flou: 5. },
    Air { haut: "#140f62", bas: "#ff6fa6", sol: "#ffcfc0", terre: "#a86fe8", coin: "#1a0a50", force: 2., ciel: 1.75, brume: 0.9, nuages: 0.35, aurore: 0., noir: false, nuit: 0.85, astre: V(0.45, 0.33, -1.), eclat: 0.95, sat: 1.12, flou: 3.2 },
];
struct Lueur { m: Vec<Mat>, h: Vec<Mat>, c: Vec<Mat>, on: f64 } struct Plat { g: N, ballon: Option<N>, halo: Option<N>, corps: N, cadre: Option<N>, lum: Option<Lueur> }
struct Grande { i: usize, x: f64, y: f64, g: N, m: N, mat: Vec<Mat>, mh: Vec<Mat>, v: f64, deja: bool } struct Rebond { m: N, mh: Vec<Mat>, v: f64, d: f64 } struct Moulinet { h: N, ml: Vec<Mat>, gris: R, v: f64, k: f64, on: bool }
pub struct Fleur { pub x: f64, pub y: f64, n: usize, p: Vec<N>, mc: Vec<Mat>, l: N, ml: Vec<Mat>, pub v: f64 }
struct Animal { g: N, c: N, pieds: Vec<N>, res: Option<N>, roule: Option<N>, ailes: Vec<N>, mort: f64, cap: Option<f64> }
struct Facade { f: N, mat: Vec<Mat>, cotes: Vec<N>, o: f64, v: Voile, vu: bool, su: bool }
struct Ballon { n: N, x: f64, y: f64, z: f64, v: f64 } struct Papillon { n: N, a: N, b: N, x: f64, y: f64, z: f64 }
pub struct Decor { pub nom: &'static str, pub racine: N, pub eau: f64, plats: Vec<Plat>, roues: Vec<(N, f64)>, etoiles: N, petites: Vec<(usize, f64)>, grandes: Vec<Grande>, champis: Vec<Rebond>, moulinets: Vec<Moulinet>, pub fleurs: Vec<Fleur>, vents: Vec<(R, Option<N>)>, cloche: N, bat: N, pub sonne: f64, betes: Vec<Animal>, voiles: Vec<Facade>, moulins: Vec<(N, f64)>, ballons: Vec<Ballon>, papillons: Vec<Papillon>, manege: Vec<(N, N, f64)> }
impl Decor {
    /// retrouve dans le relevé tout ce que ce monde anime
    pub fn trouver(m: &Monde, nom: &'static str, c: &Monde2D) -> Decor {
        let n = |s: &str| m.n(&format!("{nom}.{s}")); let q = |s: String| m.cherche(&format!("{nom}.{s}")); let l = |s: &str| m.liste(&format!("{nom}.{s}")); let mats = |s: String| m.mats(&format!("{nom}.{s}")); let plus = &m.lieu(nom).unwrap().plus; let vie = |k: &str, i: usize, a: &str| plus["vie"][k][i][a].as_f64().unwrap_or(0.);
        let plats = c.plates.iter().enumerate().map(|(i, p)| Plat { g: n(&format!("plates.{i}.g")), corps: n(&format!("plates.{i}.m")), ballon: q(format!("plates.{i}.b")), halo: q(format!("plates.{i}.h")), cadre: q(format!("plates.{i}.cadre")), lum: (p.k == Sorte::Lum).then(|| Lueur { m: mats(format!("plates.{i}.mm")), h: mats(format!("plates.{i}.mh")), c: mats(format!("plates.{i}.mc")), on: 0. }) }).collect();
        // une grande roue : ses nacelles se suivent, toutes de la même durée
        let durees: Vec<f64> = c.plates.iter().filter(|p| p.k == Sorte::Roue && p.ph == 0.).map(|p| p.per).collect(); let roues = l("roues").into_iter().zip(durees).collect(); let petites = (0..c.etoiles.len()).filter(|i| c.etoiles[*i].grande.is_none()).map(|i| (i, 1.)).collect();
        let grandes = c.etoiles.iter().enumerate().filter_map(|(i, e)| e.grande.map(|k| (i, e, k))).map(|(i, e, k)| Grande { i, x: e.x, y: e.y, g: n(&format!("grandes.{k}.g")), m: n(&format!("grandes.{k}.m")), mat: mats(format!("grandes.{k}.mat")), mh: mats(format!("grandes.{k}.mh")), v: 1., deja: false }).collect(); let noir = nom == "grotte";
        Decor { nom, racine: m.scenes[m.scene(&format!("{nom}.lieu"))].racine, eau: plus["eau"].as_f64().unwrap_or(-9.), plats, roues, etoiles: n("etoiles"), petites, grandes, cloche: n("cloche"), bat: n("bat"), sonne: 0.,
            champis: (0..c.champis.len()).map(|i| Rebond { m: n(&format!("champis.{i}.m")), mh: if noir { mats(format!("champis.{i}.mh")) } else { vec![] }, v: 0., d: 0. }).collect(), moulinets: (0..c.reps.len()).map(|i| Moulinet { h: n(&format!("reps.{i}.h")), ml: mats(format!("reps.{i}.ml")), gris: m.partage(&format!("{nom}.reps.{i}.gris")), v: 0., k: 1., on: false }).collect(),
            fleurs: c.fleurs.iter().enumerate().map(|(i, f)| Fleur { x: f.0, y: f.1, n: f.2, p: l(&format!("lampes.{i}.P")), mc: mats(format!("lampes.{i}.mc")), l: n(&format!("lampes.{i}.l")), ml: mats(format!("lampes.{i}.ml")), v: 0. }).collect(), vents: (0..c.vents.len()).map(|i| (m.partage(&format!("{nom}.vents.{i}.f")), q(format!("vents.{i}.helice")))).collect(),
            betes: (0..c.betes.len()).map(|i| { let b = |s: &str| format!("betes.{i}.{s}"); Animal { g: n(&b("g")), c: n(&b("c")), pieds: l(&b("pieds")), res: q(b("res")), roule: q(b("roule")), ailes: l(&b("ailes")), mort: 0., cap: None } }).collect(), voiles: c.voiles.iter().enumerate().map(|(i, v)| Facade { f: n(&format!("voiles.{i}.f")), mat: mats(format!("voiles.{i}.mat")), cotes: l(&format!("voiles.{i}.cotes")), o: 1., v: *v, vu: false, su: false }).collect(),
            moulins: l("moulins").into_iter().enumerate().map(|(i, n)| (n, vie("moulins", i, "v"))).collect(), ballons: l("ballons").into_iter().enumerate().map(|(i, n)| Ballon { n, x: vie("ballons", i, "x"), y: vie("ballons", i, "y"), z: vie("ballons", i, "z"), v: vie("ballons", i, "v") }).collect(),
            papillons: (0..).map_while(|i| q(format!("papillons.{i}.g"))).enumerate().map(|(i, g)| Papillon { n: g, a: n(&format!("papillons.{i}.a")), b: n(&format!("papillons.{i}.b")), x: vie("papillons", i, "x"), y: vie("papillons", i, "y"), z: vie("papillons", i, "z") }).collect(), manege: (0..).map_while(|i| q(format!("manege.{i}.n"))).enumerate().map(|(i, n)| (n, m.n(&format!("{nom}.manege.{i}.cab")), vie("roues", i, "r"))).collect() }
    }
    /// au début d'une partie ; `deja` : les grandes étoiles trouvées avant, une par bit
    pub fn remettre(&mut self, deja: u32) { for e in &mut self.petites { e.1 = 1.; } for (k, g) in self.grandes.iter_mut().enumerate() { g.v = 1.; g.deja = deja >> k & 1 == 1; } for r in &mut self.moulinets { r.on = false; r.v = 0.; } for f in &mut self.fleurs { f.v = 0.; } for b in &mut self.betes { b.mort = 0.; } for v in &mut self.voiles { v.su = false; } self.sonne = 0.; }
    pub fn rebond(&mut self, i: usize) { self.champis[i].v = -7.; }
    /// les façades qu'on vient de traverser pour la première fois
    pub fn secrets(&mut self) -> usize { self.voiles.iter_mut().filter(|v| v.vu && !v.su).map(|v| v.su = true).count() }
    /// la lueur des champignons, pour l'éclairage de la grotte
    pub fn elan(&self, i: usize) -> f64 { self.champis[i].d }
    pub fn animer(&mut self, m: &mut Monde, c: &Monde2D, t: f64, dt: f64, j: &Joueur, pris: &[bool], cx: f64) {
        let vite = |v: f64| (dt * v).min(1.); let glisse = |a: &mut f64, but: f64, v: f64| *a += (but - *a) * vite(v);
        /* plateformes */
        for (i, (g, p)) in self.plats.iter_mut().zip(&c.plates).enumerate() {
            let vu = (m[g.g].p.0 - cx).abs() < 34. || (p.x - cx).abs() < 34.; m[g.g].vu = vu; if !vu || p.k == Sorte::Fixe { continue; } let (x, y, la) = pos_plate(p, j.t, &j.lum); m[g.g].p = V(x, y, 0.); let f = i as f64;
            if p.k == Sorte::Roue { m[g.corps].r.2 = sin(j.t * 1.6 + f) * 0.03; } if let (Sorte::Va, Some(b)) = (p.k, g.ballon) { m[b].r.2 = sin(j.t * 1.1 + f) * 0.05; }
            if let Some(l) = &mut g.lum { glisse(&mut l.on, la as i32 as f64, 9.); let on = l.on; m[g.corps].vu = on > 0.02; m[g.corps].e.0 = 0.2 + 0.8 * on; for a in &l.m { m.regler(*a, "opacity", &[on * 0.92]); } let h = on * (0.4 + 0.06 * sin(t * 3. + f)); if let Some(n) = g.halo { m[n].vu = h > 0.; } for a in &l.h { m.regler(*a, "opacity", &[h]); } if let Some(n) = g.cadre { m[n].vu = on < 0.5; } for a in &l.c { m.regler(*a, "opacity", &[0.32 + 0.2 * sin(t * 2. + f)]); } }
        }
        for (n, per) in &self.roues { m[*n].r.2 = 2. * PI * j.t / per; }
        /* étoiles */
        for (k, (i, v)) in self.petites.iter_mut().enumerate() { let e = &c.etoiles[*i]; if (e.x - cx).abs() > 30. { continue; } glisse(v, !pris[*i] as i32 as f64, 16.); let s = v.max(0.0001); let p = V(e.x, e.y + sin(t * 2.4 + e.x * 0.6) * 0.07, 0.); m.maille(self.etoiles).poser(k, &composer(p, qaxe(V(0., 1., 0.), sin(t * 1.8 + e.x * 0.5) * 0.75), V(s, s, s))); }
        for g in &mut self.grandes { glisse(&mut g.v, !pris[g.i] as i32 as f64, 10.); let o = &mut m[g.g]; o.vu = g.v > 0.01; o.taille(g.v); o.p = V(g.x, g.y + 0.15 + sin(t * 1.9) * 0.12, 0.); m[g.m].r.1 = t * 1.3; for a in &g.mat { m.regler(*a, "opacity", &[if g.deja { 0.42 } else { 1. }]); } for a in &g.mh { m.regler(*a, "opacity", &[if g.deja { 0.15 } else { 0.42 + 0.12 * sin(t * 3.) }]); } }
        /* champignons */
        for r in &mut self.champis { r.v += (-r.d * 260. - r.v * 9.) * dt; r.d += r.v * dt; let s = 1. + borne(r.d, -0.5, 0.5); m[r.m].e = V(1. / s.sqrt(), s, 1. / s.sqrt()); for a in &r.mh { m.regler(*a, "opacity", &[0.32 + r.d.abs() * 1.5]); } }
        /* moulinets de reprise */
        for (i, r) in self.moulinets.iter_mut().enumerate() { let on = j.rep > i; if on && !r.on { r.on = true; r.v = 26.; } r.v += (if on { 2.6 } else { 0. } - r.v) * vite(0.9); m[r.h].r.2 += r.v * dt; glisse(&mut r.k, !on as i32 as f64, 6.); m.mettre(r.gris, &[r.k]); for a in &r.ml { m.regler(*a, "opacity", &[(1. - r.k) * 0.35]); } }
        /* fleurs-lanternes */
        for f in &mut self.fleurs { let on = j.lum[f.n].is_some(); glisse(&mut f.v, on as i32 as f64, 5.); for (i, p) in f.p.iter().enumerate() { m[*p].r.0 = 0.25 + f.v * 0.95 + sin(t * 1.5 + i as f64) * 0.03; } for a in &f.mc { m.regler(*a, "diffuse", &melc(teinte("#4a5a8a"), teinte("#fff4c0"), f.v)); } m[f.l].taille(1.6 + f.v * 7.); for a in &f.ml { m.regler(*a, "opacity", &[0.2 + f.v * 0.4 + if on { 0. } else { 0.1 * sin(t * 4.) }]); } }
        for ((r, h), z) in self.vents.iter().zip(&c.vents) { m.mettre(*r, &[souffle(z, j.t)]); if let Some(h) = h { m[*h].r.1 = -t * 14.; } }
        self.sonne = (self.sonne - dt * 0.35).max(0.); m[self.cloche].r.2 = sin(t * 7.) * 0.75 * self.sonne + sin(t * 1.2) * 0.03; m[self.bat].r.2 = sin(t * 7. - 1.) * 0.5 * self.sonne;
        /* bêtes */
        for (i, (g, e)) in self.betes.iter_mut().zip(&c.betes).enumerate() {
            if (e.mx - cx).abs() > 34. { m[g.g].vu = false; continue; } let f = i as f64;
            if j.morts >> i & 1 == 1 { g.mort += dt; let u = (g.mort / 0.12).min(1.); let k = if g.mort > 0.25 { (1. - (g.mort - 0.25) / 0.17).max(0.01) } else { 1. }; let o = &mut m[g.g]; o.vu = g.mort < 0.42; o.e = V((1. + u * 0.45) * k, (1. - u * 0.78) * k, (1. + u * 0.45) * k); continue; }
            let o = pos_bete(e, j.t); let cap = g.cap.unwrap_or(o.s); let cap = cap + (o.s - cap) * vite(9.); g.cap = Some(cap); let b = &mut m[g.g]; b.vu = true; b.taille(1.); b.p = V(o.x, o.y, 0.); b.r.1 = cap * 0.85;
            if !g.pieds.is_empty() { let p = j.t * e.v * 4.4 + f; let q = &mut m[g.c]; q.p.1 = sin(p).abs() * 0.07; q.r.2 = sin(p) * 0.1; for (k, n) in g.pieds.iter().enumerate() { let a = p + k as f64 * PI; m[*n].p.1 = sin(a).max(0.) * 0.13; m[*n].p.2 = 0.1 + cos(a) * 0.1; } }
            else if let Some(r) = g.res { let u = if o.q < 0.3 { 1. - 0.45 * sin(o.q / 0.3 * PI) } else { 1. + 0.3 * sin((o.q - 0.3) / 0.7 * PI) }; m[r].e.1 = u; let k = 0.7 + 0.3 * u; let q = &mut m[g.c]; q.p.1 = (u - 1.) * 0.42; q.e = V(1. / k.sqrt(), k, 1. / k.sqrt()); }
            else if let Some(r) = g.roule { m[r].r.0 += e.v * dt * 2.2; m[g.c].p.1 = sin(j.t * 7.).abs() * 0.04; }
            else { for (k, n) in g.ailes.iter().enumerate() { m[*n].r.2 = if k > 0 { 1. } else { -1. } * sin(t * 55.) * 0.6; } let q = &mut m[g.c]; q.p.1 = sin(t * 3. + f) * 0.04; q.r.0 = 0.12; }
        }
        /* passages cachés : la façade s'efface quand on y entre */
        for v in &mut self.voiles { let z = v.v; v.vu = j.x > z.x - 0.55 && j.x < z.x + z.w + 0.55 && j.y > z.y - 0.6 && j.y < z.y + z.h; glisse(&mut v.o, !v.vu as i32 as f64, 9.); for a in &v.mat { m.regler(*a, "opacity", &[v.o]); } m[v.f].vu = v.o > 0.01; for n in &v.cotes { m[*n].vu = v.o > 0.01; } }
        /* le décor vit : moulins, ballons, papillons, grandes roues du fond */
        for (n, v) in &self.moulins { m[*n].r.2 = -t * v; } for (i, b) in self.ballons.iter().enumerate() { let i = i as f64; m[b.n].p = V(b.x + sin(t * 0.05 * b.v + i) * 14., b.y + sin(t * 0.4 + i) * 0.5, b.z); }
        for (i, b) in self.papillons.iter().enumerate() { let i = i as f64; let u = t * 0.35 + i * 9.; let o = &mut m[b.n]; o.p = V(b.x + sin(u) * 2.6, b.y + 1.7 + sin(u * 2.3) * 0.7, b.z); o.taille(0.6); o.r.1 = if cos(u) > 0. { 0.5 } else { PI - 0.5 }; let f = sin(t * 13. + i); m[b.a].r.1 = f; m[b.b].r.1 = PI - f; }
        self.manege(m, t);
    }
}
impl Decor { /// les grandes roues du fond : quatorze nacelles
    fn manege(&self, m: &mut Monde, t: f64) { for (n, cab, r) in &self.manege { m[*n].r.2 = t * 0.12; let nb = m.maille(*cab).combien(); for i in 0..nb { let a = t * 0.12 + i as f64 / nb as f64 * 2. * PI; m.maille(*cab).poser(i, &composer(V(cos(a) * r, sin(a) * r, 0.2), [0., 0., 0., 1.], V(1., 1., 1.))); } } }
}
