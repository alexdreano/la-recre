// Le bruit des matières (nuages, terre, bois, herbe…), calculé une fois pour toutes dans une petite image : le lire coûte une lecture au lieu de quatre sinus par octave.
// Mêmes valeurs qu'avant : c'est la carte graphique elle-même qui les range, avec la même formule.
//   BN, BN_289          la fonction `bn` d'un shader, à mettre à la place de l'ancienne, juste après `b1`. BN_289 : pour les jeux dont le bruit se répète tous les 289 carreaux
//   brancherBruit(R)    juste après avoir créé le rendu. Rien à ajouter aux matières : la table reste sur la dernière place de texture, que Three.js n'atteint jamais
import * as THREE from 'three';

const COTE = 512, PLACE = 15, SUITE = 'return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}', DEBUT = 'uniform highp sampler2D uBruit; float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);';
export const BN_289 = `${DEBUT}vec4 h=texelFetch(uBruit,ivec2(min(mod(i,289.),288.)),0);${SUITE}`;
// ailleurs, la table couvre les carreaux de −256 à 255 ; plus loin, le calcul d'origine reprend
export const BN = `${DEBUT}vec4 h; if(max(abs(i.x+.5),abs(i.y+.5))<${COTE / 2}.) h=texelFetch(uBruit,ivec2(i)+${COTE / 2},0); else h=vec4(b1(i),b1(i+vec2(1,0)),b1(i+vec2(0,1)),b1(i+1.));${SUITE}`;

const TABLE = m => `float b1(vec2 p){${m ? 'p=mod(p,vec2(289.));' : ''}return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} void main(){ vec2 i=floor(gl_FragCoord.xy)-${m ? '0.' : COTE / 2 + '.'}; gl_FragColor=vec4(b1(i),b1(i+vec2(1,0)),b1(i+vec2(0,1)),b1(i+1.)); }`;
// là où la carte graphique ne sait pas écrire des nombres exacts, le processeur s'en charge
function calcul(n, m) { const b = (x, y) => { if (m) { x %= 289; y %= 289; } const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return s - Math.floor(s); }, d = new Float32Array(n * n * 4), o = m ? 0 : n / 2; for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++) for (const [a, c] of [[0, 0], [1, 0], [0, 1], [1, 1]]) d[k++] = b(x - o + a, y - o + c); const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; R0.initTexture(t); return t; }
let R0;
export function brancherBruit(R, m = false) {
  const g = R.getContext(), n = m ? 289 : COTE; let t; R0 = R;
  if (g.getExtension('EXT_color_buffer_float')) {
    const rt = new THREE.WebGLRenderTarget(n, n, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }), S = new THREE.Scene(), p = new THREE.PlaneGeometry(2, 2);
    const q = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: TABLE(m) }), o = new THREE.Mesh(p, q), avant = R.getRenderTarget(); o.frustumCulled = false; S.add(o); R.setRenderTarget(rt); R.render(S, new THREE.Camera()); R.setRenderTarget(avant); p.dispose(); q.dispose(); t = rt.texture;
  } else t = calcul(n, m);
  R.state.activeTexture(g.TEXTURE0 + PLACE); R.state.bindTexture(g.TEXTURE_2D, R.properties.get(t).__webglTexture); R.state.activeTexture(g.TEXTURE0);
  const vus = new WeakSet(), sert = g.useProgram; g.useProgram = p => { sert.call(g, p); if (p && !vus.has(p)) { vus.add(p); const u = g.getUniformLocation(p, 'uBruit'); if (u) g.uniform1i(u, PLACE); } };
}
