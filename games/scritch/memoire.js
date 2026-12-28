// Le dernier dessin de chaque support reste dans le navigateur (IndexedDB) ; l'image peut aussi être enregistrée.
import * as THREE from 'three';
const ouvrir = () => new Promise((ok, non) => { const r = indexedDB.open('scritch', 1); r.onupgradeneeded = () => r.result.createObjectStore('dessins'); r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });
export function creerMemoire(R, encre, sup) {
  let base = null; const db = () => base ||= ouvrir(), faire = async (mode, f) => { const b = await db(); return new Promise((ok, non) => { const t = b.transaction('dessins', mode), q = f(t.objectStore('dessins')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => non(t.error); }); };
  const vers = encre.lie(encre.mat({ tD: null, tM: null, tA: null, q: 0 }, 'uniform sampler2D tD,tM,tA; uniform int q; void main(){ vec4 D=texture2D(tD,v),M=texture2D(tM,v); gl_FragColor=q==0?vec4(sqrt(clamp(D.rgb*exp(-texture2D(tA,v).rgb),0.,1.)),1.):vec4(clamp(M.r,0.,1.),D.a,floor(clamp(M.a,0.,1.)*127.)/255.+(M.b>.5?.502:0.),1.); }'));
  const de = encre.mat({ a: null, b: null, q: 0 }, 'uniform sampler2D a,b; uniform int q; void main(){ vec4 A=texture2D(a,v),B=texture2D(b,v); float g=step(.5,B.b); gl_FragColor=q==0?vec4(A.rgb*A.rgb,B.g):vec4(B.r,0.,g,clamp((B.b-g*.502)*2.008,0.,1.)); }');
  // l'image à emporter : le dessin, son grain et son relief, sous une lumière égale
  const tirage = encre.lie(encre.mat({ tD: null, tM: null, tA: null, tS: null, px: 0, dim: 0, relief: 0, vitre: 0, tFond: null, galet: 0 }, /* glsl */`uniform sampler2D tD,tM,tA,tS,tFond; uniform vec2 px,dim; uniform float relief,vitre,galet;
    float ha(vec2 u){ vec4 M=texture2D(tM,u); return texture2D(tS,u).a*relief*(1.-min(M.r*1.15,.8))*.016+M.r*.062; }
    void main(){ vec2 o=px*.6; vec4 D=texture2D(tD,v),M=texture2D(tM,v); vec3 c=D.rgb*exp(-texture2D(tA,v).rgb); vec2 g=vec2(ha(v+vec2(o.x,0.))-ha(v-vec2(o.x,0.)),ha(v+vec2(0.,o.y))-ha(v-vec2(0.,o.y)))/(2.*o*dim); g/=1.+length(g)*.6; vec3 n=normalize(vec3(-g,1.)); float l=dot(n,normalize(vec3(-.5,.6,1.1)))/.815; c*=mix(1.,l,.75)*1.04; c+=pow(max(dot(n,normalize(vec3(-.3,.35,1.)))-.2,0.)/.8,40.)*.05*smoothstep(.1,.4,M.r);
      if(M.b>.3){ float k=h21(floor(v*dim*58.)); c=c*(.75+.5*k)+pow(k,9.)*.8; }
      if(vitre>.5){ float b=(1.-smoothstep(.15,.85,M.a))*(.8+.12*fbm(v*dim*1.1)); vec3 mo=textureLod(tFond,v,5.).rgb*.42+vec3(.36,.40,.45); c=mix(mix(texture2D(tFond,v).rgb,mo,b),c,D.a*(1.-.22*(1.-min(1.,M.r*4.)))); }
      if(galet>.5){ vec2 q=(v-.5)*vec2(1.,-1.); float a=atan(q.y,q.x),r=length(q)*2./(.99*(1.+.035*sin(a*2.+.7)+.03*sin(a*3.+2.1)+.012*sin(a*5.))); vec3 f=vec3(.86,.79,.67)*(1.-.35*exp(-max(r-1.,0.)*16.)); c=mix(c*(1.-.35*pow(min(r,1.),6.)),f,smoothstep(.994,1.004,r)); }
      gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.); }`));
  for (const n of ['relief', 'vitre', 'tFond']) tirage.uniforms[n] = sup.U[n]; // les mêmes réglages que la feuille à l'écran
  async function image(m, w, h, regle) { const t = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }); regle?.(); encre.tirer(m, t); const d = new Uint8Array(w * h * 4); try { await R.readRenderTargetPixelsAsync(t, 0, 0, w, h, d); } finally { t.dispose(); } const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = new ImageData(w, h), l = w * 4; for (let y = 0; y < h; y++) im.data.set(d.subarray((h - 1 - y) * l, (h - y) * l), y * l); x.putImageData(im, 0, 0); return c; }
  const blob = (c, t = 'image/png', q) => new Promise((ok, non) => c.toBlob(b => b ? ok(b) : non(new Error('image')), t, q));
  const texture = async b => { const i = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation: 'flipY' }), t = new THREE.Texture(i); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const M = {
    vignette: (galet, w = 264) => image(tirage, w, Math.round(w * encre.h / encre.L), () => { tirage.uniforms.galet.value = galet ? 1 : 0; }),
    async garder(id) { const W = encre.W, H = encre.H, info = { L: encre.L, h: encre.h, t: Date.now() }; const p1 = image(vers, W, H, () => { vers.uniforms.q.value = 0; }), p2 = image(vers, W, H, () => { vers.uniforms.q.value = 1; }), [a, b] = await Promise.all([p1, p2]); const [rgb, mat] = await Promise.all([blob(a), blob(b)]); await faire('readwrite', s => s.put({ ...info, rgb, mat }, id)); },
    lire: id => faire('readonly', s => s.get(id)).catch(() => null), oublier: id => faire('readwrite', s => s.delete(id)).catch(() => { }),
    async remettre(d) { const [a, b] = await Promise.all([texture(d.rgb), texture(d.mat)]), u = de.uniforms; u.a.value = a; u.b.value = b; u.q.value = 0; encre.tirer(de, encre.T.D); u.q.value = 1; encre.tirer(de, encre.T.M); a.dispose(); b.dispose(); encre.oublier(); },
    async photo(galet) { return blob(await image(tirage, encre.W, encre.H, () => { tirage.uniforms.galet.value = galet ? 1 : 0; })); },
  };
  return M;
}
