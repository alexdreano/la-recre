// L'éloignement est dans l'alpha de la scène (`recul`, base.wgsl).
// L'image finale : lointains adoucis, lueurs, couleurs, puis courbe « Neutral » et sRGB. Même calcul que games/paf/leger.js.
struct F { cz: vec2f, px: vec2f, net: vec4f, ombre: vec4f, eclat: f32, sat: f32, rayon: f32, expo: f32, taille: vec2f, vide: vec2f }
@group(0) @binding(0) var<uniform> U: F;
@group(0) @binding(1) var tC: texture_2d<f32>;
@group(0) @binding(2) var s: sampler;
@group(1) @binding(1) var tL: texture_2d<f32>;
@group(1) @binding(2) var tQ: texture_2d<f32>;
@group(1) @binding(3) var tH: texture_2d<f32>;
@group(1) @binding(4) var tA: texture_2d<f32>;
// les creux gardent un peu de bleu, et prennent la couleur du sol, qui renvoie la lumière. net : couleur du sol, force
fn creuser(v: vec2f) -> vec3f { let a = textureSampleLevel(tA, s, v, 0.); let k = mix(1., a.x, U.net.w * smoothstep(60., 25., a.y)); let re = U.net.rgb / max(max(U.net.r, max(U.net.g, U.net.b)), .05); return mix(vec3f(k * k * .55 + k * .45, k * .8 + k * k * .2, k), vec3f(k), .35) + (1. - k) * re * .3; }
struct S { @builtin(position) p: vec4f, @location(0) v: vec2f }
@vertex fn vs(@builtin(vertex_index) i: u32) -> S { let u = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return S(vec4f(u.x * 2. - 1., 1. - u.y * 2., 0., 1.), u); }
fn lisse(a: f32, b: f32, x: f32) -> f32 { let t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
fn lire(v: vec2f) -> vec4f { return textureSampleLevel(tC, s, v, 0.); }
// la scène calculée avec moins de points que l'écran : agrandie par une courbe de Catmull-Rom (cinq lectures), bornée par ses voisins, donc nette et sans halo
fn agrandie(v: vec2f) -> vec4f {
  let d = vec2f(textureDimensions(tC)); if (d.x * fwidth(v.x) > .99) { return lire(v); }
  let q = v * d; let c = floor(q - .5) + .5; let f = q - c; let a = f * (-.5 + f * (1. - .5 * f)); let b = 1. + f * f * (-2.5 + 1.5 * f); let g = f * (.5 + f * (2. - 1.5 * f)); let h = f * f * (-.5 + .5 * f); let m = b + g; let u1 = (c + g / m) / d; let u0 = (c - 1.) / d; let u3 = (c + 2.) / d;
  let k = lire(u1); let p0 = lire(vec2f(u1.x, u0.y)).rgb; let p1 = lire(vec2f(u0.x, u1.y)).rgb; let p2 = lire(vec2f(u3.x, u1.y)).rgb; let p3 = lire(vec2f(u1.x, u3.y)).rgb; let r = (k.rgb * m.x * m.y + p0 * m.x * a.y + p1 * a.x * m.y + p2 * h.x * m.y + p3 * m.x * h.y) / (m.x * m.y + m.x * a.y + a.x * m.y + h.x * m.y + m.x * h.y);
  return vec4f(clamp(r, min(k.rgb, min(min(p0, p1), min(p2, p3))), max(k.rgb, max(max(p0, p1), max(p2, p3)))), k.a);
}
@fragment fn loin(e: S) -> @location(0) vec4f { let c = lire(e.v); return vec4f(min(c.rgb, vec3f(6.)) * c.a, c.a); }
@fragment fn flou(e: S) -> @location(0) vec4f { var c = lire(e.v); let k = max(c.a, .25); for (var i = 1; i < 10; i++) { let f = f32(i); let a = f * 2.39996; c += lire(e.v + vec2f(cos(a), -sin(a)) * sqrt(f / 10.) * U.rayon * k * U.px); } return c; }
@fragment fn vif(e: S) -> @location(0) vec4f { var c = vec3f(0.); for (var i = 0; i < 4; i++) { let a = min(lire(e.v + U.px * vec2f(select(1., -1., i < 2), select(1., -1., i == 0 || i == 2))).rgb, vec3f(8.)); let m = max(a.r, max(a.g, a.b)); c += a * lisse(.92, 1.7, m) / (1. + m * .25); } return vec4f(c * .25, 1.); }
@fragment fn gauss(e: S) -> @location(0) vec4f { let p = U.px; var c = lire(e.v).rgb * .2; c += (lire(e.v + p * 1.4).rgb + lire(e.v - p * 1.4).rgb) * .24; c += (lire(e.v + p * 3.3).rgb + lire(e.v - p * 3.3).rgb) * .115; c += (lire(e.v + p * 5.3).rgb + lire(e.v - p * 5.3).rgb) * .045; return vec4f(c, 1.); }
fn neutre(k: vec3f) -> vec3f { var c = k * U.expo; let x = min(c.r, min(c.g, c.b)); c -= select(.04, x - 6.25 * x * x, x < .08); let pic = max(c.r, max(c.g, c.b)); let a = .76; if (pic < a) { return c; } let d = 1. - a; let n = 1. - d * d / (pic + d - a); c *= n / pic; return mix(c, vec3f(n), 1. - 1. / (.15 * (pic - n) + 1.)); }
// l'objet seul, sans fond : la couleur est remise à plat avant la courbe, puis multipliée par ce que l'objet couvre, sinon les poils auraient un bord clair
fn detoure(n: vec4f, v: vec2f) -> vec4f {
  let a = clamp(1. - n.a, 0., 1.); var c = n.rgb / max(a, .02); c += (textureSampleLevel(tQ, s, v, 0.).rgb * .4 + textureSampleLevel(tH, s, v, 0.).rgb * .5) * U.eclat; let y = dot(c, vec3f(.25, .6, .15)); c = max(mix(vec3f(y), c, U.sat), vec3f(0.));
  c = clamp(neutre(c), vec3f(0.), vec3f(1.)); c = select(1.055 * pow(c, vec3f(1. / 2.4)) - .055, c * 12.92, c <= vec3f(.0031308)); return vec4f(c * a, a);
}
// les rayons du soleil : la clarté du ciel, étirée depuis l'astre ; ce qui passe devant y laisse son ombre. Et l'air s'éclaire de son côté. Au quart de la taille, à la suite des lueurs : l'image finale les prend avec elles
@fragment fn rayons(e_: S) -> @location(0) vec4f {
  let v = e_.v; let l = min(lire(v).a * .1, 1.); /* `flou` range la somme de dix lectures */
  let so = U.cz; let pas = (so - v) * .0275; var q = v + pas * .5; /* pas de tirage au hasard : agrandi quatre fois, il se verrait en petits points */ var r = vec3f(0.); var w = 1.; var t = 0.;
  for (var i = 0; i < 28; i++) { if (any(q < vec2f(0.)) || any(q > vec2f(1.))) { break; } let f = lire(q); r += max(f.rgb - .45 * f.a, vec3f(0.)) * w; t += w; w *= .9644; q += pas; }
  let k = (so - v) * vec2f(U.taille.x / U.taille.y, 1.); let a = atan2(k.x, k.y); let b = .62 + .38 * sin(a * 21. + 1.) * sin(a * 37. + 2.) + .25 * sin(a * 9.);
  let e = r / 19.; return vec4f(e / (1. + 2.2 * max(e.r, max(e.g, e.b))) * (exp(-length(k) * 1.25) * mix(1.15, .38, l) * b) * lisse(.1, .5, dot(e, vec3f(.25, .6, .15))) * U.vide.y / max(.55 * U.eclat, .03), 0.);
}
@fragment fn fin(e: S) -> @location(0) vec4f {
  let n = agrandie(e.v); var c = n.rgb; let l = n.a; if (U.net.w > 0.) { c *= creuser(e.v); } if (U.vide.x > .5) { return detoure(n, e.v); } let f = textureSampleLevel(tL, s, e.v, 0.); if (f.a > .01) { c = mix(c, f.rgb / f.a, lisse(.02, .45, l)); }
  c += (textureSampleLevel(tQ, s, e.v, 0.).rgb * .55 + textureSampleLevel(tH, s, e.v, 0.).rgb * .75) * U.eclat; let y = dot(c, vec3f(.25, .6, .15)); c = max(mix(vec3f(y), c, U.sat), vec3f(0.)); c = mix(c, c * c * (3. - 2. * min(c, vec3f(1.))), .16 * step(max(c.r, max(c.g, c.b)), 1.));
  let w = (e.v - .5) * vec2f(min(U.taille.x / U.taille.y, 1.4), 1.); c = mix(c, c * mix(U.ombre.rgb, vec3f(1.), .45), lisse(.42, 1., length(w)) * .55); c = clamp(neutre(c), vec3f(0.), vec3f(1.)); c = select(1.055 * pow(c, vec3f(1. / 2.4)) - .055, c * 12.92, c <= vec3f(.0031308));
  let g = vec2f(e.p.x, U.taille.y - e.p.y); return vec4f(c + (fract(sin(dot(g, vec2f(12.98, 78.2))) * 43758.5) - .5) / 255., 1.);
}
