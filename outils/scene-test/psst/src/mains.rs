//! Attraper, poser, tourner, glisser. La souris, le doigt et le clavier font exactement les mêmes gestes, envoyés aux règles.
use crate::{base::*, regles::*, *};
use libm::{atan2, hypot, sin};

/// ce que dit la main de démonstration : le geste, depuis quand
#[derive(Clone, Debug)] pub struct Demo { pub coup: Coup, pub t: f64 }
pub struct Mains { anneau: N, ronds: Vec<N>, pub survol: Option<Id>, pub doigt: bool, pub actif: bool, t: f64, /// un objet mis en lumière par un indice, et où il va
    pub conseil: Option<(Id, Option<Id>)>, /// 0 rien, 1 ouverte, 2 fermée
    pub curseur: u8 }
impl Mains { pub fn nouvelles(m: &Monde) -> Mains { Mains { anneau: m.n("anneau"), ronds: m.liste("ronds"), survol: None, doigt: false, actif: false, t: 0., conseil: None, curseur: 0 } } }

impl Partie {
    /* ── Où sont les choses ── */
    fn centre(&mut self, i: usize) -> V { let p = &self.c.prises[i]; let (o, y) = (p.o, p.cy.unwrap_or(p.r * 0.6)); self.c.lieu(o) + v(0., y, 0.) }
    pub fn dispo(&self, i: usize) -> bool { let p = &self.c.prises[i]; self.c.m[p.o].vu && self.v.as_ref().is_some_and(|e| e.si(&self.c, p.id)) }
    pub fn a_l_ecran(&mut self, i: usize) -> (f64, f64) { let p = self.centre(i); self.c.g.ecran(p) }
    /// ce que vise le pointeur : l'objet sous le doigt, sinon le plus proche à quelques pixels
    pub fn viser(&mut self, x: f64, y: f64) -> Option<usize> {
        let l: Vec<usize> = (0..self.c.prises.len()).filter(|i| self.dispo(*i)).collect(); let mut o = vec![]; for i in &l { let n = self.c.prises[*i].o; self.c.m.placer(n); self.c.m.tout_placer(n); o.extend(self.c.m.descendants(n)); }
        o.retain(|n| self.c.m[*n].vu && self.c.m[*n].maille.as_ref().is_some_and(|g| matches!(g.sorte, Sorte::Maille | Sorte::Lot))); let d = self.c.g.rayon(x, y); let de = self.c.g.cam.p;
        if let Some(h) = self.c.m.rayon(de, d, &o, 1e9) { let mut n = Some(h.n); while let Some(k) = n { if let Some(i) = self.c.prises.iter().position(|p| p.o == k) { return Some(i); } n = self.c.m[k].parent; } }
        let mut m = if self.c.g.tactile { 46. } else { 26. }; let mut b = None; for i in l { let e = self.a_l_ecran(i); let d = hypot(e.0 - x, e.1 - y); if d < m { m = d; b = Some(i); } } b
    }
    pub fn cibles(&self, i: usize) -> Vec<Cible> { self.v.as_ref().map_or(vec![], |e| e.cibles(&self.c, self.c.prises[i].id)) }
    /// la cible assez proche pour y poser l'objet : sur la table, ou à l'écran
    fn proche(&self, i: usize) -> Option<Cible> {
        let g = &self.c.g; let q = self.c.m[self.c.prises[i].o].p; let f = g.ecran(q); let pt = self.c.pointe; let mut m = 1.; let mut b = None;
        for c in self.cibles(i) { let e = g.ecran(c.p); let l = (g.ecran(c.p + v(c.r, 0., 0.)).0 - e.0).abs(); let d3 = hypot(c.p.0 - q.0, c.p.2 - q.2) / c.r; let d2 = hypot(e.0 - f.0, e.1 - f.1).min(hypot(e.0 - pt.x, e.1 - pt.y) * if self.c.clavier { 9. } else { 1. }) / l; let d = d3.min(d2); if d < m { m = d; b = Some(c); } } b
    }
    pub fn chez(&self, i: usize) -> V { let p = &self.c.prises[i]; self.v.as_ref().and_then(|e| e.chez(&self.c, p.id)).or(p.libre).unwrap_or(p.maison) }
    fn angle(&mut self, i: usize, x: f64, y: f64) -> f64 { let e = self.a_l_ecran(i); atan2(y - e.1, x - e.0) }

