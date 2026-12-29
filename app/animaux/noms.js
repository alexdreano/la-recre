// Le nom français de chaque animal. La liste elle-même vient du jeu : une espèce absente d'ici garde simplement son nom de code.
export const NOMS = { renard: 'Renard', lapin: 'Lapin', tamia: 'Tamia', panda: 'Panda', raton: 'Raton laveur', neige: 'Léopard des neiges', koala: 'Koala', roux: 'Panda roux', cochon: 'Cochon' };
export const nom = c => NOMS[c] || c[0].toUpperCase() + c.slice(1);
