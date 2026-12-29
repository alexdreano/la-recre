// Décrit un animal de Paf une fois ses pièces réunies (animaux.js) : ses articulations nommées, dans l'ordre, et ce que chaque peau suit. Sert à gestes.mjs et à l'export des animaux vers Rust.
export function decrire(j) {
  const noms = new Map([[j.corps, 'corps'], [j.tete, 'tete'], [j.yeux, 'yeux'], [j.joieY, 'joie'], [j.sour, 'sourcils'], [j.bouche, 'bouche'], [j.moue, 'moue'], [j.pompon, 'pompon'], [j.vrille, 'vrille'], ...j.oreilles.map((o, i) => [o, 'oreille' + i]), ...j.yeux.children.map((o, i) => [o, 'oeil' + i]), ...j.sour.children.map((o, i) => [o, 'sourcil' + i]), ...j.pieds.map((o, i) => [o, 'pied' + i]), ...j.poignets.map((o, i) => [o, 'poignet' + i])].filter(([o]) => o));
  let squelette, tube; j.g.traverse(o => { if (o.isSkinnedMesh) squelette = o.skeleton; }); j.corps.children.forEach(o => { if (o.isMesh && o.geometry.attributes.position.usage === 35048 && !o.userData.poil) tube = o.geometry.attributes; }); const os = [], place = new Map();
  const ajouter = o => { if (place.has(o)) return place.get(o); const role = noms.get(o); if (!role) throw new Error('troupe.js : articulation sans nom ' + o.type); const parent = o === j.corps ? null : ajouter(o.parent); o.updateMatrix(); os.push({ role, parent, matrice: o.matrix.toArray() }); place.set(o, os.length - 1); return os.length - 1; };
  return { os, peau: squelette.bones.map(ajouter), squelette, tube };
}

/* ── Pour `exporter.mjs jeu` : les neuf espèces dans la même scène, et le rôle de tout ce que le jeu bouge ──
   La couleur du camp entre partout de façon affine : un animal noir et un animal blanc donnent, pour chaque sommet, couleur = a + m × camp ; m est rangé dans l'alpha. */
