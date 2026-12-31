//! Comment chaque objet s'éveille et vit. `k` va de 0 (endormi) à 1 avec un petit rebond, `t` est le temps écoulé depuis l'éveil.
//! `e.piv` : les pivots, dans l'ordre où l'objet a été bâti.
use crate::{air::Air, monde::Elem, COUL}; use libm::{cos, sin}; use std::f64::consts::{PI, TAU}; use vivant::*;
fn col(i: f64) -> [f64; 3] { teinte(COUL[(i.floor() as i64).rem_euclid(7) as usize]) }
fn hasard(de: &mut De) -> [f64; 3] { col(de.un() * 7.) }
/// vrai n fois par seconde
fn rythme(e: &mut Elem, dt: f64, n: f64) -> bool { e.r += dt * n; if e.r < 1. { return false; } e.r -= 1.; true }
fn saute(e: &Elem, m: &mut Monde, t: f64, h: f64, d: f64) { let u = (t / d).rem_euclid(1.); m[e.corps].p.1 = if u < 0.6 { sin(u / 0.6 * PI) * h } else { 0. }; }
fn fract(v: f64) -> f64 { v.rem_euclid(1.) }
#[allow(clippy::many_single_char_names)]
pub fn animer(e: &mut Elem, m: &mut Monde, dt: f64, air: &mut Air, de: &mut De) {
    let (k, t, a, v) = (e.k, e.t, e.a, e.v); let c = e.piv.first().copied().unwrap_or(e.corps); let p = |i: usize| e.piv[i]; let co = e.corps; let vif = k > 0.5; let cote = |i: usize| if i > 0 { 1. } else { -1. };
    let blanc = [1.; 3];
    match e.sorte.as_str() {
        /* ── Le village ── */
        "moulin" => m[c].r.2 -= dt * 1.5 * k,
        "maison" => { let v = v % 3; let (h, l, f) = ([1.5, 1.9, 1.3][v], [2.1, 1.7, 2.4][v], if v == 1 { 1.35 } else { 1. }); m[c].p.1 = h - 0.05 + sin((t * 1.6).min(1.) * PI).max(0.) * 0.5; m[c].r.2 = sin(t * 3.) * 0.02 * k; if vif && rythme(e, dt, 2.2) { let o = m.du_monde(c, V(l * 0.27, 1.5 * f, -0.35)); air.goutte(o, V(de.entre(-0.1, 0.1), 0.8, de.entre(-0.1, 0.1)), hasard(de), 0.13, 2.2, -0.12, 1.4); } }
        "arbre" => { m[c].r.2 = sin(t * 1.7 + a) * 0.07 * k; m[c].r.0 = cos(t * 1.3 + a) * 0.05 * k; }
        "fleur" => { for i in 0..[8, 6, 10][v % 3] { m[p(2 + 2 * i)].r.0 = mel(-1.25, -0.12 + sin(t * 2. + i as f64) * 0.04, k); } m[c].r.0 = mel(0.25, 0.75, k); m[c].r.2 = sin(t * 1.5 + a) * 0.12 * k; }
        "mouton" => { saute(e, m, t + a, 0.55 * k, 1.5); m[p(1)].r.2 = sin(t * 2.1) * 0.14 * k; m[p(1)].r.0 = mel(0.45, 0., k); let y = m[co].p.1; for i in 0..4 { m[p(2 + i)].r.0 = y * if i < 2 { -0.9 } else { 0.9 }; } }
        "oiseau" => { let q = b01(t / 1.6); let w = q * q * (3. - 2. * q); let b = t * 0.9; for i in 0..2 { m[p(1 + i)].r.2 = cote(i) * mel(-1.25, sin(t * 13.) * 0.75, b01(k)); } m[co].p = V((cos(b) - 1.) * 1.7 * w, w * 1.7 + sin(t * 2.2) * 0.2 * w, sin(b) * 1.7 * w); m[co].r = V(0., -b * w, -0.3 * w); }
        "nuage" => { m[co].p = V(sin(t * 0.5) * 0.8 * k, sin(t * 1.1) * 0.15 * k, 0.); if vif && rythme(e, dt, 14.) { let x = de.entre(-1.4, 1.4); let o = m.du_monde(co, V(x, -0.5, de.entre(-0.4, 0.4))); air.goutte(o, V(0., -1., 0.), col((x + 1.4) / 2.8 * 7.), 0.06, 1.6, -7., 0.); } }
        "fontaine" => if vif && rythme(e, dt, 34.) { let (b, s) = (de.entre(0., 6.28), de.entre(0.5, 0.95)); let o = m.du_monde(co, V(0., 2.5, 0.)); air.goutte(o, V(cos(b) * s, de.entre(2.4, 3.1), sin(b) * s), col(t * 0.8 + b), 0.065, 1.15, -6., 0.); },
        "champignon" => { let s = sin(t * 5. + a) * 0.07 * k; m[c].e = V(1. + s, 1. - s, 1. + s); m[c].p.1 = 0.82 + s * 0.6; m[c].r.2 = sin(t * 2.5 + a) * 0.1 * k; }
        "escargot" => { m[co].p.2 = sin(t * 0.5) * 0.5 * k; m[p(1)].r.0 = mel(0.5, sin(t * 1.3) * 0.1, k); }
        "clocher" => { m[c].r.2 = sin(t * 4.) * 0.6 * k * if t < 6. { 1. } else { 0.35 }; for i in 0..4 { m[p(3 + 3 * i)].r.2 = -t * 1.4 * k; m[p(2 + 3 * i)].r.2 = -0.9 - t * 0.12 * k; } }
        /* ── La mer ── */
        "phare" => { m[c].r.1 += dt * 1.1; for x in &e.libre { m.regler(*x, "opacity", &[0.2 * b01(k)]); } for n in m[c].enfants.clone() { m[n].vu = k > 0.02; } }
        "voilier" => { m[co].r.2 = sin(t * 1.6 + a) * 0.1 * k; m[co].r.0 = cos(t * 1.2 + a) * 0.07 * k; m[co].p.1 = sin(t * 1.4 + a) * 0.1 * k; m[c].r.1 = sin(t * 0.8) * 0.25 * k; }
        "baleine" => { m[p(1)].r.0 = sin(t * 2.4) * 0.3 * k; m[c].p.1 = 0.75 + sin(t * 1.2) * 0.16 * k; m[c].r.0 = sin(t * 1.2 + 1.) * 0.06 * k; for i in 0..2 { m[p(2 + i)].r.2 = cote(i) * sin(t * 2.) * 0.3 * k; } if vif && t % 3. < 1.5 && rythme(e, dt, 46.) { let (b, s) = (de.entre(0., 6.28), de.entre(0.2, 0.8)); let o = m.du_monde(c, V(0., 1.12, 0.25)); air.goutte(o, V(cos(b) * s, de.entre(3., 4.2), sin(b) * s), col(t * 2. + b), 0.08, 1.3, -6.5, 0.); } }
        "palmier" => { m[co].r.2 = sin(t * 1.3 + a) * 0.05 * k; m[c].r.0 = sin(t * 1.9 + a) * 0.1 * k; m[c].r.2 = cos(t * 1.6 + a) * 0.1 * k; }
        "crabe" => { m[co].p.0 = sin(t * 1.3) * 0.7 * k; m[c].p.1 = 0.5 + sin(t * 9.).abs() * 0.05 * k; for i in 0..2 { m[p(1 + i)].r.0 = -sin(t * 4. + i as f64).abs() * 0.6 * k; } }
        "etoile" => { saute(e, m, t + a, 0.7 * k, 1.8); m[co].r.1 = t * 1.2 * k; }
        "parasol" => { for i in 0..8 { m[p(2 + 2 * i)].r.0 = mel(0.72, 0.02, k); } m[c].r.1 = t * 0.5 * k; }
        "chateau" => m[c].r.1 = sin(t * 2.) * 0.5,
        "ballon" => { let u = fract(t * 0.9); m[co].p.1 = 4. * u * (1. - u) * 1.5 * k; m[c].r.0 += dt * 2. * k; m[c].r.2 += dt * k; }
        "tortue" => { for i in 0..4 { m[p(2 + i)].r.1 = sin(t * 3. + if i % 3 > 0 { 0. } else { PI }) * 0.5 * k; } m[p(1)].p.2 = mel(0.62, 0.95, k); m[p(1)].r.1 = sin(t * 1.1) * 0.3 * k; m[co].p.2 = sin(t * 0.6) * 0.6 * k; }
        "poisson" => { let u = fract(t * 0.5 + 0.02); let d = u < 0.5; m[p(1)].r.1 = sin(t * 12.) * 0.5 * k; m[co].p.1 = if d { sin(u * TAU) * 2.1 * k } else { 0. }; m[co].r.0 = if d { -cos(u * TAU) * 0.9 * k } else { 0. }; if vif && u < 0.06 && rythme(e, dt, 90.) { let o = m.du_monde(co, V(0., 0., 0.)); air.goutte(o, V(de.entre(-1., 1.), de.entre(1., 2.5), de.entre(-1., 1.)), blanc, 0.06, 0.7, -7., 0.); } }
        "coquillage" => m[c].r.0 = -0.85 * k - sin(t * 2.).max(0.) * 0.12 * k,
        /* ── La fête ── */
        "manege" => { m[c].r.1 += dt * 0.9 * k; for i in 0..5 { m[p(2 + 2 * i)].p.1 = 0.75 + sin(t * 2.4 + i as f64 * 1.3) * 0.32 * k; } }
        "roue" => { m[c].r.2 += dt * 0.55 * k; let r = m[c].r.2; for i in 0..8 { m[p(1 + i)].r.2 = -r + sin(t * 2. + i as f64) * 0.1 * k; } }
        "chapiteau" => { m[c].e.1 = 1. + sin(t * 3.) * 0.05 * k; m[p(1)].r.1 = sin(t * 2.) * 0.5; if vif && t % 4. < 0.5 && rythme(e, dt, 50.) { let o = m.du_monde(c, V(0., 2., 0.)); air.goutte(o, V(de.entre(-1.6, 1.6), de.entre(2., 4.), de.entre(-1.6, 1.6)), hasard(de), 0.07, 1.6, -4., 0.); } }
        "montgolfiere" => { let w = b01(t / 3.); let s = w * w * (3. - 2. * w); m[co].p = V(sin(t * 0.35) * 1.2 * s, 2. * s + sin(t * 0.9) * 0.25 * s, (1. - cos(t * 0.35)) * 0.5 * s); m[c].r.1 = t * 0.3 * k; m[c].r.2 = sin(t * 1.1) * 0.05 * s; }
        "elephant" => { for i in 0..2 { m[p(2 + i)].r.1 = cote(i) * sin(t * 3.) * 0.4 * k; } let h = sin(t * 1.3).max(0.); let r = p(4); m[r].r.0 = -h * 1.1 * k; m[p(1)].r.2 = sin(t * 1.7) * 0.08 * k; if vif && h > 0.8 && rythme(e, dt, 34.) { let o = m.du_monde(r, V(0., -0.3, 1.05)); let b = m.du_monde(r, V(0., 0.1, 1.9)) - o; air.goutte(o, V(b.0 * 2.4 + de.entre(-0.4, 0.4), b.1 * 2.4 + 2., b.2 * 2.4 + de.entre(-0.4, 0.4)), hasard(de), 0.075, 1.3, -6., 0.); } }
        "cadeau" => { let h = 1.15; let r = p(1); m[c].r.0 = -1.15 * k; m[r].vu = k > 0.02; m[r].p.1 = h - 0.6 + sin(t * 2.6).abs() * 0.8 * k; if vif && t < 1.6 && rythme(e, dt, 60.) { let o = m.du_monde(co, V(0., h, 0.)); air.goutte(o, V(de.entre(-1.5, 1.5), de.entre(3., 5.), de.entre(-1.5, 1.5)), hasard(de), 0.07, 1.5, -6., 0.); } }
        "sucette" => { m[c].r.1 += dt * 1.8 * k; m[co].r.2 = sin(t * 2. + a) * 0.09 * k; }
        "train" => { let u = sin(t * 0.8) * 1.1 * k; for i in 1..7 { m[p(i)].r.0 = u * 2.4; } m[co].p.2 = u; m[c].p.1 = 0.3 + sin(t * 8.).abs() * 0.035 * k; if vif && rythme(e, dt, 4.) { let o = m.du_monde(c, V(0., 1.8, 0.85)); air.goutte(o, V(de.entre(-0.1, 0.1), 1.1, de.entre(-0.1, 0.1)), hasard(de), 0.15, 1.8, -0.2, 1.6); } }
        "glace" => { m[c].r.2 = sin(t * 3. + a) * 0.1 * k; saute(e, m, t, 0.35 * k, 1.1); }
        "grappe" => for i in 0..7 { let (n, x) = (p(i), i as f64); m[n].r.0 = sin(t * 1.4 + x) * 0.1 * k; m[n].r.2 = cos(t * 1.2 + x * 2.) * 0.1 * k; m[n].e.1 = 1. + 0.12 * k + sin(t * 1.8 + x) * 0.05 * k; },
        "tambour" => for i in 0..2 { m[p(i)].r.2 = -cote(i) * sin(t * 7. + i as f64 * PI).max(0.) * 0.7 * k; },
        /* ── La petite planète ── */
        "fusee" => { let u = (t % 9.) / 9.; let h = if u < 0.5 { sin(u * TAU) } else { 0. }; m[co].p.1 = h * h * 3.6 * k; m[c].r.2 = if u > 0.02 && u < 0.5 { sin(t * 9.) * 0.015 } else { 0. }; m[c].r.1 = u * 6.28 * k; if vif && u < 0.47 && rythme(e, dt, 50.) { let o = m.du_monde(c, V(0., -0.2, 0.)); let d = m.du_monde(c, V(0., -1.2, 0.)) - o; let mut x = || de.entre(-0.5, 0.5); let q = V(d.0 * 3. + x(), d.1 * 3. + x(), d.2 * 3. + x()); air.goutte(o, q, col(de.entre(0., 3.)), 0.17, 0.7, 0., -0.8); } }
        "soucoupe" => { m[co].r.1 = sin(t * 0.8) * 0.6 * k; m[co].r.2 = sin(t * 2.2) * 0.16 * k; m[co].p = V(sin(t * 0.9) * 0.9 * k, sin(t * 1.8) * 0.25 * k, cos(t * 0.9) * 0.4 * k); }
        "saturne" => { m[c].r.1 = t * 0.7 * k; m[c].r.2 = 0.35 + sin(t) * 0.12 * k; m[co].p.1 = sin(t * 1.2) * 0.2 * k; }
        "lune" => { m[co].r.2 = sin(t * 1.1) * 0.25 * k; m[co].p.1 = sin(t * 0.9) * 0.15 * k; if vif && rythme(e, dt, 3.) { let o = m.du_monde(co, V(de.entre(-0.6, 0.6), de.entre(-0.6, 0.6), 0.3)); air.goutte(o, V(de.entre(-0.3, 0.3), 0.5, de.entre(-0.3, 0.3)), teinte("#fff3b0"), 0.05, 1.6, 0., 0.); } }
        "astre" => { m[co].r.2 = sin(t * 2. + a) * 0.35 * k; m[co].r.1 = if t < 1. { t * TAU } else { 0. }; m[co].p.1 = sin(t * 3.4 + a) * 0.16 * k; }
        "cristal" => { let l = hsl((t * 0.12) % 1., 0.9, 0.1 * b01(k)); for x in &e.mat { m.regler(*x, "emissive", &l); } if vif && rythme(e, dt, 2.5) { let o = m.du_monde(co, V(de.entre(-0.4, 0.4), de.entre(0.6, 1.8), de.entre(-0.4, 0.4))); air.goutte(o, V(0., 0.4, 0.), blanc, 0.045, 1.2, 0., 0.); } }
        "martien" => { saute(e, m, t + a, 0.45 * k, 0.9); for i in 0..2 { m[p(1 + i)].r.2 = cote(i) * (0.6 + sin(t * 8.) * 0.5) * k * 1.6; } for n in &e.piv[3..] { m[*n].r.2 = sin(t * 6.) * 0.35 * k; } m[c].r.1 = sin(t * 1.6) * 0.4 * k; }
        "antenne" => { m[c].r.1 = t * 0.8 * k; if let Some(l) = e.details.first() { m[l.n].taille(1. + sin(t * 6.).max(0.) * 0.5 * k); } }
        "bulles" => { for i in 0..4 { m[p(i)].taille(1. + sin(t * 2.4 + i as f64 * 1.6) * 0.1 * k); } m[co].r.2 = sin(t * 1.2 + a) * 0.06 * k; }
        "volcan" => if vif && t % 2.6 < 1.1 && rythme(e, dt, 40.) { let o = m.du_monde(co, V(0., 1.8, 0.)); let d = m.du_monde(co, V(de.entre(-0.45, 0.45), 2.8, de.entre(-0.45, 0.45))) - o; air.goutte(o, d * 3.6, hasard(de), 0.11, 1.4, -5., 0.); },
        _ => {}
    }
}
/// teinte, saturation, clarté, sans autre conversion
pub fn hsl(h: f64, s: f64, l: f64) -> [f64; 3] { if s == 0. { return [l; 3]; } let p = if l <= 0.5 { l * (1. + s) } else { l + s - l * s }; let q = 2. * l - p; let f = |t: f64| { let t = t.rem_euclid(1.); if t < 1. / 6. { q + (p - q) * 6. * t } else if t < 0.5 { p } else if t < 2. / 3. { q + (p - q) * 6. * (2. / 3. - t) } else { q } }; [f(h + 1. / 3.), f(h), f(h - 1. / 3.)] }
/// la teinte d'une couleur, telle qu'on l'écrit
pub fn ton([r, g, b]: [f64; 3]) -> f64 { let (a, z) = (r.max(g).max(b), r.min(g).min(b)); if a == z { return 0. } let d = a - z; (if a == r { (g - b) / d + if g < b { 6. } else { 0. } } else if a == g { (b - r) / d + 2. } else { (r - g) / d + 4. }) / 6. }