    /* ── Prendre et lâcher ── */
    fn prendre(&mut self, i: usize, x: f64, y: f64) {
        if self.c.tenu.is_some() { self.lacher(false); } self.c.tenu = Some(i); let o = self.c.m[self.c.prises[i].o].p; let (q, g0) = (self.c.g.sur(x, y, o.1), self.c.g.sur(x, y, 0.4)); let mode = self.c.prises[i].mode; let a0 = if mode == Mode::Tourne { self.angle(i, x, y) } else { 0. }; let n0 = if mode == Mode::Glisse { self.borne(i).0 as f64 } else { 0. };
        let p = &mut self.c.prises[i]; p.tient = 0.; p.depart = (x, y); p.bouge = false; p.yp = None; p.bute = false; p.vit = 0.; p.ecart = if matches!(mode, Mode::Pose | Mode::Mene) { (borne(o.0 - q.0, -0.5, 0.5), borne(o.2 - q.2, -0.5, 0.5)) } else { (0., 0.) }; p.a0 = a0; p.g0 = g0; p.n0 = n0;
    }
    fn borne(&self, i: usize) -> (i32, i32, i32) { self.v.as_ref().map_or((0, 0, 0), |e| e.borne(&self.c, self.c.prises[i].id)) }
    fn faire(&mut self, c: Coup) -> Option<Fait> { self.remuer(); self.jouer(c) }
    /// une énigme demande de ne toucher à rien : tout geste compte
    fn remuer(&mut self) { if self.v.is_some() && matches!(self.c.e, Etat::Patience(_)) && matches!(self.c.phase, Phase::Jeu | Phase::Entree) { self.jouer(touche(mot("rien"))); } }
    pub fn lacher(&mut self, annule: bool) {
        let Some(i) = self.c.tenu.take() else { return }; let p = self.c.prises[i].clone(); let q = self.c.m[p.o].p; let etait = p.au_clavier; self.c.prises[i].au_clavier = false;
        if p.mode == Mode::Touche || (!p.bouge && !etait && p.tape.is_some()) { if !annule && !p.bouge { self.faire(p.tape.unwrap_or(touche(p.id))); } return; }
        match p.mode { Mode::Tourne => { if !p.bouge && !annule && !etait { self.faire(tourne(p.id, 1)); } return; } Mode::Glisse => { self.c.prises[i].g = None; self.c.son("pose"); return; } Mode::Mene => { let sur = self.v.as_ref().is_some_and(|e| e.sur_plaque(q)); self.c.prises[i].libre = if sur { None } else { Some(v(q.0, 0., q.2)) }; self.c.son("pose"); return; } _ => {} }
        if !p.bouge && !etait { return; } if annule { self.c.son("pose"); return; } let c = if etait { p.vise } else { self.proche(i) }; let table = mot("table");
        if let Some(c) = c.filter(|c| c.k != table) { let e = self.faire(pose(p.id, c.k)); match e { None => { self.c.prises[i].libre = p.libre; self.c.prises[i].refus = 0.5; self.c.son("pose"); } Some(e) if e.non() => { self.c.prises[i].libre = p.libre; self.c.prises[i].refus = 0.5; } Some(e) if e.e != "rien" => { let garde = self.v.as_ref().is_some_and(|v| v.garde(p.id)); self.c.prises[i].libre = if garde { p.libre } else { None }; } _ => {} } return; }
        if etait { self.c.prises[i].libre = None; self.faire(pose(p.id, table)); return; } let z = self.c.cadre.zone; let mut q = v(borne(q.0, -z[0], z[0]), 0., borne(q.2, z[1], z[2]));
        // posé librement : on évite les autres
        let mut autres: Vec<Rond> = (0..self.c.prises.len()).filter(|k| *k != i && self.dispo(*k) && self.c.prises[*k].mode == Mode::Pose).map(|k| { let o = &self.c.prises[k]; let w = self.c.m[o.o].p; (w.0, w.2, o.pied.unwrap_or(o.r)) }).collect(); autres.extend(&self.c.cadre.obstacles); let large = p.pied.unwrap_or(p.r) * 0.9;
        for _ in 0..6 { for o in &autres { let d = hypot(q.0 - o.0, q.2 - o.1); let d = if d == 0. { 0.01 } else { d }; let m = large + o.2 * 0.9; if d < m { q.0 += (q.0 - o.0) / d * (m - d); q.2 += (q.2 - o.1) / d * (m - d); } } q.0 = borne(q.0, -z[0], z[0]); q.2 = borne(q.2, z[1], z[2]); }
        let e = self.faire(pose(p.id, table)); let fixe = self.v.as_ref().is_some_and(|v| v.fixe(p.id)); if let Some(p) = self.c.prises.get_mut(i) { p.libre = if fixe { None } else { Some(q) }; } if e.is_none() { self.c.son("pose"); }
    }

