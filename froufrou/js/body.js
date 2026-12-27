// Corps de la poupée : formes, squelette, poids d'animation, visage peint.
import { clamp, lerp, sstep, smin, smax, hyp, ell, cap, capT, curve, polygonize, Geo } from './sdf.js';

// ---- articulations (moitié gauche de la poupée, x>0)
const AA = .56, sA = Math.sin(AA), cA = Math.cos(AA);
export const J = {
  hips: [0, .93, 0], spine: [0, 1.04, 0], chest: [0, 1.17, 0], neck: [0, 1.385, -.01], head: [0, 1.490, .002],
  arm: [.136, 1.332, -.012], fore: [.136 + .238 * sA, 1.332 - .238 * cA, -.014], hand: [.136 + .438 * sA, 1.332 - .438 * cA, .012],
  thigh: [.066, .90, 0], shin: [.066, .495, .006], foot: [.063, .075, -.02], toe: [.075, .014, .078],
};
export const HC = [0, 1.610, .004]; // centre de la tête
J.paume = [-.391, .925, .018]; // creux de la main droite, pour les objets tenus
let [ax0, ay0, az0] = J.arm, [ax1, ay1, az1] = J.fore, [ax2, ay2, az2] = J.hand;

// ---- profils
const fA = curve([.78, .100], [.84, .112], [.895, .121], [.95, .116], [1.01, .098], [1.075, .083], [1.14, .092], [1.22, .108], [1.29, .117], [1.335, .104], [1.375, .062], [1.41, .036]);
const fB = curve([.78, .080], [.84, .092], [.895, .096], [.95, .090], [1.01, .075], [1.075, .065], [1.14, .070], [1.22, .080], [1.29, .076], [1.335, .058], [1.375, .042], [1.41, .034]);
const tZ = curve([.78, -.004], [.895, -.010], [.98, -.004], [1.075, .003], [1.2, .004], [1.29, -.004], [1.36, -.012], [1.41, -.010]);
const fR = curve([0, .036], [.25, .0325], [.7, .0275], [1, .0255], [1.3, .027], [1.7, .0205], [2, .0165]);
const fL = curve([0, .074], [.25, .074], [.6, .062], [.92, .049], [1.05, .047], [1.35, .0475], [1.7, .032], [1.92, .0255], [2, .027]);
const lZ = curve([0, 0], [.5, .008], [1, .004], [1.35, -.012], [1.7, -.006], [2, 0]);
// ---- deux gabarits : femme (f) et homme (h). Tous les vêtements suivent celui qui est actif.
const GAB = {
  f: { A: fA, B: fB, arm: fR, leg: fL, dx: 0, cou: [.0345, .031], epaule: [.032, .035], buste: [.034, 1.245, .036, .056, .048, .044, .06], dos: [.05, .070, .072, .062] },
  h: {
    A: curve([.78, .099], [.84, .107], [.895, .1115], [.95, .1105], [1.01, .1055], [1.075, .1035], [1.14, .1115], [1.22, .1255], [1.29, .1345], [1.335, .122], [1.375, .074], [1.41, .044]),
    B: curve([.78, .079], [.84, .087], [.895, .090], [.95, .087], [1.01, .079], [1.075, .0745], [1.14, .078], [1.22, .085], [1.29, .082], [1.335, .064], [1.375, .047], [1.41, .040]),
    arm: curve([0, .045], [.25, .0415], [.5, .0385], [.7, .0345], [1, .0305], [1.3, .0335], [1.7, .0255], [2, .0205]),
    leg: curve([0, .073], [.25, .073], [.6, .0635], [.92, .0525], [1.05, .0500], [1.35, .0515], [1.7, .0360], [1.92, .0285], [2, .029]),
    dx: .026, cou: [.0425, .0385], epaule: [.040, .044], buste: [.054, 1.262, .034, .064, .044, .058, .05], dos: [.047, .063, .066, .058] },
};
// coupe droite des hauts de l'homme : un peu d'aisance à la taille
export const aise = y => MOD === 'h' ? .013 * Math.exp(-Math.pow((y - 1.085) / .055, 2)) : 0;
export let MOD = 'f'; let G0 = GAB.f, tA = G0.A, tB = G0.B, aR = G0.arm, lR = G0.leg;
export function gabarit(m) {
  MOD = m; G0 = GAB[m]; tA = G0.A; tB = G0.B; aR = G0.arm; lR = G0.leg; const d = G0.dx;
  ax0 = J.arm[0] = .136 + d; ax1 = J.fore[0] = .136 + .238 * sA + d; ax2 = J.hand[0] = .136 + .438 * sA + d; J.paume[0] = -.391 - d; const e = m === 'h' ? .014 : 0;
  ay0 = J.arm[1] = 1.332 - e; ay1 = J.fore[1] = 1.332 - .238 * cA - e; ay2 = J.hand[1] = 1.332 - .438 * cA - e; J.paume[1] = .925 - e;
}
export { tA as torsoA, tB as torsoB, tZ as torsoZ };

