// Les bulles de savon : un seul dessin, calculé par la carte graphique (film irisé, reflets de fenêtre, motif à l'intérieur), et les éclats.
import * as THREE from 'three';

// framboise cœur, orange losange, jaune lune, vert trèfle, bleu goutte, violet fleur ; puis arc-en-ciel, bombe, étoile
export const TEINTES = ['#ff2560', '#ff6a14', '#ffcb1c', '#0fb56c', '#1f86ff', '#8a45ff', '#ffffff', '#4a3a8c', '#ffcf5a'];

/* Les neuf motifs : rouge = forme nette, vert = forme adoucie (son relief) */
function motifs() {
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N * 3; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, N * 3, N * 3); g.lineJoin = g.lineCap = 'round';
  const rond = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, F = [
    () => { g.beginPath(); g.moveTo(0, 42); g.bezierCurveTo(-62, 4, -44, -44, -18, -38); g.bezierCurveTo(-6, -36, 0, -26, 0, -20); g.bezierCurveTo(0, -26, 6, -36, 18, -38); g.bezierCurveTo(44, -44, 62, 4, 0, 42); g.fill(); },
    () => { g.beginPath(); g.moveTo(0, -42); g.lineTo(34, 0); g.lineTo(0, 42); g.lineTo(-34, 0); g.closePath(); g.lineWidth = 8; g.fill(); g.stroke(); },
    () => { rond(-4, 0, 42); g.fillStyle = '#000'; rond(17, -9, 34); },
    () => { for (const [x, y] of [[0, -20], [-20, 6], [20, 6]]) rond(x, y, 19); g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(2, 26, 12, 42); g.stroke(); },
    () => { g.beginPath(); g.moveTo(0, -46); g.bezierCurveTo(12, -18, 32, -4, 32, 14); g.arc(0, 14, 32, 0, Math.PI); g.bezierCurveTo(-32, -4, -12, -18, 0, -46); g.fill(); },
    () => { for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; rond(Math.cos(a) * 25, Math.sin(a) * 25, 17.5); } g.fillStyle = '#000'; rond(0, 0, 12); },
    () => { g.lineWidth = 13; for (const r of [40, 19]) { g.beginPath(); g.arc(0, 22, r, Math.PI, 0); g.stroke(); } },
    () => { rond(-5, 9, 31); g.lineWidth = 11; g.beginPath(); g.moveTo(14, -16); g.quadraticCurveTo(22, -36, 37, -27); g.stroke(); rond(40, -30, 9); },
    () => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * .6283 - 1.5708, r = i % 2 ? 21 : 44; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.lineWidth = 7; g.fill(); g.stroke(); }];
  F.forEach((f, i) => { g.save(); g.translate(N * (i % 3 + .5), N * ((i / 3 | 0) + .5)); g.fillStyle = g.strokeStyle = '#fff'; f(); g.restore(); });
  const W = N * 3, src = g.getImageData(0, 0, W, W).data, m = new Float32Array(W * W); for (let i = 0; i < m.length; i++) m[i] = src[i * 4]; let a = m.slice(), b = new Float32Array(W * W);
  for (let p = 0; p < 3; p++) for (const s of [1, W]) { for (let i = 0; i < a.length; i++) { let t = 0; for (let k = -5; k <= 5; k++) t += a[i + k * s] || 0; b[i] = t / 11; } [a, b] = [b, a]; }
  const d = new Uint8Array(W * W * 4); for (let i = 0; i < m.length; i++) { d[i * 4] = m[i]; d[i * 4 + 1] = a[i]; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, W, W); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

const BRUIT = `float ha(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+vec2(1,1)),f.x),f.y);}`;
const plaque = (max, attr) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const [n, k] of Object.entries(attr)) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(max * k), k).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0; return g; };
const melange = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

