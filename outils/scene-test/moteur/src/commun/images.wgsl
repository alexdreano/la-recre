// Les images que la carte graphique calcule une fois, au chargement, au lieu de les télécharger : chantier::calculee(s, "terrazzo", …). Une fonction par image ; `v` va de 0 à 1.
struct S { @builtin(position) p: vec4f, @location(0) v: vec2f }
@vertex fn vs(@builtin(vertex_index) i: u32) -> S { let u = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return S(vec4f(u.x * 2. - 1., 1. - u.y * 2., 0., 1.), u); }
fn lisse(a: f32, b: f32, x: f32) -> f32 { let t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
fn h(p: vec2f) -> f32 { var q = vec2u(vec2i(floor(p)) + 32768); q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> vec2u(16u); q.x += q.y * 1664525u; q.y += q.x * 1664525u; return f32((q.x ^ (q.y >> 16u)) & 0xffffffu) / 16777216.; }
fn modulo(p: vec2f, n: f32) -> vec2f { return p - n * floor(p / n); }
// bruit doux, qui se répète tous les `n` carreaux
fn bruit(p: vec2f, n: f32) -> f32 { let i = floor(p); var f = p - i; f = f * f * (3. - 2. * f); return mix(mix(h(modulo(i, n)), h(modulo(i + vec2f(1., 0.), n)), f.x), mix(h(modulo(i + vec2f(0., 1.), n)), h(modulo(i + 1., n)), f.x), f.y); }
fn bruits(p: vec2f) -> f32 { var q = p; var a = .5; var r = 0.; for (var i = 0; i < 4; i++) { r += a * bruit(q, 4096.); q = q * 2.03 + 7.1; a *= .5; } return r; }
// éclats de pierre : cellules, dont une part seulement est gardée. Rend le numéro de la couleur, et la couverture
fn eclats(p: vec2f, n: f32, part: f32) -> vec2f {
  let i = floor(p); let f = p - i; var a = 9.; var b = 9.; var id = i; for (var x = -1; x < 2; x++) { for (var y = -1; y < 2; y++) { let g = vec2f(f32(x), f32(y)); let c = modulo(i + g, n); let o = vec2f(h(c), h(c + 311.)); let d = length((g + o - f) * vec2f(1., .8 + .4 * h(c + 57.))); if (d < a) { b = a; a = d; id = c; } else if (d < b) { b = d; } } }
  let r = h(id + 733.); return vec2f(h(id + 811.), step(r, part) * lisse(.13 + .14 * r / part, .17 + .14 * r / part, b - a));
}
fn pierre(r: f32) -> vec3f { if (r < .2) { return vec3f(.80, .24, .19); } if (r < .38) { return vec3f(.94, .58, .30); } if (r < .56) { return vec3f(.07, .32, .38); } if (r < .76) { return vec3f(.98, .88, .76); } if (r < .9) { return vec3f(.34, .22, .50); } return vec3f(.30, .62, .52); }
// Terrazzo poli, qui se répète. Racine de la couleur ; alpha : le poli des éclats
@fragment fn fs_terrazzo(e: S) -> @location(0) vec4f {
  let v = e.v; let g = .5 * bruit(v * 8., 8.) + .3 * bruit(v * 23., 23.) + .2 * bruit(v * 61., 61.); var c = vec3f(.62, .505, .53) * (.84 + .32 * g) * (.94 + .12 * bruit(v * 300., 300.)); let a = eclats(v * 13., 13., .17); let b = eclats(v * 37. + .5, 37., .26); let d = eclats(v * 80., 80., .2);
  c = mix(c, pierre(d.x), d.y * .35); c = mix(c, pierre(b.x), b.y * .5); c = mix(c, pierre(a.x) * (.9 + .2 * bruit(v * 90., 90.)), a.y * .66); return vec4f(sqrt(c), .5 + .5 * max(a.y, b.y));
}
// Quatre cumulus faits de boules : relief en rouge et vert, creux en bleu, couverture en alpha
@fragment fn fs_nuages(e: S) -> @location(0) vec4f {
  let v = vec2f(e.v.x, 1. - e.v.y); let c = floor(v * 2.); let f = fract(v * 2.); let k = c.x + c.y * 2.; var p = vec2f(f.x * 2. - 1., f.y); p += (vec2f(bruits(p * 5. + k * 9. + 50.), bruits(p * 5. + 81. + k * 9.)) - .48) * .085; p += (vec2f(bruit(p * 22. + k + 40., 4096.), bruit(p * 22. + 49. + k, 4096.)) - .5) * .016;
  var z = -9.; var a = 0.; var n = vec3f(0., 0., 1.); for (var i = 0; i < 64; i++) { let r1 = h(vec2f(f32(i), k + 1.)); let r2 = h(vec2f(f32(i), k + 7.)); let r3 = h(vec2f(f32(i), k + 13.)); let x = (r1 * 2. - 1.) * .74; let ht = pow(max(1. - x * x / .6, 0.), .7) * (.26 + .36 * bruit(vec2f(x * 2.2 + k * 5. + 30., k), 4096.)); let r = mix(.075, .19, r3 * r3) * (1.15 - .55 * abs(x));
    let d = p - vec2f(x, .2 + r2 * ht); let l = length(d); if (l < r) { let q = sqrt(r * r - l * l); let zz = q + fract(r1 * 7.) * .07 - r2 * .06; if (zz > z) { z = zz; n = vec3f(d, q) / r; } } a = max(a, lisse(r, r * .84, l)); }
  let g = normalize(vec3f(p.x * .9, (p.y - .36) * 2., .7)); n = normalize(n * .62 + g * .6); a *= lisse(.09, .27, p.y + .05 * bruit(p * 9. + 20., 4096.)); return vec4f(n.xy * .5 + .5, clamp(z * 3. + .35, 0., 1.), a);
}