export let At = 0, Ad = 0, Lt = 0, Ld = 0; // coordonnées le long du bras / de la jambe
export function armAxis(x, y, z) {
  const d0 = cap(x, y, z, ax0, ay0, az0, ax1, ay1, az1, 0, 0), t0 = capT, d1 = cap(x, y, z, ax1, ay1, az1, ax2, ay2, az2, 0, 0), t1 = capT;
  if (d0 < d1) { At = t0; Ad = d0; } else { At = 1 + t1; Ad = d1; } return Ad;
}
export function legAxis(x, y, z) {
  const [hx, hy] = J.thigh, [kx, ky, kz] = J.shin, [fx, fy, fz] = J.foot;
  const t = y > ky ? clamp((hy - y) / (hy - ky)) : 1 + clamp((ky - y) / (ky - fy));
  const cx = t < 1 ? lerp(hx, kx, t) : lerp(kx, fx, t - 1), cz = (t < 1 ? lerp(0, kz, t) : lerp(kz, fz, t - 1)) + lZ(t), cy = t < 1 ? lerp(hy, ky, t) : lerp(ky, fy, t - 1);
  Lt = t; return Ld = hyp(x - cx, y - cy, z - cz);
}
export const torsoD = (x, y, z, add = 0) => {
  const Y = clamp(y, .80, 1.41), a = tA(Y) + add, b = tB(Y) + add, X = x / a, Z = (z - tZ(Y)) / b, k0 = Math.sqrt(X * X + Z * Z), k1 = Math.sqrt(X * X / a / a + Z * Z / b / b);
  let d = k1 < 1e-6 ? -b : k0 * (k0 - 1) / k1; return smax(d, Math.max(y - 1.40, .80 - y), .03);
};

// Main : repère local (le long, largeur, épaisseur)
const HD = [sA, -cA, .0], HO = [cA, sA, 0]; // direction, extérieur
const F = [[-.0225, .054, .0062], [-.0075, .064, .0068], [.0078, .0605, .0068], [.022, .046, .0062]].map(([w, l, r]) => ({ w: -w, l, r }));
export function handD(x, y, z) {
  const px = x - ax2, py = y - ay2, pz = z - az2, u = px * HD[0] + py * HD[1], o = px * HO[0] + py * HO[1], v = pz;
  let d = ell(u - .036, v - .001, o, .046, .031, .0135);
  for (const f of F) {
    const v0 = f.w * .95, v1 = f.w * 1.12;
    const e = smin(cap(u, v, o, .062, v0, 0, .062 + f.l * .5, v1, -.003, f.r + .0006, f.r), cap(u, v, o, .062 + f.l * .5, v1, -.003, .062 + f.l, v1 * .97, -.013, f.r, f.r * .72), .004);
    d = smin(d, e, .006);
  }
  const th = smin(cap(u, v, o, .014, .018, -.004, .042, .039, -.012, .0105, .0085), cap(u, v, o, .042, .039, -.012, .068, .043, -.018, .0082, .0058), .006);
  return smin(d, th, .012);
}
// Pied
const FA = .11, cF = Math.cos(FA), sF = Math.sin(FA);
export let Fx = 0, Fz = 0;
export const footLocal = (x, z) => { const px = x - J.foot[0], pz = z - J.foot[2]; Fx = px * cF - pz * sF; Fz = px * sF + pz * cF; };
const TO = [[-.0215, .146, .0125], [-.004, .149, .0092], [.0095, .143, .0086], [.0215, .134, .0082], [.032, .122, .0078]];
export function footD(x, y, z, toes = true) {
  footLocal(x, z); const X = Fx, Z = Fz;
  let d = ell(X, y - .031, Z + .012, .0275, .033, .037);
  d = smin(d, ell(X - .002, y - .036, Z - .035, .026, .036, .066), .03);
  d = smin(d, ell(X - .002, y - .018, Z - .092, .0365, .0195, .048), .03);
  if (toes) for (const t of TO) d = smin(d, ell(X - t[0], y - t[2] * .95, Z - t[1] + .008, t[2] * .95, t[2], t[2] * 1.9), .005);
  else d = smin(d, ell(X - .003, y - .0150, Z - .127, .0365, .0165, .037), .02), d = smin(d, ell(X + .0215, y - .012, Z - .138, .0125, .0130, .0245), .008);
  return smax(d, -y, .006);
}

