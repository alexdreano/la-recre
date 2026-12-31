// Des poussières et du pollen dans la lumière, comme à Paf, pour les jeux dont l'air était vide : une boîte de grains, à la distance `loin` devant l'œil (celle de la scène), se referme sur elle-même. Dessinées par le moteur Rust seulement (voir `poussieres` dans choisirMoteur).
import * as THREE from 'three';
export function creerPoussieres({ loin = 12, nombre = 80, taille = 1.5, couleur = '#fff1c4', force = .9 } = {}) {
  const P = new Float32Array(nombre * 3), A = new Float32Array(nombre); for (let i = 0; i < nombre; i++) { for (let k = 0; k < 3; k++) P[i * 3 + k] = Math.random(); A[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('al', new THREE.BufferAttribute(A, 1)); const u = { uT: { value: 0 }, uO: { value: new THREE.Vector3() }, uL: { value: loin * .5 }, uK: { value: taille * loin / 9 }, uH: { value: 700 }, uC: { value: new THREE.Color(couleur) }, uF: { value: force } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `attribute float al; uniform float uT,uL,uK,uH; uniform vec3 uO; varying float vA;
    void main(){ vec3 p=position*uL*2.+vec3(sin(uT*.21+al*40.)*uL*.1,uT*uL*(.01+.012*al),cos(uT*.17+al*31.)*uL*.1); p=mod(p-uO,uL*2.)-uL; vec4 v=viewMatrix*vec4(uO+p,1.); float d=-v.z; float bord=length(p)/uL;
    vA=(.35+.65*pow(.5+.5*sin(uT*(.7+al)+al*70.),2.))*smoothstep(1.,.65,bord)*smoothstep(.8,2.2,d); gl_Position=projectionMatrix*v; gl_PointSize=min(uK*(.02+.03*al)*uH/max(d,.4),uH*.02); }`,
    fragmentShader: 'uniform vec3 uC; uniform float uF; varying float vA; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(uC,vA*uF*smoothstep(.5,.05,r)); }' });
  const D = new THREE.Vector3(), p = new THREE.Points(g, m), S = new THREE.Scene(); p.frustumCulled = false; p.renderOrder = 50; S.add(p);
  return { S, u, maj(cam, h) { u.uT.value = performance.now() / 1000; u.uO.value.setFromMatrixPosition(cam.matrixWorld).addScaledVector(D.setFromMatrixColumn(cam.matrixWorld, 2), -loin); u.uH.value = h * cam.projectionMatrix.elements[5] * .5; } };
}
