// « Fonce » : la pastèque géante, la bulle qui protège et l'arche de ballons du record.
import { THREE, M, PI, Tas, DECOR, boule, tube, halos, tour } from './formes.js';
import { pasteque } from './accessoires.js';
import { solide } from './pelage.js';
export function objets(sc) {
  const gp = new THREE.Group(); gp.add(solide(T => pasteque(T, 0, 0, 0, 1, 0, PI / 2, 110))); gp.visible = false;
  const bul = new THREE.InstancedMesh(boule(.72, 30, 22), sc.obst.MV, 1); bul.setMatrixAt(0, new THREE.Matrix4()); bul.frustumCulled = false; bul.renderOrder = 7; bul.visible = false;
  const T = new Tas(), C = ['#ff5f7f', '#ffd23f', '#fff4e6', '#4fc8d8', '#a87fff'], N = 34; for (let i = 0; i <= N; i++) { const a = i / N * PI, x = -Math.cos(a) * 5.4, y = Math.sin(a) * 9.6; for (let k = 0; k < 3; k++) { const b = k / 3 * PI * 2 + i * .5, r = .34 + .07 * ((i * 7 + k * 3) % 4) / 3; T.p(boule(r, 12, 9), C[(i + k * 2) % 5], [x + Math.cos(b) * .32 * Math.abs(Math.cos(a)) * .9 + Math.cos(b) * .1, y + Math.sin(b) * .3, Math.sin(b) * .36 - .1 * k], { m: M.VERNI, s: [1, 1.12, 1] }); } }
  const et = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k * PI / 5, r = k % 2 ? .52 : 1.15; et[k ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } T.p(new THREE.ExtrudeGeometry(et, { depth: .2, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 2 }), '#ffc92e', [0, 9.7, .1], { m: M.VERNI });
  for (let i = 0; i < 12; i++) T.p(new THREE.BoxGeometry(.58, .02, .5), i % 2 ? '#ffffff' : '#ff5f7f', [-3.2 + i * .58, .02, 0]);
  const arche = T.fini(); arche.visible = false; sc.S.add(gp, bul, arche); return { gp, bul, arche };
}