// Tête
const [hx, hy, hz] = HC;
export function headD(x, y, z, ears = true, face = true) {
  x = Math.abs(x); y -= hy; z -= hz;
  let d = ell(x, y - .034, z + .014, .103, .108, .117);
  d = smin(d, ell(x, y + .030, z - .014, .082, .090, .083), .05);
  const H = MOD === 'h';
  if (face) {
    d = smin(d, hyp(H ? Math.max(0, x - .014) : x, y + (H ? .103 : .1), z - .066) - (H ? .0235 : .022), .045);
    d = H ? smin(d, cap(x, y, z, .018, -.101, .058, .066, -.060, .006, .0235, .0285), .040) : smin(d, cap(x, y, z, .012, -.098, .058, .058, -.055, .008, .022, .026), .045);
    if (H) d = smin(d, cap(x, y, z, .012, .026, .092, .056, .022, .078, .012, .010), .022);
    d = smin(d, hyp(x - .040, y + .040, z - .055) - .034, .05);
    d = smax(d, -(ell(x - .043, y + .004, z - .136, .036, .024, .034)), .024);
    d = smin(d, cap(x, y, z, 0, .004, H ? .096 : .094, 0, -.029, H ? .114 : .112, H ? .0045 : .003, H ? .0092 : .0075), .02);
    d = smin(d, ell(x - (H ? .0085 : .006), y + .033, z - .105, H ? .0095 : .008, .0055, .008), .010);
    d = smin(d, ell(x - .006, y + .0665, z - .0945, .015, .0052, .0095), .010);
    d = smin(d, ell(x, y + .0765, z - .0935, .014, .0062, .0095), .010);
  }
  if (ears) {
    const X = x - .1, Y = y + .012, Z = z + .012, zz = Z * .92 + Y * .3, yy = Y * .95 - Z * .3;
    let e = ell(X - .011 + Z * .45, yy, zz, .010, .030, .019);
    e = smax(e, -ell(X - .023 + Z * .45, yy - .003, zz - .003, .010, .019, .010), .006);
    d = smin(d, e, .009);
  }
  return d;
}
const neckD = (x, y, z) => cap(x, y, z, 0, 1.36, -.012, 0, 1.53, .0, ...G0.cou);

// Corps paramétrable : tor/arm/leg = ajouts d'épaisseur (null = partie absente)
export function makeBody({ tor = 0, arm = 0, leg = 0, hands = false, feet = false, neck = true, head = false, kArm = .035, kLeg = .035, disp = null, bust = 1, smooth = 0, droit = false } = {}) {
  const fn = v => typeof v === 'function' ? v : () => v, T = tor === null ? null : fn(tor), A = arm === null ? null : fn(arm), L = leg === null ? null : fn(leg), H = MOD === 'h';
  return (x0, y, z) => {
    const x = Math.abs(x0); let d = 9;
    if (T) {
      const t = T(y) + (droit && H ? aise(y) : 0), te = H ? t * .8 : t; d = torsoD(x, y, z, t);
      if (y > 1.02 && y < 1.44) { const b = G0.buste; d = smin(d, ell(x - b[0], y - b[1], z - b[2], b[3] + t, b[4] + t, b[5] * bust + t), b[6] + smooth); }
      if (y < 1.16) { const b = G0.dos; d = smin(d, ell(x - b[0], y - .893, z + .044, b[1] + t, b[2] + t, b[3] + t), .05 + smooth); }
      if (y > 1.12) d = smin(d, cap(x, y, z, .02, 1.358, -.012, ax0, ay0 + .003, az0, G0.epaule[0] + te, G0.epaule[1] + te), .035 + smooth);
      if (neck && y > 1.3) d = smin(d, neckD(x, y, z) - Math.min(t, .012), .035);
    }
    if (A && x > .06 && y > .7) { const q = armAxis(x, y, z), t = At; d = smin(d, q - aR(t) - A(t) * (H ? lerp(.85, 1, sstep(0, .30, t)) : 1), kArm); if (hands && t > 1.6) d = smin(d, handD(x, y, z), .018); }
    if (L && y < 1.0) { const q = legAxis(x, y, z), t = Lt; d = smin(d, q - lR(t) - L(t), kLeg); }
    if (feet && y < .16) d = smin(d, footD(x, y, z, feet !== 'plain'), .028);
    if (head && y > 1.42) d = smin(d, headD(x, y, z), .022);
    return disp ? d + disp(x0, y, z) : d;
  };
}
export const bodyFull = makeBody({ hands: true, feet: true, head: true });
export const bodyHair = (() => { const b = makeBody({ arm: null, leg: null }); return (x, y, z) => Math.min(b(x, y, z), cap(Math.abs(x), y, z, ...J.arm, ...J.fore, .036, .03)); })();

