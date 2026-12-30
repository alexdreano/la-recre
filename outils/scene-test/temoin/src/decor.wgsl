// Les matières du témoin. L'en-tête donne le soleil et le ciel du lieu ; « roche » et « feuille » viennent de moteur/src/commun/decor.wgsl.
const VERS = vec3f(-.5557, .5771, -.5985);
fn air(v: vec3f) -> vec3f { let y = max(v.y, 0.); let a = max(dot(v, V.astre.xyz), 0.); return mix(vec3f(1.02, .60, .46), vec3f(.30, .40, .86), sqrt(y)) + vec3f(1., .62, .30) * pow(a, 6.) * .5; }
//=== terre
// lumière du décor déjà dans les sommets ; s'y ajoute l'ombre de ce qui bouge. Herbe rase, deux verts, petites fleurs
struct S { @builtin(position) ecran: vec4f, @location(0) k: vec3f, @location(1) n: vec4f, @location(2) m: vec3f }
@vertex fn vs(e: E) -> S { let p = M.reglages[0].xyz + vec3f(e.place.xyz) * vec3f(M.reglages[0].w, M.reglages[1].xy); return S(V.vp * vec4f(p, 1.), lumiere(e.lumiere), e.normale, p); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let p = s.m.xz; let n = normalize(s.n.xyz); let w = max(fwidth(p.x), fwidth(p.y)); let fin = lisse(.03, .006, w); let brins = bn(p * vec2f(60., 22.)) * .5 + bn(p * vec2f(23., 71.) + 9.) * .5; let grand = bf(p * .7 + 3.);
  var c = max(s.k, vec3f(0.)); c *= mix(vec3f(.82, .92, .86), vec3f(1.2, 1.08, .8), lisse(.35, .65, grand)) * (1. + (brins - .5) * .7 * fin);
  let so = ombre(s.m, n); c *= mix(vec3f(.42, .46, .66), vec3f(1.), max(so, 1. - max(s.n.w, 0.)));
  let q = p * 3.1; let i = floor(q); let h = b1(i + 5.); if (h > .84) { let d = fract(q) - .5 - (vec2f(b1(i + 1.), b1(i + 2.)) - .5) * .5; let a = atan2(d.y, d.x); let r = length(d); let l = max(max(s.k.r, s.k.g), s.k.b) * 1.9; let f = lisse(.11 + w * 2., .10 - w, r * (1.25 - .35 * abs(cos(a * 2.5 + h * 20.)))); c = mix(c, select(vec3f(1., .92, .88), vec3f(1., .62, .74), h > .92) * l, f); c = mix(c, vec3f(1., .72, .22) * l, lisse(.035 + w, .03, r)); }
  let v = normalize(V.oeil.xyz - s.m); let b = 1. - max(dot(n, v), 0.); c += vec3f(.9, .8, .3) * b * b * b * .12 * so; return vec4f(embrumer(c, s.m), recul(s.ecran));
}
//=== bille
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f, @location(1) n: vec3f, @location(2) c: vec3f }
@vertex fn vs(e: E) -> S { let m = (objets[RANG].place * vec4f(e.position, 1.)).xyz; return S(V.vp * vec4f(m, 1.), m, normalize((objets[RANG].place * vec4f(e.normale, 0.)).xyz), e.couleur); }
@vertex fn vsOmbre(e: E) -> @builtin(position) vec4f { return V.ombre * objets[RANG].place * vec4f(e.position, 1.); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let n = normalize(s.n); let v = normalize(V.oeil.xyz - s.m); var c = eclairer(Surface(s.c, n, v, .32, 0., 0.), s.m, n); let b = 1. - max(dot(n, v), 0.);
  c += air(reflect(-v, n)) * (.04 + .5 * pow(b, 5.)); let h = max(dot(n, normalize(v + VERS)), 0.); c += V.soleils[0].couleur.rgb * ombre(s.m, n) * pow(h, 220.) * .6; c *= mix(.72, 1., lisse(-1., .1, n.y)); return sain(vec4f(embrumer(c, s.m), recul(s.ecran)));
}
