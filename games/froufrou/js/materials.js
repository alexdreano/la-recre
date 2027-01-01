// Matières : peau, tissus à motifs, cheveux, métal...
import * as THREE from '../vendor/three.min.js';
import { TAU, rng, LOW } from './sdf.js';
import { BRUIT, VENT } from './matiere.js';
import { PEAU } from './visage.js';

const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

// ---------- motifs : rouge = couleur 2, vert = blanc/accent
const A = 'rgb(255,0,0)', Bc = 'rgb(0,255,0)';
const wrapDraw = (g, S, x, y, r, f) => { for (const a of [-S, 0, S]) for (const b of [-S, 0, S]) if (x + a > -r && x + a < S + r && y + b > -r && y + b < S + r) { g.save(); g.translate(x + a, y + b); f(g); g.restore(); } };
export const shapes = {
  star: (g, r, n = 5, k = .45) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI - Math.PI / 2, q = i % 2 ? r * k : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); },
  heart: (g, r) => { g.beginPath(); g.moveTo(0, r * .9); g.bezierCurveTo(-r * 1.5, -r * .1, -r * .9, -r * 1.1, 0, -r * .4); g.bezierCurveTo(r * .9, -r * 1.1, r * 1.5, -r * .1, 0, r * .9); g.fill(); },
  flake: (g, r) => { g.lineWidth = r * .13; g.lineCap = 'round'; g.strokeStyle = g.fillStyle; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r); for (const q of [.45, .72]) { g.moveTo(-r * .25, -r * (q + .2)); g.lineTo(0, -r * q); g.lineTo(r * .25, -r * (q + .2)); } g.stroke(); g.restore(); } },
  flower: (g, r, c2 = Bc) => { for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * TAU / 5); g.beginPath(); g.ellipse(0, -r * .58, r * .36, r * .46, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = c2; g.beginPath(); g.arc(0, 0, r * .28, 0, 7); g.fill(); },
  leaf: (g, r) => { g.beginPath(); g.moveTo(0, -r); g.bezierCurveTo(r * .9, -r * .5, r * .7, r * .5, 0, r * .8); g.bezierCurveTo(-r * .7, r * .5, -r * .9, -r * .5, 0, -r); g.fill(); g.fillRect(-r * .05, r * .7, r * .1, r * .4); },
  bat: (g, r) => { g.beginPath(); g.moveTo(0, -r * .28); g.lineTo(r * .12, -r * .45); g.lineTo(r * .2, -r * .2); g.quadraticCurveTo(r * .6, -r * .6, r * 1.1, -r * .35); g.quadraticCurveTo(r * .8, 0, r * .85, r * .25); g.quadraticCurveTo(r * .55, r * .02, r * .42, r * .3); g.quadraticCurveTo(r * .2, r * .1, 0, r * .5); for (const [a, b, c, d] of [[-.2, .1, -.42, .3], [-.55, .02, -.85, .25], [-.8, 0, -1.1, -.35], [-.6, -.6, -.2, -.2]]) g.quadraticCurveTo(a * r, b * r, c * r, d * r); g.lineTo(-r * .12, -r * .45); g.closePath(); g.fill(); },
  pumpkin: (g, r) => { for (const x of [-.5, .5, -.25, .25, 0]) { g.beginPath(); g.ellipse(x * r, 0, r * .42, r * .68, 0, 0, 7); g.fill(); } g.fillStyle = Bc; g.fillRect(-r * .09, -r * .98, r * .18, r * .34); },
};
const scatter = (n, r, seed, f) => (g, S) => { const R = rng(seed), P = []; let t = 0; while (P.length < n && t++ < 4000) { const x = R() * S, y = R() * S; if (P.every(p => { let dx = Math.abs(p[0] - x), dy = Math.abs(p[1] - y); dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy); return dx * dx + dy * dy > r * r * 4.8; })) P.push([x, y]); } P.forEach(([x, y], i) => wrapDraw(g, S, x, y, r * 1.6, g => { g.rotate((R() - .5) * 0 + (i * 2.4 % 1 - .5) * 1.1); f(g, r * (.8 + (i * .37 % 1) * .35), i); })); };
const PAT = {
  uni: [.2, () => { }],
  rayures: [.052, (g, S) => { g.fillStyle = A; g.fillRect(0, 0, S, S * .42); }],
  pois: [.05, (g, S) => { g.fillStyle = A; for (const [x, y] of [[.25, .25], [.75, .75]]) { g.beginPath(); g.arc(x * S, y * S, S * .13, 0, 7); g.fill(); } }],
  vichy: [.034, (g, S) => { g.fillStyle = 'rgba(255,0,0,.5)'; g.fillRect(0, 0, S / 2, S); g.fillRect(0, 0, S, S / 2); }],
  ecossais: [.11, (g, S) => { for (const r of [0, 1]) { g.save(); if (r) g.transform(0, 1, 1, 0, 0, 0); g.fillStyle = 'rgba(255,0,0,.5)'; g.fillRect(0, S * .1, S, S * .36); g.fillStyle = 'rgba(0,255,0,.65)'; g.fillRect(0, S * .7, S, S * .03); g.fillRect(0, S * .26, S, S * .02); g.fillStyle = 'rgba(255,0,0,.8)'; g.fillRect(0, S * .82, S, S * .05); g.restore(); } }],
  fleurs: [.15, scatter(15, 48, 5, (g, r) => { g.fillStyle = A; shapes.flower(g, r); })],
  etoiles: [.12, scatter(17, 38, 9, (g, r) => { g.fillStyle = A; shapes.star(g, r); })],
  coeurs: [.12, scatter(18, 36, 3, (g, r) => { g.fillStyle = A; shapes.heart(g, r); })],
  flocons: [.13, scatter(15, 46, 11, (g, r, i) => { g.fillStyle = i % 2 ? A : Bc; shapes.flake(g, r); })],
  feuilles: [.14, scatter(17, 42, 21, (g, r, i) => { g.fillStyle = i % 3 ? A : Bc; shapes.leaf(g, r); })],
  chauvesouris: [.15, scatter(12, 46, 31, (g, r) => { g.fillStyle = A; shapes.bat(g, r); })],
  citrouilles: [.14, scatter(13, 46, 41, (g, r) => { g.fillStyle = A; shapes.pumpkin(g, r); })],
  leopard: [.12, scatter(34, 27, 51, (g, r, i) => { g.fillStyle = 'rgba(255,0,0,.4)'; g.beginPath(); g.ellipse(0, 0, r * .8, r * .6, i, 0, 7); g.fill(); g.strokeStyle = A; g.lineWidth = r * .42; g.beginPath(); g.arc(0, 0, r * .85, i, i + 2.2); g.stroke(); g.beginPath(); g.arc(0, 0, r * .85, i + 3, i + 5); g.stroke(); })],
  ecailles: [.052, (g, S) => { const n = 2, w = S / n, h = w * .5; for (let j = 5; j >= -1; j--) for (let i = -1; i <= n; i++) { const x = (i + (j & 1) * .5 + .5) * w, y = j * h; g.beginPath(); g.arc(x, y, w * .54, 0, 7); const q = g.createRadialGradient(x, y, 0, x, y, w * .54); q.addColorStop(0, 'rgb(0,0,0)'); q.addColorStop(.62, 'rgb(50,0,0)'); q.addColorStop(.86, 'rgb(150,0,0)'); q.addColorStop(.93, A); q.addColorStop(1, 'rgb(230,90,0)'); g.fillStyle = q; g.fill(); } }],
  verticales: [.052, (g, S) => { g.fillStyle = A; g.fillRect(0, 0, S * .45, S); }],
  losanges: [.085, (g, S) => { for (const y of [0, S]) for (let i = 0; i < 3; i++) { g.fillStyle = i % 2 ? 'rgb(255,0,0)' : 'rgb(190,0,0)'; g.beginPath(); g.moveTo(i * S / 2, y - S / 2); g.lineTo(i * S / 2 + S / 4, y); g.lineTo(i * S / 2, y + S / 2); g.lineTo(i * S / 2 - S / 4, y); g.fill(); } }],
  confettis: [.12, scatter(46, 15, 61, (g, r, i) => { g.fillStyle = [A, 'rgb(150,0,0)', 'rgb(200,120,0)'][i % 3]; if (i % 4 === 0) { g.beginPath(); g.arc(0, 0, r * .8, 0, 7); g.fill(); } else g.fillRect(-r, -r * .42, r * 2, r * .84); })],
  tourbillon: [.15, (g, S) => { for (const [x, y] of [[.25, .25], [.75, .75]]) wrapDraw(g, S, x * S, y * S, S * .3, g => { g.strokeStyle = A; g.lineCap = 'round'; for (let a = 0; a < 17; a += .14) { g.lineWidth = S * (.012 + a * .0012); g.beginPath(); g.moveTo(Math.cos(a) * a * S * .0125, Math.sin(a) * a * S * .0125); g.lineTo(Math.cos(a + .18) * (a + .18) * S * .0125, Math.sin(a + .18) * (a + .18) * S * .0125); g.stroke(); } }); }],
  vagues: [.075, (g, S) => { const n = 2, w = S / n; for (let j = 5; j >= -1; j--) for (let i = -1; i <= n; i++) { const x = (i + (j & 1) * .5 + .5) * w, y = S - j * w * .5; g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, w * .5, 0, 7); g.fill(); g.strokeStyle = A; g.lineWidth = S * .018; for (const r of [.47, .33, .19]) { g.beginPath(); g.arc(x, y, w * r, 0, 7); g.stroke(); } } }],
  galaxie: [.26, (g, S) => { const R = rng(71); for (let i = 0; i < 26; i++) { const r = S * (.08 + R() * .14), v = 40 + R() * 70 | 0; wrapDraw(g, S, R() * S, R() * S, r, g => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, `rgba(0,${v},0,.8)`); q.addColorStop(1, `rgba(0,${v},0,0)`); g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); }); } for (let i = 0; i < 210; i++) { g.fillStyle = i % 3 ? Bc : A; const x = R() * S, y = R() * S; if (i % 14) { g.beginPath(); g.arc(x, y, .7 + R() * 1.6, 0, 7); g.fill(); } else wrapDraw(g, S, x, y, 14, g => shapes.star(g, 6 + R() * 7, 4, .25)); } }],
  eclairs: [.12, scatter(16, 40, 81, (g, r, i) => { g.fillStyle = i % 3 ? A : Bc; g.beginPath(); for (const [x, y] of [[.25, -1.1], [-.6, .15], [-.05, .15], [-.25, 1.1], [.6, -.2], [.08, -.2]]) g.lineTo(x * r, y * r); g.fill(); })],
};
export const PATTERNS = Object.keys(PAT);
const patCache = {};
export function patternTex(n) {
  if (!patCache[n]) { const c = canvas(n === 'uni' ? 4 : 512), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.width); PAT[n][1](g, c.width); patCache[n] = tex(c); }
  return patCache[n];
}
export function patternSwatch(n, c1, c2, S = 72) {
  const c = canvas(S), g = c.getContext('2d'), t = canvas(S), h = t.getContext('2d'), H = n => [1, 3, 5].map(i => parseInt(n.slice(i, i + 2), 16)), a = H(c1), b = H(c2);
  const k = Math.min(1, .075 / PAT[n][0]) , src = patternTex(n).image; h.drawImage(src, 0, 0, src.width * k, src.width * k, 0, 0, S, S);
  const d = h.getImageData(0, 0, S, S); for (let i = 0; i < d.data.length; i += 4) { const r = d.data[i] / 255, q = d.data[i + 1] / 255; for (let j = 0; j < 3; j++) d.data[i + j] = (a[j] * (1 - r) + b[j] * r) * (1 - q) + 252 * q; } g.putImageData(d, 0, 0); return c;
}

