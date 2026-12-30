// Les matières de Three.js, retouchées ou à programme propre, pour le moteur Rust : leur GLSL est préparé ici, traduit en WGSL par le moteur, puis entouré de ce que le moteur attend.
// Une matière ordinaire retouchée (`onBeforeCompile`) garde ses retouches ; sa lumière, ses ombres et ses reflets deviennent ceux du moteur.
//   preparer(M, m, g, serie)   le programme de la matière `m` sur la forme `g` : { nom, attributs, exemplaires, images, ranger(m) }
import * as THREE from 'three';

const TAILLES = { float: 1, vec2: 2, vec3: 3, vec4: 4, int: 1, bool: 1 }, WG = ['', 'f32', 'vec2f', 'vec3f', 'vec4f'], mot = (n, plus = '') => new RegExp(`(?<![\\w.])${n}\\b${plus}`, 'g'), sert = (t, n) => mot(n).test(t);

/* ── Les morceaux de Three.js dont on garde le sens ── */
const COMMUN = `#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#define saturate( a ) clamp( a, 0.0, 1.0 )
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; } vec3 pow2( const in vec3 x ) { return x*x; } float pow3( const in float x ) { return x*x*x; } float pow4( const in float x ) { float x2 = x*x; return x2*x2; } float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); } float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); } float luminance( const in vec3 rgb ) { return dot( vec3( 0.2126729, 0.7151522, 0.0721750 ), rgb ); }
float rand( const in vec2 uv ) { return fract( sin( mod( dot( uv.xy, vec2( 12.9898, 78.233 ) ), PI ) ) * 43758.5453 ); }
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) { return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz ); } vec3 transformDirection( in vec3 dir, in mat4 matrix ) { return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz ); }
bool isPerspectiveMatrix( mat4 m ) { return m[2][3] == -1.0; }
struct ReflectedLight { vec3 directDiffuse; vec3 directSpecular; vec3 indirectDiffuse; vec3 indirectSpecular; };
struct GeometricContext { vec3 position; vec3 normal; vec3 viewDir; };
struct PhysicalMaterial { vec3 diffuseColor; float roughness; vec3 specularColor; float specularF90; float clearcoat; float clearcoatRoughness; vec3 sheenColor; float sheenRoughness; };`;
const UV = 'varying vec2 vUv; varying vec2 vMapUv;', MV = 'vec4 mvPosition=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nmvPosition=instanceMatrix*mvPosition;\n#endif\nmvPosition=modelViewMatrix*mvPosition; gl_Position=projectionMatrix*mvPosition;';
const VC = '\n#ifdef USE_COLOR_ALPHA\nvarying vec4 vColor;\n#elif defined(USE_COLOR)||defined(USE_INSTANCING_COLOR)\nvarying vec3 vColor;\n#endif\n';
const SOMMETS = {
  common: COMMUN, uv_pars_vertex: UV, uv_vertex: 'vUv=uv; vMapUv=(zMapUv*vec3(uv,1.)).xy;', color_pars_vertex: VC,
  color_vertex: '\n#ifdef USE_COLOR_ALPHA\nvColor=color;\n#elif defined(USE_COLOR)\nvColor=color;\n#elif defined(USE_INSTANCING_COLOR)\nvColor=vec3(1.);\n#endif\n#ifdef USE_INSTANCING_COLOR\nvColor.xyz*=instanceColor;\n#endif',
  beginnormal_vertex: 'vec3 objectNormal=vec3(normal);', defaultnormal_vertex: 'vec3 transformedNormal=objectNormal;\n#ifdef USE_INSTANCING\nmat3 zIm=mat3(instanceMatrix); transformedNormal/=vec3(dot(zIm[0],zIm[0]),dot(zIm[1],zIm[1]),dot(zIm[2],zIm[2])); transformedNormal=zIm*transformedNormal;\n#endif\ntransformedNormal=normalMatrix*transformedNormal;',
  normal_pars_vertex: 'varying vec3 vNormal;', normal_vertex: 'vNormal=normalize(transformedNormal);', begin_vertex: 'vec3 transformed=vec3(position);', project_vertex: MV,
  worldpos_vertex: '\n#ifdef USE_INSTANCING\nvec4 worldPosition=modelMatrix*instanceMatrix*vec4(transformed,1.);\n#else\nvec4 worldPosition=modelMatrix*vec4(transformed,1.);\n#endif\n', shadowmap_pars_vertex: 'varying vec3 vZM;', shadowmap_vertex: 'vZM=worldPosition.xyz;', fog_pars_vertex: 'varying float vFogDepth;', fog_vertex: 'vFogDepth=-mvPosition.z;',
};
const POINTS = {
  common: COMMUN, uv_pars_fragment: UV, map_pars_fragment: 'uniform sampler2D map;', map_fragment: '\n#ifdef USE_MAP\ndiffuseColor*=texture2D(map,vMapUv);\n#endif\n', color_pars_fragment: VC, color_fragment: '\n#ifdef USE_COLOR_ALPHA\ndiffuseColor*=vColor;\n#elif defined(USE_COLOR)||defined(USE_INSTANCING_COLOR)\ndiffuseColor.rgb*=vColor;\n#endif',
  alphamap_pars_fragment: 'uniform sampler2D alphaMap;', alphamap_fragment: '\n#ifdef USE_ALPHAMAP\ndiffuseColor.a*=texture2D(alphaMap,vMapUv).g;\n#endif\n', alphatest_pars_fragment: 'uniform float alphaTest;', alphatest_fragment: '\n#ifdef USE_ALPHATEST\nif(diffuseColor.a<alphaTest) discard;\n#endif\n',
  roughnessmap_pars_fragment: 'uniform sampler2D roughnessMap;', roughnessmap_fragment: 'float roughnessFactor=roughness;\n#ifdef USE_ROUGHNESSMAP\nroughnessFactor*=texture2D(roughnessMap,vMapUv).g;\n#endif\n', metalnessmap_pars_fragment: 'uniform sampler2D metalnessMap;', metalnessmap_fragment: 'float metalnessFactor=metalness;\n#ifdef USE_METALNESSMAP\nmetalnessFactor*=texture2D(metalnessMap,vMapUv).b;\n#endif\n',
  normal_pars_fragment: 'varying vec3 vNormal;', normalmap_pars_fragment: 'uniform sampler2D normalMap; uniform vec2 normalScale; uniform sampler2D bumpMap; uniform float bumpScale;',
  normal_fragment_begin: 'float faceDirection=gl_FrontFacing?1.:-1.;\n#ifdef FLAT_SHADED\nvec3 normal=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));\n#else\nvec3 normal=normalize(vNormal);\n#ifdef DOUBLE_SIDED\nnormal*=faceDirection;\n#endif\n#ifdef FLIP_SIDED\nnormal=-normal;\n#endif\n#endif\nvec3 nonPerturbedNormal=normal;',
  normal_fragment_maps: '\n#ifdef USE_NORMALMAP\n{ vec3 zA=dFdx(-vViewPosition),zB=dFdy(-vViewPosition); vec2 zC=dFdx(vMapUv),zD=dFdy(vMapUv); vec3 zE=cross(zB,normal),zF=cross(normal,zA),zT=zE*zC.x+zF*zD.x,zU=zE*zC.y+zF*zD.y; float zG=max(dot(zT,zT),dot(zU,zU)); float zH=zG==0.?0.:inversesqrt(zG); vec3 zN=texture2D(normalMap,vMapUv).xyz*2.-1.; zN.xy*=normalScale; normal=normalize(zT*zH*zN.x+zU*zH*zN.y+normal*zN.z); }\n#elif defined(USE_BUMPMAP)\n{ vec2 zC=dFdx(vMapUv),zD=dFdy(vMapUv); float zO=bumpScale*texture2D(bumpMap,vMapUv).x; vec2 zH=vec2(bumpScale*texture2D(bumpMap,vMapUv+zC).x-zO,bumpScale*texture2D(bumpMap,vMapUv+zD).x-zO); vec3 zA=normalize(dFdx(-vViewPosition)),zB=normalize(dFdy(-vViewPosition)),zR=cross(zB,normal),zS=cross(normal,zA); float zJ=dot(zA,zR)*faceDirection; vec3 zK=sign(zJ)*(zH.x*zR+zH.y*zS); normal=normalize(abs(zJ)*normal-zK); }\n#endif\n',
  clearcoat_normal_fragment_begin: 'vec3 clearcoatNormal=nonPerturbedNormal;', emissivemap_pars_fragment: 'uniform sampler2D emissiveMap;', emissivemap_fragment: '\n#ifdef USE_EMISSIVEMAP\ntotalEmissiveRadiance*=texture2D(emissiveMap,vMapUv).rgb;\n#endif\n',
  lights_physical_pars_fragment: 'uniform float envMapIntensity; uniform float zLisere; vec3 zz_lumiere(vec3 zb,vec3 zn,vec3 zc,vec3 zp,vec4 zr,vec2 zv){ return zb+zn+zc+zp+zr.xyz+vec3(zv,0.); }',
  shadowmask_pars_fragment: 'varying vec3 vZM; float zz_masque(vec3 zp){ return zp.x+zp.y+zp.z; } float getShadowMask(){ return zz_masque(vZM); }',
  lights_physical_fragment: 'PhysicalMaterial material; material.diffuseColor=diffuseColor.rgb*(1.-metalnessFactor); material.roughness=roughnessFactor; material.specularColor=mix(vec3(.04),diffuseColor.rgb,metalnessFactor); material.clearcoat=zVernis.x; material.clearcoatRoughness=zVernis.y;',
  lights_fragment_end: 'reflectedLight.directDiffuse+=zz_lumiere(diffuseColor.rgb,normal,clearcoatNormal,vViewPosition,vec4(roughnessFactor,metalnessFactor,envMapIntensity,zLisere),zVernis);',
  opaque_fragment: '\n#ifdef OPAQUE\ndiffuseColor.a=1.;\n#endif\ngl_FragColor=vec4(outgoingLight,diffuseColor.a);', fog_pars_fragment: 'varying float vFogDepth; vec3 zz_brume(vec3 zc,float zd){ return zc*zd; }', fog_fragment: '\n#ifdef USE_FOG\ngl_FragColor.rgb=zz_brume(gl_FragColor.rgb,vFogDepth);\n#endif\n',
  map_particle_pars_fragment: 'uniform sampler2D map;', map_particle_fragment: '\n#ifdef USE_MAP\ndiffuseColor*=texture2D(map,vec2(gl_PointCoord.x,1.-gl_PointCoord.y));\n#endif\n',
};
// Lambert, Phong et les autres prennent la lumière du moteur, sans brillant
const MATS = ['lambert', 'phong', 'toon'].reduce((o, k) => { o[`lights_${k}_pars_fragment`] = POINTS.lights_physical_pars_fragment + ' const float roughnessFactor=.95; const float metalnessFactor=0.;'; o[`lights_${k}_fragment`] = 'vec3 clearcoatNormal=normal;'; return o; }, {}); Object.assign(POINTS, MATS);

