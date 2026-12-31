//! Quelles images un programme de sommets lit vraiment. Dans Safari, avoir le droit d'en lire une lui coûte 0,2 à 0,3 seconde de traduction, même s'il n'y touche jamais : ce droit n'est donné qu'à ceux qui s'en servent.
use std::collections::{HashMap, HashSet};
/// les morceaux d'un programme, sans ses commentaires : fonctions, structures, variables, constantes
fn morceaux(t: &str) -> Vec<&str> {
    let o = t.as_bytes(); let mut l = vec![]; let (mut i, mut debut, mut n) = (0, None, 0usize);
    while i < o.len() {
        if o[i..].starts_with(b"//") { while i < o.len() && o[i] != b'\n' { i += 1; } continue; } if o[i..].starts_with(b"/*") { i = t[i..].find("*/").map_or(o.len(), |k| i + k + 2); continue; }
        if !o[i].is_ascii_whitespace() && debut.is_none() { debut = Some(i); }
        match o[i] { b'{' => n += 1, b'}' => { n = n.saturating_sub(1); if n == 0 { if let Some(d) = debut.take() { l.push(&t[d..=i]); } } } b';' if n == 0 => { if let Some(d) = debut.take() { l.push(&t[d..=i]); } } _ => {} } i += 1;
    } l
}
/// les noms d'un texte ; pas les champs ni ce qu'on déclare (`V.ombre`, `ombre: f32` : rien à voir avec la fonction `ombre`)
fn mots(t: &str) -> impl Iterator<Item = &str> {
    let mut i = 0; std::iter::from_fn(move || { let o = t.as_bytes(); let nom = |c: u8| c.is_ascii_alphanumeric() || c == b'_' || c > 127; loop {
        while i < o.len() && !nom(o[i]) { i += 1; } if i >= o.len() { return None; } let d = i; while i < o.len() && nom(o[i]) { i += 1; }
        let apres = o[i..].iter().find(|c| !c.is_ascii_whitespace()); if o[d].is_ascii_digit() || d > 0 && o[d - 1] == b'.' || apres == Some(&b':') { continue; } return Some(&t[d..i]); } })
}
/// ce que déclare un morceau : son nom, et son groupe si c'est une image ou un échantillonneur
fn declare(m: &str) -> Option<(&str, Option<u32>)> {
    let tete = &m[..m.find('{').unwrap_or(m.len())]; let mut l = mots(tete); while let Some(x) = l.next() { match x {
        "const" | "override" => { let r = tete[tete.find(x).unwrap() + x.len()..].trim_start(); return Some((&r[..r.find(|c: char| !(c.is_alphanumeric() || c == '_')).unwrap_or(r.len())], None)); } "fn" | "struct" | "alias" => return l.next().map(|n| (n, None)),
        "var" => { let k = tete.find("var").unwrap() + 3; let r = tete[k..].trim_start(); let r = if r.starts_with('<') { &r[r.find('>')? + 1..] } else { r }; let n = r.trim_start(); let n = &n[..n.find(|c: char| !(c.is_alphanumeric() || c == '_')).unwrap_or(n.len())]; let image = r.contains("texture_") || r.contains("sampler"); return Some((n, image.then(|| tete.find("@group(").and_then(|g| tete[g + 7..].split(')').next()?.trim().parse().ok())).flatten())); } _ => {} } } None
}
/// les groupes où cette entrée lit au moins une image
pub fn groupes(t: &str, entree: &str) -> HashSet<u32> {
    let l: HashMap<&str, (&str, Option<u32>)> = morceaux(t).into_iter().filter_map(|m| declare(m).map(|(n, g)| (n, (m, g)))).collect(); let mut vus = HashSet::new(); let mut pile = vec![entree]; let mut r = HashSet::new();
    while let Some(n) = pile.pop() { if !vus.insert(n) { continue; } let Some((m, g)) = l.get(n) else { continue }; if let Some(g) = g { r.insert(*g); continue; } let mut m = *m; while !m.is_empty() { let a = m.find("//").into_iter().chain(m.find("/*")).min().unwrap_or(m.len()); pile.extend(mots(&m[..a]).filter(|x| l.contains_key(x))); m = &m[a..]; if m.starts_with("//") { m = m.find('\n').map_or("", |k| &m[k..]); } else if m.starts_with("/*") { m = m.find("*/").map_or("", |k| &m[k + 2..]); } } } r
}
#[cfg(test)] mod essais { use super::groupes;
    #[test] fn seules_les_images_lues() {
        let t = "// tT\nstruct A { x: vec4f, lit: vec4f } /* { */ @group(0) @binding(0) var<uniform> V: A;\n@group(0) @binding(1) var tT: texture_2d<f32>; @group(1) @binding(2)\nvar s: sampler; const K = 2.;\nfn lit(p: vec2f) -> f32 { return textureLoad(tT, vec2i(p), 0).x * K; }\nfn rien() -> f32 { return V.x.x; } // lit(\n@vertex fn vs() -> @builtin(position) vec4f { return vec4f(rien()) + V.lit; /* lit( */ }\n@vertex fn vent() -> @builtin(position) vec4f { return vec4f(lit(vec2f(0.))); }\n@fragment fn fs() -> @location(0) vec4f { return textureSample(tT, s, vec2f(0.)); }";
        assert!(groupes(t, "vs").is_empty()); assert_eq!(groupes(t, "vent"), [0].into()); assert_eq!(groupes(t, "fs"), [0, 1].into());
    }
}
