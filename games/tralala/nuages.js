// Les nuages de « Tralala » : huit cumulus calculés en volume (voir atelier.js), dressés comme des décors de théâtre et rééclairés en direct par chaque ambiance.
import { THREE, graine } from './formes.js';

export function creerNuages(S, R, U, leger, large) {
  // la planche en gris devient une texture : rouge, lumière de face ; vert, lumière de derrière ; bleu, épaisseur
  const rt = new THREE.WebGLRenderTarget(leger ? 1280 : 2560, leger ? 400 : 800, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
  const pret = new THREE.TextureLoader().loadAsync(new URL('img/nuages.webp', import.meta.url).href).then(t => {
    t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: t } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor=vec4(texture2D(t,vec2(v.x,(2.+v.y)/3.)).r,texture2D(t,vec2(v.x,(1.+v.y)/3.)).r,texture2D(t,vec2(v.x,v.y/3.)).r,1.); }' }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); s.add(q); const av = R.getRenderTarget(); R.setRenderTarget(rt); R.render(s, new THREE.Camera()); R.setRenderTarget(av); t.dispose(); m.dispose(); q.geometry.dispose(); mer.visible = true;
  });
  const L = [], h = graine(77), r = (a, b) => a + h() * (b - a), bord = large * 2 + .4, met = (x, y, z, w, k = h() * 8 | 0, o = 1) => L.push({ x, y, z, w, k, o, f: h() < .5 ? -1 : 1, p: h() * 6.3 });
  // l'horizon, puis des rangs de plus en plus proches ; les tours hautes restent sur les côtés
  for (let i = 0; i < 9; i++) met((i - 4) * 27 + r(-7, 7), r(-7, -4), r(-128, -112), r(38, 62), [1, 3, 6, 4, 7, 0, 3, 6, 1][i]);
  for (const [z, n, ec, w0, w1, y] of [[-88, 9, 19, 26, 40, -7], [-66, 8, 15, 20, 30, -6.6], [-50, 9, 10.5, 16, 24, -6.4], [-38, 10, 8, 13, 18, -6.2], [-29, 11, 7, 12, 16, -7.4], [-20, 10, 7, 11, 15, -8], [-11, 9, 7, 10, 14, -8.4], [-3, 8, 6.5, 9, 12, -8.4], [3, 6, 6, 8, 10, -7.6]]) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * ec + r(-2.5, 2.5); met(x, y + r(-.8, .6), z + r(-4, 4), r(w0, w1) * (Math.abs(x) < 9 ? .8 : 1), Math.abs(x) < 9 ? [0, 2, 5][i % 3] : h() * 8 | 0); }
  for (const c of [-1, 1]) for (const [x, y, z, w, k] of [[17, -5, -30, 15, 3], [11, -5.4, -26, 12, 4], [24, -5, -24, 16, 6], [8.5, -5, -21.5, 9, 0], [15, -5.2, -19, 12, 1], [9.5, -4.8, -15.5, 9, 2], [20, -5.6, -14, 14, 7], [13.5, -5, -11.5, 10, 4], [7.6 + bord * .2, -4.6, -9.5, 7.5, 0], [18, -6, -7, 12, 3], [10.5, -4.9, -5.5, 8.5, 5], [7.4 + bord * .3, -4.6, -2.5, 6.5, 2], [13, -5.4, -1, 9, 6], [9, -4.6, 1.6, 7, 4]]) met(c * (x + r(-.6, .6)), y + r(-.3, .3), z + r(-.5, .5), w * r(.9, 1.1), c > 0 ? k : (k + 3) % 8);
  // sous la piste et au pied de l'estrade
  for (let i = 0; i < 7; i++) met(r(-3, 3), -5.6, -17 + i * 3.4, r(8, 11), [0, 2, 5, 4][i % 4]); for (const [x, y, z, w, k] of [[-6.5, -3.5, -12.6, 5.2, 1], [6.6, -3.5, -12.5, 5.2, 6], [-5.2, -3.35, -12.2, 4.8, 5], [5.3, -3.35, -12.1, 4.8, 2], [-3.4, -3.7, -12.6, 4.4, 0], [3.3, -3.7, -12.7, 4.6, 5]]) met(x, y, z, w, k);
  L.sort((a, b) => a.z - b.z); const n = L.length, g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4), b = new Float32Array(n * 4); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); L.forEach((q, i) => { a.set([q.x, q.y, q.z, q.w], i * 4); b.set([q.k, q.f, q.p, q.o], i * 4); }); g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('b', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, tN: { value: rt.texture } }, vertexShader: `attribute vec4 a,b; varying vec2 v; varying vec3 w; varying float hy; uniform float uT,uCoup;
    void main(){ vec2 p=position.xy; float s=1.+.012*sin(uT*.7+b.z*3.)+uCoup*.006; hy=p.y; w=vec3(a.x+p.x*a.w*s+sin(uT*.05+b.z)*(.4-a.z*.02),a.y+p.y*a.w*.625*s+sin(uT*.4+b.z)*.14,a.z); v=vec2((mod(b.x,4.)+.5+p.x*b.y)/4.,(1.-floor(b.x/4.)+p.y)/2.); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `varying vec2 v; varying vec3 w; varying float hy; uniform sampler2D tN; uniform vec3 uClair,uOmbre,uAstre,uHor,uChaud,uK[4]; uniform float uF[4],uEner,uNuit;
    void main(){ vec3 t=texture2D(tN,v).rgb; float al=smoothstep(.02,.95,t.b); if(al<.004) discard; float r=t.r*t.r,g=t.g*t.g;
      vec3 c=mix(uOmbre,uClair,smoothstep(-.12,.72,r)); c*=.82+.28*smoothstep(.05,.6,hy); c+=uAstre*g*g*(.14+.4*exp(-abs(w.x)*.045))*(.6+.4*uEner)*smoothstep(-6.,-30.,w.z);
      float d=length(w-vec3(0.,4.,-15.)); c+=uChaud*(.06+.24*uEner)*exp(-d*.17)*(.35+.65*r);
      for(int i=0;i<4;i++){ float x=(float(i)-1.5)*3.4; c+=uK[i]*uF[i]*.4*exp(-length((w-vec3(x*1.5,-1.,-3.))*vec3(.8,1.,.5))*.24)*(.25+.75*r); }
      c=mix(c,uHor,smoothstep(26.,150.,-w.z)*.62); gl_FragColor=vec4(c,al); }` });
  const mer = new THREE.Mesh(g, m); mer.frustumCulled = false; mer.renderOrder = 1; mer.visible = false; S.add(mer);
  return { pret, mer, texture: rt.texture, destroy() { rt.dispose(); g.dispose(); m.dispose(); } };
}
