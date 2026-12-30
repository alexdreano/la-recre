//=== batis
// Tout ce qui est bâti : pierre, bois, métal. Couleur propre et parts de lumière dans les sommets, l'heure fait le reste
struct S { @builtin(position) ecran: vec4f, @location(0) c: vec4f, @location(1) n: vec4f, @location(2) m: vec3f, @location(3) j: vec4f, @location(4) poli: f32, @location(5) uv: vec2f, @location(6) @interpolate(flat) genre: u32 }
@vertex fn vs(e: E) -> S { let p = M.reglages[0].xyz + vec3f(e.place.xyz) * vec3f(M.reglages[0].w, M.reglages[1].xy); return S(V.vp * vec4f(p, 1.), vec4f(e.lumiere.rgb * e.lumiere.rgb, e.lumiere.a), e.normale, p, e.jour, f32(e.place.w & 255u) / 255., (e.uv * 65535. - 32768.) * .005, e.place.w >> 8u); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let v = normalize(V.oeil.xyz - s.m); let n = normalize(s.n.xyz); let w = fwidth(s.uv); let fin = max(fwidth(s.m.x), fwidth(s.m.z)); var poli = s.poli; let grain = lisse(.05, .012, fwidth(s.m.x) + fwidth(s.m.z)); let so = mobile(s.m, n, s.j.xyz); var c0 = max(s.c.rgb, vec3f(0.)); var metal = 0.;
  switch (s.genre) { case 1u, 2u: { let b = bois(c0, s.uv, w, select(0., .19, s.genre == 1u), M.reglages[2].x); c0 = b.rgb; poli = clamp(poli + b.a * .5, 0., 1.); } case 3u: { let b = mosaique(c0, s.uv, w, .2); c0 = b.rgb; poli = clamp(poli + b.a * .8, 0., 1.); } case 4u: { metal = 1.; } case 5u: { let p = s.m.xz; let g = bf(p * .3 + 90.); c0 *= .7 + .46 * g + .14 * bn(p * 3.2) + .4 * (bn(p * vec2f(26., 11.)) * .6 + bn(p * vec2f(9., 31.)) * .4 - .5) * lisse(.08, .012, fin); c0 = mix(c0, c0 * vec3f(1.2, 1.07, .66), lisse(.5, .72, g) * .5); poli = 0.; } default: { c0 *= 1. + (bn(vec2f(s.m.x + s.m.y * .7, s.m.z - s.m.y) * 34.) - .5) * .16 * grain * (1. - poli); } }
  var c = c0 * (1. - metal * .75) * recue(s.m, n, s.j.xyz, s.c.a, s.j.w * s.j.w * 4., so); let bord = 1. - max(dot(n, v), 0.); let sol = dot(s.j.xyz, V.maitre.xyz) * so; let h = max(dot(n, normalize(v + V.astre.xyz)), 0.);
  c += V.soleils[0].couleur.rgb * IPI * sol * max(dot(n, V.astre.xyz), 0.) * (pow(h, mix(14., 90., poli)) * mix(.05, .75, poli) + bord * bord * bord * .10); c += ciel(reflect(-v, n), .35 * (1. - poli)) * s.c.a * mix(vec3f(mix(.02, 1., poli) * (.05 + .5 * pow(bord, 4.))), c0 * .8, metal);
  // ce qui brille par soi-même : la peau d'un lampion laisse aussi passer le jour
  let lu = max(s.n.w, 0.); c += c0 * lu * (V.milieu3.w * (2.2 + 1.6 * (1. - bord)) + .35 * V.bas3.w * (1. - V.haut3.w)); return sain(vec4f(embrumer(c, s.m), recul(s.ecran)));
}
//=== plante
// Une image de feuilles par exemplaire, tournée vers l'œil et éclairée comme un morceau de boule
struct S { @builtin(position) ecran: vec4f, @location(0) k: vec3f, @location(1) uv: vec2f, @location(2) deux: vec3f }
const COINS = array<vec2f, 6>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(1., 1.), vec2f(-1., -1.), vec2f(1., 1.), vec2f(-1., 1.));
const SECONDE = array<vec3f, 16>(vec3f(.86, .40, .30), vec3f(.4), vec3f(1., .74, .30), vec3f(.4), vec3f(1., .60, .10), vec3f(.4), vec3f(.4), vec3f(.4), vec3f(.4), vec3f(.30, .46, .20), vec3f(.30, .52, .18), vec3f(.50, .50, .24), vec3f(.26, .44, .16), vec3f(.4), vec3f(.4), vec3f(.32, .50, .22));
@vertex fn vs(e: E, @builtin(vertex_index) i: u32) -> S {
  var p = M.reglages[0].xyz + vec3f(e.place.xyz) * vec3f(M.reglages[0].w, M.reglages[1].xy); let t = f32(e.sorte.z) / 255.; let demi = t * t * 2.; let q = COINS[i]; let droit = e.sorte.x >= 8u;
  let x = vec3f(V.vue[0].x, V.vue[1].x, V.vue[2].x); let y = vec3f(V.vue[0].y, V.vue[1].y, V.vue[2].y); var d: vec3f; let ve = V.oeil.w * 1.25 + p.x * .42 + p.z * .31; let f = f32(e.place.w) / 65535.; let air = vec3f(sin(ve) + .4 * sin(ve * 2.7 + p.y), 0., cos(ve * .8 + p.y) * .7);
  if (droit) { d = (x * q.x + normalize(vec3f(0., 1., 0.) + y * .35) * q.y) * demi; p += air * f * .07 * (q.y + 1.); } else { let a = f32(e.sorte.y) / 255. * 6.2832 + sin(ve * 1.3 + p.y * 3.) * .10 * f; let r = vec2f(cos(a) * q.x - sin(a) * q.y, sin(a) * q.x + cos(a) * q.y); d = (x * r.x + y * r.y) * demi; p += air * f * .05; }
  let n = normalize(e.normale.xyz); var l = ciel(n, 1.) * e.lumiere.a + V.rebond.rgb * (1. - e.lumiere.a) * .8; for (var k = 0; k < 3; k++) { let nl = dot(n, V.moments[k].vers.xyz); let s = e.jour[k]; l += V.moments[k].couleur.rgb * IPI * s * (max(nl * .72 + .28, 0.) + .35 * max(-nl, 0.) * (1. - s * .3) + .22 * vec3f(1.12, .95, .78)); }
  if (e.jour.w > 0.) { let te = teinteLampes(p.xz) + vec3f(.02, .014, .008); l += te / max(max(te.r, te.g), te.b) * e.jour.w * e.jour.w * 4. * V.milieu3.w; }
  let k = e.lumiere.rgb * e.lumiere.rgb * l; let g = 1. + dot(d / max(demi, .001), select(V.astre.xyz * .16 + vec3f(0., .10, 0.), vec3f(0., .30, 0.), droit)); let m = p + d; let z = -(V.vue * vec4f(m, 1.)).z; let b = lisse(V.brume.w, V.divers.x, z); let j = f32(e.sorte.x);
  return S(V.vp * vec4f(m, 1.), mix(k * g, V.brume.rgb, b), (vec2f(j % 4., floor(j / 4.)) + vec2f(q.x, -q.y) * .5 + .5) * .25, mix(SECONDE[e.sorte.x] * max(k.r, max(k.g, k.b)) * 1.05 * g, V.brume.rgb, b));
}
// le bord d'une feuille se règle point par point : l'alpha, lui, dit l'éloignement
struct F { @location(0) c: vec4f, @builtin(sample_mask) points: u32 }
const POINTS = array<u32, 5>(1u, 1u, 9u, 11u, 15u);
@fragment fn fs(s: S) -> F { let c = textureSample(carteT, carteS, s.uv); let w = fwidth(s.uv.x) * 1536.; let a = clamp((c.a * (1. + max(log2(max(w, .25)), 0.) * .22) - .5) / max(fwidth(c.a), .06) + .5, 0., 1.); if (a < .3) { discard; } return F(vec4f(mix(s.k, s.deux, c.g) * (c.r * 1.3), recul(s.ecran)), POINTS[u32(a * 4. + .5)]); }
