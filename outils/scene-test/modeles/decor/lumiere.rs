//! La lumière du décor, calculée une fois pour toutes par lancer de rayons : soleil, ciel, rebonds. Le feuillage est un nuage de boules que le jour traverse en s'éteignant.
use super::{feuille::Carte, forme::*}; use crate::geo::*; use std::thread;
/// d'où vient le soleil, et ce qu'il donne à une surface blanche tournée vers lui
pub const VERS: V = V(-0.5557, 0.5771, -0.5985); pub const SOLEIL: C3 = [1.62, 0.90, 0.40];
/// le ciel dans une direction
pub fn ciel(d: V) -> C3 { let y = d.1.max(0.); let a = d.dot(V(-0.075, 0.078, -0.994)).max(0.); let bas = [0.98, 0.56, 0.46]; let haut = [0.30, 0.36, 0.80]; let t = y.sqrt(); let k = 0.9 * a.powi(4); [bas[0] + (haut[0] - bas[0]) * t + k, bas[1] + (haut[1] - bas[1]) * t + k * 0.55, bas[2] + (haut[2] - bas[2]) * t + k * 0.2].map(|v| v * 0.62) }
struct Noeud { min: V, max: V, a: u32, n: u32 }
/// tous les triangles, rangés en boîtes emboîtées
pub struct Monde { tri: Vec<[V; 3]>, coul: Vec<C3>, noeuds: Vec<Noeud>, pub touffes: Vec<(V, f64, C3)>, cases: Vec<Vec<u32>>, /// cases du feuillage de chaque côté
    cote: i64, /// côté d'une case du feuillage, et hauteur où il n'y en a plus
    case: f64, haut: f64 }
