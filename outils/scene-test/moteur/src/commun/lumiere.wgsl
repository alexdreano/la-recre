// L'éclairage « standard » de Three.js r170 : soleil et contre-jours (GGX, diffus / π), ciel et sol, reflets du ciel préparés (PMREM), multi-diffusion, vernis.
const PI = 3.141592653589793; const IPI = .3183098861837907;
struct Surface { base: vec3f, n: vec3f, v: vec3f, rugosite: f32, metal: f32, grain: f32 }
fn schlick(f0: vec3f, vh: f32) -> vec3f { let f = exp2((-5.55473 * vh - 6.98316) * vh); return f0 * (1. - f) + f; }
fn ggx(l: vec3f, v: vec3f, n: vec3f, f0: vec3f, r: f32) -> vec3f {
  let h = normalize(l + v); let nl = clamp(dot(n, l), 0., 1.); let nv = clamp(dot(n, v), 0., 1.); let nh = clamp(dot(n, h), 0., 1.); let a2 = r * r * r * r; let d = nh * nh * (a2 - 1.) + 1.;
  return schlick(f0, clamp(dot(v, h), 0., 1.)) * (.5 / max(nl * sqrt(a2 + (1. - a2) * nv * nv) + nv * sqrt(a2 + (1. - a2) * nl * nl), 1e-6) * IPI * a2 / (d * d));
}
fn dfg(nv: f32, r: f32) -> vec2f { let q = r * vec4f(-1., -.0275, -.572, .022) + vec4f(1., .0425, 1.04, -.04); return vec2f(-1.04, 1.04) * (min(q.x * q.x, exp2(-9.28 * nv)) * q.x + q.y) + q.zw; }

// `ciel` et `ombreCuite` viennent de prepare.wgsl, ou de heures.wgsl si le lieu a plusieurs heures
// ombre adoucie sur quatre cases de côté, comme PCFSoftShadowMap. La carte est rangée de haut en bas, Three.js compte de bas en haut
fn ombre(m: vec3f, n: vec3f) -> f32 {
  let p = V.ombre * vec4f(m + n * V.divers.w, 1.); let q = vec3f(p.xy * .5 + .5, p.z); if (any(q.xy < vec2f(0.)) || any(q.xy > vec2f(1.)) || q.z + V.divers.z > 1.) { return 1.; }
  // seize cases de poids (1 - f, 1, 1, f) par axe : quatre lectures bien placées de la carte graphique donnent exactement la même somme
  let N = V.divers.y; let t = q.xy * N + .5; let c = floor(t); let f = t - c; let z = q.z + V.divers.z; let pa = 2. - f; let pb = 1. + f; let a = (c - 1.5 + 1. / pa) / N; let b = (c + .5 + f / pb) / N;
  return (textureSampleCompareLevel(ombreT, ombreS, vec2f(a.x, 1. - a.y), z) * pa.x * pa.y + textureSampleCompareLevel(ombreT, ombreS, vec2f(b.x, 1. - a.y), z) * pb.x * pa.y + textureSampleCompareLevel(ombreT, ombreS, vec2f(a.x, 1. - b.y), z) * pa.x * pb.y + textureSampleCompareLevel(ombreT, ombreS, vec2f(b.x, 1. - b.y), z) * pb.x * pb.y) / 9.;
}

