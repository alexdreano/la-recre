// Sous l'océan : eau tout autour, dôme de verre, poissons, méduses, bulles, sable et récif où la lumière danse. Traduits de games/paf/decor-ocean.js, à garder pareils.
const RECOIT = false; const OMBRE_CUITE = false; const VERNIS = false; const VELOURS = false;
fn dehors(v: vec3f) -> vec3f {
  let y = v.y; let t = V.oeil.w; var c = mix(vec3f(.1, .5, .78), vec3f(.08, .36, .72), lisse(-.02, .2, y)); c = mix(c, vec3f(.14, .62, .9), lisse(.16, .55, y)); c = mix(c, vec3f(.55, .95, 1.), lisse(.45, 1., y)); if (y > .18) { c += vec3f(.7, 1., 1.) * cau(v.xz / (max(y, .001) + .12) * 2.2) * lisse(.18, .7, y) * .55; } let a = max(dot(v, V.astre.xyz), 0.); c += vec3f(.7, .95, .9) * (pow(a, 5.) * .3 + pow(a, 30.) * .5);
  let az = atan2(v.x, -v.z); let r = pow(bn(vec2f(az * 7. + t * .05, t * .12)), 2.) * .7 + pow(bn(vec2f(az * 17. - t * .07, 2.)), 3.) * .6; c += vec3f(.4, .8, .85) * r * lisse(.02, .3, y) * lisse(.8, .3, y) * .4;
  if (y < .22) { for (var i = 0; i < 3; i++) { let o = f32(i); let h = (.15 - o * .035) * (.25 + 1.2 * bf(vec2f(az * (2.8 + o * 1.9) + o * 8., o * 5. + 1.))) - .01; c = mix(c, mix(vec3f(.12, .5, .8), vec3f(.09, .34, .62), o * .5), lisse(h + .006, h - .006, y) * .8); } } return c;
}
fn vs_ciel(e: E) -> S { var s = sortie(poser(e.position), vec4f(1.), vec2f(0.)); s.m = e.position; s.ecran.z = s.ecran.w; return s; }
fn fs_ciel(s: S) -> vec4f { return vec4f(dehors(normalize(s.m)), 1.); }
/* dôme : un demi-œuf de 18,5 m de rayon, 13,2 m de haut, centré en z = -1,5 ; sa normale s'en déduit */
fn vs_dome(e: E) -> S { return sortie(poser(e.position), vec4f(1.), vec2f(0.)); }
fn fs_dome(s: S) -> vec4f { let m = s.m; let v = normalize(m - V.oeil.xyz); let n = normalize(vec3f(m.x / 342.25, m.y / 174.24, (m.z + 1.5) / 342.25)); let f = pow(max(1. - abs(dot(v, n)), 0.), 3.); let a = atan2(m.x, m.z); let e = lisse(.7, .98, sin(a * 5. + m.y * .35)) * .12; return vec4f(mix(vec3f(.6, .95, 1.), vec3f(1., .8, .95), .5 + .5 * sin(m.y * .6 + a * 3.)), (.02 + f * .14 + e + .05 * cau(vec2f(a * 6., m.y * .5))) * lisse(9., 2., m.z)); }
fn vs_rayon(e: E) -> S { var s = sortie(poser(e.position), vec4f(1.), e.uv); s.r = e.a; return s; }
fn fs_rayon(s: S) -> vec4f { let a = lisse(1., .3, s.q.x) * lisse(0., .5, s.q.y) * lisse(1., .5, s.q.y); return vec4f(V.haut.rgb * a * (.1 + .07 * sin(V.oeil.w * .5 + s.r)), 1.); }
fn vs_bulle(e: E, i: u32) -> S { return flotter(e.position, e.couleur, e.s, i); }
fn fs_bulle(s: S) -> vec4f { let p = s.q - .5; let l = length(p); let a = lisse(.5, .46, l) * (.16 + .84 * lisse(.3, .47, l)) + lisse(.12, .05, length(p - vec2f(-.15, -.17))) * .9; return vec4f(s.c.rgb * max(1., s.c.a), min(1., s.c.a) * a); }
// la normale, pliée dans deux nombres par lieux.js
fn depliee(u: vec2f) -> vec3f { var n = vec3f(u, 1. - abs(u.x) - abs(u.y)); if (n.z < 0.) { n = vec3f((1. - abs(n.yx)) * select(vec2f(-1.), vec2f(1.), n.xy >= vec2f(0.)), n.z); } return normalize(n); }
/* méduses : la cloche bat, les bras ondulent. c.a : hauteur ; r et q : la normale */
fn vs_meduse(e: E) -> S {
  var p = e.position; let ph = objets[numero].place[3].x; let t = V.oeil.w; if (p.y >= -.02) { let k = 1. + sin(t * 1.7 + ph) * .1 * (1. - p.y); p = vec3f(p.x * k, p.y, p.z * k); } else { p += vec3f(sin(t * 1.4 + p.y * 3. + ph) * .13, 0., cos(t * 1.2 + p.y * 2.6 + ph) * .11) * -p.y; }
  let n = normalize((objets[numero].normale * vec4f(depliee(e.uv), 0.)).xyz); var s = sortie(poser(p), vec4f(e.couleur, p.y), n.xy); s.r = n.z; return s;
}
fn fs_meduse(s: S) -> vec4f { let f = pow(max(1. - abs(dot(normalize(vec3f(s.q, s.r)), normalize(V.oeil.xyz - s.m))), 0.), 1.6); let y = s.c.a; return vec4f(s.c.rgb * (.75 + f * .7) + f * .25, select(.34 + f * .6, .5 * lisse(-2.6, -.4, y), y < -.02)); }
/* poissons : `s` est le rang dans le banc. reglages : départ, distance, hauteur, numéro du banc ; sens ; taille */
fn vs_poisson(e: E) -> S {
  let b = M.reglages[0]; let sens = M.reglages[1].x; let t = V.oeil.w; let h = aux(vec2f(e.s * 3. + 11., b.w * 17. + 5.)); let f = aux(vec2f(e.s * 5. + 90., b.w * 13. + 40.)).x * 6.; let w = t * .07 + b.w * 1.6;
  let a = b.x + sens * sin(w) * .75 + (h.x - .5) * .48 + sin(t * .5 + f) * .02; let r = b.y + (h.y - .5) * 3.6 + sin(t * .4 + f * 2.) * .35; let v = select(-1., 1., sens * cos(w) >= 0.); let y = atan2(-sin(a) * v, cos(a) * v) + (1. - min(1., abs(cos(w)) * 5.)) * 1.3; let c = cos(y); let q = sin(y);
  var p = e.position; p.x += sin(t * 9. + e.s * 1.7 + p.z * 4.) * .09 * (.5 - p.z) * (.5 - p.z); p *= M.reglages[1].y * (.78 + .44 * h.w); let n = depliee(e.uv); let m = vec3f(cos(a) * r, b.z + (h.z - .5) * 2.6 + sin(t * .7 + f) * .25 + sin(a * 3. + b.w) * .8, -1.5 + sin(a) * r) + vec3f(c * p.x + q * p.z, p.y, c * p.z - q * p.x);
  var s = sortie(m, vec4f(e.couleur, c * n.x + q * n.z), vec2f(n.y, c * n.z - q * n.x)); return s;
}
fn fs_poisson(s: S) -> vec4f { let v = normalize(V.oeil.xyz - s.m); var n = normalize(vec3f(s.c.a, s.q)); if (dot(n, v) < 0.) { n = -n; } var c = eclairer(Surface(s.c.rgb, n, v, .4, 0., 0.), s.m, n); let f = 1. - max(dot(v, n), 0.); c += mix(V.sol.rgb, V.haut.rgb, .35) * (.35 + .65 * max(n.y, 0.)) * f * f * f * .55 * (s.c.rgb * .7 + .3); return vec4f(embrumer(c, s.m), recul(s.ecran)); }
/* sable et récif : lumière cuite (sa racine, dans la couleur), dessin calculé */
fn vs_sable(e: E) -> S { return sortie(poser(e.position), vec4f(e.couleur, 1.), vec2f(0.)); }
fn fs_sable(s: S) -> vec4f { let p = s.m.xz; let r = sin(s.m.x * 3.1 + s.m.z * 1.7 + 4. * bf(p * .35)); return vec4f(s.c.rgb * s.c.rgb * (.88 + .09 * r + .2 * (bf(p * .7) - .5)) * (.8 + .75 * cau(p * .5)), recul(s.ecran)); }
fn vs_recif(e: E) -> S { return vs_sable(e); }
fn fs_recif(s: S) -> vec4f { return vec4f(s.c.rgb * s.c.rgb * (.86 + .5 * cau(s.m.xz * .6 + s.m.y * .3)), recul(s.ecran)); }
