//! La course, sans affichage. Trois voies, sauter, se baisser ; collisions indulgentes.
use crate::parcours::{Genre::*, *}; use std::collections::HashSet;
pub const PAS: f64 = 1. / 120.; const G: f64 = 30.; const SAUT: f64 = 9.5; const GRAND: f64 = 13.2; const REBOND: f64 = 15.4; const CHUTE: f64 = 22.; const GLISSE: f64 = 0.6; const VX: f64 = 14.5; const HAUT: f64 = 1.5; const BAS: f64 = 0.7; const DEMI: f64 = 0.34; const TAMPON: f64 = 0.16; pub const AIMANT: f64 = 10.; pub const RESSORT: f64 = 11.;
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug)] pub enum Ordre { Rien, Gauche, Droite, Saute, Baisse }
/// ce qui le porte : un toit, une rampe…
#[derive(Clone, Copy, Debug)] pub struct Appui { pub id: u32, pub t: Genre, pub h: f64 }
#[derive(Clone, Copy, Debug)] pub enum Evt { Voie(i32), Bord(i32), Saut(bool), Glisse, Pose(f64, bool), Toit, Rebond(u32), Frole(Ob), Dessus, Dessous, Ecrase(Ob), Cote, Bulle(Ob), Fruit(Fruit), Objet(Surprise), FinVol, FinMelon, Chute(Ob) }
#[derive(Clone, Copy, Debug)] pub struct Coureur { pub s: f64, pub t: f64, pub x: f64, pub l: i32, de: i32, pub y: f64, pub vy: f64, pub sol: bool, air: f64, plonge: bool, pub gl: f64, tamp: Ordre, tt: f64, pub fin: bool, pub vol: f64, pub vol_d: f64, pub melon: f64, pub melon_d: f64, pub aimant: f64, pub ressort: f64, pub bulle: bool, pub grace: f64, sonne: f64, pub sous: Option<Appui>, chg: f64, pub n: u32 }
/// ce qu'il a pris, cassé, dépassé
#[derive(Default)] pub struct Traces { pub pris: HashSet<u32>, pub casse: HashSet<u32>, pub vus: HashSet<u32> }
/// un vrai coureur laisse des traces et se raconte ; celui du robot n'a droit à aucune aide
pub struct Carnet<'a> { pub traces: &'a mut Traces, pub evts: &'a mut Vec<Evt> }
pub struct Piste<'a> { pub obs: &'a [Ob], pub fruits: &'a [Fruit], pub objets: &'a [Objet], /// déjà cassés : le robot passe à travers
    pub casse: Option<&'a HashSet<u32>> }
