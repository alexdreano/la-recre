// Ce que tout le monde lit : la vue, les lumières, la matière et l'objet en cours. Les places viennent de rendu.rs.
struct Soleil { couleur: vec4f, vers: vec4f }
struct Vue { vp: mat4x4f, vue: mat4x4f, ombre: mat4x4f, oeil: vec4f, haut: vec4f, bas: vec4f, sol: vec4f, astre: vec4f, brume: vec4f, divers: vec4f, hemiCiel: vec4f, hemiTerre: vec4f, soleils: array<Soleil, 3>, zone: vec4f, miroir: mat4x4f, ecran: vec4f, proj: mat4x4f, net: vec4f, moments: array<Soleil, 3>, haut3: vec4f, milieu3: vec4f, bas3: vec4f, terre3: vec4f, halo: vec4f, rebond: vec4f, maitre: vec4f, lampes: vec4f }
// depuis `moments` : seulement pour un lieu à plusieurs heures (heures.rs). haut3.w : nuit ; milieu3.w : lampes ; bas3.w : part du ciel dans la lumière ; maitre : le soleil qui porte l'ombre ; lampes : coin et taille de leur carte
// miroir : du monde à l'image reflétée. ecran : largeur, hauteur, part du ciel dans la lumière. Objet.divers : couleur du camp
// divers : fin de la brume, côté de la carte d'ombre, son biais, le biais le long de la normale. oeil.w : le temps
struct Matiere { couleur: vec4f, lueur: vec4f, surface: vec4f, vernis: vec4f, reglages: array<vec4f, 4> }
// surface : rugosité, métal, force du ciel, seuil. vernis : force, rugosité, répétition de la carte
struct Objet { place: mat4x4f, normale: mat4x4f, divers: vec4f }
@group(0) @binding(0) var<uniform> V: Vue;
@group(0) @binding(1) var bruitT: texture_2d<u32>;
@group(0) @binding(2) var envT: texture_2d<f32>;
@group(0) @binding(3) var filtre: sampler;
@group(0) @binding(4) var cuiteT: texture_2d<f32>;
@group(0) @binding(5) var ombreT: texture_depth_2d;
@group(0) @binding(6) var ombreS: sampler_comparison;
@group(1) @binding(0) var<uniform> M: Matiere;
@group(1) @binding(1) var carteT: texture_2d<f32>;
@group(1) @binding(2) var carteS: sampler;
@group(1) @binding(3) var carte2T: texture_2d<f32>; // avec le même échantillonneur : elle se répète si la première se répète
@group(2) @binding(0) var<uniform> quel: vec4u; // numéro de l'objet, pour ce qui se dessine en plusieurs exemplaires ; ailleurs, c'est le rang de l'exemplaire
@group(2) @binding(1) var<uniform> os: array<mat4x4f, 64>;
@group(2) @binding(2) var<uniform> objets: array<Objet, NOMBRE_OBJETS>;

fn lisse(a: f32, b: f32, x: f32) -> f32 { let t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); } // accepte a > b, contrairement à smoothstep
// rangé dans l'alpha de la scène : de 0, net, à 1, tout à fait flou. L'image finale n'a pas besoin de la profondeur, quatre fois plus lourde à garder
fn recul(ecran: vec4f) -> f32 { let d = 1. / ecran.w; var k = .35 * lisse(V.net.x, V.net.y, d) + .65 * lisse(V.net.y, V.net.z, d); if (V.net.w < 0.) { let q = ecran.xy / (V.ecran.xy * (1. + V.ecran.w)); let v = vec3f((q.x * 2. - 1. + V.proj[2].x) / V.proj[0].x, (1. - q.y * 2. + V.proj[2].y) / V.proj[1].y, -1.) * d; k = max(k, -V.net.w * lisse(-.75, -1.7, dot(V.vue[1].xyz, v) + V.oeil.y)); } return k; } // net.w négatif : le bas du décor se fond aussi, de 0,75 à 1,7 m sous zéro (Scene::bas)
// un calcul impossible (0 / 0) ou sans fin en un seul point, étalé ensuite par le flou et les lueurs, noircit tout un pan de l'image : on lit les bits, car une carte graphique a le droit d'ignorer les tests ordinaires sur ces nombres
fn sain(c: vec4f) -> vec4f { let faux = (bitcast<vec4u>(c) & vec4u(0x7f800000u)) == vec4u(0x7f800000u); return select(clamp(c, vec4f(-60.), vec4f(60.)), vec4f(.4, .4, .4, 1.), faux); }
fn aux(p: vec2f) -> vec4f { let i = p - 289. * floor(p / 289.); return bitcast<vec4f>(textureLoad(bruitT, vec2i(min(i, vec2f(288.))), 0)); }
fn b1(p: vec2f) -> f32 { return aux(p).x; }
fn bn(p: vec2f) -> f32 { let i = floor(p); var f = p - i; f = f * f * (3. - 2. * f); let h = aux(i); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
fn bf(q: vec2f) -> f32 { var p = q; var a = .5; var r = 0.; for (var i = 0; i < 4; i++) { r += a * bn(p); p = p * 2.03 + 7.1; a *= .5; } return r; }
fn embrumer(c: vec3f, m: vec3f) -> vec3f { let z = -(V.vue * vec4f(m, 1.)).z; return mix(c, V.brume.rgb, lisse(V.brume.w, V.divers.x, z)); }