export function creerBulles(max = 260) {
  const geo = plaque(max, { iPos: 3, iA: 4, iB: 4 }), uT = { value: 0 }, uNuit = { value: 0 };
  const mat = new THREE.ShaderMaterial({ ...melange, depthWrite: true, uniforms: { uT, uNuit, uM: { value: motifs() }, uC: { value: TEINTES.map(c => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace)) } },
    // iA : taille, sorte, éclatement 0-1, graine ; iB : étirement x, étirement y, éclat blanc, grisé
    vertexShader: `attribute vec3 iPos;attribute vec4 iA,iB;varying vec2 vP;varying vec4 vA,vB;void main(){vP=position.xy*1.4;vA=iA;vB=iB;vec4 m=modelViewMatrix*vec4(iPos,1.);m.xy+=vP*iB.xy*iA.x*.5;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `precision highp float;varying vec2 vP;varying vec4 vA,vB;uniform float uT,uNuit;uniform sampler2D uM;uniform vec3 uC[9];${BRUIT}
    vec3 arc(float t){return .55+.45*cos(6.2832*(t+vec3(0.,.33,.67)));}
    vec4 motif(vec2 q,float k){q=clamp(q,-.96,.96);vec2 cel=vec2(mod(k,3.),floor(k/3.));vec2 b=vec2(q.x,-q.y)*.5+.5;vec2 u=(cel+b)/3.;float e=.018;float h=texture2D(uM,u).g;return vec4(texture2D(uM,u).r,h,texture2D(uM,u+vec2(e,0)).g-h,h-texture2D(uM,u+vec2(0,e)).g);}
    void main(){
      float k=floor(vA.y+.5),pop=vA.z,g=vA.w;vec2 p=vP;float an=atan(p.y,p.x);
      float onde=sin(an*2.+uT*1.7+g*6.)*.010+sin(an*3.-uT*2.3+g*9.)*.007;float r=length(p)/(.985+onde+pop*.24);
      float px=fwidth(r);if(r>1.+px)discard;p*=min(1.,r/max(length(p),1e-4));float z=sqrt(max(0.,1.-r*r));vec3 n=vec3(p,z);
      float fr=pow(1.-z,2.);vec3 c=uC[int(k)];vec2 fl=p*1.3+g*17.+vec2(uT*.05,-uT*.09);float ep=br(fl+br(fl*1.7)*1.3);
      vec3 film=arc(ep*1.5+z*1.25-p.y*.35+g);
      if(k==6.)c=mix(vec3(1),arc(an/6.2832+uT*.08+r*.35),.8);
      // corps : un verre léger, plus dense vers le bord, la lumière qui traverse en bas à droite
      float haut=.5+.5*dot(n,normalize(vec3(-.4,.75,.5)));vec3 clair=mix(c,vec3(1),.3),dense=pow(c,vec3(1.45))*.93;
      vec3 col=mix(c,clair,haut*.35);col=mix(col,dense,smoothstep(.45,.98,r)*.75);col=mix(col,mix(c,vec3(1.,.97,.86),.42)*1.12,smoothstep(.72,.0,length((p-vec2(.26,-.52))*vec2(.85,1.3)))*.85);
      if(k==7.)col=mix(col,vec3(1.,.55,.3),smoothstep(.8,.0,r)*(.30+.2*sin(uT*5.+g)));
      if(k==8.)col+=vec3(.22,.18,.06)*pow(max(0.,sin(an*5.-uT*1.2))*(1.-r),1.5)*2.;
      float al=mix(.84,.97,smoothstep(.25,1.,r));
      // motif : une petite empreinte claire, douce, au cœur de la bulle
      vec2 q=p*(1.52+.2*r*r);if(k==8.||k==6.){float t=sin(uT*1.5+g)*.16;q=mat2(cos(t),-sin(t),sin(t),cos(t))*q;}
      vec4 om=motif(q+vec2(0.,.09),k),mo=motif(q,k);vec3 mc=k==7.?vec3(1.,.82,.55):vec3(1);mc=mix(mix(mc,c,.24),mc,smoothstep(-.7,.6,p.y*1.6+.2));
      col=mix(col,dense*.9,om.g*.30*(1.-mo.r));col=mix(col,mc,mo.r*.93);al=mix(al,1.,mo.r*.85);
      // film irisé, surtout au bord
      col=mix(col,film,clamp(fr*.24,0.,.34));col+=film*film*fr*.16;col=max(mix(vec3(dot(col,vec3(.3,.55,.15))),col,1.22),0.);
      // reflets du ciel : un croissant doux en haut, un éclat, une lueur en bas, un liseré
      float cr=smoothstep(.80,.88,r)*0.+(1.-smoothstep(.70,.84,length(p-vec2(-.04,.05))))*smoothstep(.62,.80,length((p-vec2(.10,-.17))*vec2(.95,1.)))*smoothstep(.15,.75,p.y-p.x*.45);
      float e1=1.-smoothstep(.55,1.,length(mat2(.82,-.57,.57,.82)*(p-vec2(-.42,.52))*vec2(5.2,8.6))),lu=smoothstep(.72,.95,r)*(1.-smoothstep(.95,1.,r));
      float bas=lu*smoothstep(.1,.95,dot(normalize(p+1e-4),vec2(.55,-.83))),hau=lu*smoothstep(-.1,.95,dot(normalize(p+1e-4),vec2(-.45,.89)));
      vec3 bl=mix(vec3(1),vec3(.93,.94,1.),uNuit);float bla=max(max(cr*.46,e1),max(bas*.42,hau*.62));col=mix(col,bl,bla);al=max(al,bla);
      col=mix(col,vec3(1),vB.z*.6);col=mix(col,vec3(dot(col,vec3(.35)))*vec3(.92,.86,1.05)+.08,vB.w);
      // le film se déchire depuis le haut
      if(pop>0.){float d=length(p-vec2(-.35,.6))*.62+br(p*5.+g*31.)*.42;float s=pop*1.75;if(d<s)discard;float li=1.-smoothstep(.0,.16,d-s);col=mix(col,mix(vec3(1),film,.4),li);al=mix(al*(1.-pop*.5),1.,li);}
      al*=1.-smoothstep(1.-px*1.5,1.+px*.2,r);gl_FragColor=vec4(pow(clamp(col,0.,1.2),vec3(2.2))*(1.+e1*1.1+bas*.35),1.);
      #include <colorspace_fragment>
      gl_FragColor=vec4(gl_FragColor.rgb*al,al);
    }` });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 5; const P = geo.attributes.iPos, A = geo.attributes.iA, B = geo.attributes.iB; let n = 0;
  return { m, uNuit,
    debut() { n = 0; }, bulle(x, y, z, t, k, g = 0, sx = 1, sy = 1, pop = 0, blanc = 0, gris = 0) { if (n >= max) return; P.setXYZ(n, x, y, z); A.setXYZW(n, t, k, pop, g); B.setXYZW(n++, sx, sy, blanc, gris); },
    fin(T) { geo.instanceCount = n; P.needsUpdate = A.needsUpdate = B.needsUpdate = true; uT.value = T; }, detruire() { geo.dispose(); mat.uniforms.uM.value.dispose(); mat.dispose(); } };
}

/* Petites choses : 0 point, 1 anneau, 2 gouttelette, 3 étincelle, 4 halo, 5 lambeau de film */
export function creerEclats(max = 900) {
  const geo = plaque(max, { iPos: 3, iA: 4, iC: 4 }), mat = new THREE.ShaderMaterial({ ...melange,
    vertexShader: `attribute vec3 iPos;attribute vec4 iA,iC;varying vec2 vP;varying vec4 vC;varying float vK;varying float vG;void main(){vP=position.xy;vC=iC;vK=iA.y;vG=iA.w;float c=cos(iA.z),s=sin(iA.z);vec4 m=modelViewMatrix*vec4(iPos,1.);m.xy+=mat2(c,s,-s,c)*vP*iA.x;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `precision highp float;varying vec2 vP;varying vec4 vC;varying float vK,vG;void main(){float r=length(vP),e=fwidth(r)*1.2,a=0.,add=0.;vec3 c=vC.rgb;
      if(vK<.5){a=1.-smoothstep(1.-e,1.,r);c=mix(c,vec3(1),1.-smoothstep(.62-e,.62+e,r));}
      else if(vK<1.5){float l=vG;a=smoothstep(1.-l-e,1.-l+e,r)*(1.-smoothstep(1.-e,1.,r));}
      else if(vK<2.5){a=(1.-smoothstep(1.-e,1.,r))*mix(.55,1.,r*r);c=mix(c,vec3(1),max(1.-smoothstep(.12,.34,length(vP-vec2(-.32,.36))),.35*smoothstep(.7,1.,r)));}
      else if(vK<3.5){vec2 q=abs(vP);a=clamp(.035/(q.x*q.y*8.+.02+r*.03)-.28,0.,1.)*(1.-smoothstep(.5,1.,r));add=.6;c=mix(c,vec3(1),a*.6);}
      else if(vK<4.5){a=pow(max(0.,1.-r),2.);add=1.;}
      else {float b=abs(vP.y-.55*vP.x*vP.x+.2);a=(1.-smoothstep(.10,.22,b))*(1.-smoothstep(.6,1.,abs(vP.x)));c=.6+.4*cos(6.28*(vP.x*.6+vG+vec3(0.,.33,.67)));}
      a*=vC.a;gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(2.2)),1.);
      #include <colorspace_fragment>
      gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-add));}` });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 7; const P = geo.attributes.iPos, A = geo.attributes.iA, C = geo.attributes.iC, L = [], col = new Map(); let n = 0;
  const rgb = c => { let v = col.get(c); if (!v) { const q = new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace); col.set(c, v = [q.r, q.g, q.b]); } return v; }, R = (a, b) => a + Math.random() * (b - a);
  const poser = (x, y, z, t, k, c, al = 1, rot = 0, g = 0) => { if (n >= max) return; const q = rgb(c); P.setXYZ(n, x, y, z); A.setXYZW(n, t, k, rot, g); C.setXYZW(n++, q[0], q[1], q[2], al); };
  const jet = o => { if (L.length < max - 130) L.push({ vx: 0, vy: 0, g: 0, fr: 0, t: 0, d: .5, t0: .1, t1: 0, k: 2, c: '#ffffff', al: 1, rot: 0, vr: 0, s: Math.random(), z: .3, ...o }); };
  return { m, L, poser, jet,
    // une bulle éclate : flash, onde, gouttelettes teintées, lambeaux irisés
    eclat(x, y, c, f = 1) { jet({ x, y, k: 4, c, d: .26, t0: 1.1 * f, t1: 1.5 * f, al: .75 }); jet({ x, y, k: 1, c: '#ffffff', d: .34, t0: .5, t1: 1.05 * f, al: .95, s: .16 }); jet({ x, y, k: 1, c, d: .46, t0: .4, t1: 1.45 * f, al: .7, s: .09 });
      for (let i = 0; i < 11; i++) { const a = i / 11 * 6.28 + R(-.3, .3), v = R(2.4, 6.4) * f; jet({ x: x + Math.cos(a) * .3, y: y + Math.sin(a) * .3, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1, g: 9, fr: 2.2, d: R(.4, .8), t0: R(.05, .13), c: i % 3 ? c : '#ffffff' }); }
      for (let i = 0; i < 4; i++) { const a = R(0, 6.28), v = R(1.4, 3.2); jet({ x: x + Math.cos(a) * .35, y: y + Math.sin(a) * .35, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 3, fr: 2, d: R(.3, .6), t0: R(.2, .34), k: 5, rot: a - 1.57, vr: R(-5, 5), al: .9 }); } jet({ x: x + R(-.3, .3), y: y + R(-.3, .3), k: 3, d: .4, t0: .75 * f, t1: .1, vr: 2, al: 1 }); },
    // une bulle tombe dans le lac
    plouf(x, y, c) { jet({ x, y, k: 1, c: '#ffffff', d: .4, t0: .3, t1: 1.1, s: .12, al: .9, z: .9 }); for (let i = 0; i < 9; i++) jet({ x: x + R(-.3, .3), y, vx: R(-2.2, 2.2), vy: R(2.5, 6.5), g: 13, d: R(.45, .8), t0: R(.07, .17), c: i % 2 ? c : '#ffffff', z: .9 }); },
    debut(dt) { n = 0; for (let i = L.length; i--;) { const e = L[i]; e.t += dt; if (e.t >= e.d) { L[i] = L.at(-1); L.pop(); continue; } if (e.t < 0) continue; const f = Math.exp(-e.fr * dt); e.vx *= f; e.vy = e.vy * f - e.g * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.rot += e.vr * dt; const u = e.t / e.d, s = 1 - (1 - u) ** 2; poser(e.x, e.y, e.z, e.t1 ? e.t0 + (e.t1 - e.t0) * s : e.t0 * (1 - u * u * .7), e.k, e.c, e.al * (1 - u * u), e.rot, e.k === 1 ? e.s * (1 - u) + .01 : e.s); } },
    fin() { geo.instanceCount = n; P.needsUpdate = A.needsUpdate = C.needsUpdate = true; }, detruire() { geo.dispose(); mat.dispose(); } };
}
