// « Fonce » : les défis, trois à la fois. Un défi réussi laisse la place au suivant ; tous les trois défis, un chapeau.
import { lire, ecrire } from './son.js';
const CLE = 'fonce:defis', NOMS = { marche: 'le marché', port: 'le port', vignes: 'les vignes', neige: 'le village sous la neige', fete: 'la fête de nuit' };
// genre : [paliers, texte, sur une seule course ?]
export const GENRES = {
  fruits: [[40, 80, 130, 200, 300, 450], n => `Attraper ${n} fruits en une course`, 1], loin: [[300, 600, 900, 1300, 1800, 2500], n => `Courir ${n} mètres d'un coup`, 1], dessus: [[10, 20, 35, 60, 90], n => `Sauter par-dessus ${n} obstacles`, 0], dessous: [[8, 16, 30, 50, 80], n => `Passer sous ${n} obstacles`, 0],
  rebond: [[2, 5, 9, 15, 25], n => `Rebondir sur ${n} toiles`, 0], toit: [[2, 5, 9, 15, 25], n => `Grimper sur ${n} toits`, 0], vol: [[1, 3, 6, 10], n => n > 1 ? `S'envoler ${n} fois` : `S'envoler sous le parapluie`, 0], ecrase: [[4, 10, 20, 40], n => `Tout écraser : ${n} obstacles`, 0],
  air: [[1, 3, 5, 8, 12], n => n > 1 ? `Jouer ${n} airs de fruits sans en rater un` : `Jouer un air de fruits sans en rater un`, 0], frole: [[3, 8, 15, 30], n => `Frôler ${n} obstacles`, 0], lieu: [[1, 2, 3, 4], (n, q) => `Atteindre ${NOMS[q]}`, 1],
};
const ORDRE = ['dessus', 'fruits', 'rebond', 'dessous', 'loin', 'air', 'toit', 'frole', 'vol', 'lieu', 'ecrase'], LISTE = ['fleurs', 'paille', 'pasteque', 'bonnet', 'lunettes', 'haut', 'cuisinier', 'couronne'], PAR = 3;
export function creerDefis() {
  let D; try { D = JSON.parse(lire(CLE)); if (!Array.isArray(D.l) || D.l.length !== 3 || D.l.some(d => !GENRES[d.k])) D = null; } catch { D = null; } D ||= { faits: 0, suite: 0, rang: {}, l: [] }; const sauver = () => ecrire(CLE, JSON.stringify(D));
  const neuf = () => { for (let i = 0; i < 40; i++) { const k = ORDRE[D.suite++ % ORDRE.length]; if (D.l.some(d => d?.k === k)) continue; const r = D.rang[k] || 0; D.rang[k] = r + 1; const p = GENRES[k][0], n = r < p.length ? p[r] : p.at(-1) * (r - p.length + 2), lieux = ['port', 'vignes', 'neige', 'fete', 'marche']; return { k, n: k === 'lieu' ? 1 : n, v: 0, q: k === 'lieu' ? lieux[r % 5] : undefined }; } };
  while (D.l.length < 3) D.l.push(neuf());
  return {
    get liste() { return D.l; }, get faits() { return D.faits; }, get chapeaux() { return LISTE.slice(0, Math.floor(D.faits / PAR)); }, get reste() { return Math.floor(D.faits / PAR) < LISTE.length ? PAR - D.faits % PAR : 0; }, get prochain() { return LISTE[Math.floor(D.faits / PAR)]; },
    texte: d => GENRES[d.k][1](d.n, d.q),
    debut() { for (const d of D.l) if (GENRES[d.k][2]) d.v = 0; },
    // avance un défi ; rend celui qui vient d'être réussi
    note(k, v = 1, q) { for (let i = 0; i < 3; i++) { const d = D.l[i]; if (d.k !== k || d.ok || (d.q && d.q !== q)) continue; d.v = GENRES[k][2] && k !== 'lieu' ? Math.max(d.v, v) : d.v + v; if (d.v >= d.n) { d.v = d.n; d.ok = true; D.faits++; sauver(); return { d, chapeau: D.faits % PAR === 0 && D.faits / PAR <= LISTE.length ? LISTE[D.faits / PAR - 1] : null }; } } return null; },
    fin() { for (let i = 0; i < 3; i++) if (D.l[i].ok) { D.l[i] = null; D.l[i] = neuf(); } sauver(); },
  };
}
