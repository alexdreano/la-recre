// Les matières propres à Plouf. L'heure et la lumière viennent de moteur/src/commun/heures.wgsl ; les rives, de lieu.wgsl.
//=== vivant
// Tout ce qui flotte, vole ou mord, en beaucoup d'exemplaires : trois lignes de matrice (ra, rb, rc) et une teinte. couleur.a : matière (partie entière, voir pieces.rs) et brillance
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f, @location(1) n: vec3f, @location(2) c: vec4f, @location(3) q: vec3f, @location(4) @interpolate(flat) t: vec4f }
fn ou(e: E) -> vec3f { var p = vec4f(e.position, 1.); if (e.ton.w < -1.5) { p.x += sin(V.oeil.w * 7. + p.z * 2.6 + e.rc.w * 3.) * .1 * (p.z * .6 + .5); } return vec3f(dot(e.ra, p), dot(e.rb, p), dot(e.rc, p)); }
@vertex fn vs(e: E) -> S { let m = ou(e); let n = e.normale; return S(V.vp * vec4f(m, 1.), m, normalize(vec3f(dot(e.ra.xyz, n), dot(e.rb.xyz, n), dot(e.rc.xyz, n))), e.couleur, e.position, e.ton); }
@vertex fn vsOmbre(e: E) -> @builtin(position) vec4f { return V.ombre * vec4f(ou(e), 1.); }
/// le dessus d'un nénuphar : dégradé, nervures qui se partagent, gouttes. `r` : la couleur, puis de combien le vernis brille
fn limbe(q: vec2f) -> vec4f {
  let r = length(q); let a = atan2(q.x, q.y); var c = mix(vec3f(.52, .80, .16), vec3f(.15, .57, .10), lisse(0., .25, r)); c = mix(c, vec3f(.03, .36, .11), lisse(.2, .75, r)); c = mix(c, vec3f(.10, .50, .13), lisse(.72, .93, r)); c = mix(c, vec3f(.62, .30, .14), lisse(.95, 1., r)); c *= .82 + .4 * bf(q * 3. + 30.);
  // une nervure devient deux, puis quatre, en allant vers le bord
  let k = 17.; let u = a / 6.2832 * k; let w = fwidth(r) * 1.2 + .004; var v = 0.; let d1 = abs(fract(u) - .5) / k * 6.2832 * r; v = lisse(.013 * (1.1 - r) + w, .004, d1); let e = lisse(.34, .62, r) * .25; let u2 = abs(fract(u) - .5); v = max(v, lisse(.009 * (1.2 - r) + w, .003, abs(u2 - e) / k * 6.2832 * r) * step(.34, r)); let e3 = lisse(.62, .88, r) * .12; v = max(v, lisse(.006 + w, .002, abs(abs(u2 - e) - e3) / k * 6.2832 * r) * step(.62, r) * .8); c = mix(c, vec3f(.62, .88, .28), v * .38 * lisse(1., .9, r)); return vec4f(c, v);
}
@fragment fn fs(s: S, @builtin(front_facing) devant: bool) -> @location(0) vec4f {
  let g = i32(floor(s.c.a)); let br = clamp((fract(s.c.a) - .05) / .9, 0., 1.); let v = normalize(V.oeil.xyz - s.m); var n = normalize(s.n); var c = max(s.c.rgb, vec3f(0.)); let nu = V.haut3.w; var ru = mix(.75, .28, br); var vernis = br; var passe = 0.; var lueur = 0.; let li = limbe(s.q.xz); let fe = fwidth(s.q.x) * 22.;
  switch (g) {
    case 1: { if (n.y > 0. && s.c.b > .5) { c = li.rgb * s.t.rgb; n = normalize(n + vec3f(bn(s.q.xz * 9.) - .5, 0., bn(s.q.xz * 9. + 40.) - .5) * .16); } passe = .35; ru = .42; }
    case 2: { c *= s.t.rgb; lueur = 1.; vernis = 0.; ru = .8; passe = .5; }
    case 3: { c *= s.t.rgb; if (dot(n, v) < 0.) { n = -n; } passe = .6; lueur = .12; }
    case 4: { c *= s.t.rgb; let f = bn(s.q.xy * 60.) * .5 + bn(s.q.yz * 60. + 9.) * .5; c *= .72 + .56 * f; vernis = 0.; ru = .95; n = normalize(n + (vec3f(bn(s.q.xy * 70.), bn(s.q.yz * 70. + 7.), bn(s.q.zx * 70. + 3.)) - .5) * .7); }
    case 6: { let p = s.q.xz; let t = lisse(.03, -.02, min(min(length((p - vec2f(.03, -.52)) * vec2f(1., .9)) - .15, length((p - vec2f(-.09, -.1)) * vec2f(1., 1.)) - .14), min(length(p - vec2f(.08, .2)) - .11, length(p - vec2f(0., .72)) - .09))); c = mix(vec3f(.92, .93, .97), vec3f(1., .16, .03), t) * s.t.rgb; }
    case 7: { c = mix(s.t.rgb, vec3f(1., .97, .95), c.r); if (dot(n, v) < 0.) { n = -n; } passe = .6; lueur = .3; }
    case 8: { lueur = .2; }
    case 9: { let p = s.q; if (p.x < .62) { let i = p.x * 15.; let j = atan2(p.y, abs(p.z)) * 7.; let fj = floor(j); let k = i + (fj - 2. * floor(fj * .5)) * .5; let w = fe; let d = length(vec2f(fract(k) - .5, fract(j) - .5)); c *= 1.12 - .34 * lisse(.36, .56 + w, d) * lisse(1.2, .3, w); if (p.y > -.14 && b1(vec2f(floor(k) + 40., fj + 40.)) > .68) { c = mix(c, vec3f(1., .67, .1), .62 * lisse(.52 + w, .34, d)); } } c += .06 * cos(vec3f(0., 2., 4.) + dot(n, v) * 9.); }
    default: { c *= s.t.rgb; }
  }
  let so = ombre(s.m, n); var o = eclairer(Surface(c, n, v, ru, 0., 0.), s.m, n) + c * lampes(s.m, n); let b = 1. - max(dot(n, v), 0.); let l = V.soleils[0].vers.xyz;
  // la lumière traverse les feuilles et les pétales ; un vernis net dessus
  o += c * V.soleils[0].couleur.rgb * IPI * so * passe * pow(max(dot(-v, l) * .5 + .5, 0.), 2.) * max(-dot(n, l) + .4, 0.) * 1.1; let h = max(dot(n, normalize(v + l)), 0.); o += V.soleils[0].couleur.rgb * so * pow(h, mix(40., 220., br)) * .35 * vernis; o += ciel(reflect(-v, n), .12) * vernis * (.035 + .5 * pow(b, 5.));
  o += mix(V.soleils[0].couleur.rgb * .25, V.haut3.rgb, .25) * (.35 + .65 * max(n.y, 0.)) * b * b * b * .5 * (c * .7 + .3); if (g == 4) { o += c * b * b * (ciel(n, 1.) + V.soleils[0].couleur.rgb * .12) * .9; }
  if (g == 2) { let ha = clamp((s.q.y - .1) * 1.7, 0., 1.); o += c * mix(vec3f(1.25, .55, .2), vec3f(1.5, .92, .46), exp(-ha * ha * 3.)) * (.10 + V.milieu3.w * 1.35) * (.94 + .06 * sin(V.oeil.w * 7. + s.m.z * 9.)); } else { o += c * (lueur * (.25 + nu * .9) + max(s.t.w, 0.)); }
  if (g == 6) { o = mix(o, V.milieu3.rgb * .4 + o * .4, .35); } return sain(vec4f(embrumer(o, s.m), recul(s.ecran)));
}
//=== verre
// Les ailes : transparentes, irisées, veinées
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f, @location(1) n: vec3f, @location(2) c: vec4f, @location(3) q: vec3f, @location(4) @interpolate(flat) t: vec4f }
@vertex fn vs(e: E) -> S { let p = vec4f(e.position, 1.); let m = vec3f(dot(e.ra, p), dot(e.rb, p), dot(e.rc, p)); let n = e.normale; return S(V.vp * vec4f(m, 1.), m, normalize(vec3f(dot(e.ra.xyz, n), dot(e.rb.xyz, n), dot(e.rc.xyz, n))), e.couleur, e.position, e.ton); }
@fragment fn fs(s: S) -> @location(0) vec4f { let v = normalize(V.oeil.xyz - s.m); var n = normalize(s.n); if (dot(n, v) < 0.) { n = -n; } let b = 1. - max(dot(n, v), 0.); let a = s.q.x * 5.; let ve = max(lisse(.09, .02, abs(fract(a + s.q.z * 3.) - .5)), lisse(.10, .03, abs(fract(s.q.z * 9. + sin(a)) - .5))); let ir = .5 + .5 * cos(vec3f(0., 2., 4.) + b * 6. + s.q.x * 3.); var c = s.t.rgb * (ciel(n, 1.) + V.soleils[0].couleur.rgb * .18) * (.75 + .3 * ir) + ciel(reflect(-v, n), .1) * (.1 + .6 * b * b * b) + s.t.rgb * .12; c = mix(c, c * .35, ve * .6); return sain(vec4f(embrumer(c, s.m), clamp(.42 + .3 * b + ve * .3, 0., .9))); }
//=== grenouille
// Peau vernie. couleur.a : 0 le corps (peint d'après sa place), 1 un membre, 2 une palme, 3 et 4 les yeux. os[30] : humeur, paupières, regard
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f, @location(1) n: vec3f, @location(2) c: vec4f, @location(3) q: vec3f }
fn os_de(e: E) -> mat4x4f { let a = os[u32(e.lien.x + .5)]; let b = os[u32(e.lien.y + .5)]; return a * (1. - e.lien.z) + b * e.lien.z; }
@vertex fn vs(e: E) -> S { let o = os_de(e); let m = (o * vec4f(e.position, 1.)).xyz; let u = o[0].xyz; let w = o[1].xyz; let x = o[2].xyz; let n = e.normale; return S(V.vp * vec4f(m, 1.), m, normalize(u * (n.x / dot(u, u)) + w * (n.y / dot(w, w)) + x * (n.z / dot(x, x))), e.couleur, e.position); }
@vertex fn vsOmbre(e: E) -> @builtin(position) vec4f { return V.ombre * vec4f((os_de(e) * vec4f(e.position, 1.)).xyz, 1.); }
const VERT = vec3f(.078, .468, .045); const CLAIRV = vec3f(.485, .745, .084); const FONCE = vec3f(.004, .231, .08); const VENTRE = vec3f(1., .85, .80); const NUITV = vec3f(.003, .195, .072);
const POIS = array<vec4f, 13>(vec4f(0., .9, -.2, .1), vec4f(-.13, .72, -.25, .075), vec4f(.12, .6, -.3, .085), vec4f(-.09, .45, -.42, .1), vec4f(.13, .33, -.5, .08), vec4f(-.17, .23, -.48, .07), vec4f(0., .16, -.5, .06), vec4f(.1, .78, -.22, .05), vec4f(.38, .86, -.02, .07), vec4f(-.4, .82, 0., .065), vec4f(.36, .3, -.2, .075), vec4f(-.35, .36, -.2, .07), vec4f(.02, 1.02, -.08, .06));
var<private> large: f32;
fn net(d: f32, w: f32) -> f32 { return clamp(.5 - d / w, 0., 1.); }
fn corps(p: vec3f) -> vec3f {
  let x = p.x; let y = p.y; let z = p.z; var q = mix(VERT, CLAIRV, lisse(.55, 1.1, y) * .5); q = mix(q, FONCE, lisse(.42, .06, y) * .6); var t = 0.; var c = 0.; for (var i = 0; i < 13; i++) { let o = POIS[i]; let d = length(p - o.xyz); let r = o.w; t = max(t, 1. - lisse(r * .8, r, d)); c = max(c, lisse(r * 1.5, r * 1.05, d) * (1. - lisse(r, r * .7, d))); }
  q = mix(mix(q, CLAIRV, c * .5), NUITV, t * .82) * (1. + .07 * sin(x * 23. + y * 9.) * sin(y * 27. - z * 11.) - .16 * lisse(.12, 0., abs(x)) * lisse(.02, -.15, z)); let lx = .215 + .1 * sin(clamp((y - .1) / .9, 0., 1.) * PI * 1.1 + 2.4); q = mix(q, vec3f(1., .76, .095), (1. - lisse(.006, .045, abs(abs(x) - lx))) * lisse(.02, -.12, z) * lisse(.14, .4, y) * lisse(1.05, .84, y) * .65);
  return mix(q, VENTRE, lisse(-.02, .09, z * 1.25 - y * .62 - .02 - x * x * .9 + select(0., .1, y < .5)) * lisse(.97, .84, y));
}
/// le visage, dessiné comme sur une feuille de 1024 × 512 enroulée devant la tête : couleur et couverture
fn visage(p: vec3f, hu: f32) -> vec4f {
  let d = normalize(p - vec3f(0., .62, .04)); let u = vec2f(512. + atan2(d.x, d.z) * 512., (acos(clamp(d.y, -1., 1.)) - .87) * 512.); let w = large * 1000.; var c = vec3f(0.); var a = 0.; if (d.z < 0.) { return vec4f(0.); }
  let jo = length(vec2f(abs(u.x - 512.) - 298., u.y - 236.)); a = lisse(78., 14., jo) * .75; c = vec3f(1., .19, .24); let trait_ = vec3f(.012, .084, .037); let na = net(length(vec2f(abs(u.x - 512.) - 30., (u.y - 116.) * .75)) - 8., w); c = mix(c, trait_, na); a = max(a, na);
  let t = clamp((u.x - 330.) / 364., 0., 1.); let ac = abs(u.x - 512.);
  if (hu < .5) { let y = 206. + 220. * t * (1. - t) - 30. * lisse(180., 212., ac); let l = net(abs(u.y - y) - 6.5, w) * net(ac - 212., w); c = mix(c, trait_, l); a = max(a, l); }
  else if (hu < 1.5 || hu > 2.5) { let k = ac / 160.; let h = 190. + 18. * (1. - k * k); let b = 190. + 188. * sqrt(max(1. - k * k, 0.)); let l = net(h - u.y, w) * net(u.y - b, w) * step(k, 1.); let la = net((length((u - vec2f(512., 372.)) * vec2f(1., 1.49)) - 104.), w); let bo = max(net(abs(u.y - h) - 5., w), net(abs(u.y - b) - 5., w)) * step(k, 1.02); c = mix(c, mix(vec3f(.19, .013, .039), vec3f(1., .16, .25), la), l); c = mix(c, trait_, bo); a = max(a, max(l, bo)); }
  else { let r = length((u - vec2f(512., 262.)) * vec2f(1.25, 1.)); let l = net(r - 50., w); c = mix(c, mix(vec3f(.19, .013, .039), trait_, net(42. - r, w)), l); a = max(a, l); }
  return vec4f(c, a);
}
/// un œil d'ambre : `p` direction dans l'œil, droit devant en z
fn iris(p: vec3f, g: vec2f) -> vec3f { let q = (p.xy - g) * select(1., 40., p.z < 0.); let r = length(q); let a = atan2(q.y, q.x); let w = large * 6.; var c = vec3f(1., .985, .92); c = mix(c, vec3f(.05, .01, .005), net(r - .72, w)); var k = mix(vec3f(1., .33, .014), vec3f(1., .53, .03), lisse(.2, .45, r)); k = mix(k, vec3f(.75, .16, .01), lisse(.52, .68, r)); k *= .9 + .3 * bn(vec2f(a * 14. + 50., r * 4.)); k *= 1.15 - .5 * q.y; c = mix(c, k, net(r - .685, w)); let pu = length(q * vec2f(1.05, .97)); c = mix(c, vec3f(.004, .005, .014) + vec3f(.05, .1, .6) * .35 * lisse(.35, 0., length(q - vec2f(0., -.28))), net(pu - .52, w)); return c; }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let g = i32(s.c.a + .5); let v = normalize(V.oeil.xyz - s.m); var n = normalize(s.n); let f = os[30]; let fq = fwidth(s.q); large = max(max(fq.x, fq.y), max(fq.z, 1e-5)); let nu = V.haut3.w; var c = s.c.rgb; var ru = .36; var vernis = 1.; var plus = vec3f(0.);
  if (g == 0) { c = corps(s.q); let k = visage(s.q, f[0].x); c = mix(c, k.rgb, k.a); }
  else if (g == 1) { let y = s.q.y; let a = atan2(s.q.z, s.q.x); c = mix(mix(VERT, CLAIRV, max(.22 - s.c.x * .6, 0.)), FONCE, s.c.x); const T = array<vec2f, 4>(vec2f(.3, .6), vec2f(.55, 2.4), vec2f(.7, 4.2), vec2f(.35, 5.2)); for (var i = 0; i < 4; i++) { let e = a - T[i].y + 9.42478; let d = length(vec2f(y - T[i].x * s.c.y, (e - 6.28318 * floor(e / 6.28318) - 3.14159) * s.c.z)); c = mix(c, NUITV, (1. - lisse(.036, .05, d)) * .78); } }
  else if (g >= 3) {
    let p = normalize(s.c.rgb); let hu = f[0].x; let cote = select(-1., 1., g == 4); c = iris(p, f[0].zw + vec2f(-.08 * cote, 0.)); let e1 = net(length(p.xy - vec2f(-.25, .36)) - .235, large * 6.); let e2 = net(length(p.xy - vec2f(.29, -.29)) - .11, large * 6.); plus = vec3f(1.1) * max(e1, e2 * .8) * step(0., p.z); ru = .1;
    // la paupière du haut suit l'humeur, celle du bas borde l'œil ; fermés de joie, il ne reste qu'un arc
    let clos = select(clamp(f[0].y, 0., 1.), 1., hu > .5 && hu < 1.5); let an = mix(select(-1.12, -1.4, hu > 1.5 && hu < 2.5), .95, clos); let h = p.y * cos(an) + p.z * sin(an) - .03 * abs(p.x); let b = -p.y * cos(.95) - p.z * sin(.95) * (1. - clos * 1.6); let pa = max(net(-h, large * 6.), net(-b, large * 6.)); let peau = mix(VERT, CLAIRV, .3); c = mix(c, peau, pa); plus *= 1. - pa; ru = mix(ru, .36, pa); let bord = net(abs(h) - .035, large * 6.) * step(clos, .5); c = mix(c, FONCE, bord * .8);
    if (hu > .5 && hu < 1.5) { let q = p.xy - vec2f(0., -.18); let arc = net(abs(length(q) - .52) - .07, large * 6.) * lisse(-.05, .05, q.y) * step(0., p.z); c = mix(c, vec3f(.012, .06, .03), arc); }
  }
  let so = ombre(s.m, n); let l = V.soleils[0].vers.xyz; var o = eclairer(Surface(c, n, v, ru, 0., 0.), s.m, n) + c * lampes(s.m, n) + plus; let b = 1. - max(dot(n, v), 0.); let h = max(dot(n, normalize(v + l)), 0.);
  // le vernis mouillé, puis la lumière qui passe dans la peau, sur les bords
  o += V.soleils[0].couleur.rgb * so * (pow(h, 260.) * .9 + pow(h, 40.) * .10) * vernis; let h2 = max(dot(n, normalize(v + V.soleils[2].vers.xyz)), 0.); o += V.soleils[2].couleur.rgb * pow(h2, 90.) * .35; o += ciel(reflect(-v, n), .08) * (.04 + .75 * pow(b, 4.)) * .8; let clairs = lisse(.3, .8, c.r); o += c * mix(mix(vec3f(.95, 1., .5), vec3f(1., .92, .82), clairs), V.soleils[0].couleur.rgb * .25, .4) * (.05 + .1 * nu + .3 * pow(b, 1.8) * (1. - .5 * clairs)) * (1. - nu * .3); o += mix(V.soleils[0].couleur.rgb * .25, V.haut3.rgb, .25) * (.35 + .65 * max(n.y, 0.)) * b * b * b * .5 * (c * .7 + .3); return sain(vec4f(embrumer(o, s.m), recul(s.ecran)));
}
//=== mer
// La rivière : un vrai miroir ridé par le courant, un fond clair près des rives, et les ronds colorés que peint chaque bond. carteT : l'image reflétée. os[0] : couleurs de l'eau (large, bord) ; os[1 + i] : un rond (x, z, âge, force ; couleur)
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f }
@vertex fn vs(e: E) -> S { let m = (objets[RANG].place * vec4f(e.position, 1.)).xyz; return S(V.vp * vec4f(m, 1.), m); }
fn maille(p: vec2f) -> f32 { let i = floor(p); let f = p - i; var a = 9.; var b = 9.; for (var y = -1; y < 2; y++) { for (var x = -1; x < 2; x++) { let g = vec2f(f32(x), f32(y)); let h = aux(i + g).xy; let o = .5 + .4 * sin(V.oeil.w * .8 + 6.28 * h); let d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) { b = d; } } } return b - a; }
fn rivage(x: f32, z: f32) -> f32 { return 7.4 + sin(z / 44. * 12.56637 + select(3., 1., x > 0.)) * .7; }
fn houle(p: vec2f) -> f32 { let t = V.oeil.w; return bn(p * vec2f(.55, 1.25) + vec2f(t * .16, t * .5)) + .45 * bn(p * vec2f(1.5, 3.1) - vec2f(t * .3, -t * .62)) + .2 * bn(p * vec2f(3.4, 6.3) + vec2f(-t * .4, t * .9)); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let p = s.m.xz; let t = V.oeil.w; let D = length(s.m - V.oeil.xyz); let v = (s.m - V.oeil.xyz) / D; let nu = V.haut3.w; let clair = os[0][1].rgb; let large_ = os[0][0].rgb; let sol = V.soleils[0].couleur.rgb; let so1 = sol / max(max(sol.r, sol.g), max(sol.b, .01)); let prof = rivage(p.x, p.y) - abs(p.x); let pres = lisse(60., 8., D);
  var on = 0.; var peint = vec3f(0.); var pa = 0.; var rid = vec2f(0.); for (var i = 1; i < 11; i++) { let q = os[i][0]; if (q.z >= 3.) { continue; } let e = p - q.xy; let d = length(e); let f = q.w; let k = 1. - q.z / 3.; let R = .8 + q.z * (1.6 + f * 1.5); if (d > R + .4) { continue; } let a1 = (lisse(.2, 0., abs(d - R)) + lisse(.14, 0., abs(d - R * .7)) * .6 + lisse(.1, 0., abs(d - R * .44)) * .4) * k * k; on += a1; rid += e / max(d, .01) * a1 * sin(d * 9. - t * 8.); let a = lisse(R + .1, R - 1.2, d) * lisse(0., R, d + R * .45) * k * k * f * 1.1; peint += os[i][1].rgb * a; pa += a; } pa = min(pa, 1.);
  let gros = bf(p * .12 + 44.); let creux = lisse(.3, 4.4, prof + gros * 1.5); var c = mix(clair, large_, creux); c = mix(c, mix(clair, vec3f(.96, .75, .4) * mix(1., .45, nu), .55), lisse(1.3, -.1, prof) * .85);
  let mai = 1. - lisse(0., .15, maille(p * .62 + vec2f(bn(p * .9) * .5, t * .22))); c += mix(clair, so1, .4) * mai * (.05 + .24 * lisse(4.4, .4, prof)) * pres * mix(1., .5, nu); c = mix(c, peint / max(pa, .001) * mix(.95, .6, nu), pa * .7);
  let n0 = vec3f(0., 1., 0.); let so = ombre(s.m, n0); var lum = ciel(n0, 1.) * .55 + V.rebond.rgb * .25 + sol * IPI * .52 * so + teinteLampes(p) * V.milieu3.w * .5; c *= lum;
  // les rides : la pente de la houle déplace le reflet et fait briller l'astre
  let e = .14; let h0 = houle(p); let g = vec2f(h0 - houle(p + vec2f(e, 0.)), h0 - houle(p + vec2f(0., e))) + rid * .12; let fr = .16 + .84 * pow(1. - max(-v.y, 0.), 2.7); let q = V.miroir * vec4f(s.m.x, s.m.y, s.m.z, 1.); let u = clamp(q.xy / q.w + g * vec2f(.10, .34) * min(1., 16. / D) * vec2f(1., 1.), vec2f(.003), vec2f(.997)); var rf = textureSampleLevel(carteT, carteS, vec2f(u.x, 1. - u.y), 0.).rgb; rf = mix(vec3f(dot(rf, vec3f(.3, .6, .1))), rf, 1.12);
  c = c * mix(1.05, .7, fr) + peint * .08; c = mix(c, rf * mix(vec3f(1.), clair * .5 + .55, .25), clamp(fr * (1. - pa * .55), 0., .94)); let N = normalize(vec3f(g.x * 1.1, .42, g.y * 1.1)); var rr = reflect(v, N); rr.y = abs(rr.y); let br = max(dot(normalize(rr), normalize(V.astre.xyz + vec3f(0., .08, 0.))), 0.); c += so1 * (pow(br, 70.) * .5 + pow(br, 700.) * 3.4) * mix(1., .8, nu) * mix(.55, 1., so);
  let ca = floor(p * vec2f(5., 9.)); let ea = step(.985, b1(ca + floor(t * 2. + b1(ca) * 7.))) * lisse(.5, 0., length(fract(p * vec2f(5., 9.)) - .5)) * lisse(1.02, 1.25, h0); c += so1 * ea * 2.2 * pres; let mousse = lisse(.3, 0., abs(prof - .12 - .12 * sin(t * .9 + p.y * .8)) + .14 * bn(p * 5.)); c = mix(c, mix(so1, vec3f(1.), .6) * mix(1., .5, nu) * .9, mousse * .4 + min(1., on) * .32); return sain(vec4f(embrumer(c, s.m), recul(s.ecran)));
}
