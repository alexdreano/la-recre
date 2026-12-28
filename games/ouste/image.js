// « Ouste » : l'image finale. Lointains adoucis, lumières qui rayonnent, couleurs étalonnées. Une ou deux vues : à deux sur un téléphone debout, celle du haut est retournée.
import { THREE } from './formes.js';

export function creerImage(R, leger) {
  const cible = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  const A = cible({ depthBuffer: true, samples: 4 }), loin = cible(), flou = cible(), q1 = cible(), q2 = cible(), h1 = cible(), h2 = cible(); A.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const S = new THREE.Scene(), ecran = new THREE.Mesh(g); ecran.frustumCulled = false; S.add(ecran);
  const passe = (uni, f) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: Object.fromEntries(Object.entries(uni).map(([k, v]) => [k, { value: v }])), vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 v; ' + f });
  const PROF = 'uniform sampler2D tP; uniform vec2 cz; uniform vec3 net; float dist(vec2 u){ float z=texture2D(tP,u).x*2.-1.; return 2.*cz.x*cz.y/(cz.y+cz.x-z*(cz.y-cz.x)); } float loin(vec2 u){ float d=dist(u); return .35*smoothstep(net.x,net.y,d)+.65*smoothstep(net.y,net.z,d); }';
  const p = {
    // on ne garde que ce qui est loin : le premier plan ne bave pas sur le fond
    loin: passe({ tC: null, tP: A.depthTexture, cz: new THREE.Vector2(1, 900), net: new THREE.Vector3() }, PROF + 'uniform sampler2D tC; void main(){ float l=loin(v); gl_FragColor=vec4(min(texture2D(tC,v).rgb,vec3(6.))*l,l); }'),
    flou: passe({ tC: null, px: new THREE.Vector2(), r: 5 }, `uniform sampler2D tC; uniform vec2 px; uniform float r; void main(){ vec4 s=texture2D(tC,v); float k=max(s.a,.25); for(int i=1;i<${leger ? 14 : 26};i++){ float f=float(i),a=f*2.39996,d=sqrt(f/${leger ? '14.' : '26.'}); s+=texture2D(tC,v+vec2(cos(a),sin(a))*d*r*k*px); } gl_FragColor=s; }`),
    vif: passe({ tC: null, px: new THREE.Vector2() }, 'uniform sampler2D tC; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec3 a=min(texture2D(tC,v+px*vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)).rgb,vec3(8.)); float m=max(a.r,max(a.g,a.b)); c+=a*smoothstep(.92,1.7,m)/(1.+m*.25); } gl_FragColor=vec4(c*.25,1.); }'),
    gauss: passe({ tC: null, px: new THREE.Vector2() }, 'uniform sampler2D tC; uniform vec2 px; void main(){ vec3 c=texture2D(tC,v).rgb*.2; c+=(texture2D(tC,v+px*1.4).rgb+texture2D(tC,v-px*1.4).rgb)*.24; c+=(texture2D(tC,v+px*3.3).rgb+texture2D(tC,v-px*3.3).rgb)*.115; c+=(texture2D(tC,v+px*5.3).rgb+texture2D(tC,v-px*5.3).rgb)*.045; gl_FragColor=vec4(c,1.); }'),
    fin: passe({ tC: null, tL: null, tQ: null, tH: null, tP: A.depthTexture, cz: new THREE.Vector2(1, 900), net: new THREE.Vector3(), eclat: .8, sat: 1.12, ombre: new THREE.Color('#2a1a5c'), rap: 1, duo: 1 }, PROF + `uniform sampler2D tC,tL,tQ,tH; uniform float eclat,sat,rap,duo; uniform vec3 ombre;
      void main(){ vec3 c=texture2D(tC,v).rgb; vec4 f=texture2D(tL,v); float l=loin(v); if(f.a>.01) c=mix(c,f.rgb/f.a,smoothstep(.02,.45,l));
        c+=(texture2D(tQ,v).rgb*.55+texture2D(tH,v).rgb*.75)*eclat; float y=dot(c,vec3(.25,.6,.15)); c=max(mix(vec3(y),c,sat),0.); c=mix(c,c*c*(3.-2.*min(c,1.)),.16*step(max(c.r,max(c.g,c.b)),1.));
        vec2 w=(v-.5)*vec2(min(rap,1.4),1.); w*=duo; c=mix(c,c*mix(ombre,vec3(1.),.45),smoothstep(.42,1.,length(w))*.55); gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)-.5)/255.; }`),
  };
  let W = 4, H = 4; const tirer = (m, t) => { ecran.material = m; R.setRenderTarget(t); R.render(S, cam); };
  return {
    taille(w, h) { W = w; H = h; A.setSize(w, h); for (const [t, k] of [[loin, 2], [flou, 2], [q1, 4], [q2, 4], [h1, 10], [h2, 10]]) t.setSize(Math.max(2, w / k | 0), Math.max(2, h / k | 0)); },
    // d : distance où commence le flou ; o : réglages du décor
    // vues : [{ cam, y, h }], y et h en part de la hauteur, depuis le bas ; toutes les caméras ont les mêmes plans proche et lointain
    rendre(Sc, vues, d, o = {}) {
      const c = vues[0].cam; for (const q of vues) { const y = Math.round(q.y * H), h = Math.round(q.h * H); A.viewport.set(0, y, W, h); A.scissor.set(0, y, W, h); A.scissorTest = true; q.avant?.(); R.setRenderTarget(A); R.render(Sc, q.cam); R.shadowMap.needsUpdate = false; } A.scissorTest = false; A.viewport.set(0, 0, W, H); const net = [d, d + (o.vite || 30), d + (o.fond || 170)];
      for (const m of [p.loin, p.fin]) { m.uniforms.net.value.set(...net); m.uniforms.cz.value.set(c.near, c.far); }
      p.loin.uniforms.tC.value = A.texture; tirer(p.loin, loin);
      p.flou.uniforms.tC.value = loin.texture; p.flou.uniforms.px.value.set(1 / loin.width, 1 / loin.height); p.flou.uniforms.r.value = (o.flou ?? 3.2) * loin.height / 400; tirer(p.flou, flou);
      p.vif.uniforms.tC.value = A.texture; p.vif.uniforms.px.value.set(1 / W, 1 / H); tirer(p.vif, q1);
      const gs = (a, b, x, y) => { p.gauss.uniforms.tC.value = a.texture; p.gauss.uniforms.px.value.set(x / b.width, y / b.height); tirer(p.gauss, b); };
      gs(q1, q2, 1, 0); gs(q2, q1, 0, 1); gs(q1, h1, 1, 0); gs(h1, h2, 0, 1); gs(h2, h1, 1.6, 0); gs(h1, h2, 0, 1.6);
      const u = p.fin.uniforms; u.tC.value = A.texture; u.tL.value = flou.texture; u.tQ.value = q1.texture; u.tH.value = h2.texture; u.rap.value = W / H; u.duo.value = vues.length > 1 ? .7 : 1; u.eclat.value = o.eclat ?? .8; u.sat.value = o.sat ?? 1.12; if (o.ombre) u.ombre.value.set(o.ombre); tirer(p.fin, null);
    },
    destroy() { for (const t of [A, loin, flou, q1, q2, h1, h2]) t.dispose(); A.depthTexture.dispose(); for (const k in p) p[k].dispose(); g.dispose(); },
  };
}
