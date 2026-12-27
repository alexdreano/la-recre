// Les objets que la grue apporte. « formes » : ce qui touche vraiment, en morceaux convexes, depuis le milieu du pied (mêmes mesures que le dessin dans objets.js).
// « des » : nombre d'objets déjà posés avant qu'il puisse arriver ; « densite » et « bas » règlent son poids et son lest.
const b = (x0, y0, x1, y1, c = 0, d = c) => c || d ? [[x0 + d, y0], [x1 - d, y0], [x1, y0 + d], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + d]].filter((p, i, t) => { const q = t[(i + 1) % t.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; }) : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

export const OBJETS = {
  canape: { nom: 'le canapé', des: 0, h: 1.25, formes: [b(-1.38, 0, -1.08, .24), b(1.08, 0, 1.38, .24), b(-1.5, .2, 1.5, 1.25, .1)] },
  piano: { nom: 'le piano', des: 1, h: 1.75, densite: 1.1, formes: [b(-1.12, 0, 1.12, 1.66), b(-1.2, 1.6, 1.2, 1.75)] },
  vache: { nom: 'la vache', des: 1, h: 1.7, formes: [b(-.98, 0, -.56, .8), b(.42, 0, .84, .8), b(-1.12, .68, 1, 1.7, .16), b(.94, .98, 1.62, 1.66, .12)] },
  gateau: { nom: 'le gâteau', des: 3, h: 1.62, bas: .2, formes: [b(-1.12, 0, 1.12, .66), b(-.8, .6, .8, 1.16), b(-.52, 1.1, .52, 1.62)] },
  baignoire: { nom: 'la baignoire', des: 2, h: 1.2, formes: [b(-.92, 0, -.58, .3), b(.58, 0, .92, .3), [[-1, .22], [1, .22], [1.36, 1.02], [1.4, 1.2], [-1.4, 1.2], [-1.36, 1.02]]] },
  frigo: { nom: 'le frigo', des: 5, h: 2.2, bas: .15, formes: [b(-.66, 0, .66, 2.2, .1, .04)] },
  laveuse: { nom: 'la machine à laver', des: 0, h: 1.5, formes: [b(-.78, 0, .78, 1.5, .05)] },
  elephant: { nom: "l'éléphant", des: 5, h: 2.05, densite: .85, formes: [b(-1.12, 0, -.56, .9), b(.26, 0, .82, .9), b(-1.28, .74, 1, 2.05, .24), b(.8, .92, 1.62, 2, .2), b(1.5, .3, 1.78, 1.3, .05)] },
  voiture: { nom: 'la voiture', des: 4, h: 1.52, bas: .2, formes: [b(-1.24, 0, -.56, .68, .2), b(.56, 0, 1.24, .68, .2), b(-1.46, .28, 1.46, .92, .1), [[-1, .9], [.86, .9], [.6, 1.52], [-.72, 1.52]]] },
  tortue: { nom: 'la tortue', des: 4, h: 1.1, bas: .2, formes: [b(-.84, 0, -.42, .4), b(.42, 0, .84, .4), [[-1.06, .3], [1.06, .3], [1.06, .5], [.86, .84], [.52, 1.1], [-.52, 1.1], [-.86, .84], [-1.06, .5]], b(1, .4, 1.56, .94, .14)] },
  lit: { nom: 'le lit', des: 3, h: 1.1, formes: [b(-1.52, 0, -1.3, 1.1), b(1.3, 0, 1.52, 1.1), b(-1.32, .24, 1.32, .76)] },
  hamburger: { nom: 'le hamburger', des: 2, h: 1.36, bas: .1, formes: [[[-.92, 0], [.92, 0], [1.04, .16], [1.06, .72], [.92, 1.06], [.54, 1.36], [-.54, 1.36], [-.92, 1.06], [-1.06, .72], [-1.04, .16]]] },
  theiere: { nom: 'la théière', des: 6, h: 1.42, bas: .15, formes: [[[-.6, 0], [.6, 0], [.94, .34], [.98, .68], [.78, 1.04], [.48, 1.24], [-.48, 1.24], [-.78, 1.04], [-.98, .68], [-.94, .34]], b(-.42, 1.2, .42, 1.42), [[.86, .36], [1.52, 1.02], [1.36, 1.18], [.86, .8]], b(-1.4, .34, -.9, .98, .1)] },
  livres: { nom: 'les livres', des: 0, h: 1.04, densite: 1.1, formes: [b(-1.1, 0, 1.1, .3), b(-.94, .3, 1.02, .54), b(-1.04, .54, .84, .82), b(-.84, .82, .9, 1.04)] },
  tele: { nom: 'la télé', des: 2, h: 1.5, formes: [b(-.76, 0, -.52, .3), b(.52, 0, .76, .3), b(-1, .24, 1, 1.5, .1)] },
  tambour: { nom: 'le tambour', des: 1, h: 1.06, formes: [b(-.92, 0, .92, 1.06)] },
  fromage: { nom: 'le fromage', des: 0, h: .84, densite: 1.1, formes: [b(-1.12, 0, 1.12, .84, .08)] },
  mouton: { nom: 'le mouton', des: 3, h: 1.44, formes: [b(-.66, 0, -.34, .56), b(.26, 0, .58, .56), b(-.98, .42, .9, 1.44, .22), b(.74, .74, 1.34, 1.34, .14)] },
};
export const NOMS = Object.keys(OBJETS);
// l'estrade du départ, et le plancher apporté par des ballons à chaque nouveau décor
export const SOCLE = { l: 2.6, h: .6 }, PALIER = { l: 2.7, h: .36 }, SEUILS = [10, 22, 36];
export const boite = b;
