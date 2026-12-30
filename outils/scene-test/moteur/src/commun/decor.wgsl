//=== roche
struct S { @builtin(position) ecran: vec4f, @location(0) k: vec3f, @location(1) n: vec4f, @location(2) m: vec3f, @location(3) poli: f32 }
@vertex fn vs(e: E) -> S { let p = M.reglages[0].xyz + vec3f(e.place.xyz) * vec3f(M.reglages[0].w, M.reglages[1].xy); return S(V.vp * vec4f(p, 1.), lumiere(e.lumiere), e.normale, p, f32(e.place.w) / 65535.); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let v = normalize(V.oeil.xyz - s.m); let n = normalize(s.n.xyz); let l = max(s.n.w, 0.); let grain = lisse(.05, .012, fwidth(s.m.x) + fwidth(s.m.z)); var c = max(s.k, vec3f(0.)) * (1. + (bn(vec2f(s.m.x + s.m.y * .7, s.m.z - s.m.y) * 34.) - .5) * .16 * grain * (1. - s.poli));
  let bord = 1. - max(dot(n, v), 0.); let h = max(dot(n, normalize(v + VERS)), 0.); c += M.reglages[2].rgb * l * (pow(h, mix(14., 90., s.poli)) * mix(.05, .75, s.poli) + bord * bord * bord * .10);
  if (s.poli > .2) { c += air(reflect(-v, n)) * s.poli * (.05 + .5 * pow(bord, 4.)); } return vec4f(embrumer(c, s.m), recul(s.ecran));
}
//=== feuille
struct S { @builtin(position) ecran: vec4f, @location(0) k: vec3f, @location(1) uv: vec2f, @location(2) deux: vec3f }
const COINS = array<vec2f, 6>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(1., 1.), vec2f(-1., -1.), vec2f(1., 1.), vec2f(-1., 1.));
const SECONDE = array<vec3f, 16>(vec3f(.86, .40, .30), vec3f(.4), vec3f(1., .74, .30), vec3f(.4), vec3f(1., .60, .10), vec3f(.4), vec3f(.4), vec3f(.4), vec3f(.4), vec3f(.30, .46, .20), vec3f(.30, .52, .18), vec3f(.50, .50, .24), vec3f(.26, .44, .16), vec3f(.4), vec3f(.4), vec3f(.32, .50, .22));
@vertex fn vs(e: E, @builtin(vertex_index) i: u32) -> S {
  var p = M.reglages[0].xyz + vec3f(e.place.xyz) * vec3f(M.reglages[0].w, M.reglages[1].xy); let t = f32(e.sorte.z) / 255.; let demi = t * t * 2.; let q = COINS[i]; let droit = e.sorte.x >= 8u;
  let x = vec3f(V.vue[0].x, V.vue[1].x, V.vue[2].x); let y = vec3f(V.vue[0].y, V.vue[1].y, V.vue[2].y); var d: vec3f; let ve = V.oeil.w * 1.25 + p.x * .42 + p.z * .31; let f = f32(e.place.w) / 65535.; let air = vec3f(sin(ve) + .4 * sin(ve * 2.7 + p.y), 0., cos(ve * .8 + p.y) * .7);
  if (droit) { d = (x * q.x + normalize(vec3f(0., 1., 0.) + y * .35) * q.y) * demi; p += air * f * .07 * (q.y + 1.); } else { let a = f32(e.sorte.y) / 255. * 6.2832 + sin(ve * 1.3 + p.y * 3.) * .10 * f; let r = vec2f(cos(a) * q.x - sin(a) * q.y, sin(a) * q.x + cos(a) * q.y); d = (x * r.x + y * r.y) * demi; p += air * f * .05; }
  let k = lumiere(e.lumiere); let g = 1. + dot(d / max(demi, .001), select(VERS * .16 + vec3f(0., .10, 0.), vec3f(0., .30, 0.), droit)); let m = p + d; let z = -(V.vue * vec4f(m, 1.)).z; let b = lisse(V.brume.w, V.divers.x, z); let j = f32(e.sorte.x);
  return S(V.vp * vec4f(m, 1.), mix(k * g, V.brume.rgb, b), (vec2f(j % 4., floor(j / 4.)) + vec2f(q.x, -q.y) * .5 + .5) * .25, mix(SECONDE[e.sorte.x] * max(k.r, max(k.g, k.b)) * 1.05 * g, V.brume.rgb, b));
}
// le bord d'une feuille se règle point par point : l'alpha, lui, dit l'éloignement
struct F { @location(0) c: vec4f, @builtin(sample_mask) points: u32 }
const POINTS = array<u32, 5>(1u, 1u, 9u, 11u, 15u);
@fragment fn fs(s: S) -> F { let c = textureSample(carteT, carteS, s.uv); let w = fwidth(s.uv.x) * 1536.; let a = clamp((c.a * (1. + max(log2(max(w, .25)), 0.) * .22) - .5) / max(fwidth(c.a), .06) + .5, 0., 1.); if (a < .3) { discard; } return F(vec4f(mix(s.k, s.deux, c.g) * (c.r * 1.3), recul(s.ecran)), POINTS[u32(a * 4. + .5)]); }
