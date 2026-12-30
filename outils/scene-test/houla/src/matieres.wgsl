// Les matières propres à Houla. L'heure et la lumière viennent de moteur/src/commun/heures.wgsl ; « batis » et « plante » de lieu.wgsl.
//=== terre
// Le sol d'un plateau : herbe, sable ou neige, et ce qui y est peint. reglages[2] : la cible (x, z), sa joie ; [3] : la balise (x, z), allumée ou non, et le numéro du plateau
struct S { @builtin(position) ecran: vec4f, @location(0) k: vec3f, @location(1) n: vec4f, @location(2) m: vec3f }
@vertex fn vs(e: E) -> S { let p = M.reglages[0].xyz + vec3f(e.place.xyz) * vec3f(M.reglages[0].w, M.reglages[1].xy); return S(V.vp * vec4f(p, 1.), e.lumiere.rgb * e.lumiere.rgb, e.normale, p); }
// les plaques de glace : les mêmes que dans plateaux.rs (La neige)
const GLACE = array<vec3f, 3>(vec3f(.9, 7.6, 1.1), vec3f(3.2, 3.3, 1.25), vec3f(-.4, -4.3, 1.35));
fn glace(p: vec2f) -> f32 { var g = -9.; for (var i = 0; i < 3; i++) { let o = p - GLACE[i].xy; g = max(g, GLACE[i].z * (1. + .12 * sin(atan2(o.y, o.x) * 3. + GLACE[i].x)) - length(o)); } return g; }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let r = M.reglages[3]; let k = i32(r.w + .5); let p = s.m.xz - vec2f(r.w * 14., 0.); var n = normalize(s.n.xyz); let w = max(max(fwidth(p.x), fwidth(p.y)), .0001); let fin = lisse(.03, .006, w); var c = max(s.k, vec3f(0.)); let v = normalize(V.oeil.xyz - s.m); var poli = 0.; let grand = bf(p * .7 + 30.); var eclat = 0.;
  if (k == 0) { let brins = bn(p * vec2f(60., 22.) + 90.) * .5 + bn(p * vec2f(23., 71.) + 99.) * .5; let herbe = lisse(.0, .18, c.g - c.r); c *= mix(vec3f(1.), mix(vec3f(.78, .92, .86), vec3f(1.2, 1.08, .8), lisse(.35, .65, grand)), herbe) * (1. + (brins - .5) * mix(.25, .75, herbe) * fin); n = normalize(n + vec3f(brins - .5, 0., bn(p * vec2f(31., 57.) + 50.) - .5) * .3 * fin);
    let q = p * 3.1 + 60.; let i = floor(q); let h = b1(i + 5.); if (h > .88 && herbe > .5) { let d = fract(q) - .5 - (vec2f(b1(i + 1.), b1(i + 2.)) - .5) * .5; let a = atan2(d.y, d.x); let l = length(d); c = mix(c, select(vec3f(1., .92, .88), vec3f(1., .62, .74), h > .94), lisse(.13 + w * 2., .12 - w, l * (1.25 - .35 * abs(cos(a * 2.5 + h * 20.))))); c = mix(c, vec3f(1., .72, .22), lisse(.04 + w, .035, l)); }
    // des petits cailloux sur le chemin
    let q2 = p * 5.3 + 80.; let j = floor(q2); let h2 = b1(j + 9.); let d2 = fract(q2) - .5 - (vec2f(b1(j + 3.), b1(j + 7.)) - .5) * .5; c = mix(c, mix(vec3f(.72, .60, .50), vec3f(.95, .88, .78), h2 * 4. - 3.), lisse(.2, .15, length(d2 * vec2f(1., 1.3))) * step(.8, h2) * (1. - herbe)); }
  else if (k == 1) { let o = sin(p.y * 9. + 2.4 * bf(p * .9 + 40.) * 6. + p.x * 1.4); let g = bn(p * 74. + 50.) * .6 + bn(p * 143. + 9.) * .4; c *= .93 + .07 * o * lisse(.12, .02, w) + (g - .5) * .24 * fin; n = normalize(n + vec3f(.05 * cos(p.x * 3.), 0., .13 * cos(p.y * 9. + 2.4 * bf(p * .9 + 40.) * 6. + p.x * 1.4)) + vec3f(g - .5, 0., bn(p * 80. + 5.) - .5) * .25 * fin); eclat = step(.985, b1(floor(p * 60.) + 300.)) * fin * .8; }
  else { let g = bn(p * 5. + 40.) * .6 + bn(p * 13. + 9.) * .4; c *= .95 + .09 * g; n = normalize(n + vec3f(bn(p * 3.4 + 7.) - .5, 0., bn(p * 3.4 + 77.) - .5) * .34 + vec3f(bn(p * 21. + 7.) - .5, 0., bn(p * 21. + 77.) - .5) * .2 * fin); eclat = step(.975, b1(floor(p * 46.) + 300.)) * fin * 1.4;
    let gl = glace(p); let a = lisse(-.02, .05, gl); let fe = lisse(.03 + w, .008, abs(bn(p * 1.9 + 14.) - .5)) * .5 + lisse(.02 + w, .004, abs(bn(p * 4.3 + 54.) - .5)) * .3; c = mix(c, mix(vec3f(.30, .62, .86), vec3f(.62, .88, .98), .35 + .5 * bf(p * 1.6 + 20.)) + fe * .35, a); c = mix(c, vec3f(.97, .98, 1.), lisse(.09, .0, abs(gl - .03)) * .8); n = normalize(mix(n, vec3f(0., 1., 0.), a * .93)); poli = a * .9; eclat *= 1. - a; }
  /* la cible, en ronds peints, et la balise, une fleur qui s'allume */
  let us = .86 + .2 * bn(p * 26. + 11.); let b = length(p - M.reglages[2].xy); let joie = M.reglages[2].z; let t = V.oeil.w; let anneau = fract(b / .42 - .0); let ton = array<vec3f, 3>(vec3f(.87, .13, .09), vec3f(.03, .38, .36), vec3f(.24, .16, .66))[k]; let cible = lisse(.86 + w, .86 - w, b); let cr = mix(ton, vec3f(1., .88, .72), step(.5, anneau)); c = mix(c, cr * us, cible * .94); poli = max(poli, cible * .3); var lueur = c * cible * (.10 + .10 * sin(t * 2.6 - b * 7.) + joie * .28);
  let o = p - r.xy; let l = length(o); let an = atan2(o.y, o.x) + r.z * t * .5; let fl = lisse(w, -w, l - .42 * (.72 + .28 * abs(cos(an * 3.)))) ; let co = lisse(w, -w, l - .13); let bordure = lisse(.035 + w, .02, abs(l - .56)); let peint = max(fl, bordure); let bc = mix(mix(vec3f(1., .90, .78), vec3f(1., .55, .08), r.z), vec3f(1., .70, .12), co); c = mix(c, bc * us, peint * .92); lueur += bc * peint * r.z * (.55 + .2 * sin(t * 3.));
  let e = auSol(s.m); let so = mobile(s.m, n, e.rgb); let lu = recue(s.m, n, e.rgb, e.a, 0., so) + teinteLampes(s.m.xz) * V.milieu3.w; c *= lu;
  let bord = 1. - max(dot(n, v), 0.); let soleil = V.soleils[0].couleur.rgb * so * dot(e.rgb, V.maitre.xyz); let h = max(dot(n, normalize(v + V.astre.xyz)), 0.); c += soleil * vec3f(.3, .28, .16) * bord * bord * bord * .12; c += soleil * IPI * pow(h, mix(18., 240., poli)) * mix(.02, 1.1, poli); c += ciel(reflect(-v, n), .12) * poli * (.10 + .6 * pow(bord, 3.)) * e.a; c += (soleil * .4 + teinteLampes(s.m.xz) * V.milieu3.w + V.milieu3.rgb * .3) * eclat * (.4 + .6 * sin(t * 2. + b1(floor(p * 46.)) * 60.)); return sain(vec4f(embrumer(c + lueur, s.m), recul(s.ecran)));
}
//=== bille
// Une bille de verre : le regard y entre, plie, et rencontre un ruban torsadé de deux couleurs. reglages[0] : première couleur, éclat du choc ; [1] : seconde couleur
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f, @location(1) n: vec3f, @location(2) @interpolate(flat) x: vec3f, @location(3) @interpolate(flat) y: vec3f, @location(4) @interpolate(flat) z: vec3f }
@vertex fn vs(e: E) -> S { let O = objets[RANG].place; let m = (O * vec4f(e.position, 1.)).xyz; return S(V.vp * vec4f(m, 1.), m, normalize((O * vec4f(e.normale, 0.)).xyz), normalize(O[0].xyz), normalize(O[1].xyz), normalize(O[2].xyz)); }
@vertex fn vsOmbre(e: E) -> @builtin(position) vec4f { return V.ombre * objets[RANG].place * vec4f(e.position, 1.); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let n = normalize(s.n); let v = normalize(V.oeil.xyz - s.m); let l = V.soleils[0].vers.xyz; let e = auSol(s.m); let so = ombre(s.m + n * .02, n) * max(dot(e.rgb, V.maitre.xyz), .12); let sol = V.soleils[0].couleur.rgb * so;
  // le regard plié, dans le repère de la bille
  let d = refract(-v, n, 1. / 1.33); let R = mat3x3f(s.x, s.y, s.z); let q0 = n * R; let dl = d * R; let long = -2. * dot(q0, dl);
  let lum = ciel(vec3f(0., 1., 0.), 1.) * .95 + V.rebond.rgb * .4 + sol * .42 + teinteLampes(s.m.xz) * V.milieu3.w * .9; var c = vec3f(0.); var reste = 1.; const N = 18; for (var i = 0; i < N; i++) { let p = q0 + dl * long * (f32(i) + .5) / f32(N); let w = p.y * 2.7; let x = p.x * cos(w) - p.z * sin(w); let z = p.x * sin(w) + p.z * cos(w); let r = length(p.xz); let u = lisse(.15, .05, abs(x)) * lisse(.70, .60, length(p)); let u2 = lisse(.13, .05, abs(z)) * lisse(.70, .60, length(p)); let k = max(u, u2); if (k > .01) { let co = mix(M.reglages[0].rgb, M.reglages[1].rgb, step(u, u2)); let clair = mix(co, vec3f(1., .97, .9), lisse(.52, .62, r) * .75); c += reste * k * .9 * clair * lum * (.75 + .4 * p.y); reste *= 1. - k * .9; } }
  let fond = mix(vec3f(.52, .76, .80), M.reglages[1].rgb, .22); let sort = normalize(d - n * .3); let vu = mix(ciel(sort, .5) * .55 + V.rebond.rgb * .5 + sol * .16, lum * .55, .35); c += reste * fond * vu;
  let b = 1. - max(dot(n, v), 0.); c *= 1. - .35 * pow(b, 3.); c += ciel(reflect(-v, n), .05) * (.05 + .85 * pow(b, 4.)); let h = max(dot(n, normalize(v + l)), 0.); c += V.soleils[0].couleur.rgb * so * (pow(h, 600.) * 2.2 + pow(h, 60.) * .12); let h2 = max(dot(n, normalize(v + V.soleils[2].vers.xyz)), 0.); c += V.soleils[2].couleur.rgb * pow(h2, 200.) * .7;
  // le soleil se rassemble du côté opposé
  let f = max(dot(-n, l) * .5 + .5, 0.); c += V.soleils[0].couleur.rgb * so * fond * pow(f, 5.) * .5 * (1. - b); c += (M.reglages[1].rgb * .6 + .5) * M.reglages[0].w * (.35 + b); return sain(vec4f(embrumer(c, s.m), recul(s.ecran)));
}
//=== vivant
// Les grelots, en beaucoup d'exemplaires (moteur/src/semis.rs). couleur.a : métal
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f, @location(1) n: vec3f, @location(2) c: vec4f, @location(3) @interpolate(flat) t: vec4f }
fn ou(e: E) -> vec3f { let p = vec4f(e.position, 1.); return vec3f(dot(e.ra, p), dot(e.rb, p), dot(e.rc, p)); }
@vertex fn vs(e: E) -> S { let m = ou(e); let n = e.normale; return S(V.vp * vec4f(m, 1.), m, normalize(vec3f(dot(e.ra.xyz, n), dot(e.rb.xyz, n), dot(e.rc.xyz, n))), e.couleur, e.ton); }
@vertex fn vsOmbre(e: E) -> @builtin(position) vec4f { return V.ombre * vec4f(ou(e), 1.); }
@fragment fn fs(s: S) -> @location(0) vec4f { let v = normalize(V.oeil.xyz - s.m); let n = normalize(s.n); let c = s.c.rgb * s.t.rgb; let so = ombre(s.m, n); let l = V.soleils[0].vers.xyz; let b = 1. - max(dot(n, v), 0.); var o = eclairer(Surface(c, n, v, mix(.6, .3, s.c.a), 0., 0.), s.m, n) * mix(1., .55, s.c.a) + c * lampes(s.m, n); let rf = ciel(reflect(-v, n), .12); o += c * rf * s.c.a * .75; o += V.soleils[0].couleur.rgb * so * pow(max(dot(n, normalize(v + l)), 0.), 160.) * s.c.a * .9; o += c * (s.t.w + b * b * .35); return sain(vec4f(embrumer(o, s.m), recul(s.ecran))); }
//=== fond
// Le paysage sous le plateau : prairie, mer ou neige. Il penche à l'inverse du plateau. reglages[0].x : lequel ; [0].yz : d'où vient le soleil, pour l'ombre du plateau
struct S { @builtin(position) ecran: vec4f, @location(0) m: vec3f, @location(1) q: vec3f }
@vertex fn vs(e: E) -> S { let m = (objets[RANG].place * vec4f(e.position, 1.)).xyz; return S(V.vp * vec4f(m, 1.), m, e.position); }
fn houle(p: vec2f, t: f32) -> f32 { return bn(p * .55 + vec2f(t * .22, t * .15)) + .5 * bn(p * 1.3 - vec2f(t * .3, -t * .2)) + .25 * bn(p * 3.1 + vec2f(-t * .4, t * .5)); }
@fragment fn fs(s: S) -> @location(0) vec4f {
  let p = s.q.xz + 60.; let k = i32(M.reglages[0].x + .5); let t = V.oeil.w; let v = normalize(V.oeil.xyz - s.m); var n = vec3f(0., 1., 0.); var c: vec3f; let sol = V.soleils[0].couleur.rgb; let d = abs(s.q.xz + M.reglages[0].yz * 3.4) - vec2f(5.4, 10.4); let om = lisse(1.6, -1., length(max(d, vec2f(0.))) + min(max(d.x, d.y), 0.)); var brille = 0.;
  if (k == 0) { let g = bf(p * .35); c = mix(vec3f(.10, .26, .05), vec3f(.34, .50, .10), g) * (.8 + .5 * bn(p * 3.)); let h = b1(floor(p * 1.4)); c = mix(c, mix(vec3f(1., .75, .8), vec3f(1., .85, .4), h * 8. - 7.), step(.86, h) * lisse(.34, .2, length(fract(p * 1.4) - .5))); }
  else if (k == 1) { let e = .12; let h0 = houle(p, t); let g = vec2f(h0 - houle(p + vec2f(e, 0.), t), h0 - houle(p + vec2f(0., e), t)); n = normalize(vec3f(g.x * 1.6, 1., g.y * 1.6)); c = mix(vec3f(.03, .46, .56), vec3f(.20, .80, .76), lisse(.6, 1.2, h0)); c = mix(c, vec3f(.85, .95, .92), lisse(.05, .0, abs(fract(h0 * 2.2) - .5)) * .30); brille = 1.; let rif = bf(p * .11 + 9.); c = mix(c, vec3f(.42, .90, .78), lisse(.48, .62, rif) * .55); let u = abs(s.q.xz) - vec2f(5.4, 10.4); let f = length(max(u, vec2f(0.))) + min(max(u.x, u.y), 0.); c = mix(c, vec3f(.95, .98, .96), lisse(.7, .0, abs(f - .5 - .35 * sin(t * .9) - bn(p * 1.4 + t * .3))) * .6); }
  else { let g = bf(p * .3); c = mix(vec3f(.62, .70, .95), vec3f(.95, .96, 1.), g); n = normalize(vec3f(bn(p * .5) - .5, 1.2, bn(p * .5 + 40.) - .5)); }
  var o = c * (ciel(n, 1.) + V.rebond.rgb * .3 + sol * IPI * max(dot(n, V.astre.xyz), 0.) * (1. - om * .85)) * (1. - om * .35); if (brille > 0.) { let r = reflect(-v, n); o += ciel(r, .1) * (.05 + .5 * pow(1. - max(dot(n, v), 0.), 4.)); o += sol * pow(max(dot(r, V.astre.xyz), 0.), 60.) * .35 * (1. - om); }
  if (k == 2) { let q = p * .085; let i = floor(q); let x = fract(q) - .5 - (vec2f(b1(i), b1(i + 9.)) - .5) * .5; o += mix(vec3f(1., .55, .2), vec3f(1., .4, .55), b1(i + 5.)) * exp(-dot(x, x) * 40.) * V.milieu3.w * .6; } return sain(vec4f(embrumer(o, s.m), .92));
}
//=== plantefond
// Les arbres du paysage : comme « plante », mais qui penchent avec lui, et toujours flous
struct S { @builtin(position) ecran: vec4f, @location(0) k: vec3f, @location(1) uv: vec2f, @location(2) deux: vec3f }
const COINS = array<vec2f, 6>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(1., 1.), vec2f(-1., -1.), vec2f(1., 1.), vec2f(-1., 1.));
@vertex fn vs(e: E, @builtin(vertex_index) i: u32) -> S {
  let p0 = M.reglages[0].xyz + vec3f(e.place.xyz) * vec3f(M.reglages[0].w, M.reglages[1].xy); let O = objets[RANG].place; let p = (O * vec4f(p0, 1.)).xyz; let t = f32(e.sorte.z) / 255.; let demi = t * t * 2.; let q = COINS[i]; let x = vec3f(V.vue[0].x, V.vue[1].x, V.vue[2].x); let y = vec3f(V.vue[0].y, V.vue[1].y, V.vue[2].y); let a = f32(e.sorte.y) / 255. * 6.2832; let r = vec2f(cos(a) * q.x - sin(a) * q.y, sin(a) * q.x + cos(a) * q.y); let d = (x * r.x + y * r.y) * demi;
  let n = normalize(e.normale.xyz); var l = ciel(n, 1.) * e.lumiere.a + V.rebond.rgb * (1. - e.lumiere.a) * .8; for (var k = 0; k < 3; k++) { let nl = dot(n, V.moments[k].vers.xyz); l += V.moments[k].couleur.rgb * IPI * e.jour[k] * (max(nl * .72 + .28, 0.) + .25); }
  let k = e.lumiere.rgb * e.lumiere.rgb * l; let j = f32(e.sorte.x); return S(V.vp * vec4f(p + d, 1.), k, (vec2f(j % 4., floor(j / 4.)) + vec2f(q.x, -q.y) * .5 + .5) * .25, mix(k, vec3f(max(k.r, max(k.g, k.b))) * vec3f(1., .75, .4), .5));
}
@fragment fn fs(s: S) -> @location(0) vec4f { let c = textureSample(carteT, carteS, s.uv); if (c.a < .5) { discard; } return vec4f(mix(s.k, s.deux, c.g) * (c.r * 1.3), .92); }
