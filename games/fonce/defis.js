// « Fonce » : les phrases des défis. Lesquels, combien et quand : defis.rs, dans outils/scene-test/fonce.
const NOMS = { marche: 'le marché', port: 'le port', vignes: 'les vignes', neige: 'le village sous la neige', fete: 'la fête de nuit' };
const GENRES = {
  fruits: n => `Attraper ${n} fruits en une course`, loin: n => `Courir ${n} mètres d'un coup`, dessus: n => `Sauter par-dessus ${n} obstacles`, dessous: n => `Passer sous ${n} obstacles`,
  rebond: n => `Rebondir sur ${n} toiles`, toit: n => `Grimper sur ${n} toits`, vol: n => n > 1 ? `S'envoler ${n} fois` : `S'envoler sous le parapluie`, ecrase: n => `Tout écraser : ${n} obstacles`,
  air: n => n > 1 ? `Jouer ${n} airs de fruits sans en rater un` : `Jouer un air de fruits sans en rater un`, frole: n => `Frôler ${n} obstacles`, lieu: (n, q) => `Atteindre ${NOMS[q]}`,
};
export const texte = d => GENRES[d.k](d.n, d.q);
