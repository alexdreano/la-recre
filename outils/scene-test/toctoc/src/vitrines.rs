//! Les villages montrés à l'accueil, un par île. Chaque mot est une case : objet, taille, couleur (m31 : maison de 3 étages, couleur 1).
use crate::regles::*;
const SOLS: [&str; 4] = [
    "............ ...222##.... ..23322##... ..223321###. .1122211111. .11111111111 .11111111111 .1~~1111111. .1~~~111111. ..11~1111... ...11111.... ............",
    "............ ....11.11... ..11111111.. ..1222111... .1222211.11. .1111111111. ..1111~~111. ..111~~~111. .1111~~111.. .111111111.. ...1111..... ............",
    "............ ..1133311... .112333211.. .112222211.. .1111111111. .11111111111 ..1111111~~1 ..11111~~~~1 .111111~~~11 .111111111.. ..1111111... ............",
    "............ ...1223331.. ..11223332.. .1111222221. .11111111111 .11111111111 ..1~~~1111.. .11~~~~111.. .111~~1111.. ..11111111.. ...111111... ............"
];
const OBJETS: [&str; 4] = [
    ". . . . . . . . . . . .
        . . . s2 v10 s1 . a2 . . . .
        . . s3 . . . f1 a1 q14 . . .
        . . a1 f13 . c c c c f10 y10 .
        . s2 e14 m13 m25 c l m22 m20 . f12 .
        . a3 . . c c c m31 m30 c w13 .
        . f15 l c c f12 c . c c a2 .
        . . . . c p p b1 m14 r11 . .
        x14 h10 . . . p p b1 m24 a1 f13 .
        . . o2 a1 . c c c c o2 . .
        . . . u . m21 m11 c c . x10 .
        . . . . . . . x12 c . . .",
    ". . . . . . . . . . . .
        . . . . a2 y14 . a1 f10 . . .
        . . a3 q11 f13 . c w10 a2 . . .
        x11 . . m12 . a1 c m12 . . . .
        . . g10 l c c c m32 m20 a1 h14 .
        . a2 f14 m11 m24 c m21 m11 c c f13 .
        . . t10 . c c . . . c c x13
        . . f10 l c . . . f15 a3 . .
        . o2 p p c . . r14 k13 . . .
        . a1 p p c c c c c a2 . .
        . . . a2 m23 m13 c . . . . .
        . . . . . . c x15 . . . .",
    ". . . . . . . . . . . .
        . . a2 a1 g13 . s3 f13 a2 . . .
        . a3 . . a2 q10 a1 s2 . . . .
        . f15 s1 m13 m25 c l a2 . . . .
        . a1 m12 c c c c m24 w13 a1 . .
        . o2 m22 m30 l . c m13 m10 c c a3
        . . h10 c c c c c c . . a1
        . . f13 k15 c u f10 . . . . h13
        . p p . c m21 m12 . . . a2 f15
        . p p a2 c m42 b2 b2 . . . .
        . . o2 b2 c c c a3 f10 . . .
        . . . . . . x10 . . . . .",
    ". . . . . . . . . . . .
        . . . s2 . s3 . y11 s1 . . .
        . . s1 a2 t13 . . . s2 . . .
        . s3 . f1 m10 m25 c c a1 . . .
        . s2 l c c c c m14 m21 s2 g10 .
        . . m21 m12 l . c m40 m12 c c s1
        . . s1 . . . c c c l . .
        . h11 c . . . . m23 . s3 . .
        . s2 c c . . q10 c a2 f15 . .
        . . m24 m13 c u c c s1 . . .
        . . . s2 c c c s3 . . . .
        . . . . . x14 . . . . . ."
];
pub fn vitrine(id: Ou) -> Ile {
    let mut i = Ile::vide(id); let q = id as usize; for ((c, s), m) in i.c.iter_mut().zip(SOLS[q].split_whitespace().flat_map(|l| l.bytes())).zip(OBJETS[q].split_whitespace()) {
        if s == b'~' { c.h = 1; c.s = true; } else { c.h = (s as char).to_digit(10).unwrap_or(0) as u8; } let mut l = m.chars(); let k = match l.next() { Some('m') => K::Maison, Some('c') => K::Chemin, Some('b') => K::Barriere, Some('l') => K::Lanterne, Some('a') => K::Arbre, Some('s') => K::Sapin, Some('o') => K::Fruitier, Some('f') => K::Fleurs, Some('p') => K::Potager, Some('h') => K::Champignon, Some('w') => K::Balancoire, Some('t') => K::Toboggan, Some('r') => K::Trampoline, Some('q') => K::Banc, Some('u') => K::Feu, Some('k') => K::Kiosque, Some('v') => K::Moulin, Some('y') => K::Phare, Some('z') => K::Puits, Some('e') => K::Ruche, Some('g') => K::Ballon, Some('x') => K::Bateau, _ => continue };
        let n: Vec<u8> = l.filter_map(|c| c.to_digit(10)).map(|v| v as u8).collect(); let (a, b) = (n.first().copied().unwrap_or(1), n.get(1).copied().unwrap_or(0)); let grandit = k.max() > 1; c.k = k; c.n = if grandit { a } else { 1 }; c.c = if k.teinte() { if grandit || m.len() > 2 { b } else { a } } else { 0 }; if k.eau() == 0 { c.s = false; c.h = c.h.max(1); }
    } i
}
