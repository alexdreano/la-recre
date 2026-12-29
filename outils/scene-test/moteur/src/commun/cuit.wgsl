// Décor cuit : la lumière est déjà dans les sommets, le vent les balance. Voir games/paf/leger.js. reglages[0].xyz : origine ; [0].w, [1].xy : pas
struct S { @builtin(position) ecran: vec4f, @location(0) k: vec3f, @location(1) uv: vec2f }
@vertex fn vs(e: E) -> S {
  var p = M.reglages[0].xyz + vec3f(e.place.xyz) * vec3f(M.reglages[0].w, M.reglages[1].xy); let ve = V.oeil.w * 1.25 + p.x * .42 + p.z * .31; let f = f32(e.place.w) / 65535.; p += vec3f(sin(ve) + .4 * sin(ve * 2.7 + p.y), 0., cos(ve * .8 + p.y) * .7) * f * f;
  var s: S; s.ecran = V.vp * vec4f(p, 1.); s.k = e.lumiere.rgb * e.lumiere.a * 4.; s.uv = UV_SOMMET; return s;
}
@fragment fn fs(s: S) -> @location(0) vec4f { var c = vec4f(1.); if (CARTE) { c = textureSample(carteT, carteS, s.uv); if (c.a < M.surface.w) { discard; } } return vec4f(c.rgb * max(s.k, vec3f(0.)), recul(s.ecran)); } // au bord d'un triangle très fin, la lumière prolongée peut passer sous zéro
