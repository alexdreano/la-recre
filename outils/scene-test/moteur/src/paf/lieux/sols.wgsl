// Les sols des lieux exportés du jeu JavaScript (decor-serre.js, decor-aurore.js, decor-ocean.js), à garder pareils. `lieu_du_court` : ce que le lieu ajoute aux couleurs du court.
fn pourtour(m: vec3f) -> f32 { return max(abs(m.x), abs(m.z) - 5.); }
fn peindre_carreaux(b: vec4f, p: Point) -> vec4f { return vec4f(b.rgb * (.86 + .26 * bf(p.m.xz * .35)) * mix(.66, 1., lisse(6.4, 7.1, pourtour(p.m))) * mix(.7, 1., lisse(8.1, 7.3, abs(p.m.x))), 1.); }
fn peindre_neige(b: vec4f, p: Point) -> vec4f {
  let q = p.m.xz; var c = b.rgb * (.86 + .24 * bf(q * .8)); c = mix(c, vec3f(.56, .68, 1.), lisse(.62, .35, bf(q * .5 + 4.)) * .35); c = lieu_du_court(c, p.m);
  let k = b1(floor(q * 17.)); return vec4f(c + vec3f(.9, .95, 1.2) * step(.94, k) * lisse(.3, .05, length(fract(q * 17.) - .5)) * pow(.5 + .5 * sin(V.oeil.w * 1.6 + k * 400. + dot(V.oeil.xyz, vec3f(3.))), 6.) * 2.4 * lisse(26., 8., length(p.m - V.oeil.xyz)), 1.);
}
fn peindre_terrasse(b: vec4f, p: Point) -> vec4f { let n = max(abs(p.m.x) - 7.7, abs(p.m.z + .8) - 13.4) + bf(p.m.xz * 1.3) * 1.5 - .9; return vec4f(lieu_du_court(mix(b.rgb * mix(.7, 1., lisse(6.4, 7., pourtour(p.m))), vec3f(.8, .87, 1.), lisse(-.12, .12, n) * .95), p.m), 1.); }
// les vitres du court : le dessin de celles du bord de mer
fn peindre_vitrage(b: vec4f, p: Point) -> vec4f { return peindre_verre(b, p); }