// ---------- reliefs de tissu
const BUMP = {
  lisse: [.2, null], mailles: [.026, (g, S) => { const n = 4, w = S / n; for (let y = 0; y < n + 1; y++) for (let x = 0; x < n; x++) for (const s of [-1, 1]) { g.save(); g.translate((x + .5) * w + s * w * .23, y * w); g.rotate(s * -.5); const q = g.createRadialGradient(0, 0, 0, 0, 0, w * .56); q.addColorStop(0, '#fff'); q.addColorStop(.6, '#999'); q.addColorStop(1, 'rgba(60,60,60,0)'); g.scale(.46, 1); g.fillStyle = q; g.fillRect(-w, -w, w * 2, w * 2); g.restore(); } }],
  cotes: [.012, (g, S) => { const q = g.createLinearGradient(0, 0, S, 0); q.addColorStop(0, '#000'); q.addColorStop(.35, '#fff'); q.addColorStop(.65, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, S, S); }],
  jean: [.012, (g, S) => { g.strokeStyle = '#eee'; g.lineWidth = S / 9; for (let i = -4; i < 9; i++) { g.beginPath(); g.moveTo(i * S / 4, S); g.lineTo(i * S / 4 + S, 0); g.stroke(); } }],
  laine: [.06, (g, S) => { const R = rng(4); for (let i = 0; i < 2600; i++) { const v = 60 + R() * 195 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; wrapDraw(g, S, R() * S, R() * S, 9, g => { g.beginPath(); g.arc(0, 0, 3 + R() * 5, 0, 7); g.fill(); }); } }],
};
const bumpCache = {};
const bumpTex = n => { if (!bumpCache[n]) { const c = canvas(BUMP[n][1] ? 256 : 4), g = c.getContext('2d'); g.fillStyle = '#555'; g.fillRect(0, 0, c.width, c.width); BUMP[n][1]?.(g, c.width); bumpCache[n] = tex(c); } return bumpCache[n]; };