/// la même en une seule lecture : son bord est plus net, ce que des poils ne laissent pas voir
fn ombreVive(m: vec3f, n: vec3f) -> f32 { let p = V.ombre * vec4f(m + n * V.divers.w, 1.); let q = vec3f(p.x * .5 + .5, .5 - p.y * .5, p.z + V.divers.z); if (any(q.xy < vec2f(0.)) || any(q.xy > vec2f(1.)) || q.z > 1.) { return 1.; } return textureSampleCompareLevel(ombreT, ombreS, q.xy, q.z); }
// velours du gazon (Charlie, Neubelt) : reglages[0].w, [1].xy : ciel ; [1].z : ce que le velours retire ; [1].w, [2].xy : sa couleur ; [2].z : sa finesse
fn velours(l: vec3f, v: vec3f, n: vec3f, inv: f32) -> f32 { let nl = clamp(dot(n, l), 0., 1.); let nv = clamp(dot(n, v), 0., 1.); let nh = clamp(dot(n, normalize(l + v)), 0., 1.); return nl * pow(max(1. - nh * nh, .0078), inv * .5) * (2. + inv) / 6.2832 * min(1., 1. / (4. * (nl + nv - nl * nv))); }

// `nOmbre` : la normale de la surface sans son relief. Le vernis la suit, comme dans Three.js (clearcoatNormal) : il coule sur les creux
fn eclairer(s: Surface, m: vec3f, nOmbre: vec3f) -> vec3f {
  let r = min(max(s.rugosite, .0525) + s.grain, 1.); let f0 = mix(vec3f(.04), s.base, s.metal); let diffus = s.base * (1. - s.metal); let nv = clamp(dot(s.n, s.v), 0., 1.); var direct = vec3f(0.); var brillant = vec3f(0.); var vernis = vec3f(0.); var vel = vec3f(0.); let rv = min(max(M.vernis.y, .0525) + s.grain, 1.); let verni = VERNIS && M.vernis.x > 0.; let nc = select(nOmbre, -nOmbre, dot(nOmbre, s.n) < 0.);
  for (var i = 0; i < 3; i++) { let l = V.soleils[i].vers.xyz; var c = V.soleils[i].couleur.rgb; if (max(c.r, max(c.g, c.b)) <= 0. || (!VELOURS && dot(s.n, l) <= 0. && !(verni && dot(nc, l) > 0.))) { continue; } if (i == 0) { if (RECOIT) { c *= ombre(m, nOmbre); } if (OMBRE_CUITE) { c *= ombreCuite(m); } } let e = c * clamp(dot(s.n, l), 0., 1.); direct += e * diffus * IPI; if (r < .94 || s.metal > 0.) { brillant += e * ggx(l, s.v, s.n, f0, r); } if (verni) { vernis += c * clamp(dot(nc, l), 0., 1.) * ggx(l, s.v, nc, vec3f(.04), rv); } if (VELOURS) { vel += c * velours(l, s.v, s.n, M.reglages[2].z); } }
  let hemi = mix(V.hemiTerre.rgb, V.hemiCiel.rgb, .5 * s.n.y + .5); let doux = ciel(s.n, 1.) * M.surface.z; let miroir = reflect(-s.v, s.n); let reflet = ciel(normalize(mix(miroir, s.n, r * r)), r) * M.surface.z;
  let ab = dfg(nv, r); let un = f0 * ab.x + ab.y; let reste = 1. - ab.x - ab.y; let moyen = f0 + (1. - f0) * .047619; let deux = un * moyen / (1. - reste * moyen) * reste; let tout = un + deux;
  var c = direct + brillant + hemi * diffus * IPI + reflet * un + deux * doux + diffus * (1. - max(max(tout.r, tout.g), tout.b)) * doux + M.lueur.rgb;
  if (VELOURS) { vel += doux * PI * clamp((exp(M.reglages[0].w * nv + M.reglages[1].x) + M.reglages[1].y) * .3183, 0., 1.); c = c * M.reglages[1].z + vel * vec3f(M.reglages[1].w, M.reglages[2].xy); }
  if (verni) { let nvc = clamp(dot(nc, s.v), 0., 1.); let q = dfg(nvc, rv); let k = M.vernis.x; vernis += ciel(normalize(mix(reflect(-s.v, nc), nc, rv * rv)), rv) * M.surface.z * (.04 * q.x + q.y); c = c * (1. - k * schlick(vec3f(.04), nvc)) + vernis * k; }
  return c;
}
