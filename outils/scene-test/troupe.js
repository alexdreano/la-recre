// Décrit un animal de Paf une fois ses pièces réunies (animaux.js) : ses articulations nommées, dans l'ordre, et ce que chaque peau suit. Sert à gestes.mjs et à l'export des animaux vers Rust.
export function decrire(j) {
  const noms = new Map([[j.corps, 'corps'], [j.tete, 'tete'], [j.yeux, 'yeux'], [j.joieY, 'joie'], [j.sour, 'sourcils'], [j.bouche, 'bouche'], [j.moue, 'moue'], [j.pompon, 'pompon'], [j.vrille, 'vrille'], ...j.oreilles.map((o, i) => [o, 'oreille' + i]), ...j.yeux.children.map((o, i) => [o, 'oeil' + i]), ...j.sour.children.map((o, i) => [o, 'sourcil' + i]), ...j.pieds.map((o, i) => [o, 'pied' + i]), ...j.poignets.map((o, i) => [o, 'poignet' + i])].filter(([o]) => o));
  let squelette, tube; j.g.traverse(o => { if (o.isSkinnedMesh) squelette = o.skeleton; }); j.corps.children.forEach(o => { if (o.isMesh && o.geometry.attributes.position.usage === 35048 && !o.userData.poil) tube = o.geometry.attributes; }); const os = [], place = new Map();
  const ajouter = o => { if (place.has(o)) return place.get(o); const role = noms.get(o); if (!role) throw new Error('troupe.js : articulation sans nom ' + o.type); const parent = o === j.corps ? null : ajouter(o.parent); o.updateMatrix(); os.push({ role, parent, matrice: o.matrix.toArray() }); place.set(o, os.length - 1); return os.length - 1; };
  return { os, peau: squelette.bones.map(ajouter), squelette, tube };
}
