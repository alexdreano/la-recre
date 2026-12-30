// Ce qui n'est qu'à Zou dans le ciel et dans l'air. Le reste vient de moteur/src/commun/ciel.wgsl.
fn vs_voute(i: u32) -> S { return vs_ciel(i); }
// le ciel commun, sous un voile de hauts nuages
fn fs_voute(s: S) -> vec4f { var c = fs_ciel(s); let v = normalize(s.d); let nu = V.haut3.w; let so = V.soleils[0].couleur.rgb; let s1 = so / max(max(so.r, so.g), max(so.b, .01)); if (v.y > .04) { let p = v.xz / (v.y + .2) * vec2f(.8, 1.5) + V.oeil.w * .004; let f = bf(p + bf(p * .8 + 50.) * .7 + 60.); let m = max(dot(v, V.astre.xyz), 0.); c = vec4f(mix(c.rgb, mix(V.milieu3.rgb, mix(s1, vec3f(1.), .6), .7 + .3 * pow(m, 4.)), lisse(.5, .84, f) * lisse(.04, .25, v.y) * mix(.5, .18, nu)), c.a); } return c; }
fn vs_cotes(e: E) -> S { return vs_loin(e); }
// La côte au loin : des collines derrière la maison et le village, des îles éparses au large. reglages[0] : (hauteur, large)
fn fs_cotes(s: S) -> vec4f {
  let k = s.x.y; let a = s.c.x; let r = M.reglages[0]; let p = vec2f(cos(a), sin(a)) * (3.4 + k * 1.7) + 40. + k * 17.; let e = .012; let t = vec2f(-sin(a), cos(a)) * e; let q0 = bf(p); let ile = mix(1., lisse(.46, .62, q0), r.y); let h = (.16 + (.72 * q0 + .06 * bn(p * 14.) + .02 * bn(p * 60.)) * ile) * r.x - .17 * r.y; let pente = (bf(p + t) - bf(p - t)) / e; let y = s.uv.y; let g = h - y; let al = clamp(g / max(fwidth(g), .0005) + .5, 0., 1.);
  let q = vec2f(a * (24. + 6. * k), y * 11.) + 90.; let bosse = bn(q) * .6 + bn(q * 2.3 + 5.) * .4; let n = normalize(-s.d * .8 + vec3f(-sin(a), 0., cos(a)) * (-pente * .16 + (bosse - .5) * .7) + vec3f(0., .75, 0.)); let c = mix(vec3f(.12, .30, .16), vec3f(.40, .50, .22), lisse(.3, .75, bosse + g * .5)); return vec4f(auLoin(c, n, clamp(.42 + .14 * k + .4 * lisse(.35, 0., y), 0., .95)), al);
}
// Les bancs de nuages de chaque côté : des nappes tournées vers l'œil, éclairées comme des volumes. couleur : (dessin, sens, hasard) ; s : largeur
fn vs_nuee(e: E) -> S {
  let c = e.position; let o = V.oeil.xyz; let f = normalize(vec3f(o.x - c.x, 0., o.z - c.z) + vec3f(.0001, 0., 0.)); let d = vec3f(f.z, 0., -f.x); let ha = e.s * .5; let p = c + d * e.uv.x * e.s * .5 + vec3f(0., (e.uv.y - .32) * ha + sin(V.oeil.w * .25 + e.couleur.z * 20.) * .4, 0.); let D = length(p - o); let k = e.couleur.x;
  return S(V.vp * vec4f(p, 1.), f, vec2f((k - 2. * floor(k * .5) + .5 + e.uv.x * .5 * e.couleur.y) * .5, 1. - (floor(k * .5) + e.uv.y) * .5), vec4f(p, D), vec4f(e.couleur.y, e.a * lisse(14., 40., D) * lisse(420., 300., D), d.x, d.z));
}
fn fs_nuee(s: S) -> vec4f {
  let t = textureSample(carteT, carteS, s.uv); var n = t.rg * 2. - 1.; n.x *= s.x.x; let w = normalize(vec3f(s.x.z, 0., s.x.w) * n.x + vec3f(0., 1., 0.) * n.y + s.d * .55); let l = dot(w, normalize(V.astre.xyz + vec3f(0., .3, 0.))); let dos = max(dot(-s.d, V.astre.xyz), 0.); let nu = V.haut3.w; let so = V.soleils[0].couleur.rgb;
  let clair = min(so / max(max(so.r, so.g), .01) * mix(1.12, .66, nu), vec3f(1.15)) * .82 + V.milieu3.rgb * mix(.2, .5, nu); let creux = mix(V.milieu3.rgb, V.haut3.rgb, .3) * mix(.95, 1.25, nu) + vec3f(.06, .05, .08); var c = mix(creux, clair, lisse(-.4, .7, l + (t.b - .6) * .45 + dos * .2)); let fin = lisse(.75, .2, t.a * t.b); c += (V.bas3.rgb * .5 + clair * .5) * fin * fin * dos * dos * .8; let z = lisse(V.brume.w, V.divers.x, s.c.w); return vec4f(mix(c, V.brume.rgb, z * .8), t.a * .96 * s.x.y * lisse(-16.2, -11., s.c.y));
}
// Le jour qui entre par les fenêtres. position : le bord de la fenêtre ; couleur : (part du chemin, part du côté). reglages[0].x : où est la pièce ; .y : sa force
fn vs_rai(e: E) -> S { let p = e.position + vec3f(0., 0., M.reglages[0].x) - V.soleils[0].vers.xyz * e.couleur.x * 30.; return S(V.vp * vec4f(p, 1.), p, e.couleur.xy, vec4f(0.), vec4f(0.)); }
fn fs_rai(s: S) -> vec4f { let e = lisse(0., .22, s.uv.y) * lisse(1., .78, s.uv.y); let l = length(s.d - V.oeil.xyz); let so = V.soleils[0].couleur.rgb; let a = e * pow(max(1. - s.uv.x, 0.), 1.3) * lisse(0., .06, s.uv.x) * (.5 + 1. * bn(vec2f(s.d.x + s.d.y, s.d.z * 1.4) * .35 + V.oeil.w * .12 + 400.)) * lisse(1., 7., l) * .062 * mix(1., .55, V.haut3.w); return vec4f(so * .25 * a, 1.); }
// Une colonne d'air : rubans qui s'enroulent, voile clair, grains qui montent. position : (angle, rayon, hauteur) ; couleur : (genre, côté, phase) ; s : taille. reglages : (place, rayon), (hauteur, penche x et z, prise), (couleur claire, grosseur des grains), (couleur, vide)
fn vs_courant(e: E) -> S {
  let r = M.reglages; let T = V.oeil.w; let g = e.couleur.x; var t = e.position.z; var an = e.position.x; let ra = e.position.y; var q = vec2f(0.); if (g > 1.5) { t = fract(t + T * (.16 + .1 * e.s)); } an += select(T * .55, 0., g > .5 && g < 1.5); let ev = .72 + .34 * t * t + .12 * (1. - t) * (1. - t);
  var p = vec3f(cos(an) * ra * r[0].w * ev + r[1].y * t, t * r[1].x, sin(an) * ra * r[0].w * ev + r[1].z * t); var f = 1.; if (g < .5) { let w = (.13 + .2 * e.s) * (.7 + r[0].w * .12) * (1. + r[1].w * .6) * sin(t * 3.1416); p += vec3f(cos(an) * .5, 1.6, sin(an) * .5) * e.couleur.y * w; } let m = p + r[0].xyz;
  if (g > .5 && g < 1.5) { f = abs(dot(vec3f(cos(an), 0., sin(an)), normalize(V.oeil.xyz - m))); } var c = V.vue * vec4f(m, 1.); if (g > 1.5) { q = vec2f((g - 2.) * 20. - 1., e.couleur.y); c = vec4f(c.xy + q * .09 * e.s * r[2].w * (1. + .5 * sin(T * 3. + an)), c.zw); }
  let o = V.proj * c; return S(vec4f(o.xy, o.w * .5 + o.z * .5, o.w), m, q, vec4f(g, e.couleur.y, e.couleur.z, e.s), vec4f(t, f, 0., 0.));
}
fn fs_courant(s: S) -> vec4f {
  let r = M.reglages; let T = V.oeil.w; let h = s.x.x; let g = s.c.x; let bout = lisse(0., .1, h) * lisse(1., .62, h); let D = length(s.d - V.oeil.xyz); let pres = lisse(2.5, 10., D) * lisse(300., 200., D); var a = 0.; var c = r[2].rgb;
  if (g < .5) { let d = fract(h * 1.5 - T * (.42 + .2 * s.c.w) - s.c.z); a = (.12 + .8 * lisse(0., .75, d) * lisse(1., .93, d)) * (1. - pow(abs(s.c.y), 2.)); c = mix(r[3].rgb, c, lisse(.35, .95, d)); a *= .85; }
  else if (g < 1.5) { a = (.03 + .17 * pow(max(1. - s.x.y, 0.), 1.6)) * (.6 + .8 * bn(vec2f(s.d.x + s.d.z, s.d.y * .5 - T * 3.) * .8 + 4000.)); c = mix(r[3].rgb, c, .35); a = (a + r[1].w * .08) * lisse(.02, .5, s.x.y); }
  else { let l = length(s.uv); a = select(lisse(1., .1, l) * .9, lisse(1., .86, l) * (.16 + .8 * lisse(.62, .95, l) + lisse(.3, .1, length(s.uv - vec2f(-.35, .4)))), r[2].w > 2.); }
  return vec4f(c * mix(1.12, .9, V.haut3.w), clamp(a * bout * pres, 0., 1.));
}
// L'ombre juste dessous dit la hauteur. reglages : (place, force), (demi-tailles, sinus et cosinus du cap)
fn vs_tache(e: E) -> S { let r = M.reglages; let q = vec2f(e.uv.x * r[1].x, e.uv.y * r[1].y); let p = r[0].xyz + vec3f(q.x * r[1].w - q.y * r[1].z, 0., q.x * r[1].z + q.y * r[1].w); return S(V.vp * vec4f(p, 1.), vec3f(0.), e.uv, vec4f(0.), vec4f(0.)); }
fn fs_tache(s: S) -> vec4f { return vec4f(V.rebond.rgb * .1, M.reglages[0].w * lisse(1., .2, length(s.uv))); }
// Deux fils blancs au bout des ailes. a : leur force
fn vs_fil(e: E) -> S { return S(V.vp * vec4f(e.position, 1.), e.position, e.uv, vec4f(0.), vec4f(e.a, 0., 0., 0.)); }
fn fs_fil(s: S) -> vec4f { return vec4f(ciel_blanc(), s.x.x * max(1. - s.uv.y * s.uv.y, 0.) * lisse(2., 7., length(s.d - V.oeil.xyz))); }
fn ciel_blanc() -> vec3f { let so = V.soleils[0].couleur.rgb; return mix(so / max(max(so.r, so.g), .01), vec3f(1.), .5) * mix(1., .8, V.haut3.w); }
// Tout ce qui vole. uv : taille en mètres, tour ; s : forme (0 papier, 1 goutte, 2 halo) ; à partir de 10, ce qui suit la caméra : 10 poussière dorée, 20 trait de vitesse, 30 rafale des bords. reglages : (poussière, traits, bord, rafales), (cap de la vue)
fn vs_eclats(e: E, i: u32) -> S {
  let q = COINS[i]; var p = e.position; let T = V.oeil.w; let g = e.uv.x; let h = e.uv.y; let r = M.reglages; var al = e.a; let o = V.oeil.xyz;
  if (e.s > 9.) {
    var B = vec3f(28., 18., 34.); var c = o + vec3f(0., 0., -15.); var bouge = vec3f(sin(T * .2 + g * 6.) * 2., -T * (.12 + h * .2), T * .3); if (e.s > 29.) { let k = select(1., -1., p.x < .5); let f = fract(T * (.32 + g * .2) + h); let zz = 90. * fract(p.z - (o.z - 8.) / 90.); let x = r[0].z + 17. - f * 17. - q.x * 2.4; let m = vec3f(k * x, -13. + p.y * 42. + sin(x * .35 + h * 9.) * 1.2 + q.y * (.05 + .09 * g), o.z + 8. - zz - (17. - x + r[0].z) * .35); let pr = lisse(r[0].z - 22., r[0].z + 2., o.x * k); return S(V.vp * vec4f(m, 1.), vec3f(0.), q, vec4f(ciel_blanc(), sin(f * 3.1416) * lisse(82., 50., zz) * r[0].w * (.1 + .85 * pr)), vec4f(4., 0., 0., 0.)); }
    if (e.s > 19.) { B = vec3f(46., 30., 60.); c = o + vec3f(0., 0., -28.); bouge = vec3f(0., 0., T * 7.); } let w = p * B + bouge - c; p = w - B * floor(w / B) - B * .5 + c;
    if (e.s > 19.) { p += r[1].xyz * q.x * (1.6 + g * 2.6); let v = V.vue * vec4f(p, 1.); let m = V.proj * vec4f(v.x, v.y + q.y * (.018 + .02 * h), v.zw); return S(vec4f(m.xy, m.w * .5 + m.z * .5, m.w), vec3f(0.), q, vec4f(ciel_blanc(), lisse(34., 18., -v.z) * lisse(2., 8., -v.z) * r[0].y), vec4f(4., 0., 0., 0.)); }
    let v = V.vue * vec4f(p, 1.); let k = sin(T * 1.3 + g * 40.); al = lisse(17., 9., -v.z) * lisse(.8, 2.5, -v.z) * (.35 + .65 * k * k) * r[0].x * .8; let m = V.proj * vec4f(v.xy + q * (.022 + .04 * h), v.zw); let so = V.soleils[0].couleur.rgb; return S(vec4f(m.xy, m.w * .5 + m.z * .5, m.w), vec3f(0.), q, vec4f(mix(so / max(max(so.r, so.g), .01), vec3f(1.), .3), al), vec4f(2., 0., 0., 0.));
  }
  let c = V.vue * vec4f(p, 1.); let m = V.proj * vec4f(c.xy + q * g * .5, c.zw); return S(vec4f(m.xy, m.w * .5 + m.z * .5, m.w), vec3f(0.), q, vec4f(e.couleur, al * lisse(1., 2.4, -c.z)), vec4f(e.s, h, 0., 0.));
}
fn fs_eclats(s: S) -> vec4f {
  let f = s.x.x; let jour = min(airDe(vec3f(0., 1., 0.), 1.) * V.bas3.w + V.soleils[0].couleur.rgb * .2 + V.rebond.rgb * .6, vec3f(1.05)); var k = 0.; var c = s.c.rgb;
  if (f < .5) { let a = s.x.y; let ca = cos(a); let sa = sin(a); var q = vec2f(ca * s.uv.x + sa * s.uv.y, -sa * s.uv.x + ca * s.uv.y); let p = abs(cos(a * 1.7)); q.y /= .25 + .75 * p; let d = max(-q.y - .42, max(dot(q, vec2f(.88, .47)), dot(q, vec2f(-.88, .47))) - .42); k = lisse(.04, -.04, d); c *= jour * (.75 + .5 * p); }
  else if (f < 1.5) { let r = length(s.uv); k = lisse(1., .8, r) * .85; c = c * (jour * .6 + .35) + V.soleils[0].couleur.rgb * .5 * lisse(.35, .1, length(s.uv * .5 - vec2f(-.12, .18))); }
  else if (f < 2.5) { k = lisse(1., 0., length(s.uv)); c *= 1.3; } else { k = (1. - s.uv.x * s.uv.x) * (1. - s.uv.y * s.uv.y); }
  return vec4f(c, clamp(s.c.a * k, 0., 1.));
}
