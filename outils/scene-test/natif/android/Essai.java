// Application d'essai : la page de Paf, le moteur natif dessous, et rien d'autre. Construite par construire.sh. Un robot joue ; ce qui se passe est écrit dans le journal, étiquette PAF.
package com.appmoi.larecre;

import android.app.Activity;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Map;

public final class Essai extends Activity {
  private static final Map<String, String> TYPES = Map.of("html", "text/html", "js", "text/javascript", "css", "text/css", "json", "application/json", "wasm", "application/wasm", "webp", "image/webp", "woff2", "font/woff2", "m4a", "audio/mp4");
  private PafMoteur moteur;
  private static void noter(String t) { Log.i("PAF", t); }

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b); FrameLayout cadre = new FrameLayout(this); WebView w = new WebView(this); cadre.addView(w); setContentView(cadre); w.setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY); w.getSettings().setJavaScriptEnabled(true); w.getSettings().setDomStorageEnabled(true); w.getSettings().setMediaPlaybackRequiresUserGesture(false);
    moteur = new PafMoteur(w, chemin -> getAssets().open("www/" + chemin)); w.addJavascriptInterface(new Object() { @JavascriptInterface public void noter(String t) { Essai.noter(t); } }, "Noter");
    w.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) { String c = q.getUrl().getPath().substring(1); try { return new WebResourceResponse(TYPES.getOrDefault(c.substring(c.lastIndexOf('.') + 1), "application/octet-stream"), null, getAssets().open("www/" + c)); } catch (IOException e) { return new WebResourceResponse("text/plain", null, 404, "Absent", Map.of(), new java.io.ByteArrayInputStream(new byte[0])); } }
      @Override public void onPageFinished(WebView v, String u) { try (InputStream i = getAssets().open("www/robot.js")) { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] t = new byte[8192]; for (int n; (n = i.read(t)) > 0; ) o.write(t, 0, n); v.evaluateJavascript("const NOTER = t => Noter.noter(String(t));\n" + new String(o.toByteArray(), StandardCharsets.UTF_8), null); } catch (IOException e) { Essai.noter("✗ robot absent"); } }
    });
    w.loadUrl("https://localhost/games/paf/index.html?test&tactile&decor=mer&moteur=rust&finesse=1"); Handler p = new Handler(Looper.getMainLooper()); p.postDelayed(new Runnable() { public void run() { Essai.noter("images dessinées " + moteur.images); p.postDelayed(this, 10000); } }, 10000);
  }
}