// appartenance au bras : <0 torse, >0 bras
export const armSide = (x, y, z) => { x = Math.abs(x); const t = torsoD(x, y, z), a = armAxis(x, y, z) - aR(At); return t - a; };

// ---- squelette
export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'thighL', 'shinL', 'footL', 'toeL', 'armR', 'foreR', 'handR', 'thighR', 'shinR', 'footR', 'toeR'];
export const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 0, 8, 9, 10, 2, 12, 13, 0, 15, 16, 17];
export const bonePos = i => { const n = BONES[i], s = n.slice(-1), k = J[n] || J[n.slice(0, -1)]; return s === 'R' ? [-k[0], k[1], k[2]] : k; };

const W = new Float32Array(19);
export function weights(x, y, z, kind, oi, ow, o) {
  W.fill(0);
  if (kind === 'head') W[4] = 1;
  else if (kind === 'toeflat') W[x > 0 ? 11 : 18] = 1;
  else if (kind === 'foot') W[x > 0 ? 10 : 17] = 1;
  else if (kind === 'handR') W[14] = 1;
  else if (kind === 'back') W[2] = 1;
  else if (kind === 'chest') { const n = sstep(1.375, 1.45, y); W[2] = 1 - n; W[3] = n; }
  else {
    const side = x > 0 ? 0 : 7;
    let m = 0; if (kind !== 'skirt' && kind !== 'noarm') { const q = armSide(x, y, z); if (MOD === 'h') { const k = sstep(.10, .45, At); m = sstep(lerp(-.075, -.022, k), lerp(.060, .03, k), q) * sstep(.055, .175, Math.abs(x)); } else m = sstep(-.022, .03, q) * sstep(.075, .12, Math.abs(x)); } const t = At; // épaule large : passage plus doux du torse au bras
    if (m > 0) { const f = sstep(.86, 1.14, t), h = sstep(1.9, 2, t); W[5 + side] = m * (1 - f); W[6 + side] = m * f * (1 - h); W[7 + side] = m * f * h; }
    const b = 1 - m;
    if (b > 0) {
      const s = sstep(.97, 1.09, y), c = sstep(1.10, 1.24, y), n = sstep(1.36, 1.43, y), h = sstep(1.465, 1.505, y);
      let lg = 0;
      if (kind === 'skirt') lg = sstep(.86, .3, y) * .42; else lg = sstep(.93, .80, y);
      W[0] += b * (1 - s) * (1 - lg); W[1] += b * s * (1 - c); W[2] += b * c * (1 - n); W[3] += b * n * (1 - h); W[4] += b * h;
      if (lg > 0) {
        const r = kind === 'skirt' ? sstep(-.16, .16, x) : sstep(-.012, .012, x), k = kind === 'skirt' ? 0 : sstep(.535, .455, y), f = kind === 'skirt' ? 0 : sstep(.10, .06, y); let q = 0;
        if (f > 0) { footLocal(Math.abs(x), z); q = sstep(.075, .11, Fz); }
        for (const [w, o2] of [[r, 0], [1 - r, 7]]) { const g = b * lg * w; W[8 + o2] += g * (1 - k); W[9 + o2] += g * k * (1 - f); W[10 + o2] += g * f * (1 - q); W[11 + o2] += g * f * q; }
      }
    }
  }
  let sum = 0;
  for (let k = 0; k < 4; k++) { let bi = 0; for (let i = 1; i < 19; i++) if (W[i] > W[bi]) bi = i; oi[o + k] = W[bi] > 0 ? bi : 0; ow[o + k] = Math.max(W[bi], 0); sum += ow[o + k]; W[bi] = -1; }
  for (let k = 0; k < 4; k++) ow[o + k] /= sum || 1;
}
// Déformation « corpulence »
const gT = curve([.80, .20], [.90, .24], [1.0, .34], [1.075, .38], [1.16, .28], [1.26, .17], [1.34, .07], [1.4, .06], [1.5, .10]);
export function girth(x, y, z, kind, o, i) {
  o[i] = o[i + 1] = o[i + 2] = 0;
  if (kind === 'head') { if (y > 1.45) { const f = sstep(1.66, 1.57, y) * sstep(-.03, .05, z) * .085; o[i] = x * f; o[i + 2] = (z - .02) * f * .3; } return; }
  if (kind === 'headfix' || kind === 'foot' || kind === 'toeflat' || kind === 'handR') return;
  if (kind === 'back') { o[i + 2] = -.10 * gT(1.2); return; }
  if (kind === 'skirt') { const g = gT(Math.max(y, .9)); const f = y < .9 ? lerp(1, .55, clamp((.9 - y) / .8)) : 1; o[i] = x * g * f; o[i + 2] = (z - tZ(y)) * g * f * 1.05; return; }
  const m = kind === 'noarm' || kind === 'chest' ? 0 : sstep(-.022, .03, armSide(x, y, z)) * sstep(.075, .12, Math.abs(x)), t = At, s = Math.sign(x) || 1;
  if (m > 0) {
    const k = .34 * sstep(2, 1.6, t), u = Math.min(t, 1), A = J.arm, B = J.fore, C = J.hand, w = clamp(t - 1);
    const cx = t < 1 ? lerp(A[0], B[0], u) : lerp(B[0], C[0], w), cy = t < 1 ? lerp(A[1], B[1], u) : lerp(B[1], C[1], w), cz = t < 1 ? lerp(A[2], B[2], u) : lerp(B[2], C[2], w);
    o[i] += m * k * (x - s * cx) + m * s * .008; o[i + 1] += m * k * (y - cy); o[i + 2] += m * k * (z - cz);
  }
  const b = 1 - m, l = sstep(.94, .80, y); if (b <= 0) return;
  const g = gT(y) * b * (1 - l) * sstep(1.5, 1.42, y); o[i] += x * g; o[i + 2] += (z - tZ(y)) * g * (z > 0 ? 1.12 : 1);
  if (l > 0) { legAxis(Math.abs(x), y, z); const lx = lerp(J.thigh[0], J.foot[0], Lt / 2), k = b * l * lerp(.27, .22, Lt / 2) * sstep(.03, .10, y); o[i] += k * (x - s * lx) + b * l * s * .017 * sstep(.03, .10, y) ; o[i + 2] += k * z; }
}

