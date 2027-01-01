// Recopie une image : pour ses versions réduites, ou pour que la page la lise.
@group(0) @binding(0) var t: texture_2d<f32>;
@group(0) @binding(1) var s: sampler;
struct S { @builtin(position) p: vec4f, @location(0) v: vec2f }
@vertex fn vs(@builtin(vertex_index) i: u32) -> S { let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return S(vec4f(q.x * 2. - 1., 1. - q.y * 2., 0., 1.), q); }
@fragment fn copier(e: S) -> @location(0) vec4f { return textureSampleLevel(t, s, e.v, 0.); }
@fragment fn opacite(e: S) -> @location(0) vec4f { return vec4f(vec3f(textureSampleLevel(t, s, e.v, 0.).a), 1.); }
@fragment fn ecran(e: S) -> @location(0) vec4f { let c = max(textureSampleLevel(t, s, e.v, 0.).rgb, vec3f(0.)); return vec4f(select(1.055 * pow(c, vec3f(1. / 2.4)) - .055, c * 12.92, c <= vec3f(.0031308)), 1.); }
// une photo détourée, rangée comme une page la lit : du haut vers le bas, couleur non multipliée par ce qu'elle couvre. Mêmes couleurs et même courbe que l'image finale (finale.wgsl), sans lueurs
@fragment fn photo(e: S) -> @location(0) vec4f {
  let n = textureSampleLevel(t, s, vec2f(e.v.x, 1. - e.v.y), 0.); let a = clamp(n.a, 0., 1.); if (a < .004) { return vec4f(0.); } var c = max(n.rgb / a, vec3f(0.)); c = max(mix(vec3f(dot(c, vec3f(.25, .6, .15))), c, 1.06), vec3f(0.));
  let x = min(c.r, min(c.g, c.b)); c -= select(.04, x - 6.25 * x * x, x < .08); let pic = max(c.r, max(c.g, c.b)); if (pic >= .76) { let d = .24; let m = 1. - d * d / (pic + d - .76); c = mix(c * m / pic, vec3f(m), 1. - 1. / (.15 * (pic - m) + 1.)); }
  c = clamp(c, vec3f(0.), vec3f(1.)); return vec4f(select(1.055 * pow(c, vec3f(1. / 2.4)) - .055, c * 12.92, c <= vec3f(.0031308)), a);
}
// chaque point pesé par ce qu'il couvre : sans cela, un bord découpé noircit au loin
@fragment fn reduire(e: S) -> @location(0) vec4f { let d = .5 / vec2f(textureDimensions(t)); var c = vec4f(0.); for (var i = 0; i < 4; i++) { let q = textureSampleLevel(t, s, e.v + d * vec2f(f32(i % 2) * 2. - 1., f32(i / 2) * 2. - 1.), 0.); c += vec4f(q.rgb * (q.a + .004), q.a); } return vec4f(c.rgb / (c.a + .016), c.a * .25); }
