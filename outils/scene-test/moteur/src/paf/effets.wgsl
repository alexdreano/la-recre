// Ciel, mer, halos, particules et repères de Paf. rendu.rs choisit les fonctions `vs_…` et `fs_…` selon la matière. Traduits de games/paf, à garder pareils.
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f, @location(1) c: vec4f, @location(2) q: vec2f, @location(3) r: f32 }
const COINS = array<vec2f, 6>(vec2f(0., 0.), vec2f(1., 0.), vec2f(1., 1.), vec2f(0., 0.), vec2f(1., 1.), vec2f(0., 1.));
fn sortie(m: vec3f, c: vec4f, q: vec2f) -> S { return S(V.vp * vec4f(m, 1.), m, c, q, 0.); }
var<private> numero: u32; // l'objet en cours, posé par l'entrée du programme
fn poser(p: vec3f) -> vec3f { return (objets[numero].place * vec4f(p, 1.)).xyz; }
// un point de `t` pixels, dessiné comme un carré ; q compte de haut en bas, comme gl_PointCoord
fn carre(m: vec3f, taille: f32, facteur: f32, i: u32, c: vec4f, r: f32) -> S { let k = COINS[i]; let v = (V.vue * vec4f(m, 1.)).z; var e = V.vp * vec4f(m, 1.); let t = taille * facteur * V.ecran.y * .5 / -v; e += vec4f((k - .5) * vec2f(2., -2.) * t / V.ecran.xy * e.w, 0., 0.); return S(e, m, c, k, r); }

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
/* halos : une image tournée vers la caméra, ou des points */
fn vs_halo(i: u32) -> S { let k = COINS[i]; let t = vec2f(length(objets[numero].place[0].xyz), length(objets[numero].place[1].xyz)); let c = objets[numero].place[3].xyz; let d = (k - .5) * t; let x = vec3f(V.vue[0].x, V.vue[1].x, V.vue[2].x); let y = vec3f(V.vue[0].y, V.vue[1].y, V.vue[2].y); return sortie(c + x * d.x + y * d.y, vec4f(1.), k); }
fn fs_halo(s: S) -> vec4f { return M.couleur * textureSample(carteT, carteS, s.q); }
fn vs_halos(e: E, i: u32) -> S { var s = carre(poser(e.position), M.lueur.w, 1., i, vec4f(1.), 0.); s.q.y = 1. - s.q.y; return s; }
fn fs_halos(s: S) -> vec4f { return fs_halo(s); }
/* pétales et pollen : reglages = origine, étendue, vitesse, (taille, ondulation, lueur, opacité) */
fn reg(i: i32) -> f32 { return M.reglages[i / 4][i % 4]; }
fn flotter(e: vec3f, couleur: vec3f, g: f32, i: u32) -> S {
  let o = vec3f(reg(0), reg(1), reg(2)); let d = vec3f(reg(3), reg(4), reg(5)); let v = vec3f(reg(6), reg(7), reg(8)); let k = vec4f(reg(9), reg(10), reg(11), reg(12)); let t = V.oeil.w; let w = e + v * t * (.6 + g * .8); var q = o + w - d * floor(w / d); q.x += sin(t * (.5 + g) + g * 40.) * k.y; q.z += cos(t * (.4 + g * .7) + g * 70.) * k.y;
  let z = -(V.vue * vec4f(q, 1.)).z; let b = (q - o) / d; let f = lisse(0., .08, b.y) * lisse(1., .9, b.y); var lu = 1.; if (k.z > 0.) { let c = .5 + .5 * sin(t * (1. + g * 2.) + g * 90.); lu = (.35 + .65 * c * c) * (1. + k.z); } return carre(q, k.x * (.55 + g * .9), V.proj[1].y, i, vec4f(couleur, f * k.w * lisse(1.5, 4., z) * lu), t * (1. + g * 2.) + g * 50.);
}
fn vs_petale(e: E, i: u32) -> S { return flotter(e.position, e.couleur, e.s, i); }
fn fs_petale(s: S) -> vec4f { let q = .35 + .65 * abs(sin(s.r * .7)); let a = s.r; var p = s.q - .5; p = vec2f(cos(a) * p.x + sin(a) * p.y, -sin(a) * p.x + cos(a) * p.y); p.y /= q; let e = length(vec2f(p.x, p.y * 1.7)) + .08 * p.x; return vec4f(s.c.rgb * (.8 + .4 * q) * max(1., s.c.a), min(1., s.c.a) * lisse(.46, .40, e)); }
fn vs_pollen(e: E, i: u32) -> S { return flotter(e.position, e.couleur, e.s, i); }
fn fs_pollen(s: S) -> vec4f { return vec4f(s.c.rgb * max(1., s.c.a), min(1., s.c.a) * lisse(.5, .08, length(s.q - .5))); }
fn vs_grains(e: E, i: u32) -> S { return carre(poser(e.position), .05 + .1 * (1. - e.a), V.proj[1].y, i, vec4f(e.a), 0.); }
fn fs_grains(s: S) -> vec4f { return vec4f(M.reglages[0].xyz, lisse(.5, .1, length(s.q - .5)) * min(1., s.c.x * 1.4) * .75); }
/* onde sur la vitre, ombre ronde sous la balle, repère, sillage */
fn vs_onde(e: E) -> S { return sortie(poser(e.position), vec4f(1.), e.uv - .5); }
fn fs_onde(s: S) -> vec4f { let k = M.reglages[0].x; let c = M.reglages[0].yzw; let r = length(s.q) * 2.; var a = 0.; for (var i = 0; i < 3; i++) { let q = k * 1.15 - f32(i) * .2; if (q > 0.) { a += lisse(.07, 0., abs(r - q)) * (1. - f32(i) * .3); } } a += lisse(.5, 0., r) * pow(max(1. - k, 0.), 3.) * .8; a *= (1. - k) * (1. - k) * lisse(1., .85, r); return vec4f(c * a * select(1.1, .55, M.reglages[1].x > .5), 1.); }
fn vs_ombre_balle(e: E) -> S { return sortie(poser(e.position), vec4f(1.), (e.uv - .5) * 2.); }
fn fs_ombre_balle(s: S) -> vec4f { return vec4f(.03, .02, .12, M.reglages[0].x * lisse(1., .35, length(s.q))); }
fn vs_repere(e: E) -> S { return vs_ombre_balle(e); }
fn fs_repere(s: S) -> vec4f { let k = M.reglages[0].x; let ok = M.reglages[0].y; let r = length(s.q) * 1.7; let w = fwidth(r) * 1.2; var a = lisse(.045 + w, .045 - w * .5, abs(r - .46)) * .95; a = max(a, lisse(.028 + w, .028 - w * .5, abs(r - .5 - k * 1.1)) * (1. - k * .55)); a += lisse(.46, .1, r) * (.12 + ok * .3); return vec4f(mix(vec3f(1.), vec3f(.9, 1., .25), ok) * (1. + ok * .5), min(a, 1.) * .92); }
// un sommet sur deux est d'un côté du ruban : ses bords s'effacent
fn vs_sillage(e: E, i: u32) -> S { return sortie(poser(e.position), vec4f(e.a), vec2f(f32(i & 1u) * 2. - 1., 0.)); }
fn fs_sillage(s: S) -> vec4f { let o = s.c.x; let k = M.reglages[0]; return vec4f(mix(k.rgb, vec3f(1., 1., .82), o * o * (.6 - .4 * k.w)) * (1. + k.w * .7), o * o * (.42 + .40 * k.w) * 1.5 * (1. - s.q.x * s.q.x) * lisse(1., .8, o)); }