    /* ── La souris et le doigt, en pixels de la page ── */
    fn sentir(&mut self, x: f64, y: f64) { self.c.pointe = Pointeur { x, y, la: true }; }
    pub fn appuyer(&mut self, x: f64, y: f64) {
        if !self.m.actif || self.m.doigt { return; } self.sentir(x, y); self.c.clavier = false; self.m.doigt = true; if let Some(e) = &mut self.v { if e.saisir(&mut self.c, x, y) { self.suivre(); return; } }
        match self.viser(x, y) { Some(i) => { self.prendre(i, x, y); self.c.foyer = Some(self.c.prises[i].id); self.c.prises[i].presse = 1.; self.c.son("prend"); self.remuer(); } None => { self.remuer(); self.secret(x, y); } }
    }
    /// `dx`, `dy` : le chemin de la souris ; `survole` : une souris sans bouton, posée sur l'image
    pub fn glisser(&mut self, x: f64, y: f64, dx: f64, dy: f64, survole: bool) {
        if !self.m.actif { return; } self.sentir(x, y); if let Some(e) = &mut self.v { e.souris_bouge(&mut self.c, dx, dy); if self.m.doigt && self.c.tenu.is_none() { e.trainer(&mut self.c, x, y); } } self.suivre();
        match self.c.tenu { Some(i) if !self.c.prises[i].au_clavier => self.mouvoir(i, x, y), _ if !self.m.doigt && survole => { let s = self.viser(x, y); self.m.survol = s.map(|i| self.c.prises[i].id); self.m.curseur = s.is_some() as u8; } _ => {} }
    }
    /// `reste` : une souris reste là, un doigt s'en va
    pub fn relever(&mut self, annule: bool, reste: bool) { if !self.m.doigt { return; } self.m.doigt = false; if let Some(e) = &mut self.v { e.relacher(&mut self.c); } self.suivre(); if self.c.tenu.is_some_and(|i| !self.c.prises[i].au_clavier) { self.lacher(annule); } self.m.curseur = 0; if !reste { self.c.pointe.la = false; } }
    /// un objet sort de la page : le doigt le tient déjà
    pub fn sortir(&mut self, id: Id, x: f64, y: f64) { let Some(i) = self.c.rang(id) else { return }; self.sentir(x, y); self.m.doigt = true; self.prendre(i, x, y); let q = self.c.g.sur(x, y, 0.8); let p = &mut self.c.prises[i]; p.bouge = true; p.ecart = (0., 0.); let o = p.o; self.c.m[o].p = q; self.c.clavier = false; self.c.foyer = Some(id); self.c.son("prend"); }
    fn mouvoir(&mut self, i: usize, x: f64, y: f64) {
        let p = &mut self.c.prises[i]; if !p.bouge && hypot(x - p.depart.0, y - p.depart.1) > if self.c.g.tactile { 9. } else { 5. } { p.bouge = true; self.m.curseur = 2; } if !p.bouge { return; } let p = p.clone();
        if p.mode == Mode::Tourne { let pas = p.pas; let a = self.angle(i, x, y); let mut d = ecart(p.a0, a); if let Some(s) = p.droit { d = if s == 'y' { y - p.yp.unwrap_or(p.depart.1) } else { x - p.yp.unwrap_or(p.depart.0) } / 26. * pas; } while d.abs() > pas { let s = d.signum(); self.faire(tourne(p.id, s as i32 * p.sens)); d -= s * pas; if let Some(q) = self.c.prises.get_mut(i) { q.a0 = a - d; q.yp = Some(if p.droit == Some('y') { y } else { x }); } } }
        if p.mode == Mode::Glisse { let q = self.c.g.sur(x, y, 0.4); let n = p.n0 + if p.axe == 'x' { q.0 - p.g0.0 } else { q.2 - p.g0.2 } / p.unite; let (lu, a, b) = self.borne(i); let (a, b) = (a as f64, b as f64); self.c.prises[i].g = Some(borne(n, a - 0.12, b + 0.12)); let r = rond(borne(n, a, b)); if r != lu { self.faire(glisse(p.id, r)); } else if (n < a - 0.5 || n > b + 0.5) && !p.bute { self.c.prises[i].bute = true; self.faire(glisse(p.id, rond(n))); } if n > a - 0.3 && n < b + 0.3 { self.c.prises[i].bute = false; } }
    }

