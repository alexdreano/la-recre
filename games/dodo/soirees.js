// « Dodo » : ce qui se passe chaque soir, sans aucun affichage. Quels bébés, quelle chambre, quelles envies, dans quel ordre, et quelles surprises.
export const BEBES = { ours: { envie: 'repas' }, elephant: { envie: 'bain', lisse: true }, herisson: { envie: 'bobo' }, poulpe: { envie: 'bain', lisse: true }, girafe: { envie: 'pyjama' }, chauve: { envie: 'histoire' }, dragon: { envie: 'histoire', lisse: true }, lapin: { envie: 'doudou' }, agneau: { envie: 'brosse' }, tigre: { envie: 'dents' } };
const OUTILS = ['trompette', 'cactus', 'casserole'], DOUDOUS = ['etoile', 'carotte', 'nuage', 'baleine', 'chaussette', 'champignon', 'lune', 'radis'];
export const hasard = g => { let a = (g * 2654435761) >>> 0 || 7; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

// n : numéro du soir (1, 2, 3…) ; vus : combien de fois chaque bébé s'est déjà endormi ; derniers : ceux des soirs d'avant
export function creerSoiree(n, graine = Math.random() * 1e9, vus = {}, derniers = []) {
  const r = hasard(graine), pr = L => L[r() * L.length | 0], mele = L => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; };
  const nb = n < 4 ? 1 : n === 4 ? 2 : n < 8 ? (r() < .5 ? 2 : 1) : n === 8 ? 3 : pr([1, 2, 2, 3]);
  // d'abord ceux qu'on ne connaît pas encore, jamais ceux de la veille
  const noms = mele(Object.keys(BEBES)).filter(k => !derniers.includes(k)).sort((a, b) => Math.min(1, vus[a] || 0) - Math.min(1, vus[b] || 0)); if (n === 1) noms.sort((a, b) => (['ours', 'tigre', 'lapin', 'agneau', 'elephant'].includes(b) ? 1 : 0) - (['ours', 'tigre', 'lapin', 'agneau', 'elephant'].includes(a) ? 1 : 0));
  const dou = mele(DOUDOUS), pyj = mele([...Array(10).keys()]), bebes = noms.slice(0, nb).map((nom, i) => ({ nom, doudou: dou[i], pyjama: pyj[i] })), malice = Math.min(1, Math.max(0, (n - 2) / 10));
  const avant = bebes.map(() => []), apres = bebes.map(() => ['seche']), P = [], choix = nb === 1 ? (n === 1 ? 1 : n === 2 ? 2 : 4) : nb === 2 ? 2 : 1;
  bebes.forEach((b, i) => {
    const B = BEBES[b.nom], pool = mele(['repas', 'dents', 'bobo', ...(B.lisse ? [] : ['brosse'])]); let L = pool.slice(0, choix); if (n === 1) L = ['repas']; if (pool.includes(B.envie) && !L.includes(B.envie) && n > 1) L[0] = B.envie; if (L.includes('dents') && L.includes('repas')) L.sort((x, y) => (x === 'repas' ? 0 : x === 'dents' ? 2 : 1) - (y === 'repas' ? 0 : y === 'dents' ? 2 : 1));
    for (const e of L) { const tot = e === 'bobo' || (e === 'repas' && n > 1 && r() < .6) || (e === B.envie && e !== 'brosse' && e !== 'dents'); const q = e === 'repas' ? (r() < (n === 1 ? 0 : .55) ? ['puree', 'serviette'] : ['biberon']) : e === 'bobo' ? ['pansement', 'bisou'] : [e]; (tot && n > 1 ? avant : apres)[i].push(...q); } apres[i].push('pyjama', 'boutons');
  });
  const bain = [{ lieu: 'bain', files: bebes.map(() => ['savon', 'rince']), evasion: bebes.map(b => n > 2 && (b.nom === 'lapin' || r() < .2 + malice * .4)) }], soinA = avant.some(L => L.length) ? [{ lieu: 'soin', files: avant }] : [];
  P.push(...(BEBES[bebes[0].nom].envie === 'bain' ? [...bain, ...soinA] : [...soinA, ...bain]), { lieu: 'soin', files: apres });
  if (n > 2 && (bebes.some(b => b.nom === 'lapin') || n === 3 || r() < .5)) P.push({ lieu: 'soin', files: bebes.map(() => ['doudou']), commun: 'doudou' });
  if (n === 3 || (n > 3 && (bebes.some(b => BEBES[b.nom].envie === 'histoire') || r() < .45))) P.push({ lieu: 'soin', commun: 'histoire' });
  const lit = (commun, files) => P.push({ lieu: 'lit', commun, files }), un = k => { const i = r() * nb | 0; return bebes.map((_, j) => j === i ? [k] : []); };
  lit('couette'); if (n > 2 && r() < .35 + malice * .4) lit(null, un('ombre')); lit('lampes'); if (n > 1 && r() < .3 + malice * .5) lit(null, un('soif')); if (n > 3 && r() < malice) lit('rallume'); if (n > 1) lit('berce'); lit(null, bebes.map(() => ['caresse']));
  return { n, nb, malice, ambiance: (n - 1) % 4, bebes, phases: P, histoire: r() * 4 | 0, leurres: mele(OUTILS), graine, patience: 15 - 6 * malice };
}
export const total = s => s.phases.reduce((a, p) => a + (p.files ? p.files.reduce((x, L) => x + L.length, 0) : 1), 0);
