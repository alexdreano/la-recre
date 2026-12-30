// Le bruit des matières (nuages, terre, bois, herbe…), calculé une fois pour toutes dans une petite image : le lire coûte une lecture au lieu de quatre sinus par octave.
// Mêmes valeurs qu'avant : c'est la carte graphique elle-même qui les range, avec la même formule. Elles sont gardées sous forme d'entiers, que tout appareil WebGL2 sait écrire.
//   BN, BN_289          la fonction `bn` d'un shader, à mettre à la place de l'ancienne, juste après `b1`. BN_289 : pour les jeux dont le bruit se répète tous les 289 carreaux
//   brancherBruit(R)    juste après avoir créé le rendu (R, true avec BN_289). Rien à ajouter aux matières : la table reste sur la place de texture 15.
// Three.js remplit ses places à partir de 0 : aucune matière d'un jeu qui s'en sert ne doit porter seize textures (la plus chargée en a six).
import * as THREE from 'three';

const COTE = 512, PLACE = 15, SUITE = 'return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}', DEBUT = 'uniform highp usampler2D uBruit; float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);';
export const BN_289 = `${DEBUT}vec4 h=uintBitsToFloat(texelFetch(uBruit,ivec2(min(mod(i,289.),288.)),0));${SUITE}`;
// ailleurs, la table couvre les carreaux de −256 à 255 ; plus loin, le calcul d'origine reprend
export const BN = `${DEBUT}vec4 h; if(max(abs(i.x+.5),abs(i.y+.5))<${COTE / 2}.) h=uintBitsToFloat(texelFetch(uBruit,ivec2(i)+${COTE / 2},0)); else h=vec4(b1(i),b1(i+vec2(1,0)),b1(i+vec2(0,1)),b1(i+1.));${SUITE}`;

const TABLE = m => `layout(location=0) out highp uvec4 sortie; float b1(vec2 p){${m ? 'p=mod(p,vec2(289.));' : ''}return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} void main(){ vec2 i=floor(gl_FragCoord.xy)-${m ? '0.' : COTE / 2 + '.'}; sortie=floatBitsToUint(vec4(b1(i),b1(i+vec2(1,0)),b1(i+vec2(0,1)),b1(i+1.))); }`;
export function brancherBruit(R, m = false) {
  if (R.rust) return; // le moteur Rust a sa propre table
  const g = R.getContext(), n = m ? 289 : COTE, t = new THREE.WebGLRenderTarget(n, n, { format: THREE.RGBAIntegerFormat, type: THREE.UnsignedIntType, internalFormat: 'RGBA32UI', minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const S = new THREE.Scene(), p = new THREE.PlaneGeometry(2, 2), q = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, blending: THREE.NoBlending, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: TABLE(m) }), o = new THREE.Mesh(p, q), avant = R.getRenderTarget();
  o.frustumCulled = false; S.add(o); R.setRenderTarget(t); R.render(S, new THREE.Camera()); R.setRenderTarget(avant); p.dispose(); q.dispose();
  R.state.activeTexture(g.TEXTURE0 + PLACE); R.state.bindTexture(g.TEXTURE_2D, R.properties.get(t.texture).__webglTexture); R.state.activeTexture(g.TEXTURE0);
  const vus = new WeakSet(), sert = g.useProgram; g.useProgram = p => { sert.call(g, p); if (p && !vus.has(p)) { vus.add(p); const u = g.getUniformLocation(p, 'uBruit'); if (u) g.uniform1i(u, PLACE); } };
}