    /* ── Le clavier : les flèches vont d'un objet à l'autre ; Espace touche ou attrape ; les flèches choisissent où poser ── */
    pub fn fleche(&mut self, f: Fleche, maj: bool) {
        if !self.m.actif { return; } if let Some(e) = &mut self.v { if e.fleche(&mut self.c, f) { self.c.clavier = true; self.suivre(); return; } } if f == Fleche::Retour { return; } let d = f.sens(); let ok = matches!(f, Fleche::Espace | Fleche::Entree); self.c.clavier = true; self.remuer(); let l: Vec<usize> = (0..self.c.prises.len()).filter(|i| self.dispo(*i)).collect(); if l.is_empty() { return; } let mut foyer = self.c.foyer.and_then(|k| self.c.rang(k)).filter(|i| l.contains(i));
        if let Some(i) = self.c.tenu.filter(|i| self.c.prises[*i].au_clavier) {
            if ok { self.lacher(false); return; } let Some(d) = d else { return }; let p = self.c.prises[i].clone();
            match p.mode { Mode::Mene => { if let Some(k) = self.v.as_ref().and_then(|e| e.pas(&self.c, p.id, d)) { self.faire(mene(p.id, k)); } } Mode::Glisse => { let s = if p.axe == 'x' { d.0 } else { d.1 }; if s != 0 { let n = self.borne(i).0; self.faire(glisse(p.id, n + s)); } } Mode::Tourne => { self.faire(tourne(p.id, if d.0 != 0 { d.0 } else { -d.1 })); }
                _ => { let mut c = self.cibles(i); c.push(Cible { k: mot("table"), p: p.libre.unwrap_or(p.maison), r: 1. }); let de = self.c.g.ecran(p.vise.map_or(self.c.m[p.o].p, |c| c.p)); c.retain(|c| Some(c.k) != p.vise.map(|c| c.k)); let e: Vec<_> = c.iter().map(|c| self.c.g.ecran(c.p)).collect(); if let Some(k) = dans(d, de, &e) { self.c.prises[i].vise = Some(c[k]); self.c.son("survol"); } } } return;
        }
        let ici: Vec<(f64, f64)> = l.iter().map(|i| self.a_l_ecran(*i)).collect();
        if f == Fleche::Tab { let mut t: Vec<usize> = (0..l.len()).collect(); t.sort_by(|a, b| { let k = rond((ici[*a].1 - ici[*b].1) / 70.); if k != 0 { k.cmp(&0) } else { ici[*a].0.total_cmp(&ici[*b].0) } }); let i = t.iter().position(|k| Some(l[*k]) == foyer).map_or(-1, |i| i as i32); let n = t.len() as i32; self.c.foyer = Some(self.c.prises[l[t[((i + if maj { -1 } else { 1 } + n) % n) as usize]]].id); self.c.son("survol"); return; }
        if let Some(d) = d { let k = match foyer { None => (0..l.len()).min_by(|a, b| ici[*a].0.total_cmp(&ici[*b].0)), Some(f) => { let i = l.iter().position(|k| *k == f).unwrap(); dans(d, ici[i], &ici) } }; if let Some(k) = k { foyer = Some(l[k]); } self.c.foyer = foyer.map(|i| self.c.prises[i].id); self.c.son("survol"); return; }
        if f == Fleche::Entree && foyer.is_some_and(|i| self.c.prises[i].tape.is_some()) { let c = self.c.prises[foyer.unwrap()].tape.unwrap(); self.faire(c); return; } // toucher un objet qu'on peut aussi attraper
        let Some(i) = foyer else { self.c.foyer = Some(self.c.prises[l[0]].id); return }; self.c.prises[i].presse = 1.; let p = self.c.prises[i].clone(); match p.mode { Mode::Touche => { self.faire(p.tape.unwrap_or(touche(p.id))); return; } Mode::Tourne => { self.faire(tourne(p.id, 1)); return; } _ => {} }
        self.c.son("prend"); self.c.tenu = Some(i); let ou = self.c.m[p.o].p; let vise = self.cibles(i).into_iter().min_by(|a, b| (a.p - ou).long().total_cmp(&(b.p - ou).long())); let p = &mut self.c.prises[i]; p.au_clavier = true; p.bouge = true; p.tient = 0.; p.vit = 0.; p.vise = Some(vise.unwrap_or(Cible { k: mot("table"), p: p.maison, r: 1. }));
    }

