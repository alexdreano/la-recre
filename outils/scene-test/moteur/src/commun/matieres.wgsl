// Les matières calculées point par point, communes à tous les jeux. `uv` : en mètres. Chacune rend la couleur, et en alpha ce qu'elle change au poli.
// Des planches cirées, x le long du bois : lames, fil, veines, nœuds, joints et vis. `large` : largeur d'une lame, 0 pour une seule pièce ; `us` : usure, de 0 à 1
fn bois(c: vec3f, uv: vec2f, w: vec2f, large: f32, us: f32) -> vec4f {
  let L = 2.4; let l = max(large, 40. * f32(large <= 0.)); let np = floor(uv.y / l); let fy = fract(uv.y / l) * l; let dec = b1(vec2f(np + 60., 3.)) * L; let nb = floor((uv.x + dec) / L); let fx = fract((uv.x + dec) / L) * L; let h = b1(vec2f(np + 90., nb * 7. + 41.));
  let q = vec2f(uv.x + h * 37. + 100., fy + h * 19.); let grand = max(w.x, w.y);
  // les veines ondulent et contournent quelques nœuds
  let cn = vec2f((floor(q.x / 1.7) + .3 + .5 * b1(vec2f(floor(q.x / 1.7), np + 20.))) * 1.7, h * 19. + l * (.25 + .5 * b1(vec2f(floor(q.x / 1.7), np + 31.)))); let no = step(.66, b1(vec2f(floor(q.x / 1.7) + 7., np + 11.))); let dn = (q - cn) * vec2f(4.2, 13.); let rn = length(dn); let nf = no * exp(-rn * rn * .9);
  let dev = bn(q * vec2f(.9, 4.2)) * .62 + bn(q * vec2f(2.7, 9.)) * .2; let an = (q.y * 6.5 + dev + nf * .5) * 6.2832 * 1.5; var ve = .5 + .5 * sin(an + sin(an * .37) * 1.3); ve = ve * ve * mix(1., .55, h); ve = mix(ve, .33, lisse(.02, .07, w.y));
  let fil = mix(bn(vec2f(q.x * 5., q.y * 160.)), .5, lisse(.003, .012, w.y)); let pore = lisse(.74, .95, mix(bn(vec2f(q.x * 9., q.y * 110.)), .4, lisse(.004, .015, w.y)));
  var o = c * (.84 + .30 * h); o *= mix(vec3f(1.08, 1.03, .98), vec3f(.80, .58, .42), ve); o *= 1. + (fil - .5) * .20 - pore * .20; o = mix(o, c * vec3f(.42, .24, .15), nf * lisse(1.5, .2, rn) * .85);
  let bord = min(fy, l - fy); let bout = min(fx, L - fx); let joint = max(lisse(.0065 + w.y, .0025, bord), lisse(.005 + w.x, .002, bout)) * step(.001, large); let doux = lisse(.03, .0, min(bord, bout)) * step(.001, large); let loin = lisse(.12, .02, w.y / max(l, .05) * .25);
  let vis = lisse(.0085 + w.x, .006, length(vec2f(bout - .06, abs(fy - l * .5) - l * .28))) * step(.001, large) * loin;
  let rape = us * lisse(.45, .75, bn(q * vec2f(1.6, 5.)) * .6 + bn(q * vec2f(6., 40.)) * .4); o = mix(o, vec3f(dot(o, vec3f(.4, .5, .1))) * 1.15 + .04, rape * .6); o *= (1. - .72 * joint * loin * lisse(.02, .004, w.y)) * (1. - .16 * doux * loin); o = mix(o, vec3f(.50, .42, .36), vis * .75);
  return vec4f(o, clamp(-.7 * joint - .35 * rape - .18 * ve + .06 * fil, -1., 1.) * mix(1., .3, lisse(.02, .1, grand)));
}
// Mosaïque émaillée : carreaux de `t` mètres, chacun son ton, quelques-uns clairs. La couleur donnée doit déjà suivre la grille (`carreau`)
fn carreau(uv: vec2f, t: f32) -> vec2f { return (floor(uv / t) + .5) * t; }
fn mosaique(c: vec3f, uv: vec2f, w: vec2f, t: f32) -> vec4f {
  let i = floor(uv / t) + 40.; let f = fract(uv / t); let d = min(f, 1. - f); let z = w / t; let net_ = lisse(.9, .25, max(z.x, z.y)); let joint = max(lisse(.05 + z.x, .03, d.x), lisse(.05 + z.y, .03, d.y)); let h = b1(i + 3.); var o = c * mix(1., .84 + .34 * h + .1 * (f.y - .5), net_);
  o = mix(o, mix(vec3f(1., .94, .86), o * 1.5, .35), step(.93, b1(i + 19.)) * .75 * net_); return vec4f(mix(o, vec3f(.86, .82, .77), joint * .6 * net_), -.8 * joint * net_ - .15 * h);
}
// Peinture au pochoir sur un sol dur : bords nets, un peu usée. `p` : peinte ou non ; `us` : usure
fn pochoir(dessous: vec3f, peinte: vec3f, m: vec2f, p: f32, us: f32) -> vec4f { let g = bn(m * 34.); let u = bf(m * .9); let k = p * (1. - us * lisse(.6, .74, u + .14 * g)); return vec4f(mix(dessous, peinte * (.88 + .2 * u + .1 * (g - .5)), k), k); }
