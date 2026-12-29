// Le décor de Paf : pierre, feuillage, sol, vitres. rendu.rs prend l'en-tête, puis la seule partie dont la matière a besoin.
// sol : [0] et [1] deux marques de balle (x, z, sens, force)
// reglages : [0].xyz origine et [0].w, [1].xy pas des places ; [2] soleil, [3] ciel sur un sol dégagé. vitre : [0] où la balle a touché, et force ; [1].x depuis combien de temps
const VERS = vec3f(-.5557, .5771, -.5985);
fn lumiere(l: vec4f) -> vec3f { return l.rgb * l.rgb * (l.a * l.a * 4.); }
/// le ciel du couchant, sans nuages : assez pour un reflet
fn couchant(v: vec3f) -> vec3f { let y = max(v.y, 0.); let a = max(dot(v, V.astre.xyz), 0.); var c = mix(vec3f(1.05, .62, .40), vec3f(.98, .50, .50), lisse(0., .14, y)); c = mix(c, vec3f(.62, .46, .80), lisse(.1, .36, y)); c = mix(c, vec3f(.24, .38, .82), lisse(.3, .85, y)); return c + vec3f(1., .52, .2) * pow(a, 9.) * .5; }
//=== roche
struct S { @builtin(position) ecran: vec4f, @location(0) k: vec3f, @location(1) n: vec4f, @location(2) m: vec3f, @location(3) poli: f32 }
@vertex fn vs(e: E) -> S { let p = M.reglages[0].xyz + vec3f(e.place.xyz) * vec3f(M.reglages[0].w, M.reglages[1].xy); return S(V.vp * vec4f(p, 1.), lumiere(e.lumiere), e.normale, p, f32(e.place.w) / 65535.); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let v = normalize(V.oeil.xyz - s.m); let n = normalize(s.n.xyz); let l = max(s.n.w, 0.); let grain = lisse(.05, .012, fwidth(s.m.x) + fwidth(s.m.z)); var c = max(s.k, vec3f(0.)) * (1. + (bn(vec2f(s.m.x + s.m.y * .7, s.m.z - s.m.y) * 34.) - .5) * .16 * grain * (1. - s.poli));
  let bord = 1. - max(dot(n, v), 0.); let h = max(dot(n, normalize(v + VERS)), 0.); c += M.reglages[2].rgb * l * (pow(h, mix(14., 90., s.poli)) * mix(.05, .75, s.poli) + bord * bord * bord * .10);
  if (s.poli > .2) { c += couchant(reflect(-v, n)) * s.poli * (.05 + .5 * pow(bord, 4.)); } return vec4f(embrumer(c, s.m), recul(s.ecran));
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
//=== sol
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f }
@vertex fn vs(e: E) -> S { return S(V.vp * vec4f(e.position, 1.), e.position); }
fn trait_(d: f32, h: f32, w: f32) -> f32 { return lisse(h + w, h - w, d); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let p = s.m.xz; let w = fwidth(p); let l = textureSampleLevel(cuiteT, filtre, (p - V.zone.xy) / V.zone.zw, 0.).rg; let v = normalize(V.oeil.xyz - s.m); let e = max(w.x, w.y); let fin = lisse(.03, .006, e); let grand = bf(p * .42 + 3.); let q = abs(p); var c: vec3f; var poli = 0.; var n = vec3f(0., 1., 0.);
  let g = bn(p * vec2f(47., 31.)); let g2 = bn(p * vec2f(120., 90.) + 7.);
  let court = max(q.x - 5., q.y - 10.); let bande = max(q.x - 6.6, q.y - 11.6);
  if (court < 0.) {
    // gazon ras : brins, sable resté au bord, deux tons entre les carrés de service, vagues ton sur ton
    let vague = p.y + .34 * sin(p.x * .95 + 1.3) + .12 * sin(p.x * 2.7); let onde = abs(fract(vague * .36) - .5) * 2.; c = mix(vec3f(.022, .215, .520), vec3f(.030, .290, .610), lisse(.42, .58, onde)); c = mix(c, vec3f(.040, .400, .640), .42 * step(q.y, 7.)); c *= .86 + .30 * grand + (.30 * (g - .5) + .22 * (g2 - .5)) * fin;
    let sable = lisse(-.9, 0., court) * (.04 + .34 * grand * grand); c = mix(c, vec3f(.66, .52, .38), sable * (.75 + .5 * g2 * fin)); let u = e * .8 + .003; let li = max(trait_(abs(q.y - 7.), .032, u), trait_(q.x, .030, u) * step(q.y, 7.03)); c = mix(c, vec3f(.95, .93, .88) * (.86 + .16 * g), li * .94); c *= mix(.55, 1., lisse(0., -.12, court)); poli = .34; n = normalize(n + vec3f(g - .5, 0., g2 - .5) * .30 * fin);
  } else if (bande < 0.) {
    // résine couleur terre, filet clair
    c = mix(vec3f(.60, .275, .205), vec3f(.76, .40, .29), grand) * (1. + (.16 * (g - .5) + .12 * (g2 - .5)) * fin); let u = e * .8 + .003; c = mix(c, vec3f(.92, .80, .66), max(trait_(abs(q.x - 6.42) + step(11.42, q.y) * 9., .03, u), trait_(abs(q.y - 11.42) + step(6.42, q.x) * 9., .03, u)) * .8); c *= mix(.70, 1., lisse(0., .10, court)); poli = .5;
  } else {
    // dalles de pierre blonde, jamais deux pareilles
    let r = floor(p.y / .62); let x = p.x / 1.04 + fract(r * .5) + b1(vec2f(r, 5.)) * .3; let id = vec2f(floor(x), r); let f = vec2f(fract(x) * 1.04, fract(p.y / .62) * .62); let j = min(min(f.x, 1.04 - f.x), min(f.y, .62 - f.y)); let k = b1(id + 17.); let h = b1(id * 1.7 + 41.);
    c = mix(vec3f(.62, .42, .30), vec3f(.86, .68, .50), k * .8 + .2 * h); c = mix(c, vec3f(.74, .46, .36), step(.78, h) * .6); c *= .80 + .34 * bf(p * 2.6 + k * 30.) + .10 * (g - .5) * fin; let jo = lisse(.013 + e, .013 - e * .4, j); c = mix(c, vec3f(.30, .19, .15), jo * .8 * lisse(.12, .02, e)); c *= .90 + .10 * lisse(.0, .06, j); poli = .75; n = normalize(n + vec3f(k - .5, 0., h - .5) * .05);
  }
  // pétales tombés, plus nombreux près des bacs et de la balustrade
  { let cell = p * 5.5; let i = floor(cell); let h1 = b1(i + 31.); let dru = .10 + .40 * lisse(4.6, 8., q.x) + .25 * lisse(10., 13., q.y); if (h1 < dru * lisse(-.6, .4, court + .3 * grand)) { let a = h1 * 90.; let d = fract(cell) - .5 - (vec2f(b1(i + 3.), b1(i + 77.)) - .5) * .5; let r = vec2f(cos(a) * d.x - sin(a) * d.y, sin(a) * d.x + cos(a) * d.y); let u = e * 5.5; let f = lisse(.17 + u, .17 - u * .5, length(r * vec2f(1., 1.7)) + .10 * r.x) * lisse(.12, .03, e); c = mix(c, mix(vec3f(.95, .52, .62), vec3f(1., .80, .82), b1(i + 9.)), f * .9); } }
  // là où la balle vient de rebondir : une marque ovale, le sable chassé autour
  for (var i = 0; i < 2; i++) { let t = M.reglages[i]; if (t.w > 0.) { let d = p - t.xy; let u = vec2f(sin(t.z), cos(t.z)); let r = length(vec2f(dot(d, u) * .62, dot(d, vec2f(-u.y, u.x)))); if (r < .3) { let f = min(t.w, 1.); c *= 1. - .50 * f * lisse(.075, .035, r); c = mix(c, vec3f(.92, .80, .62), f * .55 * lisse(.07, .10, r) * lisse(.24, .10, r) * (.4 + .9 * g)); } } }
  let so = l.r * ombre(s.m, vec3f(0., 1., 0.)); let ci = l.g; var o = c * (M.reglages[2].rgb * .5771 * so * 1.08 + M.reglages[3].rgb * (ci * .92 + .05)); let nv = max(dot(n, v), 0.); let fr = pow(1. - nv, 4.);
  o += couchant(reflect(-v, n)) * poli * ci * (.012 + .34 * fr); let hh = max(dot(n, normalize(v + VERS)), 0.); o += M.reglages[2].rgb * so * poli * (pow(hh, 24.) * .16 + pow(hh, 160.) * .22); return vec4f(embrumer(o, s.m), recul(s.ecran));
}
//=== vitre
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f, @location(1) @interpolate(flat) n: vec3f }
@vertex fn vs(e: E) -> S { var m = (objets[RANG].place * vec4f(e.position, 1.)).xyz; let n = normalize((objets[RANG].place * vec4f(e.normale, 0.)).xyz); return S(V.vp * vec4f(m, 1.), m, n); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let cote = abs(s.n.x) > .5; let x = select(s.m.x, s.m.z, cote); let large = select(1.66667, 2., cote); var v = normalize(V.oeil.xyz - s.m); var n = s.n; if (dot(n, v) < 0.) { n = -n; }
  // un choc fait onduler la vitre autour du point touché
  let d = s.m - M.reglages[0].xyz; let r = length(d); let t = M.reglages[1].x; let choc = M.reglages[0].w * exp(-t * 5.) * exp(-r * .9) * sin(r * 9. - t * 46.); let u = select(vec3f(1., 0., 0.), vec3f(0., 0., 1.), cote); n = normalize(n + (u * dot(d, u) + vec3f(0., d.y, 0.)) / max(r, .1) * choc * .35);
  let nv = max(dot(n, v), 0.); let fr = .05 + .95 * pow(1. - nv, 5.); let R = reflect(-v, n); let e = max(fwidth(x), fwidth(s.m.y));
  // ce qui se reflète : le ciel, et la masse rose des arbres à hauteur d'œil
  var c = couchant(vec3f(R.x, abs(R.y), R.z)); let arbres = lisse(.50, .30, abs(R.y) + .22 * bn(vec2f(R.x + R.z, R.y) * 7. + s.m.xy * .15)); c = mix(c, vec3f(.72, .30, .42), arbres * .55); var a = clamp(fr * .8 + .025, 0., .42); c = mix(c, vec3f(.52, .92, .90), .30);
  // longs éclats en biais, qui glissent quand on bouge
  let o = x - s.m.y * .55 + (V.oeil.x * .22 + V.oeil.z * .1) * select(1., .4, cote); let ec = lisse(.70, .97, sin(o * 1.25)) * .55 + lisse(.86, .99, sin(o * 1.25 + .75)) * .6; let doux = lisse(.1, .9, s.m.y) * lisse(3.1, 1.8, s.m.y); c = mix(c, vec3f(1.15, .98, .86), ec * .7); a += ec * .15 * (.35 + .65 * doux) + abs(choc) * .30;
  // la tranche verte de chaque panneau, son chant du haut, les attaches
  let k = abs(fract(x / large + select(.5, 0., cote)) - .5); let b = (.5 - k) * large; let tr = lisse(.014 + e, .014 - e * .3, b); let hautb = lisse(.02 + e, .02 - e * .3, 3. - s.m.y); let bas = lisse(.05 + e, .05, s.m.y); c = mix(c, vec3f(.62, 1.05, .98), max(tr, hautb) * .9); a = max(a, max(tr * .62, hautb * .75)); c = mix(c, vec3f(.80, .74, .70), bas); a = max(a, bas * .9);
  let at = min(length(vec2f(b, s.m.y - .55)), length(vec2f(b, s.m.y - 2.45))); let vis = lisse(.05 + e, .05 - e * .3, at); c = mix(c, vec3f(.92, .88, .84), vis); a = max(a, vis * .9); c += V.sol.rgb * pow(max(dot(R, VERS), 0.), 260.) * 2.;
  // la vitre entre nous et le court s'efface : seuls restent ses éclats et un soupçon de tranche
  a *= select(1., .14 + .5 * ec * (1. - max(tr, vis)), s.m.z > 9.9 && V.oeil.z > 10.); return vec4f(embrumer(c, s.m), min(a, 1.));
}