// g : famille de tissu (1 satin, 2 velours, 3 cuir, 4 laine, 5 toile, 6 tulle, 7 paillettes, 8 fourrure, 9 coton)
export const FABRICS = {
  coton: { rough: .84, sheen: .35, b: 'lisse', g: 9 }, jersey: { rough: .8, sheen: .4, b: 'laine', bs: .0004, g: 9 }, maille: { rough: .92, sheen: .8, b: 'mailles', bs: .0024, g: 4 }, cotes: { rough: .92, sheen: .8, b: 'cotes', bs: .0016, g: 4 },
  jean: { rough: .86, sheen: .15, b: 'jean', bs: .0008, g: 5 }, laine: { rough: .96, sheen: 1, b: 'laine', bs: .0018, g: 4 }, satin: { rough: .36, sheen: .25, b: 'lisse', g: 1 }, velours: { rough: .82, sheen: 1, b: 'laine', bs: .0004, g: 2 },
  cuir: { rough: .40, sheen: 0, b: 'laine', bs: .0004, coat: .3, g: 3 }, verni: { rough: .16, sheen: 0, b: 'lisse', coat: 1 }, doudoune: { rough: .42, sheen: .15, b: 'lisse', coat: .2, g: 1 }, paillettes: { rough: .3, sheen: 0, b: 'lisse', metal: .6, seq: 1, g: 7 },
  fourrure: { rough: 1, sheen: .8, b: 'laine', bs: .004, g: 8, poil: .017 }, metal: { rough: .2, sheen: 0, b: 'lisse', metal: 1 }, verre: { rough: .06, sheen: 0, b: 'lisse', coat: 1, alpha: .42 }, perle: { rough: .22, sheen: .3, b: 'lisse', coat: .6 }, gemme: { rough: .05, sheen: 0, b: 'lisse', metal: .25, coat: 1 }, paille: { rough: .85, sheen: .1, b: 'jean', bs: .0018, g: 5 }, tulle: { rough: .9, sheen: .6, b: 'lisse', alpha: .72, g: 6 }, caoutchouc: { rough: .5, sheen: 0, b: 'lisse' }, lueur: { rough: .5, sheen: 0, b: 'lisse', glow: 1.3 },
};

