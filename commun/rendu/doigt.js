// Joue-t-on au doigt ? Un téléphone le dit tout seul. L'écran d'une Tesla, lui, se présente comme un ordinateur avec une souris : on le reconnaît à son nom, ou au premier doigt posé, sur le site ou dans un jeu.
const CLE = 'recre:doigt', lire = () => { try { return sessionStorage.getItem(CLE) === '1'; } catch { return false; } }, garder = v => { try { v ? sessionStorage.setItem(CLE, '1') : sessionStorage.removeItem(CLE); } catch { /* stockage indisponible */ } };
export const tesla = /\bTesla\b|QtCarBrowser/i.test(navigator.userAgent);
export const tactile = matchMedia('(hover: none) and (pointer: coarse)').matches || new URLSearchParams(location.search).has('tactile') || tesla || lire();
// un doigt se retient pour la page suivante ; une vraie souris l'efface (ordinateur portable à écran tactile)
addEventListener('pointerdown', e => { if (e.isTrusted && !tesla) { if (e.pointerType === 'touch') garder(true); else if (e.pointerType === 'mouse') garder(false); } }, true);
// appelle f au premier doigt, si la page s'est ouverte sans savoir qu'on y jouerait au doigt
export function auPremierDoigt(f) { const vu = e => { if (!e.isTrusted || e.pointerType !== 'touch') return; removeEventListener('pointerdown', vu, true); f(); }; addEventListener('pointerdown', vu, true); }
