//! Les tours d'un combat : choisir un pouvoir, jouer sa scène, encaisser ou esquiver, calmer. Et ce que chaque effet montre.
use crate::{corps::*, effets::*, gestes::*, regles::*, tables::*, theatre::*}; use serde_json::{Value, json}; use std::f64::consts::PI; use vivant::*;
fn connu(l: &[Id]) -> Vec<Id> { l.iter().copied().filter(|k| T.etats.iter().any(|e| e.0 == *k)).collect() }
/// ce que la page montre au-dessus de quelqu'un ; `n` : un nombre, ou la clé d'un mot
struct Vu<'a> { cl: &'a str, s: &'a str, n: String, avant: Option<f64>, met: Vec<Id> }
impl Th {
    fn c(&mut self) -> &mut Combat { self.combat.as_mut().expect("combat") } fn pvs(&self) -> Vec<f64> { self.combat.as_ref().unwrap().tous.iter().map(|e| e.pv).collect() }
    fn montre(&mut self, a: A, v: Vu) { let Some(e) = self.etre(a) else { return }; let j = json!(["effet", a, v.cl, v.s, v.n, v.avant, v.met, e.pv, e.max, e.heros]); self.dit(j); }
    /* ── Ce que les scènes lisent et changent ── */
    pub fn cibles(&mut self, i: usize) -> Vec<A> { if self.vus.len() <= i { self.vus.resize(i + 1, None); } if self.vus[i].is_none() { let l = self.combat.as_mut().unwrap().viser(self.lance.as_ref().unwrap()); self.vus[i] = Some(l); } self.vus[i].as_ref().unwrap().iter().map(|d| self.de(*d)).collect() }
    /// les amis qui reçoivent le pouvoir
    pub fn aides(&self) -> Vec<A> { self.lance.as_ref().unwrap().amis.iter().map(|d| self.de(*d)).collect() } pub fn cibles_vives(&self) -> Vec<A> { self.victimes.iter().copied().filter(|h| self.pv(*h) > 0.).collect() }
    pub fn agir(&mut self, i: usize, note: usize) {
        self.agi = self.agi.max(i + 1); let avant = self.pvs(); let mut p = self.lance.take().unwrap(); let l = match self.vus.get(i).cloned().flatten() { Some(l) => l, None if !p.amis.is_empty() => vec![], None => self.c().viser(&p) }; let l = self.c().coup(&mut p, i, note, &l); let (h, etoiles) = (self.de(p.h), p.g.etoiles); self.lance = Some(p); let (mut soin, mut garde, mut juste, mut coup) = (0, false, false, false);
        for o in &l {
            let a = self.de(o.a); let (x, z) = (self.acteurs[a].x, self.acteurs[a].z); let y = self.hauteur(x, z); let mut met = connu(&o.met); let av = Some(avant[o.a]);
            if let Some(d) = o.d { coup = true; juste |= o.juste; let j = o.juste; self.montre(a, Vu { cl: if j { "juste" } else { "bof" }, s: "poing", n: format!("-{d}{}", if j { "" } else { "~" }), avant: av, met }); let (r, k) = (self.large(a), self.haut(a)); self.onde(x - r * 0.6, y + k * 0.55, z + 0.4, if j { 3. } else { 1.6 }, if j { "#ffe27a" } else { "#dfe6ff" }, true); self.jette(if j { 16 } else { 5 }, x - r * 0.4, y + k * 0.6, z + 0.45, J { c: if j { &["#ffe27a", "#fff6c8", "#ffb347"] } else { &["#dfe6ff", "#aab4e0"] }, f: 2, t: if j { 0.28 } else { 0.18 }, v: 3.4, h: 2.2, g: 4., vie: 0.7, ..J0 }); continue; }
            if let Some(p) = o.perd { self.montre(a, Vu { cl: "mal", s: "coeur", n: format!("-{p}"), avant: None, met: vec![] }); continue; } if o.reveil { self.son("content"); }
            if let Some(s) = o.soin { soin = 1; self.montre(a, Vu { cl: "soin", s: "coeur", n: format!("+{s}"), avant: av, met: std::mem::take(&mut met) }); self.jette(14, x, y + 0.3, z + 0.2, J { c: &["#7df0a0", "#c8ffd4", "#ffffff"], f: 2, t: 0.24, v: 0.7, h: 2.6, g: -0.6, vie: 1.3, ..J0 }); for i in 0..2 { self.onde(x, y + 0.08, z, 1.6 + i as f64, "#8df5ac", false); } }
            if let Some(b) = o.bulle.filter(|b| *b > 0) { garde = true; self.montre(a, Vu { cl: "garde", s: "bouclier", n: format!("×{b}"), avant: None, met }); self.onde(x, y + 0.08, z, 2.2, "#9fe0ff", false); }
            else if o.soin.is_none() && !met.is_empty() { if met.contains(&"rempart") { garde = true; } else if soin == 0 { soin = 2; } self.montre(a, Vu { cl: "aide", s: "", n: String::new(), avant: None, met }); self.onde(x, y + 0.08, z, 2.2, "#ffe27a", false); }
            else if o.presse { if soin == 0 { soin = 2; } self.mot(a, "amoi", "or", 0.); } else if o.lave && o.soin.is_none() { garde = true; self.mot(a, "propre", "eau", 0.); }
        }
        if etoiles > 0. { self.mot(h, "etoiles", "or", etoiles); if soin == 0 { soin = 2; } } if soin > 0 { self.voile(if soin > 1 { "aide" } else { "soin" }); self.son("soin"); } if garde { self.voile("garde"); self.son("bouclier"); } if coup { self.dit(json!(["son", "touche", juste])); self.gel = if juste { 0.1 } else { 0.05 }; self.secousse = self.secousse.max(if juste { 0.06 } else { 0.02 }); self.dit(json!(["creux"])); } self.humeur(); self.bord();
    }
    pub fn subir(&mut self, i: usize, note: usize) -> Vec<Effet> {
        self.agi = i + 1; if let Some(f) = &self.vise { f.set(true); } let avant = self.pvs(); let p = self.attaque.clone().unwrap(); let r = self.de(p.a); let tous = self.victimes.len() > 1; let (l, chipe) = self.c().subir(&p, note, i); let mut mal = false;
        for o in &l {
            let a = self.de(o.a); let (x, z) = (self.acteurs[a].x, self.acteurs[a].z); let y = self.hauteur(x, z);
            if o.bulle.is_some() { self.montre(a, Vu { cl: "garde", s: "bouclier", n: if tous { "" } else { "protege" }.into(), avant: None, met: vec![] }); self.son("pop"); self.jette(18, x, y + 0.8, z, J { c: &["#e6fbff", "#bfeaff"], f: 3, t: 0.16, v: 2.8, h: 2., ..J0 }); } else if o.esquive { self.montre(a, Vu { cl: "bien", s: "etoile", n: "esquive".into(), avant: None, met: vec![] }); self.son("esquive"); self.acteurs[a].bond = 0.5; }
            else { mal = true; self.montre(a, Vu { cl: "mal", s: "poing", n: format!("-{}", o.d.unwrap_or(0.)), avant: Some(avant[o.a]), met: connu(&o.met) }); self.acteurs[a].choc = 0.75; self.onde(x + 0.3, y + 0.85, z + 0.4, 2.8, "#ff7a62", true); self.jette(14, x + 0.35, y + 0.95, z + 0.4, J { c: &["#ff7a62", "#ffd2c4", "#ffffff"], f: 2, t: 0.26, v: 3.2, h: 2.4, g: 4., vie: 0.7, ..J0 }); if o.tient { self.mot(a, "tient", "or", 0.); } }
        }
        if let Some(n) = chipe.filter(|n| *n > 0.) { self.mot(r, "chipe", "mal", n); self.son("tetu"); } if mal { self.dit(json!(["son", "choc", tous])); self.son("aie"); self.voile("mal"); self.gel = 0.12; self.secousse = self.secousse.max(0.09); } if l.iter().any(|o| o.boude) { self.son("boude"); } self.dit(json!(["creux"])); self.bord(); if !tous { let v = self.victimes[0]; self.vue("impact", v, r); } l
    }
    /// une manie fait son effet
    pub fn ronchonner(&mut self) { let avant = self.pvs(); let p = self.attaque.clone().unwrap(); for o in self.c().manie(&p) { let a = self.de(o.a); match o.soin { Some(s) => self.montre(a, Vu { cl: "grogne", s: "coeur", n: format!("+{s}"), avant: Some(avant[o.a]), met: vec![] }), None => self.montre(a, Vu { cl: "grogne", s: "", n: String::new(), avant: None, met: o.met }) } } self.bord(); self.humeur(); }
    /// l'humeur des Ronchons, c'est la météo
    pub fn humeur(&mut self) { let Some(c) = &self.combat else { return }; let (t, p) = c.r().fold((0., 0.), |s, r| (s.0 + c.tous[r].max, s.1 + c.tous[r].pv)); let chef = c.tous[c.ne].chef; self.soleil_but = mel(1., if chef { 0. } else { 0.1 }, b01(p / t)); }
    /* ── Le tableau de bord ── */
    pub fn bord(&mut self) {
        let Some(c) = &self.combat else { return self.dit(json!(["bord", null])) }; let un = |d: usize| { let e = &c.tous[d]; let mut l: Vec<&str> = e.e.0.iter().map(|e| e.0).filter(|k| T.etats.iter().any(|e| e.0 == *k)).collect(); if e.bulle > 0 { l.insert(0, "bulle"); } json!({ "id": e.id, "pv": e.pv, "max": e.max, "ult": e.ult, "bulle": e.bulle, "etats": l, "joue": c.tour == Some(d) }) }; let tete = |d: usize| json!([e_heros(&c.tous[d]), c.tous[d].id]);
        let v = json!(["bord", { "amis": c.e().map(un).collect::<Vec<_>>(), "eux": c.r().map(un).collect::<Vec<_>>(), "file": c.ordre(if self.l < 520. { 5 } else { 7 }).into_iter().map(tete).collect::<Vec<_>>(), "tour": c.tour.map(tete), "etoiles": c.etoiles }]); self.dit(v);
    }
    pub fn plaintes(&mut self, neuf: bool) { let l: Vec<Value> = match &self.combat { Some(c) => c.r().map(|d| { let e = &c.tous[d]; json!([e.id, e.besoin, e.fort]) }).collect(), None => vec![] }; self.dit(json!(["plaintes", l, neuf])); }
    pub fn vise_un(&self) -> bool { geste(self.geste).vise == "un" } pub fn vise_tous(&self) -> bool { matches!(geste(self.geste).vise, "tous" | "hasard") } pub fn juste(&self, r: A) -> bool { self.etre(r).is_some_and(|e| geste(self.geste).juste > 0 || remede(e.besoin) == geste(self.geste).genre) }
    pub fn boutons(&mut self) {
        let Some(h) = self.choix else { return }; let c = self.combat.as_ref().unwrap(); let d = self.acteurs[h].d.unwrap(); let e = &c.tous[d]; let r = self.cible.and_then(|r| self.etre(r)).filter(|_| self.vise_un());
        let v = json!(["boutons", { "gestes": c.gestes(d).into_iter().map(|g| (g, c.peut(d, g))).collect::<Vec<_>>(), "geste": self.geste, "ult": e.ult, "rang": e.rangs.iter().find(|r| r.0 == self.geste).map_or(1, |r| r.1), "cible": r.map(|r| (r.id, r.besoin, remede(r.besoin) == geste(self.geste).genre)) }]); self.dit(v);
    }
    /* ── Choisir ── */
    pub fn prendre(&mut self, g: &str) { let Some(d) = self.choix.and_then(|h| self.acteurs[h].d) else { return }; let g = geste(g).id; if !self.combat.as_ref().unwrap().peut(d, g) { return; } if self.geste == g { self.valide = true; } else { self.geste = g; self.son("pas"); self.boutons(); } }
    pub fn pointer(&mut self, r: A) { let Some(h) = self.choix else { return }; if self.pv(r) <= 0. { return; } if !self.vise_un() { if self.vise_tous() { self.valide = true; return; } let d = self.acteurs[h].d.unwrap(); self.geste = self.combat.as_ref().unwrap().tous[d].base; self.cible = Some(r); } else if self.cible == Some(r) { self.valide = true; return; } else { self.cible = Some(r); } self.son("pas"); self.boutons(); }
    /// une touche pendant la partie
    pub fn touche(&mut self, k: &str) {
        if self.mode == Mode::Fin && matches!(k, "Space" | "Enter") { return self.suivre(); } if self.mode != Mode::Joue || self.menu { return; } let ok = matches!(k, "Space" | "Enter"); if self.suite.is_some() && ok { return self.suivre(); } if self.an.is_some() && ok { return self.appuyer(); }
        if self.attend_ordre && (ok || matches!(k, "ArrowLeft" | "ArrowRight" | "KeyE" | "KeyC" | "KeyD")) { if k == "KeyC" && self.p.fait < crate::tables::N { return; } self.ordre = Some(if ok { "Space" } else { k }.into()); self.attend_ordre = false; return; } let Some(h) = self.choix else { return }; let d = self.acteurs[h].d.unwrap(); let gestes = self.combat.as_ref().unwrap().gestes(d);
        let tourner = |i: usize, avant: bool, n: usize| (i + if avant { 1 } else { n - 1 }) % n; match k {
            "ArrowUp" | "ArrowDown" => { let l: Vec<Id> = gestes.into_iter().filter(|g| self.combat.as_ref().unwrap().peut(d, g)).collect(); let i = l.iter().position(|g| *g == self.geste).unwrap_or(0); self.geste = l[tourner(i, k == "ArrowUp", l.len())]; self.son("pas"); self.boutons(); }
            "ArrowLeft" | "ArrowRight" => { let mut l = self.vivants(); l.sort_by(|a, b| { let x = |r: &A| self.ecran(V(self.acteurs[*r].x, 1., self.acteurs[*r].z))[0]; x(a).total_cmp(&x(b)) }); let i = l.iter().position(|r| Some(*r) == self.cible).unwrap_or(0); self.cible = Some(l[tourner(i, k == "ArrowRight", l.len())]); self.son("pas"); self.boutons(); }
            _ if ok => self.valide = true, _ => if let Some(n) = k.strip_prefix("Digit").or(k.strip_prefix("Numpad")).and_then(|n| n.parse::<usize>().ok()) { if let Some(g) = n.checked_sub(1).and_then(|n| gestes.get(n)) { self.prendre(g); } }
        }
    }
    pub fn suivre(&mut self) { if self.mode == Mode::Fin { self.mode = Mode::Joue; self.passe = true; } else if self.suite.is_some_and(|u| u > 0.12) { self.passe = true; } }
    /// un doigt ou un clic ; `quoi` : « lancer », « info », « g:guili », « r:1 », ou rien
    pub fn toucher(&mut self, quoi: &str, x: f64, y: f64) {
        if self.mode != Mode::Joue || self.menu { return; } if self.suite.is_some() { return self.suivre(); } if self.an.is_some() { return self.appuyer(); } if self.choix.is_none() { return; } if quoi == "lancer" { self.valide = true; return; } if quoi == "info" { return; } if let Some(g) = quoi.strip_prefix("g:") { return self.prendre(g); }
        let r = match quoi.strip_prefix("r:").and_then(|i| self.r.get(i.parse::<usize>().ok()?)) { Some(r) => Some(*r), None => { let mut m = 90.; let mut v = None; for r in self.vivants() { let p = self.ecran(self.sur_tete(r, 0.5)); let d = (x - p[0]).hypot(y - p[1]); if d < m { m = d; v = Some(r); } } v } }; if let Some(r) = r { self.pointer(r); }
    }
}
fn e_heros(e: &Etre) -> u8 { e.heros as u8 }
/// le début d'un tour ; vrai si ce tour passe
async fn debut(c: &C, a: A) -> bool {
    let (l, passe, avant) = c.f(|t| { let avant = t.pvs(); let d = t.acteurs[a].d.unwrap(); let (l, p) = t.c().debut(d); (l, p, avant) }); let heros = c.f(|t| t.acteurs[a].heros);
    if !l.is_empty() { c.f(|t| { for o in &l { let q = t.de(o.a); let av = Some(avant[o.a]); if let Some(s) = o.soin { t.montre(q, Vu { cl: "soin", s: "coeur", n: format!("+{s}"), avant: av, met: vec![] }); t.son("miam"); let (x, z) = (t.acteurs[q].x, t.acteurs[q].z); t.jette(8, x, 0.3, z + 0.2, J { c: &["#7df0a0", "#ffffff"], f: 2, t: 0.2, v: 0.6, h: 2.2, g: -0.6, vie: 1., ..J0 }); } else if let Some(d) = o.d { t.montre(q, Vu { cl: "juste", s: "poing", n: format!("-{d}"), avant: av, met: vec![] }); t.hu(q, Hu::Chatouille); t.son_n("rire", 2); } } t.bord(); t.humeur(); }); c.attends(0.75).await; if !heros { c.f(|t| t.repos(a)); } }
    let Some(p) = passe else { return false }; if p == "content" { calmer(c, a).await; return true; } c.f(|t| { t.bord(); t.vue("duo", a, a); t.mot(a, if p == "dort" { "zzz" } else { "bee" }, "or", 0.); if !heros { t.hu(a, Hu::Etonne); } t.son("berce"); }); c.attends(1.05).await; c.f(|t| t.repos(a)); true
}
pub async fn tour_heros(c: &C, h: A) {
    c.f(|t| t.bord()); if debut(c, h).await { return; }
    c.f(|t| { t.choix = Some(h); let d = t.acteurs[h].d.unwrap(); t.geste = t.c().tous[d].base; let l = t.vivants(); t.cible = l.iter().copied().find(|r| t.juste(*r)).or(l.first().copied()); t.vue("choix", h, h); t.cmd(h, Cmd::default()); t.acteurs[h].saut = 0.; t.son("tour"); t.phase("choix"); t.boutons(); t.bord(); if t.c().tous[d].ult >= 100. && !t.vu_ultime { t.vu_ultime = true; t.dire(h, "ultime", 0, 2.4); } t.valide = false; });
    if c.f(|t| t.auto.is_some()) { c.f(|t| { let d = t.acteurs[h].d.unwrap(); let q = t.c().conseil(d); t.geste = q.g; if let Some(r) = q.cible { t.cible = Some(t.de(r)); } }); c.attends(0.3).await; c.f(|t| t.valide = true); } c.jusque(|t| t.valide).await;
    let g = c.f(|t| { let g = geste(t.geste); t.choix = None; t.muet(); t.phase("action"); t.son("clic"); let (d, r) = (t.acteurs[h].d.unwrap(), t.cible.and_then(|r| t.acteurs[r].d)); let p = t.c().lancer(d, g.id, r); t.lance = Some(p); t.vus.clear(); t.agi = 0; t.bord(); g }); if g.ultime > 0 { entree(c, h, g.id).await; }
    let ami = c.f(|t| { let r = t.cible.filter(|_| g.vise == "un").map(|r| t.acteurs[r].id); let id = t.acteurs[h].id; t.dit(json!(["bandeau", "geste", id, g.id, r])); !t.aides().is_empty() }); if ami { c.f(|t| { t.plan("equipe"); t.rang(false); }); c.jusque(|t| t.g.iter().all(|a| t.acteurs[*a].but.is_none())).await; c.f(|t| for a in t.heros() { t.acteurs[a].regard = Some(0.3); }); } else if !matches!(g.scene, "chatouiller" | "surprise" | "carnaval") { c.f(|t| t.devant(h)); c.arrive(h).await; }
    heroique(c, h, g).await; let l = c.f(|t| { let mut p = t.lance.take().unwrap(); if t.agi < p.n { let n = p.n - 1; t.c().coup(&mut p, n, 0, &[]); } let Th { acc, m, .. } = t; acc.cacher(m); t.nuit_but = 0.; t.rompre(); t.muet(); t.bord(); t.a_calmer() }); for r in l { calmer(c, r).await; }
}
/// l'ultime s'annonce en grand
async fn entree(c: &C, h: A, g: Id) { c.f(|t| { t.vue("heros", h, h); t.acteurs[h].regard = Some(0.25); t.cmd(h, Cmd { hu: Some(Hu::Joie), mains: deux([-0.45, 1.15, 0.1], [0.45, 1.15, 0.1]), calme: true, ..Default::default() }); let (id, x, z) = { let o = &t.acteurs[h]; (o.id, o.x, o.z) }; t.dit(json!(["ultime", id, g])); t.son("ultime"); t.jette(26, x, 0.4, z, J { c: &[heros(id).coul, "#ffe27a", "#ffffff"], f: 2, t: 0.26, v: 2., h: 4., g: 1.5, vie: 1.3, ..J0 }); }); c.attends(1.2).await; c.f(|t| { t.acteurs[h].regard = None; t.repos(h); }); }
/// plus rien à râler : il sourit, une fleur lui pousse sur la tête, et il va s'asseoir au bord du chemin
pub async fn calmer(c: &C, r: A) {
    if c.f(|t| t.acteurs[r].calme) { return; } let (chef, i) = c.f(|t| { let o = &mut t.acteurs[r]; o.calme = true; o.cmd = Cmd::default(); let (x, z, i, id) = (o.x, o.z, o.i, o.id); t.vue("duo", r, r); t.son("content"); let (y, k) = (t.hauteur(x, z), t.haut(r)); t.jette(26, x, y + k * 0.7, z, J { c: &["#ff8fb0", "#ffe27a", "#ffffff", "#a9e8d8"], f: 1, t: 0.18, v: 2.4, h: 3., g: 3., vie: 1.4, ..J0 }); t.jette(9, x, y + k, z, J { c: &["#ffe27a"], f: 2, t: 0.26, v: 1.4, h: 2., g: 1., vie: 1.3, ..J0 }); let chef = ronchon(id).chef > 0; let n = (t.p.calmes % 5 + i) & 3; if chef { t.dire(r, "mieux", 0, 1.7); } else { t.dire(r, "merci", n, 1.7); } (chef, i) });
    c.attends(if chef { 2. } else { 1. }).await; c.f(|t| { let x = t.acteurs[r].x0; t.aller(r, x + if chef { 0.4 } else { 0.7 }, if chef { -3.2 } else { -2.9 - i as f64 * 0.15 }, 2.6); });
}
impl Th { pub fn a_calmer(&self) -> Vec<A> { self.r.iter().copied().filter(|r| self.pv(*r) <= 0. && !self.acteurs[*r].calme).collect() } }
pub async fn tour_ronchon(c: &C, r: A) {
    c.f(|t| t.bord()); if debut(c, r).await { return; } let (p, id, d) = c.f(|t| { let d = t.acteurs[r].d.unwrap(); let p = t.c().preparer(d); t.attaque = Some(p.clone()); (p, t.acteurs[r].id, d) });
    if p.n == 0 { let l = c.f(|t| { let l: Vec<A> = p.cibles.iter().map(|d| t.de(*d)).collect(); let q = t.acteurs[l[0]].id; t.dit(json!(["bandeau", "manie", id, p.genre, q, l[0] == r])); l }); manie(c, r, p.genre, l).await; c.f(|t| t.muet()); }
    else {
        let facon = c.f(|t| { t.victimes = p.cibles.iter().map(|d| t.de(*d)).collect(); let v = t.victimes.clone(); let tous = v.len() > 1; let f = t.c().tous[d].facon; t.agi = 0; let ids: Vec<Id> = v.iter().map(|a| t.acteurs[*a].id).collect(); t.dit(json!(["bandeau", "menace", id, f, p.genre, tous || p.genre == "tous", ids])); t.son("alerte"); t.dit(json!(["tour", true])); if tous { let d = t.debout(); t.rang(d); } else { t.devant(v[0]); }
            // ceux qui sont visés sont entourés de rouge, au sol et dans le tableau de bord
            let mut u = 1.; let q = v.clone(); t.vise = Some(t.anime(move |t, dt| { u += dt; if u > 0.38 { u = 0.; for a in &q { let (x, z) = (t.acteurs[*a].x, t.acteurs[*a].z); let y = t.hauteur(x, z); t.onde(x, y + 0.07, z, 1.7, "#ff5a48", false); } } false })); f });
        ronchonne(c, r, facon, p.genre, p.n).await; c.f(|t| { if t.agi < p.n { t.c().tous[d].e.user(); } if let Some(f) = t.vise.take() { f.set(true); } t.muet(); t.rompre(); t.dit(json!(["tour", false])); t.bord(); });
    }
    let n = c.f(|t| { t.attaque = None; t.c().changer(d).filter(|_| t.c().fini().is_none()) }); if let Some(n) = n { c.f(|t| { t.vue("duo", r, r); t.plaintes(true); t.bord(); t.dire(r, &format!("cri-{n}"), 0, 1.7); t.voix("grogne", id); }); c.attends(1.5).await; }
}
#[allow(dead_code)] const _: f64 = PI;
