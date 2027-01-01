// La peau, les vêtements, les yeux et les poils des animaux de Paf. Une seule matière : `genre` dit ce qu'on voit en chaque point (voir modeles/mod.rs).
// os[62] : le visage. [0] paupières droite et gauche, inclinaison, plissement ; [1] regard, pupille, rire ; [2] bouche ouverte, sourire, largeur, nombre de couches ; [3] air dans les poils
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f, @location(1) @interpolate(perspective, centroid) n: vec3f, @location(2) @interpolate(perspective, centroid) c: vec4f, @location(3) b: vec3f, @location(4) @interpolate(perspective, centroid) t: vec3f, @location(5) @interpolate(perspective, centroid) d: vec4f, @location(6) @interpolate(flat) genre: u32, @location(7) uv: vec3f, @location(8) @interpolate(flat) camp: vec3f }
const LONG = .08;
struct Peau { m: vec3f, n: vec3f, t: vec3f }
fn porter(e: E, h: f32) -> Peau {
  let q = os[e.os.x] * e.poids.x + os[e.os.y] * e.poids.y + os[e.os.z] * e.poids.z + os[e.os.w] * e.poids.w; var p = (q * vec4f(e.position, 1.)).xyz; let n = normalize((q * vec4f(e.normale, 0.)).xyz); var t = (q * vec4f(e.poil.xyz * 2. - 1., 0.)).xyz;
  if (h > 0.) { let l = e.poil.w * LONG; let air = os[62][3].xyz; var d = t * 1.15 + air + vec3f(0., -.16, 0.); d -= n * min(dot(d, n), 0.); p += normalize(n * (1. - .32 * h) + d * h) * l * h; t = normalize(n * (1. - .32 * h) + d * 2. * h); } return Peau(p, n, t);
}
@vertex fn vs(e: E) -> S { let h = HAUTEUR; let q = porter(e, h); var s: S; s.m = q.m; s.n = q.n; s.t = q.t; s.ecran = V.vp * vec4f(q.m, 1.); s.c = vec4f(e.couleur.rgb * e.couleur.rgb, e.couleur.a); s.b = e.position; s.d = vec4f(h, (f32(e.genre.y) / 255. - .5) * .1 + .004, e.poil.w, 0.); s.genre = e.genre.x; s.uv = e.poil.xyz * 2. - 1.; s.camp = objets[RANG].divers.rgb; return s; }
@vertex fn vsOmbre(e: E) -> @builtin(position) vec4f { return V.ombre * vec4f(porter(e, 0.).m, 1.); }

