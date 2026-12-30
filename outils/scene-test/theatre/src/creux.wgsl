// Les creux : là où deux choses se touchent, la lumière du ciel n'entre pas. Calculés en réduction (la moitié, le tiers sur un écran très fin) d'après la profondeur, adoucis sans déborder, puis posés sur ce qui est opaque avant les transparents.
struct U { proj: vec4f, plus: vec4f, taille: vec4f, vide: vec4f }
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var prof: texture_depth_multisampled_2d;
@group(0) @binding(2) var tC: texture_2d<f32>;
@group(0) @binding(3) var s: sampler;
struct S { @builtin(position) p: vec4f, @location(0) v: vec2f }
@vertex fn vs(@builtin(vertex_index) i: u32) -> S { let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return S(vec4f(q.x * 2. - 1., 1. - q.y * 2., 0., 1.), q); }
// de l'écran au repère de l'œil
fn lire(v: vec2f) -> vec3f { let t = vec2i(clamp(v * u.taille.xy, vec2f(0.), u.taille.xy - 1.)); let d = textureLoad(prof, t, 0) * 2. - 1.; let z = u.proj.w / (-d - u.proj.z); let n = vec2f(v.x * 2. - 1., 1. - v.y * 2.); return vec3f((n.x + u.plus.x) * -z / u.proj.x, (n.y + u.plus.y) * -z / u.proj.y, z); }
@fragment fn calculer(e: S) -> @location(0) vec4f {
  let px = 1. / u.taille.xy; let c = lire(e.v); if (-c.z > 70.) { return vec4f(1., 70., 0., 0.); }
  // la face, d'après les voisins les plus proches : pas de liseré au bord des objets
  let a = lire(e.v + vec2f(px.x, 0.)) - c; let a2 = c - lire(e.v - vec2f(px.x, 0.)); let b = lire(e.v - vec2f(0., px.y)) - c; let b2 = c - lire(e.v + vec2f(0., px.y)); let n = normalize(cross(select(a2, a, abs(a.z) < abs(a2.z)), select(b2, b, abs(b.z) < abs(b2.z))));
  let R = u.plus.w; let r = clamp(R * u.proj.y * .5 / -c.z, .004, .16); let g = fract(52.9829 * fract(dot(floor(e.p.xy), vec2f(.06711, .00584)))) * 6.2832; var o = 0.;
  for (var i = 0; i < 9; i++) { let k = (f32(i) + .5) / 9.; let t = g + f32(i) * 2.39996; let q = lire(e.v + vec2f(cos(t) * u.taille.y / u.taille.x, sin(t)) * r * sqrt(k)) - c; let d = length(q); o += max(dot(n, q) / max(d, .0001) - .12, 0.) * smoothstep(R * 1.5, R * .2, d); }
  return vec4f(clamp(1. - o / 9. * 2.3, 0., 1.), -c.z, 0., 0.);
}
@fragment fn flouter(e: S) -> @location(0) vec4f { let d = vec2f(textureDimensions(tC)); let c = textureSampleLevel(tC, s, e.v, 0.); var a = c.x; var p = 1.; for (var y = -1; y < 3; y++) { for (var x = -1; x < 3; x++) { let q = textureSampleLevel(tC, s, e.v + (vec2f(f32(x), f32(y)) - .5) / d, 0.); let w = max(0., 1. - abs(q.y - c.y) * 5. / max(c.y * .12, .1)); a += q.x * w; p += w; } } return vec4f(a / p, c.y, 0., 0.); }
@fragment fn poser(e: S) -> @location(0) vec4f { let c = textureSampleLevel(tC, s, e.v, 0.); let k = mix(1., c.x, u.plus.z * smoothstep(60., 25., c.y)); let sol = u.vide.yzw; let re = sol / max(max(sol.r, max(sol.g, sol.b)), .05); return vec4f(mix(vec3f(k * k * .55 + k * .45, k * .8 + k * k * .2, k), vec3f(k), .35) + (1. - k) * re * .3, 1.); } // les creux gardent un peu de bleu, et prennent la couleur du sol, qui renvoie la lumière
