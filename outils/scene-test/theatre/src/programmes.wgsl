// Les matières des trois jeux. Chaque partie annoncée par trois signes égal et un nom est un programme ; ce qui précède la première leur est commun. L'éclairage vient de moteur/src/commun.
// P.x : 0 ciel du lieu (numéro, gaîté, force du ciel, leger) ; 1 couleur du sol lointain ; 2 à 10 feux de Pfiou (place, force) ; 11 à 19 leur couleur ; 20 cadre du plateau ; 21 gardien ; 22 nuit ; 23 à 27 sols et eaux ; 28 monde, coin ; 29 brume 1 ; 30 brume 2 ; 31 lune
const RECOIT = true; const OMBRE_CUITE = false; const VERNIS = true; const VELOURS = false;
fn couleurS(c: vec3f) -> vec3f { return c * c * 2.; } // rangée par sa racine, moitié moins forte
fn b2(p: vec2f) -> vec2f { return vec2f(b1(p), b1(p + 37.3)); }
fn lisere_(c: vec3f, n: vec3f, v: vec3f, k: f32) -> vec3f { let f = 1. - max(dot(v, n), 0.); return mix(V.sol.rgb, V.haut.rgb, .35) * (.35 + .65 * max(n.y, 0.)) * f * f * f * k * (c * .7 + .3); }
fn feux(p: vec3f, n: vec3f) -> vec3f { var s = vec3f(0.); for (var i = 0; i < 9; i++) { let f = P.x[2 + i]; if (f.w < .01) { continue; } let d = f.xyz - p; let l = length(d); s += P.x[11 + i].rgb * (f.w / (1. + l * l * .5) * lisse(7., 1., l) * (.34 + .66 * max(dot(n, d / max(l, .001)), 0.))); } return s; }
fn vuA(p: vec3f) -> f32 { let g = P.x[21]; let u = (p.xz - P.x[20].xy) * P.x[20].zw; return max(max(textureSampleLevel(vuT, filtre, u, 0.).r, P.x[0].z), g.z * lisse(4.2, 2., distance(p.xz, g.xy))); }
// Pfiou : liseré, flammes voisines, puis la nuit bleue sur ce que la lanterne n'a pas encore éclairé
fn finirNuit(o0: vec3f, c: vec3f, n: vec3f, m: vec3f) -> vec3f { let v = normalize(V.oeil.xyz - m); var o = o0 + lisere_(c, n, v, .45); let e = vuA(m); let f = feux(m, n); o += c * f; let g = dot(o, vec3f(.3, .55, .15)); let nu = P.x[22].rgb; return mix(mix(vec3f(g), o, .35) * nu * 1.15 + nu * .035, o, clamp(e + dot(f, vec3f(.33)), 0., 1.)); }
struct E { @builtin(instance_index) exemplaire: u32, @location(0) position: vec3f, @location(1) normale: vec4f, @location(2) couleur: vec4f, @location(3) x: vec4f }
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f, @location(1) n: vec3f, @location(2) c: vec3f, @location(3) x: vec4f, @location(4) o: vec3f, @location(5) @interpolate(flat) i: u32, @location(6) n0: vec3f }
// un point de l'œil à l'écran, à la même profondeur que `V.vp` : sinon points, lueurs et flammes passent devant ce qui les cache
fn jeter(v: vec4f) -> vec4f { let p = V.proj * v; return vec4f(p.x, select(p.y, -p.y, V.ecran.w > .5), (p.z + p.w) * .5, p.w); }
fn monter(e: E, p: vec3f, i: u32) -> S { let o = objets[i]; let m = (o.place * vec4f(p, 1.)).xyz; return S(V.vp * vec4f(m, 1.), m, normalize((o.normale * vec4f(e.normale.xyz, 0.)).xyz), couleurS(e.couleur.rgb), e.x, e.position, i, e.normale.xyz); }
fn vent(m: vec3f, s: f32) -> vec3f { let v = V.oeil.w * 1.25 + m.x * .42 + m.z * .31; return vec3f(sin(v) + .4 * sin(v * 2.7 + m.y), 0., cos(v * .8 + m.y) * .7) * s; }
/// des poils : une petite cellule par poil, qui s'affine vers le bout, rassemblés en mèches
fn h3p(q: vec3f) -> vec3f { var p = fract(q * vec3f(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
fn poil(p: vec3f, dens: f32, h: f32, pixel: f32) -> vec4f {
  let mq = p * dens * .17; let me = .5 + .3 * sin(mq.yzx * 1.7 + 1.6 * sin(mq.zxy * 1.3)) + .2 * sin(mq.zxy * 3.1 + 1.2 * sin(mq * 2.3)); let w = p * dens + .5 * sin(p.yzx * dens * .32); let k = h3p(floor(w) + 91.); let d = length(fract(w) - .5 - (k - .5) * .5); let t = .5 + .32 * me.x + .3 * k.x; let br = .66 * (1. - h / t) - d; let loin = lisse(.35, 1.1, pixel * dens);
  let part = clamp((.42 + .5 * me.x - h) * 3.2, 0., 1.) * mix(1., .8, h); return vec4f(k.xy, me.y, mix(clamp(br / max(pixel * dens, .03) + .5, 0., 1.), part, loin));
}
/// la lumière d'un pelage : elle déborde un peu dans l'ombre, et passe à travers le bout des poils
fn douce(c: vec3f, n: vec3f, v: vec3f, m: vec3f, h: f32) -> vec3f {
  let so = ombre(m, n); var o = vec3f(0.); let b = 1. - max(dot(v, n), 0.); for (var i = 0; i < 3; i++) { let l = V.soleils[i].vers.xyz; let k = V.soleils[i].couleur.rgb * select(1., so, i == 0); let nl = dot(n, l); o += c * k * IPI * max((nl + .3) / 1.3, 0.) * mix(vec3f(1.), vec3f(1., .86, .8), .5 - .5 * nl); o += (c * .75 + .12) * k * (.3 + h) * pow(max(dot(-v, l), 0.), 3.) * b * b * .85; }
  return o + c * (mix(V.hemiTerre.rgb, V.hemiCiel.rgb, .5 * n.y + .5) * IPI + ciel(n, 1.)) + lisere_(c, n, v, .6);
}
/* ── Les ciels ── */
fn nues(p: vec2f, a: f32, b: f32) -> vec2f { let f = bf(p); return vec2f(lisse(a, b, f), f - bf(p + V.astre.xz * .2)); }
fn cretes(c0: vec3f, v: vec3f, n: i32, haut: f32, c1: vec3f, c2: vec3f, lueur: vec3f, neige: f32) -> vec3f {
  var c = c0; if (v.y > haut * 1.5 + .005) { return c; } let az = atan2(v.x, -v.z); let nn = f32(n);
  for (var i = 0; i < n; i++) { let o = f32(i); let t = (haut - o * haut / nn * .8) * (.35 + 1.1 * bf(vec2f(az * (2.6 + o * 2.2) + o * 7. + 60., o * 4. + 2.))); var m = mix(c1, c2, o / max(1., nn - 1.)) + lueur; if (neige > 0.) { let s = bf(vec2f(az * (22. + o * 9.) + 90., v.y * 70. + o * 3.)); m = mix(m, vec3f(1.04, .92, .95), lisse(.42, .62, s + (t - v.y) * -2.2 + v.y * 1.5) * .85); } let w = max(fwidth(v.y) * 1.2, .0015); c = mix(c, m, lisse(t + w, t - w, v.y)); }
  return c;
}
fn etoiles(v: vec3f, y: f32, k: f32) -> vec3f { let p = vec2f(atan2(v.z, v.x) * 46., v.y * 58.); let i = floor(p); let h = b1(i + 400.); let w = 58. / (V.ecran.y * V.proj[1].y) * 2.; let q = fract(p) - .5 - (vec2f(b1(i + 403.), b1(i + 407.)) - .5) * .7; let t = max(.05 + .06 * b1(i + 411.), w); return mix(vec3f(1., .86, .7), vec3f(.75, .85, 1.), b1(i + 415.)) * step(.84, h) * lisse(t, 0., length(q)) * (.65 + .35 * sin(V.oeil.w * (1. + h * 3.) + h * 90.)) * lisse(.04, .3, y) * k * min(1., .008 / (w * w) + .35); }
fn orage(v: vec3f, y: f32, bas: vec3f, haut: vec3f, creux: vec3f, clair: vec3f) -> vec3f { let t = V.oeil.w; var o = mix(bas, haut, lisse(0., .4, y)); let r = v.xz / (y + .26) * 1.3 + vec2f(t * .03, t * .012) + 80.; let g = bf(r + bf(r * 1.7) * .9); o = mix(o, creux, lisse(.35, .7, g) * lisse(-.02, .2, y)); return o + clair * lisse(.02, .16, g - bf(r + vec2f(.25, .2))) * lisse(0., .2, y); }
fn cielLieu(v: vec3f) -> vec3f {
  let y = max(v.y, 0.); let a = max(dot(v, V.astre.xyz), 0.); let t = V.oeil.w; let g = P.x[0].y; let az = atan2(v.x, -v.z); var c = vec3f(0.);
  switch (i32(P.x[0].x)) {
    case 1: { // Clac, la fête au couchant
      c = mix(vec3f(1., .66, .42), vec3f(1., .5, .55), lisse(0., .16, y)); c = mix(c, vec3f(.72, .42, .78), lisse(.12, .45, y)); c = mix(c, vec3f(.3, .3, .7), lisse(.4, 1., y)); let n = nues(v.xz / (y + .16) * .8 + vec2f(t * .005 + 60., 60.), .42, .7); c = mix(c, mix(vec3f(1., .62, .55), vec3f(1.12, .86, .7), lisse(-.06, .14, n.y)), n.x * lisse(.02, .16, y) * .85);
      c += vec3f(1., .62, .3) * (pow(a, 6.) * .35 + pow(a, 40.) * .4) + vec3f(1.3, 1.1, .8) * lisse(.9975, .9985, a); c = cretes(c, v, 3, .075, vec3f(.82, .46, .62), vec3f(.46, .27, .5), vec3f(.3, .12, 0.) * pow(a, 5.), 0.); }
    case 2: { // Clac, la prairie du matin
      c = mix(vec3f(.88, .97, .94), vec3f(.5, .83, .98), lisse(0., .28, y)); c = mix(c, vec3f(.16, .5, .92), lisse(.18, .9, y)); let n = nues(v.xz / (y + .2) * 1.05 + vec2f(t * .007 + 60., 60.), .46, .66); c = mix(c, vec3f(1.08, 1.06, 1.02) * (.84 + .22 * lisse(-.05, .12, n.y)), n.x * lisse(.03, .18, y) * .92); c += vec3f(1., .88, .55) * (pow(a, 7.) * .25 + pow(a, 160.) * 1.2); c = cretes(c, v, 3, .09, vec3f(.6, .84, .86), vec3f(.36, .68, .5), vec3f(0.), 0.); }
    case 3: { // Clac, le jardin de nuit
      c = mix(vec3f(.3, .42, .86), vec3f(.14, .2, .6), lisse(0., .35, y)); c = mix(c, vec3f(.05, .07, .34), lisse(.3, 1., y)); let k = lisse(.45, .75, bf(v.xz / (y + .22) * .9 + vec2f(t * .004 + 60., 60.))) * lisse(.03, .2, y); c = mix(c, vec3f(.36, .42, .86) + vec3f(.35, .35, .3) * pow(a, 4.), k * .55); let l = lisse(.9972, .9978, a); c += etoiles(v, y, (1. - k) * (1. - l) * 1.5); c = mix(c, vec3f(1.25, 1.2, 1.02) * (.86 + .2 * bf(v.xy * 55. + 90.)), l); c += vec3f(.5, .55, .8) * (pow(a, 14.) * .35 + pow(a, 160.) * .6) * (1. - l); c = cretes(c, v, 3, .085, vec3f(.24, .34, .76), vec3f(.1, .16, .44), vec3f(0.), 0.); }
    case 4: { // Clac, la montagne au point du jour
      c = mix(vec3f(1., .8, .66), vec3f(1., .68, .76), lisse(0., .18, y)); c = mix(c, vec3f(.68, .66, .94), lisse(.14, .48, y)); c = mix(c, vec3f(.36, .52, .9), lisse(.4, 1., y)); let n = nues(v.xz / (y + .18) * .9 + vec2f(t * .006 + 60., 60.), .46, .72); c = mix(c, mix(vec3f(.94, .7, .84), vec3f(1.12, .94, .86), lisse(-.06, .12, n.y)), n.x * lisse(.04, .2, y) * .8); c += vec3f(1., .7, .4) * (pow(a, 7.) * .3 + pow(a, 60.) * .5) + vec3f(1.2, 1., .8) * lisse(.9975, .9985, a); c = cretes(c, v, 4, .24, vec3f(.86, .72, .9), vec3f(.6, .58, .86), vec3f(0.), 1.); }
    case 5: { // Ouste, le val
      var s = mix(vec3f(1., .86, .66), vec3f(.58, .86, .98), lisse(0., .24, y)); s = mix(s, vec3f(.2, .52, .92), lisse(.16, .85, y)); let n = nues(v.xz / (y + .2) * 1.05 + vec2f(t * .007 + 60., 60.), .46, .66); s = mix(s, mix(vec3f(1., .84, .76), vec3f(1.1, 1.05, .98), lisse(-.05, .12, n.y)), n.x * lisse(.03, .18, y) * .92); s += vec3f(1., .8, .45) * (pow(a, 6.) * .3 + pow(a, 120.) * 1.4);
      c = mix(orage(v, y, vec3f(.6, .62, .86), vec3f(.34, .36, .68), vec3f(.22, .22, .5), vec3f(.2, .2, .34)), s, g); c = cretes(c, v, 3, .13, mix(vec3f(.51, .53, .78), vec3f(.74, .81, .85), g), mix(vec3f(.36, .40, .64), vec3f(.50, .74, .59), g), vec3f(.2, .1, 0.) * pow(a, 4.) * g, 0.); }
    case 6: { // Ouste, la plage
      var s = mix(vec3f(1., .83, .64), vec3f(.44, .84, .95), lisse(0., .16, y)); s = mix(s, vec3f(.1, .48, .86), lisse(.1, .7, y)); let p = v.xz / (y + .16) * .8 + vec2f(t * .008 + 60., 60.); let f = bf(p * vec2f(.55, 1.4)); let q = f - bf((p + V.astre.xz * .2) * vec2f(.55, 1.4)); s = mix(s, mix(vec3f(1., .7, .62), vec3f(1.12, 1.04, .94), lisse(-.04, .1, q)), lisse(.48, .68, f) * lisse(.02, .14, y) * .88); s += vec3f(1., .72, .36) * (pow(a, 7.) * .36 + pow(a, 150.) * 1.8); c = mix(orage(v, y, vec3f(.62, .68, .86), vec3f(.32, .4, .68), vec3f(.22, .27, .5), vec3f(.2, .22, .32)), s, g); }
    case 7: { // Ouste, la grotte
      let ro = bf(vec2f(az * 5. + 60., v.y * 7. + 60.)); c = mix(vec3f(.07, .08, .24), vec3f(.2, .18, .46), ro * lisse(-.1, .5, y + .2 * ro)); c = mix(c, mix(vec3f(.12, .16, .42), vec3f(.26, .3, .66), g), lisse(.3, 0., y) * .8);
      for (var i = 0; i < 2; i++) { let q = f32(i); let gr = vec2f(az * (16. + q * 12.), v.y * (18. + q * 12.)) + 100.; let ce = floor(gr); let h = b1(ce + q * 17.); let te = b1(ce + 3. + q * 5.); c += mix(vec3f(.35, .95, 1.), vec3f(1., .55, .95), te) * step(.86, h) * lisse(.2, 0., length(fract(gr) - .5 - (vec2f(te, h) - .5) * .5)) * (.35 + .65 * (.5 + .5 * sin(t * (.6 + te) + te * 30.))) * (.35 + 1.3 * g) * lisse(-.05, .1, v.y); }
      c += (vec3f(1., .82, .58) * pow(a, 5.) * .55 + vec3f(1., .9, .7) * pow(a, 60.) * .9) * g; for (var i = 0; i < 3; i++) { let q = f32(i); let h = (.2 - q * .05) * (.4 + 1.3 * bf(vec2f(az * (6. + q * 3.) + q * 7. + 60., q * 4.))); c = mix(c, mix(vec3f(.1, .11, .32), vec3f(.2, .2, .5), g) * (1. - q * .22), lisse(h + .004, h - .004, v.y)); } }
    case 8: { // Ouste, les cimes et leur aurore
      var s = mix(vec3f(1., .66, .5), vec3f(.96, .52, .72), lisse(0., .18, y)); s = mix(s, vec3f(.34, .3, .74), lisse(.1, .42, y)); s = mix(s, vec3f(.1, .12, .44), lisse(.35, .95, y)); let p = v.xz / (y + .18) * .8 + vec2f(t * .006 + 60., 60.); let f = bf(p * vec2f(.5, 1.5)); s = mix(s, mix(vec3f(.95, .45, .62), vec3f(1.1, .82, .72), lisse(-.04, .1, f - bf((p + V.astre.xz * .2) * vec2f(.5, 1.5)))), lisse(.52, .7, f) * lisse(.02, .1, y) * (1. - lisse(.3, .6, y)) * .8);
      for (var i = 0; i < 2; i++) { let q = f32(i); let d = y - (.36 + q * .13 + .05 * sin(az * 3. + t * .12 + q * 2.) + .03 * sin(az * 7. - t * .2)); s += mix(vec3f(.15, .95, .7), vec3f(.55, .35, 1.), lisse(0., .22, d)) * lisse(-.015, .02, d) * exp(-max(d, 0.) * 9.) * (.5 + .5 * bn(vec2f(az * 34. + q * 9. + 120., t * .35))) * .75; } s += vec3f(1., .62, .34) * (pow(a, 8.) * .38 + pow(a, 190.) * 2.) + etoiles(v, y - .2, 1.);
      c = mix(orage(v, y, vec3f(.62, .68, .92), vec3f(.3, .36, .7), vec3f(.2, .24, .54), vec3f(0.)), s, g);
      for (var i = 0; i < 3; i++) { let q = f32(i); let u = az * (3.4 + q * 1.9) + q * 11. + 20.; let h = (.3 - q * .075) * (.3 + .62 * abs(fract(u * .5) * 2. - 1.) * (.55 + .45 * bn(vec2f(floor(u * .5), q))) + .3 * bf(vec2f(u * 2.2, q * 4.))); let ne = lisse(.035, -.01, h - v.y - .06 * bn(vec2f(az * 40. + 130., v.y * 30. + 60.))); let co = lisse(-.1, .1, sin(u * 3.14159) + .6 * bn(vec2f(az * 22. + 90., v.y * 26. + 60.)) - .3); let ro = mix(vec3f(.4, .38, .7), vec3f(.66, .46, .72), g); let ni = mix(vec3f(.74, .8, 1.), mix(vec3f(.74, .62, .98), vec3f(1.1, .78, .7), co), g); c = mix(c, mix(mix(ro, ni, .35 + .65 * ne), mix(vec3f(.6, .66, .9), vec3f(1., .7, .72), g), .42 - q * .16), lisse(h + .002, h - .002, v.y)); } }
    case 9: { // Ouste, au-dessus des nuages
      var s = mix(vec3f(1., .72, .6), vec3f(.98, .62, .76), lisse(-.1, .08, v.y)); s = mix(s, vec3f(.36, .58, .98), lisse(.02, .22, v.y)); s = mix(s, vec3f(.12, .3, .82), lisse(.2, .8, v.y)); let n = nues(v.xz / (y + .2) * .9 + vec2f(t * .008 + 60., 60.), .48, .68); s = mix(s, mix(vec3f(1., .66, .72), vec3f(1.12, 1., .94), lisse(-.05, .12, n.y)), n.x * lisse(.05, .2, y) * .85); s += vec3f(1., .76, .42) * (pow(a, 6.) * .42 + pow(a, 100.) * 1.7);
      let u = (distance(v, normalize(vec3f(-.55, -.12, -1.))) - .56) / .1; if (u > 0. && u < 1.) { let ar = clamp(vec3f(max(1.5 - abs(u * 4. - 3.8), .7 - abs(u * 4. + .1)), 1.4 - abs(u * 4. - 2.2), 1.4 - abs(u * 4. - .9)), vec3f(0.), vec3f(1.)); s = mix(s, ar * 1.1 + .1, .5 * lisse(0., .15, u) * lisse(1., .85, u)); } c = mix(orage(v, y, vec3f(.6, .62, .9), vec3f(.3, .32, .7), vec3f(.2, .2, .52), vec3f(.2, .2, .34)), s, g);
      for (var i = 0; i < 4; i++) { let q = f32(i); let w = vec2f(az * (4. + q * 2.4) + t * .012 * (q + 1.) + q * 9. + 60., v.y * (11. + q * 3.) + 60.); let k = bf(w) + .35 * bf(w * 3.1); let h = .035 - q * .075 + (k - .62) * .26; let l = lisse(-.05, .09, k - bf(w + vec2f(.12, -.18)) - .35 * bf(w * 3.1)); let nu = mix(mix(vec3f(.38, .4, .76), vec3f(.62, .66, .94), l), mix(vec3f(.66, .46, .86), vec3f(1.12, .92, .86), l), g); c = mix(c, mix(nu, mix(vec3f(.6, .62, .9), vec3f(1., .78, .76), g), .35 - q * .1), lisse(h + .02, h - .02, v.y)); } }
    case 10: { // Pfiou, la nuit et la lune qui attend. P.x[31] : étoiles, aurore, lune allumée
      let e = v.y + .08; let r = P.x[31]; c = mix(V.bas.rgb, V.haut.rgb, lisse(0., .55, e)); let q = bf(vec2f(az * 3. + t * .008 + 60., e * 9.8 + 60.)); c = mix(c, mix(V.bas.rgb, vec3f(1.), .35), lisse(.52, .75, q + .12 * lisse(.4, 0., e)) * .55 * lisse(.75, .1, e)); c += etoiles(v, e, r.x * 1.6);
      if (r.y > .01) { let h = e * 2.2; let w = bn(vec2f(az * 2.2 + t * .05 + 60., t * .06)) * .35; let k = lisse(0., .22, h - w - .12) * lisse(.9, .25, h - w); c += mix(vec3f(.1, .95, .62), vec3f(.55, .3, .95), clamp((h - w) * 1.5 - .2, 0., 1.)) * k * (.55 + .45 * bn(vec2f(az * 26. + t * .3 + 120., h * 1.5))) * r.y * .8; }
      let k = dot(v, normalize(vec3f(.34, .24, -.9))); c = mix(c, mix(mix(V.haut.rgb, V.bas.rgb, .75) * (.9 + .3 * bn(v.xy * 30. + 60.)), vec3f(1.6, 1.45, .95), r.z), lisse(.9945, .9951, k)); c += mix(V.bas.rgb * .25, vec3f(1., .85, .5), r.z) * pow(max(k, 0.), 90.) * .6; }
    default: { c = mix(V.bas.rgb, V.haut.rgb, y); }
  } return c;
}
//=== fond-ciel
struct F { @builtin(position) ecran: vec4f, @location(0) d: vec3f }
const COINS = array<vec2f, 6>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(1., 1.), vec2f(-1., -1.), vec2f(1., 1.), vec2f(-1., 1.));
@vertex fn vs(@builtin(vertex_index) i: u32) -> F { let q = COINS[i]; let v = vec3f((q.x + V.proj[2].x) / V.proj[0].x, (q.y + V.proj[2].y) / V.proj[1].y, -1.); return F(vec4f(q, 1., 1.), v * mat3x3f(V.vue[0].xyz, V.vue[1].xyz, V.vue[2].xyz)); }
@fragment fn fs(s: F) -> @location(0) vec4f { return sain(vec4f(cielLieu(normalize(s.d)), 1.)); }
//=== fond-uni
// Derrière un portrait : deux couleurs, du haut vers le bas
struct F { @builtin(position) ecran: vec4f, @location(0) y: f32 }
const COINS = array<vec2f, 6>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(1., 1.), vec2f(-1., -1.), vec2f(1., 1.), vec2f(-1., 1.));
@vertex fn vs(@builtin(vertex_index) i: u32) -> F { return F(vec4f(COINS[i], 1., 1.), COINS[i].y * .5 + .5); }
@fragment fn fs(s: F) -> @location(0) vec4f { return vec4f(mix(M.lueur.rgb, M.couleur.rgb, s.y), 0.); }
//=== ordinaire
// Tout ce qui est modelé. suite[0] : motif, force du liseré, sommets colorés, image ; suite[1], suite[2] : réglages du motif ; suite[3] : souplesse au vent, traversée par la lumière, faces plates
@vertex fn vs(e: E) -> S { let i = e.exemplaire; var s = monter(e, e.position, i); let so = M.suite[3].x; if (so > 0.) { let o = objets[i]; let d = vent(vec3f(o.place[3].x, 0., o.place[3].z), so * e.position.y * e.position.y) + vent(s.m, so * e.position.y * .3); s.m += d; s.ecran = V.vp * vec4f(s.m, 1.); } return s; }
@vertex fn vsOmbre(e: E) -> @builtin(position) vec4f { return V.ombre * vec4f((objets[e.exemplaire].place * vec4f(e.position, 1.)).xyz, 1.); }
fn chemin(x: f32) -> f32 { return .9 * sin(x * .261799); }
/// les dalles rondes du sentier d'Ouste, bordées de terre ; rend la couleur et le relief
fn dalles(c0: vec3f, p: vec2f, ta: vec3f, tb: vec3f, da: vec3f, db: vec3f, large: f32, vides: f32) -> vec4f {
  let cz = chemin(p.x); let la = large + .35 * bn(vec2f(p.x * .4 + 60., 3.)); let bd = abs(p.y - cz) + .5 * (bn(p * 1.7 + 60.) - .5); let te = lisse(la + .25, la - .35, bd); let terre = mix(ta, tb, bf(p * 1.4 + 60.)) * (.82 + .36 * bn(p * 11. + 60.)); var c = mix(c0, terre, te * .92);
  var cp = p * vec2f(1.12, 1.25) + vec2f(0., -cz * 1.25) + 60.; cp.x += .5 * (floor(cp.y) - 2. * floor(floor(cp.y) * .5)); let ci = floor(cp); var dm = 9.; var cs = vec2f(0.); var ch = 0.; for (var a = -1; a < 2; a++) { for (var b = -1; b < 2; b++) { let o = ci + vec2f(f32(a), f32(b)); let w = o + .5 + (vec2f(b1(o), b1(o + 7.)) - .5) * .34; let q = cp - w; let l = length(q * vec2f(1., 1.12)) + .05 * sin(atan2(q.y, q.x) * 3. + b1(o) * 6.); if (l < dm) { dm = l; cs = q; ch = b1(o + 3.); } } }
  let rs = .43 + .07 * ch; let la2 = step(vides, ch) * lisse(la - .1, la - .45, bd); let k = lisse(rs, rs - .05, dm) * la2; let pi = mix(da, db, ch) * (.8 + .2 * bf(p * 4. + 60.) + .12 * bn(p * 24. + 60.)) * (.82 + .3 * lisse(rs, rs - .16, dm)); c = mix(c * (1. - .4 * te * lisse(rs + .12, rs, dm) * step(vides, ch)), pi, k); return vec4f(c, k * lisse(rs, rs - .14, dm) * .05 + te * bn(p * 11. + 60.) * .012);
}
fn herbe(c: vec3f, p: vec2f) -> vec4f { let w = max(fwidth(p.x), fwidth(p.y)); let nt = lisse(.06, .008, w); let h1 = bn(p * vec2f(38., 26.) + 3. * bn(p * 5. + 60.) + 60.); let h2 = bn(p * vec2f(95., 60.) + 60.); let q = bf(p * .55 + 60.); return vec4f(c * (.62 + .62 * q + ((h1 - .5) * .38 + (h2 - .5) * .34) * nt), (h1 * .02 + h2 * .012) * nt); }
fn trace(c: vec3f, p: vec2f, a: vec3f, b: vec3f, l: f32) -> vec3f { let bd = abs(p.y - chemin(p.x)) + .6 * (bn(p * 1.3 + 60.) - .5); return mix(c, mix(a, b, bf(p * 2.2 + 60.)), lisse(l + .4, l - .6, bd) * .75); }
@fragment fn fs(s: S, @builtin(front_facing) devant: bool) -> @location(0) vec4f {
  let v = normalize(V.oeil.xyz - s.m); var n = normalize(s.n); let ob = objets[s.i]; let u0 = M.suite[0]; let r1 = M.suite[1]; let r2 = M.suite[2]; let p = s.m.xz; let T = V.oeil.w; let plate = normalize(cross(dpdy(s.m), dpdx(s.m))) * -1.; let vf = select(-plate, plate, dot(plate, v) > 0.); let grain = fwidth(s.m.x) + fwidth(s.m.y) + fwidth(s.m.z);
  if (M.suite[3].z > .5) { n = vf; } else if (dot(n, vf) < 0.) { n = -n; }
  let im = textureSample(carteT, carteS, s.x.xy); var c = M.couleur.rgb * mix(vec3f(1.), s.c, u0.z) * ob.divers.rgb; var al = M.couleur.a * ob.divers.a; if (u0.w > .5) { c *= im.rgb; al *= im.a; } var ru = M.surface.x; var creux = 0.; var plus = M.lueur.rgb; let mo = i32(u0.x); let wm = max(fwidth(p.x), fwidth(p.y));
  // l'herbe (cinq bruits par point) seulement là où il y en a : tout ce qui est modelé passe par ici
  var he = vec4f(0.); var q0 = 0.; if (mo == 1 || mo == 11) { he = herbe(c, p); } if (mo == 1) { q0 = bf(p * M.suite[1].w + 69.); }
  switch (mo) {
    case 1: { c = he.rgb * (1. + .07 * sin(p.x * 1.5 + p.y * 2.2)); creux = he.a; c = mix(c, r1.rgb, lisse(r2.x, r2.y, q0) * r2.z); }
    case 2: { let q = bf(p * .5 + 60.); let q2 = bn(p * 7. + 60.); c *= mix(vec3f(.8, .85, 1.), vec3f(1.04, 1.02, 1.), lisse(.3, .7, q + .18 * (q2 - .5))); let g = b1(floor(p * 42.)); c += vec3f(1., .95, .9) * step(.992, g) * (.3 + .7 * abs(sin(T * 1.4 + g * 700.))) * lisse(26., 6., length(s.m - V.oeil.xyz)) * .9; creux = (q2 * .03 + bn(p * 23. + 60.) * .008) * lisse(.1, .02, wm); if (r2.x > .5) { c *= mix(1., .94 + .06 * sin(p.y * 9. + 3. * bn(p * 3. + 60.)), lisse(2.3, 1.9, abs(p.x)) * step(-7., p.y)); } }
    case 3: { let b = bois(c, vec2f(s.o.z, s.o.x) + 40., fwidth(vec2f(s.o.z, s.o.x)), .74, .12); c = b.rgb; ru = clamp(ru - b.a * .35, .2, .9); creux = b.a * .004; }
    case 4: { plus += c * (.75 + .2 * sin(T * 1.3 + s.m.x * 3.)); }
    case 5: { let b = bf(s.o.xy * 5. + s.o.z * 4. + 60.); c *= .84 + .3 * b; creux = b * .03 + bn(s.o.xz * 19. + 60.) * .006; }
    case 6: { let f = 1. - max(dot(v, n), 0.); plus += c * (r1.x + r1.y * P.x[0].y + r1.z * sin(T * 1.7 + s.m.y * 3. + s.m.x * .7)) * (.6 + .8 * f); }
    case 7: { let f = 1. - max(dot(v, n), 0.); plus += c * (r1.x + .7 * f * f); }
    case 8: { let se = normalize(s.x.xyz); var po = 0.; var bo = 0.; for (var i = 0; i < 30; i++) { let fi = f32(i); let y = 1. - (fi + .5) / 30. * .92; let a = fi * 2.4 + .3 * sin(fi * 7.3); let k = sqrt(1. - y * y); let r = .1 + .085 * (.5 + .5 * sin(fi * 12.9)); let l = distance(se, vec3f(cos(a) * k, y, sin(a) * k)) + .018 * sin(se.x * 31. + fi) * sin(se.z * 27.); let w = max(grain * .5, .004); po = max(po, lisse(r + w, r - w, l)); bo = max(bo, lisse(r + .05, r, l)); } let de = step(se.y, 0.); c *= 1. - .18 * bo * (1. - po); c = mix(c, vec3f(1., .93, .82) * (.93 + .07 * bn(se.xz * 30. + 60.)), po * (1. - de)); c = mix(c, vec3f(1., .78, .56) * (.62 + .34 * abs(sin(atan2(se.x, se.z) * 34.))), de); creux = po * .012 * (1. - de); }
    case 11: { c = mix(he.rgb, vec3f(.88, .86, .30), lisse(.5, .75, bf(p * .17 + 69.)) * .28); let d = dalles(c, p, vec3f(.371, .133, .05), vec3f(.623, .301, .117), vec3f(.604, .479, .456), vec3f(.888, .708, .503), 2.35, .1); c = d.rgb; creux = d.a + he.a * .6; }
    case 12: { let a = bn(p * 60. + 60.); let b = bf(p * .5 + 60.); let ri = sin(p.y * 7. + 3. * bn(p * .9 + 60.) + p.x * 1.4); c *= .8 + .26 * b + .1 * (a - .5) + .045 * ri * lisse(.05, .01, wm); c = trace(c, p, vec3f(.571, .323, .138), vec3f(.791, .527, .279), 1.8); let rv = -8.2 + 1.1 * sin(p.x * .13) + .5 * sin(p.x * .37 + 1.); let m = lisse(1.4, -.3, p.y - rv + .4 * bn(p + 60.)); c = mix(c, vec3f(.5, .33, .2), m * .6); ru = mix(ru, .25, m); creux = (ri * .018 + a * .006) * lisse(.08, .02, wm) * (1. - m); }
    case 13: { c *= .66 + .6 * bf(p * .8 + 60.) + .18 * (bn(p * 14. + 60.) - .5); c = mix(c, vec3f(.16, .42, .5), lisse(.55, .78, bf(p * .35 + 64.)) * .5); let d = dalles(c, p, vec3f(.068, .055, .216), vec3f(.156, .112, .352), vec3f(.275, .238, .552), vec3f(.578, .456, .716), 2.3, .22); c = d.rgb; creux = d.a + bf(p * 3. + 60.) * .05; }
    case 14: { let a = bn(p * 70. + 60.); c *= .9 + .13 * bf(p * .45 + 60.) + .04 * (a - .5); let d = dalles(c, p, vec3f(.323, .371, .716), vec3f(.552, .578, .871), vec3f(.254, .209, .392), vec3f(.479, .371, .503), 2.1, .35); c = d.rgb; creux = d.a + bn(p * 6. + 60.) * .03 * lisse(.1, .02, wm); let g = b1(floor(p * 34.)); c += vec3f(.6) * step(.985, g) * lisse(.02, .005, wm) * (.5 + .5 * sin(T * 3. + p.x * 9.)); }
    case 15: { let a = bf(p * .7 + 60.); let b = bf(p * 2.6 + 60.); c = mix(vec3f(.66, .52, .9), vec3f(1., .95, .94), clamp(.15 + .75 * a + .35 * b + s.m.y * .25, 0., 1.)); let d = dalles(c, p, vec3f(.871, .578, .745), vec3f(1., .807, .767), vec3f(1., .694, .392), vec3f(1., .888, .685), 2.2, .3); c = d.rgb; creux = d.a + b * .1; }
    default: { }
  }
  if (creux != 0. || mo > 0) { let a1 = cross(dpdy(s.m), n); let a2 = cross(n, dpdx(s.m)); let de = dot(dpdx(s.m), a1); n = normalize(abs(de) * n - sign(de) * (dpdx(creux) * a1 + dpdy(creux) * a2)); }
  var su = Surface(c, n, v, ru, M.surface.y, 0.); var o = eclairer(su, s.m, n) + plus + lisere_(c, n, v, u0.y); let so = ombre(s.m, n);
  let pa = M.suite[3].y; if (pa > 0.) { o += c * V.sol.rgb * pa * (.12 + pow(max(dot(-v, V.astre.xyz), 0.), 4.) * .7) + c * V.soleils[0].couleur.rgb * IPI * max(-dot(n, V.soleils[0].vers.xyz), 0.) * .4 * so * pa; }
  let tr = M.surface.w > .5; if (M.suite[3].w < .5) { o = embrumer(o, s.m); } return sain(vec4f(o, select(recul(s.ecran), al, tr)));
}
//=== vif
// Ce qui brille par soi-même : lampes, yeux, étincelles modelées, écriteaux. suite[0] : comme « ordinaire » ; suite[3].w : hors de la brume
@vertex fn vs(e: E) -> S { return monter(e, e.position, e.exemplaire); }
@fragment fn fs(s: S) -> @location(0) vec4f { let ob = objets[s.i]; let u0 = M.suite[0]; let im = textureSample(carteT, carteS, s.x.xy); var c = M.couleur.rgb * mix(vec3f(1.), s.c, u0.z) * ob.divers.rgb; var al = M.couleur.a * ob.divers.a; if (u0.w > .5) { c *= im.rgb; al *= im.a; } if (M.suite[3].w < .5) { c = embrumer(c, s.m); } if (M.surface.w > .5) { if (al < .004) { discard; } return vec4f(c, al); } return sain(vec4f(c, recul(s.ecran))); }
//=== figurine
// Petits animaux à douze articulations. x : articulation, longueur du poil, brillance (0 poil, 1 vernis, 2 éclat). suite[0].x : la nuit de Pfiou
@vertex fn vs(e: E) -> S { let o = os[u32(e.x.x + .5)]; let p = (o * vec4f(e.position, 1.)).xyz; var s = monter(e, p, e.exemplaire); s.n = normalize((objets[e.exemplaire].normale * vec4f(normalize((o * vec4f(e.normale.xyz, 0.)).xyz + 1e-6), 0.)).xyz); s.o = e.position; return s; }
@vertex fn vsOmbre(e: E) -> @builtin(position) vec4f { return V.ombre * vec4f((objets[e.exemplaire].place * os[u32(e.x.x + .5)] * vec4f(e.position, 1.)).xyz, 1.); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let v = normalize(V.oeil.xyz - s.m); let n = normalize(s.n); let nuit = M.suite[0].x > .5; var c = s.c; if (s.x.z > 1.5) { return vec4f(embrumer(vec3f(1.15), s.m), recul(s.ecran)); }
  var o: vec3f; if (s.x.z < .05) { c *= select(.97, .72, s.x.y > .04); o = douce(c, n, v, s.m, 0.); } else { let g = s.x.z < .9; o = eclairer(Surface(c, n, v, select(.1, .33, g), 0., 0.), s.m, n) + ciel(reflect(-v, n), .1) * select(.10, .03, g) * (1. + 4. * pow(1. - max(dot(n, v), 0.), 4.)) + lisere_(c, n, v, .5); }
  if (nuit) { o = finirNuit(o + c * P.x[23 + 9].rgb * .1, c, n, s.m); } return sain(vec4f(embrumer(o, s.m), recul(s.ecran)));
}
//=== figurine-poil
@vertex fn vs(e: E) -> S { let i = e.exemplaire / 32u; let k = f32(e.exemplaire % 32u); let nc = max(M.suite[0].z, 1.); let h = 1. - k / nc; let o = os[u32(e.x.x + .5)]; let p = e.position + (normalize(e.normale.xyz + 1e-5) + vec3f(0., -.55, -.14) * h) * h * .056 * e.x.y; var s = monter(e, (o * vec4f(p, 1.)).xyz, i); s.n = normalize((objets[i].normale * vec4f(normalize((o * vec4f(e.normale.xyz, 0.)).xyz + 1e-6), 0.)).xyz); s.o = e.position; s.x.w = h; return s; }
@fragment fn fs(s: S) -> @location(0) vec4f {
  if (s.x.y < .03) { discard; } let h = s.x.w; let f = fwidth(s.o); let q = poil(s.o, 118., h, max(max(f.x, max(f.y, f.z)), 1e-5)); if (q.w < .1) { discard; } let v = normalize(V.oeil.xyz - s.m); let n = normalize(normalize(s.n) + (q.xyz - .5) * .45); let c = s.c * mix(.60, 1.12, h) * (.86 + .16 * q.y + .12 * q.z);
  var o = douce(c, n, v, s.m, h); if (M.suite[0].x > .5) { o = finirNuit(o, c, n, s.m); } return sain(vec4f(embrumer(o, s.m), q.w));
}
//=== fourrure
// La mousse des Ronchons. x : place des poils, leur longueur ; suite[1] : longueur, densité, nombre de couches ; suite[2] : peigne
@vertex fn vs(e: E) -> S { let i = e.exemplaire / 32u; let h = 1. - f32(e.exemplaire % 32u) / max(M.suite[1].z, 1.); let p = e.position + (normalize(e.normale.xyz + 1e-5) + M.suite[2].xyz * h * h) * h * M.suite[1].x * e.x.w; var s = monter(e, p, i); s.o = e.x.xyz; s.x = vec4f(h, e.x.w, 0., 0.); return s; }
@fragment fn fs(s: S) -> @location(0) vec4f { if (s.x.y < .05) { discard; } let h = s.x.x; let f = fwidth(s.o); let q = poil(s.o, M.suite[1].y * 1.5, h, max(max(f.x, max(f.y, f.z)), 1e-5)); if (q.w < .1) { discard; } let v = normalize(V.oeil.xyz - s.m); let n = normalize(normalize(s.n) + (q.xyz - .5) * .45); let c = s.c * objets[s.i].divers.rgb * mix(.60, 1.12, h) * (.88 + .14 * q.y + .12 * q.z); return sain(vec4f(embrumer(douce(c, n, v, s.m, h), s.m), q.w)); }
//=== plante
// Les feuilles, une image par exemplaire, de la planche du moteur (modeles/decor/feuille.rs). a : place et demi-taille ; n : normale et prise au vent ; k : dessin, tour, droite (1) ou à plat (2). suite[0].x : la nuit de Pfiou
struct C { @builtin(instance_index) rang: u32, @location(0) a: vec4f, @location(1) n: vec4f, @location(2) c: vec4f, @location(3) k: vec4f }
struct F { @builtin(position) ecran: vec4f, @location(0) l: vec3f, @location(1) uv: vec2f, @location(2) deux: vec3f, @location(3) m: vec3f, @location(4) n: vec3f, @location(5) c: vec3f }
const COINS = array<vec2f, 6>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(1., 1.), vec2f(-1., -1.), vec2f(1., 1.), vec2f(-1., 1.));
const SECONDE = array<vec3f, 16>(vec3f(.86, .40, .30), vec3f(.4), vec3f(1., .74, .30), vec3f(.4), vec3f(1., .60, .10), vec3f(.4), vec3f(.4), vec3f(.4), vec3f(.4), vec3f(.30, .46, .20), vec3f(.30, .52, .18), vec3f(.50, .50, .24), vec3f(.26, .44, .16), vec3f(.4), vec3f(.4), vec3f(.32, .50, .22));
fn dresser(e: C, i: u32, x: vec3f, y: vec3f) -> vec3f { let ob = objets[u32(M.suite[3].x)]; let q = COINS[i]; let p = e.a.xyz; let f = max(e.n.w, 0.); let ve = V.oeil.w * 1.25 + p.x * .42 + p.z * .31; let air = vent(p, f * .35); let sorte = u32(e.k.z * 255. + .5); if (sorte == 1u) { return p + (x * q.x + normalize(vec3f(0., 1., 0.) + y * .3) * q.y) * e.a.w + air * (q.y + 1.) * .5; } let a = e.k.y * 6.2832 + select(sin(ve * 1.3 + p.y * 3.) * .1, 0., sorte == 2u); let r = vec2f(cos(a) * q.x - sin(a) * q.y, sin(a) * q.x + cos(a) * q.y) * e.a.w; if (sorte == 2u) { let t = normalize(vec3f(e.n.y + .001, -e.n.x, 0.)); return p + t * r.x + cross(e.n.xyz, t) * r.y + air; } return p + x * r.x + y * r.y + air; }
@vertex fn vs(e: C, @builtin(vertex_index) i: u32) -> F {
  let x = vec3f(V.vue[0].x, V.vue[1].x, V.vue[2].x); let y = vec3f(V.vue[0].y, V.vue[1].y, V.vue[2].y); let m = dresser(e, i, x, y); let n = normalize(e.n.xyz); let c = couleurS(e.c.rgb); let g = u32(e.k.x * 255. + .5); let v = normalize(e.a.xyz - V.oeil.xyz);
  var l = ciel(n, 1.) * 1.05 + mix(V.hemiTerre.rgb, V.hemiCiel.rgb, .5 * n.y + .5) * IPI; for (var k = 0; k < 3; k++) { let nl = dot(n, V.soleils[k].vers.xyz); l += V.soleils[k].couleur.rgb * IPI * (max(nl * .72 + .28, 0.) + .3 * max(-nl, 0.) + select(0., .2, k == 0)); } l += V.sol.rgb * (.05 + pow(max(dot(v, V.astre.xyz), 0.), 4.) * .45) * M.suite[0].y;
  let q = COINS[i]; let grad = 1. + dot((m - e.a.xyz) / max(e.a.w, .001), V.astre.xyz * .16 + vec3f(0., .12, 0.)); let gf = f32(g); let herbe_ = select(1., 1.25 + .3 * q.y, u32(e.k.z * 255. + .5) == 1u); return F(V.vp * vec4f(m, 1.), l * grad * herbe_, (vec2f(gf % 4., floor(gf / 4.)) + vec2f(q.x, -q.y) * .5 + .5) * .25, SECONDE[g], m, n, c);
}
@vertex fn vsOmbre(e: C, @builtin(vertex_index) i: u32) -> @builtin(position) vec4f { let z = V.soleils[0].vers.xyz; let x = normalize(cross(vec3f(0., 1., 0.), z)); let q = COINS[i]; let s = step(length(q), 9.); return V.ombre * vec4f(e.a.xyz + (x * q.x + cross(z, x) * q.y) * e.a.w * .52 * s, 1.); }
struct R { @location(0) c: vec4f, @builtin(sample_mask) points: u32 }
const POINTS = array<u32, 5>(1u, 1u, 9u, 11u, 15u);
@fragment fn fs(s: F) -> R {
  let t = textureSample(feuillesT, filtre, s.uv); let w = fwidth(s.uv.x) * 1536.; let a = clamp((t.a * (1. + max(log2(max(w, .25)), 0.) * .22) - .5) / max(fwidth(t.a), .06) + .5, 0., 1.); if (a < .3) { discard; }
  let so = mix(.62, 1., ombre(s.m, s.n)); var c = mix(s.c, s.deux * max(s.c.r, max(s.c.g, s.c.b)) * 1.05, t.g) * (t.r * 1.3); var o = c * s.l * so; if (M.suite[0].x > .5) { o = finirNuit(o, c, s.n, s.m); } return R(sain(vec4f(embrumer(o, s.m), recul(s.ecran))), POINTS[u32(a * 4. + .5)]);
}
//=== eau
// Rivière, lac, mer : le ciel du lieu s'y reflète. suite[0] : maille, calme, écume, sorte (0 lac, 1 mer de la plage, 2 glace) ; suite[1], suite[2] : fond et surface
@vertex fn vs(e: E) -> S { return monter(e, e.position, e.exemplaire); }
fn onde(p: vec2f) -> f32 { let f = M.suite[0].x; let t = V.oeil.w; return bn(p * f + t * vec2f(.12, -.4) + 90.) * .6 + .4 * bn(p * f * 2.7 + vec2f(-.2, -.55) * t + 190.); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let v = normalize(s.m - V.oeil.xyz); let p = s.m.xz; let h = onde(p); let d = length(s.m - V.oeil.xyz); let N = normalize(vec3f(h - onde(p + vec2f(.12, 0.)), M.suite[0].y + d * .006, h - onde(p + vec2f(0., .12)))); var r = reflect(v, N); r.y = abs(r.y) + .01; r = normalize(r); let fr = .1 + .9 * pow(1. - max(dot(-v, N), 0.), 3.); let g = mix(.6, 1., P.x[0].y); let so = mix(.72, 1., ombre(s.m, vec3f(0., 1., 0.)));
  var c = mix(M.suite[1].rgb, M.suite[2].rgb, .25 + .6 * h) * g * so; let ca = pow(1. - abs(bn(p * 1.7 + V.oeil.w * .2 + 60.) - bn(p * 1.7 - V.oeil.w * .17 + 99.)), 10.); c += M.suite[2].rgb * ca * .3 * so; c = mix(c, cielLieu(r), clamp(fr, 0., .9)); c += V.sol.rgb * pow(max(dot(r, V.astre.xyz), 0.), 180.) * 1.6 * g; let k = i32(M.suite[0].w);
  if (k == 1) { let rv = -8.2 + 1.1 * sin(p.x * .13) + .5 * sin(p.x * .37 + 1.); let dr = rv - p.y; c = mix(vec3f(.45, .93, .82) * so * g, c, lisse(0., 9., dr)); c += .85 * lisse(.35, 0., abs(dr - 1.2 - .9 * sin(V.oeil.w * .6 + p.x * .12) - .5 * bn(p * 1.3 + 60.))) * (.5 + .5 * bn(p * 5. + 60.)); let a = normalize(vec3f(V.astre.x, 0., V.astre.z)); c += vec3f(1., .72, .36) * pow(max(dot(a, normalize(vec3f(v.x, 0., v.z))), 0.), 90.) * lisse(.55, .75, h) * P.x[0].y * 1.6; }
  if (k == 2) { let fe = min(abs(bf(p * 1.1 + 60.) - .5), abs(bf(p * 2.3 + 65.) - .5) * 1.6); c = mix(c, vec3f(.92, .97, 1.), lisse(.02, 0., fe) * .7); c = mix(c, vec3f(.86, .92, 1.), lisse(.5, .75, bf(p * .6 + 62.)) * .6); }
  c += lisse(.7, .8, h) * M.suite[0].z; return sain(vec4f(embrumer(c, s.m), recul(s.ecran)));
}
//=== point-effets
// Poussière, confettis, étoiles, gouttes, plumes. x : taille, opacité, forme, tour. suite[0].x : 1 pour les formes de Pfiou (doux, plein, cœur, étoile, note, z, pétale, goutte)
struct G { @builtin(position) ecran: vec4f, @location(0) c: vec4f, @location(1) q: vec2f, @location(2) f: vec2f }
const COINS = array<vec2f, 6>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(1., 1.), vec2f(-1., -1.), vec2f(1., 1.), vec2f(-1., 1.));
@vertex fn vs(e: E, @builtin(vertex_index) i: u32) -> G { let q = COINS[i] * .5; let v = V.vue * vec4f(e.position, 1.); let pf = M.suite[0].x > .5; return G(jeter(vec4f(v.xy + q * e.x.x, v.zw)), vec4f(couleurS(e.couleur.rgb) * (1. + e.normale.w * 127. / 63.), select(e.x.y, e.couleur.a, pf)), q, select(e.x.zw, e.x.yz, pf)); }
@fragment fn fs(s: G) -> @location(0) vec4f {
  let a = s.f.y; let ca = cos(a); let sa = sin(a); let q = s.q; var p = vec2f(ca * q.x + sa * q.y, -sa * q.x + ca * q.y); var k = s.c.rgb; var al = 0.; var f = i32(s.f.x + .5);
  if (M.suite[0].x > .5) { f = array<i32, 8>(0, 5, 6, 10, 7, 8, 9, 11)[clamp(f, 0, 7)]; }
  let r = length(p); let an = atan2(p.x, p.y); switch (f) {
    case 0: { al = lisse(.5, .05, r) * (.8 + .4 * bn(p * 5. + a * 3. + 60.)); k *= 1. - p.y * .3; }
    case 1: { let e = abs(sin(a * 1.7)); p.y /= .35 + .65 * e; al = lisse(.3, .26, abs(p.x)) * lisse(.2, .16, abs(p.y)); k *= .8 + .4 * e; }
    case 2: { al = lisse(.02, -.02, r - .2 - .12 * cos(an * 5.)); k *= 1.3 - r; }
    case 3: { al = lisse(.46, .4, r); k = mix(k * .8, k * 1.15, lisse(.4, -.2, p.y)) + lisse(.13, .05, length(q - vec2f(-.13, .15))) * .7; }
    case 4: { p.x += p.y * p.y * .7; let w = .14 * (1. - pow(abs(p.y) * 2.05, 3.)); al = lisse(w + .02, w - .02, abs(p.x)) * step(abs(p.y), .49); k *= .86 + .14 * lisse(0., .02, abs(p.x)); }
    case 5: { al = lisse(.5, .3, r); k *= 1.2 - r; }
    case 6: { let u = p * 2.3 + vec2f(0., -.1); let d = u.x * u.x + u.y * u.y - .55; al = lisse(.05, -.05, d * d * d - u.x * u.x * u.y * u.y * u.y * 1.6); }
    case 7: { al = max(lisse(.13, .1, length((p - vec2f(-.1, -.25)) * vec2f(.8, 1.))), max(lisse(.035, .02, abs(p.x - .02)) * step(-.25, p.y) * step(p.y, .33), lisse(.05, .03, abs(p.y - .28 + (p.x - .02) * .5)) * step(.0, p.x) * step(p.x, .25))); }
    case 8: { al = max(max(lisse(.06, .04, abs(p.y - .25)), lisse(.06, .04, abs(p.y + .25))) * step(abs(p.x), .24), lisse(.07, .045, abs(p.x - p.y * .85)) * step(abs(p.y), .25)); }
    case 10: { let u = abs(fract(an / 1.25664 + .5) - .5) * 1.25664; al = lisse(.02, -.02, dot(vec2f(cos(u), sin(u)) * r - vec2f(.4375, 0.), vec2f(.4, .9165)) - .035); } // l'étoile de la planche, cinq branches aux pointes rondes
    case 11: { let h = clamp((p.y + .12) / .53, 0., 1.); al = lisse(.02, -.02, select(length(p - vec2f(0., -.156)) - .227, abs(p.x) - .23 * (1. - h) * (1. - .35 * h), p.y > -.12)); } // sa goutte
    default: { al = lisse(.46, .4, length(p * vec2f(1., 1.7)) + .08 * p.x); k *= .85 + .4 * p.y; }
  } al *= s.c.a; if (al < .01) { discard; } return vec4f(k, min(al, 1.));
}
//=== point-air
// Pollen, pétales, flocons, lucioles : tout se passe ici. couleur.a : hasard ; suite[0] : taille, balancement, lueur, présence ; suite[1], suite[2] : coin et étendue (w : forme) ; suite[3] : vitesse
struct G { @builtin(position) ecran: vec4f, @location(0) c: vec4f, @location(1) q: vec2f, @location(2) r: f32 }
const COINS = array<vec2f, 6>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(1., 1.), vec2f(-1., -1.), vec2f(1., 1.), vec2f(-1., 1.));
@vertex fn vs(e: E, @builtin(vertex_index) i: u32) -> G {
  let s = e.x.x; let T = V.oeil.w; let k = M.suite[0]; let o = M.suite[1].xyz; let d = M.suite[2].xyz; let w = e.position + M.suite[3].xyz * T * (.6 + s * .8); var p = o + w - d * floor(w / d); p.x += sin(T * (.5 + s) + s * 40.) * k.y; p.z += cos(T * (.4 + s * .7) + s * 70.) * k.y; let v = V.vue * vec4f(p, 1.); let q = COINS[i] * .5; let b = (p - o) / d; var a = lisse(0., .08, b.y) * lisse(1., .9, b.y) * k.w * lisse(1.5, 4., -v.z); if (k.z > 0.) { a *= (.35 + .65 * pow(.5 + .5 * sin(T * (1. + s * 2.) + s * 90.), 2.)) * (1. + k.z); }
  return G(jeter(vec4f(v.xy + q * k.x * (.55 + s * .9), v.zw)), vec4f(couleurS(e.couleur.rgb), a), q, T * (1. + s * 2.) + s * 50.);
}
@fragment fn fs(s: G) -> @location(0) vec4f { let f = i32(M.suite[2].w); var p = s.q; var al: f32; var k = s.c.rgb; if (f == 1) { let e = .35 + .65 * abs(sin(s.r * .7)); let ca = cos(s.r); let sa = sin(s.r); p = vec2f(ca * p.x + sa * p.y, -sa * p.x + ca * p.y); p.y /= e; al = lisse(.46, .4, length(vec2f(p.x, p.y * 1.7)) + .08 * p.x); k *= .8 + .4 * e; } else if (f == 2) { let l = length(p); al = lisse(.5, .46, l) * (.16 + .84 * lisse(.3, .47, l)) + lisse(.12, .05, length(p - vec2f(-.15, .17))) * .9; } else { al = lisse(.5, .08, length(p)); } al *= min(1., s.c.a); if (al < .008) { discard; } return vec4f(k * max(1., s.c.a), al); }
//=== point-halo
// Le halo des petites lampes. x.x : taille
struct G { @builtin(position) ecran: vec4f, @location(0) q: vec2f }
const COINS = array<vec2f, 6>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(1., 1.), vec2f(-1., -1.), vec2f(1., 1.), vec2f(-1., 1.));
@vertex fn vs(e: E, @builtin(vertex_index) i: u32) -> G { let v = V.vue * vec4f(e.position, 1.); let q = COINS[i]; return G(jeter(vec4f(v.xy + q * .5 * M.lueur.w, v.z + .15, 1.)), q); }
@fragment fn fs(s: G) -> @location(0) vec4f { let r = length(s.q); let k = exp(-r * r * 9.) * .75 + max(1. - r, 0.) * max(1. - r, 0.) * .25; return vec4f(M.couleur.rgb, k * M.couleur.a * lisse(1., .8, r)); }
//=== onde
// Un anneau qui s'élargit. plus : avancée, épaisseur
@vertex fn vs(e: E) -> S { return monter(e, e.position, e.exemplaire); }
@fragment fn fs(s: S) -> @location(0) vec4f { let q = objets[s.i].plus; let r = length(s.x.xy - .5) * 2.; let k = q.x; let b = .25 + .75 * (1. - pow(1. - k, 2.5)); let d = r - b * .92; let a = (lisse(q.y, 0., abs(d)) + .22 * lisse(b * .9, 0., -d) * step(d, 0.)) * (1. - k) * (1. - k * .4); return vec4f(objets[s.i].divers.rgb * 1.25, clamp(a, 0., 1.)); }
//=== bulle
// Une bulle de couleur, ou de savon. suite[0].x : 1 pour l'arc-en-ciel ; plus.x : présence
@vertex fn vs(e: E) -> S { let T = V.oeil.w; let p = e.position * (1. + (.018 * sin(T * 3. + e.position.y * 5.) + .014 * sin(T * 2.3 + e.position.x * 6.)) * M.suite[0].x); return monter(e, p, e.exemplaire); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let v = normalize(V.oeil.xyz - s.m); let n = normalize(s.n); let f = 1. - abs(dot(n, v)); let ob = objets[s.i]; let irise = .55 + .45 * cos(6.28 * (f * 1.3 + n.y * .35 + V.oeil.w * .08 + vec3f(0., .33, .67))); let c = mix(ob.divers.rgb, mix(vec3f(.75, .93, 1.), irise, .5), max(M.suite[0].x, .3)); let ec = lisse(.955, .985, dot(n, normalize(vec3f(-.45, .7, .55)))) + .6 * lisse(.985, .995, dot(n, normalize(vec3f(.4, -.45, .8)))); let re = ciel(reflect(-v, n), .05);
  return vec4f(c * (1. + f) + re * .25 + ec, clamp((pow(f, 2.3) * .9 + .07 + ec * .7) * ob.plus.x, 0., 1.));
}
//=== vague
// La grande vague de Mousse. x.xy : le long, la hauteur
@vertex fn vs(e: E) -> S { let T = V.oeil.w; var p = e.position; p.y += sin(p.z * 2. + T * 7.) * .1 * e.x.y; p.x += sin(p.z * 3.1 + T * 5.) * .08 * e.x.y; return monter(e, p, e.exemplaire); }
@fragment fn fs(s: S) -> @location(0) vec4f { let T = V.oeil.w; let w = s.x.xy; let p = s.o; let v = normalize(V.oeil.xyz - s.m); var n = normalize(s.n); if (dot(n, v) < 0.) { n = -n; } var c = mix(vec3f(.05, .42, .78), vec3f(.35, .86, .96), w.y) + .14 * (.5 + .5 * sin(w.y * 34. - T * 16. + sin(p.z * 3.) * 1.5)); c = c * (.7 + .4 * max(dot(n, V.soleils[0].vers.xyz), 0.)) + ciel(reflect(-v, n), .1) * .25; let e = lisse(.62, .86, w.y + .09 * sin(p.z * 7. + T * 9.) + .06 * sin(p.z * 17.) + .1 * (bn(p.zy * 6. + T + 60.) - .5)); c = mix(c, vec3f(1.05), e); return vec4f(c, (.88 + .12 * e) * lisse(0., .06, w.x) * lisse(1., .94, w.x)); }
//=== pluie
// Une goutte par rectangle. x : coin de côté, bout ; suite[0] : où l'on est, présence ; suite[1] : teinte
@vertex fn vs(e: E) -> S { let T = V.oeil.w; let X = M.suite[0].x; var p = e.position; let a = p.x - T * 1.6 - X; let b = p.y - T * 11.; p = vec3f(a - 24. * floor(a / 24.) + X - 11., b - 9. * floor(b / 9.) + e.x.y, p.z - 9.); p.x += e.x.y * .15 + e.x.x * .009; var s = monter(e, p, e.exemplaire); s.x = vec4f(e.x.x, step(.001, e.x.y), 0., 0.); return s; }
@fragment fn fs(s: S) -> @location(0) vec4f { return vec4f(M.suite[1].rgb, M.suite[0].y * (.08 + .34 * s.x.y) * (1. - abs(s.x.x))); }
//=== nuit
// Tout le décor de Pfiou. x : place dans la matière, matière (0 peinture, 1 nuage, 2 bois, 3 pierre, 4 céramique, 5 tissu, 6 papier, 7 lueur, 8 cristal, 9 neige, 10 métal), hasard. plus.x : ce que brillent papiers et lueurs
fn pierres(p: vec2f) -> vec2f { let i = floor(p); let f = p - i; var a = 9.; var b = 9.; var id = 0.; for (var y = -1; y < 2; y++) { for (var x = -1; x < 2; x++) { let g = vec2f(f32(x), f32(y)); let o = b2(i + g) * .7 + .15; let d = length(g + o - f); if (d < a) { b = a; a = d; id = b1(i + g + 5.); } else if (d < b) { b = d; } } } return vec2f(b - a, id); }
@vertex fn vs(e: E) -> S { return monter(e, e.position, e.exemplaire); }
@vertex fn vsOmbre(e: E) -> @builtin(position) vec4f { return V.ombre * vec4f((objets[e.exemplaire].place * vec4f(e.position, 1.)).xyz, 1.); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let v = normalize(V.oeil.xyz - s.m); var n = normalize(s.n); if (dot(n, v) < -.15) { n = -n; } let id = i32(floor(s.x.z + .5)); let allume = objets[s.i].plus.x; var c = s.c; var h = 0.; var ru = .8; let p = s.o; let t = s.x.xy + 60.; let gr = bn(p.xz * 3.1 + p.y * 2.7 + 60.); let ft = fwidth(s.x.x); let pi = pierres(t * 2.1 + s.x.w); let mo = P.x[28].x;
  switch (id) {
    case 1: { let k = bf(p.xz * 1.7 + p.y * 1.3 + 60.); c *= .86 + .24 * k; h = k * .045; ru = .95; }
    case 2: { let b = bois(c, t, fwidth(s.x.xy), 0., .15); c = b.rgb * 1.08; h = b.a * .006; ru = .6; }
    case 3: { let jo = lisse(.02, .15, pi.x); c *= mix(.7, 1., jo) * (.84 + .26 * pi.y) * (.9 + .2 * bn(t * 11.)); h = jo * .02 + bn(t * 8.) * .01; let m = lisse(.35, .75, s.n0.y + (bn(p.xz * 3. + 60.) - .5) * .7); c = mix(c, mix(P.x[23].rgb, P.x[25].rgb, bn(p.xz * 5. + 60.) * .6), m * .8 * step(mo, .5)); }
    case 4: { c *= .96 + .07 * gr; ru = .16; } case 5: { c *= .92 + .1 * sin(t.x * 60.) * sin(t.y * 60.) * lisse(.9, .2, ft * 60.) + .06 * gr; ru = .95; } case 6: { ru = .7; } case 7: { ru = .4; }
    case 8: { c *= .7 + .5 * lisse(-.2, .9, s.n0.y + .4 * bn(p.xz * 4. + 60.)); ru = .1; } case 9: { let k = bn(p.xz * 7. + 60.); c *= .93 + .1 * bf(p.xz * 4. + 60.); h = k * .02; ru = .85; } case 10: { c *= .95 + .08 * gr; ru = .26; } default: { c *= .93 + .12 * gr; ru = .6; }
  }
  let a1 = cross(dpdy(s.m), n); let a2 = cross(n, dpdx(s.m)); let de = dot(dpdx(s.m), a1); n = normalize(abs(de) * n + sign(de) * (dpdx(h) * a1 + dpdy(h) * a2) + n * 1e-9); var o = eclairer(Surface(c, n, v, ru, select(0., .5, id == 10), 0.), s.m, n) + c * P.x[32].rgb * .1; if (id == 1 || id == 9) { o += c * ciel(n, 1.) * .25; } o = finirNuit(o, c, n, s.m); let f = 1. - max(dot(v, n), 0.);
  if (id == 6) { o = mix(o, c * (1.05 + .85 * (1. - f)), allume); } if (id == 7) { o = mix(o * .8, c * 1.7, allume); } if (id == 8) { o += (c * (.22 + .5 * f * f + .18 * sin(V.oeil.w * 1.3 + s.x.w * 4.)) + ciel(reflect(-v, n), .05) * .3) * (.35 + .65 * vuA(s.m)); } return sain(vec4f(embrumer(o, s.m), recul(s.ecran)));
}
//=== sol-nuit
// Le sol de la clairière : dalles, eau, glace et flaques, d'après une petite carte (planT). P.x 23 à 27 : sol, eau ; 28 : monde, coin
fn pierres(p: vec2f) -> vec2f { let i = floor(p); let f = p - i; var a = 9.; var b = 9.; var id = 0.; for (var y = -1; y < 2; y++) { for (var x = -1; x < 2; x++) { let g = vec2f(f32(x), f32(y)); let o = b2(i + g) * .7 + .15; let d = length(g + o - f); if (d < a) { b = a; a = d; id = b1(i + g + 5.); } else if (d < b) { b = d; } } } return vec2f(b - a, id); }
@vertex fn vs(e: E) -> S { return monter(e, e.position, e.exemplaire); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let p0 = s.m.xz; let p = p0 + 60.; let T = V.oeil.w; let mo = P.x[28].x; let coin = P.x[28].yz; let pl = textureSampleLevel(planT, filtre, (p0 - P.x[20].xy) * P.x[20].zw, 0.); let s1 = P.x[23].rgb; let s2 = P.x[24].rgb; let s3 = P.x[25].rgb; let e1 = P.x[26].rgb; let e2 = P.x[27].rgb; let wm = max(fwidth(p.x), fwidth(p.y)); let nt = lisse(.05, .01, wm);
  let n1 = bf(p * 1.1); let n2 = bn(p * 6.); let n3 = bn(p * .6 + 5.); let br = bn(p * vec2f(38., 26.) + 3. * bn(p * 5.)); var h = (n2 * .35 + n1 * .4) * .03; var ru = .92; var c = mix(s2, s1, lisse(.22, .7, n1 + .18 * n2)); c = mix(c, s3, lisse(.55, .95, n3) * .5); let pi = pierres(p * .9); let g = pierres(p * .75 + 3.);
  if (mo < .5) { c *= 1. + (br - .5) * .5 * nt; h += br * .012 * nt; } if (mo > .5 && mo < 1.5) { c *= mix(.72, 1., lisse(.02, .12, pi.x)) * (.86 + .28 * pi.y); h += lisse(.02, .14, pi.x) * .024; } if (mo > 1.5 && mo < 2.5) { c += vec3f(.5) * step(.985, b1(floor(p * 34.))) * nt * (.5 + .5 * sin(T * 3. + p.x * 9.)); } if (mo > 2.5) { let t = bf(p * 1.6); c = mix(s2, s1, lisse(.12, .62, t)); c = mix(c, s3, lisse(.5, .75, t)); h = t * .06; }
  // les cases : des dalles douces, un peu plus claires, pour compter ses pas d'un coup d'œil
  let fr = fract((p0 - coin) / 1.4); let q = abs(fr - .5); let r = length(max(q - .27, vec2f(0.))) + (n2 - .5) * .035; let t = lisse(.205, .165, r) * pl.a; c *= mix(1. - .28 * pl.a, 1.12, t); c = mix(c, s3, t * .13); h += t * .028;
  let ba = (bn(p * 2.6) - .5) * .16; var eau = lisse(.44, .54, pl.r + ba); let gl = lisse(.4, .5, pl.g + ba * .7); let fl = lisse(.4, .5, pl.b + ba); c *= 1. - .35 * max(lisse(.25, .5, pl.r + ba) * (1. - eau), max(lisse(.22, .42, pl.g + ba) * (1. - gl), lisse(.2, .42, pl.b + ba) * (1. - fl)));
  if (eau > .01) { var e: vec3f; if (mo > 2.5) { e = mix(e1, e1 * .5, lisse(.5, 1., pl.r)); let k = p * 7.; let i = floor(k); e += lisse(.22, 0., length(fract(k) - .5 - (b2(i) - .5) * .5)) * step(.72, b1(i)) * (1. + sin(T * 2. + b1(i) * 40.)) * vec3f(.9, .9, 1.2); e = mix(e, s3, lisse(.62, .5, pl.r + ba) * .8); } else { let ca = pow(1. - abs(bn(p * 2.1 + vec2f(T * .3, T * .2)) - bn(p * 2.1 - vec2f(T * .2, T * .3) + 9.)), 9.); e = mix(e2, e1, lisse(.5, .95, pl.r)) + ca * .35 * e2; e = mix(e, vec3f(1.), lisse(.6, .52, pl.r + ba) * .45); } c = mix(c, e, eau); h *= 1. - eau; ru = mix(ru, .12, eau); }
  if (gl > .01) { var e = mix(e1, e2, .35 + .5 * bn(p * 1.2)); e = mix(e, vec3f(1.), lisse(.05, 0., g.x) * .55 + lisse(.75, .95, bn(p * vec2f(9., 1.5))) * .25); c = mix(c, e, gl); h *= 1. - gl; ru = mix(ru, .07, gl); }
  if (fl > .01 && mo < 1.5) { let o = sin(length(fr - .5) * 34. - T * 2.6) * .5 + .5; c = mix(c, mix(e1, e2, .32 + .12 * o), fl * .86); h *= 1. - fl; ru = mix(ru, .1, fl); eau = max(eau, fl * .8); }
  let v = normalize(V.oeil.xyz - s.m); var n = vec3f(0., 1., 0.); let a1 = cross(dpdy(s.m), n); let a2 = cross(n, dpdx(s.m)); let de = dot(dpdx(s.m), a1); n = normalize(abs(de) * n + sign(de) * (dpdx(h) * a1 + dpdy(h) * a2) + n * 1e-9); var o = eclairer(Surface(c, n, v, ru, 0., 0.), s.m, vec3f(0., 1., 0.)) + c * P.x[32].rgb * .1; o = finirNuit(o, c, n, s.m); let mi = max(eau, gl);
  if (mi > .01) { let w = normalize(n + vec3f(bn(p * 3. + T * .5) - .5, 0., bn(p * 3. - T * .4 + 7.) - .5) * .22 * eau); let rf = reflect(-v, w); let k = .1 + .5 * pow(1. - max(dot(v, w), 0.), 3.); o = mix(o, cielLieu(normalize(vec3f(rf.x, abs(rf.y), rf.z))) * 1.05, k * mi * (.4 + .6 * vuA(s.m))); for (var i = 0; i < 9; i++) { let f = P.x[2 + i]; if (f.w < .01) { continue; } o += P.x[11 + i].rgb * pow(max(dot(rf, normalize(f.xyz - s.m)), 0.), 60.) * mi * .9 * min(f.w, 1.); } }
  return sain(vec4f(embrumer(o, s.m), recul(s.ecran)));
}
//=== brume
// Les boules de coton qui cachent ce qu'on n'a pas éclairé
fn bosse(q: vec3f) -> f32 { let t = V.oeil.w; return sin(q.x * 5.1 + q.z * 2.3 + t * .3) * sin(q.y * 6.3 + q.x * 1.7) * sin(q.z * 5.7 + 1.3) * .16 + sin(q.x * 11. + q.y * 9.) * sin(q.z * 12. + q.y * 4.) * .05; }
@vertex fn vs(e: E) -> S { let o = objets[e.exemplaire].place; let w = 1. + sin(V.oeil.w * .9 + o[3].x * 1.7 + o[3].z * 2.3) * .045; let q = (o * vec4f(e.position * w, 1.)).xyz; return monter(e, e.position * w + e.normale.xyz * bosse(q), e.exemplaire); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let v = normalize(V.oeil.xyz - s.m); let n0 = normalize(s.n); let t2 = bf(s.m.xz * 4.6 + s.m.y * 3.7 + 60.); let bord = dot(n0, v) - .1 - .42 * t2 * t2; let al = clamp(bord / max(fwidth(bord), .02) * .7 + .5, 0., 1.); if (al < .1) { discard; } let t = bf(s.m.xz * 1.3 + s.m.y * 1.1 + V.oeil.w * .04 + 60.); let c = mix(P.x[30].rgb, P.x[29].rgb, lisse(.12, 1.02, s.m.y * .75 + .62 * t + .22 * (t2 - .5))); let n = normalize(mix(n0, vec3f(0., 1., 0.), .45) + vec3f(t2 - .5, 0., .5 - t) * .6);
  let b = 1. - max(dot(v, n), 0.); return sain(vec4f(embrumer(eclairer(Surface(c, n, v, 1., 0., 0.), s.m, n0) + P.x[29].rgb * b * b * .3 + c * .16 + c * feux(s.m, n) * .55, s.m), al));
}
//=== flamme
// Une goutte de feu toujours tournée vers nous. plus : force, hasard, penchée
struct G { @builtin(position) ecran: vec4f, @location(0) v: vec2f, @location(1) @interpolate(flat) q: vec4f }
@vertex fn vs(e: E) -> G { let o = objets[e.exemplaire]; let s = length(o.place[0].xyz); let c = V.vue * vec4f(o.place[3].xyz, 1.); var p = e.position.xy; p.x += o.plus.z * e.x.y * e.x.y; let h = normalize((V.vue * vec4f(0., 1., 0., 0.)).xyz + vec3f(0., .55, 0.)); return G(jeter(vec4f(c.xyz + vec3f(1., 0., 0.) * p.x * s + h * p.y * s + vec3f(0., 0., .06), 1.)), e.x.xy, o.plus); }
@fragment fn fs(s: G) -> @location(0) vec4f { let T = V.oeil.w; var p = vec2f((s.v.x - .5) * 2., s.v.y * 1.18 - .06); p.x += (bn(vec2f(p.x * 1.6 + s.q.y + 60., p.y * 2.2 - T * 2.6)) - .5) * .55 * p.y + sin(T * 7. + s.q.y + p.y * 4.) * .05 * p.y; let y = p.y; let l = .62 * sqrt(max(y, 0.)) * pow(max(1. - y, 0.), .8) * 1.75; let d = l - abs(p.x); let a = lisse(0., .16, d); let c = lisse(.1, .52, d + .16 * (1. - y)); var q = mix(vec3f(1., .3, .06), vec3f(1., .66, .14), lisse(.02, .26, d)); q = mix(q, vec3f(1., .95, .62), c) + vec3f(.1, .25, .9) * lisse(.2, 0., y) * .35; return vec4f(q * (1.6 + .6 * c), a * step(.02, s.q.x)); }
//=== voile
// La lumière sous une arche. plus.x : force
@vertex fn vs(e: E) -> S { return monter(e, e.position, e.exemplaire); }
@fragment fn fs(s: S) -> @location(0) vec4f { let p = s.x.xy * vec2f(1.05, 1.55) - vec2f(.525, 0.); let h = select(length(p - vec2f(0., 1.08)), abs(p.x), p.y < 1.08); let n = bf(p * 3. + vec2f(60., 60. - V.oeil.w * .6)); return vec4f(objets[s.i].divers.rgb * (.75 + .9 * n), lisse(.5, .4, h) * (.38 + .42 * n) * (.55 + .45 * objets[s.i].plus.x)); }
//=== alerte
// Une case que le prochain pas met en danger. plus : présence, sorte, sens
@vertex fn vs(e: E) -> S { return monter(e, e.position, e.exemplaire); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let v = vec2f(s.x.x - .5, .5 - s.x.y); let T = V.oeil.w; let o = objets[s.i].plus; let k = o.y; let mo = P.x[28].x; let r = length(max(abs(v) - .32, vec2f(0.))); let b = lisse(.165, .145, r); let c = lisse(.095, .12, r) * b; let g = atan2(v.y, v.x); var f = .2 + .07 * sin(T * 6.); var co: vec3f;
  if (k < .5) { co = vec3f(.8, .95, 1.); let p = vec2f(dot(v, o.zw), dot(v, vec2f(-o.w, o.z))); f += .62 * lisse(.3, 0., abs(fract((p.x - abs(p.y) * .55) * 1.8 - T * 1.5) - .5) * 1.1) * lisse(.42, .3, abs(p.y)); } else if (k < 1.5) { co = vec3f(.52, .74, 1.); f += .4 * lisse(.55, 1., sin(length(v) * 30. - T * 7.)); } else if (k < 2.5) { co = vec3f(.45, .95, 1.); f += .7 * lisse(.05, .02, abs(length(v) - .34 * (1. - fract(T * .9)))); } else if (k > 3.5) { co = vec3f(1., .78, .35); let p = v * vec2f(1., 1.7); f = .1 + .55 * lisse(.03, 0., abs(length(p) - .24)) + .5 * lisse(.1, .07, length(v)); } else { co = vec3f(1., .62, .88); f += .35 * lisse(.2, .8, sin(g * 6. + T * 3.)); }
  if (mo > 1.5) { co = mix(co, vec3f(.12, .3, .95), .72); } return vec4f(mix(co, vec3f(1.), c * select(.5, 0., mo > 1.5)), clamp((b * f + c * (.55 + .4 * step(0., sin(g * 16. + T * 2.)))) * o.x, 0., 1.));
}
