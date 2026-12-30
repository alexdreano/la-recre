// Les matières propres à Zou. L'heure et la lumière viennent de moteur/src/commun/heures.wgsl ; le décor, de lieu.wgsl.
//=== vivant
// L'avion : une feuille de papier pliée. ton.a : dans une pièce, où le ciel compte double pour les murs, pas pour lui. couleur : (t, s) sa place dans la feuille, sa clarté ; couleur.a : 1 l'aile, 2 le pli du dessus, 3 la quille. ton : l'encre de ses bords
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f, @location(1) n: vec3f, @location(2) c: vec4f, @location(3) @interpolate(flat) t: vec4f }
fn ou(e: E) -> vec3f { let p = vec4f(e.position, 1.); return vec3f(dot(e.ra, p), dot(e.rb, p), dot(e.rc, p)); }
@vertex fn vs(e: E) -> S { let m = ou(e); let n = e.normale; return S(V.vp * vec4f(m, 1.), m, normalize(vec3f(dot(e.ra.xyz, n), dot(e.rb.xyz, n), dot(e.rc.xyz, n))), e.couleur, e.ton); }
@vertex fn vsOmbre(e: E) -> @builtin(position) vec4f { return V.ombre * vec4f(ou(e), 1.); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let v = normalize(V.oeil.xyz - s.m); var n = normalize(s.n); let dos = dot(n, v) < 0.; if (dos) { n = -n; } let u = s.c.xy; let w = fwidth(u.x) + .0005; let blanc = vec3f(.90, .87, .81); let encre = max(s.t.rgb, vec3f(0.)); let pale = mix(encre, vec3f(1., .97, .92), .62); var c = blanc; let g = s.c.a;
  if (g < 1.5) { c = mix(c, pale, lisse(.57 - w, .57 + w, u.x)); c = mix(c, encre, lisse(.655 - w, .655 + w, u.x)); c = mix(c, blanc, lisse(.70 - w, .70 + w, u.x) * lisse(.735 + w, .735 - w, u.x)); }
  else if (g < 2.5) { c = mix(c, pale, lisse(.90 - w, .90 + w, u.x)); } else { c = mix(c, encre, lisse(.82 - w, .82 + w, u.x)); }
  let q = u * vec2f(60., 90.); c *= (.965 + .05 * bn(q + 40.) + .03 * bn(q * 3.7 + 90.)) * s.c.z;
  let so = ombre(s.m, n); let l = V.soleils[0].vers.xyz; var o = eclairer(Surface(c, n, v, .62, 0., 0.), s.m, n) + c * lampes(s.m, n);
  // le jour traverse le papier : l'aile à contre-jour s'éclaire
  o += c * mix(vec3f(1.), c, .5) * V.soleils[0].couleur.rgb * IPI * .55 * max(-dot(n, l), 0.) * mix(.5, 1., so); let b = 1. - max(dot(n, v), 0.); o += mix(V.soleils[0].couleur.rgb * .25, V.haut3.rgb, .3) * b * b * b * .45 * (.4 + .6 * c); o += c * (.05 + .09 * V.haut3.w);
  // le papier blanc reste blanc : sans cela, un grand ciel bleu le teindrait tout entier
  let gris = dot(o, vec3f(.3, .55, .15)); o = mix(o, gris * c / max(dot(c, vec3f(.3, .55, .15)), .02) * vec3f(1.02, 1., .97), .5); return sain(vec4f(o * mix(1., .6, s.t.a), 0.));
}
//=== verre
// Les anneaux : une couronne de papier plissé, qui s'efface quand on la traverse. ton.a : de 0, il attend, à 1, c'est le prochain ; négatif : il se défait
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f, @location(1) n: vec3f, @location(2) c: vec4f, @location(3) @interpolate(flat) t: vec4f }
@vertex fn vs(e: E) -> S { let p = vec4f(e.position, 1.); let m = vec3f(dot(e.ra, p), dot(e.rb, p), dot(e.rc, p)); let n = e.normale; return S(V.vp * vec4f(m, 1.), m, normalize(vec3f(dot(e.ra.xyz, n), dot(e.rb.xyz, n), dot(e.rc.xyz, n))), e.couleur, e.ton); }
// ce qu'elle laisse voir se compte en points, un sur quatre, deux… : mélangée, elle cacherait encore ce qui est derrière elle
struct F { @location(0) c: vec4f, @builtin(sample_mask) points: u32 }
const POINTS = array<u32, 5>(0u, 1u, 9u, 11u, 15u);
@fragment fn fs(s: S) -> F {
  let D = length(V.oeil.xyz - s.m); let v = (V.oeil.xyz - s.m) / D; var n = normalize(s.n); if (dot(n, v) < 0.) { n = -n; } let c = max(s.t.rgb, vec3f(0.)) * s.c.z; let vif = max(s.t.a, 0.); let so = ombre(s.m, n); let l = V.soleils[0].vers.xyz; var o = c * (ciel(n, 1.) * .8 + V.rebond.rgb * .5 + V.soleils[0].couleur.rgb * IPI * (max(dot(n, l), 0.) + .4 * max(-dot(n, l), 0.)) * so); o += c * (.42 + .35 * V.haut3.w + vif * (.35 + .25 * sin(V.oeil.w * 5.))); let b = 1. - max(dot(n, v), 0.); o += (c * .6 + .3) * b * b * .35;
  let a = lisse(3.5, 12., D) * (1. - max(-s.t.a, 0.)) * lisse(330., 230., D); let grain = fract(52.98 * fract(dot(floor(s.ecran.xy), vec2f(.06711, .00584)))); let k = u32(clamp(a * 4. + grain, 0., 4.)); if (k == 0u) { discard; } let z = -(V.vue * vec4f(s.m, 1.)).z; return F(sain(vec4f(mix(o, V.brume.rgb, lisse(V.brume.w, V.divers.x * .8, z) * .7), 1.)), POINTS[k]);
}
//=== mer
// La mer : un miroir que la houle déforme, des lagons clairs autour des îlots et le long du village, l'écume, le chemin de soleil. carteT : l'image reflétée. os[0] : couleurs (large, bord) ; os[1] à os[3] : dix îlots (x, z, rayon) ; os[4][0] : le village, de z à z
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f }
@vertex fn vs(e: E) -> S { let m = (objets[RANG].place * vec4f(e.position, 1.)).xyz; return S(V.vp * vec4f(m, 1.), m); }
fn houle(p: vec2f) -> f32 { let t = V.oeil.w; return bn(p * vec2f(.16, .26) + vec2f(t * .13, t * .22) + 4000.) * 1.5 + .7 * bn(p * vec2f(.42, .6) - vec2f(t * .3, -t * .35) + 4000.) + .3 * bn(p * 1.3 + t * .55 + 4000.); }
fn fine(p: vec2f) -> f32 { let t = V.oeil.w; return .16 * bn(p * 3.1 - t * .8 + 4000.) + .07 * bn(p * 7.3 + t * 1.1 + 4000.); }
fn maille(p: vec2f) -> f32 { let i = floor(p); let f = p - i; var a = 9.; var b = 9.; for (var y = -1; y < 2; y++) { for (var x = -1; x < 2; x++) { let g = vec2f(f32(x), f32(y)); let h = aux(i + g).xy; let o = .5 + .4 * sin(V.oeil.w * .9 + 6.28 * h); let d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) { b = d; } } } return b - a; }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let p = s.m.xz; let t = V.oeil.w; let D = length(s.m - V.oeil.xyz); let v = (s.m - V.oeil.xyz) / D; let nu = V.haut3.w; let sol = V.soleils[0].couleur.rgb; let s1 = sol / max(max(sol.r, sol.g), max(sol.b, .01)); let large_ = os[0][0].rgb; let clair = os[0][1].rgb; let q = p + 4000.;
  var pr = 1000.; for (var i = 1; i < 4; i++) { for (var j = 0; j < 4; j++) { let k = os[i][j]; if (k.z > 0.) { pr = min(pr, length(p - k.xy) - k.z); } } } pr += (bn(q * .22) - .5) * 3.4 + (bn(q * .8) - .5) * 1.1; let vi = os[4][0]; let cote = lisse(-52., 6., p.y - vi.x) * lisse(vi.y + 20., vi.y, p.y); let bas = max(exp(-max(pr, 0.) * .11), cote * .8); let gros = bf(q * .02);
  var c = mix(large_ * (.8 + .4 * gros), clair, lisse(.06, .85, bas)); c = mix(c, mix(clair, vec3f(1., .86, .58), .6), lisse(.70, 1.05, exp(-max(pr, 0.) * .28)) * (1. - nu * .5)); let pres = lisse(120., 20., D);
  // la lumière qui danse sur le fond, là où l'eau est claire
  if (pres > 0. && bas > .1) { let mai = 1. - lisse(0., .2, maille(q * .42 + vec2f(bn(q * .5) * .6, t * .12))); c += mix(clair, s1, .5) * mai * .15 * bas * pres * mix(1., .4, nu); }
  let so = ombre(s.m, vec3f(0., 1., 0.)); c *= ciel(vec3f(0., 1., 0.), 1.) * .5 + V.rebond.rgb * .2 + sol * IPI * .62 * so;
  let d = .22 + D * .006; let h = houle(q); let k = 1.15 / (1. + D * .012); let f0 = fine(q); let e = .12; let fi = lisse(70., 12., D); let g = vec2f((h - houle(q + vec2f(d, 0.))) * k / (d * 3.2) + (f0 - fine(q + vec2f(e, 0.))) * fi / (e * 5.), (h - houle(q + vec2f(0., d))) * k / (d * 3.2) + (f0 - fine(q + vec2f(0., e))) * fi / (e * 5.)); let n = normalize(vec3f(g.x, 1., g.y));
  let fr = .035 + .965 * pow(1. - max(dot(-v, n), 0.), 4.6); let z = V.miroir * vec4f(s.m, 1.); let u = clamp(z.xy / z.w + g * vec2f(.07, .16) * min(1., 40. / D), vec2f(.003), vec2f(.997)); let dedans = lisse(0., .04, min(min(u.x, 1. - u.x), min(u.y, 1. - u.y))); var r = reflect(v, n); r.y = abs(r.y); let rf = mix(airDe(r, 0.), textureSampleLevel(carteT, carteS, vec2f(u.x, 1. - u.y), 0.).rgb, dedans);
  c = mix(c, min(rf, vec3f(2.5)), clamp(fr * .9, 0., .82)); let br = max(dot(r, V.astre.xyz), 0.); c += s1 * (pow(br, 60.) * .34 + pow(br, 520.) * 3.4) * mix(1., .7, nu) * mix(.4, 1., so);
  // l'écume : trois rubans qui respirent autour des îlots, des moutons au large
  let bo = pr + sin(t * .8 + bn(q * .15) * 6.) * .5; let gm = bn(q * 1.6) * .6 + bn(q * 4.3) * .4; var mo = lisse(1.1, .1, abs(bo - .4)) * (.55 + .6 * gm) + lisse(.45, .0, abs(bo - 2.7 - sin(t * .5) * .8 - gm)) * .6 * gm + lisse(.4, .0, abs(bo - 5.2 - sin(t * .4 + 1.) - gm * 1.6)) * .35 * gm; mo += lisse(1.72, 2.1, h + .3 * gm) * .5 * bn(q * 1.1) * lisse(200., 20., D);
  c = mix(c, (ciel(vec3f(0., 1., 0.), 1.) * .6 + sol * IPI * .8 * mix(.4, 1., so)), clamp(mo, 0., 1.) * .8); let w = lisse(V.brume.w * .5, V.divers.x, D); return sain(vec4f(mix(c, mix(V.brume.rgb, airDe(vec3f(v.x, .01, v.z), 0.), .5), w), recul(s.ecran)));
}
