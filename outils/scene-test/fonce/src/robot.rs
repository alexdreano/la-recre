//! Un coureur qui réfléchit : il explore tous les états possibles. Il joue tout seul, et ses essais prouvent que le parcours se franchit toujours.
use crate::{parcours::{Genre, Ob, Parcours}, physique::*}; use std::collections::{HashMap, HashSet};
use Ordre::*; pub const ACTES: [Ordre; 5] = [Rien, Gauche, Droite, Saute, Baisse];
/// un état, et le premier ordre qui y mène
pub type Etats = Vec<(Coureur, Ordre)>;
/// tous les états atteignables après `d` secondes
pub fn etendre(p: &Parcours, casse: Option<&HashSet<u32>>, f: &Etats, d: f64, premier: bool) -> Etats {
    let s = f[0].0.s; let obs: Vec<Ob> = p.obs.iter().filter(|o| o.s < s + 46. && o.s + o.long > s - 4. && (o.s < s + 12. || o.t == Genre::Boule)).copied().collect(); let piste = Piste { obs: &obs, fruits: &[], objets: &[], casse }; let mut rangs = HashMap::new(); let mut r: Etats = vec![];
    for (j, a0) in f { for a in if j.vol > 0. { &ACTES[..1] } else { &ACTES[..] } { if *a == Gauche && j.l < 0 || *a == Droite && j.l > 0 { continue; } let mut k = *j; if *a != Rien { k.ordre(*a); } let mut t = 0.; while t < d - 1e-9 && !k.fin { k.pas(&piste, PAS, None); t += PAS; } if k.fin { continue; }
        let q = if premier { *a } else { *a0 }; match rangs.get(&k.cle()) { Some(i) => { let i: usize = *i; if r[i].1 != Rien && q == Rien { r[i] = (k, q); } } None => { rangs.insert(k.cle(), r.len()); r.push((k, q)); } } } } r
}
/// l'ordre à donner maintenant ; `vue` : secondes d'avance
pub fn conseil(p: &Parcours, j: &Coureur, casse: &HashSet<u32>, vue: f64) -> Ordre { let mut f = vec![(*j, Rien)]; let mut t = 0.; while t < vue { let g = etendre(p, Some(casse), &f, 0.1, t == 0.); if g.is_empty() { break; } f = g; t += 0.1; } f.iter().find(|e| e.1 == Rien).unwrap_or(&f[0]).1 }
#[cfg(test)] mod essais { use super::*; use crate::parcours::*;
    /// on suit tous les états possibles d'un coureur sans aucune aide, qui ne décide que cinq fois par seconde. Si l'ensemble se vide, le parcours est injuste
    fn course(g: u64, m: f64) -> (usize, usize, Vec<String>) {
        let mut p = Parcours::nouveau(g, g as usize % 5); let mut dit = vec![]; let mut f = vec![(Coureur::nouveau(), Rien)]; let (mut s, mut vu, mut serre, mut vols) = (0., 0., 999, 0);
        while s < m {
            p.jusque(s + VUE); p.oublier(s); f = etendre(&p, None, &f, 0.2, false); if f.is_empty() { dit.push(format!("graine {g} : bloqué à {s:.0} m ({:.1} m/s) {:?}", vitesse(s), p.obs.iter().filter(|o| o.s > s - 5. && o.s < s + 25.).map(|o| (o.t, o.s, o.l)).collect::<Vec<_>>())); break; } s = f[0].0.s; if s > 60. { serre = serre.min(f.len()); }
            // parapluie et pastèque géante : la sortie est-elle possible depuis les trois voies ?
            for o in p.objets.clone() { if o.s > vu && o.s <= s && matches!(o.k, Surprise::Parapluie | Surprise::Melon) { vols += 1; p.jusque(o.s + vitesse(o.s) * 12.); for l in -1..=1 { let mut e = vec![(Coureur::lance(o.s, l, o.k == Surprise::Parapluie), Rien)]; while !e.is_empty() && e[0].0.s < o.s + vitesse(o.s) * 9. { e = etendre(&p, None, &e, 0.2, false); } if e.is_empty() { dit.push(format!("graine {g} : {:?} pris à {:.0} m, voie {l} : pas de sortie", o.k, o.s)); } } } } vu = s;
        } (serre, vols, dit)
    }
    #[test] fn le_parcours_se_franchit_toujours() { let r: Vec<_> = std::thread::scope(|t| (1..=12).map(|g| t.spawn(move || course(g, 5000.))).collect::<Vec<_>>().into_iter().map(|h| h.join().unwrap()).collect()); eprintln!("12 courses de 5 km, {} vols et pastèques géantes, au plus serré {} états possibles", r.iter().map(|r| r.1).sum::<usize>(), r.iter().map(|r| r.0).min().unwrap()); let dit: Vec<_> = r.iter().flat_map(|r| &r.2).collect(); assert!(dit.is_empty(), "{dit:#?}"); }
}