impl Monde {
    pub fn nouveau(piles: &[&Pile], touffes: Vec<(V, f64, C3)>, case: f64, haut: f64) -> Monde { Monde::etendu(piles, touffes, case, haut, 18) }
    /// `cote` : cases de côté ; `cote × case` doit couvrir le lieu, centré sur l'origine
    pub fn etendu(piles: &[&Pile], touffes: Vec<(V, f64, C3)>, case: f64, haut: f64, cote: i64) -> Monde {
        let mut t: Vec<([V; 3], C3)> = piles.iter().flat_map(|p| p.tri.iter().map(|t| (t.map(|i| p.pts[i as usize].p), p.pts[t[0] as usize].c))).collect(); let mut noeuds = vec![]; let n = t.len(); diviser(&mut t, 0, n, &mut noeuds);
        let mut cases = vec![vec![]; (cote * cote) as usize]; for (i, (c, r, _)) in touffes.iter().enumerate() { let f = |v: f64| ((v / case).floor() as i64 + cote / 2).clamp(0, cote - 1); for z in f(c.2 - r)..=f(c.2 + r) { for x in f(c.0 - r)..=f(c.0 + r) { cases[(z * cote + x) as usize].push(i as u32); } } }
        Monde { coul: t.iter().map(|t| t.1).collect(), tri: t.into_iter().map(|t| t.0).collect(), noeuds, touffes, cases, cote, case, haut }
    }
    /// ce qu'un rayon rencontre : distance et couleur
    pub fn tirer(&self, o: V, d: V, loin: f64) -> Option<(f64, C3)> {
        if self.noeuds.is_empty() { return None; } let i = V(1. / d.0, 1. / d.1, 1. / d.2); let mut pile = [0u32; 64]; let mut k = 1; let mut pres = loin; let mut vu = None;
        while k > 0 { k -= 1; let q = &self.noeuds[pile[k] as usize]; let (a, b) = ((q.min - o).fois(i), (q.max - o).fois(i)); let t0 = a.0.min(b.0).max(a.1.min(b.1)).max(a.2.min(b.2)).max(0.); let t1 = a.0.max(b.0).min(a.1.max(b.1)).min(a.2.max(b.2)); if t0 > t1 || t0 > pres { continue; }
            if q.n == 0 { pile[k] = q.a; pile[k + 1] = q.a + 1; k += 2; continue; }
            for j in q.a..q.a + q.n { let [a, b, c] = self.tri[j as usize]; let (e, f) = (b - a, c - a); let h = d.croix(f); let g = e.dot(h); if g.abs() < 1e-12 { continue; } let s = o - a; let u = s.dot(h) / g; if !(0. ..=1.).contains(&u) { continue; } let q = s.croix(e); let v = d.dot(q) / g; if v < 0. || u + v > 1. { continue; } let t = f.dot(q) / g; if t > 1e-4 && t < pres { pres = t; vu = Some(j); } }
        } vu.map(|j| (pres, self.coul[j as usize]))
    }
    /// ce qui reste du jour après avoir traversé le feuillage
    pub fn travers(&self, o: V, d: V, loin: f64) -> f64 {
        let mut s = 0.; let mut faire = |c: V, r: f64| { let q = c - o; let m = q.dot(d); let h = r * r - (q.dot(q) - m * m); if h > 0. { let h = h.sqrt(); s += ((m + h).min(loin).max(0.) - (m - h).max(0.)).max(0.) / r.max(0.25); } };
        // on suit le rayon de case en case, vu de dessus, jusqu'au-dessus des arbres
        let fin = loin.min(if d.1 > 0.02 { (self.haut - o.1).max(0.) / d.1 } else { self.case * 7. }); let mut vues = [u32::MAX; 48]; let mut nv = 0; let mut t = 0.; let mut avant = -1; while t <= fin { let p = o + d * t; let n = self.cote; let (x, z) = ((p.0 / self.case).floor() as i64 + n / 2, (p.2 / self.case).floor() as i64 + n / 2); t += self.case * 0.45; if !(0..n).contains(&x) || !(0..n).contains(&z) { continue; } let k = z * n + x; if k == avant { continue; } avant = k; for i in &self.cases[k as usize] { if vues[..nv].contains(i) { continue; } if nv < 48 { vues[nv] = *i; nv += 1; } let (c, r, _) = self.touffes[*i as usize]; faire(c, r); } }
        (-s * 0.75).exp()
    }
    /// part du soleil qui arrive
    pub fn soleil(&self, p: V, n: V) -> f64 { self.vers(p, n, VERS, 60.) }
    /// ce qui arrive en `p` depuis la direction `d`, sur `loin` mètres
    pub fn vers(&self, p: V, n: V, d: V, loin: f64) -> f64 { let o = p + n * 0.012 + d * 0.004; if self.tirer(o, d, loin).is_some() { return 0.; } self.travers(o, d, loin) }
    /// part du ciel visible depuis une face tournée vers `n`
    pub fn ouvert(&self, p: V, n: V, rayons: usize, graine: u64) -> f64 { let r = Rot::selon(n, V(0.3, 0.1, 1.)); let tourne = (graine.wrapping_mul(2654435761) % 6283) as f64 / 1000.; let o = p + n * 0.012; (0..rayons).map(|i| { let u = (i as f64 + 0.5) / rayons as f64; let a = i as f64 * 2.399963 + tourne; let s = u.sqrt(); let d = r * V(s * a.cos(), (1. - u).sqrt(), s * a.sin()); if self.tirer(o, d, 12.).is_some() { 0. } else { self.travers(o, d, 30.) } }).sum::<f64>() / rayons as f64 }
    /// lumière du ciel et des rebonds sur une surface tournée vers `n`
    pub fn ambiance(&self, p: V, n: V, rayons: usize, graine: u64) -> C3 {
        let r = Rot::selon(n, V(0.3, 0.1, 1.)); let mut c = [0.; 3]; let tourne = (graine.wrapping_mul(2654435761) % 6283) as f64 / 1000.; for i in 0..rayons { let u = (i as f64 + 0.5) / rayons as f64; let a = i as f64 * 2.399963 + tourne; let s = u.sqrt(); let d = r * V(s * a.cos(), (1. - u).sqrt(), s * a.sin()); let o = p + n * 0.012;
            let l = match self.tirer(o, d, 14.) { Some((t, k)) => { let f = self.travers(o, d, t); let q = o + d * t; let e = if q.1 < 0.6 { [0.62, 0.42, 0.42] } else { [0.44, 0.34, 0.42] }; [k[0] * e[0] * f, k[1] * e[1] * f, k[2] * e[2] * f] } None => { let f = self.travers(o, d, 40.); let s = if d.1 > -0.02 { ciel(d) } else { [0.26, 0.24, 0.32] }; let v = [0.20, 0.12, 0.13]; [s[0] * f + v[0] * (1. - f), s[1] * f + v[1] * (1. - f), s[2] * f + v[2] * (1. - f)] } }; for k in 0..3 { c[k] += l[k] / rayons as f64; } } c
    }
}
fn diviser(t: &mut [([V; 3], C3)], debut: usize, n: usize, noeuds: &mut Vec<Noeud>) {
    // en largeur : les deux enfants d'un nœud se suivent
    noeuds.push(Noeud { min: NUL, max: NUL, a: 0, n: 0 }); let mut file = vec![(0usize, debut, n)]; while let Some((i, a, n)) = file.pop() { let l = &mut t[a..a + n]; let (mut lo, mut hi) = (V(1e9, 1e9, 1e9), V(-1e9, -1e9, -1e9)); for (q, _) in l.iter() { for p in q { lo = V(lo.0.min(p.0), lo.1.min(p.1), lo.2.min(p.2)); hi = V(hi.0.max(p.0), hi.1.max(p.1), hi.2.max(p.2)); } } noeuds[i].min = lo - V(1e-5, 1e-5, 1e-5); noeuds[i].max = hi + V(1e-5, 1e-5, 1e-5);
        if n <= 4 { noeuds[i].a = a as u32; noeuds[i].n = n as u32; continue; } let d = hi - lo; let axe = if d.0 > d.1 && d.0 > d.2 { 0 } else if d.1 > d.2 { 1 } else { 2 }; let m = |q: &([V; 3], C3)| { let s = q.0[0] + q.0[1] + q.0[2]; [s.0, s.1, s.2][axe] }; l.select_nth_unstable_by(n / 2, |a, b| m(a).total_cmp(&m(b))); let k = noeuds.len(); noeuds[i].a = k as u32; for _ in 0..2 { noeuds.push(Noeud { min: NUL, max: NUL, a: 0, n: 0 }); } file.push((k, a, n / 2)); file.push((k + 1, a + n / 2, n - n / 2)); }
}
/// un travail partagé entre tous les cœurs, sauf un
pub fn partager<T: Sync, R: Send>(l: &[T], f: impl Fn(usize, &T) -> R + Sync) -> Vec<R> { let k = thread::available_parallelism().map_or(4, |n| n.get()).saturating_sub(1).max(1); let m = l.len().div_ceil(k).max(1); thread::scope(|s| { let t: Vec<_> = l.chunks(m).enumerate().map(|(i, b)| { let f = &f; s.spawn(move || b.iter().enumerate().map(|(j, x)| f(i * m + j, x)).collect::<Vec<_>>()) }).collect(); t.into_iter().flat_map(|t| t.join().unwrap()).collect() }) }

