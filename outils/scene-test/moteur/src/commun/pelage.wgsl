// Le pelage, neuf couches l'une sur l'autre : sa lumière, très douce, est calculée une fois par sommet au lieu de l'être à chaque poil de chaque couche. Seule l'ombre reste au pixel, pour garder son bord.
// Même éclairage que `eclairer`, qui est une droite en fonction de la couleur du poil : lumière = couleur × pente + reste ; `soleil` et `autres` séparent ce que l'ombre retire.
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f, @location(1) n: vec3f, @location(2) c: vec4f, @location(3) g: vec4f, @location(4) l: vec4f, @location(5) sp: vec3f, @location(6) sr: vec3f, @location(7) ap: vec3f, @location(8) ar: vec3f }
struct Place { m: vec3f, n: vec3f }
@vertex fn vs(e: E) -> S {
  let q = placer(e); var s: S; s.m = q.m; s.n = q.n; s.ecran = V.vp * vec4f(q.m, 1.); s.c = COULEUR_SOMMET; s.g = GRAIN_SOMMET; s.l = vec4f(e.position, COUCHE_SOMMET); let n = normalize(q.n); let v = normalize(V.oeil.xyz - q.m); let nv = clamp(dot(n, v), 0., 1.); let r = max(M.surface.x, .0525); let f0 = vec3f(.04);
  for (var i = 0; i < 3; i++) { let l = V.soleils[i].vers.xyz; let k = V.soleils[i].couleur.rgb * clamp(dot(n, l), 0., 1.); let p = k * IPI; let b = k * ggx(l, v, n, f0, r); if (i == 0) { s.sp = p; s.sr = b; } else { s.ap += p; s.ar += b; } }
  let doux = ciel(n, 1.) * M.surface.z; let reflet = ciel(normalize(mix(reflect(-v, n), n, r * r)), r) * M.surface.z; let ab = dfg(nv, r); let un = f0 * ab.x + ab.y; let reste = 1. - ab.x - ab.y; let moyen = f0 + (1. - f0) * .047619; let deux = un * moyen / (1. - reste * moyen) * reste; let tout = un + deux;
  s.ap += mix(V.hemiTerre.rgb, V.hemiCiel.rgb, .5 * n.y + .5) * IPI + (1. - max(max(tout.r, tout.g), tout.b)) * doux; s.ar += reflet * un + deux * doux + M.lueur.rgb;
  if (LISERE) { let f = 1. - max(dot(v, n), 0.); let k = mix(V.sol.rgb, V.haut.rgb, .35) * (.35 + .65 * max(n.y, 0.)) * f * f * f * .55; s.ap += k * .7; s.ar += k * .3; } return s;
}
@vertex fn vsOmbre(e: E) -> @builtin(position) vec4f { return V.ombre * vec4f(placer(e).m, 1.); }
@fragment fn fs(s: S) -> @location(0) vec4f { return sain(peint(s)); }
fn peint(s: S) -> vec4f {
  let b = peindre(M.couleur * s.c, Point(s.m, vec2f(0.), s.g, s.l.w, s.l.xyz)); if (b.a < .08) { discard; } var o = 1.; if (RECOIT) { o = ombre(s.m, normalize(s.n)); }
  var c = (s.sp * b.rgb + s.sr) * o + s.ap * b.rgb + s.ar; if (BRUME) { c = embrumer(c, s.m); } return vec4f(c, b.a);
}