const ESPECES = { renard: ['pointe', 'touffe'], lapin: ['longue', 'pompon'], tamia: ['petite', 'panache'], panda: ['ronde', 'pompon'], raton: ['pointe', 'touffe'], neige: ['petite', 'touffe'], koala: ['grande', 'pompon'], roux: ['pointe', 'touffe'], cochon: ['pliee', 'vrille'] };
export const dessins = g => { const L = []; g.traverse(o => { if (o.isMesh && o.layers.mask) L.push(o); }); return L; };
export async function preparer() {
  const THREE = await import('three'), { Joueur } = await import('/games/paf/perso.js'), { regrouper } = await import('/games/paf/animaux.js'), { sc, me, him, mark } = jeu.dbg, { S } = sc, teintes = new Set();
  const un = (espece, accent, tenue) => { const j = new Joueur({ espece, accent, tenue }, true); j.finesse(1); regrouper(j); return j; }, couleurs = j => dessins(j.g).map(o => o.geometry.attributes.color), especes = [];
  for (const [nom, [oreilles, queue]] of Object.entries(ESPECES)) {
    const j = un(nom, '#000000', 'visiere'), blanc = un(nom, '#ffffff', 'visiere'), vrai = un(nom, '#ff9f1c', 'visiere'), camp = new THREE.Color('#ff9f1c').toArray(), D = dessins(j.g), B = couleurs(blanc), V = couleurs(vrai), faits = new Map();
    D.forEach((o, i) => { const a = o.geometry.attributes.color; if (!a) return; if (faits.has(a)) { if (faits.get(a) !== a) { o.geometry.setAttribute('color', faits.get(a)); teintes.add(o.geometry); } return; } faits.set(a, a); const b = B[i], n = a.count; let change = false; for (let k = 0; k < a.array.length; k++) change ||= a.array[k] !== b.array[k]; if (!change) return; if (a.itemSize !== 3) throw new Error('troupe.js : couleurs inattendues');
      const t = new Float32Array(n * 4); for (let e = 0; e < n; e++) { const m = b.getX(e) - a.getX(e); t.set([a.getX(e), a.getY(e), a.getZ(e), m], e * 4); for (let c = 0; c < 3; c++) if (Math.abs(t[e * 4 + c] + m * camp[c] - V[i].array[e * 3 + c]) > 2e-5) throw new Error(`troupe.js : la couleur du camp n'est plus affine (${nom}, dessin ${i})`); }
      const q = new THREE.BufferAttribute(t, 4); faits.set(a, q); o.neuve = q; });
    // la visière : les triangles que la tenue « bandeau » n'a pas, rangés en dernier
    const sans = un(nom, '#000000', 'bandeau'), Q = dessins(sans.g), uni = D.findIndex((o, i) => Q[i].geometry.attributes.position.count !== o.geometry.attributes.position.count), p = D[uni].geometry.attributes.position, p0 = Q[uni].geometry.attributes.position; let v0 = 0; while (p.getX(v0) === p0.getX(v0) && p.getY(v0) === p0.getY(v0) && p.getZ(v0) === p0.getZ(v0)) v0++;
    const v1 = v0 + p.count - p0.count, A = [...D[uni].geometry.index.array], dedans = i => i >= v0 && i < v1, T = []; for (let k = 0; k < A.length; k += 3) T.push(A.slice(k, k + 3)); const V1 = T.filter(t => dedans(t[0])), plus = V1.length * 3; if (V1.some(t => !t.every(dedans)) || plus !== A.length - Q[uni].geometry.index.count) throw new Error('troupe.js : visière introuvable'); D[uni].geometry.setIndex([...T.filter(t => !dedans(t[0])), ...V1].flat());
    especes.push({ nom, oreilles, queue, j, D, uni, visiere: plus, O: decrire(j) }); // décrit avant tout geste : la pose de repos
    for (const x of [blanc, vrai, sans]) x.libere(); S.add(j.g); j.g.position.set((especes.length - 5) * .8, 0, 3); j.anime(1 / 60, { vx: 0, vz: 0, arme: 0, coup: 0, joie: 0, pose: 1, regard: null }); j.g.updateMatrixWorld(true);
  }
  // tout est dessiné une fois, pour que chaque matière ait son programme
  const avant = []; S.traverse(o => { avant.push([o, o.visible, o.frustumCulled]); if (o.layers.mask) o.visible = true; o.frustumCulled = false; }); sc.rendre(); for (const [o, v, f] of avant) { o.visible = v; o.frustumCulled = f; }
  for (const { D } of especes) for (const o of D) if (o.neuve) { o.geometry.setAttribute('color', o.neuve); teintes.add(o.geometry); }
  /* rôles */
  const L = S.children, roles = new Map(), poser = (nom, o) => { if (!o) throw new Error('troupe.js : introuvable, ' + nom); roles.set(nom, o); }, i = L.findIndex(o => o.isGroup && o.children[0]?.material?.emissiveIntensity === .42), ondes = L.filter(o => o.material?.fragmentShader?.includes('pow(1.-k,3.)*.8')), f = L.findIndex(o => o.isMesh && o.renderOrder === 2 && o.geometry.parameters?.widthSegments === 40);
  poser('balle', L[i]?.children[0]); poser('couture', L[i].children[1]); poser('lueur', L[i + 1]); poser('ombre', L[i + 2]); poser('repere', L[i + 3]); poser('sillage', L[i + 4]); if (L[i + 3] !== mark) throw new Error('troupe.js : l\'ordre des objets de jeu.js a changé'); if (ondes.length !== 6) throw new Error('troupe.js : ondes'); ondes.forEach((o, k) => poser('onde' + k, o)); poser('grains', L.find(o => o.isPoints && o.material.fragmentShader?.includes('o*1.4)*.75'))); poser('filet', L[f]); poser('bande', L[f + 1]);
  poser('lanternes', L.find(o => o.isPoints && o.material.isPointsMaterial)); poser('phare', L.find(o => o.isSprite && o.position.x === 31.5)); const voiliers = L.filter(o => o.u && 'v' in o.u), mouettes = L.filter(o => o.isGroup && o.a && Array.isArray(o.u)); if (voiliers.length !== 5 || mouettes.length !== 6) throw new Error('troupe.js : voiliers ou mouettes'); voiliers.forEach((o, k) => poser('voilier' + k, o)); mouettes.forEach((o, k) => { poser(`mouette${k}a`, o.a[0]); poser(`mouette${k}b`, o.a[1]); poser(`mouette${k}c`, o.children[2]); });
  return { especes, teintes, roles, absents: [me.g, him.g], voiliers: voiliers.map(o => ({ ...o.u, taille: o.scale.x })), mouettes: mouettes.map(o => o.u) };
}
// ce que le jeu en Rust doit savoir de la scène, une fois ses objets numérotés
export function legende(objets, ranges) {
  const n = o => { const i = objets.indexOf(o); if (i < 0) throw new Error('troupe.js : objet absent de l\'export'); return i; }, T = TROUPE;
  return { roles: Object.fromEntries([...T.roles].map(([k, o]) => [k, n(o)])), voiliers: T.voiliers, mouettes: T.mouettes, especes: T.especes.map(({ nom, oreilles, queue, j, D, uni, visiere, O }) => { const d = D.map(n), souple = d[D.findIndex(o => o.geometry.attributes.position === O.tube.position && !o.userData.poil)]; return { nom, oreilles, queue, os: O.os, peau: O.peau, dessins: d, souple, raquette: j.raq.children.map(n), poils: D.filter(o => o.userData.poil).map(n), tenue: n(D[uni]), visiere, squelette: ranges.squelette(O.squelette) }; }) };
}
