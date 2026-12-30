//=== sol
// Le sol de la planche : dalles claires, joints, soleil et ciel lus dans l'image du sol, ombre de ce qui bouge par-dessus
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f }
@vertex fn vs(e: E) -> S { return S(V.vp * vec4f(e.position, 1.), e.position); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let p = s.m.xz; let n0 = vec3f(0., 1., 0.); let v = normalize(V.oeil.xyz - s.m); let w = max(fwidth(p.x), fwidth(p.y)); let fin = lisse(.03, .006, w);
  let q = p / 1.6; let i = floor(q); let f = (abs(fract(q) - .5) - .5) * 1.6; let joint = lisse(.014 + w, .008, min(-f.x, -f.y)); let ton = b1(i + 30.);
  var c = mix(vec3f(.62, .50, .42), vec3f(.70, .56, .50), ton) * (.86 + .28 * bf(p * .7 + ton * 9.)); let g = bn(p * 60.); c *= 1. + (g - .5) * .16 * fin; c *= mix(1., .55, joint * .8);
  let e = auSol(s.m); let so = mobile(s.m, n0, e.rgb); let lum = recue(s.m, n0, e.rgb, e.a, 0., so) + teinteLampes(p) * V.milieu3.w; var o = c * lum;
  let r = reflect(-v, n0); let b = pow(1. - max(v.y, 0.), 5.); let h = max(dot(n0, normalize(v + V.astre.xyz)), 0.); o += V.soleils[0].couleur.rgb * IPI * dot(e.rgb, V.maitre.xyz) * so * pow(h, 60.) * .22; o += ciel(r, .4) * e.a * (.02 + .3 * b) * (1. - joint);
  return sain(vec4f(embrumer(o, s.m), recul(s.ecran)));
}
