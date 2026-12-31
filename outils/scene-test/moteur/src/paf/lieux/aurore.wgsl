// Aurore boréale : ciel, voiles, lune, forêt au loin et lac gelé. Traduits de games/paf/decor-aurore.js, à garder pareils.
fn fond(v: vec3f) -> vec3f { let y = max(v.y, 0.); return mix(mix(vec3f(.13, .24, .6), vec3f(.07, .11, .42), lisse(0., .24, y)), vec3f(.035, .05, .24), lisse(.18, .85, y)); }
fn voile(v: vec3f, o: f32) -> vec3f {
  let az = atan2(v.x, -v.z); let t = V.oeil.w * .05; let base = .055 + o * .09 + .045 * sin(az * 2.1 + o * 2.4 + t * 2.) + .022 * sin(az * 5.3 - t * 3. + o); let pli = az * (7. + o * 2.) + 1.6 * sin(az * 3.1 + t * 4. + o * 3.) + t * 3.; let r = .55 + .45 * bn(vec2f(pli * 3.2, o * 9. + t * 4.)); let ra = pow(bn(vec2f(pli * 9., o * 5. + t * 6.)), 1.5) * .7 + .45; let h = v.y - base;
  let a = lisse(-.012, .03, h) * exp(-max(h, 0.) * (5.2 - o * .6)); var c = mix(vec3f(.12, 1., .56), vec3f(.16, .72, .98), lisse(.03, .22, h)); c = mix(c, vec3f(.78, .32, 1.), lisse(.16, .42, h)); return c * a * r * ra * (.55 + .45 * sin(az * 1.7 + t * 3. + o * 1.9) * .8 + .3);
}
fn dehors(v: vec3f) -> vec3f {
  var c = fond(v); let az = atan2(v.x, -v.z); let a = max(dot(v, V.astre.xyz), 0.); let p = vec2f(az, v.y) * 46.; let i = floor(p); let h = b1(i); let q = fract(p) - .5 - (vec2f(b1(i + 7.), b1(i + 13.)) - .5) * .7; c += step(.8, h) * lisse(.11, 0., length(q)) * (.5 + .5 * sin(V.oeil.w * (1. + h * 2.) + h * 90.)) * lisse(.06, .3, v.y) * vec3f(.9, .95, 1.2) * 1.3;
  c += voile(v, 0.) + voile(v, 1.) * .8 + voile(v, 2.) * .5; c += vec3f(.7, .8, 1.) * (pow(a, 14.) * .12 + pow(a, 220.) * .5); let d = acos(min(a, 1.)); if (d < .052) { c = mix(c, vec3f(1.5, 1.48, 1.35) * (.86 + .2 * bf(v.xy * 60.)), lisse(.052, .0495, d)); }
  if (v.y < .12) { for (var k = 0; k < 3; k++) { let o = f32(k); let m = vec2f(az * (2.4 + o * 1.6) + o * 11., o * 4. + 1.); let s = bf(m * 1.5) + .35 * abs(bn(m * 6.) - .5); let t = (.085 - o * .02) * s + .006; let n = lisse(.36, .62, bn(vec2f(az * 40., v.y * 70. + o * 9.)) + (v.y / t - .45) * .9); var r = mix(vec3f(.12, .17, .42), vec3f(.4, .54, .9), n * (.7 + .3 * bn(vec2f(az * 90., v.y * 30.)))); r = mix(r, fond(vec3f(v.x, .02, v.z)), .42 - o * .12); r += vec3f(.05, .28, .18) * n; c = mix(c, r, lisse(t + .0022, t - .0022, v.y)); } } return c;
}
fn vs_ciel(e: E) -> S { var s = sortie(poser(e.position), vec4f(1.), vec2f(0.)); s.m = e.position; s.ecran.z = s.ecran.w; return s; }
fn fs_ciel(s: S) -> vec4f { return vec4f(dehors(normalize(s.m)), 1.); }
/* lac gelé : la carte est l'image reflétée */
fn reflet(u: vec2f) -> vec3f { return textureSampleLevel(carteT, carteS, vec2f(u.x, 1. - u.y), 0.).rgb; }
fn veine(q: vec2f) -> f32 { let p = q + 1.6 * vec2f(bf(q * .4), bf(q * .4 + 9.)); return lisse(.035, 0., abs(bn(p * .55) - .5)) + .6 * lisse(.03, 0., abs(bn(p * 1.3 + 5.) - .5)); }
fn vs_mer(e: E) -> S { return sortie(poser(e.position), vec4f(1.), vec2f(0.)); }
fn fs_mer(s: S) -> vec4f {
  let e = s.m - V.oeil.xyz; let l = length(e); let v = e / l; let p = s.m.xz; let N = normalize(vec3f((bf(p * .7) - .5) * .05, 1., (bf(p * .7 + 20.) - .5) * .05)); let w = V.miroir * vec4f(s.m, 1.); let m = w.xy / w.w + N.xz * vec2f(.5, .7); let r = reflet(m) * .4 + reflet(m + vec2f(.006, .012)) * .3 + reflet(m - vec2f(.005, .014)) * .3; let fr = .3 + .7 * pow(1. - max(dot(-v, N), 0.), 2.4);
  var c = mix(vec3f(.05, .2, .44), vec3f(.16, .5, .72), bf(p * .22)); c += vec3f(.3, .55, .7) * veine(p) * .35 * lisse(60., 14., l); c = mix(c, r * 1.25, fr * .9); c += V.sol.rgb * pow(max(dot(reflect(v, N), V.astre.xyz), 0.), 300.) * 1.2; return vec4f(mix(c, vec3f(.42, .58, .95), lisse(.56, .72, bf(p * vec2f(.12, .3) + 3.)) * .5), recul(s.ecran));
}
