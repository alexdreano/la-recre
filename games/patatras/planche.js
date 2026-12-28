// La planche : érable courbé, grip, roues brillantes, trois décors peints tirés au hasard.
import { THREE, PI, C, TON, toile, LAQUE, ACIER, peint, hasard, greffe, LISERE } from './formes.js';

const DECORS = [
  (g, W, H) => { // soleil et vagues
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#ffb36a'); q.addColorStop(.45, '#f0604f'); q.addColorStop(1, '#6a4a9e'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.fillStyle = '#ffe6b0'; g.beginPath(); g.arc(W / 2, 360, 92, 0, 7); g.fill();
    ['#1c7f8e', '#fff0da', '#5cc7a9', '#1c7f8e', '#fff0da', '#2b5f9e'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, 470 + i * 78 + Math.sin(x / 34 + i * 1.7) * 26); g.lineTo(W, H); g.fill(); });
  },
  (g, W, H) => { // grandes fleurs
    g.fillStyle = TON.petrole; g.fillRect(0, 0, W, H); for (const [x, y, r, c, d] of [[128, 190, 104, TON.creme, TON.miel], [70, 420, 82, TON.corail, TON.creme], [196, 560, 92, TON.rose, TON.miel], [90, 760, 100, TON.peche, TON.corail], [200, 910, 78, TON.creme, TON.lilas]]) { g.fillStyle = c; for (let k = 0; k < 7; k++) { g.save(); g.translate(x, y); g.rotate(k * 2 * PI / 7); g.beginPath(); g.ellipse(r * .6, 0, r * .42, r * .27, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = d; g.beginPath(); g.arc(x, y, r * .27, 0, 7); g.fill(); }
  },
  (g, W, H) => { // nuit étoilée
    const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#2b2a72'); q.addColorStop(.6, '#8a6fd6'); q.addColorStop(1, '#f78db0'); g.fillStyle = q; g.fillRect(0, 0, W, H); const e = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, k = i % 2 ? r * .5 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.fill(); };
    g.fillStyle = '#ffeec2'; g.beginPath(); g.arc(120, 300, 88, 0, 7); g.fill(); g.fillStyle = '#4038a0'; g.beginPath(); g.arc(158, 274, 78, 0, 7); g.fill(); for (const [x, y, r] of [[60, 120, 26], [190, 150, 40], [200, 460, 34], [70, 520, 52], [180, 680, 60], [60, 780, 30], [130, 900, 44]]) e(x, y, r, r > 40 ? '#ffcf6a' : '#fff4dc');
  },
];
export function creerPlanche() {
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const forme = (th, y0, l = .215) => { const b = new THREE.BoxGeometry(l, th, .84, 10, 1, 48), p = b.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.abs(z), k = Math.max(0, a - .27), e = Math.max(0, a - .31) / .11; if (e > 0) x *= Math.sqrt(Math.max(0, 1 - Math.min(1, e) ** 2)); y += y0 + k * k * 3.3 + (x / .1) ** 2 * .004; p.setXYZ(i, x, y, z); } b.computeVertexNormals(); return b; };
  const art = toile(256, 1024, hasard(DECORS)), bois = greffe(new THREE.MeshStandardMaterial({ color: '#e0a765', roughness: .45 }), { sortie: LISERE }), bas = greffe(new THREE.MeshPhysicalMaterial({ map: art, roughness: .3, clearcoat: .8, clearcoatRoughness: .15 }), { sortie: LISERE }), grip = greffe(new THREE.MeshStandardMaterial({ color: '#3a3158', roughness: .96 }), {});
  const d = new THREE.Mesh(forme(.013, .091), [bois, bois, grip, bas, bois, bois]); d.castShadow = d.receiveShadow = true; inner.add(d, new THREE.Mesh(forme(.0025, .0985, .2), grip));
  const roue = peint(new THREE.LatheGeometry([[0, -.02], [.012, -.02], [.014, -.017], [.02, -.018], [.029, -.013], [.031, 0], [.029, .013], [.02, .018], [.014, .017], [.012, .02], [0, .02]].map(a => new THREE.Vector2(...a)), 22), hasard([TON.corail, '#ffb84f', '#58cdb4', TON.rose]), (q, x, y, z) => { if (Math.hypot(x, z) < .0195) q.set(TON.creme); }), wheels = [];
  const acier = (ge, x, y, z, rz = 0) => { const m = new THREE.Mesh(peint(ge, '#e8dfe6'), ACIER); m.position.set(x, y, z); m.rotation.z = rz; m.castShadow = true; inner.add(m); };
  for (const z of [-.215, .215]) { acier(new THREE.BoxGeometry(.06, .02, .085), 0, .077, z); acier(new THREE.CylinderGeometry(.011, .011, .21, 10), 0, .046, z, PI / 2); acier(new THREE.CapsuleGeometry(.016, .085, 4, 10), 0, .053, z, PI / 2); for (const x of [-.094, .094]) { const p = new THREE.Group(), w = new THREE.Mesh(roue, LAQUE); w.rotation.z = PI / 2; p.position.set(x, .031, z); w.castShadow = true; p.add(w); inner.add(p); wheels.push(p); } }
  return { g, inner, wheels };
}
