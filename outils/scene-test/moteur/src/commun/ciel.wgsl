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
