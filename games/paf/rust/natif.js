// Le même moteur Rust, mais compilé dans l'application iOS ou Android : il dessine sous la page, rendue transparente, et tient sa propre horloge. Même visage que la classe `Jeu` de moteur.js, pour que jeu.js ne voie pas la différence.
// Messages, en texte JSON : la page envoie { quoi, id, … } ; l'application répond par PafNatif.repondre(id, valeur, erreur) et dit PafNatif.etat({ partie, faits, tableau, perdue }) quand il s'est passé quelque chose.
const ios = globalThis.webkit?.messageHandlers?.pafMoteur, android = globalThis.PafAndroid, attentes = new Map(); let suivant = 0, ouvert = null;
export const present = !!(ios || android);
const poster = m => { const t = JSON.stringify(m); ios ? ios.postMessage(t) : android.recevoir(t); }, demander = m => new Promise((ok, non) => { attentes.set(++suivant, [ok, non]); poster({ ...m, id: suivant }); });
globalThis.PafNatif = { repondre(id, v, e) { const a = attentes.get(id); attentes.delete(id); if (a) e ? a[1](new Error(e)) : a[0](v); }, etat(m) { ouvert?.recevoir(m); } };
const DEBUT = [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0];

export class Jeu {
  static async ouvrir(toile, scene = ['paf.bin']) { // `fichier` : un ou plusieurs chemins séparés par « + », que l'application met bout à bout
    const j = new Jeu(); j.toile = toile; j.carte = await demander({ quoi: 'ouvrir', l: toile.width, h: toile.height, fichier: scene.map(f => 'games/paf/rust/' + f).join('+') }); ouvert = j; document.documentElement.dataset.direct = '1'; toile.style.display = 'none'; const s = document.createElement('style'); s.textContent = 'html,body,#scene{background:transparent!important}'; document.head.append(s); const k = +/[?&]reduire=([\d.]+)/.exec(location.search)?.[1]; if (k) j.reduire(k > 1 ? k / 100 : k); addEventListener('pagehide', () => poster({ quoi: 'fermer' })); return j; }
  constructor() { this.perdue = ''; this.t = []; this.f = []; this.touches = 0; this.partie = 0; }
  recevoir({ partie, faits, tableau, perdue }) { if (perdue) this.perdue = perdue; if (partie !== this.partie) return; this.f.push(...faits); this.t = tableau; } // un message parti avant le nouveau match ne compte plus
  tailler(l, h) { poster({ quoi: 'tailler', l, h }); }
  reduire(k) { poster({ quoi: 'reduire', k }); } // ?reduire=67 : image calculée à 67 %, agrandie par MetalFX quand l'appareil l'a
  camera(n) { poster({ quoi: 'camera', n }); }
  moyen() { return demander({ quoi: 'moyen' }); }
  cadence() { return demander({ quoi: 'cadence' }); } // images par seconde du moteur, pas de la page
  choisir() { this.partie++; this.t = []; this.f = []; poster({ quoi: 'choisir', partie: this.partie }); }
  commencer(niveau) { this.partie++; this.t = DEBUT; this.f = []; poster({ quoi: 'commencer', niveau, partie: this.partie }); }
  frapper(lob, t) { poster({ quoi: 'frapper', lob, touches: t }); }
  avancer(dt, t) { if (t !== this.touches) poster({ quoi: 'touches', touches: this.touches = t }); }
  marche(oui, tout) { poster({ quoi: 'marche', oui, tout: !!tout }); } // tout : dire le tableau à chaque image, pour le robot des essais
  passer(images) { return demander({ quoi: 'passer', images }); } // avance sans dessiner, pour les essais
  dessiner() { return true; }
  faits() { const f = this.f; this.f = []; return JSON.stringify(f); }
  tableau() { return this.t; }
  camp(i) { return demander({ quoi: 'camp', i }); }
  async portrait(i, cote) { const t = atob(await demander({ quoi: 'portrait', i, cote })), v = new Uint8ClampedArray(t.length); for (let k = 0; k < v.length; k++) v[k] = t.charCodeAt(k); return v; }
  attendre() { return Promise.resolve(); }
}