fn pente(o: &Ob, s: f64) -> f64 { ((s - o.s) / o.long).clamp(0., 1.) * o.h }
impl Coureur {
    pub fn nouveau() -> Coureur { Coureur { s: 0., t: 0., x: 0., l: 0, de: 0, y: 0., vy: 0., sol: true, air: 0., plonge: false, gl: 0., tamp: Ordre::Rien, tt: 0., fin: false, vol: 0., vol_d: 1., melon: 0., melon_d: 1., aimant: 0., ressort: 0., bulle: false, grace: 0., sonne: 0., sous: None, chg: -9., n: 0 } }
    /// sur une voie, en vol ou sur la pastèque géante : pour prouver qu'on en sort
    #[cfg(test)] pub fn lance(s: f64, l: i32, vol: bool) -> Coureur { let v = vitesse(s); Coureur { s, l, de: l, x: l as f64 * VOIE, sol: !vol, y: if vol { 6. } else { 0. }, vol: if vol { v * VOL } else { 0. }, melon: if vol { 0. } else { v * MELON }, ..Coureur::nouveau() } }
    pub fn ordre(&mut self, o: Ordre) { self.tamp = o; self.tt = TAMPON; }
    /// pour le robot : deux états qui se ressemblent n'en font qu'un
    pub fn cle(&self) -> (i32, i32, i32, i32, i32, bool, Ordre) { let r = |v: f64| (v + 0.5).floor() as i32; (self.l, r(self.x * 3.), r(self.y * 4.), r(self.vy / 2.5), if self.gl > 0. { (self.gl * 6.).ceil() as i32 } else { 0 }, self.sonne > 0., self.tamp) }
    fn obeir(&mut self, dire: &mut impl FnMut(Evt)) {
        let c = self.tamp; match c {
            Ordre::Rien => {}
            Ordre::Gauche | Ordre::Droite => { let w = if c == Ordre::Gauche { -1 } else { 1 }; let l = self.l + w; self.tamp = Ordre::Rien; if l.abs() > 1 { dire(Evt::Bord(w)); return; } self.de = self.l; self.l = l; self.chg = self.t; dire(Evt::Voie(w)); }
            _ if self.vol > 0. => self.tamp = Ordre::Rien,
            Ordre::Saute => { if !self.sol && !(self.vy <= 0. && self.air < 0.07) { return; } self.tamp = Ordre::Rien; let g = self.ressort > 0.; self.vy = if g { GRAND } else { SAUT }; self.sol = false; self.air = 1.; self.gl = 0.; self.sous = None; dire(Evt::Saut(g)); }
            Ordre::Baisse => { self.tamp = Ordre::Rien; if !self.sol { self.vy = -CHUTE; self.plonge = true; } else if self.melon <= 0. { self.gl = GLISSE; dire(Evt::Glisse); } }
        }
    }
    /// avance d'un pas. Sans carnet, rien ne se ramasse : c'est le robot qui cherche un passage
    pub fn pas(&mut self, p: &Piste, dt: f64, mut c: Option<Carnet>) {
        if self.fin { return; } let v = vitesse(self.s); let s0 = self.s; self.s += v * dt; self.t += dt; let s = self.s; let mut dits: Vec<Evt> = vec![]; let raconte = c.is_some(); let mut dire = |e: Evt| if raconte { dits.push(e) };
        if self.tt > 0. { self.obeir(&mut dire); self.tt -= dt; if self.tt <= 0. { self.tamp = Ordre::Rien; } }
        let dx = self.l as f64 * VOIE - self.x; self.x += if dx == 0. { 0. } else { dx.signum() } * dx.abs().min(VX * dt); if self.gl > 0. { self.gl -= dt; } self.grace -= dt; self.sonne -= dt; if self.aimant > 0. { self.aimant -= dt; } if self.ressort > 0. { self.ressort -= dt; }
        let casse = |id: u32, c: &Option<Carnet>| match c { Some(c) => c.traces.casse.contains(&id), None => p.casse.is_some_and(|k| k.contains(&id)) };
        if self.vol > 0. { // sous le parapluie
            self.vol -= s - s0; let haut = self.vol > v * 0.75; self.vy = (if haut { HV } else { 0. } - self.y) * if haut { 3.2 } else { 4.4 }; self.y += self.vy * dt; self.sol = false; if self.vol <= 0. { self.vol = 0.; self.vy = self.vy.min(0.); self.grace = self.grace.max(0.25); dire(Evt::FinVol); }
        } else {
            self.vy -= G * dt; let mut y = self.y + self.vy * dt; let mut sol = 0.; let mut sous: Option<Appui> = None;
            for o in p.obs { if o.s > s + 40. { break; } if !matches!(o.t, Toit | Rampe | Plein | Rebond) || s < o.s - 0.1 || s > o.s + o.long + 0.1 || (self.x - o.l as f64 * VOIE).abs() > o.e + 0.12 || casse(o.id, &c) { continue; } let h = if o.t == Rampe { pente(o, s) } else { o.h }; if h > sol && self.y >= h - 0.5 { sol = h; sous = Some(Appui { id: o.id, t: o.t, h: o.h }); } }
            let toile = sous.filter(|a| a.t == Rebond && self.melon <= 0.); if let (true, Some(a)) = (y <= sol, toile) { self.y = sol; self.vy = REBOND; self.sol = false; self.air = 1.; self.gl = 0.; self.sous = None; dire(Evt::Rebond(a.id)); }
            else {
                if y <= sol { if !self.sol { dire(Evt::Pose(-self.vy, sous.is_some_and(|a| a.t == Toit))); if self.plonge && self.melon <= 0. { self.gl = GLISSE; dire(Evt::Glisse); } self.plonge = false; } y = sol; self.vy = 0.; self.sol = true; self.air = 0.; if let Some(a) = sous { if a.t == Toit && self.sous.map(|b| b.id) != Some(a.id) { dire(Evt::Toit); } } self.sous = sous; }
                else if self.sol { if self.sous.is_some_and(|a| a.t != Rampe) && self.y - sol < 0.35 { y = sol; self.vy = 0.; } else { self.sol = false; self.air = 0.; self.sous = None; } } else { self.air += dt; }
                self.y = y;
            }
        }
        if self.melon > 0. { self.melon -= v * dt; if self.melon <= 0. { self.melon = 0.; self.grace = 0.5; dire(Evt::FinMelon); } }
        /* chocs */
        let ht = if self.gl > 0. { BAS } else { HAUT };
        for o in p.obs {
            if o.s > s + 40. { break; } if o.t == Rebond || casse(o.id, &c) { continue; } let (qs, qx) = o.place(s); if s < qs - 0.3 || s > qs + o.long + 0.25 { continue; } let e = o.e + DEMI - 0.12; let ax = (self.x - qx).abs(); let vu = |c: &mut Option<Carnet>| c.as_mut().is_some_and(|c| c.traces.vus.insert(o.id));
            if ax > e { if s > qs + o.long * 0.5 && ax < 2.6 && self.y < 3. && vu(&mut c) && self.t - self.chg < 0.35 { dire(Evt::Frole(*o)); } continue; }
            let h = if o.t == Rampe { pente(o, s) } else { o.h }; if self.y > h - match o.t { Toit | Rampe => 0.5, Bas | Boule => 0.24, _ => 0.4 } || self.y + ht < o.b + 0.06 { if s > qs + o.long * 0.4 && o.t != Toit && o.t != Rampe && vu(&mut c) { dire(if o.b > 1. { Evt::Dessous } else { Evt::Dessus }); } continue; }
            let casser = |c: &mut Option<Carnet>| if let Some(c) = c { c.traces.casse.insert(o.id); }; if self.melon > 0. { casser(&mut c); dire(Evt::Ecrase(*o)); continue; } if self.vol > 0. || self.grace > 0. { continue; }
            // de côté : on rebondit dans sa voie, un peu sonné ; deux fois de suite, on tombe
            let cote = s > qs + 0.75 && (self.x - self.l as f64 * VOIE).abs() > 0.05 && o.t != Boule && o.t != Balance; if cote && self.sonne <= 0. { std::mem::swap(&mut self.l, &mut self.de); self.sonne = 2.6; dire(Evt::Cote); continue; } if cote && self.sonne > 2.1 { continue; }
            if self.bulle { self.bulle = false; self.grace = 1.1; casser(&mut c); dire(Evt::Bulle(*o)); continue; } self.fin = true; dire(Evt::Chute(*o)); break;
        }
        let Some(c) = &mut c else { return }; if self.fin { c.evts.append(&mut dits); return; } let am = self.aimant > 0. || self.melon > 0.;
        for f in p.fruits { if f.s > s + if am { 9. } else { 0.9 } { break; } if f.s < s - 0.9 || c.traces.pris.contains(&f.id) { continue; } if if am && f.ciel == (self.vol > 0.) { (f.y - self.y).abs() < 4.5 } else { (f.x - self.x).abs() < 1.05 && f.y - self.y > -0.55 && f.y - self.y < 2.1 && f.s < s + 0.5 } { c.traces.pris.insert(f.id); self.n += 1; dits.push(Evt::Fruit(*f)); } }
        for o in p.objets { if o.s > s + 1. { break; } if o.s < s - 1. || (o.l as f64 * VOIE - self.x).abs() > 1.15 || self.y > 2.4 || !c.traces.pris.insert(o.id) { continue; } dits.push(Evt::Objet(o.k));
            match o.k { Surprise::Parapluie => { self.melon = 0.; self.vol = o.s + vitesse(o.s) * VOL - s; self.vol_d = self.vol; self.gl = 0.; self.sol = false; self.sous = None; } Surprise::Melon => { self.melon = o.s + vitesse(o.s) * MELON - s; self.melon_d = self.melon; self.gl = 0.; } Surprise::Aimant => self.aimant = AIMANT, Surprise::Ressort => self.ressort = RESSORT, Surprise::Bulle => self.bulle = true } }
        c.evts.append(&mut dits);
    }
}
