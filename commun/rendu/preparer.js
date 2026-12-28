// Matières préparées avant la partie : à la première image, toutes celles de la scène sont envoyées à la carte graphique, même celles des objets encore cachés.
// Sans cela, chacune l'était au moment où l'objet apparaissait, en pleine partie, et l'image s'arrêtait un instant. Rien n'est dessiné en plus.
//   preparerMatieres(R, S, cam)   juste avant la première image ; sans `cam`, la première caméra qui dessine la scène
export function preparerMatieres(R, S, cam) {
  const dessine = R.render;
  R.render = function (s, c) { dessine.call(this, s, c); if (s !== S || cam && c !== cam) return; R.render = dessine; R.compile(S, c); }; // sur la même cible que la scène : elle compte dans la matière
}
