// Objets éclairés, ou unis. Les constantes et la fonction `sommet` sont écrites par rendu.rs selon la matière et la forme.
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f, @location(1) n: vec3f, @location(2) c: vec4f, @location(3) uv: vec2f, @location(4) g: vec4f, @location(5) l: vec4f }
struct Place { m: vec3f, n: vec3f }
@vertex fn vs(e: E) -> S { let q = placer(e); var s: S; s.m = q.m; s.n = q.n; s.ecran = V.vp * vec4f(q.m, 1.); s.c = COULEUR_SOMMET; s.uv = UV_SOMMET; s.g = GRAIN_SOMMET; s.l = vec4f(e.position, COUCHE_SOMMET); return s; }
@vertex fn vsOmbre(e: E) -> @builtin(position) vec4f { return V.ombre * vec4f(placer(e).m, 1.); }
@fragment fn fs(s: S, @builtin(front_facing) devant: bool) -> @location(0) vec4f { return sain(peint(s, devant)); }
fn peint(s: S, devant: bool) -> vec4f {
  var b = M.couleur * s.c; if (CARTE) { b *= textureSample(carteT, carteS, s.uv * M.vernis.zw); } let loin = recul(s.ecran); if (UNIE) { let a = select(loin, b.a, FONDUE); if (BRUME) { return vec4f(embrumer(b.rgb, s.m), a); } return vec4f(b.rgb, a); }
  var n = normalize(s.n); if (DEUX && !devant) { n = -n; } let nv = (V.vue * vec4f(n, 0.)).xyz; let dn = max(abs(dpdx(nv)), abs(dpdy(nv))); let p = Point(s.m, s.uv, s.g, s.l.w, s.l.xyz);
  b = peindre(b, p); if (POIL && b.a < .08) { discard; } n = relief(n, s.m); let v = normalize(V.oeil.xyz - s.m); var c = eclairer(Surface(b.rgb, n, v, M.surface.x, M.surface.y, max(max(dn.x, dn.y), dn.z)), s.m, normalize(s.n));
  if (LISERE) { let f = 1. - max(dot(v, n), 0.); c += mix(V.sol.rgb, V.haut.rgb, .35) * (.35 + .65 * max(n.y, 0.)) * f * f * f * .55 * (b.rgb * .7 + .3); }
  if (BRUME) { c = embrumer(c, s.m); } return vec4f(c, select(loin, b.a, FONDUE || POIL));
}
