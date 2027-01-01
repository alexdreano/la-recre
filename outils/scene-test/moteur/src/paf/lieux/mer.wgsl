// Bord de mer : ciel du couchant et mer. Traduits de games/paf/decor-mer.js, à garder pareils.
/* ciel */
fn fond(v: vec3f) -> vec3f { let y = max(v.y, 0.); let a = max(dot(v, V.astre.xyz), 0.); var c = mix(vec3f(1., .66, .42), vec3f(1., .47, .44), lisse(0., .13, y)); c = mix(c, vec3f(.66, .42, .72), lisse(.09, .3, y)); c = mix(c, vec3f(.24, .32, .74), lisse(.24, .8, y)); return c + vec3f(1., .52, .2) * pow(a, 9.) * .45 + vec3f(1., .78, .42) * pow(a, 90.) * .7; }
fn vs_ciel(e: E) -> S { var s = sortie(poser(e.position), vec4f(1.), vec2f(0.)); s.m = e.position; s.ecran.z = s.ecran.w; return s; }
fn fs_ciel(s: S) -> vec4f {
  let v = normalize(s.m); var c = fond(v); let a = max(dot(v, V.astre.xyz), 0.); let az = atan2(v.x, -v.z);
  // de gros nuages ronds en deux bancs, dorés du côté du soleil, mauves à l'ombre
  if (v.y > .05) { let p = vec2f(az * 5.2 + V.oeil.w * .006, v.y * 12.5); let banc = .16 * lisse(.09, 0., abs(v.y - .19)) + .17 * lisse(.13, 0., abs(v.y - .36)) + .10 * lisse(.45, .8, v.y) - .06; let f = bf(p) + .30 * bn(p * .45 + 4.) + banc; let k = lisse(.62, .76, f) * lisse(.05, .13, v.y);
    if (k > 0.) { let vers = normalize(vec2f(-.05 - az, .10 - v.y) + vec2f(1e-4)); let g = f - bf(p + vers * .3) - .30 * bn((p + vers * .3) * .45 + 4.) - banc; let l = clamp(.30 + g * 3.4 + pow(a, 6.) * .25 - lisse(.70, .95, f) * .38, 0., 1.); c = mix(c, mix(mix(vec3f(.56, .34, .68), vec3f(1.02, .56, .60), lisse(0., .5, l)), vec3f(1.42, 1.06, .78), lisse(.45, 1., l)), k * .92); } }
  c += lisse(.99885, .9991, a) * vec3f(3.4, 2.3, 1.3);
  if (v.y < .115) { for (var i = 0; i < 3; i++) { let o = f32(i); let t = (.075 - o * .02) * (.3 + 1.15 * bf(vec2f(az * (2.6 + o * 1.7) + o * 9., o * 5. + 3.))) - .004; c = mix(c, mix(fond(vec3f(v.x, .02, v.z)), vec3f(.42, .3, .62), .3 + o * .17), lisse(t + .0018, t - .0018, v.y)); } } return vec4f(c, 1.);
}
/* mer : la carte est l'image reflétée */
fn houle(p: vec2f) -> f32 { let t = V.oeil.w; return bn(p * vec2f(.2, .34) + vec2f(t * .12, t * .22)) * 1.4 + .7 * bn(p * vec2f(.5, .8) - vec2f(t * .26, -t * .3)) + .3 * bn(p * 1.7 + t * .5); }
fn reflet(u: vec2f) -> vec3f { return textureSampleLevel(carteT, carteS, vec2f(u.x, 1. - u.y), 0.).rgb; }
fn vs_mer(e: E) -> S { return sortie(poser(e.position), vec4f(1.), vec2f(0.)); }
fn fs_mer(s: S) -> vec4f {
  let e = s.m - V.oeil.xyz; let l = length(e); let v = e / l; let p = s.m.xz; let t = V.oeil.w; let d = .18 + l * .006; let h = houle(p); let k = 1.1 / (1. + l * .014); let N = normalize(vec3f((h - houle(p + vec2f(d, 0.))) * k, d * 3.4, (h - houle(p + vec2f(0., d))) * k)); var r = reflect(v, N); r.y = abs(r.y);
  let w = V.miroir * vec4f(s.m, 1.); let m = w.xy / w.w + N.xz * vec2f(.12, .2); let ref_ = reflet(m) * .6 + reflet(m + N.xz * vec2f(.05, .12)) * .4; let fr = .06 + .94 * pow(1. - max(dot(-v, N), 0.), 3.4); let q = max(abs(p) - vec2f(9.4, 13.6), vec2f(0.)); let bord = length(q); let bas = exp(-bord * .1);
  var c = mix(vec3f(.05, .2, .42), vec3f(.12, .62, .66), bas * .8 + .12 * h); c += vec3f(.1, .22, .2) * lisse(.62, .8, bn(p * .5 + h)) * bas; c = mix(c, ref_, clamp(fr * 1.05, 0., .9)); let a = max(dot(r, V.astre.xyz), 0.); c += V.sol.rgb * (pow(a, 60.) * .5 + pow(a, 520.) * 5.);
  let mo = lisse(.55, .1, abs(bord - .7 - .5 * sin(t * .7 + bn(p * .4) * 7.))) * .85 + lisse(.4, .05, abs(bord - 2.6 - .7 * sin(t * .5 + bn(p * .3) * 6.))) * .5 * bn(p * 2.); c = mix(c, vec3f(1., .86, .76), mo * .75 * lisse(.2, .6, bn(p * 2.6 + t * .2))); return vec4f(mix(c, V.bas.rgb * vec3f(1., .8, .74), lisse(130., 520., l) * .7), recul(s.ecran));
}
