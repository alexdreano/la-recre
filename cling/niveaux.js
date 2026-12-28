// « Cling » : les 24 niveaux dessinés à la main, six par lieu. x va de -5,5 à 5,5 et y de 0 à 10.
// depart, but (fond de la tasse, « large » : demi-largeur), cloche ; stock : objets à poser ; peu : nombre d'objets pour l'étoile « malin »
// sols : montages enregistrés, rejoués par parcours.mjs. Le premier rapporte les trois étoiles.
const L = (k, x, y, a = 0, m = 1, o) => ({ k, x, y, a, m, ...o }), et = (x, y, w, a = 0) => L('etagere', x, y, a, 1, { w }), bl = (x, y, w, h, a = 0) => L('bloc', x, y, a, 1, { w, h });
export const LIEUX = [{ id: 'chambre', nom: 'La chambre' }, { id: 'cuisine', nom: 'La cuisine' }, { id: 'atelier', nom: "L'atelier" }, { id: 'jardin', nom: 'Le jardin' }];
export const NIVEAUX = [
  /* ── La chambre ── */
  { nom: 'Le pont', depart: [-4.2, 8.7], but: [4.1, .3], large: 1, cloche: [-.5, 7], stock: { rail: 1 }, peu: 1, fixes: [L('rail', -3.4, 7.1, -16), L('rail', 2.5, 5.2, -16)],
    sols: [[L('rail', -0.45, 6.15, -17)], [L('rail', -0.1, 5.4, -38)]] },
  { nom: 'Le virage', depart: [-3.6, 8.8], but: [3.4, .3], large: 1, cloche: [-.9, 3.1], stock: { coude: 1, rail: 1 }, peu: 1, fixes: [bl(-4.9, 1.2, .8, 2.4)],
    sols: [[L('coude', -2.9, 3, 27)], [L('rail', 3.5, 3.4, -23), L('coude', -2.95, 2.95, 27)]] },
  { nom: 'Zigzag', depart: [3.6, 8.8], but: [2.4, .3], large: .9, cloche: [-1.5, 5.4], stock: { rail: 3 }, peu: 2, fixes: [et(3.4, 4.6, 4.2)],
    sols: [[L('rail', 2.55, 7.6, 21), L('rail', -1.3, 4.35, -15)], [L('rail', 2.35, 7.55, 18), L('rail', 3.85, 3.35, 8), L('rail', -1, 3.8, -24)]] },
  { nom: 'Le gros livre', depart: [-4.4, 8.8], but: [.8, .3], large: .8, cloche: [1.2, 3.4], stock: { livre: 2, rail: 1 }, peu: 1, fixes: [L('coude', -3.8, 4.6), L('rail', -1.7, 3.75, -4)],
    sols: [[L('livre', 2.1, 3.7, 70)], [L('rail', 2.85, 2.9, 27), L('livre', -2.4, 1.2, -36), L('livre', -1.9, 7.05, 63)]] },
  { nom: 'Boum !', depart: [-4, 8.8], but: [3.6, .3], large: .9, cloche: [0, 5.4], stock: { tambour: 1, rail: 1 }, peu: 1, fixes: [bl(-.2, 2.2, .8, 4.4)],
    sols: [[L('tambour', -3.85, 2.75, -26)], [L('rail', -3.25, 3.4, -11), L('tambour', -4.45, 7.05, -39)]] },
  { nom: 'Le tourbillon', depart: [-4.4, 8.9], but: [2.4, .3], large: .55, cloche: [1.2, 6.8], stock: { entonnoir: 1, rail: 2 }, peu: 2, fixes: [L('rail', -3.2, 7.4, -18), et(3.8, 2.6, 1.6), bl(.7, 1.6, .7, 3.2)],
    sols: [[L('entonnoir', 2.65, 4.2), L('rail', -0.75, 6.15, -4)], [L('rail', -0.85, 5.8, 11)]] },
  /* ── La cuisine ── */
  { nom: 'Dans le tuyau', depart: [0, 8.8], but: [-3.8, .3], large: .7, cloche: [-1.2, 4.2], stock: { tube: 2, rail: 1 }, peu: 2, fixes: [bl(-1.6, 6.2, 2.6, .6), et(2.6, 3, 2.4)],
    sols: [[L('tube', 1, 5.65, 57), L('tube', -1.15, 2.15, 22)], [L('rail', 0.8, 4.5, 41)]] },
  { nom: 'À la cuillère', depart: [-3.6, 8.8], but: [2.4, 4.2], large: .9, cloche: [1.1, 7.1], stock: { cuillere: 1, rail: 1 }, peu: 1, fixes: [et(2.4, 4.1, 2.6)],
    sols: [[L('cuillere', -3.05, 1.3, 23)], [L('rail', -0.25, 6, 3), L('cuillere', -3.5, 6.75, -35, -1)]] },
  { nom: 'Tout doux', depart: [-4.2, 9], but: [1.9, .3], large: .7, cloche: [-2.4, 2.6], stock: { coussin: 1, rail: 2 }, peu: 2, fixes: [bl(3.6, 1.6, 1, 3.2)],
    sols: [[L('coussin', -3.9, 3.55, -27), L('rail', -1.05, 1.75, -12)], [L('rail', -4.5, 6.4, -61), L('rail', -1, 1.6, -8)]] },
  { nom: 'La balance', depart: [1.5, 8.8], but: [-3.6, .3], large: .8, cloche: [-1.6, 4.4], stock: { bascule: 1, rail: 1 }, peu: 1, fixes: [bl(3.8, 2, 1, 4)],
    sols: [[L('bascule', 1.6, 7.65)], [L('bascule', -3.5, 9.4), L('rail', 0.6, 4.7, 19)]] },
  { nom: 'Le grand saut', depart: [-4.6, 9], but: [4, .3], large: .9, cloche: [1.4, 5.6], stock: { tremplin: 1, rail: 2 }, peu: 2, fixes: [bl(.6, 1.6, 2.6, 3.2)],
    sols: [[L('rail', -3.55, 5.75, -32), L('tremplin', -0.05, 4, 9)], [L('rail', -0.85, 4.75, -2), L('rail', -3.35, 7.2, -18)]] },
  { nom: 'La soupe', depart: [4.4, 9], but: [-2.2, 5.2], large: .55, cloche: [.6, 7.4], stock: { cuillere: 1, entonnoir: 1, rail: 2 }, peu: 3, fixes: [et(-2.2, 5.1, 2)],
    sols: [[L('rail', 3.65, 5.7, 7), L('cuillere', 0, 5.05, 4, -1), L('entonnoir', -3.6, 8.3)], [L('cuillere', 0.6, 6.25, -5), L('entonnoir', 0.2, 4.2), L('rail', 3.4, 8.05, 18)]] },
  /* ── L'atelier ── */
  { nom: "L'aimant", bille: 'acier', depart: [-1, 8.9], but: [3.2, .3], large: .9, cloche: [.6, 3.6], stock: { aimant: 1, rail: 1 }, peu: 1, fixes: [bl(-1, 1.2, 1.4, 2.4)],
    sols: [[L('aimant', 0.2, 5.75, 111)], [L('rail', -1.25, 4.95, -34)]] },
  { nom: 'Ça monte', depart: [-3.6, 8.8], but: [3.5, 3.9], large: .9, cloche: [.6, 5.6], stock: { tapis: 2, rail: 1 }, peu: 2, fixes: [et(3.5, 3.8, 2.4)],
    sols: [[L('tapis', -2.75, 4.75, 15), L('tapis', 0.8, 4.55, 26)], [L('tapis', -3.1, 7.7, 18), L('tapis', 0.7, 4.85, 9)]] },
  { nom: 'Les dominos', depart: [-4.4, 8.8], but: [3.4, .3], large: .9, cloche: [2.6, 3.6], stock: { dominos: 1, coude: 1, rail: 1 }, peu: 2, attente: [[.95, 4.88]], fixes: [et(1.25, 4.51, 1.2)],
    sols: [[L('coude', -3.8, 6.05, 17), L('dominos', -1.4, 4.6)], [L('dominos', -1.2, 4.1), L('rail', -3.45, 6.3, -18)]] },
  { nom: 'Le moulin', depart: [0, 9], but: [-4, .3], large: .8, cloche: [-2.2, 3.4], stock: { moulin: 1, rail: 2 }, peu: 2, fixes: [bl(0, 2, 1, 4)],
    sols: [[L('moulin', 0.15, 6.45), L('rail', -2.05, 2.35, 35)], [L('moulin', 2.1, 3.6, 41), L('rail', 2, 5.5, 29), L('rail', 1.15, 5.2, 34)]] },
  { nom: 'Porte fermée', depart: [-4.4, 8.9], but: [3, .3], large: .9, cloche: [2.1, 2], stock: { rail: 3, coude: 1 }, peu: 2, fixes: [L('bouton', -1.2, 5.6), L('porte', 1.2, 1.9, 0, 1, { h: 2.2 }), bl(1.2, 5.2, .6, 4.2)],
    sols: [[L('rail', -4.05, 7.75, -14), L('rail', -0.45, 2.8, -38)], [L('coude', -3.7, 5.5, 37), L('rail', -0.6, 2.95, -39), L('rail', 2, 8.05, 11)]] },
  { nom: 'Grand chantier', bille: 'acier', depart: [4.4, 9], but: [-4.2, 5], large: .7, cloche: [0, 6.6], stock: { tapis: 1, aimant: 1, rail: 2, coude: 1 }, peu: 3, fixes: [et(-4.2, 4.9, 1.9)],
    sols: [[L('coude', 1.25, 4.8, 48, -1), L('tapis', -1.3, 6.35, -24, -1), L('rail', 3.1, 8.05, 15)]] },
  /* ── Le jardin ── */
  { nom: 'Boing', depart: [-3.8, 8.8], but: [3.6, 5.2], large: .9, cloche: [-.4, 7.4], stock: { ressort: 2, rail: 1 }, peu: 1, fixes: [et(3.6, 5.1, 2.4)],
    sols: [[L('ressort', -4.25, 5.9, -33)], [L('ressort', 0.7, 4.65, -17), L('ressort', -4.15, 5.6, -30)]] },
  { nom: 'Coup de vent', bille: 'bois', depart: [-3, 8.8], but: [3.8, .3], large: .8, cloche: [0, 4], stock: { ventilo: 1, rail: 1 }, peu: 1, fixes: [bl(1.2, 1.2, .8, 2.4)],
    sols: [[L('ventilo', -3.25, 4.85, -5)], [L('ventilo', 4.25, 2.65, -92), L('rail', -2.6, 6.15, -17)]] },
  { nom: "L'ascenseur", bille: 'bois', depart: [-4, 8.8], but: [3.4, 6.4], large: .8, cloche: [.2, 6.4], stock: { ventilo: 2, rail: 2 }, peu: 3, fixes: [et(3.4, 6.3, 2.2)],
    sols: [[L('rail', -2.7, 4.3, -10), L('ventilo', 0.2, 3.6, 102), L('ventilo', -2.4, 6.15, 3)], [L('rail', -0.95, 1.7, 4), L('ventilo', -3.65, 5.1, 62)]] },
  { nom: 'Chacun son tour', n: 2, depart: [0, 9], but: [0, .3], large: .9, cloche: [2.2, 4.8], stock: { aiguillage: 1, rail: 4 }, peu: 3, fixes: [bl(0, 4.6, 1.4, 1)],
    sols: [[L('aiguillage', 0, 7), L('rail', 2, 2.4, 25), L('rail', -2, 2.4, -25)], [L('rail', 3.25, 4.55, 24), L('rail', -2.7, 4.1, 13), L('rail', -1.3, 6, -33)]] },
  { nom: 'Tout en haut', n: 2, depart: [-4.6, 9], but: [4.2, 6.6], large: .9, cloche: [.8, 8.6], stock: { ressort: 1, tapis: 1, tremplin: 1, rail: 2 }, peu: 2, fixes: [et(4.2, 6.5, 2.3)],
    sols: [[L('rail', -3.45, 7.3, -18), L('ressort', -0.85, 5.6, -7)], [L('tremplin', 0.5, 1.7, 6), L('ressort', -4.55, 7.9, -47)]] },
  { nom: 'La grande boucle', n: 3, faut: 2, depart: [-4.6, 9.1], but: [-3.8, .3], large: .9, cloche: [4, 6], stock: { rail: 3, coude: 2, tambour: 1, entonnoir: 1, ventilo: 1 }, peu: 5, fixes: [et(-2.4, 5, 4.6), bl(-1.6, 1.2, .6, 2.4)],
    sols: [[L('rail', -3.55, 7.7, -6), L('rail', -0.35, 6.95, -12), L('coude', 3.85, 5.55, -6, -1), L('rail', 1.2, 3.8, 8)], [L('coude', -1.15, 7.35, 43, -1), L('ventilo', 3.45, 1.6, -43, -1), L('rail', -3.55, 8.35, -4), L('rail', 3.05, 3.25, 17)]] },
];
NIVEAUX.forEach((N, i) => { N.lieu = LIEUX[i / 6 | 0].id; N.i = i; });