export function buildBody() {
  const skin = new Geo(), hands = polygonize(makeBody({ tor: null, hands: true }), [-.51, .72, -.08, .51, 1.0, .12], .0034, [{ g: (x, y, z) => { armAxis(Math.abs(x), y, z); return 1.93 - At; }, pad: 1.1 }]);
  skin.add(polygonize(makeBody({ hands: true, feet: true, head: true }), [-.44, .06, -.16, .44, 1.5, .16], .0068, [{ g: (x, y) => y - 1.485 }, { g: (x, y) => .085 - y }, { g: (x, y, z) => Math.abs(x) < .15 ? -1 : (armAxis(Math.abs(x), y, z), At - 1.94), pad: 1.1 }]));
  skin.add(hands);
  skin.add(polygonize(makeBody({ tor: null, arm: null, feet: true }), [-.16, -.01, -.1, .16, .11, .17], .0036, [{ g: (x, y) => y - .09 }]));
  const suit = new Geo().add(polygonize(makeBody({ disp: () => -.0014 }), [-.2, .7, -.16, .2, 1.32, .16], .0072, [{ g: (x, y) => y - (MOD === 'h' ? 1.0 : 1.262) }, { g: (x, y, z) => armSide(x, y, z) + .008 }, { g: (x, y) => .765 - y }]));
  const head = new Geo().add(polygonize(makeBody({ arm: null, leg: null, head: true }), [-.13, 1.47, -.14, .13, 1.79, .14], .0036, [{ g: (x, y) => 1.48 - y }]));
  for (let i = 0; i < head.n; i++) { head.uv[i * 2] = head.pos[i * 3] / .26 + .5; head.uv[i * 2 + 1] = (head.pos[i * 3 + 1] - hy) / .30 + .53; }
  return { skin, head, suit };
}

// zone de la barbe, vue de face (x >= 0, y depuis le centre de la tête)
const haut = curve([0, -.0445], [.020, -.0455], [.034, -.060], [.050, -.066], [.066, -.050], [.080, -.018], [.10, .004]);
export const duvetG = (x, y) => Math.max(y - haut(x), .0105 - hyp(x * .40, y + .0720, 0));
export const duvet = (x, y) => duvetG(x, y) < 0;