const VS_HEAD = `attribute vec3 aP; varying vec3 vP; varying vec3 vRN; varying vec2 vFU; varying float vSh; attribute float aSh; uniform float uUV; uniform float uCo; uniform float uLp;`;
const FS_HEAD = `varying vec3 vP; varying vec3 vRN; varying vec2 vFU; varying float vSh; uniform float uUV; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3; uniform sampler2D uPat; uniform sampler2D uBmp; uniform float uPS; uniform float uBS; uniform float uBA; uniform float uSeq; uniform float uG; uniform float uCo; uniform float uT;
${BRUIT}
vec3 fW; vec4 tri(sampler2D t, float s){ if(uUV>.5) return texture2D(t, vFU/s); return texture2D(t, vP.xy/s)*fW.z + texture2D(t, vP.zy/s)*fW.x + texture2D(t, vP.xz/s)*fW.y; }
vec2 dom(){ if(uUV>.5) return vFU; return fW.z>.5? vP.xy : fW.x>.5 ? vP.zy : vP.xz; }
vec2 h22(vec2 p){ vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); a+=dot(a,a.yzx+33.33); return fract((a.xx+a.yz)*a.zy); }`;
const COL = `fW = pow(abs(normalize(vRN)), vec3(5.)); fW.y*=.12; fW /= fW.x+fW.y+fW.z; vec4 pt = tri(uPat,uPS); vec3 fc = mix(uC1,uC2,pt.r); fc = mix(fc,uC3,pt.g); diffuseColor.rgb = fc * vSh;
vec2 sq = dom()/.0058; sq.x += .5*mod(floor(sq.y),2.); vec2 sqi=floor(sq); vec2 sqr=h22(sqi)-.5; float sqd=length(fract(sq)-.5), sql=smoothstep(1.6,.5,length(fwidth(sq))); sqr*=mix(.45,1.,sql); if(uSeq>.5) diffuseColor.rgb *= mix(1.,mix(1.2,.35,smoothstep(.36,.5,sqd)),sql)*(.75+.6*(sqr.x+.5));
float pli=0.; bool g1=uG>.5&&uG<1.5, g2=uG>1.5&&uG<2.5, g3=uG>2.5&&uG<3.5, g4=uG>3.5&&uG<4.5, g5=uG>4.5&&uG<5.5, g6=uG>5.5&&uG<6.5, g8=uG>7.5&&uG<8.5, g9=uG>8.5;
{ vec3 q=vP; float r=fb(q*vec3(17.,7.,17.)); if(g1) pli=br(q*vec3(13.,4.5,13.))*.013+br(q*vec3(29.,9.,29.)+4.)*.003; else if(g2) pli=r*.012; else if(g9) pli=r*.0042+br(q*vec3(620.,620.,620.))*.00022; else if(g4||g5) pli=r*.008; else if(g3) pli=r*.007+br(q*330.)*.0006;
  if(g5) diffuseColor.rgb*=mix(.82,1.22,tri(uBmp,uBS).r)*(.88+.28*r); if(g4) diffuseColor.rgb*=.80+.34*tri(uBmp,uBS).r; if(g9) diffuseColor.rgb*=.965+.07*br(q*500.); if(g3) diffuseColor.rgb*=.86+.26*r;
  if(g6){ vec2 t=abs(fract(dom()/.0046)-.5); float m=smoothstep(.36,.47,max(t.x,t.y)); diffuseColor.a*=mix(.62,1.25,m); }
  if(g8){ vec2 c=dom()/.0021; c+=(vec2(br(q*160.),br(q*160.+9.))-.5)*2.4; float n=h22(floor(c)).x, d=length(fract(c)-.5); if(uCo>0.&&(n<uCo*.86||d>.62-uCo*.40)) discard; diffuseColor.rgb*=mix(.52,1.14,uCo)*(.86+.28*n); } }`;
