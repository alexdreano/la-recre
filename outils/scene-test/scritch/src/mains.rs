//! Du doigt à la table : ce qu'on touche, ce qu'on attrape, et l'outil qui suit le trait.
use crate::*;
/// le geste du clavier : aucun doigt ne porte ce numéro
pub(crate) const CLAVIER: i32 = -8;
/// ce qu'il y a sous le doigt
#[derive(Clone, Copy, Debug)] pub(crate) enum Sous { Objet(usize), Godet(usize), Taille(usize), Bocal, Place, Rien }
#[derive(Clone, Copy)] struct Appui { id: i32, h: Option<Sous>, nx: f64, ny: f64, bouge: bool }
#[derive(Default)] pub(crate) struct Doigts { pub nx: f64, pub ny: f64, pub la: bool, doigt: bool, pub sol: Sol3, pub local: Option<[f64; 2]>, sur: bool, prises: Vec<i32>, geste: Option<Appui>, stylet: Option<f64>, survol: Option<Sous>, /// flèches tenues
    pub touches: u32, clav: [f64; 4], clav_la: bool }
type Sol3 = V3; #[derive(Clone, Copy)] pub(crate) struct V3(pub V); impl Default for V3 { fn default() -> V3 { V3(V(0., 0., 0.)) } } impl std::ops::Deref for V3 { type Target = V; fn deref(&self) -> &V { &self.0 } }
/// la main qui tient l'outil : sa place, son balancement
#[derive(Default)] pub(crate) struct Tenue { p: V3, pen: [f64; 4], pub outil: Option<usize>, pointe: bool }
impl Partie {
    /// un point de la feuille sous le regard, et s'il est dessus
    fn sur_feuille(&self, nx: f64, ny: f64) -> Option<([f64; 2], bool)> {
        let sol = self.ph.sol; let i = inverse(&sol.place()); let c = &self.at.cam; let o = point(&i, c.p); let d = point(&i, c.p + c.rayon(nx, ny)) - o; let mut y = sol.ep; let mut p = o; for _ in 0..if sol.galet { 6 } else { 1 } { let t = (y - o.1) / d.1; if !t.is_finite() || t < 0. { return None; } p = o + d * t; if sol.galet { y += (sol.surface(p.0, p.2) - y) * 0.8; } }
        let [l, h] = self.dims; Some(([p.0, -p.2], if sol.galet { supports::bombe(p.0, p.2, l, h) > 0.02 } else { p.0.abs() < l / 2. && p.2.abs() < h / 2. }))
    }
    fn viser(&mut self, nx: f64, ny: f64, doigt: bool) { let sol = sur(&self.at.cam, nx, ny, 0.); let l = self.sur_feuille(nx, ny); let d = &mut self.doigts; (d.nx, d.ny, d.doigt, d.la, d.sol) = (nx, ny, doigt, true, V3(sol)); d.local = l.map(|l| l.0); d.sur = l.is_some_and(|l| l.1); }
    fn sous(&mut self, large: f64) -> Option<Sous> {
        let main = self.ph.main; for i in 0..12 { let n = self.ph.objets[i].n; self.m.placer(n); self.m.tout_placer(n); } let l: Vec<N> = self.o.touche.iter().filter(|t| Some(t.1) != main).map(|t| t.0).collect(); let c = &self.at.cam; if let Some(t) = self.m.rayon(c.p, c.rayon(self.doigts.nx, self.doigts.ny), &l, 1e4) { return self.o.touche.iter().find(|q| q.0 == t.n).map(|q| Sous::Objet(q.1)); }
        if self.doigts.sur { return None; } if let Some(p) = self.sous_palette() { return Some(p); } let sol = *self.doigts.sol; let mut mieux = large / self.ppu; let mut r = None; for (i, o) in self.ph.objets.iter().enumerate() { if Some(i) == main { continue; } let x = qtourne(o.rot, V(1., 0., 0.)); let x = V(x.0, 0., x.2); let l = (o.f.dim[0] / 2. - 0.1).max(0.); let d = V(sol.0 - o.pos.0, 0., sol.2 - o.pos.2); let u = borne(d.dot(x), -l, l); let e = (d - x * u).long() - o.f.dim[2] / 2.; if e < mieux { mieux = e; r = Some(Sous::Objet(i)); } } r
    }
    fn sous_palette(&self) -> Option<Sous> {
        let (c, d) = (&self.at.cam, &self.doigts); let q = (sur(c, d.nx, d.ny, 0.25) - self.pal_p) * (1. / self.pal_k); let p = self.palette(); if q.0.abs() < p.l() / 2. + 0.08 && q.2.abs() < p.h() / 2. + 0.08 { let mut m = (9., Sous::Rien); for i in 0..15 { let ([x, z], s) = if i < 12 { (p.godet(i), Sous::Godet(i)) } else { (p.taille(i - 12), Sous::Taille(i - 12)) }; let e = hypot(x - q.0, z - q.2); if e < m.0 { m = (e, s); } } return Some(if m.0 < 0.56 { m.1 } else { Sous::Rien }); }
        let b = self.boc_p; let q = sur(c, d.nx, d.ny, 0.5); if hypot(q.0 - b.0, q.2 - b.2) < 0.64 * self.boc_k + 4. / self.ppu { return Some(Sous::Bocal); } let h = self.ph.objets[self.ph.main?].hp; let (a, b) = if self.debout { (2.4, 0.75) } else { (0.75, 2.4) }; (hypot((d.sol.0.0 - h.0) * a, (d.sol.0.2 - h.2) * b) < 0.72).then_some(Sous::Place)
    }
    fn tracer(&mut self, id: i32, [x, y]: [f64; 2], t: f64, p: Option<f64>) -> bool {
        if self.occupe() { return false; } if self.m[self.o.yeux].vu { for i in 0..2 { let (a, b) = (self.de.entre(-3., 3.), self.de.entre(-3., 3.)); let y = &mut self.o.yg[i]; y.vx += a; y.vz += b; } }
        let i = inverse(&self.ph.sol.place()); for k in 0..12 { let o = &self.ph.objets[k]; if self.ph.main == Some(k) || o.vole() || !o.solide() || self.ph.prise.is_some_and(|p| p.o == k) { continue; } let q = point(&i, o.pos); if q.0.abs() < self.dims[0] / 2. && q.2.abs() < self.dims[1] / 2. { let d = self.de.un() * 0.1; self.ph.rentre(k, d); } } // les objets s'écartent d'un bond
        if !autour!(self, |a| self.tr.debut(a, id, self.outil, self.coul, self.taille, x, y, t, p)) { return false; } self.a_sauver = 0.; match self.outil { Outil::Tampon => { self.faits.dire("tampon", &[]); self.presse = 1.; let p = self.ph.sol.monde(x, y, 0.); self.ph.toquer(&mut self.de, p, 0.25); } Outil::Pinceau | Outil::Aquarelle => self.faits.dire("touffe", &[]), Outil::Craie => self.choc("craie", 6., 0.35, 0.), Outil::Feutre => self.choc("bois", -3., 0.12, 0.), _ => self.choc("bois", 9., 0.12, 0.) } self.dernier = self.t; true
    }
    /// un doigt se pose. `nx`, `ny` : de −1 à 1 vers la droite et le haut ; `genre` : 0 souris, 1 doigt, 2 stylet ; `t` : en millisecondes ; `p` : pression d'un stylet
    pub fn appuyer(&mut self, id: i32, nx: f64, ny: f64, genre: u8, t: f64, p: Option<f64>) {
        if self.ecran != Ecran::Jeu || self.spect.is_some() { return; } if genre == 2 { self.doigts.stylet = Some(t); } if genre == 1 && self.doigts.stylet.is_some_and(|s| t - s < 4000.) { return; } self.viser(nx, ny, genre == 1); self.actif = 0.; self.cam2.sommeil = 0.; self.survoler(None); self.bulle = 0.; if self.doigts.geste.is_some() { return; }
        let h = if self.doigts.sur { if self.tr.gestes.is_empty() { self.sous(0.) } else { None } } else { self.sous(if genre == 0 { 8. } else { 20. }) }; if self.doigts.sur && !matches!(h, Some(Sous::Objet(_))) { if let Some(l) = self.doigts.local { if self.tracer(id, l, t, p) { self.doigts.prises.push(id); } } return; } self.doigts.geste = Some(Appui { id, h, nx, ny, bouge: false });
    }
    pub fn glisser(&mut self, id: i32, nx: f64, ny: f64, genre: u8, t: f64, p: Option<f64>) {
        if self.ecran != Ecran::Jeu || self.spect.is_some() { return; } self.actif = 0.;
        if self.doigts.prises.contains(&id) { if let Some(([x, y], _)) = self.sur_feuille(nx, ny) { let [l, h] = self.dims; self.tr.bouge(id, borne(x, -l, l), borne(y, -h, h), t, p); } if self.doigts.prises[0] == id { self.viser(nx, ny, genre == 1); } if genre == 2 { self.doigts.stylet = Some(t); } return; }
        let Some(mut g) = self.doigts.geste else { if genre != 1 { self.viser(nx, ny, false); let h = self.sous(6.); let h = if self.doigts.sur && !matches!(h, Some(Sous::Objet(_))) { None } else { h }; self.survoler(h); } return }; if g.id != id { return; } self.viser(nx, ny, genre == 1);
        if !g.bouge && hypot((nx - g.nx) * self.fen[0] / 2., (ny - g.ny) * self.fen[1] / 2.) > if genre == 0 { 5. } else { 10. } { g.bouge = true; self.doigts.geste = Some(g); if let Some(Sous::Objet(o)) = g.h { let b = *self.doigts.sol; if self.ph.saisir(o, b, &mut self.faits) && o == CAMELEON { self.cam2.peur = 1.; self.faits.dire("glisse", &[300., 560., 0.2, 0.12]); } } }
        if self.ph.prise.is_some() { let b = sur(&self.at.cam, nx, ny, 0.9); if let Some(p) = &mut self.ph.prise { p.but = b; } } else if g.bouge && g.h.is_none() && self.doigts.sur { self.doigts.geste = None; if let Some(l) = self.doigts.local { if self.tracer(id, l, t, p) { self.doigts.prises.push(id); } } } // parti d'à côté, le trait commence au bord
    }
    pub fn lever(&mut self, id: i32, annule: bool) {
        if let Some(i) = self.doigts.prises.iter().position(|p| *p == id) { self.doigts.prises.remove(i); if let Some(g) = autour!(self, |a| self.tr.fin(a, id, annule)) { self.apres_trait(g); } return; } let Some(g) = self.doigts.geste.filter(|g| g.id == id) else { return }; self.doigts.geste = None;
        if self.ph.prise.is_some() { if let Some((o, v)) = self.ph.lacher(&mut self.de, &mut self.faits) { if self.doigts.sur && v < 2.5 && o < 10 { self.prendre(OUTILS[o], false); } else if o == CAMELEON { self.cam2.peur = 1.; } } return; } if !annule && !g.bouge && self.ecran == Ecran::Jeu { self.toucher(g.h); }
    }
    pub fn sortir(&mut self) { self.doigts.la = false; self.survoler(None); }
    fn survoler(&mut self, h: Option<Sous>) { for (i, o) in self.ph.objets.iter_mut().enumerate() { o.vu = matches!(h, Some(Sous::Objet(k)) if k == i); } self.doigts.survol = h; }
    pub(crate) fn curseur(&self) -> f64 { if self.ecran != Ecran::Jeu || self.spect.is_some() { return 0.; } match self.doigts.survol { Some(Sous::Rien) => 0., Some(_) => 1., None if self.doigts.la && self.doigts.sur => if self.outil == Outil::Doigt { 2. } else { 3. }, None => 0. } }
    fn toucher(&mut self, h: Option<Sous>) {
        match h { None => { let p = *self.doigts.sol; self.choc("bois", -9., 0.8, p.0 / 9.); self.jet(V(p.0, 0.05, p.2), 9, Jet { c: &["#f3d8b0"], t: 0.2, v: 2.4, haut: 1.2, ..Default::default() }); self.ph.toquer(&mut self.de, p, 1.); if (self.ph.cameleon().pos - p).long() < 3. { self.cam2.peur = 1.; } } Some(Sous::Godet(i)) => self.colorier(i, false), Some(Sous::Taille(i)) => self.epaisseur(i), Some(Sous::Bocal) => self.rincer(), Some(Sous::Place) => self.prendre(self.outil, false), Some(Sous::Rien) => self.choc("bois", 0., 0.3, 0.), Some(Sous::Objet(TAILLE)) => self.tailler(), Some(Sous::Objet(CAMELEON)) => self.caresser(), Some(Sous::Objet(i)) => self.prendre(OUTILS[i], false) }
    }
    fn caresser(&mut self) { let t = self.t; self.poke.retain(|x| t - x < 2.2); self.poke.push(t); if self.poke.len() >= 4 { self.poke.clear(); self.cam2.cache = 5.; self.cam2.colorer("#a8683c", true); self.faits.dire("glisse", &[500., 200., 0.3, 0.12]); self.bulle = 0.; return; } self.cam2.joie = 1.; self.cam2.bondir(3.5); self.faits.dire("ronron", &[]); self.marimba(self.poke.len() as f64 + 2., 0.16, 0.); self.ph.pousser(&mut self.de, CAMELEON, V(0., 3., 0.), 0.); self.proposer(Mot::Idee, 6.5); }
    /// la touche I : il propose, et sourit
    pub fn demander(&mut self) { if self.ecran == Ecran::Jeu && self.spect.is_none() { self.cam2.joie = 1.; self.proposer(Mot::Idee, 6.5); } }
    pub(crate) fn apres_trait(&mut self, g: Geste) {
        self.a_sauver = 1.3; self.brouillon = true; self.dernier = self.t; let t = self.t;
        if self.sup().galet && g.fini() && !matches!(g.o, Outil::Paillettes | Outil::Gomme) { self.points.retain(|p| t - p[2] < 3.5); self.points.push([g.x, g.y, t]); if let [.., a, b] = self.points[..] { let d = hypot(a[0] - b[0], a[1] - b[1]); if d > 0.7 && d < 3.6 && (a[1] - b[1]).abs() < 0.8 { self.points.clear(); self.reveiller([a[0], a[1]], [b[0], b[1]]); } } }
        if g.o == Outil::Paillettes && g.longueur > 1.5 && self.de.un() < 0.5 { let p = self.ph.sol.monde(g.x, g.y, 0.1); if self.de.un() < 0.5 { if self.cam2.tirer(p) { self.gobe = Some((p, g.coul)); } } else { self.apres(0.5, |p| { p.faits.dire("eternue", &[]); p.apres(0.33, |p| { p.cam2.bondir(-5.); let q = p.ph.cameleon().pos + V(-0.2, 0.7, 0.4); p.jet(q, 26, Jet { c: &vives(), t: 0.09, genre: 2, v: 3., haut: 3.5, d: 1.1, ..Default::default() }); }); }); } }
    }
    pub(crate) fn finir_tout(&mut self) { for id in self.tr.gestes.iter().map(|g| g.id).collect::<Vec<_>>() { autour!(self, |a| self.tr.fin(a, id, false)); } self.doigts.prises.clear(); if self.ph.prise.is_some() { self.ph.lacher(&mut self.de, &mut self.faits); } self.doigts.geste = None; }
    /* ── Clavier : les flèches promènent l'outil, Espace appuie ── */
    pub fn appui(&mut self, oui: bool) { if self.ecran != Ecran::Jeu || self.spect.is_some() { return; } self.actif = 0.; if oui { self.doigts.clav_la = true; let [x, y, ..] = self.doigts.clav; let t = self.t * 1000.; self.tracer(CLAVIER, [x, y], t, None); } else if let Some(g) = autour!(self, |a| self.tr.fin(a, CLAVIER, false)) { self.apres_trait(g); } }
    pub(crate) fn clavier(&mut self, dt: f64) {
        let k = self.doigts.touches; if k & 15 != 0 { self.doigts.clav_la = true; } if !self.doigts.clav_la { return; } let f = |b: u32| (k & b != 0) as u8 as f64; let (dx, dy) = (f(2) - f(1), f(4) - f(8)); let n = hypot(dx, dy).max(1.); let q = 1. - exp(-dt * 7.); let [l, h] = self.dims; let [mut x, mut y, mut vx, mut vy] = self.doigts.clav; vx += (dx / n * 5.4 - vx) * q; vy += (dy / n * 5.4 - vy) * q; x = borne(x + vx * dt, -l / 2. + 0.05, l / 2. - 0.05); y = borne(y + vy * dt, -h / 2. + 0.05, h / 2. - 0.05); self.doigts.clav = [x, y, vx, vy];
        let g = self.tr.geste(CLAVIER).is_some(); if g { self.tr.bouge(CLAVIER, x, y, self.t * 1000., None); } if g || dx != 0. || dy != 0. { let s = self.ph.sol.monde(x, y, 0.); let d = &mut self.doigts; (d.la, d.doigt, d.sur, d.local, d.sol) = (true, false, true, Some([x, y]), V3(s)); self.actif = 0.; }
    }
    /// l'outil suit le trait, penche avec la vitesse, trempe dans la couleur
    pub(crate) fn tenir(&mut self, dt: f64) {
        self.presse = (self.presse - dt * 5.).max(0.); let Some(i) = self.ph.main else { return }; let t = self.t; let sol = self.ph.sol; let o = &self.ph.objets[i]; if o.vole() { return; } let f = o.f; let g = self.tr.gestes.last().map(|g| [g.rx, g.ry]).or(self.demo.as_ref().and_then(|d| d.place)); let dess = g.is_some(); let vrai = self.tr.gestes.iter().any(|g| g.id != DEMO); let mut qb = f.tenue; let rap; let mut pointe = true; let mut but;
        if let Some(w) = &mut self.trempe { w.t += dt / w.d; let k = w.t; but = w.p; but.1 += 0.55 * (1. - sin(k.min(1.) * PI)); if w.tourne == 1 { but.0 += cos(k * 25.) * 0.14; but.2 += sin(k * 25.) * 0.14; } if w.tourne == 2 { qb = qmul(q(0., PI, 0.), q(k * 14., 0., 0.)); } rap = 26.; if k >= 1. || dess { self.trempe = None; } }
        else if let Some([x, y]) = g { but = sol.monde(x, y, if f.vole > 0. { f.vole } else if i == 6 { 0.5 * (1. - self.presse) * if vrai { 0.5 } else { 1. } } else { 0. }); if i == 7 || i == 5 { but.1 += sin(t * 34.) * 0.07; } rap = 60.; }
        else if self.ecran == Ecran::Jeu && self.doigts.la && !self.doigts.doigt { but = match self.doigts.local { Some([x, y]) if self.doigts.sur => sol.monde(x, y, f.vole + if i == 6 { 0.3 } else { 0.16 }), _ => sur(&self.at.cam, self.doigts.nx, self.doigts.ny, 0.8) }; rap = 34.; }
        else { but = o.hp; but.1 += 0.5 + sin(t * 2.4) * 0.06; qb = qmul(o.hr, q(sin(t * 1.7) * 0.12, 0., 0.1)); rap = 11.; pointe = false; }
        let d = qtourne(o.rot, f.pointe); let h = &mut self.main; if h.outil != Some(i) { h.outil = Some(i); h.p = V3(if pointe { o.pos + d } else { o.pos }); h.pointe = pointe; } if h.pointe != pointe { h.p = V3(if pointe { h.p.0 + d } else { h.p.0 - d }); h.pointe = pointe; }
        let av = h.p.0; h.p = V3(vmel(av, but, 1. - exp(-dt * rap))); let v = (h.p.0 - av) * (1. / dt); let (vx, vz) = (borne(v.0, -30., 30.), borne(v.2, -30., 30.)); let [px, pz, wx, wz] = &mut h.pen; *wx += ((vx * 0.011 - *px) * 150. - *wx * 17.) * dt; *wz += ((vz * 0.011 - *pz) * 150. - *wz * 17.) * dt; *px += *wx * dt; *pz += *wz * dt; if pointe { qb = qmul(q(*pz, 0., -*px), qb); } if self.tour > 0. { self.tour = (self.tour - dt * 2.5).max(0.); if i == 6 { qb = qmul(qb, q(self.tour * 6.283, 0., 0.)); } }
        let ici = h.p.0; let o = &mut self.ph.objets[i]; o.rot = qentre(o.rot, qb, 1. - exp(-dt * if dess { 24. } else { 13. })); o.pos = if pointe { ici - qtourne(o.rot, f.pointe) } else { ici };
        if i == 3 || i == 4 { let l = qtourne(qinv(o.rot), V(vx, 0., vz)); let k = if dess { 0.05 } else { 0.012 }; let n = &mut self.m[self.o.poils[i - 3]]; let a = (dt * 16.).min(1.); n.r.2 += (borne(-l.1 * k, -0.6, 0.6) - n.r.2) * a; n.r.1 += (borne(l.2 * k, -0.6, 0.6) - n.r.1) * a; } self.m[self.o.eponge].e.1 = if i == 9 && dess { 0.72 } else { 1. };
    }
    /// où se voit un point de la feuille, de −1 à 1
    pub(crate) fn ecran_de(&self, x: f64, y: f64) -> [f64; 2] { let v = self.at.cam.projeter(self.ph.sol.monde(x, y, 0.)); [v.0, v.1] }
}
