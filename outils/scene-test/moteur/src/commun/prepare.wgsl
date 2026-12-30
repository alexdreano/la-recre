// Un lieu à une seule heure : ciel préparé d'avance, ombre du décor dans l'image du sol.
// ciel préparé : six faces par niveau de flou, rangées dans une seule image de 768 × 1024
fn face(d: vec3f, niveau: f32) -> vec3f {
  let a = abs(d); var f: f32; var uv: vec2f;
  if (a.x > a.z && a.x > a.y) { uv = vec2f(select(-d.z, d.z, d.x > 0.), d.y) / a.x; f = select(3., 0., d.x > 0.); }
  else if (a.z >= a.x && a.z > a.y) { uv = vec2f(select(d.x, -d.x, d.z > 0.), d.y) / a.z; f = select(5., 2., d.z > 0.); }
  else { uv = vec2f(-d.x, select(d.z, -d.z, d.y > 0.)) / a.y; f = select(4., 1., d.y > 0.); }
  let plus = max(4. - niveau, 0.); let cote = exp2(max(niveau, 4.)); uv = .5 * (uv + 1.) * (cote - 2.) + 1.; if (f > 2.) { uv.y += cote; f -= 3.; }
  uv += vec2f(f * cote + plus * 48., 4. * (256. - cote)); return textureSampleLevel(envT, filtre, uv / vec2f(768., 1024.), 0.).rgb * V.ecran.z;
}
fn ciel(d: vec3f, r: f32) -> vec3f {
  var m: f32; if (r >= .8) { m = (1. - r) / .2 - 2.; } else if (r >= .4) { m = (.8 - r) * 3. / .4 - 1.; } else if (r >= .305) { m = (.4 - r) / .095 + 2.; } else if (r >= .21) { m = (.305 - r) / .095 + 3.; } else { m = -2. * log2(1.16 * r); }
  m = clamp(m, -2., 8.); let i = floor(m); let f = m - i; let c = face(d, i); if (f == 0.) { return c; } return mix(c, face(d, i + 1.), f);
}

fn ombreCuite(m: vec3f) -> f32 { let u = (m.xz - V.zone.xy) / V.zone.zw; let s = textureSampleLevel(cuiteT, filtre, u, 0.).r; return select(1., s, all(u >= vec2f(0.)) && all(u <= vec2f(1.))); }
fn lampes(m: vec3f, n: vec3f) -> vec3f { return vec3f(0.); }
