// « Clac » : les mots du jeu. Les chiffres, les pouvoirs et les règles sont en Rust (outils/scene-test/clac/src/cartes.rs, dorees.rs, regles.rs) ; l'ordre est le même.
export const FAMILLES = {
  foret: { nom: 'Forêt', dit: 'plus d’énergie', c: '#4fae4a', f: '#1f5a34' },
  eau: { nom: 'Eau', dit: 'reprend des forces', c: '#2f9fe0', f: '#164a86' },
  ferme: { nom: 'Ferme', dit: 'joue plus vite', c: '#f2a01e', f: '#8a4a10' },
  soleil: { nom: 'Soleil', dit: 'plus de force', c: '#ef5f4c', f: '#8a2434' },
};
/* ── Les quatre rôles ── ce que fait surtout la carte ; se lit sur la carte et au-dessus de la figurine, ne change rien aux règles */
export const ROLES = {
  attaque: { nom: 'Attaque', dit: 'tape fort', c: '#ff9a78' },
  defense: { nom: 'Défense', dit: 'encaisse les coups', c: '#8fd2ff' },
  soutien: { nom: 'Soutien', dit: 'aide ses amis', c: '#a5ec8c' },
  blocage: { nom: 'Blocage', dit: 'gêne ceux d’en face', c: '#dcb4ff' },
};
/* ── Les cartes ── nom, ce que fait son pouvoir, et ses deux pouvoirs dorés */
export const CARTES = {
  ecureuil: { nom: 'Écureuil', dit: 'Lance des noisettes sur toute la ligne de devant.', dorees: ['Ses noisettes tombent aussi sur ceux de derrière.', 'Il croque une noisette et reprend de l’énergie.'] },
  herisson: { nom: 'Hérisson', dit: 'Qui le touche de près se pique !', dorees: ['Il pique aussi ceux qui tirent de loin.', 'Au départ, il protège ses voisins.'] },
  grenouille: { nom: 'Grenouille', dit: 'Touche trois adversaires à la suite.', dorees: ['Elle rebondit une fois de plus, et plus fort.', 'Ceux qu’elle touche sont ralentis.'] },
  canard: { nom: 'Canard', dit: 'Redonne de l’énergie à l’ami le plus fatigué.', dorees: ['Il soigne deux amis à la fois.', 'Son bisou protège aussi des coups.'] },
  lapin: { nom: 'Lapin', dit: 'Tape trois fois de suite.', dorees: ['Il tape quatre fois de suite.', 'Il va plus vite après chaque série.'] },
  singe: { nom: 'Singe', dit: 'Peau de banane : l’autre glisse et perd son tour.', dorees: ['Il lance une deuxième peau de banane.', 'Il rigole, et ça lui donne de la force.'] },
  souris: { nom: 'Souris', dit: 'Chipe de la force au plus costaud.', dorees: ['Elle partage sa force avec un ami.', 'Elle chipe aussi de l’énergie.'] },
  tortue: { nom: 'Tortue', dit: 'Sa carapace arrête les coups.', dorees: ['Sa carapace abrite aussi ses voisins.', 'Elle commence bien cachée dans sa carapace.'] },
  renard: { nom: 'Renard', dit: 'Tape fort sur le plus fatigué.', dorees: ['Il tape aussi le deuxième plus fatigué.', 'Après sa ruse, il se cache des coups.'] },
  cochon: { nom: 'Cochon', dit: 'Pause goûter : il reprend de l’énergie.', dorees: ['Il partage son goûter avec ses voisins.', 'Bien nourri, il tape plus fort.'] },
  castor: { nom: 'Castor', dit: 'Son barrage protège la ligne de devant.', dorees: ['Son barrage protège aussi ceux de derrière.', 'Quand il s’endort, il laisse un grand barrage.'] },
  kangourou: { nom: 'Kangourou', dit: 'Un énorme bond, le coup le plus fort du jeu.', dorees: ['En retombant, il secoue toute la ligne.', 'Son bond étourdit.'] },
  mouton: { nom: 'Mouton', dit: 'Un mouton, deux moutons… Endort celui d’en face.', dorees: ['Il endort un deuxième adversaire.', 'Sa berceuse repose toute l’équipe.'] },
  loutre: { nom: 'Loutre', dit: 'Une vague éclabousse toute une colonne.', dorees: ['Une petite vague touche une autre colonne.', 'Sa vague rafraîchit ses voisins.'] },
  hibou: { nom: 'Hibou', dit: 'Hou ! Le plus costaud reste figé.', dorees: ['Un deuxième costaud reste figé.', 'Son cri réveille l’équipe, qui va plus vite.'] },
  girafe: { nom: 'Girafe', dit: 'Vise toujours ceux de derrière.', dorees: ['Ses feuilles touchent aussi un voisin.', 'Au départ, elle secoue un arbre sur ceux de derrière.'] },
  pingouin: { nom: 'Pingouin', dit: 'Glissade ! Ceux de devant sont ralentis.', dorees: ['Il ralentit aussi ceux de derrière.', 'Sa glissade le protège.'] },
  chat: { nom: 'Chat', dit: 'Retombe sur ses pattes : il se relève une fois.', dorees: ['Il se relève deux fois.', 'En se relevant, il étourdit ceux de devant.'] },
  ours: { nom: 'Ours', dit: 'Très solide. Son gros câlin étourdit.', dorees: ['Son câlin réchauffe toute l’équipe.', 'Il en serre deux dans ses bras.'] },
  flamant: { nom: 'Flamant', dit: 'Sa danse fait accélérer toute l’équipe.', dorees: ['Sa danse donne aussi de la force.', 'Sa danse dure plus longtemps.'] },
  vache: { nom: 'Vache', dit: 'Son lait redonne de l’énergie à toute l’équipe.', dorees: ['Son lait protège aussi des coups.', 'Son lait donne de la force au plus costaud.'] },
  panda: { nom: 'Panda roux', dit: 'À chaque sieste, il tape plus fort.', dorees: ['Ses voisins font la sieste avec lui et se reposent.', 'Il se réveille en sursaut et tape fort.'] },
  cerf: { nom: 'Cerf', dit: 'Ses grands bois abritent toute l’équipe.', dorees: ['Son abri redonne aussi de l’énergie.', 'Ses bois piquent ceux de devant.'] },
  elephant: { nom: 'Éléphant', dit: 'Coup de trompe : étourdit toute la ligne de devant.', dorees: ['Il étourdit aussi ceux de derrière.', 'Il arrose ses amis, qui reprennent des forces.'] },
};
/* ── La surprise de chaque table ── */
export const SURPRISES = {
  miettes: { nom: 'Miettes', dit: 'En pleine chamaillerie, tout le monde croque une miette et reprend de l’énergie.' },
  noisettes: { nom: 'Noisettes', dit: 'Des noisettes tombent sur la colonne du milieu.' },
  manege: { nom: 'Manège', dit: 'Les cartes tournent : ceux de devant passent derrière.' },
  confiture: { nom: 'Confiture', dit: 'Ça colle ! Une carte posée ne change plus de place.' },
  glace: { nom: 'Glace', dit: 'Sur les places gelées, on joue moins vite.' },
  cachette: { nom: 'Cachette', dit: 'Ses cartes restent cachées jusqu’au départ.' },
  dodo: { nom: 'Dodo', dit: 'Tout le monde commence endormi, sauf à la place du soleil.' },
  piment: { nom: 'Piment', dit: 'Au bout d’un moment, ça chauffe : les coups comptent double.' },
  filou: { nom: 'Mystère', dit: 'La surprise change à chaque manche.' },
};
/* ── Les joueurs à battre ── */
export const JOUEURS = {
  biscotte: { lieu: 'pre', nom: 'Biscotte', dit: 'On joue ? Je viens d’apprendre !' },
  cacahuete: { lieu: 'pre', nom: 'Cacahuète', dit: 'J’ai les joues pleines de cartes.' },
  nougat: { lieu: 'fete', nom: 'Nougat', dit: 'Une partie avant le manège ?' },
  tartine: { lieu: 'fete', nom: 'Tartine', dit: 'Attention, mes cartes collent un peu.' },
  flocon: { lieu: 'neige', nom: 'Flocon', dit: 'Reste calme. Moi, je le suis.' },
  reglisse: { lieu: 'neige', nom: 'Réglisse', dit: 'Mes cartes ? Je les ai trouvées.' },
  roupille: { lieu: 'nuit', nom: 'Roupille', dit: 'Réveille-moi quand j’ai gagné…' },
  paprika: { lieu: 'nuit', nom: 'Paprika', dit: 'Avec moi, ça va chauffer.' },
  filou: { lieu: 'nuit', nom: 'Maître Filou', dit: 'Personne ne m’a jamais battu.' },
};
