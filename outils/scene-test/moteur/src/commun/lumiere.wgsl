// L'éclairage « standard » de Three.js r170 : soleil et contre-jours (GGX, diffus / π), ciel et sol, reflets du ciel préparés (PMREM), multi-diffusion, vernis.
const PI = 3.141592653589793; const IPI = .3183098861837907;
struct Surface { base: vec3f, n: vec3f, v: vec3f, rugosite: f32, metal: f32, grain: f32 }
fn schlick(f0: vec3f, vh: f32) -> vec3f { let f = exp2((-5.55473 * vh - 6.98316) * vh); return f0 * (1. - f) + f; }
fn ggx(l: vec3f, v: vec3f, n: vec3f, f0: vec3f, r: f32) -> vec3f {
  let h = normalize(l + v); let nl = clamp(dot(n, l), 0., 1.); let nv = clamp(dot(n, v), 0., 1.); let nh = clamp(dot(n, h), 0., 1.); let a2 = r * r * r * r; let d = nh * nh * (a2 - 1.) + 1.;
  return schlick(f0, clamp(dot(v, h), 0., 1.)) * (.5 / max(nl * sqrt(a2 + (1. - a2) * nv * nv) + nv * sqrt(a2 + (1. - a2) * nl * nl), 1e-6) * IPI * a2 / (d * d));
}
fn dfg(nv: f32, r: f32) -> vec2f { let q = r * vec4f(-1., -.0275, -.572, .022) + vec4f(1., .0425, 1.04, -.04); return vec2f(-1.04, 1.04) * (min(q.x * q.x, exp2(-9.28 * nv)) * q.x + q.y) + q.zw; }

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

// ombre adoucie sur quatre cases de côté, comme PCFSoftShadowMap. La carte est rangée de haut en bas, Three.js compte de bas en haut
fn ombre(m: vec3f, n: vec3f) -> f32 {
  let p = V.ombre * vec4f(m + n * V.divers.w, 1.); let q = vec3f(p.xy * .5 + .5, p.z); if (any(q.xy < vec2f(0.)) || any(q.xy > vec2f(1.)) || q.z + V.divers.z > 1.) { return 1.; }
  // seize cases de poids (1 - f, 1, 1, f) par axe : quatre lectures bien placées de la carte graphique donnent exactement la même somme
  let N = V.divers.y; let t = q.xy * N + .5; let c = floor(t); let f = t - c; let z = q.z + V.divers.z; let pa = 2. - f; let pb = 1. + f; let a = (c - 1.5 + 1. / pa) / N; let b = (c + .5 + f / pb) / N;
  return (textureSampleCompareLevel(ombreT, ombreS, vec2f(a.x, 1. - a.y), z) * pa.x * pa.y + textureSampleCompareLevel(ombreT, ombreS, vec2f(b.x, 1. - a.y), z) * pb.x * pa.y + textureSampleCompareLevel(ombreT, ombreS, vec2f(a.x, 1. - b.y), z) * pa.x * pb.y + textureSampleCompareLevel(ombreT, ombreS, vec2f(b.x, 1. - b.y), z) * pb.x * pb.y) / 9.;
}
fn ombreCuite(m: vec3f) -> f32 { let u = (m.xz - V.zone.xy) / V.zone.zw; let s = textureSampleLevel(cuiteT, filtre, u, 0.).r; return select(1., s, all(u >= vec2f(0.)) && all(u <= vec2f(1.))); }

// velours du gazon (Charlie, Neubelt) : reglages[0].w, [1].xy : ciel ; [1].z : ce que le velours retire ; [1].w, [2].xy : sa couleur ; [2].z : sa finesse
fn velours(l: vec3f, v: vec3f, n: vec3f, inv: f32) -> f32 { let nl = clamp(dot(n, l), 0., 1.); let nv = clamp(dot(n, v), 0., 1.); let nh = clamp(dot(n, normalize(l + v)), 0., 1.); return nl * pow(max(1. - nh * nh, .0078), inv * .5) * (2. + inv) / 6.2832 * min(1., 1. / (4. * (nl + nv - nl * nv))); }

fn eclairer(s: Surface, m: vec3f, nOmbre: vec3f) -> vec3f {
  let r = min(max(s.rugosite, .0525) + s.grain, 1.); let f0 = mix(vec3f(.04), s.base, s.metal); let diffus = s.base * (1. - s.metal); let nv = clamp(dot(s.n, s.v), 0., 1.); var direct = vec3f(0.); var brillant = vec3f(0.); var vernis = vec3f(0.); var vel = vec3f(0.); let rv = min(max(M.vernis.y, .0525) + s.grain, 1.);
  for (var i = 0; i < 3; i++) { let l = V.soleils[i].vers.xyz; var c = V.soleils[i].couleur.rgb; if (i == 0) { if (RECOIT) { c *= ombre(m, nOmbre); } if (OMBRE_CUITE) { c *= ombreCuite(m); } } let e = c * clamp(dot(s.n, l), 0., 1.); direct += e * diffus * IPI; brillant += e * ggx(l, s.v, s.n, f0, r); if (VERNIS) { vernis += e * ggx(l, s.v, s.n, vec3f(.04), rv); } if (VELOURS) { vel += c * velours(l, s.v, s.n, M.reglages[2].z); } }
  let hemi = mix(V.hemiTerre.rgb, V.hemiCiel.rgb, .5 * s.n.y + .5); let doux = ciel(s.n, 1.) * M.surface.z; let miroir = reflect(-s.v, s.n); let reflet = ciel(normalize(mix(miroir, s.n, r * r)), r) * M.surface.z;
  let ab = dfg(nv, r); let un = f0 * ab.x + ab.y; let reste = 1. - ab.x - ab.y; let moyen = f0 + (1. - f0) * .047619; let deux = un * moyen / (1. - reste * moyen) * reste; let tout = un + deux;
  var c = direct + brillant + hemi * diffus * IPI + reflet * un + deux * doux + diffus * (1. - max(max(tout.r, tout.g), tout.b)) * doux + M.lueur.rgb;
  if (VELOURS) { vel += doux * PI * clamp((exp(M.reglages[0].w * nv + M.reglages[1].x) + M.reglages[1].y) * .3183, 0., 1.); c = c * M.reglages[1].z + vel * vec3f(M.reglages[1].w, M.reglages[2].xy); }
  if (VERNIS) { let q = dfg(nv, rv); let k = M.vernis.x; vernis += ciel(normalize(mix(miroir, s.n, rv * rv)), rv) * M.surface.z * (.04 * q.x + q.y); c = c * (1. - k * schlick(vec3f(.04), nv)) + vernis * k; }
  return c;
}