const NRM = `float hb = tri(uBmp,uBS).r*uBA+pli; { vec3 sX=dFdx(-vViewPosition), sY=dFdy(-vViewPosition); vec3 R1=cross(sY,normal), R2=cross(normal,sX); float dt=dot(sX,R1); vec3 gr=sign(dt)*(dFdx(hb)*R1+dFdy(hb)*R2); normal=normalize(abs(dt)*normal-gr); } if(uSeq>.5){ normal=normalize(normal+vec3(sqr*.8,0.)); }`;
// reflets propres à chaque tissu
const FIN = `{ vec3 Vv=normalize(vViewPosition); float nv=saturate(dot(normal,Vv)), fr=1.-nv; vec3 dc=diffuseColor.rgb;
  if(g2) outgoingLight=outgoingLight*mix(.62,1.,fr)+dc*pow(fr,1.6)*1.1; else if(g4||g8) outgoingLight+=dc*pow(fr,2.2)*.55; else if(g9||g5) outgoingLight+=dc*pow(fr,3.)*.28;
  #if NUM_DIR_LIGHTS > 0
  { vec3 L=directionalLights[0].direction, Hh=normalize(L+Vv); float w=smoothstep(-.1,.4,dot(normal,L));
    if(g1){ vec3 T=normalize(cross(normal,vec3(0.,0.,1.))+vec3(1e-4,1e-4,0.)); T=normalize(cross(vec3(1.,0.,0.),normal)); float th=dot(T,Hh), sn=sqrt(max(0.,1.-th*th)); outgoingLight+=directionalLights[0].color*w*(dc*.5+.05)*(pow(sn,26.)*.30+pow(sn,140.)*.22)*(.35+.65*nv); }
    if(uSeq>.5){ float e=pow(max(0.,dot(normalize(normal+vec3(sqr.yx*.5,0.)),Hh)),70.); float tw=.5+.5*sin(uT*2.4+sqr.x*60.); outgoingLight+=directionalLights[0].color*(dc+.25)*e*(1.5+3.*tw)+dc*step(.965,h22(sqi+floor(uT*1.6+sqr.y*5.)).x)*1.6; } }
  #endif
}\n#include <opaque_fragment>`;

