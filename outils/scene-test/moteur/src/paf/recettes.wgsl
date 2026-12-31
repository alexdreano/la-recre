// Les dessins calculés de Paf : sol, dalles, raquettes, poils. Traduits de games/paf (terrain.js, decor-mer.js, perso.js, formes.js), à garder pareils.
struct Point { m: vec3f, uv: vec2f, g: vec4f, couche: f32, local: vec3f }
fn trait_(d: f32, h: f32) -> f32 { let w = fwidth(d) * .8 + .002; return lisse(h + w, h - w, d); }
fn gazonCommun(b: vec3f, cp: vec2f, net: f32, g2: f32) -> vec3f { let c = b * (.9 + .2 * bf(cp * .45 + 3.) + (.2 * (g2 - .5) + .16 * (bn(cp * vec2f(120., 90.)) - .5)) * net); return mix(c, V.sol.rgb * .75 + .2, lisse(.56, .8, bf(cp * 1.3 + 9.)) * .035); }
fn peindre_gazon_lignes(b: vec4f, p: Point) -> vec4f {
  let cp = p.m.xz; let net = lisse(.035, .006, fwidth(cp.x)); let g2 = bn(cp * vec2f(46., 30.)); var c = gazonCommun(b.rgb, cp, net, g2); let bord = M.reglages[0].xyz;
  let bl = max(max(trait_(abs(abs(cp.y) - 7.), .034), trait_(abs(cp.x), .03) * step(abs(cp.y), 7.03)), 0.); c = mix(c, vec3f(1., .985, .95) * (.93 + .09 * g2 * net), bl * .96); let mu = min(5. - abs(cp.x), 10. - abs(cp.y)); c *= mix(bord, vec3f(1.), lisse(-.05, .75, mu)) * mix(bord, vec3f(1.), .45 + .55 * lisse(0., .5, abs(cp.y))); return vec4f(lieu_du_court(c, p.m), 1.);
}
fn peindre_gazon_bande(b: vec4f, p: Point) -> vec4f {
  let cp = p.m.xz; let net = lisse(.035, .006, fwidth(cp.x)); var c = gazonCommun(b.rgb, cp, net, bn(cp * vec2f(46., 30.))); var ca = cp * 2.4; ca = vec2f(ca.x + ca.y, ca.x - ca.y) * .7; let fa = abs(fract(ca) - .5); let wa = fwidth(ca);
  let jo = max(lisse(.47 - wa.x, .47 + wa.x * .3, fa.x), lisse(.47 - wa.y, .47 + wa.y * .3, fa.y)) * lisse(.6, .2, max(wa.x, wa.y)); c *= .9 + .2 * b1(floor(ca)); c = mix(c, M.reglages[0].xyz, jo * .3);
  let li = max(trait_(abs(abs(cp.x) - 6.45) + step(11.45, abs(cp.y)) * 9., .035), trait_(abs(abs(cp.y) - 11.45) + step(6.45, abs(cp.x)) * 9., .035)); return vec4f(lieu_du_court(mix(c, vec3f(1., .97, .92), li * .75), p.m), 1.);
}
fn relief_gazon(n: vec3f, m: vec3f) -> vec3f { return normalize(n + vec3f(bn(m.xz * 60.) - .5, 0., bn(m.xz * 60. + 40.) - .5) * .22 * lisse(.03, .006, fwidth(m.x))); }
fn peindre_dalle(b: vec4f, p: Point) -> vec4f { return vec4f(b.rgb * (.84 + .3 * bf(p.m.xz * .3)) * mix(.72, 1., lisse(6.4, 7.3, max(abs(p.m.x), abs(p.m.z) - 5.))), 1.); }
fn peindre_socle(b: vec4f, p: Point) -> vec4f { return vec4f(b.rgb * (.7 + .5 * bf(vec2f(p.m.x + p.m.z, p.m.y * 2.) * .8)), 1.); }
fn raq(i: i32) -> vec3f { let k = i * 3; return vec3f(M.reglages[k / 4][k % 4], M.reglages[(k + 1) / 4][(k + 1) % 4], M.reglages[(k + 2) / 4][(k + 2) % 4]); }
fn peindre_raquette(b: vec4f, p: Point) -> vec4f { let l = p.local.yz; let ba = l.x - .43 + l.y * .55 + sin(l.y * 26. + l.x * 9.) * .014; var c = raq(0); c = mix(c, raq(1), lisse(.057, .053, ba)); c = mix(c, raq(2), lisse(.022, .018, ba)); c = mix(c, raq(3), lisse(-.048, -.052, ba)); return vec4f(mix(c, raq(4), lisse(-.08, -.084, ba)), 1.); }
fn hp(q: vec3f) -> vec3f { return fract(sin(vec3f(dot(q, vec3f(127.1, 311.7, 74.7)), dot(q, vec3f(269.5, 183.3, 246.1)), dot(q, vec3f(113.5, 271.9, 124.6)))) * 43758.5453); }
fn peindre_poil(b: vec4f, p: Point) -> vec4f { var w = p.g.xyz; w += .55 * sin(w.yzx * .37 + 1.7) + .3 * sin(w.zxy * .83); let h = hp(floor(w)); let d = length(fract(w) - .5 - (h - .5) * .55); let br = .6 * (1. - p.couche / (.3 + .7 * h.x)) - d; let a = clamp(br / max(fwidth(br), .02) + .5, 0., 1.) * step(.05, p.g.w); return vec4f(b.rgb * (.7 + .5 * p.couche) * (.9 + .2 * h.y), a); }
fn peindre_standard(b: vec4f, p: Point) -> vec4f { return b; }
// grillages et filet : reglages = épaisseur du fil, mailles par mètre, opacité, en biais ou non
fn fil(u: f32) -> f32 { let e = M.reglages[0].x; let w = fwidth(u); let d = abs(fract(u) - .5); return mix(lisse(e + w, e - w * .5, d), e * 2., lisse(.25, .8, w)); }
fn peindre_maille(b: vec4f, p: Point) -> vec4f { var u = vec2f(p.m.x + p.m.z, p.m.y) * M.reglages[0].y; if (M.reglages[0].w > .5) { u = vec2f(u.x + u.y, u.x - u.y) * .7; } let a = fil(u.x); let c = fil(u.y); return vec4f(b.rgb, (a + c - a * c) * M.reglages[0].z); }
fn peindre_verre(b: vec4f, p: Point) -> vec4f { let o = p.m.x * .9 + p.m.z * .7 + p.m.y * 1.1; let e = lisse(.55, .95, sin(o * 1.05 + .6)) * .5 + lisse(.8, .98, sin(o * 1.05 + 1.5)) * .5; return vec4f(mix(b.rgb, V.sol.rgb + .3, e * .4), b.a * (1. + e * 1.5)); }
