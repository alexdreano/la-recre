// Quel moteur dessine ce jeu : ?moteur=js ou ?moteur=rust dans l'adresse, sinon la page qui le fixe (`data-version` sur html), sinon le choix fait dans la liste des jeux (portail/tris.js), sinon celui que le jeu préfère
export function voulu(prefere) {
  const q = /[?&]moteur=(js|rust|webgl)\b/.exec(location.search)?.[1]?.replace('webgl', 'rust'), /* webgl : Rust, mais dessiné sans WebGPU (moteur.js) */ v = document.documentElement.dataset.version; if (q || v === 'rust' || v === 'leger') return q || (v === 'rust' ? v : 'js'); let g; try { g = localStorage.getItem('recre:moteur'); } catch { /* stockage indisponible */ } return g === 'js' || g === 'rust' ? g : prefere;
}