export function fabric({ f = 'coton', c1 = '#ffffff', c2 = '#ffffff', c3 = '#fffaf2', pat = 'uni', uv = false, double = false, couche = 0 }) {
  const F = FABRICS[f], m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: F.rough, metalness: F.metal || 0, sheen: F.sheen || 0, sheenRoughness: .5, clearcoat: F.coat || 0, clearcoatRoughness: .2, side: double ? THREE.DoubleSide : THREE.FrontSide, shadowSide: THREE.BackSide });
  if (F.sheen) m.sheenColor.set(c1).lerp(new THREE.Color('#fff'), .4).multiplyScalar(.5);
  if (F.glow) { m.emissive.set(c1); m.emissiveIntensity = F.glow; }
  if (F.alpha) { m.transparent = true; m.opacity = F.alpha; m.depthWrite = true; }
  const U = { uC1: { value: new THREE.Color(c1) }, uC2: { value: new THREE.Color(c2) }, uC3: { value: new THREE.Color(c3) }, uPat: { value: patternTex(pat) }, uPS: { value: PAT[pat][0] }, uBmp: { value: bumpTex(F.b) }, uBS: { value: BUMP[F.b][0] }, uBA: { value: couche ? 0 : F.bs || 0 }, uSeq: { value: F.seq || 0 }, uUV: { value: uv ? 1 : 0 }, uG: { value: F.g || 0 }, uCo: { value: couche }, uLp: { value: F.poil || 0 }, uT: VENT };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = VS_HEAD + '\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=aP; vRN=normal; vFU=uv; vSh=aSh; if(uCo>0.) transformed+=normalize(normal+vec3(0.,-.35*uCo,0.))*uLp*uCo;');
    s.fragmentShader = FS_HEAD + '\n' + s.fragmentShader.replace('#include <map_fragment>', COL).replace('#include <normal_fragment_maps>', NRM).replace('#include <opaque_fragment>', FIN);
  };
  m.customProgramCacheKey = () => 'fab'; m.userData.U = U; return m;
}
// fourrure : des couches de plus en plus clairsemées autour de la forme
export const COUCHES = LOW ? 6 : 11;
export const pelage = (o, n = COUCHES) => FABRICS[o.f].poil ? Array.from({ length: n }, (_, i) => fabric({ ...o, couche: (i + 1) / n })) : [];

// ---------- peau
export function skinMat(color, map) {
  const m = new THREE.MeshPhysicalMaterial({ color: map ? 0xffffff : color, map: map || null, roughness: .52, sheen: .45, sheenRoughness: .45, clearcoat: map ? .12 : .06, clearcoatRoughness: .35 });
  m.sheenColor.set('#ffae98').multiplyScalar(.32); m.onBeforeCompile = s => { s.fragmentShader = 'float peauM=1.;\n' + s.fragmentShader.replace('#include <opaque_fragment>', PEAU); }; m.customProgramCacheKey = () => 'peau'; return m;
}