    /// l'objet désigné à la croix, pour l'entourer à l'écran : x, y et rayon, de 0 à 1 de la largeur et de la hauteur
    pub fn designe(&mut self) -> Option<[f64; 4]> {
        if !self.m.actif || !self.c.clavier || self.c.tenu.is_some() { return None; } let i = self.c.foyer.and_then(|k| self.c.rang(k)).filter(|i| self.dispo(*i))?; let p = self.centre(i); let (x, y) = self.c.g.ecran(p); let b = self.c.g.ecran(v(p.0 + self.c.prises[i].r, p.1, p.2)); let r = (hypot(b.0 - x, b.1 - y) * 1.15).clamp(44., 190.); let (l, h) = (self.c.g.l, self.c.g.h); Some([x / l, y / h, r / l, r / h])
    }

    /* ── Chaque image : les objets vont où il faut ── */
    pub fn animer_mains(&mut self, dt: f64) {
        self.m.t += dt; let t = self.m.t; let pt = self.c.pointe; let foyer = self.c.foyer.and_then(|k| self.c.rang(k)); let h = self.c.tenu.or(if self.c.clavier { foyer } else { self.m.survol.and_then(|k| self.c.rang(k)) });
        self.c.visite = match self.c.tenu { Some(i) if !self.c.prises[i].au_clavier => self.c.m[self.c.prises[i].o].p, _ => if self.c.clavier && foyer.is_some() { self.centre(foyer.unwrap()) } else if pt.la { self.c.g.sur(pt.x, pt.y, 0.4) } else { v(sin(t * 0.5) * 3., 1., 6.) } };
        for i in 0..self.c.prises.len() {
            { let p = &mut self.c.prises[i]; p.presse = (p.presse - dt * 5.).max(0.); p.saut = (p.saut - dt * 2.).max(0.); p.refus = (p.refus - dt * 1.6).max(0.); }
            if matches!(self.c.prises[i].mode, Mode::Pose | Mode::Mene) {
                let tient = self.c.tenu == Some(i); if tient { self.c.prises[i].tient += dt; } let p = self.c.prises[i].clone(); let ou = self.c.m[p.o].p; let mut k = 13.;
                let but = if tient && p.au_clavier { k = 9.; let c = p.vise.map_or(p.maison, |c| c.p); let q = v(c.0, c.1 + if p.vise.is_some_and(|c| c.k == mot("table")) { 0.4 } else { p.haut }, c.2 + if p.mode == Mode::Mene { 0. } else { 0.15 }); if p.mode == Mode::Mene { self.v.as_mut().and_then(|e| e.mene(&mut self.c, p.id)).unwrap_or(q) } else { q } }
                    else if tient { k = 22.; let q = self.c.g.sur(pt.x, pt.y - if self.c.g.tactile && p.bouge { 26. } else { 0. }, p.haut); let mut b = if p.bouge { v(q.0 + p.ecart.0, p.haut, q.2 + p.ecart.1) } else { v(ou.0, p.haut * 0.3, ou.2) }; if p.bouge && p.mode == Mode::Pose { if let Some(c) = self.proche(i) { b.0 += (c.p.0 - b.0) * 0.55; b.2 += (c.p.2 - b.2) * 0.55; b.1 = b.1.max(c.p.1 + p.haut * 0.7); } } b }
                    else { let mut l = self.chez(i); let d = hypot(l.0 - ou.0, l.2 - ou.2); if d > 0.5 { l.1 += (d * 0.35).min(1.1); } l };
                if p.fige { continue; } let f = amorti(dt, k); let penche = self.v.as_ref().map_or(0., |e| e.incline(&self.c, p.id)); let o = &mut self.c.m[p.o]; o.p.0 += (but.0 - ou.0) * f; o.p.2 += (but.2 - ou.2) * f; suit(&mut o.p.1, but.1, dt, if tient { 16. } else { 14. }); let vit = p.vit + ((o.p.0 - ou.0) / dt.max(0.001) - p.vit) * amorti(dt, 12.);
                if !p.droite { let b = borne(-vit * 0.05, -0.45, 0.45) + if p.refus > 0. { sin(p.refus * 40.) * 0.16 * p.refus } else { 0. } + penche; suit(&mut o.r.2, b, dt, 14.); } if p.saut > 0. { o.p.1 += sin(p.saut * PI) * 0.22 * dt * 14.; } self.c.prises[i].vit = vit;
            }
            let p = &mut self.c.prises[i]; if !p.sans_taille { let e = 1. + if h == Some(i) { 0.06 } else { 0. } - p.presse * 0.1 + if p.saut > 0. { sin(p.saut * PI) * 0.13 } else { 0. } + if p.refus > 0. && p.mode != Mode::Pose { sin(p.refus * 40.) * 0.04 } else { 0. }; suit(&mut p.e, e, dt, 18.); let (o, e) = (p.o, p.e0 * p.e); self.c.m[o].taille(e); }
        }
        // l'auréole de l'objet désigné, et les ronds des endroits où il peut aller
        let q = h.or(self.m.conseil.and_then(|c| self.c.rang(c.0))); let a = self.m.anneau; if let Some(i) = q { if self.dispo(i) { let c = self.centre(i); let r = self.c.prises[i].r; let d = (c - self.c.g.cam.p).unit(); self.c.m[a].p = c + d * (r * 0.8); self.c.m[a].taille(r * (4.4 + 0.25 * sin(t * 5.))); } } let clair = if q.is_none() { 0. } else if h.is_some() && !self.c.clavier && self.c.tenu.is_none() { 0.5 } else { 0.8 }; self.luire(a, clair, dt, 12.);
        let tenu = self.c.tenu; let l = match (tenu, self.m.conseil) { (Some(i), _) if self.c.prises[i].mode == Mode::Pose && self.c.prises[i].bouge => self.cibles(i), (_, Some((id, Some(k)))) => self.c.rang(id).map_or(vec![], |i| self.cibles(i).into_iter().filter(|c| c.k == k).collect()), _ => vec![] };
        let b = tenu.and_then(|i| if self.c.prises[i].au_clavier { self.c.prises[i].vise } else { self.proche(i) }).map(|c| c.k); for (i, r) in self.m.ronds.clone().into_iter().enumerate() { let c = l.get(i); if let Some(c) = c { let o = &mut self.c.m[r]; o.p = c.p + v(0., 0.07, 0.); o.taille(c.r * (0.8 + 0.05 * sin(t * 5.)) * if b == Some(c.k) { 1.12 } else { 1. }); } let clair = c.map_or(0., |c| if b == Some(c.k) { 0.95 } else { 0.34 }); self.luire(r, clair, dt, 14.); }
    }
    fn luire(&mut self, n: N, but: f64, dt: f64, k: f64) { let a = self.c.m.mat_de(n); let mut o = self.c.m.lu(a, "opacity").first().copied().unwrap_or(0.); suit(&mut o, but, dt, k); self.c.m.regler(a, "opacity", &[o]); self.c.m[n].vu = o > 0.002; }
    /// plus rien en main ni sous le doigt
    pub fn reposer(&mut self) { if let Some(i) = self.c.tenu.take() { self.c.prises[i].au_clavier = false; } self.m.doigt = false; self.m.survol = None; }
    pub fn eteindre(&mut self) { for n in self.m.ronds.clone() { self.luire(n, 0., 1., 99.); } self.m.conseil = None; self.m.survol = None; self.m.curseur = 0; }

