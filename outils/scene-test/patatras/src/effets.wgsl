// Poussière, étincelles, étoiles et pétales : une seule réserve de points, un seul dessin. uv : taille en mètres, tour ; s : forme (0 bouffée, 1 étoile, 2 pétale, 3 étincelle, 4 goutte) ; à partir de 10, un pétale que le vent promène autour de la caméra
fn vs_eclats(e: E, i: u32) -> S {
  let q = COINS[i]; var p = e.position; var t = e.uv.x; var a = e.uv.y; var al = e.a; let T = V.oeil.w;
  if (e.s > 9.) { let d = vec3f(26., 7., 26.); let o = vec3f(V.oeil.x, 0., V.oeil.z) - d * vec3f(.5, 0., .5); let g = e.uv.y; var w = e.position * d + vec3f(.55, -.34, .3) * T * (.6 + g * .8) - o; p = o + w - d * floor(w / d); p.x += sin(T * (.7 + g) + g * 40.) * .35; p.z += cos(T * (.5 + g * .7) + g * 70.) * .35; a = T * (1. + g * 2.) + g * 50.; let z = -(V.vue * vec4f(p, 1.)).z; al = e.a * lisse(.9, 2.4, z) * lisse(7., 6.2, p.y) * lisse(0., .25, p.y); }
  let c = V.vue * vec4f(p, 1.); if (e.s < .5) { al *= lisse(1.1, 2.3, -c.z); } // une bouffée tout contre la caméra ferait une tache
  let m = V.proj * vec4f(c.xy + q * t * .5, c.zw); let z = m.w * .5 + m.z * .5; return S(vec4f(m.xy, z, m.w), vec3f(p.y, 0., 0.), q * .5, vec4f(e.couleur, al), vec4f(select(e.s, 2., e.s > 9.), a, 0., 0.));
}
fn fs_eclats(s: S) -> vec4f {
  let f = s.x.x; let a = s.x.y; let ca = cos(a); let sa = sin(a); var q = vec2f(ca * s.uv.x + sa * s.uv.y, -sa * s.uv.x + ca * s.uv.y); let jour = airDe(vec3f(0., 1., 0.), 1.) * V.bas3.w + V.soleils[0].couleur.rgb * .22 + V.rebond.rgb * V.milieu3.w * .6; var k = 0.; var c = s.c.rgb;
  if (f < .5) { k = lisse(.5, .05, length(q)) * .8; c *= jour; } else if (f < 1.5) { let r = length(q); let b = atan2(q.y, q.x); k = lisse(.02, -.02, r - (.27 + .11 * cos(b * 5.))); c *= 1.5; } else if (f < 2.5) { q.y /= .3 + .7 * abs(cos(a * 2.3)); k = lisse(.5, .4, length(q * vec2f(1., 1.7)) + q.x * .25); c *= jour * (.8 + .35 * abs(cos(a * 2.3))); } else if (f < 3.5) { k = pow(max(0., 1. - length(q) * 2.), 1.6); c *= 2.8; } else { let u = s.uv; k = lisse(.5, .3, length(u * vec2f(1.6, 1.))) * .75; c = c * jour + V.soleils[0].couleur.rgb * .5 * lisse(.2, .05, length(u - vec2f(-.08, .12))); }
  return vec4f(c, clamp(s.c.a * k, 0., 1.));
}
