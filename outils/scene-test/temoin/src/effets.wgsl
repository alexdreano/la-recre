// Les effets du témoin : le ciel, tendu derrière tout, sans aucune forme.
struct S { @builtin(position) ecran: vec4f, @location(0) d: vec3f }
var<private> numero: u32;
const COINS = array<vec2f, 6>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(1., 1.), vec2f(-1., -1.), vec2f(1., 1.), vec2f(-1., 1.));
fn vs_ciel(i: u32) -> S { let q = COINS[i]; let v = vec3f(q.x / V.proj[0].x, q.y / V.proj[1].y, -1.); return S(vec4f(q, 1., 1.), v * mat3x3f(V.vue[0].xyz, V.vue[1].xyz, V.vue[2].xyz)); }
fn fs_ciel(s: S) -> vec4f {
  let v = normalize(s.d); let y = v.y; let a = max(dot(v, V.astre.xyz), 0.); var c = mix(vec3f(1.02, .60, .46), vec3f(.98, .50, .52), lisse(0., .12, y)); c = mix(c, vec3f(.52, .46, .84), lisse(.1, .4, y)); c = mix(c, vec3f(.22, .36, .84), lisse(.35, .9, y)); c = mix(c, vec3f(.62, .42, .52), lisse(.02, -.25, y));
  let p = v.xz / (max(y, 0.) + .16) * vec2f(.5, 1.1) + V.oeil.w * .006; c = mix(c, vec3f(1.12, .80, .70), lisse(.5, .82, bf(p + bf(p * .8) * .6)) * lisse(.02, .2, y) * .75); return vec4f(c + vec3f(1., .6, .3) * (pow(a, 8.) * .35 + pow(a, 60.) * .5), 1.);
}
