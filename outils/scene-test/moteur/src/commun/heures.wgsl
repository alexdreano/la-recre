// La lumière d'un lieu qui a plusieurs heures. Remplace prepare.wgsl. cuiteT : le sol vu de dessus (soleil visible pour trois moments, ciel visible) ; envT : les lampes vues de dessus.
fn ciel(d: vec3f, r: f32) -> vec3f { return airDe(d, r) * V.bas3.w; }
fn auSol(m: vec3f) -> vec4f { let u = (m.xz - V.zone.xy) / V.zone.zw; let s = textureSampleLevel(cuiteT, filtre, u, 0.); return select(vec4f(1.), s, all(u >= vec2f(0.)) && all(u <= vec2f(1.))); }
fn ombreCuite(m: vec3f) -> f32 { return dot(auSol(m), vec4f(V.maitre.xyz, 0.)); }
fn teinteLampes(p: vec2f) -> vec3f { let u = (p - V.lampes.xy) / V.lampes.zw; let c = textureSampleLevel(envT, filtre, u, 0.).rgb; return c * c * 4. * f32(all(u > vec2f(0.)) && all(u < vec2f(1.))); }
// les lampes sur ce qui bouge : elles viennent du côté où la carte est la plus claire, et d'un peu plus haut
fn lampes(m: vec3f, n: vec3f) -> vec3f {
  // éteintes, rien à lire : même résultat, cinq lectures de moins par point
  if (V.milieu3.w <= 0.) { return ((ciel(n, 1.) + V.rebond.rgb * (.6 - .4 * n.y)) * (V.rebond.w - 1.) + V.rebond.rgb * .5 * max(-n.y, 0.)) * mix(1., 1.35, V.haut3.w); }
  let c = teinteLampes(m.xz) * V.milieu3.w; let k = vec3f(.3, .6, .1); let e = .5; let g = vec2f(dot(teinteLampes(m.xz + vec2f(e, 0.)) - teinteLampes(m.xz - vec2f(e, 0.)), k), dot(teinteLampes(m.xz + vec2f(0., e)) - teinteLampes(m.xz - vec2f(0., e)), k)) * V.milieu3.w;
  let l = max(dot(c, k), .001); let d = normalize(vec3f(g.x / l * 1.4, .7, g.y / l * 1.4)); return (c * max((dot(n, d) + .45) / 1.45, 0.) * 1.2 + (ciel(n, 1.) + V.rebond.rgb * (.6 - .4 * n.y)) * (V.rebond.w - 1.) + V.rebond.rgb * .5 * max(-n.y, 0.)) * mix(1., 1.35, V.haut3.w);
}
/// ce que reçoit une face du décor. `s` : soleil visible, moment par moment ; `ouvert` : ciel visible ; `clarte` : lampes ; `so` : ombre de ce qui bouge
fn recue(m: vec3f, n: vec3f, s: vec3f, ouvert: f32, clarte: f32, so: f32) -> vec3f {
  var l = ciel(n, 1.) * ouvert + V.rebond.rgb * (1. - ouvert * .85); for (var i = 0; i < 3; i++) { l += V.moments[i].couleur.rgb * IPI * max(dot(n, V.moments[i].vers.xyz), 0.) * s[i] * mix(1., so, V.maitre[i]); }
  if (clarte > 0.) { let t = teinteLampes(m.xz) + vec3f(.02, .014, .008); l += t / max(max(t.r, t.g), t.b) * clarte * V.milieu3.w; } return l;
}
/// l'ombre de ce qui bouge, là où le soleil arrive
fn mobile(m: vec3f, n: vec3f, s: vec3f) -> f32 { if (dot(s, V.maitre.xyz) < .02) { return 1.; } return ombre(m, n); }
