// La peinture sur la carte graphique. D : couleur de la surface (et part couverte) ; M : matière (relief, peinture fraîche, paillettes, poudre ou buée essuyée) ; A : aquarelle encore mouillée (pigment, eau) ; S : le support nu (couleur, grain).
// u.v[0] : largeur et hauteur de la feuille en unités, puis deux points de l'image
fn h21(q: vec2f) -> f32 { var p = fract(q * vec2f(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
fn n2(p: vec2f) -> f32 { let i = floor(p); var f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2f(1., 0.)), f.x), mix(h21(i + vec2f(0., 1.)), h21(i + vec2f(1., 1.)), f.x), f.y); }
fn fbm(q: vec2f) -> f32 { var p = q; var s = 0.; var a = .5; for (var i = 0; i < 5; i++) { s += a * n2(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
// mélange de pigments : jaune et bleu font du vert
fn mel(x: vec3f, y: vec3f, k: f32) -> vec3f { let a = max(x, vec3f(.012)); let b = max(y, vec3f(.012)); return mix(mix(a, b, k), exp(mix(log(a), log(b), k)), .8); }
fn dim() -> vec2f { return u.v[0].xy; }
fn cadre(v: vec2f) -> vec4f { return vec4f(v.x * 2. - 1., 1. - v.y * 2., 0., 1.); }

// ── La trace laissée par un outil en un point : une recette par matière. t0 : S ; t1 : les motifs du tampon ; v[1] : boit, flou, points par unité
struct Trait { @builtin(position) p: vec4f, @location(0) q: vec2f, @location(1) s: vec2f, @location(2) d: vec4f, @location(3) a: vec2f }
@vertex fn trait_(@builtin(vertex_index) i: u32, @location(0) a: vec4f, @location(1) d: vec4f) -> Trait { let q = (vec2f(f32(i & 1u), f32(i >> 1u)) * 2. - 1.) * 1.3; let s = a.xy + q * a.z; return Trait(cadre(s / dim() + .5), q, s, d, vec2f(a.w, a.z)); }
fn grain(s: vec2f) -> f32 { return lu(t0, s / dim() + .5).a; }
fn rendu(a: f32) -> vec4f { if (!(a > .001)) { discard; } return vec4f(a); }
// le crayon n'accroche que les bosses du papier ; appuyé, il descend dans les creux
@fragment fn crayon(t: Trait) -> @location(0) vec4f { let s = t.s; let P = t.a.x; let f = n2(s * vec2f(64., 57.)) * .45 + n2(s * 128.) * .55; let se = mix(.58, .2, P); let g = smoothstep(se - .12, se + .3, grain(s) * .46 + f * .54); return rendu((1. - smoothstep(.3, 1., length(t.q))) * g * mix(.2, .62, P)); }
@fragment fn craie(t: Trait) -> @location(0) vec4f { let s = t.s; let P = t.a.x; let f = n2(s * vec2f(46., 52.)) * .5 + n2(s * 118.) * .5; let se = mix(.57, .33, P); let g = smoothstep(se - .05, se + .3, grain(s) * .4 + f * .6); let b = length(t.q) + (n2(s * 26. + t.d.z * 9.) - .5) * .22; return rendu((1. - smoothstep(.62, 1.02, b)) * g * mix(.24, .6, P)); }
@fragment fn feutre(t: Trait) -> @location(0) vec4f { let s = t.s; let fi = n2(s * vec2f(38., 64.)) * .6 + n2(s * vec2f(150., 90.)) * .4; let b = length(t.q) + (fi - .5) * u.v[1].x; return rendu((1. - smoothstep(1. - u.v[1].y / t.a.y, 1., b)) * (.95 + .05 * fi) * mix(.93, 1., t.a.x)); }
@fragment fn eau(t: Trait) -> @location(0) vec4f { let b = length(t.q) + (n2(t.s * 8.) - .5) * .3 + (grain(t.s) - .5) * .22; return rendu(1. - smoothstep(.72, 1., b)); }
@fragment fn goutte(t: Trait) -> @location(0) vec4f { let an = atan2(t.q.y, t.q.x); let b = length(t.q) * (1. + .07 * sin(an * 3. + t.d.z * 20.) + .035 * sin(an * 5. + t.d.z * 50.)); return rendu(1. - smoothstep(.86 - u.v[1].y / t.a.y, .92, b)); }
fn dans(t: Trait) -> vec2f { return vec2f(dot(t.q, t.d.xy), dot(t.q, vec2f(-t.d.y, t.d.x))); }
@fragment fn gomme(t: Trait) -> @location(0) vec4f { return rendu((1. - smoothstep(.6, 1., length(dans(t) * vec2f(1., .92)))) * (.22 + .3 * t.a.x) * (.72 + .28 * grain(t.s))); }
@fragment fn eponge(t: Trait) -> @location(0) vec4f { let q = t.q; let po = smoothstep(.2, .52, n2(q * 4. + 3.) * .6 + n2(q * 9.) * .4); return rendu((1. - smoothstep(.74, 1., length(q) + (n2(q * 3.) - .5) * .2)) * (.18 + .62 * po) * .5); }
@fragment fn tampon(t: Trait) -> @location(0) vec4f { let m = dans(t) * .5 + .5; let l = log2(max(1., 256. / (2. * t.a.y * u.v[1].z))); let c = clamp(m, vec2f(.01), vec2f(.99)); let k = textureSampleLevel(t1, lisse, vec2f((c.x + t.d.w) / 8., c.y), l).r * step(abs(m.x - .5), .49) * step(abs(m.y - .5), .49); let w = n2(t.s * 7. + t.d.z * 30.) * .6 + n2(t.s * 34.) * .4; return rendu(smoothstep(.25, .6, k) * smoothstep(.02, .34, w * .68 + grain(t.s) * .16 + .16 * t.a.x)); }
@fragment fn paillette(t: Trait) -> @location(0) vec4f { let c = floor(t.s * 58.); let l = fract(t.s * 58.) - .5; let e = length(t.q); let n = h21(c + floor(t.d.z * 97.)); return rendu(step(1. - .2 * t.a.x * (1. - e * e), n) * step(e, 1.) * step(max(abs(l.x), abs(l.y)), .46)); }
@fragment fn lisse_(t: Trait) -> @location(0) vec4f { return rendu(1. - smoothstep(.6, 1., length(t.q) + (n2(t.s * 20.) - .5) * .12)); }

// ── Du masque à la feuille. t0 D, t1 M, t2 S, t3 et t4 : le masque avant, après ; v[1] couleur, couvre ; v[2] force, vitre, mode ; v[3] matière
struct Deux { @location(0) a: vec4f, @location(1) b: vec4f }
@fragment fn poser(e: Plein) -> Deux {
  let v = e.v; let avant = lu(t3, v).r; let d = clamp((lu(t4, v).r - avant) / max(1. - avant, .004), 0., 1.); var D = lu(t0, v); var M = lu(t1, v); let S = lu(t2, v); let c = u.v[1].rgb; let force = u.v[2].x; let vitre = u.v[2].y > .5; let mode = u.v[2].z; let mt = u.v[3];
  if (mode < .5) { D = vec4f(mix(D.rgb, mix(D.rgb * c, c, u.v[1].w), d * force), D.a + (1. - D.a) * d * force); M = vec4f(mix(M.r, select(mt.x * (.75 + .25 * S.a), M.r, mt.x < 0.), d), mix(M.g, mt.y, d), M.b * (1. - d * mt.w), mix(M.a, select(mt.z, 1., vitre), d)); }
  else if (mode < 1.5) { D = vec4f(mix(D.rgb, S.rgb, d * force), D.a * (1. - d * force)); M = vec4f(M.rgb * (1. - d * force), mix(M.a, select(M.a * (1. - force), 1., vitre), d)); }
  else { let n = floor(v * vec2f(1900., 1500.) / 7.); D = vec4f(mix(D.rgb, mix(c, vec3f(1., .96, .86), .12 + .3 * h21(n)), d), max(D.a, d)); M = vec4f(max(M.r, d * .3), mix(M.g, 0., d), max(M.b, d), select(M.a, max(M.a, d), vitre)); }
  return Deux(D, M);
}

// ── Le pinceau : 64 poils, chacun porte sa couleur et sa charge ; ils ramassent la peinture fraîche et la reposent plus loin. v[1] a, b ; v[2] sens des poils, travers ; v[3] rayon, rang, prend, perte ; v[4] poudre, vide, met, force ; v[5] source
@fragment fn prise(e: Plein) -> @location(0) vec4f { // t0 poils, t1 D, t2 M
  let v = e.v; let rang = u.v[3].y; let vide = u.v[4].y > .5; let x = (v.x - .5) * 2.; let j = h21(vec2f(floor(v.x * 64.), 3.)); var B = lu(t0, vec2f(v.x, (rang + .5) / 8.)); let met = u.v[4].z; let src = u.v[5];
  if (met > 0.) { let w = clamp(met * (.75 + .5 * j), 0., 1.); return vec4f(mel(B.rgb, src.rgb, select(w, 1., B.a < .02 && !vide)), mix(B.a, src.a, select(w, 1., met >= .99))); }
  let r = u.v[3].x; let prend = u.v[3].z; let perte = u.v[3].w; let p = (u.v[1].zw + u.v[2].zw * x * r * .92 + u.v[2].xy * r * (j - .1) * .5) / dim() + .5; let D = lu(t1, p); let M = lu(t2, p); let dedans = step(abs(p.x - .5), .5) * step(abs(p.y - .5), .5); let mob = clamp(max(M.g, M.a * u.v[4].x), 0., 1.) * smoothstep(0., .25, D.a) * dedans;
  if (vide) { return vec4f(mel(B.rgb, D.rgb, select(clamp(mob * prend * (1.1 - B.a * .4), 0., 1.), 1., B.a < .02)), mix(B.a, mob, select(perte * 6., .45, mob > B.a))); }
  return vec4f(mel(B.rgb, D.rgb, mob * prend * (1.15 - B.a * .6)), max(0., B.a - perte * (.6 + .8 * j) + mob * perte * .5));
}
struct Ruban { @builtin(position) p: vec4f, @location(0) s: vec2f }
@vertex fn ruban(@builtin(vertex_index) i: u32) -> Ruban { let q = vec2f(f32(i & 1u), f32(i >> 1u)) * 2. - 1.; let a = u.v[1].xy; let b = u.v[1].zw; let r = u.v[3].x; let s = (a + b) * .5 + u.v[2].xy * q.x * (length(b - a) * .5 + r * 1.25) + u.v[2].zw * q.y * r * 1.25; return Ruban(cadre(s / dim() + .5), s); }
struct Poil { B: vec4f, o: f32, cr: f32 }
fn poil(s: vec2f) -> Poil { // t0 S, t1 poils
  let a = u.v[1].xy; let r = u.v[3].x; let vide = u.v[4].y > .5; let force = u.v[4].w; let p = s - a; let al = dot(p, u.v[2].xy); let la = dot(p, u.v[2].zw) / r; let l = length(u.v[1].zw - a); let ax = select(select(0., al - l, al > l), al, al < 0.); let w = clamp(la * .5 + .5, .008, .992); let j = h21(vec2f(floor(w * 64.), 7.)); let e = sqrt(la * la + ax * ax / (r * r));
  let B = lu(t1, vec2f(w, (u.v[3].y + .5) / 8.)); let g = grain(s); let cr = n2(vec2f(w * 21., 3.)) * .62 + n2(vec2f(w * 47., 9.)) * .38; let bord = 1. - smoothstep(.8, 1., e + (j - .5) * .24);
  if (vide) { return Poil(B, B.a * force * (1. - smoothstep(.35, 1., e)), cr); } let sec = 1. - B.a; let d = B.a * 1.5 + (g - .5) * (.25 + 1.5 * sec) - cr * (.18 + .8 * sec) - sec * .12; return Poil(B, smoothstep(0., .26, d) * bord * step(.004, B.a) * force, cr);
}
@fragment fn poilD(e: Ruban) -> @location(0) vec4f { let q = poil(e.s); if (!(q.o >= .003)) { discard; } return vec4f(q.B.rgb, q.o); }
@fragment fn poilM(e: Ruban) -> @location(0) vec4f { let q = poil(e.s); if (!(q.o >= .003)) { discard; } let vide = u.v[4].y > .5; return vec4f(select((.3 + .7 * q.cr) * (.35 + .65 * q.B.a), .12, vide), select(1., .7, vide), 0., q.o * select(1., .35, vide)); }

// ── L'aquarelle : l'eau s'étale par capillarité, emporte le pigment et sèche d'abord sur les bords
@fragment fn verser(e: Plein) -> @location(0) vec4f { let d = max(0., lu(t2, e.v).r - lu(t1, e.v).r); let A = lu(t0, e.v); return vec4f(A.rgb + d * u.v[2].x * -log(max(u.v[1].rgb, vec3f(.02))), min(1.5, A.a + d * u.v[1].w)); }
@fragment fn couler(e: Plein) -> @location(0) vec4f { // t0 A, t1 S ; v[1] : pente, sèche, boire
  let v = e.v; let px = u.v[0].zw; let pente = u.v[1].x; let A = lu(t0, v); let h = lu(t1, v).a; let w = A.a; var mi = w; let p = A.rgb; var N = A;
  for (var i = 0; i < 4; i++) { let o = select(select(select(vec2f(0., -1.), vec2f(0., 1.), i == 2), vec2f(-1., 0.), i == 1), vec2f(1., 0.), i == 0); let B = lu(t0, v + o * px); let hn = lu(t1, v + o * px).a; let wn = B.a; mi = min(mi, wn);
    let haut = max(w, wn); let bas = min(w, wn); let seuil = select(smoothstep(.34, .6, haut - select(h, hn, wn > w) * .22) * u.v[1].z, 1., bas > .03); let ouvre = seuil * smoothstep(.02, .25, haut);
    var f = (wn - w + (hn - h) * .16 * bas) * .17 * ouvre; f += o.y * pente * .16 * select(w * smoothstep(.45, .9, w), wn * smoothstep(.45, .9, wn), o.y > 0.);
    f = clamp(f, -w * .22, wn * .22); N.a += f; let q = select(p * f / max(w, .02), B.rgb * f / max(wn, .02), f > 0.) + (B.rgb - p) * .075 * min(1., bas * 1.4); N = vec4f(N.rgb + q, N.a); }
  let bord = smoothstep(0., .35, w - mi); N.a = max(0., N.a - u.v[1].y * (1. + bord * 5.)); if (N.a <= 0. && max(N.r, max(N.g, N.b)) < .004) { return vec4f(0.); } return max(N, vec4f(0.));
}
fn taux(w: f32) -> f32 { return mix(.5, .022, smoothstep(0., .3, w)); }
@fragment fn secher(e: Plein) -> @location(0) vec4f { let A = lu(t0, e.v); let d = A.rgb * taux(A.a); return vec4f(exp(-d), min(1., max(d.r, max(d.g, d.b)) * 2.)); }
@fragment fn reste(e: Plein) -> @location(0) vec4f { let A = lu(t0, e.v); return vec4f(A.rgb * (1. - taux(A.a)), A.a); }
@fragment fn finir(e: Plein) -> @location(0) vec4f { return vec4f(exp(-lu(t0, e.v).rgb), 1.); }
// la gouache sèche peu à peu
@fragment fn vieillir() -> @location(0) vec4f { return vec4f(1., .965, 1., 1.); }

// ── Garder, reprendre, revenir en arrière. v[1] : le coin et la taille du morceau, de 0 à 1
@fragment fn zero() -> @location(0) vec4f { return vec4f(0.); }
@fragment fn nu(e: Plein) -> @location(0) vec4f { return vec4f(lu(t0, e.v).rgb, 0.); }
@fragment fn coder(e: Plein) -> Deux { let p = u.v[1].xy + e.v * u.v[1].zw; let D = lu(t0, p); return Deux(vec4f(sqrt(clamp(D.rgb * exp(-lu(t2, p).rgb), vec3f(0.), vec3f(1.))), D.a), clamp(lu(t1, p), vec4f(0.), vec4f(1.))); }
@fragment fn decoder(e: Plein) -> Deux { let p = (e.v - u.v[1].xy) / u.v[1].zw; let D = lu(t0, p); return Deux(vec4f(D.rgb * D.rgb, D.a), lu(t1, p)); }
// le dessin gardé d'une visite à l'autre : deux images sans transparence
@fragment fn garder(e: Plein) -> @location(0) vec4f { let D = lu(t0, e.v); let M = lu(t1, e.v); if (u.v[1].x < .5) { return vec4f(sqrt(clamp(D.rgb * exp(-lu(t2, e.v).rgb), vec3f(0.), vec3f(1.))), 1.); } return vec4f(clamp(M.r, 0., 1.), D.a, floor(clamp(M.a, 0., 1.) * 127.) / 255. + select(0., .502, M.b > .5), 1.); }
@fragment fn remettre(e: Plein) -> Deux { let A = lu(t0, e.v); let B = lu(t1, e.v); let g = step(.5, B.b); return Deux(vec4f(A.rgb * A.rgb, B.g), vec4f(B.r, 0., g, clamp((B.b - g * .502) * 2.008, 0., 1.))); }
// l'image à emporter : le dessin, son grain et son relief, sous une lumière égale. t3 S, t4 le jardin ; v[1] relief, vitre, galet
fn ha(p: vec2f) -> f32 { let M = lu(t1, p); return lu(t3, p).a * u.v[1].x * (1. - min(M.r * 1.15, .8)) * .016 + M.r * .062; }
@fragment fn tirage(e: Plein) -> @location(0) vec4f {
  let v = e.v; let o = u.v[0].zw * .6; let D = lu(t0, v); let M = lu(t1, v); var c = D.rgb * exp(-lu(t2, v).rgb); var g = vec2f(ha(v + vec2f(o.x, 0.)) - ha(v - vec2f(o.x, 0.)), ha(v + vec2f(0., o.y)) - ha(v - vec2f(0., o.y))) / (2. * o * dim()); g /= 1. + length(g) * .6; let n = normalize(vec3f(-g, 1.)); let l = dot(n, normalize(vec3f(-.5, .6, 1.1))) / .815; c *= mix(1., l, .75) * 1.04; c += pow(max(dot(n, normalize(vec3f(-.3, .35, 1.))) - .2, 0.) / .8, 40.) * .05 * smoothstep(.1, .4, M.r);
  if (M.b > .3) { let k = h21(floor(v * dim() * 58.)); c = c * (.75 + .5 * k) + pow(k, 9.) * .8; }
  if (u.v[1].y > .5) { let b = (1. - smoothstep(.15, .85, M.a)) * (.8 + .12 * fbm(v * dim() * 1.1)); let mo = textureSampleLevel(t4, lisse, v, 5.).rgb * .42 + vec3f(.36, .40, .45); c = mix(mix(lu(t4, v).rgb, mo, b), c, D.a * (1. - .22 * (1. - min(1., M.r * 4.)))); }
  if (u.v[1].z > .5) { let q = (v - .5) * vec2f(1., -1.); let a = atan2(q.y, q.x); let r = length(q) * 2. / (.99 * (1. + .035 * sin(a * 2. + .7) + .03 * sin(a * 3. + 2.1) + .012 * sin(a * 5.))); let f = vec3f(.86, .79, .67) * (1. - .35 * exp(-max(r - 1., 0.) * 16.)); c = mix(c * (1. - .35 * pow(min(r, 1.), 6.)), f, smoothstep(.994, 1.004, r)); }
  return vec4f(pow(clamp(c, vec3f(0.), vec3f(1.)), vec3f(1. / 2.2)), 1.);
}

// ── Les six supports nus : couleur, grain. v[1].x : lequel
@fragment fn support(e: Plein) -> @location(0) vec4f {
  let p = (e.v - .5) * dim() + 31.; var c = vec3f(0.); var h = 0.;
  switch (i32(u.v[1].x)) {
    case 0: { var g = n2(p * 11.) * .42 + n2(p * 23. + 7.) * .34 + n2(p * 52.) * .24; g = smoothstep(.2, .8, g); let fi = n2(p * vec2f(3., 90.)) * n2(p * vec2f(70., 4.) + 9.); c = vec3f(.895, .868, .80) * (.955 + .05 * g) + (fbm(p * 1.3) - .5) * .02; c -= smoothstep(.62, .8, fi) * .035; h = g; }
    case 1: { let on = .5 + .5 * cos(p.x * 41.); let fi = n2(p * vec2f(9., 120.)) * .5 + n2(p * vec2f(130., 14.) + 5.) * .5; c = mix(vec3f(.52, .325, .155), vec3f(.60, .395, .205), fi * .7 + .3 * fbm(p * 2.)); c *= .93 + .07 * on; c = mix(c, vec3f(.30, .17, .08), smoothstep(.74, .9, n2(p * vec2f(19., 64.)) * .6 + n2(p * 41.) * .4) * .26); c = mix(c, vec3f(.78, .60, .40), smoothstep(.72, .88, n2(p * vec2f(66., 23.) + 40.) * .6 + n2(p * 37. + 9.) * .4) * .22); h = .34 + .2 * on + .34 * fi; }
    case 2: { let q = p * 23. + (fbm(p * 2.) - .5) * .5; let t = abs(fract(q) - .5) * 2.; let ch = fract((floor(q.x) + floor(q.y)) * .5); let a = sqrt(1. - t.x * t.x * .92); let b = sqrt(1. - t.y * t.y * .92); var g = select(b * (.62 + .38 * (1. - t.x * t.x)), a * (.62 + .38 * (1. - t.y * t.y)), ch > .25); g *= .86 + .28 * n2(vec2f(floor(q.x) * .7, q.y * .13)) * n2(vec2f(q.x * .13, floor(q.y) * .7) + 4.) * 2.; c = vec3f(.89, .872, .825) * (.90 + .1 * g); h = clamp(g * .9, 0., 1.); }
    case 3: { let g = n2(p * 48.) * .5 + n2(p * 105.) * .5; let tr = fbm(p * vec2f(.5, 1.6) + vec2f(3., p.x * .25)); let vo = fbm(vec2f(p.x * .7 + p.y * .3, p.y * 7.)); c = mix(vec3f(.010, .036, .029), vec3f(.021, .060, .049), tr); c += vec3f(.05, .056, .053) * smoothstep(.42, .8, tr) * smoothstep(.35, .7, vo) * .55; h = .25 + .5 * g; }
    case 4: { c = vec3f(.93); h = .62 + .1 * n2(p * 30.); }
    default: { let g = n2(p * 60.) * .5 + n2(p * 130.) * .5; let t = fbm(p * .8 + 4.); c = mix(vec3f(.46, .455, .45), vec3f(.66, .645, .61), t); c = mix(c, vec3f(.17, .18, .2), smoothstep(.74, .82, n2(p * 37.)) * .55); c = mix(c, vec3f(.86, .85, .82), smoothstep(.76, .84, n2(p * 51. + 20.)) * .6); let ve = abs(p.y * .8 + p.x * .42 + (fbm(p * 1.1) - .5) * 1.7 - 1.1); c = mix(c, vec3f(.88, .86, .82), (1. - smoothstep(.03, .10, ve)) * .75); c = mix(c, vec3f(.88, .86, .82), (1. - smoothstep(0., .03, abs(ve - .32))) * .5); h = .28 + .5 * g; }
  }
  return vec4f(c, h);
}

// ── Le jardin derrière la vitre : lumières floues, branches, crépuscule
fn tombe(a: f32, b: f32, x: f32) -> f32 { return 1. - smoothstep(b, a, x); } // smoothstep(a, b, x) quand a > b
@fragment fn jardin(e: Plein) -> @location(0) vec4f {
  let v = e.v; let p = v * vec2f(1.333, 1.); var c = mix(vec3f(.95, .36, .20), vec3f(.12, .13, .42), smoothstep(.28, .86, v.y + .1 * fbm(p * 3.))); let y = (v.y - .36) * 6.; c = mix(c, vec3f(1., .62, .30), exp(-y * y) * .7);
  let col = .30 + .10 * fbm(vec2f(p.x * 2.6, 1.)) + .035 * n2(vec2f(p.x * 22., 3.)); c = mix(c, vec3f(.10, .09, .26), tombe(.012, -.012, v.y - col - .09) * .85); c = mix(c, vec3f(.022, .045, .10), tombe(.015, -.015, v.y - col + .02));
  c = mix(c, vec3f(.012, .03, .05) + .02 * fbm(p * 9.), tombe(.02, -.05, v.y - .16 - .05 * fbm(vec2f(p.x * 7., 8.))));
  for (var i = 0; i < 34; i++) { let f = f32(i); let a = h21(vec2f(f, 1.)); let b = h21(vec2f(f, 2.)); let d = h21(vec2f(f, 3.)); let q = vec2f(a * 1.333, .05 + .36 * b * b + .06 * d); let r = .012 + .032 * d; let l = length(p - q) / r; let k = (1. - smoothstep(.86, 1., l)) * (.55 + .45 * smoothstep(.5, .95, l)); var co = vec3f(1., .85, .55); if (d < .35) { co = vec3f(1., .62, .22); } else if (d < .6) { co = vec3f(1., .32, .30); } else if (d < .8) { co = vec3f(.35, .85, .75); } c += co * k * (.35 + .5 * b); }
  let l = p - vec2f(1.02, .80); c = mix(c, vec3f(1.25, 1.12, .86), 1. - smoothstep(.062, .068, length(l))); c += vec3f(.5, .42, .4) * exp(-dot(l, l) * 26.) * .5; for (var i = 0; i < 40; i++) { let f = f32(i); let q = vec2f(h21(vec2f(f, 7.)) * 1.333, .58 + .42 * h21(vec2f(f, 8.))); c += vec3f(1., .95, .85) * tombe(.0045, 0., length(p - q)) * .9; }
  return vec4f(c * .82, 1.);
}

// ── Le soleil à travers la fenêtre : carreaux et feuillage, projetés par la lumière. v[1] : temps, jour ou nuit
fn car(p: vec2f, c: vec2f, d: vec2f, f: f32) -> f32 { let q = abs(p - c) - d; return (1. - smoothstep(-f, f, q.x)) * (1. - smoothstep(-f, f, q.y)); }
@fragment fn fenetre(e: Plein) -> @location(0) vec4f {
  let v = e.v; let t = u.v[1].x; var p = v - .5; let a = -.34; p = vec2f(cos(a) * p.x + sin(a) * p.y, -sin(a) * p.x + cos(a) * p.y);
  var w = 0.; for (var i = 0; i < 3; i++) { for (var j = 0; j < 2; j++) { w = max(w, car(p, vec2f((f32(i) - 1.) * .285, (f32(j) - .5) * .36), vec2f(.124, .158), .022)); } }
  let q = p * 7. + vec2f(sin(t * .5 + p.y * 5.) * .22, cos(t * .37 + p.x * 4.) * .18); let br = smoothstep(.5, .62, fbm(q * .55 + 3.) + .32 * (p.x * 1.1 + p.y * 1.4)); let f = fbm(q * 1.7 + vec2f(sin(t * .9) * .12, 0.)); let feu = 1. - br * smoothstep(.36, .56, f) * .72;
  let ce = 1. - smoothstep(.17, .36, length((v - .5) * vec2f(.95, 1.1))); let jour = mix(.17 + .83 * w * feu, .86 + .14 * w * feu, ce * .9); let nuit = .03 + .97 * pow(1. - smoothstep(.12, .47, length(v - .5)), 1.35); return vec4f(vec3f(mix(jour, nuit, u.v[1].y)), 1.);
}

// ── Le bois, calculé une fois. v[1] taille en unités, largeur d'une planche (0 : une seule pièce), graine ; v[2] à v[4] clair, moyen, foncé ; v[2].w : relief
@fragment fn bois(e: Plein) -> @location(0) vec4f {
  let p = e.v * u.v[1].xy; let l = u.v[1].z; let s = u.v[1].w; var id = 0.; var joint = 1.; var bord = 0.; if (l > 0.) { id = floor(p.y / l); let f = fract(p.y / l); let k = min(f, 1. - f) * l; joint = smoothstep(0., .022, k); bord = 1. - smoothstep(0., .09, k); }
  let g = h21(vec2f(id, s + 3.)); let q = p + vec2f(g * 37. + s * 11., g * 19. + s * 5.); let dev = fbm(vec2f(q.x * .34, q.y * 1.5)) * 1.15 + fbm(q * vec2f(1.1, 3.2)) * .16; // les veines ondulent et contournent quelques nœuds
  var cn = vec2f(floor(q.x / 5.3) + .5, 0.) * 5.3; cn.y = q.y - p.y + (id + .35 + .3 * h21(vec2f(cn.x, id))) * max(l, 1.6); cn.x += (h21(vec2f(cn.x, id + 7.)) - .5) * 3.; let no = select(0., 1., h21(vec2f(cn.x, id + 1.)) > .62); let rn = length((q - cn) * vec2f(.55, 1.35)); let inf = no * exp(-rn * rn * 9.);
  let an = (q.y * 1.25 + dev + inf * .85) * 8.5; let w = pow(.5 + .5 * sin(an * 1.7 + sin(an * .6) * 1.4), 1.7); let fib = n2(vec2f(q.x * 2.4, q.y * 95.)) * .55 + n2(vec2f(q.x * 7., q.y * 210.)) * .45; let pore = smoothstep(.76, .97, n2(vec2f(q.x * 4.2, q.y * 70.))) * (.35 + .65 * w); let tache = fbm(q * vec2f(.45, .9));
  if (u.v[2].w > .5) { var h = .62 - .22 * w - .2 * pore + .12 * fib; h *= mix(.35, 1., joint); h -= bord * .12; return vec4f(h, clamp(.40 + .22 * w + .16 * pore + .12 * tache, 0., 1.), 0., 1.); }
  var c = mix(u.v[2].rgb, u.v[3].rgb, clamp(w * .62 + tache * .42 - .1, 0., 1.)); c = mix(c, u.v[4].rgb, clamp(pore * .5 + inf * .8 * tombe(.55, 0., rn) + (fib - .5) * .2, 0., .9)); c *= .86 + .3 * g + .12 * (fib - .5); c *= mix(.22, 1., joint) * (1. - bord * .2); return vec4f(c, 1.);
}
