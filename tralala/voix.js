// La voix du marimba : chaque lame est calculée une fois (bois, tube qui résonne, choc feutré du maillet), puis rejouée sans aucun délai.
const midi = n => 440 * Math.pow(2, (n - 69) / 12);
// n : note midi ; sr : échantillons par seconde ; doux : frappe légère des roulements
export function lame(n, sr, doux = false) {
  const f = midi(n), T = .6 * Math.pow(2, (60 - n) / 17), N = Math.ceil(sr * Math.min(2.6, T * 5.5)), a = new Float32Array(N), w = 2 * Math.PI / sr, h = Math.max(0, Math.min(1, (n - 57) / 30));
  // partiels d'une lame accordée : 1, 4 et 10 ; le tube prolonge le premier avec un temps de retard
  const P = [[1, 1, T, .0012], [1.0016, .55, T * 1.5, .016], [3.94, (doux ? .1 : .24) * (1 - .55 * h), T * .17, .001], [9.6, (doux ? 0 : .05) * (1 - h), .018, .0006]];
  for (const [r, v, t, m] of P) { if (!v || f * r > 6500) continue; const u = w * f * r, kd = Math.exp(-1 / (t * sr)), km = Math.exp(-1 / (m * sr)); let d = 1, q = 1; for (let i = 0; i < N; i++) { a[i] += v * Math.sin(u * i) * d * (1 - q); d *= kd; q *= km; } }
  let l = 0, l2 = 0, g = n * 7919 + 1; const M = sr * .03 | 0; for (let i = 0; i < M; i++) { g = g * 16807 % 2147483647; l += (g / 1073741823.5 - 1 - l) * .11; l2 += (l - l2) * .11; a[i] += l2 * (doux ? .5 : 1.1) * Math.exp(-i / (sr * .006)); }
  let max = 0; for (let i = 0; i < N; i++) max = Math.max(max, Math.abs(a[i])); for (let i = 0; i < N; i++) a[i] *= .9 / max * Math.min(1, (N - i) / (sr * .05)); return a;
}
