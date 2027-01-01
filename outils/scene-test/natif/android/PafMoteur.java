// Paf en natif sur Android : une surface Vulkan sous la page, rendue transparente. La page garde fiches, tableau de score, touches et sons ; le moteur Rust dessine et tient l'horloge, sur son propre fil.
// À brancher sur n'importe quelle WebView, celle de Capacitor comprise, avant de charger la page :  new PafMoteur(page, chemin -> getAssets().open("public/" + chemin))
// Protocole : games/paf/rust/natif.js.
package com.appmoi.larecre;

import android.graphics.Color;
import android.os.Handler;
import android.os.HandlerThread;
import android.util.Base64;
import android.view.Choreographer;
import android.view.Surface;
import android.view.SurfaceHolder;
import android.view.SurfaceView;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.json.JSONException;
import org.json.JSONObject;

public final class PafMoteur implements SurfaceHolder.Callback, Choreographer.FrameCallback {
  public interface Fichiers { InputStream ouvrir(String chemin) throws IOException; }

  private static boolean charge;
  static { try { System.loadLibrary("paf"); charge = true; } catch (UnsatisfiedLinkError e) { charge = false; } } // processeur non prévu : la page gardera le JavaScript

  private final WebView page;
  private final Fichiers fichiers;
  private final Handler fil; // tout le moteur vit sur ce fil
  private SurfaceView vue; // fil principal
  // la suite n'est touchée que par le fil du moteur
  private long jeu, avant, derniere;
  private int touches, partie, l, h, demande;
  private boolean marche, tout, aRedessiner, surfacePrete;
  private String fichier = "", dernier = "";
  /** images dessinées depuis l'ouverture, pour les essais */
  public volatile int images;

  public PafMoteur(WebView page, Fichiers fichiers) {
    this.page = page; this.fichiers = fichiers; HandlerThread t = new HandlerThread("paf"); t.start(); fil = new Handler(t.getLooper()); if (charge) page.addJavascriptInterface(this, "PafAndroid");
  }

  @JavascriptInterface public void recevoir(String texte) { fil.post(() -> { try { traiter(new JSONObject(texte)); } catch (JSONException e) { /* message d'une autre page */ } }); }

  private void traiter(JSONObject m) throws JSONException {
    String quoi = m.getString("quoi"); int id = m.optInt("id");
    if (quoi.equals("ouvrir")) { fermer(); l = Math.max(1, m.optInt("l")); h = Math.max(1, m.optInt("h")); fichier = m.optString("fichier"); demande = id; page.post(this::poser); return; }
    if (quoi.equals("fermer")) { fermer(); page.post(this::retirer); return; }
    if (jeu == 0) { if (id > 0) repondre(id, null, "moteur fermé"); return; }
    switch (quoi) {
      case "tailler": l = Math.max(1, m.optInt("l")); h = Math.max(1, m.optInt("h")); int a = l, b = h; page.post(() -> { if (vue != null) vue.getHolder().setFixedSize(a, b); }); break; // surfaceChanged fera le reste
      case "camera": camera(jeu, m.optInt("n")); aRedessiner = true; break;
      case "choisir": partie = m.optInt("partie"); choisir(jeu); dernier = ""; break;
      case "commencer": partie = m.optInt("partie"); touches = 0; commencer(jeu, m.optInt("niveau")); dernier = ""; break;
      case "frapper": frapper(jeu, m.optBoolean("lob"), m.optInt("touches")); break;
      case "touches": touches = m.optInt("touches"); break;
      case "marche": marche = m.optBoolean("oui"); tout = m.optBoolean("tout"); avant = 0; aRedessiner = true; break;
      case "reduire": reduire(jeu, (float) m.optDouble("k", 1)); aRedessiner = true; break;
      case "cadence": repondre(id, cadence(jeu), null); break;
      case "moyen": repondre(id, moyen(jeu), null); break;
      case "passer": for (int k = Math.min(600, m.optInt("images")); k > 0; k--) { avancer(jeu, 1 / 60.0, touches); js("PafNatif.etat({partie:" + partie + "," + dire(jeu).substring(1) + ")"); } repondre(id, "", null); break;
      case "camp": repondre(id, camp(jeu, m.optInt("i")), null); break;
      case "portrait": { int c = Math.min(512, Math.max(1, m.optInt("cote"))); byte[] v = new byte[c * c * 4]; if (portrait(jeu, m.optInt("i"), c, v)) repondre(id, Base64.encodeToString(v, Base64.NO_WRAP), null); else repondre(id, null, "portrait impossible"); break; }
      default:
    }
  }

