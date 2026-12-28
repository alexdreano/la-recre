// Ce qu'on porte dans « Ouste » : un outil (pour un seul ami), une tenue et un porte-bonheur. Sans affichage.
// force et sourire s'ajoutent ; les autres effets sont lus par regles.js : etoile, bulle, elan, garde, regen, premier, juste, soin, ultime, esquive, dur, rejoue, large, vit
const OUTILS = {
  pirouette: ['Plume de moineau', 'Plume de paon', 'Plumeau du château', 'Plume d’oie des neiges', 'Plume d’arc-en-ciel'], biscotte: ['Rouleau en bois', 'Fouet de cuivre', 'Grande louche', 'Toque étoilée', 'Four de poche'],
  mousse: ['Seau rayé', 'Arrosoir vert', 'Pompe de marin', 'Seau en cristal', 'Tuyau des nuages'], tempo: ['Baguettes de noisetier', 'Baguettes à grelots', 'Maillets de feutre', 'Baguettes de givre', 'Baguettes du tonnerre'],
  comete: ['Lanterne ronde', 'Lanterne de port', 'Lanterne à cristaux', 'Lanterne boréale', 'Lanterne du Soleil'],
};
export const TEINTES = ['#c98a52', '#4fb87a', '#3f9fe8', '#a06af0', '#ffb52e']; // de simple à précieux
const FORCE = [1.3, 2.8, 4.6, 6.8, 9.2], POSE = {};
for (const h in OUTILS) OUTILS[h].forEach((nom, i) => { POSE[`${h}-${i}`] = { nom, genre: 'outil', pour: h, rang: i, force: FORCE[i], dit: `Force +${String(FORCE[i]).replace('.', ',')}` }; });
export const OBJETS = {
  ...POSE,
  'gilet': { nom: 'Gilet en laine', genre: 'tenue', rang: 0, sourire: 6, dit: 'Sourire +6' }, 'bottes': { nom: 'Bottes à ressorts', genre: 'tenue', rang: 0, sourire: 3, vit: .9, dit: 'Sourire +3, plus rapide' },
  'cire': { nom: 'Ciré jaune', genre: 'tenue', rang: 1, sourire: 9, dur: .08, dit: 'Sourire +9, encaisse mieux' }, 'marin': { nom: 'Pull de marin', genre: 'tenue', rang: 1, sourire: 14, dit: 'Sourire +14' },
  'cape': { nom: 'Cape de brume', genre: 'tenue', rang: 2, sourire: 12, vit: 1.2, dit: 'Sourire +12, plus rapide' }, 'tablier': { nom: 'Tablier de roche', genre: 'tenue', rang: 2, sourire: 18, dur: .12, dit: 'Sourire +18, encaisse mieux' },
  'doudoune': { nom: 'Doudoune moelleuse', genre: 'tenue', rang: 3, sourire: 28, dit: 'Sourire +28' }, 'poncho': { nom: 'Poncho des cimes', genre: 'tenue', rang: 3, sourire: 20, regen: .04, dit: 'Sourire +20, en regagne à chaque tour' },
  'nuage': { nom: 'Manteau de nuage', genre: 'tenue', rang: 4, sourire: 34, dur: .15, dit: 'Sourire +34, encaisse mieux' }, 'dore': { nom: 'Costume doré', genre: 'tenue', rang: 4, sourire: 26, vit: 1.6, dit: 'Sourire +26, plus rapide' },
  'trefle': { nom: 'Trèfle', genre: 'bonheur', rang: 0, large: .3, dit: 'L’anneau pardonne plus' }, 'grelot': { nom: 'Grelot', genre: 'bonheur', rang: 0, etoile: 1, dit: 'Une étoile de plus au départ' },
  'cerise': { nom: 'Cerises', genre: 'bonheur', rang: 0, regen: .05, dit: 'Un peu de sourire à chaque tour' }, 'gant': { nom: 'Gant de boxe en mousse', genre: 'bonheur', rang: 1, premier: .6, dit: 'Le premier geste est plus fort' },
  'coquillage': { nom: 'Coquillage', genre: 'bonheur', rang: 1, soin: .3, dit: 'Rend plus de sourire aux amis' }, 'boussole': { nom: 'Boussole', genre: 'bonheur', rang: 1, juste: .2, dit: 'Plus fort quand le besoin est le bon' },
  'parapluie': { nom: 'Petit parapluie', genre: 'bonheur', rang: 2, bulle: 1, dit: 'Une bulle au départ' }, 'galet': { nom: 'Galet porte-chance', genre: 'bonheur', rang: 2, garde: 1, dit: 'Garde un dernier sourire, une fois' },
  'miroir': { nom: 'Miroir de poche', genre: 'bonheur', rang: 2, esquive: 1, dit: 'Esquiver rapporte une étoile' }, 'sablier': { nom: 'Sablier', genre: 'bonheur', rang: 3, ultime: .4, dit: 'L’ultime se recharge plus vite' },
  'ruban': { nom: 'Ruban rouge', genre: 'bonheur', rang: 3, elan: 1, dit: 'De l’élan au départ' }, 'toupie': { nom: 'Toupie', genre: 'bonheur', rang: 3, rejoue: .25, dit: 'Rejoue parfois plus vite' },
  'medaille': { nom: 'Médaille en chocolat', genre: 'bonheur', rang: 4, juste: .3, etoile: 1, dit: 'Plus fort au bon besoin, une étoile au départ' }, 'couronne': { nom: 'Couronne de pâquerettes', genre: 'bonheur', rang: 4, ultime: .3, regen: .05, dit: 'Ultime plus rapide, sourire à chaque tour' },
};
export const PRIX = { outil: [45, 100, 190, 310, 460], tenue: [35, 80, 150, 240, 360], bonheur: [40, 90, 160, 260, 380] }, prix = id => { const o = OBJETS[id]; return PRIX[o.genre][o.rang]; }, LECON = [70, 130, 200, 280, 360];
export const CASES = ['outil', 'tenue', 'bonheur'], NOMS_CASES = { outil: 'Outil', tenue: 'Tenue', bonheur: 'Porte-bonheur' };