/// l'image de lumière du sol : soleil et ciel, vus de dessus. `zone` : coin, puis taille en mètres
pub struct Sol { pub l: usize, pub h: usize, pub rg: Vec<u8> }
pub fn sol(m: &Monde, piles: &[&Pile], cartes: &[Carte], motif: &(dyn Fn(u8, f64, f64) -> f64 + Sync), zone: [f64; 4], (l, h): (usize, usize)) -> Sol {
    // le soleil : chaque triangle, chaque touffe de feuilles projetée au sol, plus floue si elle est haute
    const ETAGES: [(f64, f64); 5] = [(0.5, 0.010), (1.4, 0.022), (3., 0.045), (4.6, 0.075), (99., 0.11)]; let e = l as f64 / zone[2]; let etages: Vec<usize> = (0..ETAGES.len()).collect();
    let couches = partager(&etages, |_, k| { let mut c = vec![0f32; l * h]; let (bas, haut) = (if *k == 0 { -1. } else { ETAGES[k - 1].0 }, ETAGES[*k].0); let place = |p: V| { let q = p - VERS * (p.1 / VERS.1); ((q.0 - zone[0]) * e, (q.2 - zone[1]) * e) };
        for p in piles { for t in &p.tri { let q = t.map(|i| p.pts[i as usize].p); let y = (q[0].1 + q[1].1 + q[2].1) / 3.; if y < bas || y >= haut || q.iter().all(|p| p.1 < 0.012) { continue; } let q = q.map(place); let (x0, x1) = (q.iter().map(|p| p.0).fold(1e9, f64::min), q.iter().map(|p| p.0).fold(-1e9, f64::max)); let (y0, y1) = (q.iter().map(|p| p.1).fold(1e9, f64::min), q.iter().map(|p| p.1).fold(-1e9, f64::max)); if x1 < 0. || y1 < 0. || x0 >= l as f64 || y0 >= h as f64 { continue; } let s = (q[1].0 - q[0].0) * (q[2].1 - q[0].1) - (q[2].0 - q[0].0) * (q[1].1 - q[0].1); if s.abs() < 1e-9 { continue; }
            for y in y0.max(0.) as usize..=(y1.min(h as f64 - 1.)) as usize { for x in x0.max(0.) as usize..=(x1.min(l as f64 - 1.)) as usize { let (px, py) = (x as f64 + 0.5, y as f64 + 0.5); let w = |a: (f64, f64), b: (f64, f64)| ((b.0 - a.0) * (py - a.1) - (b.1 - a.1) * (px - a.0)) / s; if w(q[0], q[1]) >= -0.01 && w(q[1], q[2]) >= -0.01 && w(q[2], q[0]) >= -0.01 { c[y * l + x] = 1.; } } } } }
        for f in cartes { if f.p.1 < bas || f.p.1 >= haut { continue; } let (cx, cy) = place(f.p); let r = f.taille * e * 0.5 * 1.15; if cx + r < 0. || cy + r < 0. || cx - r >= l as f64 || cy - r >= h as f64 { continue; } let (s, k) = f.roule.sin_cos(); for y in (cy - r).max(0.) as usize..=(cy + r).min(h as f64 - 1.) as usize { for x in (cx - r).max(0.) as usize..=(cx + r).min(l as f64 - 1.) as usize { let (u, v) = ((x as f64 + 0.5 - cx) / r, (y as f64 + 0.5 - cy) / r); let (u, v) = (u * k + v * s, -u * s + v * k); if u.abs() > 1. || v.abs() > 1. { continue; } let a = motif(f.motif, u * 0.5 + 0.5, v * 0.5 + 0.5) as f32; let c = &mut c[y * l + x]; *c = 1. - (1. - *c) * (1. - a * 0.62); } } }
        flouter(&mut c, l, h, ETAGES[*k].1 * e); c });
    let mut soleil = vec![1f32; l * h]; for c in &couches { for (s, v) in soleil.iter_mut().zip(c) { *s *= 1. - v; } }
    // le ciel : une image huit fois plus petite, agrandie ensuite
    const Q: usize = 6; let (pl, ph) = (l / Q + 1, h / Q + 1); let pts: Vec<(usize, usize)> = (0..ph).flat_map(|y| (0..pl).map(move |x| (x, y))).collect(); let am = partager(&pts, |i, (x, y)| { let p = V(zone[0] + (*x as f64 + 0.5) * Q as f64 / e, 0., zone[1] + (*y as f64 + 0.5) * Q as f64 / e); let c = m.ambiance(p, HAUT, 96, i as u64); let r = m.ambiance(V(0., 40., 0.), HAUT, 96, 1); ((c[0] + c[1] + c[2]) / (r[0] + r[1] + r[2])).min(1.) as f32 }); let mut am = am; flouter(&mut am, pl, ph, 0.8);
    let mut rg = Vec::with_capacity(l * h * 2); for y in 0..h { for x in 0..l { let (u, v) = ((x as f32 + 0.5) / Q as f32 - 0.5, (y as f32 + 0.5) / Q as f32 - 0.5); let (i, j) = (u.max(0.) as usize, v.max(0.) as usize); let (a, b) = ((u - i as f32).clamp(0., 1.), (v - j as f32).clamp(0., 1.)); let g = |x: usize, y: usize| am[y.min(ph - 1) * pl + x.min(pl - 1)]; let c = (g(i, j) * (1. - a) + g(i + 1, j) * a) * (1. - b) + (g(i, j + 1) * (1. - a) + g(i + 1, j + 1) * a) * b; rg.push((soleil[y * l + x].clamp(0., 1.) * 255.).round() as u8 & 0xfe); rg.push((c * 255.).round() as u8 & 0xfe); } } Sol { l, h, rg }
}
pub fn flouter(c: &mut [f32], l: usize, h: usize, s: f64) { let r = (s * 2.5).ceil() as isize; if r < 1 { return; } let k: Vec<f32> = (-r..=r).map(|i| (-(i * i) as f64 / (2. * s * s)).exp() as f32).collect(); let t: f32 = k.iter().sum(); let a = c.to_vec(); let mut b = vec![0f32; c.len()]; for y in 0..h { for x in 0..l { let mut v = 0.; for (i, k) in k.iter().enumerate() { let q = (x as isize + i as isize - r).clamp(0, l as isize - 1) as usize; v += a[y * l + q] * k; } b[y * l + x] = v / t; } } for y in 0..h { for x in 0..l { let mut v = 0.; for (i, k) in k.iter().enumerate() { let q = (y as isize + i as isize - r).clamp(0, h as isize - 1) as usize; v += b[q * l + x] * k; } c[y * l + x] = v / t; } } }
