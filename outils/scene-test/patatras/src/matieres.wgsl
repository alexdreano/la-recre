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
