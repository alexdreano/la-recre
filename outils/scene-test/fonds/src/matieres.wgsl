//=== sol
// Le sol de la planche : terrazzo poli, filets de laiton, cercles peints ; soleil et ciel lus dans l'image du sol, ombre de ce qui bouge par-dessus
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f }
@vertex fn vs(e: E) -> S { return S(V.vp * vec4f(e.position, 1.), e.position); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let p = s.m.xz; let n0 = vec3f(0., 1., 0.); let v = normalize(V.oeil.xyz - s.m); let w = max(fwidth(p.x), fwidth(p.y)); let fin = lisse(.03, .006, w);
  var te = textureSample(carteT, carteS, p * .34).rgb; var c = te * te; let q = p / 3.; let i = floor(q); let f = abs(fract(q) - .5) * 3.; let bord = 1.5 - max(f.x, f.y); let joint = lisse(.020 + w, .013, bord) * lisse(.2, .03, w); let ro = length(p - vec2f(-2.6, -1.7)); let motif = floor(ro * 1.15); let peinte = select(0., 1., ro < 5.2 && motif > 1.);
  let k = pochoir(c, select(select(vec3f(.87, .15, .10), vec3f(1., .82, .66), motif == 3.), vec3f(.012, .21, .27), motif == 4.), p, peinte, .55); c = mix(k.rgb, vec3f(.80, .52, .24), joint * .8);
  let e = auSol(s.m); let so = mobile(s.m, n0, e.rgb); let lum = recue(s.m, n0, e.rgb, e.a, 0., so) + teinteLampes(p) * V.milieu3.w; var o = c * lum;
  let r = reflect(-v, n0); let b = pow(1. - max(v.y, 0.), 5.); let h = max(dot(n0, normalize(v + V.astre.xyz)), 0.); o += V.soleils[0].couleur.rgb * IPI * dot(e.rgb, V.maitre.xyz) * so * (pow(h, 60.) * .3 + pow(h, 12.) * .05) * (1. - k.a * .7); o += ciel(r, .3) * e.a * (.03 + .4 * b) * (1. - k.a * .6);
  return sain(vec4f(embrumer(o, s.m), recul(s.ecran)));
}
