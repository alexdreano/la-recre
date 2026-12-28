// Un objet caché ne recalcule plus la place de tout ce qu'il contient ; quand il réapparaît, tout est refait d'un coup.
// À poser sur les gros groupes qui attendent leur tour. Ne pas lire la place d'une pièce tant que le groupe est caché.
export function sommeil(o) {
  const suite = o.updateMatrixWorld; let dort = false;
  o.updateMatrixWorld = function (force) { if (!this.visible) { dort = true; return; } suite.call(this, force || dort); dort = false; };
  return o;
}
