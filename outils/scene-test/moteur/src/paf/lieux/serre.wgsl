// Serre tropicale : ciel du matin, verrière, bassin, cascade et rayons. Traduits de games/paf/decor-serre.js, à garder pareils.
fn dehors(v: vec3f) -> vec3f {
  let y = max(v.y, 0.); let a = max(dot(v, V.astre.xyz), 0.); var c = mix(vec3f(.86, .95, .86), vec3f(.5, .82, .96), lisse(0., .3, y)); c = mix(c, vec3f(.2, .55, .92), lisse(.2, .9, y)); let p = v.xz / (y + .2) * 1.1 + V.oeil.w * .006;
  if (y > .03) { let f = bf(p); let k = lisse(.45, .68, f) * lisse(.03, .2, y); if (k > 0.) { c = mix(c, vec3f(1.08, 1.06, 1.) * (.86 + .2 * lisse(-.05, .12, f - bf(p + V.astre.xz * .2))), k * .85); } } c += vec3f(1., .86, .5) * (pow(a, 7.) * .3 + pow(a, 160.) * 1.4);
  let az = atan2(v.x, -v.z); if (v.y < .19) { for (var i = 0; i < 2; i++) { let o = f32(i); let t = (.13 - o * .05) * (.4 + bf(vec2f(az * (3. + o * 3.) + o * 7., o * 4. + 2.))); c = mix(c, mix(vec3f(.55, .82, .7), vec3f(.22, .6, .4), o * .8), lisse(t + .003, t - .003, v.y)); } } return c;
}
fn vs_ciel(e: E) -> S { var s = sortie(poser(e.position), vec4f(1.), vec2f(0.)); s.m = e.position; s.ecran.z = s.ecran.w; return s; }
fn fs_ciel(s: S) -> vec4f { return vec4f(dehors(normalize(s.m)), 1.); }
fn vs_serre(e: E) -> S { return sortie(poser(e.position), vec4f(1.), vec2f(0.)); }
fn fs_serre(s: S) -> vec4f { let a = atan2(s.m.y - 4.6, s.m.x); let o = a * 5. + s.m.z * .35; let e = lisse(.6, .95, sin(o * 1.3)) * .6 + lisse(.85, .98, sin(o * 2.1 + 1.)) * .6; let b = .5 + .5 * bf(vec2f(a * 6., s.m.z * .5)); return vec4f(.93, 1., .96, (.05 + .1 * e) * b + .03); }
/* bassin : la carte est l'image reflétée */
fn reflet(u: vec2f) -> vec3f { return textureSampleLevel(carteT, carteS, vec2f(u.x, 1. - u.y), 0.).rgb; }
fn houle(p: vec2f) -> f32 { let r = length(p - vec2f(0., -26.6)); let t = V.oeil.w; return bn(p * 1.1 + t * .25) * .5 + .3 * bn(p * 2.6 - t * .4) + .35 * sin(r * 5. - t * 4.) * exp(-r * .42); }
fn vs_mer(e: E) -> S { return sortie(poser(e.position), vec4f(1.), vec2f(0.)); }
fn fs_mer(s: S) -> vec4f {
  let v = normalize(s.m - V.oeil.xyz); let p = s.m.xz; let h = houle(p); let N = normalize(vec3f(h - houle(p + vec2f(.1, 0.)), .55, h - houle(p + vec2f(0., .1)))); let w = V.miroir * vec4f(s.m, 1.); let r = reflet(w.xy / w.w + N.xz * vec2f(.1, .14)); let fr = .12 + .88 * pow(1. - max(dot(-v, N), 0.), 3.);
  var c = mix(vec3f(.02, .24, .24), vec3f(.1, .56, .46), .3 + .4 * h); c = mix(c, r, clamp(fr * 1.1, 0., .9)); c += V.sol.rgb * pow(max(dot(reflect(v, N), V.astre.xyz), 0.), 220.) * 2.; let d = length((p - vec2f(0., -26.6)) * vec2f(.6, 1.)); c = mix(c, vec3f(.93, 1., .98), lisse(1.7, .3, d + .6 * bn(p * 4. + vec2f(0., -V.oeil.w * 1.6))) * .9); return vec4f(c, recul(s.ecran));
}
fn vs_cascade(e: E) -> S { return sortie(poser(e.position), vec4f(1.), e.uv); }
fn fs_cascade(s: S) -> vec4f { let x = s.q.y; let y = s.q.x; let t = V.oeil.w; let f = bf(vec2f(x * 16., y * 2.2 - t * 1.7)); let g = bn(vec2f(x * 42., y * 4. - t * 3.)); return vec4f(mix(vec3f(.3, .76, .84), vec3f(.97, 1., 1.), lisse(.28, .66, f * .75 + g * .3 + y * .12)), lisse(0., .12, x + .08 * g) * lisse(1., .88, x - .08 * g) * .95); }
fn vs_rayon(e: E) -> S { var s = sortie(poser(e.position), vec4f(1.), e.uv); s.r = e.a; return s; }
fn fs_rayon(s: S) -> vec4f { let a = lisse(0., .45, s.q.y) * lisse(1., .55, s.q.y) * lisse(0., .25, s.q.x) * lisse(1., .45, s.q.x); return vec4f(V.sol.rgb * a * (.075 + .035 * sin(V.oeil.w * .35 + s.r)), 1.); }