  /* fil principal : la surface va sous la page */
  private void poser() { retirer(); vue = new SurfaceView(page.getContext()); vue.getHolder().setFixedSize(Math.max(1, l), Math.max(1, h)); vue.getHolder().addCallback(this); ((ViewGroup) page.getParent()).addView(vue, 0, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)); page.setBackgroundColor(Color.TRANSPARENT); }
  private void retirer() { if (vue == null) return; vue.getHolder().removeCallback(this); ((ViewGroup) vue.getParent()).removeView(vue); vue = null; page.setBackgroundColor(Color.WHITE); }

  @Override public void surfaceCreated(SurfaceHolder s) {}
  @Override public void surfaceChanged(SurfaceHolder s, int format, int a, int b) { Surface f = s.getSurface(); fil.post(() -> {
    if (!f.isValid()) return; if (jeu != 0) { if (!surfacePrete) surfacePrete = surface(jeu, f); tailler(jeu, a, b); aRedessiner = true; return; } if (demande == 0) return; int id = demande; demande = 0;
    String[] erreur = {""}; try { jeu = ouvrir(f, a, b, lire(fichier), erreur); } catch (IOException e) { erreur[0] = "fichier du jeu introuvable"; } if (jeu == 0) { repondre(id, null, erreur[0].isEmpty() ? "ouverture impossible" : erreur[0]); page.post(this::retirer); return; }
    surfacePrete = true; avancer(jeu, 0, 0); if (dessiner(jeu)) images++; // la page garde son écran d'attente jusqu'à la première image
    Choreographer.getInstance().postFrameCallback(this); repondre(id, carte(jeu), null); }); }
  // Android reprend la surface dès le retour de cette fonction : attendre que le moteur l'ait lâchée
  @Override public void surfaceDestroyed(SurfaceHolder s) { CountDownLatch fini = new CountDownLatch(1); fil.post(() -> { surfacePrete = false; fini.countDown(); }); try { fini.await(2, TimeUnit.SECONDS); } catch (InterruptedException e) { Thread.currentThread().interrupt(); } }

  @Override public void doFrame(long t) {
    if (jeu == 0) return; Choreographer.getInstance().postFrameCallback(this); if (!surfacePrete) { avant = 0; return; }
    if (t - derniere < 15_000_000L) return; derniere = t; // 60 images par seconde au plus, même sur un écran plus rapide
    if (!marche) { if (aRedessiner) aRedessiner = !dessiner(jeu); return; } double dt = avant > 0 ? (t - avant) / 1e9 : 0; avant = t; avancer(jeu, dt, touches); if (dessiner(jeu)) images++;
    String dit = dire(jeu), cle = null; if (!tout && dit.startsWith("{\"faits\":[]")) { int a = dit.indexOf("\"tableau\":[") + 11, z = a; for (int n = 0; n < 9 && z < dit.length(); z++) { char c = dit.charAt(z); if (c == ']') break; if (c == ',' && ++n == 9) break; } cle = dit.substring(a, z); if (cle.equals(dernier) && dit.endsWith("\"perdue\":\"\"}")) return; } // la page n'est prévenue que s'il y a du nouveau
    dernier = cle == null ? "" : cle; js("PafNatif.etat({partie:" + partie + "," + dit.substring(1) + ")");
  }

  private void fermer() { marche = false; demande = 0; if (jeu != 0) { Choreographer.getInstance().removeFrameCallback(this); fermer(jeu); jeu = 0; } surfacePrete = false; dernier = ""; }
  private byte[] lire(String chemin) throws IOException { if (chemin.contains("..")) throw new IOException(chemin); ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[65536]; for (String f : chemin.split("\\+")) /* un lieu, puis les animaux : mis bout à bout */ try (InputStream i = fichiers.ouvrir(f)) { for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n); } return o.toByteArray(); }
  private void repondre(int id, String v, String erreur) { js("PafNatif.repondre(" + id + "," + (v == null ? "null" : JSONObject.quote(v)) + "," + (erreur == null ? "null" : JSONObject.quote(erreur)) + ")"); }
  private void js(String t) { page.post(() -> page.evaluateJavascript(t, null)); }

  private static native long ouvrir(Surface s, int l, int h, byte[] fichier, String[] erreur);
  private static native void fermer(long t);
  private static native boolean surface(long t, Surface s);
  private static native void tailler(long t, int l, int h);
  private static native void reduire(long t, float k);
  private static native String moyen(long t);
  private static native String cadence(long t);
  private static native void camera(long t, int n);
  private static native void choisir(long t);
  private static native void commencer(long t, int niveau);
  private static native void frapper(long t, boolean lob, int touches);
  private static native void avancer(long t, double dt, int touches);
  private static native boolean dessiner(long t);
  private static native String dire(long t);
  private static native String carte(long t);
  private static native String camp(long t, int i);
  private static native boolean portrait(long t, int i, int cote, byte[] vers);
}
