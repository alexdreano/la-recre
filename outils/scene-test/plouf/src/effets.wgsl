// Ce qui n'est qu'à Plouf dans le ciel et dans l'air. Le reste vient de moteur/src/commun/ciel.wgsl.
fn vs_voute(i: u32) -> S { return vs_ciel(i); }
// le ciel commun, un voile de hauts nuages, et l'aurore. reglages[0] : aurore, pluie, éclair
fn fs_voute(s: S) -> vec4f {
  var c = fs_ciel(s); let v = normalize(s.d); let nu = V.haut3.w; let t = V.oeil.w; let r = M.reglages[0]; let so = V.soleils[0].couleur.rgb; let s1 = so / max(max(so.r, so.g), max(so.b, .01));
  if (v.y > .04) { let p = v.xz / (v.y + .2) * vec2f(.7, 1.7) + t * .005; let f = bf(p + bf(p * .8 + 50.) * .7 + 60.); c = vec4f(mix(c.rgb, mix(V.milieu3.rgb, mix(s1, vec3f(1.), .6), .6), lisse(.52, .86, f) * lisse(.04, .25, v.y) * mix(.42, .16, nu)), c.a); }
  if (r.x > .01) { let az = atan2(v.x, -v.z); var k = vec3f(0.); for (var i = 0; i < 3; i++) { let o = f32(i); let b = .10 + o * .10 + .07 * sin(az * 2.6 + t * .11 + o * 2.) + .04 * sin(az * 6. - t * .17 + o); let q = v.y - b; k += mix(vec3f(.1, .95, .7), vec3f(1., .35, .9), clamp(q * 4. + o * .25, 0., 1.)) * lisse(0., .02, q) * exp(-max(q, 0.) * (9. - o * 1.5)) * (.45 + .55 * bn(vec2f(az * 26. + o * 9. + 100., t * .3))); } c = vec4f(c.rgb + k * .7 * r.x, c.a); }
  return vec4f(c.rgb * (1. + r.z * .9) + r.z * .12, c.a);
}
// Tout ce qui vole : une seule réserve par sorte de vie. uv : taille en mètres, tour ; s : forme (0 bouffée, 1 étoile, 2 pétale, 3 étincelle, 4 goutte, 5 halo doux) ; à partir de 10, ce que le vent promène autour de la caméra : 10 pétale, 20 luciole, 30 pluie
fn vs_eclats(e: E, i: u32) -> S {
  let q = COINS[i]; var p = e.position; var t = e.uv.x; var a = e.uv.y; var al = e.a; let T = V.oeil.w; var forme = e.s; var large_ = 1.;
  if (e.s > 9.) {
    let g = e.uv.y; var d = vec3f(24., 8., 40.); var va = vec3f(.45, -.55, .15) * (.6 + g * .8); if (e.s > 29.) { d = vec3f(22., 11., 32.); va = vec3f(1.9, -17. - 6. * g, 0.); } else if (e.s > 19.) { d = vec3f(26., 3.8, 46.); va = vec3f(0.); }
    let o = vec3f(V.oeil.x * .5 - d.x * .5, 0., V.oeil.z - d.z + 3.); let w = e.position * d + va * T - o; p = o + w - d * floor(w / d); let z = -(V.vue * vec4f(p, 1.)).z; al = e.a * lisse(1.2, 3., z);
    if (e.s > 29.) { al *= M.reglages[0].y; large_ = .022; forme = 6.; } else if (e.s > 19.) { p.y += .3 + sin(T * .8 + g * 70.) * .4; p.x += sin(T * .5 + g * 40.) * 1.1; al *= V.haut3.w * pow(.5 + .5 * sin(T * 1.7 + g * 50.), 2.); forme = 5.; } else { p.x += sin(T * (.7 + g) + g * 40.) * .35; a = T * (1. + g * 2.) + g * 50.; al *= lisse(8., 7.2, p.y) * lisse(0., .25, p.y) * (1. - V.haut3.w * .5); forme = 2.; }
  }
  let c = V.vue * vec4f(p, 1.); if (e.s < .5) { al *= lisse(1.1, 2.3, -c.z); }
  let m = V.proj * vec4f(c.xy + q * vec2f(large_, 1.) * t * .5, c.zw); return S(vec4f(m.xy, m.w * .5 + m.z * .5, m.w), vec3f(p.y, 0., 0.), q * .5, vec4f(e.couleur, al), vec4f(forme, a, 0., 0.));
}
fn fs_eclats(s: S) -> vec4f {
  let f = s.x.x; let a = s.x.y; let ca = cos(a); let sa = sin(a); var q = vec2f(ca * s.uv.x + sa * s.uv.y, -sa * s.uv.x + ca * s.uv.y); let jour = airDe(vec3f(0., 1., 0.), 1.) * V.bas3.w + V.soleils[0].couleur.rgb * .22 + V.rebond.rgb * V.milieu3.w * .6; var k = 0.; var c = s.c.rgb;
  if (f < .5) { k = lisse(.5, .05, length(q)) * .8; c *= jour; } else if (f < 1.5) { let r = length(q); let b = atan2(q.y, q.x); k = lisse(.02, -.02, r - (.27 + .11 * cos(b * 5.))); c *= 1.5; } else if (f < 2.5) { q.y /= .3 + .7 * abs(cos(a * 2.3)); k = lisse(.5, .4, length(q * vec2f(1., 1.7)) + q.x * .25); c *= jour * (.8 + .35 * abs(cos(a * 2.3))); }
  else if (f < 3.5) { let r = length(q) * 2.; k = exp(-r * r * 6.) * .8 + lisse(.32, .2, r); k *= lisse(1., .7, r); c = mix(c * 1.6, vec3f(1.9, 1.8, 1.5), lisse(.3, .05, r) * .7); }
  else if (f < 4.5) { let r = length(s.uv) * 2.; k = lisse(1., .8, r) * .8; c = c * (jour * .6 + .35) + V.soleils[0].couleur.rgb * .5 * lisse(.35, .1, length(s.uv - vec2f(-.12, .18))) + airDe(vec3f(0., 1., 0.), .1) * lisse(.4, 1., r) * .5; }
  else if (f < 5.5) { let r = length(q) * 2.; k = (exp(-r * r * 6.) + lisse(.24, .12, r) * 1.2) * lisse(1., .7, r); c *= 2.2; } else { k = lisse(.5, .1, abs(s.uv.x)) * lisse(.5, .1, abs(s.uv.y)); c *= V.bas3.rgb * 1.2 + .3; }
  return vec4f(c, clamp(s.c.a * k, 0., 1.));
}
