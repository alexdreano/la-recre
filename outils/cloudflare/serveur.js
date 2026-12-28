// Le site et sa mesure à une seule adresse : les fichiers sont servis directement par Cloudflare, seul /mesure/ passe par ici.
import mesure from '../mesure/serveur.js';

export default {
  fetch(req, env) {
    const url = new URL(req.url), site = url.origin;
    if (url.pathname === '/mesure/') return Response.redirect(site + '/chiffres/', 302);
    if (!url.pathname.startsWith('/mesure/')) return new Response(null, { status: 404 });
    url.pathname = url.pathname.slice('/mesure'.length);
    return mesure.fetch(new Request(url, req), { DB: env.DB, FREIN: env.FREIN, SITE: site });
  }
};
