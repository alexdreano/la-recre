// Lit les chiffres publics de La Récré (programme : outils/mesure). En local, ?serveur=http://localhost:8799 vise un serveur d'essai.
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('serveur');
export const SERVEUR = local || 'https://recre-mesure.la-recre.workers.dev';
export async function lireChiffres(chemin) { const r = await fetch(SERVEUR + chemin, { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error(r.status); return r.json(); }