const BRUIT = /uniform\s+(?:highp\s+)?usampler2D uBruit;\s*float bn\(vec2 p\)\{[\s\S]*?mix\(h\.z,h\.w,f\.x\),f\.y\);\}/g, SON_BRUIT = 'fn zz_bn(p: vec2f) -> f32 { return bn(p); }'; // la table du bruit : celle du moteur
// les jeux donnent volontiers leurs bornes à l'envers : WebGL l'accepte, WebGPU non
const LISSE = [['float', 'float'], ['float', 'vec2'], ['float', 'vec3'], ['float', 'vec4'], ['vec2', 'vec2'], ['vec3', 'vec3'], ['vec4', 'vec4']].map(([b, x]) => `${x} zLisse(${b} a,${b} b,${x} x){ ${x} t=clamp((x-a)/(b-a),0.,1.); return t*t*(3.-2.*t); }`).join('\n');
const inclure = (t, L) => { for (let i = 0; i < 3 && /#include/.test(t); i++) t = t.replace(/^[ \t]*#include +<([\w\d./]+)>|#include\s*<([\w\d./]+)>/gm, (_, a, b) => `\n${L[a || b] ?? ''}\n`); return t; };
const sansNotes = t => t.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, '');
/** ne garde que les branches vraies : le traducteur n'aime pas les déclarations cachées */
function conditions(t, D) {
  const out = [], P = []; const vrai = c => { let e = c.replace(/defined\s*\(\s*(\w+)\s*\)|defined\s+(\w+)/g, (_, a, b) => +((a || b) in D)); e = e.replace(/[A-Za-z_]\w*/g, n => n in D && /^[\d.]+$/.test(String(D[n]).trim()) ? D[n] : 0); try { return !!Function(`return (${e})`)(); } catch { return false; } };
  for (let l of t.split('\n')) {
    const m = /^\s*#\s*(ifdef|ifndef|if|elif|else|endif|define|undef|extension|version|pragma)\b\s*(.*)$/.exec(l), la = P.every(p => p.la); if (!m) { if (la) out.push(l); continue; } const [, k, r] = m;
    if (k === 'ifdef' || k === 'ifndef' || k === 'if') { const v = k === 'if' ? la && vrai(r) : (r.trim().split(/\s/)[0] in D) === (k === 'ifdef'); P.push({ la: v, eu: v }); } else if (k === 'elif') { const p = P.at(-1); p.la = !p.eu && vrai(r); p.eu ||= p.la; } else if (k === 'else') { const p = P.at(-1); p.la = !p.eu; p.eu = true; } else if (k === 'endif') P.pop();
    else if (la && k === 'define') { const d = /^(\w+)(\()?/.exec(r); D[d[1]] = d[2] ? '(' : r.slice(d[1].length).trim(); out.push(l); } else if (la && k === 'undef') { delete D[r.trim()]; out.push(l); }
  } return out.join('\n');
}
// « uniform vec3 a, b[4]; » : [type, nom, taille]
function sortir(t, sorte, D) {
  const L = []; t = t.replace(new RegExp(`\\b(?:flat\\s+)?${sorte}\\s+(?:(?:high|medium|low)p\\s+)?(\\w+)\\s+([^;(){}]+);`, 'g'), (_, type, noms) => { for (const n of noms.split(',')) { const q = /(\w+)\s*(?:\[\s*([^\]]+)\])?/.exec(n); if (L.some(x => x[1] === q[1])) continue; let k = 0; if (q[2]) { const e = q[2].replace(/[A-Za-z_]\w*/g, x => D[x] ?? (new RegExp(`const\\s+int\\s+${x}\\s*=\\s*(\\d+)`).exec(t)?.[1] || 0)); k = Function(`return ${e}`)(); } L.push([type, q[1], k]); } return ' '; }); return [t, L];
}
// a[i] → a[i].x : dans un réglage, chaque nombre d'une liste occupe quatre places
function indices(t, n, suite) { let i = 0; const r = mot(n, '\\s*\\['); let m, out = ''; while ((r.lastIndex = i, m = r.exec(t))) { let j = r.lastIndex, k = 1; while (k && j < t.length) { if (t[j] === '[') k++; if (t[j] === ']') k--; j++; } out += t.slice(i, j) + suite; i = j; } return out + t.slice(i); }

const BASE = 'position normal uv uv1 uv2 color tangent'.split(' '), T_BASE = { position: 'vec3', normal: 'vec3', uv: 'vec2', uv1: 'vec2', uv2: 'vec2', color: 'vec3', tangent: 'vec4' };
const MATRICES = [['mat4', 'modelMatrix'], ['mat4', 'modelViewMatrix'], ['mat4', 'projectionMatrix'], ['mat4', 'viewMatrix'], ['mat4', 'instanceMatrix'], ['mat3', 'normalMatrix'], ['vec3', 'cameraPosition'], ['vec3', 'instanceColor'], ['bool', 'isOrthographic']];
const sources = new WeakMap(), faits = new Map(); let numero = 0;

/** le GLSL d'une matière, retouches comprises, et ses réglages vivants */
function source(m) {
  let s = sources.get(m); if (s && s.version === m.version) return s; const type = m.isShaderMaterial ? null : m.isMeshPhysicalMaterial || m.isMeshStandardMaterial ? 'physical' : m.isMeshBasicMaterial ? 'basic' : m.isMeshLambertMaterial ? 'lambert' : m.isMeshPhongMaterial ? 'phong' : m.isMeshToonMaterial ? 'toon' : m.isPointsMaterial ? 'points' : m.isSpriteMaterial ? 'sprite' : m.isShadowMaterial ? 'shadow' : m.isMeshNormalMaterial ? 'normal' : 'basic';
  const sh = m.isShaderMaterial ? { uniforms: m.uniforms, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader } : { uniforms: {}, vertexShader: THREE.ShaderLib[type].vertexShader, fragmentShader: THREE.ShaderLib[type].fragmentShader };
  m.onBeforeCompile?.(sh, { rust: true, capabilities: { isWebGL2: true } }); s = { version: m.version, type, sh, U: { ...sh.uniforms } }; sources.set(m, s); return s;
}
const val = (m, k) => { const v = m[k]; return v?.isTexture ? v.image ? v : null : v; };
function reglage(m, s, n) { // la valeur d'un réglage : celui du programme, sinon celui de la matière
  const u = s.U[n]; if (u && 'value' in u) return u.value; if (n === 'diffuse') return m.color; if (n === 'zMapUv') { const t = m.map || m.normalMap || m.roughnessMap || m.emissiveMap || m.bumpMap || m.alphaMap; if (!t) return IDENTITE; if (t.matrixAutoUpdate) t.updateMatrix(); return t.matrix; }
  if (n === 'emissive') return m.emissive && _c.copy(m.emissive).multiplyScalar(m.emissiveIntensity ?? 1); if (n === 'zVernis') return _v2.set(m.clearcoat || 0, m.clearcoatRoughness || .06); if (n === 'zLisere') return m.userData.lisere ?? .3; if (n === 'envMapIntensity') return m.envMapIntensity ?? 1; if (n === 'size') return m.size; if (n === 'scale') return (document.querySelector('#scene canvas')?.height || innerHeight) / 2; return val(m, n);
}
const IDENTITE = new THREE.Matrix3(), _c = new THREE.Color(), _v2 = new THREE.Vector2();

function definir(m, s, g, serie) {
  const D = { ...(m.defines || {}) }, a = g.attributes, met = (k, v) => { if (v) D[k] = ''; }; met('USE_INSTANCING', serie.matrice); met('USE_INSTANCING_COLOR', serie.couleur); if (s.type || m.vertexColors) { const c = m.vertexColors && a.color; met('USE_COLOR', c); met('USE_COLOR_ALPHA', c && a.color.itemSize === 4); }
  if (!s.type) { met('USE_FOG', m.fog); return D; } for (const [k, d] of [['map', 'USE_MAP'], ['alphaMap', 'USE_ALPHAMAP'], ['normalMap', 'USE_NORMALMAP'], ['bumpMap', 'USE_BUMPMAP'], ['roughnessMap', 'USE_ROUGHNESSMAP'], ['metalnessMap', 'USE_METALNESSMAP'], ['emissiveMap', 'USE_EMISSIVEMAP']]) met(d, m[k]);
  met('USE_UV', true); met('USE_ALPHATEST', m.alphaTest > 0); met('FLAT_SHADED', m.flatShading); met('DOUBLE_SIDED', m.side === 2); met('FLIP_SIDED', m.side === 1); met('OPAQUE', !m.transparent && m.blending === 1); met('USE_FOG', m.fog !== false); met('USE_SIZEATTENUATION', m.sizeAttenuation); met('STANDARD', s.type === 'physical'); return D;
}

/** prépare un côté du programme : un texte que le traducteur accepte */
function adapter(t, L, D0, extra) {
  const D = { ...D0 }; let x = conditions(sansNotes(inclure(t, L)), D); x = x.replace(/\bprecision\s+\w+\s+\w+\s*;/g, '').replace(/\b(highp|mediump|lowp)\b/g, '').replace(/\binvariant\s+[^;]+;/g, '').replace(/\bconst\s+in\b/g, 'in').replace(/\bsmoothstep\b/g, 'zLisse').replace(/\bdFdy\b/g, 'zDy').replace(BRUIT, 'float zz_bn(vec2 p){return p.x+p.y;} float bn(vec2 p){return zz_bn(p);}'); let U, A, V; [x, U] = sortir(x, 'uniform', D); [x, A] = sortir(x, 'attribute', D); [x, V] = sortir(x, 'varying', D); if (!V.length) { let W; [x, W] = sortir(x, '(?:in|out)', D); V = W; }
  return { x, U, A, V, D };
}
function ecrire(c, sommets, U, S, V, A) { // les déclarations, puis le texte
  let x = c.x; const G = [], decl = [];
  for (const [type, n, k] of U) { if (type === 'sampler2D') continue; if (k && TAILLES[type] < 4) x = indices(x, n, '.' + 'xyz'.slice(0, TAILLES[type])); if (type === 'bool') x = x.replace(mot(n), `(${n}!=0)`); }
  for (const [i, n] of S.entries()) { decl.push(`layout(set=1,binding=${1 + i * 2}) uniform texture2D ${n}_T; layout(set=1,binding=${2 + i * 2}) uniform sampler ${n}_S;`); x = x.replace(new RegExp(`\\b(texture2DProj|textureProj|texture2D|texture|texture2DLodEXT|textureLod|texture2DLod|textureGrad|texelFetch|textureSize)\\s*\\(\\s*${n}\\b`, 'g'), (_, f) => { const l = /Lod/.test(f); return `${l ? 'textureLod' : /Proj/.test(f) ? 'textureProj' : f === 'texture2D' || f === 'texture' ? 'texture' : f}(sampler2D(${n}_T,${n}_S)`; }); }
  if (sommets) x = x.replace(/\btexture\(sampler2D\((\w+),(\w+)\),/g, 'zTex(sampler2D($1,$2),'); // sans dérivée possible : la version la plus fine
  if (sommets) { let i; while ((i = x.indexOf('zTex(')) >= 0) { let j = i + 5, k = 1; while (k) { if (x[j] === '(') k++; if (x[j] === ')') k--; j++; } x = x.slice(0, i) + 'textureLod(' + x.slice(i + 5, j - 1) + ',0.)' + x.slice(j); } }
  const noms = { gl_Position: ['vec4', 'zz_pos'], gl_PointSize: ['float', 'zz_taille'], gl_FragColor: ['vec4', 'zz_couleur'], pc_fragColor: ['vec4', 'zz_couleur'], gl_FragCoord: ['vec4', 'zz_ecran'], gl_PointCoord: ['vec2', 'zz_grain'], gl_FrontFacing: ['bool', 'zz_face'], gl_InstanceID: ['int', 'zz_rang'], gl_VertexID: ['int', 'zz_sommet'] };
  for (const [n, [type, z]] of Object.entries(noms)) if (sert(x, n) || sommets && n === 'gl_Position' || !sommets && n === 'gl_FragColor') { x = x.replace(mot(n), z); if (!decl.includes(`${type} ${z};`)) decl.push(`${type} ${z};`); G.push(z); }
  for (const [type, n] of MATRICES) if (sert(x, n)) { x = x.replace(mot(n), 'zz_' + n); decl.push(`${type} zz_${n};`); G.push('zz_' + n); }
  for (const [type, n] of A) if (sert(x, n)) { x = x.replace(mot(n), 'zz_a_' + n + 'q'); decl.push(`${type} zz_a_${n}q;`); } for (const [type, n, k] of V) { x = x.replace(mot(n), 'zz_v_' + n + 'q'); decl.push(`${type} zz_v_${n}q${k ? `[${k}]` : ''};`); }
  x = x.replace(/\bvoid\s+main\s*\(\s*(?:void)?\s*\)/, 'void zz_main()'); const bloc = U.filter(u => u[0] !== 'sampler2D'); const B = bloc.length ? `layout(std140,set=1,binding=0) uniform ZzU { ${bloc.map(([type, n, k]) => k ? `${/^mat/.test(type) ? type : 'vec4'} ${n}[${k}];` : `${type === 'bool' ? 'int' : type} ${n};`).join(' ')} };` : '';
  if (x.includes('zDy')) { decl.push('float zz_sens;', ...['float', 'vec2', 'vec3', 'vec4'].map(t => `${t} zDy(${t} a){ return dFdy(a)*zz_sens; }`)); G.push('zz_sens'); } // l'image de WebGPU se compte de haut en bas
  if (x.includes('zLisse')) decl.push(LISSE); const defs = x.match(/^\s*#\s*define[^\n]*$/gm) || []; void defs; return { texte: `#version 450\n${B}\n${decl.join('\n')}\n${x}\n${sommets ? 'void main(){ zz_main(); gl_Position=vec4(0.); }' : 'void main(){ zz_main(); }'}\n`, G };
}
// corps d'une fonction de WGSL à remplacer
function corps(t, nom, par) { const i = t.indexOf(`fn ${nom}(`); if (i < 0) return t; const a = t.indexOf('{', i); let j = a + 1, k = 1; while (k) { if (t[j] === '{') k++; if (t[j] === '}') k--; j++; } return t.slice(0, i) + par + t.slice(j); }

const LUMIERE = `var<private> M: Matiere;
fn projete_(o: i32, m: vec3f) -> vec3f { var M_ = V.ombre; if (o > 1) { let j = 2 + (o - 2) * 4; M_ = mat4x4f(P.x[j], P.x[j + 1], P.x[j + 2], P.x[j + 3]); } let p = M_ * vec4f(m, 1.); return p.xyz / max(p.w, 1e-4); }
fn ombreLampe_(o: i32, m: vec3f, n: vec3f) -> f32 { if (o == 1) { return ombre(m, n); } let q = projete_(o, m + n * .03); if (any(abs(q.xy) > vec2f(.995)) || q.z > 1.) { return 1.; } let k = o - 2; let b = vec2f(f32(k % 2), f32(k / 2)) * .5; let u = vec2f(q.x * .25 + .25, .25 - q.y * .25) + b; var r = 0.; for (var y = -1; y < 2; y++) { for (var x = -1; x < 2; x++) { r += textureSampleCompareLevel(lampesT, ombreS, clamp(u + vec2f(f32(x), f32(y)) * 1.5 / V.divers.y, b + .001, b + .499), q.z - .0006); } } return r / 9.; }
fn lampe_(s: Surface, m: vec3f, i: i32) -> vec3f { let a = P.x[33 + i * 3]; let c = P.x[34 + i * 3]; let b = P.x[35 + i * 3]; let d = a.xyz - m; let l = max(length(d), .001); let u = d / l; var teinte = vec3f(1.); var k = 1. / max(pow(l, c.w), .01); if (a.w > 0.) { let q = clamp(1. - pow(l / a.w, 4.), 0., 1.); k *= q * q; } if (b.w > -1.5) { k *= lisse(b.w, max(P.x[21 + i / 4][i % 4], b.w + .0005), dot(u, -b.xyz)); let o = i32(P.x[18 + i / 4][i % 4]); if (k > 0. && o > 0) { k *= ombreLampe_(o, m, s.n); } if (P.x[24].x == f32(i + 1)) { let q = projete_(o, m); teinte = textureSampleLevel(planT, filtre, q.xy * .5 + .5, 0.).rgb; } } let e = c.rgb * teinte * k * clamp(dot(s.n, u), 0., 1.); let r = max(s.rugosite, .08); return e * (s.base * (1. - s.metal) * IPI + ggx(u, s.v, s.n, mix(vec3f(.04), s.base, s.metal), r)); }
fn zz_lumiere(base: vec3f, n: vec3f, nv: vec3f, p: vec3f, r: vec4f, ver: vec2f) -> vec3f {
  let vue = mat3x3f(V.vue[0].xyz, V.vue[1].xyz, V.vue[2].xyz); let m = V.oeil.xyz - p * vue; let N = normalize(n * vue); let v = normalize(V.oeil.xyz - m); let g = normalize(nv * vue); M.surface = vec4f(r.x, r.y, r.z, 0.); M.vernis = vec4f(ver, 1., 0.); M.lueur = vec4f(0.);
  let dx = abs(dpdx(g)); let dy = abs(dpdy(g)); let grain = min(max(max(dx.x, max(dx.y, dx.z)), max(dy.x, max(dy.y, dy.z))), .4); let s = Surface(base, N, v, r.x, r.y, grain); var c = eclairer(s, m, g); for (var i = 0; i < i32(P.x[32].x); i++) { c += lampe_(s, m, i); }
  let f = 1. - max(dot(v, N), 0.); return c + mix(V.sol.rgb, V.haut.rgb, .35) * (.35 + .65 * max(N.y, 0.)) * f * f * f * r.w * (base * .7 + .3); }`;
const BRUME = 'fn zz_masque(p: vec3f) -> f32 { return ombre(p, vec3f(0., 1., 0.)); }\nfn zz_brume(c: vec3f, d: f32) -> vec3f { return mix(c, V.brume.rgb, lisse(V.brume.w, V.divers.x, d)); }';
let base = '';

/** serie : { matrice, couleur : exemplaires de Three.js ; propre : la forme porte des nombres par exemplaire ; grains : des points } */
export function preparer(M, m, g, serie) {
  const s = source(m), D = definir(m, s, g, serie), at = Object.keys(g.attributes).filter(k => g.attributes[k]).map(k => k + g.attributes[k].itemSize + (g.attributes[k].isInstancedBufferAttribute || g.attributes[k].data?.isInstancedInterleavedBuffer ? 'e' : '')).join(), cle = [serie.matrice, serie.couleur, serie.propre, serie.grains, JSON.stringify(D), at].join('|'); let q = (s.faits ||= new Map()).get(cle); if (q) return q;
  const cg = cle + '\n' + s.sh.vertexShader + '\n' + s.sh.fragmentShader; q = faits.get(cg); if (q) { s.faits.set(cle, q); return q; }
  base ||= M.constructor.base() + '\nconst RECOIT = true; const OMBRE_CUITE = false; const VERNIS = true; const VELOURS = false;\n'; const vs = adapter(s.sh.vertexShader, SOMMETS, D), fs = adapter(s.sh.fragmentShader, POINTS, D), nom = `t${++numero}`;
  // réglages : tous ceux des deux côtés, rangés pareil
  const U = [], S = []; for (const c of [vs, fs]) for (const u of c.U) { if (MATRICES.some(x => x[1] === u[1])) continue; if (u[0] === 'sampler2D') { if (!S.includes(u[1]) && (sert(vs.x, u[1]) || sert(fs.x, u[1]))) S.push(u[1]); } else if (!U.some(x => x[1] === u[1]) && (sert(vs.x, u[1]) || sert(fs.x, u[1]))) U.push(u); } for (const [n, type] of [['zMapUv', 'mat3'], ['zVernis', 'vec2']]) if (!U.some(u => u[1] === n) && (sert(vs.x, n) || sert(fs.x, n))) U.push([type, n, 0]); if (!U.length) U.push(['vec4', 'zVide', 0]);
  const plan = []; let o = 0; for (const [type, n, k] of U) { const c = /^mat(\d)/.exec(type)?.[1], t = TAILLES[type] || 4, al = c || k || t > 2 ? 4 : t; o = Math.ceil(o / al) * al; plan.push({ n, type, k, o, c: +c || 0, t }); o += c ? 4 * c * (k || 1) : k ? 4 * k : t; } const total = Math.ceil(o / 4) * 4;
  const A = [...vs.A]; for (const n of BASE) if (!A.some(a => a[1] === n) && sert(vs.x, n)) A.push([n === 'color' && g.attributes.color?.itemSize === 4 ? 'vec4' : T_BASE[n], n]); const V = vs.V.filter(v => sert(fs.x, v[1]) || true), VF = V.filter(v => fs.V.some(f => f[1] === v[1]) && sert(fs.x, v[1])); for (const f of fs.V) if (!V.some(v => v[1] === f[1])) V.push(f), VF.push(f);
  const ev = ecrire(vs, true, U, S, V, A), ef = ecrire(fs, false, U, S, fs.V, []); let wv, wf; try { wv = M.traduire(ev.texte, true); } catch (e) { throw new Error(`sommets : ${e.message}\n${ev.texte.slice(0, globalThis.EXPLIQUE || 0)}`); } try { wf = M.traduire(ef.texte, false); } catch (e) { throw new Error(`points : ${e.message}\n${ef.texte.slice(0, globalThis.EXPLIQUE || 0)}`); }
  [wv, wf] = [wv, wf].map(t => { for (const [, n, a] of [...t.matchAll(/var<private> ((zz_\w+)_\d+):/g)]) t = t.replace(new RegExp(`\\b${a}\\b`, 'g'), a + '_p').replace(new RegExp(`\\b${n}\\b`, 'g'), a); return t; }); // une variable locale lui avait pris son nom
  wv = corps(wv, 'zz_bn', SON_BRUIT); wf = corps(wf, 'zz_bn', SON_BRUIT);
  // les attributs : par sommet, ou par exemplaire
  const attributs = [], ex = []; for (const [type, n] of A) { if (!sert(vs.x, n)) continue; const b = g.attributes[n], t = TAILLES[type], e = { n, t }; if (!wv.includes(`zz_a_${n}q`)) continue; if (serie.grains || b?.isInstancedBufferAttribute || b?.data?.isInstancedInterleavedBuffer) ex.push(e); else attributs.push(e); } let pe = 0; for (const e of ex) { e.o = pe; pe += e.t; }
  const pas = [], sorties = []; let lo = 0; for (const [type, n, k] of VF) { const c = /^mat(\d)/.exec(type)?.[1]; if (c || k) { const t = c ? +c : TAILLES[type]; for (let i = 0; i < (c || k); i++) sorties.push({ n, i, t, lo: lo++ }); } else sorties.push({ n, t: TAILLES[type], plat: type === 'int', lo: lo++ }); }
  const la = (t, n) => new RegExp(`\\b${n}\\b`).test(t), ligne = (t, n, v) => la(t, n) ? `  ${n} = ${v};\n` : '';
  const parObjet = /\bzz_(normalMatrix|modelMatrix|modelViewMatrix)\b/.test(wf); if (parObjet) sorties.push({ n: null, plat: true, t: 1, lo: lo++ });
  const S0 = `struct ZzS { @builtin(position) zz_ecran_: vec4f, ${sorties.map(v => `@location(${v.lo}) ${v.plat ? '@interpolate(flat) ' : ''}v${v.lo}: ${v.plat ? 'i32' : WG[v.t]}`).join(', ')}${serie.grains ? `${sorties.length ? ', ' : ''}@location(${lo}) grain: vec2f` : ''} }\n`, vides = sorties.length || serie.grains;
  const monter = ombre => `  let i = ${serie.propre || serie.grains ? 'e.ii >> 16u' : 'e.ii'}; let k = ${serie.propre || serie.grains ? 'e.ii & 65535u' : 'u32(objets[e.ii].plus.w)'}; let place = objets[i].place; let vue = ${ombre ? 'mat4x4f(1., 0., 0., 0., 0., 1., 0., 0., 0., 0., 1., 0., 0., 0., 0., 1.)' : 'V.vue'}; _ = k;\n` + (serie.matrice ? ligne(wv, 'zz_instanceMatrix', 'place') + ligne(wv, 'zz_modelMatrix', 'mat4x4f(1., 0., 0., 0., 0., 1., 0., 0., 0., 0., 1., 0., 0., 0., 0., 1.)') + ligne(wv, 'zz_modelViewMatrix', 'vue') + ligne(wv, 'zz_normalMatrix', 'mat3x3f(vue[0].xyz, vue[1].xyz, vue[2].xyz)') : ligne(wv, 'zz_modelMatrix', 'place') + ligne(wv, 'zz_modelViewMatrix', 'vue * place') + ligne(wv, 'zz_normalMatrix', 'mat3x3f(vue[0].xyz, vue[1].xyz, vue[2].xyz) * mat3x3f(objets[i].normale[0].xyz, objets[i].normale[1].xyz, objets[i].normale[2].xyz)'))
    + ligne(wv, 'zz_projectionMatrix', ombre ? 'V.ombre' : 'V.proj') + ligne(wv, 'zz_viewMatrix', 'vue') + ligne(wv, 'zz_cameraPosition', 'V.oeil.xyz') + ligne(wv, 'zz_instanceColor', 'objets[i].divers.rgb') + ligne(wv, 'zz_isOrthographic', 'false') + ligne(wv, 'zz_rang', 'i32(k)') + ligne(wv, 'zz_sommet', 'i32(e.vi)') + attributs.map((a, i) => ligne(wv, `zz_a_${a.n}q`, `e.a${i}`)).join('') + ex.map(a => ligne(wv, `zz_a_${a.n}q`, a.t === 1 ? `zI[k * ${pe}u + ${a.o}u]` : `vec${a.t}f(${[0, 1, 2, 3].slice(0, a.t).map(j => `zI[k * ${pe}u + ${a.o + j}u]`).join(', ')})`)).join('') + '  zz_main();\n';
  const E0 = `struct ZzE { @builtin(instance_index) ii: u32, @builtin(vertex_index) vi: u32, ${attributs.map((a, i) => `@location(${i}) a${i}: ${WG[a.t]}`).join(', ')} }\n` + (ex.length ? '@group(3) @binding(0) var<storage, read> zI: array<f32>;\n' : ''), COINS = 'const COINS_ = array<vec2f, 6>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(1., 1.), vec2f(-1., -1.), vec2f(1., 1.), vec2f(-1., 1.));\n';
  const etaler = serie.grains ? '  let co = COINS_[e.vi]; p = vec4f(p.xy + co * zz_taille / V.ecran.xy * p.w, p.zw);\n' : '', sv = sorties.map(v => v.n === null ? 'i32(i)' : `zz_v_${v.n}q${v.i === undefined ? '' : `[${v.i}]`}`).concat(serie.grains ? ['vec2f(co.x * .5 + .5, .5 - co.y * .5)'] : []); for (const v of sorties) if (v.n && !wv.includes(`zz_v_${v.n}q`)) sv[v.lo] = v.plat ? '0' : `${WG[v.t]}(${v.t === 1 ? '0.' : 'vec' + v.t + 'f(0.)'})`;
  const tv = `${base}\n${wv}\n${E0}${S0}${COINS}@vertex fn vs(e: ZzE) -> ZzS {\n${monter(false)}  var p = zz_pos; p.z = (p.z + p.w) * .5;\n${etaler}  if (V.ecran.w > .5) { p.y = -p.y; }\n  return ZzS(p${vides ? ', ' + sv.join(', ') : ''}); }\n@vertex fn vsOmbre(e: ZzE) -> ZzS {\n${monter(true)}  var p = zz_pos;\n${etaler}  return ZzS(p${vides ? ', ' + sv.join(', ') : ''}); }`;
  const entrer = t => ligne(t, 'zz_ecran', 'vec4f(e.zz_ecran_.x, select(V.ecran.y - e.zz_ecran_.y, e.zz_ecran_.y, V.ecran.w > .5), e.zz_ecran_.zw)') + ligne(t, 'zz_face', 'face') + ligne(t, 'zz_sens', 'select(-1., 1., V.ecran.w > .5)') + ligne(t, 'zz_viewMatrix', 'V.vue') + ligne(t, 'zz_cameraPosition', 'V.oeil.xyz') + ligne(t, 'zz_projectionMatrix', 'V.proj') + ligne(t, 'zz_isOrthographic', 'false') + (serie.grains ? ligne(t, 'zz_grain', 'e.grain') : '') + (parObjet ? `  let place = objets[e.v${lo - 1}].place; let no = objets[e.v${lo - 1}].normale; let vue = V.vue; _ = place; _ = no; _ = vue;\n` + ligne(t, 'zz_modelMatrix', 'place') + ligne(t, 'zz_modelViewMatrix', 'vue * place') + ligne(t, 'zz_normalMatrix', 'mat3x3f(vue[0].xyz, vue[1].xyz, vue[2].xyz) * mat3x3f(no[0].xyz, no[1].xyz, no[2].xyz)') : '') + sorties.filter(v => v.n).map(v => ligne(t, `zz_v_${v.n}q`, `e.v${v.lo}`).replace(' =', v.i === undefined ? ' =' : `[${v.i}] =`)).join('') + '  zz_main();\n';
  const clair = m.transparent || m.blending !== THREE.NormalBlending && !m.alphaToCoverage, sortie = clair ? 'vec4f(sain(vec4f(zz_couleur.rgb, 1.)).rgb, clamp(zz_couleur.a, 0., 1.))' : m.alphaToCoverage ? 'vec4f(sain(vec4f(zz_couleur.rgb, 1.)).rgb, zz_couleur.a)' : 'vec4f(sain(vec4f(zz_couleur.rgb, 1.)).rgb, recul(e.zz_ecran_))';
  const lue = la(wf, 'zz_lumiere') || la(wf, 'zz_brume') || la(wf, 'zz_masque'), wl = corps(corps(corps(wf, 'zz_lumiere', ''), 'zz_brume', ''), 'zz_masque', ''), tf = `${lue ? base.replace('@group(1) @binding(0) var<uniform> M: Matiere;', '') + LUMIERE + '\n' + BRUME : base}\n${lue ? wl : wf}\n${S0}@fragment fn fs(e: ZzS, @builtin(front_facing) face: bool) -> @location(0) vec4f {\n${entrer(wf)}  if (V.ecran.w > .5) { return zz_couleur; }\n  return ${sortie}; }${clair ? `\n@fragment fn fsRecul(e: ZzS, @builtin(front_facing) face: bool) -> @location(0) vec4f {\n${entrer(wf)}  return vec4f(0., 0., 0., recul(e.zz_ecran_)); }` : ''}`;
  const troue = /\bdiscard\b/.test(wf) || m.alphaTest > 0, tt = troue ? `${base}\n${wf}\n${S0}@fragment fn fsOmbre(e: ZzS, @builtin(front_facing) face: bool) {\n${entrer(wf)} }` : '';
  if (globalThis.EXPLIQUE) (globalThis.PROGRAMMES ||= {})[nom] = { vs: tv, fs: tf, trous: tt, glslV: ev.texte, glslF: ef.texte };
  M.programme(nom, tv, tf, tt, new Uint8Array(attributs.map(a => a.t)), S.length, ex.length > 0); q = { nom, attributs, ex, pe, images: S, plan, total, pas, serie: !!(serie.propre || serie.grains), grains: !!serie.grains }; faits.set(cg, q); s.faits.set(cle, q); return q;
}

/** range les réglages d'une matière à la place que le programme attend ; rend vrai si quelque chose a changé */
export function ranger(m, q, v, vi) {
  const s = source(m), n = new Float32Array(1), i32 = new Int32Array(n.buffer); let ch = false; const met = (o, x) => { x = Math.fround(+x || 0); if (v[o] !== x && !(Number.isNaN(v[o]) && Number.isNaN(x))) { v[o] = x; ch = true; } }, un = (o, x, t) => { if (x == null) x = 0; if (typeof x === 'number') { met(o, x); return; } if (x === true) { met(o, 1); return; } if (x.isColor) { met(o, x.r); met(o + 1, x.g); if (t > 2) met(o + 2, x.b); if (t > 3) met(o + 3, 1); return; } if (x.isQuaternion) { met(o, x.x); met(o + 1, x.y); met(o + 2, x.z); met(o + 3, x.w); return; } if (Array.isArray(x) || ArrayBuffer.isView(x)) { for (let i = 0; i < t; i++) met(o + i, x[i]); return; } met(o, x.x); if (t > 1) met(o + 1, x.y); if (t > 2) met(o + 2, x.z ?? x.width); if (t > 3) met(o + 3, x.w); };
  for (const p of q.plan) {
    const x = reglage(m, s, p.n); if (p.type === 'int' || p.type === 'bool') { i32[0] = +x || 0; const a = vi[p.o]; if (a !== i32[0]) { vi[p.o] = i32[0]; ch = true; } continue; }
    if (p.c) { const L = p.k ? x || [] : [x]; for (let j = 0; j < (p.k || 1); j++) { const e = L[j]?.elements; for (let a = 0; a < p.c; a++) for (let b = 0; b < p.c; b++) met(p.o + (j * p.c + a) * 4 + b, e ? e[a * p.c + b] : a === b ? 1 : 0); } }
    else if (p.k) { const plat = x && typeof x[0] === 'number'; for (let j = 0; j < p.k; j++) un(p.o + j * 4, plat && p.t > 1 ? x.slice(j * p.t, j * p.t + p.t) : x?.[j], p.t); } else un(p.o, x, p.t);
  } return ch;
}
export const texture = (m, n) => { const s = source(m), t = reglage(m, s, n); return t?.isTexture ? t : t?.texture; };
/** faut-il ce chemin ? les matières ordinaires sans retouche ont déjà leur programme */
export const propre = m => m.isShaderMaterial || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile || !!(m.normalMap || m.bumpMap || m.roughnessMap || m.metalnessMap || m.emissiveMap || m.alphaMap || m.alphaTest > 0 || m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshToonMaterial);
