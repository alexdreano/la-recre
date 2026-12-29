//! D'une forme à un filet de triangles : un point par case traversée, posé sur la surface, puis réparti régulièrement.
use super::champ::pente;
use crate::geo::*;
use std::{collections::HashMap, thread};

pub struct Filet { pub p: Vec<V>, pub n: Vec<V>, pub t: Vec<[u32; 3]> }
type Forme<'a> = &'a (dyn Fn(V) -> f64 + Sync);

/// `pas` : côté d'une case. `detente` : combien de fois les points sont écartés les uns des autres
pub fn mailler(f: Forme, min: V, max: V, pas: f64, detente: usize) -> Filet {
    // des mailles assez larges pour rester léger au téléphone : quatorze couches de poils les redessinent
    let pas = pas * if pas > 0.0062 { 1.36 } else { 1.2 };
    let n = [((max.0 - min.0) / pas) as usize + 2, ((max.1 - min.1) / pas) as usize + 2, ((max.2 - min.2) / pas) as usize + 2]; let au = |x: usize, y: usize, z: usize| (z * n[1] + y) * n[0] + x;
    let place = |x: usize, y: usize, z: usize| min + V(x as f64, y as f64, z as f64) * pas;
    let mut d = vec![0f64; n[0] * n[1] * n[2]]; let tranche = n[0] * n[1]; let fils = thread::available_parallelism().map_or(4, |n| n.get());
    thread::scope(|s| { for (k, bloc) in d.chunks_mut(tranche * n[2].div_ceil(fils)).enumerate() { let z0 = k * n[2].div_ceil(fils); s.spawn(move || for (i, v) in bloc.iter_mut().enumerate() { let z = z0 + i / tranche; let r = i % tranche; *v = f(place(r % n[0], r / n[0], z)); }); } });
    let (mut p, mut cases) = (vec![], HashMap::new()); const COINS: [[usize; 3]; 8] = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
    for z in 0..n[2] - 1 { for y in 0..n[1] - 1 { for x in 0..n[0] - 1 {
        let v = COINS.map(|c| d[au(x + c[0], y + c[1], z + c[2])]); let dedans = v.iter().filter(|v| **v < 0.).count(); if dedans == 0 || dedans == 8 { continue; }
        let (mut s, mut k) = (NUL, 0.); for a in 0..8 { for b in 0..3 { let c = a | 1 << b; if c != a && (v[a] < 0.) != (v[c] < 0.) { let t = v[a] / (v[a] - v[c]); let q = |i: usize| V(COINS[i][0] as f64, COINS[i][1] as f64, COINS[i][2] as f64); s += q(a).vers(q(c), t); k += 1.; } } }
        cases.insert(au(x, y, z), p.len() as u32); p.push(place(x, y, z) + s * (pas / k));
    } } }
    let mut t = vec![]; let pas_de = [1, n[0], n[0] * n[1]];
    for z in 1..n[2] - 1 { for y in 1..n[1] - 1 { for x in 1..n[0] - 1 { let i = au(x, y, z); for a in 0..3 {
        let j = i + pas_de[a]; if (d[i] < 0.) == (d[j] < 0.) { continue; } let (u, v) = (pas_de[(a + 1) % 3], pas_de[(a + 2) % 3]); let c = [i - u - v, i - v, i, i - u].map(|k| cases.get(&k).copied()); let [Some(a), Some(b), Some(c), Some(e)] = c else { continue };
        let q = if d[i] < 0. { [a, b, c, e] } else { [a, e, c, b] }; let l = |i: u32, j: u32| (p[i as usize] - p[j as usize]).long(); if l(q[0], q[2]) < l(q[1], q[3]) { t.push([q[0], q[1], q[2]]); t.push([q[0], q[2], q[3]]); } else { t.push([q[0], q[1], q[3]]); t.push([q[1], q[2], q[3]]); }
    } } } }
    let mut voisins: Vec<Vec<u32>> = vec![vec![]; p.len()]; for q in &t { for i in 0..3 { let (a, b) = (q[i], q[(i + 1) % 3]); if !voisins[a as usize].contains(&b) { voisins[a as usize].push(b); } if !voisins[b as usize].contains(&a) { voisins[b as usize].push(a); } } }
    let poser = |q: V| { let mut q = q; for _ in 0..4 { let v = f(q); let g = pente(&f, q); let l = g.dot(g); if l < 1e-6 { break; } q += (g * (-v / l)).au_plus(pas); } q };
    for tour in 0..=detente {
        if tour > 0 { let c: Vec<V> = voisins.iter().enumerate().map(|(i, v)| if v.is_empty() { p[i] } else { p[i].vers(v.iter().fold(NUL, |s, j| s + p[*j as usize]) * (1. / v.len() as f64), 0.6) }).collect(); p = c; }
        let m = p.len().div_ceil(fils).max(1); thread::scope(|s| { for b in p.chunks_mut(m) { let poser = &poser; s.spawn(move || for q in b { *q = poser(*q); }); } });
    }
    let n = p.iter().map(|q| pente(&f, *q).unit()).collect(); Filet { p, n, t }
}
/// une grille courbe, fermée ou non : `f(u, v)` de 0 à 1
pub fn nappe(nu: usize, nv: usize, f: impl Fn(f64, f64) -> V) -> Filet {
    let mut p = vec![]; for j in 0..=nv { for i in 0..=nu { p.push(f(i as f64 / nu as f64, j as f64 / nv as f64)); } } let mut t = vec![]; let l = nu as u32 + 1;
    for j in 0..nv as u32 { for i in 0..nu as u32 { let a = j * l + i; t.push([a, a + l + 1, a + 1]); t.push([a, a + l, a + l + 1]); } }
    let mut n = vec![NUL; p.len()]; for q in &t { let [a, b, c] = q.map(|i| p[i as usize]); let v = (b - a).croix(c - a); for i in q { n[*i as usize] += v; } } let n = n.into_iter().map(|v| v.unit()).collect(); Filet { p, n, t }
}
/// moyenne de proche en proche d'une valeur portée par chaque point
pub fn lisser(t: &[[u32; 3]], v: &mut [Vec<f64>], tours: usize) {
    for _ in 0..tours { let mut s: Vec<Vec<f64>> = v.to_vec(); let mut k = vec![1.; v.len()]; for q in t { for i in 0..3 { let (a, b) = (q[i] as usize, q[(i + 1) % 3] as usize); for c in 0..v[a].len() { s[a][c] += v[b][c]; s[b][c] += v[a][c]; } k[a] += 1.; k[b] += 1.; } } for (i, r) in v.iter_mut().enumerate() { for c in 0..r.len() { r[c] = s[i][c] / k[i]; } } }
}
