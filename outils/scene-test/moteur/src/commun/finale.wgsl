// L'image finale : lointains adoucis, lueurs, couleurs, puis courbe « Neutral » et sRGB. Même calcul que games/paf/leger.js.
struct F { cz: vec2f, px: vec2f, net: vec4f, ombre: vec4f, eclat: f32, sat: f32, rayon: f32, expo: f32, taille: vec2f, vide: vec2f }
@group(0) @binding(0) var<uniform> U: F;
@group(0) @binding(1) var tC: texture_2d<f32>;
@group(0) @binding(2) var s: sampler;
@group(1) @binding(0) var tP: texture_depth_multisampled_2d;
@group(1) @binding(1) var tL: texture_2d<f32>;
@group(1) @binding(2) var tQ: texture_2d<f32>;
@group(1) @binding(3) var tH: texture_2d<f32>;
struct S { @builtin(position) p: vec4f, @location(0) v: vec2f }
@vertex fn vs(@builtin(vertex_index) i: u32) -> S { let u = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return S(vec4f(u.x * 2. - 1., 1. - u.y * 2., 0., 1.), u); }
fn lisse(a: f32, b: f32, x: f32) -> f32 { let t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
fn lire(v: vec2f) -> vec4f { return textureSampleLevel(tC, s, v, 0.); }
fn eloigne(v: vec2f) -> f32 { let z = textureLoad(tP, vec2i(min(v * U.taille, U.taille - 1.)), 0) * 2. - 1.; let d = 2. * U.cz.x * U.cz.y / (U.cz.y + U.cz.x - z * (U.cz.y - U.cz.x)); return .35 * lisse(U.net.x, U.net.y, d) + .65 * lisse(U.net.y, U.net.z, d); }
@fragment fn loin(e: S) -> @location(0) vec4f { let l = eloigne(e.v); return vec4f(min(lire(e.v).rgb, vec3f(6.)) * l, l); }
@fragment fn flou(e: S) -> @location(0) vec4f { var c = lire(e.v); let k = max(c.a, .25); for (var i = 1; i < 10; i++) { let f = f32(i); let a = f * 2.39996; c += lire(e.v + vec2f(cos(a), -sin(a)) * sqrt(f / 10.) * U.rayon * k * U.px); } return c; }
@fragment fn vif(e: S) -> @location(0) vec4f { var c = vec3f(0.); for (var i = 0; i < 4; i++) { let a = min(lire(e.v + U.px * vec2f(select(1., -1., i < 2), select(1., -1., i == 0 || i == 2))).rgb, vec3f(8.)); let m = max(a.r, max(a.g, a.b)); c += a * lisse(.92, 1.7, m) / (1. + m * .25); } return vec4f(c * .25, 1.); }
@fragment fn gauss(e: S) -> @location(0) vec4f { let p = U.px; var c = lire(e.v).rgb * .2; c += (lire(e.v + p * 1.4).rgb + lire(e.v - p * 1.4).rgb) * .24; c += (lire(e.v + p * 3.3).rgb + lire(e.v - p * 3.3).rgb) * .115; c += (lire(e.v + p * 5.3).rgb + lire(e.v - p * 5.3).rgb) * .045; return vec4f(c, 1.); }
fn neutre(k: vec3f) -> vec3f { var c = k * U.expo; let x = min(c.r, min(c.g, c.b)); c -= select(.04, x - 6.25 * x * x, x < .08); let pic = max(c.r, max(c.g, c.b)); let a = .76; if (pic < a) { return c; } let d = 1. - a; let n = 1. - d * d / (pic + d - a); c *= n / pic; return mix(c, vec3f(n), 1. - 1. / (.15 * (pic - n) + 1.)); }
@fragment fn fin(e: S) -> @location(0) vec4f {
  var c = lire(e.v).rgb; let f = textureSampleLevel(tL, s, e.v, 0.); let l = eloigne(e.v); if (f.a > .01) { c = mix(c, f.rgb / f.a, lisse(.02, .45, l)); }
  c += (textureSampleLevel(tQ, s, e.v, 0.).rgb * .55 + textureSampleLevel(tH, s, e.v, 0.).rgb * .75) * U.eclat; let y = dot(c, vec3f(.25, .6, .15)); c = max(mix(vec3f(y), c, U.sat), vec3f(0.)); c = mix(c, c * c * (3. - 2. * min(c, vec3f(1.))), .16 * step(max(c.r, max(c.g, c.b)), 1.));
  let w = (e.v - .5) * vec2f(min(U.taille.x / U.taille.y, 1.4), 1.); c = mix(c, c * mix(U.ombre.rgb, vec3f(1.), .45), lisse(.42, 1., length(w)) * .55); c = clamp(neutre(c), vec3f(0.), vec3f(1.)); c = select(1.055 * pow(c, vec3f(1. / 2.4)) - .055, c * 12.92, c <= vec3f(.0031308));
  let g = vec2f(e.p.x, U.taille.y - e.p.y); return vec4f(c + (fract(sin(dot(g, vec2f(12.98, 78.2))) * 43758.5) - .5) / 255., 1.);
}