// ---------- cheveux
let strand;
function strandTex() {
  if (strand) return strand; const c = canvas(256, 512), g = c.getContext('2d'), R = rng(8); g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 620; i++) { const v = R() < .5 ? 40 + R() * 90 : 190 + R() * 65, x = R() * 256, w = .6 + R() * 2.2; g.strokeStyle = `rgba(${v | 0},${v | 0},${v | 0},${.1 + R() * .3})`; g.lineWidth = w; for (const o of [-256, 0, 256]) { g.beginPath(); g.moveTo(x + o, -5); g.lineTo(x + o, 517); g.stroke(); } }
  return strand = tex(c);
}
export function hairMat(c1, c2) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .56, side: THREE.DoubleSide, envMapIntensity: .7 });
  const U = { uC1: { value: new THREE.Color(c1) }, uC2: { value: new THREE.Color(c2) }, uSt: { value: strandTex() }, uT: VENT, uBal: { value: new THREE.Vector3() } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'attribute float aTip; attribute float aSh; attribute vec3 aT; attribute vec3 aP; uniform float uT; uniform vec3 uBal; varying vec3 vT; varying float vTip; varying float vSh; varying vec2 vHU; varying vec3 vHP;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvTip=aTip; vSh=aSh; vHU=uv; vHP=aP; vT=normalMatrix*aT;
      { float lo=smoothstep(1.56,1.12,aP.y)+.5*smoothstep(.13,.30,length(aP-vec3(0.,1.62,0.))); float ph=aP.x*9.+aP.y*7.+aP.z*5.; vec3 vb=vec3(sin(uT*1.35+ph)*.0042+sin(uT*2.3+ph*1.7)*.0015,0.,cos(uT*1.1+ph)*.0028)+uBal; vec2 rd=normalize(aP.xz+1e-4); float de=dot(vb.xz,rd); vb.xz+=rd*max(0.,-de); transformed+=vb*lo; }`);
    s.fragmentShader = `varying vec3 vT; varying float vTip; varying float vSh; varying vec2 vHU; varying vec3 vHP; uniform vec3 uC1; uniform vec3 uC2; uniform sampler2D uSt; float st0,st1;\n${BRUIT}\n` + s.fragmentShader
      .replace('#include <map_fragment>', `st0=texture2D(uSt,vHU*vec2(1.,.25)).r; st1=texture2D(uSt,vHU*vec2(2.7,.31)+.37).r; float me=br(vec3(floor(vHU.x*7.)*3.1,vHU.y*.6,2.));
        vec3 hc=mix(uC1,uC2,vTip); hc=mix(hc*vec3(.80,.74,.72),hc*vec3(1.20,1.12,1.02),me); diffuseColor.rgb=hc*smoothstep(.35,1.1,vSh)*1.08*mix(.62,1.22,st0*.6+st1*.4); diffuseColor.rgb*=mix(1.,.80,smoothstep(.10,.0,length(vHP-vec3(vHP.x,1.735,.03)))*.5);`)
      .replace('#include <normal_fragment_maps>', 'vec3 hT=normalize(vT+vec3(1e-5)); vec3 hB=cross(normal,hT); normal=normalize(normal+hB*((st0-.6)*.42+(st1-.6)*.26));')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      { vec3 L=directionalLights[0].direction, V=normalize(vViewPosition), H=normalize(L+V); float dc=(st0-.6)*.34+(st1-.6)*.22; float w=smoothstep(-.25,.55,dot(normal,L));
        vec3 T1=normalize(hT+normal*(dc-.10)), T2=normalize(hT+normal*(dc+.17)); float a=dot(T1,H), b=dot(T2,H); float s1=pow(sqrt(max(0.,1.-a*a)),150.), s2=pow(sqrt(max(0.,1.-b*b)),24.);
        vec3 lc=directionalLights[0].color; reflectedLight.directSpecular+=lc*w*(vec3(.055)*s1+(diffuseColor.rgb*.46+.008)*s2*(.55+.7*st1));
        float bk=pow(saturate(dot(-L,V)*.5+.5),3.)*pow(1.-saturate(dot(normal,V)),2.); reflectedLight.directDiffuse+=lc*diffuseColor.rgb*bk*.7; }
      #endif
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.5)*.28;`);
  };
  m.customProgramCacheKey = () => 'hair'; m.userData.U = U; return m;
}
