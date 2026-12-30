// Le ciel d'un lieu à l'heure qu'il est, commun au fond, aux reflets et à la lumière du ciel. Ajouté à base.wgsl quand le jeu a plusieurs heures (heures.rs).
// d : direction ; r : de 0, vu tel quel, à 1, étalé comme le reçoit une face mate
fn airDe(d: vec3f, r: f32) -> vec3f {
  let y = d.y; let e = r * .5; var c = mix(V.bas3.rgb, V.milieu3.rgb, lisse(-e, .24 + e, y)); c = mix(c, V.haut3.rgb, lisse(.12 - e, .62 + e * .8, y)); c = mix(c, V.terre3.rgb, lisse(.02 + e * .5, -.12 - e, y));
  let a = max(dot(d, V.astre.xyz), 0.); c += V.halo.rgb * (pow(a, mix(6., 2., r)) * mix(.24, .16, r) + pow(a, 40.) * .35 * (1. - r));
  return mix(c, vec3f(dot(c, vec3f(.35, .35, .3))), .5 * r * V.haut3.w); // la nuit, un ciel tout bleu laisserait le bois et les fourrures noirs
}
