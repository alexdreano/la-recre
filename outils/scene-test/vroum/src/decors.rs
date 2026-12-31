//! Ce qui bouge dans les décors, circuit par circuit : canard, dauphins, baleine, soucoupes, grande roue… Rien ici ne touche à la course.
use crate::piste::Piste; use libm::{atan2, cos, floor, sin}; use std::f64::consts::PI; use vivant::*;
const YXZ: [u8; 3] = *b"YXZ"; const TEINTES: [&str; 6] = ["#ff5f57", "#ffc648", "#35d3b0", "#5fb4ff", "#8560ff", "#ff6fae"];
/// x, y, z du centre, rayon, vitesse
const SOUCOUPES: [[f64; 5]; 5] = [[72., 24., -50., 16., 0.25], [-78., 34., 92., 24., -0.2], [20., 26., 0., 46., 0.16], [-100., 24., -20., 30., -0.22], [120., 30., 30., 34., 0.2]]; const SATELLITES: [V; 4] = [V(30., 26., -80.), V(-130., 40., 60.), V(170., 34., -10.), V(-20., 40., 170.)]; const PLANETES: [f64; 5] = [0.02, 0.012, 0.05, 0.05, 0.06];
enum Vie {
    Prairie { canard: N, voiliers: Vec<N>, ailes: N, ballons: Vec<N> }, Lagon { dauphins: Vec<N>, tortue: N, nageoires: Vec<N>, bateaux: Vec<N>, fumee: N, volcan: V, mouettes: N }, Banquise { baleine: N, gouttes: N },
    Cosmos { anneaux: Vec<Mat>, planetes: Vec<N>, lune: N, soucoupes: Vec<N>, satellites: Vec<N>, cometes: Vec<N> }, Ville { roue: N, nacelles: Vec<N>, ampoules: N, der: i64, train: Vec<N>, rail: Vec<V>, long: f64, dirigeable: N },
}
/// un circuit relevé, prêt à vivre
pub struct Decor { pub scene: usize, soleil: N, vise: N, ciel: N, pub feux: Vec<Vec<Mat>>, nuages: Vec<N>, axes: [V; 3], demi: f64, vie: Vie }
impl Decor {
    /// retrouve les objets du circuit `id` et remet les réglages communs à ses valeurs
    pub fn nouveau(m: &mut Monde, id: &str) -> Result<Decor, String> {
        let plus = m.lieu(id).ok_or_else(|| format!("{id} n'est pas chargé"))?.plus.clone(); let trois = |v: &serde_json::Value| { let f = |k: usize| v[k].as_f64().unwrap_or(0.); V(f(0), f(1), f(2)) }; let az = trois(&plus["astre"]).unit(); let r = m.partage("U.uAstre"); m.mettre(r, &[az.0, az.1, az.2]);
        let nom = |a: &str| format!("{id}.{a}"); let soleil = m.n(&nom("soleil")); let l = m[soleil].lampe.as_ref().unwrap(); let (vise, demi) = (l.vise.ok_or("soleil sans but")?, l.cadre[1]); let ax = V(0., 1., 0.).croix(az).unit(); let n = |a: &str| m.n(&nom(a)); let liste = |a: &str| m.liste(&nom(a));
        let vie = match id {
            "prairie" => Vie::Prairie { canard: n("canard"), voiliers: liste("voiliers"), ailes: n("ailes"), ballons: liste("ballons") },
            "lagon" => Vie::Lagon { dauphins: liste("dauphins"), tortue: n("tortue"), nageoires: liste("nageoires"), bateaux: liste("bateaux"), fumee: n("fumee"), volcan: trois(&plus["volcan"]), mouettes: n("mouettes") },
            "banquise" => Vie::Banquise { baleine: n("baleine"), gouttes: n("gouttes") },
            "cosmos" => Vie::Cosmos { anneaux: liste("anneaux").into_iter().map(|a| m.mat_de(a)).collect(), planetes: liste("planetes"), lune: n("lune"), soucoupes: liste("soucoupes"), satellites: liste("satellites"), cometes: liste("cometes") },
            _ => Vie::Ville { roue: n("roue"), nacelles: liste("nacelles"), ampoules: n("ampoules"), der: -1, train: liste("train"), rail: plus["rail"].as_array().ok_or("train sans rail")?.iter().map(trois).collect(), long: plus["long"].as_f64().unwrap_or(1.), dirigeable: n("dirigeable") },
        };
        Ok(Decor { scene: m.scene(&nom("lieu")), soleil, vise, ciel: n("ciel"), feux: m.liste_mats(&nom("feux")), nuages: liste("nuages"), axes: [ax, az.croix(ax), az], demi, vie })
    }
    pub fn feu(&self, m: &mut Monde, k: usize, c: &str, lueur: &str) { for a in &self.feux[k] { m.regler(*a, "diffuse", &teinte(c)); m.regler(*a, "emissive", &teinte(lueur)); } }
    pub fn eteindre(&self, m: &mut Monde) { for k in 0..self.feux.len() { self.feu(m, k, "#31304a", "#000"); } }
    /// l'ombre suit le joueur, par pas d'un point de sa carte pour ne pas scintiller
    pub fn eclairer(&self, m: &mut Monde, v: V, oeil: V) { let t = 2. * self.demi / 2048.; let [ax, ay, az] = self.axes; let pas = |a: V| libm::round(v.dot(a) / t) * t; let q = ax * pas(ax) + ay * pas(ay) + az * v.dot(az); m[self.vise].p = q; m[self.soleil].p = q + az * 95.; m[self.ciel].p = oeil; }
    pub fn vivre(&mut self, m: &mut Monde, p: &Piste, dt: f64, t: f64) {
        for (i, n) in self.nuages.iter().enumerate() { m[*n].r.1 += dt * (0.0022 + i as f64 * 0.0008); }
        match &mut self.vie {
            Vie::Prairie { canard, voiliers, ailes, ballons } => {
                let c = &mut m[*canard]; c.r.1 += dt * 0.05; c.r.2 = sin(t * 0.9) * 0.035; c.p.1 = -0.25 + sin(t * 1.1) * 0.1; for (i, n) in voiliers.iter().enumerate() { let i = i as f64; let g = &mut m[*n]; g.r.1 += dt * 0.04; g.r.2 = sin(t * 0.8 + i) * 0.05; g.p.1 = 0.1 + sin(t + i) * 0.06; }
                m[*ailes].r.2 -= dt * 0.55; for (i, n) in ballons.iter().enumerate() { let g = &mut m[*n]; g.p.1 += cos(t * 0.35 + i as f64 * 2.) * dt * 0.7; g.r.1 += dt * 0.05; }
            }
            Vie::Lagon { dauphins, tortue, nageoires, bateaux, fumee, volcan, mouettes } => {
                let pont = p.c.pont.unwrap().map(|q| p.pres(q.0, q.1) as f64); for (k, n) in dauphins.iter().enumerate() { let (paire, second) = ((k / 2) as f64, (k % 2) as f64); let u = ((t + paire * 1.7 + second * 0.35) % 5.2) / 1.9; m[*n].vu = u < 1.; if u >= 1. { continue; } let d = if k % 4 < 2 { 1. } else { -1. } * (15. + second * 2.6); let i = pont[0] + (pont[1] - pont[0]) * (0.2 + 0.3 * paire) + p.en((u - 0.5) * 15.); let q = p.place(i, d); let g = &mut m[*n]; g.ordre = YXZ; g.p = V(q.0, -1.6 + sin(u * PI) * 5.6, q.1); g.r = V(-cos(u * PI) * 1.05, p.cap(i), sin(u * PI) * 0.3); }
                { let a = t * 0.045 + 1.1; let g = &mut m[*tortue]; g.p = V(6. + cos(a) * 62., 0.1 + sin(t * 1.2) * 0.14, 226. + sin(a) * 22.); g.r.1 = atan2(-sin(a) * 62., cos(a) * 22.); } for n in nageoires.iter() { let s = if m[*n].p.0 < 0. { -1. } else { 1. }; let g = &mut m[*n]; g.r.2 = s * sin(t * 1.7) * 0.4; g.r.1 = s * cos(t * 1.7) * 0.35; }
                for (i, n) in bateaux.iter().enumerate() { let i = i as f64; let g = &mut m[*n]; g.r.1 += dt * 0.03; g.r.2 = sin(t * 0.8 + i * 2.) * 0.06; g.p.1 = sin(t + i) * 0.1; }
                let g = m.maille(*fumee); let n = g.combien(); for k in 0..n { let i = k as f64; let u = (i / n as f64 + t * 0.035) % 1.; let s = 3. + u * 11. + sin(i * 5.) * 1.2; let r = 2. + u * 5.; g.poser(k, &composer(V(volcan.0 + sin(i * 2.4) * r + u * u * 34., volcan.1 - 8. + u * 68., volcan.2 + cos(i * 2.4) * r - u * u * 12.), euler(V(i, t * 0.1 + i, 0.), *b"XYZ"), V(s, s, s))); }
                let g = m.maille(*mouettes); for k in 0..g.combien() { let (c, i) = (k % 3, k as f64); let a = t * (0.16 + c as f64 * 0.02) + i * 1.9; let r = 24. + i * 3.; g.poser(k, &composer(V([40., -80., 60.][c] + cos(a) * r, 21. + (k % 5) as f64 * 3. + sin(t * 0.5 + i) * 2., [150., -90., -60.][c] + sin(a) * r), euler(V(0., -a, 0.3), YXZ), V(1., 1., 1.))); }
            }
            Vie::Banquise { baleine, gouttes } => {
                let u = (t % 15.) / 15.; let h = doux(0., 0.15, u) * (1. - doux(0.62, 0.8, u)); let (x, z) = (178. - u * 12., -10. - u * 4.); let g = &mut m[*baleine]; g.ordre = YXZ; g.p = V(x, -4.4 + h * 4.1 + sin(t) * 0.1, z); g.r = V(-0.12 * h, 1.9, 0.); let so = u > 0.18 && u < 0.56; m[*gouttes].vu = so;
                if so { let g = m.maille(*gouttes); let n = g.combien(); for k in 0..n { let e = (t * 0.9 + k as f64 / n as f64) % 1.; let a = k as f64 * 2.4; let s = 1.5 - e * 0.9; g.poser(k, &composer(V(x + cos(a) * e * 2.1, 1.9 + sin(e * PI * 0.9) * 4.6, z + sin(a) * e * 2.1), [0., 0., 0., 1.], V(s, s, s))); } }
            }
            Vie::Cosmos { anneaux, planetes, lune, soucoupes, satellites, cometes } => {
                let (a, b) = (teinte("#38f0ff"), teinte("#ff4fc3")); for (k, x) in anneaux.iter().enumerate() { let u = sin(t * 4. - (k + 1) as f64 * 0.75) * 0.5 + 0.5; m.regler(*x, "diffuse", &fois(melc(a, b, u), 0.7 + u * 1.1)); }
                for (n, v) in planetes.iter().zip(PLANETES) { m[*n].r.1 += dt * v; } m[*lune].r.1 += dt * 0.015; for (i, (n, [x, y, z, r, v])) in soucoupes.iter().zip(SOUCOUPES).enumerate() { let i = i as f64; let a = t * v + i * 2.; let g = &mut m[*n]; g.p = V(x + cos(a) * r, y + sin(t * 1.3 + i) * 1.6, z + sin(a) * r); g.r = V(sin(a) * 0.16, t * 1.2, -cos(a) * 0.16); }
                for (i, (n, q)) in satellites.iter().zip(SATELLITES).enumerate() { let i = i as f64; let g = &mut m[*n]; g.p = q + V(sin(t * 0.1 + i) * 12., 0., cos(t * 0.1 + i) * 12.); g.r = V(0.5, t * 0.4 + i, 0.4); }
                for (i, n) in cometes.iter().enumerate() { let i = i as f64; let w = t * 0.055 + i / 3.; let u = w % 1.; let a = i * 2.3 + floor(w) * 1.7; let x = (u - 0.5) * 760.; let g = &mut m[*n]; g.ordre = YXZ; g.p = V(cos(a) * x - sin(a) * 150., 120. - u * 60. + i * 24., sin(a) * x + cos(a) * 150.); g.r = V(0.09, atan2(cos(a), sin(a)), 0.); }
            }
            Vie::Ville { roue, nacelles, ampoules, der, train, rail, long, dirigeable } => {
                let tour = t * 0.12; m[*roue].r.2 = tour; for (k, n) in nacelles.iter().enumerate() { let a = k as f64 / 12. * 2. * PI; let g = &mut m[*n]; g.p = V(cos(a) * 17., sin(a) * 17., 0.); g.r.2 = -tour; }
                // les ampoules courent autour de la jante ; celles des rayons, à l'envers. Sur chaque face : 72 sur la jante, puis 8 cercles de 12
                let e = floor(t * 6.) as i64; if e != *der { *der = e; let c = TEINTES.map(|c| fois(teinte(c), 1.7)); let g = m.maille(*ampoules); for i in 0..g.combien() { let j = (i % 168) as i64; let k = if j < 72 { j + e } else { (j - 72) / 12 + 100 - e }; g.teindre(i, c[k.div_euclid(3).rem_euclid(6) as usize]); } }
                let voie = |u: f64| { let n = rail.len(); let w = u.rem_euclid(1.) * n as f64; let i = w as usize % n; rail[i].vers(rail[(i + 1) % n], w - floor(w)) }; for (k, n) in train.iter().enumerate() { let u = (t * 15. - k as f64 * 8.3) / *long; let (a, b) = (voie(u), voie(u + 0.004)); let g = &mut m[*n]; g.p = a; g.q = Some(regarder(b, a, V(0., 1., 0.))); }
                let a = t * 0.035 + 3.6; let g = &mut m[*dirigeable]; g.p = V(cos(a) * 120., 66. + sin(t * 0.4) * 2., sin(a) * 120.); g.r.1 = -a - PI / 2.; g.r.2 = sin(t * 0.5) * 0.03;
            }
        }
    }
}
