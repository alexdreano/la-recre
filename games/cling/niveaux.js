// « Cling » : les 24 niveaux dessinés à la main, six par lieu. x va de -5,5 à 5,5 et y de 0 à 10.
// depart, but (fond de la tasse, « large » : demi-largeur), cloche ; stock : objets à poser ; peu : nombre d'objets pour l'étoile « malin »
// La première bille dans la tasse termine le niveau. De niveau en niveau il y a un peu plus d'objets à poser : un seul au début, six au plus.
// sols : montages enregistrés, rejoués par parcours.mjs. Le premier rapporte les trois étoiles.
const L = (k, x, y, a = 0, m = 1, o) => ({ k, x, y, a, m, ...o }), et = (x, y, w, a = 0) => L('etagere', x, y, a, 1, { w }), bl = (x, y, w, h, a = 0) => L('bloc', x, y, a, 1, { w, h });
export const LIEUX = [{ id: 'chambre', nom: 'La chambre' }, { id: 'cuisine', nom: 'La cuisine' }, { id: 'atelier', nom: "L'atelier" }, { id: 'jardin', nom: 'Le jardin' }];
export const NIVEAUX = [
  /* ── La chambre : un objet, une idée ── */
  { nom: 'Le pont', depart: [-4.2, 8.7], but: [4.1, 0.3], large: 1, cloche: [-0.5, 7], stock: { rail: 1 }, peu: 1, fixes: [L('rail', -3.4, 7.1, -16), L('rail', 2.5, 5.2, -16)],
    sols: [[L('rail', -0.45, 6.15, -17)], [L('rail', -0.1, 5.4, -38)]] },
  { nom: 'Le virage', depart: [-3.6, 8.8], but: [3.4, 0.3], large: 1, cloche: [-0.9, 3.1], stock: { coude: 1 }, peu: 1, fixes: [bl(-4.9, 1.2, 0.8, 2.4)],
    sols: [[L('coude', -2.9, 3, 27)], [L('coude', -3.1, 6.6, 8)]] },
  { nom: 'Le gros livre', depart: [-4.4, 8.8], but: [0.8, 0.3], large: 0.8, cloche: [1.2, 3.4], stock: { livre: 1 }, peu: 1, fixes: [L('coude', -3.8, 4.6), L('rail', -1.7, 3.75, -4)],
    sols: [[L('livre', 2.1, 3.7, 70)], [L('livre', 2.65, 2.3, -36)]] },
  { nom: 'Boum !', depart: [-4, 8.8], but: [3.6, 0.3], large: 0.9, cloche: [0, 5.4], stock: { tambour: 1 }, peu: 1, fixes: [bl(-0.2, 2.2, 0.8, 4.4)],
    sols: [[L('tambour', -3.85, 2.75, -26)], [L('tambour', -4.1, 6.55, -43)]] },
  { nom: 'Boing', depart: [-3.8, 8.8], but: [3.6, 5.2], large: 0.9, cloche: [-0.4, 7.4], stock: { ressort: 1 }, peu: 1, fixes: [et(3.6, 5.1, 2.4)],
    sols: [[L('ressort', -4.25, 5.9, -33)], [L('ressort', -4, 5.1, -25)]] },
  { nom: 'La balance', depart: [1.5, 8.8], but: [-3.6, 0.3], large: 0.8, cloche: [-1.6, 4.4], stock: { bascule: 1, rail: 1 }, peu: 1, fixes: [bl(3.8, 2, 1, 4)],
    sols: [[L('bascule', 1.6, 7.65)], [L('bascule', -3.5, 9.4), L('rail', 0.6, 4.7, 19)]] },
  /* ── La cuisine : deux objets ── */
  { nom: 'À la cuillère', depart: [-3.6, 8.8], but: [2.4, 4.2], large: 0.9, cloche: [1.1, 7.1], stock: { cuillere: 1, rail: 1 }, peu: 1, fixes: [et(2.4, 4.1, 2.6)],
    sols: [[L('cuillere', -3.05, 1.3, 23)], [L('rail', -0.25, 6, 3), L('cuillere', -3.5, 6.75, -35, -1)]] },
  { nom: "L'aimant", bille: 'acier', depart: [-1, 8.9], but: [3.2, 0.3], large: 0.9, cloche: [0.6, 3.6], stock: { aimant: 1, rail: 1 }, peu: 1, fixes: [bl(-1, 1.2, 1.4, 2.4)],
    sols: [[L('aimant', 0.2, 5.75, 111)], [L('rail', -1.25, 4.95, -34)]] },
  { nom: 'Coup de vent', bille: 'bois', depart: [-3, 8.8], but: [3.8, 0.3], large: 0.8, cloche: [0, 4], stock: { ventilo: 1, rail: 1 }, peu: 1, fixes: [bl(1.2, 1.2, 0.8, 2.4)],
    sols: [[L('ventilo', -3.25, 4.85, -5)], [L('ventilo', 4.25, 2.65, -92), L('rail', -2.6, 6.15, -17)]] },
  { nom: 'Zigzag', depart: [3.6, 8.8], but: [2.4, 0.3], large: 0.9, cloche: [-1.5, 5.4], stock: { rail: 2 }, peu: 2, fixes: [et(3.4, 4.6, 4.2)],
    sols: [[L('rail', 2.55, 7.6, 21), L('rail', -1.3, 4.35, -15)], [L('rail', 3.4, 8.1, 7), L('rail', 0.3, 3.6, -9)]] },
  { nom: 'Tout doux', depart: [-4.2, 9], but: [1.9, 0.3], large: 0.7, cloche: [-2.4, 2.6], stock: { coussin: 1, rail: 1 }, peu: 2, fixes: [bl(3.6, 1.6, 1, 3.2)],
    sols: [[L('coussin', -3.9, 3.55, -27), L('rail', -1.05, 1.75, -12)], [L('rail', -3.2, 7.7, -16)]] },
  { nom: 'Le tourbillon', depart: [-4.4, 8.9], but: [2.4, 0.3], large: 0.55, cloche: [1.2, 6.8], stock: { entonnoir: 1, rail: 1 }, peu: 2, fixes: [L('rail', -3.2, 7.4, -18), et(3.8, 2.6, 1.6), bl(0.7, 1.6, 0.7, 3.2)],
    sols: [[L('entonnoir', 2.65, 4.2), L('rail', -0.75, 6.15, -4)], [L('rail', -0.85, 5.8, 11)]] },
  /* ── L'atelier : trois ou quatre ── */
  { nom: 'Le moulin', depart: [0, 9], but: [-4, 0.3], large: 0.8, cloche: [-2.2, 3.4], stock: { moulin: 1, rail: 2 }, peu: 2, fixes: [bl(0, 2, 1, 4)],
    sols: [[L('moulin', 0.15, 6.45), L('rail', -2.05, 2.35, 35)], [L('moulin', 2.1, 3.6, 41), L('rail', 2, 5.5, 29), L('rail', 1.15, 5.2, 34)]] },
  { nom: 'Ça monte', depart: [-3.6, 8.8], but: [3.5, 3.9], large: 0.9, cloche: [0.6, 5.6], stock: { tapis: 2, rail: 1 }, peu: 2, fixes: [et(3.5, 3.8, 2.4)],
    sols: [[L('tapis', -2.75, 4.75, 15), L('tapis', 0.8, 4.55, 26)], [L('tapis', -3.1, 7.7, 18), L('tapis', 0.7, 4.85, 9)]] },
  { nom: 'Les dominos', depart: [-4.4, 8.8], but: [3.4, 0.3], large: 0.9, cloche: [2.6, 3.6], stock: { dominos: 1, coude: 1, rail: 1 }, peu: 2, attente: [[0.95,4.88]], fixes: [et(1.25, 4.51, 1.2)],
    sols: [[L('coude', -3.8, 6.05, 17), L('dominos', -1.4, 4.6)], [L('dominos', -1.2, 4.1), L('rail', -3.45, 6.3, -18)]] },
  { nom: 'Porte fermée', depart: [-4.4, 8.9], but: [3, 0.3], large: 0.9, cloche: [2.1, 2], stock: { rail: 2, coude: 1 }, peu: 2, fixes: [L('bouton', -1.2, 5.6), L('porte', 1.2, 1.9, 0, 1, { h: 2.2 }), bl(1.2, 5.2, 0.6, 4.2)],
    sols: [[L('rail', -4.05, 7.75, -14), L('rail', -0.45, 2.8, -38)], [L('coude', -3.7, 5.5, 37), L('rail', -0.6, 2.95, -39), L('rail', 2, 8.05, 11)]] },
  { nom: 'Haute voltige', depart: [4.4, 9], but: [-2.2, 5.2], large: 0.55, cloche: [0.6, 7.4], stock: { cuillere: 1, entonnoir: 1, rail: 2 }, peu: 3, fixes: [et(-2.2, 5.1, 2)],
    sols: [[L('rail', 3.65, 5.7, 7), L('cuillere', 0, 5.05, 4, -1), L('entonnoir', -3.6, 8.3)], [L('cuillere', 0.6, 6.25, -5), L('entonnoir', 0.2, 4.2), L('rail', 3.4, 8.05, 18)]] },
  { nom: 'Grand chantier', bille: 'acier', depart: [4.4, 9], but: [-4.2, 5], large: 0.7, cloche: [0, 6.6], stock: { tapis: 1, aimant: 1, rail: 1, coude: 1 }, peu: 3, fixes: [et(-4.2, 4.9, 1.9)],
    sols: [[L('coude', 1.25, 4.8, 48, -1), L('tapis', -1.3, 6.35, -24, -1), L('rail', 3.1, 8.05, 15)]] },
  /* ── Le jardin : de quatre à six ── */
  { nom: 'Le serpent', depart: [-4.4, 9.1], but: [0.2, 0.3], large: 0.9, cloche: [4, 3.8], stock: { rail: 2, coude: 1, livre: 1 }, peu: 3, fixes: [et(-1.4, 6.3, 8.2), et(1.4, 3.3, 8.2)],
    sols: [[L('rail', -4, 7.6, -37), L('rail', -2.9, 2.5, -5)], [L('rail', -3.35, 7.15, -30), L('livre', -4.3, 1.9, 18), L('rail', -2.25, 2.15, -25)]] },
  { nom: 'La cascade', depart: [0, 9.2], but: [0, 0.3], large: 0.9, cloche: [-3.5, 5.1], stock: { rail: 2, coude: 2, tube: 1 }, peu: 4, fixes: [et(0, 7, 7), et(-3.2, 4.6, 4.6), et(3.2, 4.6, 4.6), et(0, 2.4, 7)],
    sols: [[L('tube', 0.75, 6.3, 2), L('coude', -0.3, 8.05, -9, -1), L('rail', 3.35, 1.45, 7), L('rail', 2.8, 1.5, 9)], [L('tube', -0.15, 6.45), L('rail', -0.75, 7.95, 16), L('coude', 3.45, 1.95, -18, -1), L('coude', 4.9, 1.55, -41), L('rail', 2.5, 1.2, -9)]] },
  { nom: 'Demi-tour', depart: [-4.4, 9.1], but: [-4.2, 3.2], large: 0.9, cloche: [3.1, 7.1], stock: { rail: 2, coude: 1, ressort: 1, ventilo: 1 }, peu: 4, fixes: [et(-1.4, 6.5, 8.2), et(-4.2, 3.1, 2.2), bl(1.2, 1.2, 0.7, 2.4), bl(0, 6.74, 0.3, 0.3)],
    sols: [[L('rail', -3.2, 8.4, -5), L('rail', -0.1, 7.7, -15), L('ventilo', 3.95, 1.65, 108), L('ressort', -0.2, 2.05, 14)], [L('coude', -3.65, 7.8, 14), L('rail', -1.6, 6.9, -4), L('rail', 4.35, 3.7, 58), L('ressort', 2.5, 1.65, 8), L('ventilo', -2.25, 4.05, 108)]] },
  { nom: 'Le grand saut', depart: [4.4, 9.1], but: [4.1, 4.4], large: 0.9, cloche: [-1.4, 3.9], stock: { rail: 2, coude: 1, tremplin: 1, ressort: 1 }, peu: 5, fixes: [et(1.4, 6.9, 8.2), et(-2.6, 3.4, 5.8), et(4.1, 4.3, 2.2), bl(-0.5, 7.14, 0.3, 0.3), bl(-2.6, 3.64, 0.3, 0.3)],
    sols: [[L('tremplin', 3.6, 7.6, 26), L('rail', 1.35, 7.2, -7), L('coude', -4.15, 6.85, -23), L('ressort', 1.15, 2.65, -26), L('rail', 3.2, 3.15, 30)], [L('tremplin', 4.1, 8.1, 32), L('rail', 1.25, 7.25, -2), L('rail', -4, 2.75, -7), L('coude', -3.2, 5.95, -7), L('ressort', 1.65, 2.9)]] },
  { nom: 'Par-dessus le mur', depart: [-4.4, 9.1], but: [2.6, 0.3], large: 0.9, cloche: [1.2, 4.8], stock: { rail: 2, coude: 1, ressort: 1, tambour: 1 }, peu: 5, fixes: [et(-1.4, 6.6, 8.2), et(2.2, 3.8, 6.6), bl(-0.6, 1.1, 0.7, 2.2), bl(0.5, 6.84, 0.3, 0.3), bl(3, 4.04, 0.3, 0.3)],
    sols: [[L('ressort', -4.7, 8, -45), L('tambour', 4.05, 4.5, -9), L('rail', 3.85, 5.15, -3), L('coude', -1.4, 3.65, 6), L('rail', -0.15, 2.4, -1)], [L('ressort', -3.2, 8.95, -3), L('coude', -3.6, 7.85, 31), L('rail', -0.6, 7.05, 6), L('rail', 3.5, 6.1, 61), L('tambour', -3, 1.9, -36)]] },
  { nom: 'La grande boucle', depart: [-4.6, 9.2], but: [1.2, 0.3], large: 0.9, cloche: [0.1, 3], stock: { rail: 2, coude: 2, livre: 1, tapis: 1 }, peu: 6, fixes: [et(-1.4, 7.5, 8.2), et(1.4, 5, 8.2), et(-1.4, 2.5, 8.2), bl(-0.5, 7.74, 0.3, 0.3), bl(0.5, 5.24, 0.3, 0.3), bl(-0.5, 2.74, 0.3, 0.3)],
    sols: [[L('rail', -4.05, 8.35, -11), L('rail', -1.65, 7.8, 5), L('tapis', 2.85, 6.4, 10, -1), L('livre', -4.05, 2.8, -1), L('coude', -2.6, 4.45, 20), L('coude', 3.3, 1.95, -14, -1)], [L('tapis', -3.5, 8.45, 13), L('rail', -2.15, 7.7, -4), L('livre', 3.7, 6.15, 3), L('rail', 2.9, 6.65, 26), L('coude', -2.8, 4.7, -5), L('coude', 3.15, 2.4, 8, -1)]] },
];
NIVEAUX.forEach((N, i) => { N.lieu = LIEUX[i / 6 | 0].id; N.i = i; });