fn h3(q: vec3f) -> vec3f { var p = fract(q * vec3f(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
/// la lumière sur une matière douce : `trans` laisse passer le contre-jour, `gaine` borde la silhouette
fn lumiereDouce(base: vec3f, n: vec3f, t: vec3f, v: vec3f, m: vec3f, creux: f32, trans: f32, brille: f32) -> vec3f {
  let l0 = V.soleils[0].vers.xyz; let pied = m - l0 * (max(m.y, 0.) / max(l0.y, .2)); var so: f32; if (PELAGE) { so = ombreVive(m, n); } else { so = ombre(m, n); } so *= mix(1., ombreCuite(pied), .8); var c = vec3f(0.); let bord = 1. - max(dot(v, n), 0.);
  for (var i = 0; i < 3; i++) { let l = V.soleils[i].vers.xyz; var k = V.soleils[i].couleur.rgb; if (i == 0) { k *= so; } let nl = dot(n, l); let w = .3; c += base * k * IPI * max((nl + w) / (1. + w), 0.) * mix(vec3f(1.), vec3f(1., .86, .8), .5 - .5 * nl);
    c += (base * .75 + .12) * k * trans * pow(max(dot(-v, l), 0.), 3.) * bord * bord * .85; if (brille > 0.) { let tl = dot(t, normalize(l + v)); let sp = pow(max(1. - tl * tl, 0.), 28.); c += k * brille * sp * max(nl + .25, 0.) * (base * .6 + .1); } }
  let hemi = mix(V.hemiTerre.rgb, V.hemiCiel.rgb, .5 * n.y + .5) * V.ecran.z + mix(V.hemiTerre.rgb, V.hemiCiel.rgb, .5 * n.y + .5) * (1. - V.ecran.z); let doux = ciel(n, 1.) * M.surface.z; let cr = mix(vec3f(creux), pow(vec3f(creux), vec3f(.75, 1., 1.05)), .8);
  c += base * (hemi * IPI + doux + lampes(m, n)) * cr; c += mix(V.sol.rgb, V.haut.rgb, .35) * V.ecran.z * (.3 + .7 * max(n.y, 0.)) * bord * bord * bord * .5 * (base * .8 + .2) * creux; return c;
}
fn cercle(p: vec2f, c: vec2f, r: f32) -> f32 { return length(p - c) - r; }
/// largeur d'un point de l'écran, dans l'unité du dessin en cours : mesurée une fois, hors de tout choix, comme l'exigent les navigateurs
var<private> large: f32;
fn net(d: f32) -> f32 { return clamp(.5 - d / large, 0., 1.); }
/// la patte dessinée dans le dos du maillot
fn empreinte(p: vec2f) -> f32 { let q = vec2f(abs(p.x), p.y); var d = length(vec2f(p.x * .86, p.y + .012)) - .03; d = min(d, cercle(vec2f(p.x * .9, p.y), vec2f(0., .0), .02)); d = min(d, length((q - vec2f(.018, .034)) * vec2f(1.15, .85)) - .0115); return min(d, length((q - vec2f(.043, .014)) * vec2f(1.15, .9)) - .0105); }

fn oeil(s: S, n: vec3f, v: vec3f) -> vec3f {
  let gauche = s.uv.z > 0.; let p = s.uv.xy; let sens = select(-1., 1., gauche); let f = os[62]; let ferme = select(f[0].x, f[0].y, gauche); let r = length(p); let g = vec2f(f[1].x, f[1].y) * .3;
  // blanc, iris qui s'éclaire vers le bas, pupille, deux éclats
  let q = p - g - vec2f(-.07 * sens, 0.); let ir = length(q * vec2f(1.02, .9)); var c = vec3f(1., .965, .93) * (1. - .35 * lisse(.35, 1., p.y + .25)); let iris = mix(M.reglages[3].rgb, M.reglages[3].rgb * .22, lisse(-.55, .5, q.y)); let a = atan2(q.y, q.x); let raies = .88 + .2 * bn(vec2f(a * 7., ir * 3.));
  c = mix(c, iris * raies, net(ir - .8)); c = mix(c, iris * .12, net(abs(ir - .8) - .07)); c = mix(c, vec3f(.012, .007, .01), net(ir - .5 * f[1].z)); c = mix(c, vec3f(.05, .02, .025), lisse(.86, .98, r));
  let el = net(cercle(p, vec2f(-.24, .36) + g * .5, .235)) + .8 * net(cercle(p, vec2f(.3, -.3) + g * .5, .1)); let nette = Surface(c, n, v, .22, 0., 0.); var lu = eclairer(nette, s.m, n) * .95 + c * .12; lu += vec3f(1.15) * min(el, 1.);
  // paupières : celle du haut descend, celle du bas remonte avec le sourire ; fermées de joie, leur trait devient un arc
  let x = p.x * sens; let haut = mix(1.12, -.22, ferme) + f[0].z * x * .55 * (1. - ferme) - .22 * p.x * p.x + f[1].w * ferme * (.62 - 1.1 * p.x * p.x); let bas = mix(-1.15, -.3, max(f[0].w, ferme)) - .3 * p.x * p.x * (1. - 2. * f[0].w) + f[1].w * ferme * (.62 - 1.1 * p.x * p.x);
  let pa = max(net(haut - p.y), net(p.y - bas)); let trait_ = max(net(abs(p.y - haut) - .085) * step(haut, 1.05), net(abs(p.y - bas) - .06) * step(-1.05, bas) * .7); let peau = M.reglages[2].rgb; lu = mix(lu, lumiereDouce(peau, n, s.t, v, s.m, .85, 0., 0.), pa); return mix(lu, vec3f(.035, .015, .018), max(trait_ * lisse(1.02, .9, r), 0.));
}
/// la bouche, dessinée sur le museau : couverture, puis couleur
fn bouche(b: vec3f, f: mat4x4f) -> vec4f {
  let q = b - M.reglages[0].xyz; let r = M.reglages[1]; if (q.z < r.z) { return vec4f(0.); } let ouvert = f[2].x; let l = r.y * f[2].z; let x = abs(q.x); let u = x / l; let y0 = r.x; let arc = y0 + (f[2].y * 1.1 - .1) * r.w * u * u - r.w * .22 * (1. - lisse(0., .4, u));
  let bout = lisse(1.03, .97, u); let ligne = net(abs(q.y - arc) - .0024 * (1.25 - .5 * u)) * bout; let sillon = net(x - .0021) * step(arc, q.y) * step(q.y, y0 + r.w * 1.6);
  let bas = arc - ouvert * r.w * 2.6 * sqrt(max(1. - u * u, 0.)); let trou = net(q.y - arc) * net(bas - q.y) * step(.02, ouvert) * bout; var c = vec3f(.045, .015, .018); let langue = net(length(vec2f(q.x / l * 1.35, (q.y - bas) / (r.w * 1.7 * ouvert + .001))) - .62); var dedans = mix(vec3f(.16, .02, .03), vec3f(.82, .2, .22), langue); dedans = mix(dedans, vec3f(1., .97, .92), net(arc - .0055 - q.y) * step(.25, ouvert) * step(u, .72));
  return vec4f(mix(c, dedans, trou * (1. - ligne)), max(max(ligne, sillon), trou));
}
@fragment fn fs(s: S) -> @location(0) vec4f { return sain(peint(s)); }
fn peint(s: S) -> vec4f {
  let v = normalize(V.oeil.xyz - s.m); var n = normalize(s.n); let g = s.genre; let h = s.d.x; var base = s.c.rgb; let creux = s.c.a; var c: vec3f; var alpha = 1.; let fb = fwidth(s.b); let fu = fwidth(s.uv.xy); large = max(max(fb.x, max(fb.y, fb.z)), 1e-5);
  if (PELAGE) {
    if (s.d.y > 0.) { discard; }
    // chaque poil est une petite cellule de l'espace au repos ; les poils se rassemblent en mèches
    // les mèches : de l'espace tordu deux fois, à des pas sans rapport ; plus simple, il dessinait des carreaux sur les oreilles
    let mp = s.b * 47.; let mo = mp + 2.1 * sin(mp.zxy * .37 + 1.9 * sin(mp.yzx * .23)); let mq = mo + .9 * sin(mo.yzx * .83 + mo.z); let me = .5 + .3 * sin(mq.yzx * 1.7 + 1.6 * sin(mq.zxy * 1.3)) + .2 * sin(mq.zxy * 3.1 + 1.2 * sin(mq * 2.3)); let w = s.b * 285. + .5 * sin(s.b.yzx * 90.); let k = h3(floor(w)); let d = length(fract(w) - .5 - (k - .5) * .5); let taille = .5 + .32 * me.x + .3 * k.x; let br = .66 * (1. - h / taille) - d; let loin = lisse(.35, 1.1, large * 285.);
    // de loin, un poil est plus fin qu'un point de l'écran : ce qui reste est la part de surface qu'il couvre, mèche par mèche
    let ta = .42 + mix(.5, .28, loin) * (me.x - .5) + .25; let part = clamp((ta - h) * 3.2, 0., 1.) * mix(1., .8, h); alpha = mix(clamp(br / max(large * 285., .03) + .5, 0., 1.), part, loin);
    if (g == 6u) { alpha *= 1. - bouche(s.b, os[62]).a; } if (alpha < .1 || s.d.z < .02) { discard; }
    base *= mix(.62, 1.1, h) * mix(.86 + .2 * k.y + .1 * me.y, .88 + .2 * me.y, loin); n = normalize(n + (k - .5) * .5 + (me - .5) * .25); c = lumiereDouce(base, n, normalize(s.t), v, s.m, mix(creux * creux, min(1., creux + .25), h), .35 + h, .10 * h);
  } else if (g == 5u) { large = max(max(fu.x, fu.y), 1e-5); c = oeil(s, n, v); }
  else if (g <= 1u && s.d.y > 0.) {
    // maillot en maille : couleur du camp, liserés clairs, bande sur les côtés, empreinte dans le dos
    let camp = s.camp; let raies = M.reglages[3].w; let seconde = unpack4x8unorm(bitcast<u32>(M.reglages[2].w)).rgb; if (raies > 0.) { base = mix(camp, seconde * seconde, net((abs(fract(s.b.y * raies) - .5) - .25) / raies)); } else {
    base = mix(camp, camp * .72, lisse(.62, .44, s.b.y)); base = mix(base, vec3f(.97, .95, .9), net(abs(abs(s.b.z - .004) - .03) - .009) * step(.08, abs(s.b.x)) * step(s.b.y, .68)); if (s.b.z < 0.) { base = mix(base, vec3f(.98, .96, .92), net(empreinte(vec2f(s.b.x, s.b.y - .578) / 1.25))); } base = mix(base, vec3f(.98, .96, .92), net(s.d.y - .0088)); }
    let tr = s.b.xy * vec2f(230., 170.); let fin = lisse(.9, .3, large * 230.); let maille = sin(tr.x * 3.1416 + 1.57 * floor(tr.y)) * sin(tr.y * 6.2832); n = normalize(n + s.t * 0. + vec3f(maille * .06, 0., maille * .05) * fin); base *= 1. + .07 * maille * fin; c = lumiereDouce(base, n, s.t, v, s.m, creux, .12, 0.);
  } else if (g == 4u) { let camp = s.camp; let k = h3(floor(s.b * 420.)); let pres = lisse(.8, .2, large * 420.); n = normalize(n + (k - .5) * .9 * pres); base = mix(camp, vec3f(1.), .06) * (1. - .22 * pres * k.x); c = lumiereDouce(base, n, s.t, v, s.m, creux, .3, 0.); }
  else if (g == 7u) { let q = s.b * 210.; let fin = lisse(.9, .3, large * 210.); let maille = sin(q.x + 1.57 * floor(q.y * .5)) * sin(q.y * 2.) + .6 * sin(q.z * 1.3) * sin(q.y * 2.); n = normalize(n + vec3f(maille * .05, 0., maille * .05) * fin); c = lumiereDouce(base * (1. + .05 * maille * fin), n, s.t, v, s.m, creux, .12, 0.); }
  else if (g == 2u) { let k = h3(floor(s.b * 700.)); n = normalize(n + (k - .5) * .12); c = eclairer(Surface(base, n, v, .3, 0., .02), s.m, n) + base * .1; }
  else { base *= .72 + .2 * step(s.d.z, .02); if (g == 6u) { let q = bouche(s.b, os[62]); base = mix(base, q.rgb, q.a); } c = lumiereDouce(base, n, s.t, v, s.m, creux, 0., 0.); }
  if (BRUME) { c = embrumer(c, s.m); } return vec4f(c, select(recul(s.ecran), alpha, PELAGE));
}