    /* ── La main qui montre un geste ── */
    /// où elle est, et si elle appuie ; `None` : elle a fini
    pub fn main_qui_montre(&mut self, dt: f64) -> Option<(f64, f64, bool)> {
        const D: f64 = 1.9; let d = self.demo.as_mut()?; d.t += dt; if d.t > D * 3. { self.demo = None; self.m.conseil = None; return None; } let (c, u) = (d.coup, (d.t % D) / D); let i = self.c.rang(c.id); let r = self.c.reperes;
        let de = match c.v { Verbe::Son => r[0], Verbe::Penche => r[if c.n > 0 { 2 } else { 1 }], Verbe::Mene => { let k = match &self.c.e { Etat::Aimant(e) => e.cle, _ => 0 }; let p = self.v.as_ref()?.montre(&self.c, &mene(c.id, k)); self.c.g.ecran(p) } _ => self.a_l_ecran(i?) };
        let vers = match c.v { Verbe::Pose => { let i = i?; let k = c.ou?; Some(if k == mot("table") { self.c.prises[i].maison } else { self.v.as_ref()?.cibles(&self.c, c.id).into_iter().find(|x| x.k == k)?.p }) } Verbe::Glisse | Verbe::Mene => Some(self.v.as_ref()?.montre(&self.c, &c)), _ => None };
        if c.v == Verbe::Tourne { let u = doux(0.15, 0.85, u); let s = c.n as f64; let droit = self.c.prises[i?].droit; let k = (u * 1.5 - 0.75) * s; let r = if droit.is_some() { 0. } else { 46. }; return Some(if droit == Some('y') { (de.0, de.1 + (u * 60. - 30.) * s, true) } else { (de.0 + sin(k) * r, de.1 - libm::cos(k) * r, true) }); }
        let Some(a) = vers else { return Some((de.0, de.1 + 26. * (1. - doux(0.1, 0.4, u)), u > 0.4 && u < 0.6)) }; let a = self.c.g.ecran(a); let k = doux(0.22, 0.78, u); Some((de.0 + (a.0 - de.0) * k, de.1 + (a.1 - de.1) * k - sin(k * PI) * 26., u > 0.12 && u < 0.84))
    }
}
/// comme Math.round
fn rond(x: f64) -> i32 { libm::floor(x + 0.5) as i32 }
/// le point le mieux placé dans une direction
fn dans(d: (i32, i32), de: (f64, f64), l: &[(f64, f64)]) -> Option<usize> { let (dx, dy) = (d.0 as f64, d.1 as f64); let mut m = 1e9; let mut b = None; for (i, q) in l.iter().enumerate() { let (x, y) = (q.0 - de.0, q.1 - de.1); let a = x * dx + y * dy; let l = (x * dy).abs() + (y * dx).abs(); if a < 4. || l > a * 2.6 { continue; } let k = a + l * 1.8; if k < m { m = k; b = Some(i); } } b }