// ---- visage peint (texture projetée de face)
export function paintFace(cv, o) {
  const S = cv.width, g = cv.getContext('2d'), k = S / .26, X = x => (x / .26 + .5) * S, Y = y => (1 - (y / .30 + .53)) * S, ky = S / .30, R = ky / k;
  const [r0, g0, b0] = hex(o.skin), dark = (r0 + g0 + b0) / 765 < .5, sh = (f, a) => `rgba(${r0 * f | 0},${g0 * f * .93 | 0},${b0 * f * .9 | 0},${a})`;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = o.skin; g.fillRect(0, 0, S, S);
  const blob = (x, y, rx, ry, col, a) => { g.save(); g.translate(X(x), Y(y)); g.scale(rx * k, ry * ky); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col); q.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.globalAlpha = a; g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  const H = o.m === 'h', blush = dark ? 'rgba(190,60,60,1)' : 'rgba(255,105,120,1)';
  for (const s of [-1, 1]) {
    blob(s * .056, -.046, .032, .025, blush, (dark ? .30 : .34) * (H ? .42 : 1));
    blob(s * .040, .010, .036, .026, sh(.72, 1), .32);
    blob(s * .011, .012, .013, .03, sh(.72, 1), .22);
    blob(s * .0075, -.0375, .004, .0026, sh(.5, 1), .4);
  }
  blob(0, -.045, .013, .006, sh(.7, 1), .12); blob(0, -.022, .006, .018, 'rgba(255,255,255,1)', dark ? .10 : .22); blob(0, -.034, .008, .006, blush, .22);
  blob(0, -.094, .016, .007, sh(.7, 1), .35);
  if (H) { blob(0, -.040, .030, .009, sh(.72, 1), .16); for (const s of [-1, 1]) blob(s * .070, -.075, .022, .030, sh(.72, 1), .22); }
  if (o.ombre) { // barbe naissante : ombre douce et petits points
    const B = o.ombre, [q0, q1, q2] = hex(B), C = `rgba(${q0},${q1},${q2},1)`; for (const s of [-1, 1]) { blob(s * .060, -.078, .034, .036, C, .30); blob(s * .026, -.100, .036, .026, C, .34); blob(s * .014, -.053, .020, .009, C, .34); blob(s * .082, -.045, .016, .040, C, .22); }
    let q = 11; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647; g.fillStyle = `rgba(${q0},${q1},${q2},.42)`; for (let i = 0; i < 2600; i++) { const x = (rnd() - .5) * .2, y = -.040 - rnd() * .10; if (!duvet(Math.abs(x), y)) continue; g.fillRect(X(x), Y(y), .0007 * k, .0011 * k); }
  }
  if (o.freckles) { g.fillStyle = sh(.6, .5); let q = 7; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 54; i++) { const x = (rnd() - .5) * .12, y = -.027 - rnd() * .024 + Math.abs(x) * .1; g.beginPath(); g.arc(X(x), Y(y), (.0006 + rnd() * .0007) * k, 0, 7); g.fill(); } }
  // bouche
  const ly = -.0715, w = (o.smile ? .0245 : .0225) * (H ? 1.08 : 1), up = o.smile ? .0062 : H ? .0030 : .0045, LP = H ? mix(o.lips, o.skin, .52) : o.lips;
  const P = pts => { g.beginPath(); g.moveTo(X(pts[0][0]), Y(pts[0][1])); for (let i = 1; i < pts.length; i += 3) g.bezierCurveTo(...pts.slice(i, i + 3).flatMap(p => [X(p[0]), Y(p[1])])); };
  const lip = g.createLinearGradient(0, Y(ly + .008), 0, Y(ly - .013)); lip.addColorStop(0, mix(LP, '#4a0f22', .18)); lip.addColorStop(.45, LP); lip.addColorStop(1, mix(LP, '#ffffff', .12));
  P([[-w, ly + up], [-w * .6, ly + .0055 * (H ? .8 : 1)], [-.006, ly + .0098], [-.0032, ly + .0092], [-.0015, ly + .0088], [-.001, ly + .0074], [0, ly + .0074], [.001, ly + .0074], [.0015, ly + .0088], [.0032, ly + .0092], [.006, ly + .0098], [w * .6, ly + .0055], [w, ly + up], [w * .62, ly - .0095], [.007, ly - .0128], [0, ly - .0128], [-.007, ly - .0128], [-w * .62, ly - .0095], [-w, ly + up]]);
  g.fillStyle = lip; g.fill();
  if (o.smile) { P([[-w * .84, ly + up * .62], [-w * .4, ly + .001], [-.004, ly + .0012], [0, ly + .0008], [.004, ly + .0012], [w * .4, ly + .001], [w * .84, ly + up * .62], [w * .5, ly - .0052], [.006, ly - .0066], [0, ly - .0066], [-.006, ly - .0066], [-w * .5, ly - .0052], [-w * .84, ly + up * .62]]); g.fillStyle = '#fffdfa'; g.fill(); g.strokeStyle = mix(LP, '#3a0a1a', .55); g.lineWidth = .0007 * k; g.stroke(); }
  else { P([[-w, ly + up], [-w * .5, ly - .0012], [-.004, ly + .0022], [0, ly + .0012], [.004, ly + .0022], [w * .5, ly - .0012], [w, ly + up]]); g.strokeStyle = mix(LP, '#3a0a1a', .6); g.lineWidth = .001 * k; g.lineCap = 'round'; g.stroke(); }
  for (const s of [-1, 1]) blob(s * (w + .001), ly + up, .004, .0035, sh(.5, 1), .5);
  blob(-.004, ly - .0085, .008, .0022, 'rgba(255,255,255,1)', H ? .22 : .55);
  // yeux
  for (const s of [-1, 1]) {
    g.save(); g.translate(X(s * .0415), Y(-.003)); g.scale(s * k * (H ? .95 : 1), -ky * (H ? .84 : 1)); // repère en mètres, extérieur = +x
    const tilt = H ? .04 : .10; g.transform(Math.cos(tilt), Math.sin(tilt), -Math.sin(tilt), Math.cos(tilt), 0, 0);
    const a = .0265, top = [[-a, -.0045], [-a * .72, .0115], [-a * .1, .0190], [a * .42, .0160], [a * .75, .0138], [a * .95, .009], [a, .0035]], bot = [[a, .0035], [a * .85, -.0085], [a * .4, -.0155], [-a * .05, -.0155], [-a * .5, -.0152], [-a * .85, -.0115], [-a, -.0045]];
    const line = (p, mv = true) => { if (mv) g.moveTo(...p[0]); for (let i = 1; i < p.length; i += 3) g.bezierCurveTo(...p[i], ...p[i + 1], ...p[i + 2]); };
    const lash = '#1d1016';
    if (o.shadow) { // fard : croissants superposés, dégradé vers le sourcil
      const n = 26, [r1, g1, b1] = hex(o.shadow), c = o.closed === 'happy' ? .010 : -.0115; g.fillStyle = `rgba(${r1},${g1},${b1},${1 - Math.pow(dark ? .24 : .34, 1 / n)})`;
      for (let i = 0; i < n; i++) { const t = (i + .5) / n, h = lerp(.0215, .0375, t), e = lerp(1.02, 1.42, t), d = lerp(.0005, .0032, t); g.beginPath(); g.moveTo(-a - d * .5, -.004 + d * .4); g.bezierCurveTo(-a * .88 - d, h * .72, -a * .35, h * 1.04, a * .22, h); g.bezierCurveTo(a * .72, h * .95, a * (e - .12), h * .74, a * e, lerp(.0065, .0150, t)); g.bezierCurveTo(a * (e - .1), .005 - d * .4, a * 1.05, .003, a, .0035); if (o.closed) g.bezierCurveTo(a * .5, c, -a * .5, c, -a, -.004); g.closePath(); g.fill(); }
    }
    if (o.closed) {
      const c = o.closed === 'happy' ? 1 : -1, arc = [[-a, c > 0 ? -.006 : .001], [-a * .5, c > 0 ? .010 : -.0115], [a * .5, c > 0 ? .011 : -.0115], [a, c > 0 ? -.003 : .004]];
      g.beginPath(); line(arc); g.strokeStyle = lash; g.lineWidth = .0032; g.lineCap = 'round'; g.stroke();
      if (!H) for (let i = 0; i < 6; i++) { const t = .35 + i * .125, q = bz(arc, t), L = .006 + i * .0009; g.beginPath(); g.moveTo(...q); g.quadraticCurveTo(q[0] + L * .3, q[1] + (c > 0 ? L * .2 : -L * .7), q[0] + L * .8 + i * .0006, q[1] + (c > 0 ? L * .7 : -L * .55)); g.lineWidth = .0012; g.stroke(); }
    } else {
      g.save(); g.beginPath(); line(top); line(bot, false); g.closePath(); g.fillStyle = '#fffefd'; g.fill(); g.clip();
      const ix = -.0012, iy = .0025, ir = .0167; let q = g.createRadialGradient(ix, iy - .004, 0, ix, iy, ir);
      q.addColorStop(0, mix(o.eyes, '#ffffff', .55)); q.addColorStop(.55, o.eyes); q.addColorStop(.86, mix(o.eyes, '#120818', .45)); q.addColorStop(1, mix(o.eyes, '#120818', .85));
      g.fillStyle = q; g.beginPath(); g.arc(ix, iy, ir, 0, 7); g.fill();
      g.lineWidth = .0004; for (let i = 0; i < 64; i++) { const t = i / 64 * 6.283, l = .55 + (i * 7 % 5) * .08; g.strokeStyle = i % 2 ? 'rgba(255,255,255,.28)' : 'rgba(15,5,25,.22)'; g.beginPath(); g.moveTo(ix + Math.cos(t) * ir * .42, iy + Math.sin(t) * ir * .42); g.lineTo(ix + Math.cos(t) * ir * l * 1.05, iy + Math.sin(t) * ir * l * 1.05); g.stroke(); }
      g.fillStyle = '#0c0610'; g.beginPath(); g.arc(ix, iy, ir * .44, 0, 7); g.fill();
      q = g.createLinearGradient(0, .022, 0, .004); q.addColorStop(0, 'rgba(40,15,45,.62)'); q.addColorStop(1, 'rgba(40,15,45,0)'); g.fillStyle = q; g.fillRect(-.04, 0, .08, .03);
      g.fillStyle = 'rgba(255,255,255,.96)'; g.beginPath(); g.ellipse(ix - s * .0058, iy + .0068, .0048, .0052, 0, 0, 7); g.fill();
      g.beginPath(); g.arc(ix + s * .0062, iy - .0068, .0023, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(ix + s * .0085, iy - .002, .0012, 0, 7); g.fill();
      g.restore();
      g.strokeStyle = sh(.42, .8); g.lineWidth = .0009; g.beginPath(); line(bot); g.stroke();
      // trait de cils épais, en amande
      g.fillStyle = lash; g.beginPath(); line(top); if (H) { g.bezierCurveTo(a * 1.05, .006, a * .95, .0125, a * .74, .0156); g.bezierCurveTo(a * .4, .0184, -a * .1, .0212, -a * .72, .0130); g.bezierCurveTo(-a * .9, .006, -a, 0, -a, -.0045); } else g.bezierCurveTo(a * 1.12, .0065, a * 1.2, .010, a * 1.32, .0135); if (!H) { g.bezierCurveTo(a * 1.1, .0165, a * .85, .0190, a * .42, .0205); g.bezierCurveTo(-a * .1, .0228, -a * .74, .0142, -a, -.0045); } g.fill();
      g.strokeStyle = lash; g.lineCap = 'round';
      if (!H) for (let i = 0; i < 7; i++) { const t = i / 6, e = bz(top.slice(3), .28 + t * .72), L = .0048 + t * .0075; e[1] += .0026; g.lineWidth = .0019 - t * .0002; g.beginPath(); g.moveTo(...e); g.quadraticCurveTo(e[0] + L * .35, e[1] + L * .35, e[0] + L * (.45 + t * .55), e[1] + L * (.95 - t * .35)); g.stroke(); }
      if (!H) for (let i = 0; i < 4; i++) { const e = bz(bot.slice(0, 4), .1 + i * .2); g.lineWidth = .0007; g.beginPath(); g.moveTo(...e); g.lineTo(e[0] + .0022, e[1] - .0034); g.stroke(); }
      g.strokeStyle = sh(.5, .65); g.lineWidth = .0011; g.beginPath(); g.moveTo(-a * .78, .0125); g.bezierCurveTo(-a * .3, .0262, a * .5, .0258, a * 1.02, .0185); g.stroke();
    }
    g.restore();
    // sourcil
    g.save(); g.translate(X(s * .0415), Y(.0345 + (o.smile ? .002 : 0))); g.scale(s * k, -ky); g.fillStyle = o.brow; g.globalAlpha = .9;
    if (H) { g.translate(0, .0035); g.beginPath(); g.moveTo(-.0265, .0004); g.bezierCurveTo(-.014, .0046, .002, .0066, .0150, .0050); g.bezierCurveTo(.023, .0038, .0290, 0, .0335, -.0062); g.bezierCurveTo(.024, -.0032, .014, -.0030, .004, -.0034); g.bezierCurveTo(-.008, -.0038, -.017, -.0062, -.0255, -.0078); g.bezierCurveTo(-.0282, -.0074, -.0286, -.003, -.0265, .0004); g.fill(); g.restore(); continue; }
    g.beginPath(); g.moveTo(-.024, -.0008); g.bezierCurveTo(-.014, .0036, .002, .0066, .0135, .0050); g.bezierCurveTo(.022, .0036, .028, -.002, .0325, -.0078); g.bezierCurveTo(.023, -.0006, .013, .0002, .004, .0002); g.bezierCurveTo(-.008, .0002, -.017, -.0025, -.0228, -.0058); g.bezierCurveTo(-.0252, -.0062, -.0256, -.003, -.024, -.0008); g.fill(); g.restore();
  }
}
const bz = (p, t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; return [0, 1].map(i => a * p[0][i] + b * p[1][i] + c * p[2][i] + d * p[3][i]); };
export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(lerp(v, q[i], t)).toString(16).padStart(2, '0')).join(''); };
