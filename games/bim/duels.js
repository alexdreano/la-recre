// Les onze duels, dans l'ordre du moteur : nom, consigne, nombre de boutons et ce qu'ils font, lieu.
export const DUELS = {
  tambour: { nom: 'Le tambour', dit: 'Fais tomber l’autre !', b: 1, bt: ['Foncer'], lieu: 'fete' },
  corde: { nom: 'La corde', dit: 'Tire quand le cercle se ferme !', b: 1, bt: ['Tirer'], lieu: 'pre' },
  canards: { nom: 'Les canards', dit: 'Attrape-les, pas les crabes !', b: 1, bt: ['Pêcher'], lieu: 'pre' },
  oreillers: { nom: 'Les oreillers', dit: 'Frappe et protège-toi !', b: 2, bt: ['Parer', 'Frapper'], lieu: 'nuit' },
  sacs: { nom: 'Les sacs', dit: 'Rebondis dès que tu touches le sol !', b: 1, bt: ['Sauter'], lieu: 'pre' },
  chaise: { nom: 'La chaise', dit: 'Quand la musique s’arrête, assis !', b: 1, bt: ['S’asseoir'], lieu: 'fete' },
  lucioles: { nom: 'Les lucioles', dit: 'Attrape la lumière !', b: 2, bt: ['↶', '↷'], lieu: 'nuit' },
  tarte: { nom: 'La tarte', dit: 'Renvoie-la au bon moment !', b: 1, bt: ['Renvoyer'], lieu: 'fete' },
  luge: { nom: 'La luge', dit: 'Le premier en bas !', b: 2, bt: ['←', '→'], lieu: 'neige' },
  ballon: { nom: 'Le ballon', dit: 'Le plus gros… sans éclater !', b: 1, bt: ['Souffler'], lieu: 'fete' },
  neige: { nom: 'Le hibou', dit: 'Avance… mais pas quand il regarde !', b: 1, bt: ['Avancer'], lieu: 'neige' },
};
