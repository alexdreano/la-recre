// Le ciel, dessiné après tout ce qui est opaque et tout au fond : la carte graphique ne le calcule que là où on le voit.
// Le maillage est une voûte ou un grand plan, sans écriture de profondeur ; il garde ses couleurs et sa matière.
const FIN = /gl_Position\s*=\s*projectionMatrix\s*\*\s*modelViewMatrix\s*\*\s*vec4\(position,\s*1\.\);/;
export function auFond(ciel) {
  const m = ciel.material;
  if (FIN.test(m.vertexShader)) { m.vertexShader = m.vertexShader.replace(FIN, t => t + ' gl_Position.z=gl_Position.w;'); m.needsUpdate = true; }
  m.depthTest = true; ciel.renderOrder = 100;
  return ciel;
}
