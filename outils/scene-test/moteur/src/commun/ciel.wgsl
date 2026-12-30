// Le fond d'un lieu à plusieurs heures : ciel, soleil, lune et étoiles. À mettre en tête des effets du jeu ; posé par chantier::ciel(s, "ciel"), tendu derrière tout, sans aucune forme.
struct S { @builtin(position) ecran: vec4f, @location(0) d: vec3f, @location(1) uv: vec2f, @location(2) c: vec4f, @location(3) x: vec4f }
var<private> numero: u32;
const COINS = array<vec2f, 6>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(1., 1.), vec2f(-1., -1.), vec2f(1., 1.), vec2f(-1., 1.));
fn vs_ciel(i: u32) -> S { let q = COINS[i]; let v = vec3f(q.x / V.proj[0].x, q.y / V.proj[1].y, -1.); return S(vec4f(q, 1., 1.), v * mat3x3f(V.vue[0].xyz, V.vue[1].xyz, V.vue[2].xyz), q, vec4f(0.), vec4f(0.)); }
fn fs_ciel(s: S) -> vec4f {
  let v = normalize(s.d); let nu = V.haut3.w; let jour = 1. - lisse(.3, 1., nu); let a = clamp(dot(v, V.astre.xyz), -1., 1.); let an = acos(a); var c = airDe(v, 0.);
  c = mix(c, vec3f(2.6, 2.1, 1.4), lisse(.052, .046, an) * jour);
  if (nu > .3) {
    let n = 1. - jour; let r = an / .075; let e = normalize(cross(V.astre.xyz, vec3f(0., 1., 0.))); let f = cross(e, V.astre.xyz); let q = vec2f(dot(v, e), dot(v, f)) / .075; let mers = lisse(.42, .72, bn(q * 2.6 + 3.)) * .75 + lisse(.5, .7, bn(q * 6. + 11.)) * .25;
    let l = vec3f(1.62, 1.52, 1.26) * (.94 - .2 * mers) * (.86 + .2 * (1. - r * r)); c += vec3f(.45, .52, .9) * exp(-max(an, 0.) * 7.) * .34 * n; c = mix(c, l, lisse(1.02, .96, r) * n);
    // chaque étoile garde sa case du ciel ; elle ne fait jamais moins d'un point de l'écran, sinon elle clignoterait
    let p = vec2f(atan2(v.z, v.x) * 46., v.y * 58.); let i = floor(p); let h = b1(i + 400.); let w = 58. / (V.ecran.y * V.proj[1].y) * 2.; let k = fract(p) - .5 - (vec2f(b1(i + 403.), b1(i + 407.)) - .5) * .7; let t = max(.05 + .06 * b1(i + 411.), w); let force = min(1., .008 / (w * w) + .35); c += mix(vec3f(1., .86, .7), vec3f(.75, .85, 1.), b1(i + 415.)) * step(.84, h) * lisse(t, 0., length(k)) * (.65 + .35 * sin(V.oeil.w * (1. + h * 3.) + h * 90.)) * lisse(.06, .35, v.y) * n * 1.7 * force * lisse(.95, 1.15, r);
  }
  // les étoiles restent nettes : le flou des lointains les effacerait
  return vec4f(c, 1. - lisse(.3, .8, nu));
}
// La lumière du moment sur un volume lointain, puis la brume, d'autant plus forte qu'il est loin
fn auLoin(c: vec3f, n: vec3f, voile: f32) -> vec3f { let l = airDe(n, 1.) * V.bas3.w + V.soleils[0].couleur.rgb * .3183 * max(dot(n, V.astre.xyz) * .8 + .2, 0.) + V.soleils[1].couleur.rgb * .3183 * max(dot(n, V.soleils[1].vers.xyz), 0.); return mix(c * l, V.brume.rgb, voile); }
fn vs_nuage(e: E) -> S { let a = V.oeil.w * .0012; let c = cos(a); let s = sin(a); let p = e.position; return S(V.vp * vec4f(p.x * c - p.z * s + V.oeil.x, p.y, p.x * s + p.z * c + V.oeil.z, 1.), vec3f(0.), e.uv, vec4f(e.couleur.x + a, e.couleur.yz, 0.), vec4f(0.)); }
fn fs_nuage(s: S) -> vec4f {
  let t = textureSample(carteT, carteS, s.uv); var n = t.rg * 2. - 1.; n.x *= s.c.y; let d = vec3f(cos(s.c.x), 0., sin(s.c.x)); let w = normalize(vec3f(-d.z, 0., d.x) * n.x + vec3f(0., 1., 0.) * n.y - d * .55); let l = dot(w, normalize(V.astre.xyz + vec3f(0., .25, 0.))); let dos = max(dot(d, V.astre.xyz), 0.); let nu = V.haut3.w; let so = V.moments[0].couleur.rgb + V.moments[1].couleur.rgb + V.moments[2].couleur.rgb;
  let clair = min(so / max(max(so.r, so.g), .01) * mix(1.08, .62, nu), vec3f(1.1)) * .8 + V.milieu3.rgb * mix(.2, .5, nu); let creux = mix(V.milieu3.rgb, V.haut3.rgb, .35) * mix(1., 1.25, nu) + vec3f(.05, .04, .08); var c = mix(creux, clair, lisse(-.35, .75, l + (t.b - .6) * .4 + dos * .25));
  let bord = V.bas3.rgb * .5 + clair * .5; let fin = lisse(.75, .2, t.a * t.b); c += bord * (fin * fin * dos * dos * .7 + pow(max(l, 0.), 3.) * .18); c = mix(mix(V.bas3.rgb, V.milieu3.rgb, .3), c, lisse(.02, .3, s.c.z + .06) * .65 + .35); return vec4f(c, t.a * .94);
}
fn vs_loin(e: E) -> S { let p = e.position + vec3f(V.oeil.x, 0., V.oeil.z) * .85; return S(V.vp * vec4f(p, 1.), vec3f(cos(e.couleur.x), 0., sin(e.couleur.x)), e.uv, vec4f(e.couleur, 0.), vec4f(e.s, e.a, 0., 0.)); }
fn vs_ville(e: E) -> S { return vs_loin(e); }
// Une ville : des façades de largeurs inégales, toits plats, pentus, ronds ou en terrasses ; fenêtres allumées avec les lampes. uv : en hauteurs de l'anneau
fn fs_ville(s: S) -> vec4f {
  let k = s.x.y; let x = s.uv.x * 3.6 + k * 31.7 + 200.; let y = s.uv.y; let w = fwidth(x); var i = floor(x); let jd = (b1(vec2f(i, 7. + k)) - .5) * .6; let jg = (b1(vec2f(i + 1., 7. + k)) - .5) * .6; var g = i + jd; var d = i + 1. + jg; if (x < g) { i -= 1.; d = g; g = i + (b1(vec2f(i, 7. + k)) - .5) * .6; } else if (x > d) { i += 1.; g = d; d = i + 1. + (b1(vec2f(i + 1., 7. + k)) - .5) * .6; }
  let l = d - g; let u = (x - g) / l; let r = b1(vec2f(i, 31. + k)); let genre = b1(vec2f(i, 47. + k)); let quartier = pow(max(sin(s.c.x * 3. + k * 2.), 0.), 2.); let ht = .26 + .24 * r + .26 * quartier * r; let q = abs(u - .5) * 2.; let un = l / 3.6; var toit = ht;
  if (genre < .28) { toit += (1. - q) * un * .42; } else if (genre < .45) { toit += sqrt(max(1. - q * q * 1.35, 0.)) * un * .34; } else if (genre < .65) { toit += un * (.10 * step(q, .62) + .12 * step(q, .3)); } else if (genre < .75) { toit += un * .9 * step(q, .05) + un * .05 * step(q, .9); } let wy = fwidth(y); let a = clamp((toit - y) / max(wy, .0005) + .5, 0., 1.);
  let cote = lisse(.70, .72, u); let mur = mix(vec3f(.86, .50, .38), mix(vec3f(.92, .76, .60), vec3f(.52, .50, .72), b1(vec2f(i, 71.))), .35 + .6 * b1(vec2f(i, 61. + k))); var c = mix(mur, mur * .74, cote); c = mix(c, vec3f(.62, .26, .24) + .2 * r, step(ht, y) * .7);
  let n = max(floor(l * 5.), 2.); let fu = fract(u * n); let fy = y * 17.; let fv = fract(fy); let num = vec2f(floor(u * n) + i * 9., floor(fy)); let fine = lisse(.55, .2, max(w / l * n, wy * 17.)); let fen = step(abs(fu - .5), .24) * step(abs(fv - .5), .26) * step(y, ht - .025); c *= 1. - .35 * fen * fine; let allume = step(.5, b1(num + 17.)) * mix(.125, fen, fine);
  let voile = clamp(.16 + .2 * k + .4 * lisse(.35, .0, y), 0., .9); c = auLoin(c, normalize(-s.d + vec3f(0., .25, 0.)), voile); c += vec3f(1.9, 1.15, .5) * allume * V.milieu3.w * mix(.35, 1., V.haut3.w) * (.8 - .2 * k); return vec4f(c, a);
}
fn vs_collines(e: E) -> S { return vs_loin(e); }
// Des collines boisées qui se fondent dans la brume, ou des montagnes au-dessus : crêtes de plus en plus déchirées
fn fs_collines(s: S) -> vec4f {
  let k = s.x.y; let a = s.c.x; let p = vec2f(cos(a), sin(a)) * (3. + k * 1.3) + 20. + k * 17.; let e = .012; let h = (.34 + .52 * bf(p) + .05 * bn(p * 14.) + .018 * bn(p * 60.)) * .86; let t = vec2f(-sin(a), cos(a)) * e; let pente = (bf(p + t) - bf(p - t)) / e; let y = s.uv.y; let g = h - y; let al = clamp(g / max(fwidth(g), .0005) + .5, 0., 1.);
  let q = vec2f(a * (24. + 6. * k), y * 11.); let bosse = bn(q) * .6 + bn(q * 2.3 + 5.) * .4; let n = normalize(-s.d * .8 + vec3f(-sin(a), 0., cos(a)) * (-pente * .16 + (bosse - .5) * .9) + vec3f(0., .75, 0.)); let c = mix(vec3f(.10, .27, .12), vec3f(.34, .44, .16), lisse(.3, .75, bosse + g * .5)); return vec4f(auLoin(c, n, clamp(.18 + .2 * k + .45 * lisse(.4, 0., y), 0., .92)), al);
}
fn vs_montagnes(e: E) -> S { return vs_loin(e); }
// Des montagnes : arêtes vives éclairées d'un côté, neige aux sommets, brume au pied. Le rang le plus loin est le plus haut
fn crete(x: f32, k: f32) -> f32 { var r = 0.; var a = .6; var f = 1.; for (var i = 0; i < 4; i++) { let b = 1. - abs(1.7 * bn(vec2f(x * f + k * 7.3 + 60., k * 3.1 + f32(i) + 30.)) - 1.); r += a * b * b; a *= .45; f *= 2.15; } return r; }
fn fs_montagnes(s: S) -> vec4f {
  let k = s.x.y; let a = s.c.x; let f = 3.4 + k * 1.5; let x = a * f; let y = s.uv.y; let t = .2 + .62 * crete(x, k); let z = t - y; let al = clamp(z / max(fwidth(z), .0005) + .5, 0., 1.);
  // les arêtes descendent en biais : la pente se lit d'autant plus loin sur la crête qu'on est bas
  let e = .035; let q = x + z * 1.5; let pente = (crete(q + e, k) - crete(q - e, k)) / (2. * e); let r = bn(vec2f(x * 9. + z * 20., z * 26. + k * 5.)) - .5; let d = vec3f(cos(a), 0., sin(a)); let n = normalize(-d * .55 + vec3f(-sin(a), 0., cos(a)) * (-pente * .8 + r * .5) + vec3f(0., .55, 0.));
  let neige = lisse(.30, .08, z + r * .12) * lisse(.42, .68, t); let c = mix(mix(vec3f(.20, .25, .42), vec3f(.30, .33, .46), r + .5), vec3f(.86, .88, .98), neige * .9); return vec4f(auLoin(c, n, clamp(.34 + .13 * k + .5 * lisse(.45, 0., y), 0., .94)), al);
}
