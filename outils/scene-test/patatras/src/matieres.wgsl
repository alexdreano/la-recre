// Les matières propres à Patatras. L'heure et la lumière viennent de moteur/src/commun/heures.wgsl.
//=== sol
// Terrazzo poli, filets de laiton, peinture au pochoir. carteT : terrazzo, qui se répète ; carte2T : la peinture vue de dessus. Percé par les deux bassins
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f }
@vertex fn vs(e: E) -> S { return S(V.vp * vec4f(e.position, 1.), e.position); }
fn bassin(p: vec2f, a: f32, b: f32, z: f32, r: f32) -> f32 { return length(p - vec2f(clamp(p.x, a, b), z)) - r; }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let p = s.m.xz; let n0 = vec3f(0., 1., 0.); let v = normalize(V.oeil.xyz - s.m); let w = max(fwidth(p.x), fwidth(p.y)); let te = textureSample(carteT, carteS, p * .34).rgb; let u = (p + vec2f(54., 36.)) / vec2f(108., 72.); let trouble = (vec2f(bn(p * 9.), bn(p * 9. + 7.)) - .5) * .0004; let pe = textureSample(carte2T, carteS, clamp(u + trouble, vec2f(.001), vec2f(.999)));
  if (s.m.y < .5 && min(bassin(p, 27., 34., 14., 6.6), bassin(p, 11., 11., 18.5, 5.2)) < 0.) { discard; }
  var c = te * te; let f = abs(fract(p / 6. + .5) - .5) * 6.; let bord = min(f.x, f.y); let joint = lisse(.022 + w, .015, bord) * lisse(.16, .02, w); let net_ = clamp((pe.a - .5) / max(fwidth(pe.a), .02) * .7 + .5, 0., 1.); let k = pochoir(c, pe.rgb * pe.rgb, p, net_ * f32(s.m.y < .5), .55); c = mix(k.rgb, vec3f(.80, .52, .24), joint * .8);
  let e = auSol(s.m); let so = mobile(s.m, n0, e.rgb); let lum = recue(s.m, n0, e.rgb, e.a, 0., so) + teinteLampes(p) * V.milieu3.w; var o = c * lum;
  let b = pow(1. - max(v.y, 0.), 5.); let h = max(dot(n0, normalize(v + V.astre.xyz)), 0.); let us = bf(p * .9); o += V.soleils[0].couleur.rgb * IPI * dot(e.rgb, V.maitre.xyz) * so * (pow(h, 70.) * .34 + pow(h, 12.) * .05) * (1. - k.a * .7) * (.6 + .8 * us); o += ciel(reflect(-v, n0), .3) * e.a * (.03 + .42 * b) * (1. - k.a * .6);
  return sain(vec4f(embrumer(o, s.m), recul(s.ecran)));
}
//=== pre
// L'herbe autour du parc et sur les collines
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f, @location(1) n: vec3f, @location(2) c: vec3f }
@vertex fn vs(e: E) -> S { return S(V.vp * vec4f(e.position, 1.), e.position, e.normale, e.couleur); }
@fragment fn fs(s: S) -> @location(0) vec4f { let p = s.m.xz; let n = normalize(s.n); let g = bf(p * .3); let w = max(fwidth(p.x), fwidth(p.y)); let brins = (bn(p * vec2f(26., 11.)) * .6 + bn(p * vec2f(9., 31.)) * .4 - .5) * lisse(.08, .012, w); var c = s.c * (.66 + .5 * g + .14 * bn(p * 3.2) + .5 * brins); c = mix(c, c * vec3f(1.2, 1.07, .66), lisse(.5, .72, g) * .5); let e = auSol(s.m); let l = recue(s.m, n, e.rgb, e.a * .95, 0., 1.) + teinteLampes(p) * V.milieu3.w; return vec4f(embrumer(c * l, s.m), recul(s.ecran)); }
//=== fresque
// Le mur peint du nord : ciel de pêche, soleils, vagues de couleurs, fleurs géantes. Tout est calculé : net de près comme de loin. uv : mètres, depuis le coin bas gauche
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f }
@vertex fn vs(e: E) -> S { return S(V.vp * vec4f(e.position, 1.), e.position); }
fn plein(d: f32, w: f32) -> f32 { return clamp(.5 - d / w, 0., 1.); }
fn vague(x: f32, y: f32, a: f32, l: f32, f: f32) -> f32 { return y + a * (sin(x / l + f) + .35 * sin(x / l * 2.3 + f * 2.)); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let p = vec2f(s.m.x + 42., s.m.y); let w = max(fwidth(p.x), fwidth(p.y)); let y = p.y / 6.4; var c = mix(vec3f(1., .75, .45), vec3f(.95, .27, .20), lisse(.1, 1., y));
  // deux soleils à rayons
  let q = vec2f(abs(p.x - 42.) - 22., p.y - 3.2); let r = length(q); let a = atan2(q.y, q.x) / 6.2832 * 24.; let ra = abs(fract(a) - .5); let pair = f32(i32(floor(a) + 48.) & 1); let bout = mix(4.6, 5.3, pair); c = mix(c, mix(vec3f(1., .78, .40), vec3f(1., .46, .18), pair), plein((ra - .5 * (1. - (r - 3.3) / (bout - 3.3)) * .55) * r * .26, w) * step(3.25, r) * step(r, bout)); c = mix(c, vec3f(1., .69, .25), plein(r - 3.05, w)); c = mix(c, vec3f(1., .87, .55), plein(r - 2.4, w));
  const T = array<vec3f, 7>(vec3f(.93, .27, .43), vec3f(1., .87, .70), vec3f(.38, .25, .79), vec3f(.14, .07, .34), vec3f(1., .87, .70), vec3f(.012, .21, .27), vec3f(.11, .57, .40));
  var H = array<f32, 7>(vague(p.x, 2.95, .86, 4.7, 0.), vague(p.x, 2.7, .86, 4.7, 0.), vague(p.x, 2.5, .82, 4.67, .02), vague(p.x, 1.82, .62, 3.5, 2.), vague(p.x, 1.55, .54, 3.9, 4.), vague(p.x, 1.38, .54, 3.9, 4.), vague(p.x, .64, .3, 2.5, 1.)); for (var i = 0; i < 4; i++) { c = mix(c, T[i], plein(p.y - H[i], w)); }
  // une fleur géante toutes les quelques cases, de taille et de couleur différentes
  let cx = p.x / 5.2; let i = floor(cx); let h = b1(vec2f(i + 20., 3.)); let h2 = b1(vec2f(i + 20., 9.)); let ray = mix(1.05, 1.95, h); let o = vec2f((fract(cx) - .5 - (h2 - .5) * .22) * 5.2, p.y - mix(3.1, 4.2, h2)); let d = length(o); let an = atan2(o.y, o.x) + h * 3.; let n = select(8., 11., h > .6); let pet = abs(cos(an * n * .5)); let tige = plein(abs(o.x + .25 * sin(o.y * 1.4)) - .11, w) * step(o.y, 0.); c = mix(c, vec3f(.01, .12, .16), tige);
  let fe = vec2f(abs(o.x) - .75, o.y + ray + .35 - abs(o.x) * .45); c = mix(c, vec3f(.11, .57, .40), plein(length(fe * vec2f(.55, 1.5)) - .42, w)); const F = array<vec3f, 4>(vec3f(1., .87, .70), vec3f(.87, .12, .08), vec3f(.38, .25, .79), vec3f(.93, .27, .43)); let t1 = F[i32(h * 3.99)]; let t2 = mix(t1, vec3f(1., .72, .45), .55);
  c = mix(c, t1, plein(d - ray * (.52 + .48 * pow(pet, .55)), w)); c = mix(c, t2, plein(d - ray * (.30 + .52 * pow(pet, 1.6)), w)); c = mix(c, vec3f(.10, .03, .19), plein(d - ray * .3, w)); let gr = length(vec2f(fract(an / 6.2832 * 9.) - .5, 0.) * 6.2832 / 9. * ray * .19 + vec2f(0., d - ray * .19)) - ray * .036; c = mix(c, vec3f(1., .69, .25), plein(gr, w));
  for (var i = 4; i < 7; i++) { c = mix(c, T[i], plein(p.y - H[i], w)); }
  // des briques sous la peinture
  let bq = vec2f(s.m.x + (floor(p.y / .3) % 2.) * .35, p.y) / vec2f(.7, .3); let bc = abs(fract(bq) - .5); let jo = max(lisse(.48, .5, bc.x), lisse(.45, .49, bc.y)) * lisse(.09, .02, w); c *= (.93 + .1 * b1(floor(bq) + 90.)) * (1. - .16 * jo) * mix(.8, 1., lisse(0., 1.2, p.y)) * (.92 + .16 * bf(p * .8));
  let nn = vec3f(0., 0., 1.); let e = vec3f(1.) ; let so = 1.; let la = teinteLampes(s.m.xz + vec2f(0., .8)) * V.milieu3.w * mix(.6, 1.3, y); let l = recue(s.m, nn, e, .55, 0., so) + la; return sain(vec4f(embrumer(c * l, s.m), recul(s.ecran)));
}
//=== eau
// Le lac du sud, et l'eau du bassin
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f }
@vertex fn vs(e: E) -> S { return S(V.vp * vec4f(e.position, 1.), e.position); }
fn onde(p: vec2f) -> f32 { let t = V.oeil.w; return bn(p * vec2f(.35, .9) + vec2f(t * .2, t * .45) + 200.) + .5 * bn(p * vec2f(.9, 2.2) + vec2f(-t * .3, t * .6) + 200.); }
@fragment fn fs(s: S) -> @location(0) vec4f { let k = M.reglages[0].x; let p = s.m.xz * k; let h = onde(p); let n = normalize(vec3f(h - onde(p + vec2f(.3, 0.)), 1.1, h - onde(p + vec2f(0., .3)))); let v = normalize(V.oeil.xyz - s.m); let r = reflect(-v, n); let f = pow(1. - max(dot(n, v), 0.), 3.); let fond = mix(vec3f(.03, .30, .40), vec3f(.10, .55, .60), h * .6); var c = fond * (ciel(vec3f(0., 1., 0.), 1.) + V.soleils[0].couleur.rgb * IPI * .5); c = mix(c, ciel(normalize(vec3f(r.x, abs(r.y), r.z)), .08), .25 + .7 * f); c += V.soleils[0].couleur.rgb * pow(max(dot(r, V.astre.xyz), 0.), 120.) * .7; c += teinteLampes(s.m.xz) * V.milieu3.w * .3; c += vec3f(.5) * lisse(1.16, 1.36, h) * V.bas3.w * .35 * (1. - V.haut3.w * .7); return sain(vec4f(embrumer(c, s.m), recul(s.ecran))); }
//=== planche
// Le plateau (grip, plis d'érable, décor peint), les essieux et les roues, qui tournent ici. couleur : matière × 8, place dans l'épaisseur, côté de l'essieu
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f, @location(1) n: vec3f, @location(2) c: vec3f, @location(3) q: vec3f }
fn rouler(e: E, n: ptr<function, vec3f>) -> vec3f { if (e.couleur.x < .45) { return e.position; } let r = M.reglages[0]; let o = vec3f(0., r.z, select(-r.w, r.w, e.couleur.z > .5)); let c = cos(r.x); let s = sin(r.x); let p = e.position - o; let k = *n; *n = vec3f(k.x, k.y * c - k.z * s, k.y * s + k.z * c); return o + vec3f(p.x, p.y * c - p.z * s, p.y * s + p.z * c); }
@vertex fn vs(e: E) -> S { var n = e.normale; let p = rouler(e, &n); let m = (objets[RANG].place * vec4f(p, 1.)).xyz; return S(V.vp * vec4f(m, 1.), m, normalize((objets[RANG].place * vec4f(n, 0.)).xyz), e.couleur, e.position); }
@vertex fn vsOmbre(e: E) -> @builtin(position) vec4f { return V.ombre * objets[RANG].place * vec4f(e.position, 1.); }
fn bord(d: f32, w: f32) -> f32 { return clamp(.5 - d / w, 0., 1.); }
/// le dessous : soleil et vagues, grandes fleurs, ou nuit étoilée. p : x de −1 à 1 en travers, z de 0 à 4 le long
fn peinture(p: vec2f, quel: i32, w: f32) -> vec3f {
  if (quel == 0) { var c = mix(vec3f(1., .46, .14), vec3f(.87, .12, .08), lisse(0., 1.6, p.y)); c = mix(c, vec3f(1., .80, .44), bord(length(p - vec2f(0., 1.25)) - .62, w)); const T = array<vec3f, 6>(vec3f(.012, .21, .27), vec3f(1., .87, .70), vec3f(.11, .57, .40), vec3f(.012, .21, .27), vec3f(1., .87, .70), vec3f(.03, .11, .34)); for (var i = 0; i < 6; i++) { let k = f32(i); c = mix(c, T[i], bord(1.75 + k * .34 + sin(p.x * 3.6 + k * 1.7) * .11 - p.y, w)); } return c; }
  if (quel == 1) { var c = vec3f(.012, .21, .27); const F = array<vec4f, 5>(vec4f(0., .62, .92, 0.), vec4f(-.55, 1.55, .72, 1.), vec4f(.62, 2.2, .8, 2.), vec4f(-.4, 2.95, .85, 3.), vec4f(.6, 3.6, .7, 0.)); const T = array<vec3f, 4>(vec3f(1., .87, .70), vec3f(.87, .12, .08), vec3f(.93, .27, .43), vec3f(1., .40, .18)); for (var i = 0; i < 5; i++) { let f = F[i]; let q = p - f.xy; let r = length(q); let a = atan2(q.y, q.x); c = mix(c, T[i32(f.w)], bord(r - f.z * (.6 + .4 * abs(cos(a * 3.5 + f.x * 3.))), w)); c = mix(c, select(vec3f(1., .69, .25), vec3f(1., .87, .70), f.w == 1.), bord(r - f.z * .26, w)); } return c; }
  var c = mix(vec3f(.024, .023, .17), mix(vec3f(.26, .16, .67), vec3f(.93, .27, .43), lisse(2.2, 4., p.y)), lisse(.4, 2.6, p.y)); let l = bord(length(p - vec2f(-.05, 1.1)) - .66, w) * bord(.58 - length(p - vec2f(.22, .92)), w); c = mix(c, vec3f(1., .85, .54), l); const E_ = array<vec3f, 7>(vec3f(-.5, .42, .2), vec3f(.55, .5, .3), vec3f(.6, 1.8, .26), vec3f(-.5, 2.05, .4), vec3f(.4, 2.7, .46), vec3f(-.55, 3.05, .24), vec3f(.0, 3.5, .34)); for (var i = 0; i < 7; i++) { let q = p - E_[i].xy; let a = atan2(q.x, -q.y); let f = abs(fract(a / 1.25664 + .5) - .5) * 1.25664; let r = length(q); let s = sin(.314159); let d = (r * cos(f) * .588 + r * sin(f) * .809) - E_[i].z * .588; c = mix(c, vec3f(1., .73, .24), bord(d * 1.2, w)); } return c;
}
@fragment fn fs(s: S) -> @location(0) vec4f {
  let k = i32(s.c.x * 8. + .5); var n = normalize(s.n); let v = normalize(V.oeil.xyz - s.m); var c = vec3f(0.); var ru = .5; var br = .2; var metal = 0.; let w = max(max(fwidth(s.q.x), fwidth(s.q.z)), fwidth(s.q.y)); let quel = i32(M.reglages[0].y);
  switch (k) {
    case 0: { let g = bn(s.q.xz * 900.); let fin = lisse(.0016, .0004, w); c = vec3f(.047, .032, .075) * (1. + (g - .5) * .9 * fin); let r = length(vec2f(s.q.x, s.q.z)); c = mix(c, vec3f(.93, .33, .22), bord(abs(r - .045) - .006, max(w, 1e-4)) + bord(r - .014, max(w, 1e-4))); ru = .95; br = .03 + step(.93, g) * .3 * fin; }
    case 1: { let l = s.c.y * 5.; let i = floor(l); c = select(vec3f(.74, .42, .17), select(vec3f(.012, .28, .34), vec3f(.87, .12, .08), i == 3.), i == 1. || i == 3.); c *= .9 + .2 * bn(vec2f(s.q.z * 60., l)); }
    case 2: { c = peinture(vec2f(s.q.x / .113, (s.q.z / .84 + .5) * 4.), quel, max(w / .113, 1e-4) * 1.5); let u = bf(s.q.xz * vec2f(40., 12.)); c = mix(c, vec3f(.74, .42, .17), lisse(.62, .70, u) * .55); ru = .3; br = .8; }
    case 3: { c = vec3f(.80, .78, .82); metal = 1.; ru = .3; br = .9; }
    default: { let r = length(s.q.yz - vec2f(M.reglages[0].z, select(-M.reglages[0].w, M.reglages[0].w, s.c.z > .5))); const T = array<vec3f, 3>(vec3f(1., .48, .08), vec3f(.93, .27, .43), vec3f(.10, .60, .45)); c = mix(T[quel], vec3f(1., .87, .70), bord(r - .0195, max(w, 1e-4))); let a = atan2(s.q.y - M.reglages[0].z, s.q.z - select(-M.reglages[0].w, M.reglages[0].w, s.c.z > .5)); c *= 1. - .35 * bord(abs(r - .026) - .002, max(w, 1e-4)) * step(.3, fract(a * .955)); ru = .25; br = .8; }
  }
  let so = ombre(s.m, n); var o = eclairer(Surface(c * (1. - metal * .7), n, v, ru, 0., 0.), s.m, n); o += c * lampes(s.m, n); let b = 1. - max(dot(n, v), 0.); o += ciel(reflect(-v, n), .15 + ru * .4) * mix(vec3f(.05 + .4 * pow(b, 5.)) * br, c * .8, metal); let h = max(dot(n, normalize(v + V.astre.xyz)), 0.); o += V.soleils[0].couleur.rgb * so * pow(h, mix(160., 30., ru)) * .4 * br; o *= mix(.7, 1., lisse(-1., .1, n.y));
  return sain(vec4f(embrumer(o, s.m), recul(s.ecran)));
}
