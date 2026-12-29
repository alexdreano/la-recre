// Application d'essai : la page de Paf, le moteur natif dessous, et rien d'autre. Construite par construire.sh, sans projet Xcode ni signature, pour le simulateur seulement. Un robot joue ; ce qui se passe est écrit dans Documents/essai.txt.
import UIKit
import WebKit

final class Fichiers: NSObject, WKURLSchemeHandler {
    let racine: URL; init(_ r: URL) { racine = r }
    static let types = ["html": "text/html", "js": "text/javascript", "css": "text/css", "json": "application/json", "wasm": "application/wasm", "webp": "image/webp", "woff2": "font/woff2", "m4a": "audio/mp4"]
    func webView(_ w: WKWebView, start t: WKURLSchemeTask) {
        let u = t.request.url!, f = racine.appendingPathComponent(u.path)
        guard let d = try? Data(contentsOf: f) else { t.didReceive(HTTPURLResponse(url: u, statusCode: 404, httpVersion: nil, headerFields: nil)!); t.didFinish(); return }
        t.didReceive(HTTPURLResponse(url: u, statusCode: 200, httpVersion: nil, headerFields: ["Content-Type": Fichiers.types[f.pathExtension] ?? "application/octet-stream", "Content-Length": "\(d.count)"])!); t.didReceive(d); t.didFinish()
    }
    func webView(_ w: WKWebView, stop t: WKURLSchemeTask) {}
}

final class Page: UIViewController, WKScriptMessageHandler {
    var web: WKWebView!, moteur: PafMoteur!, lignes: [String] = []
    override var prefersStatusBarHidden: Bool { true }
    func noter(_ s: String) { lignes.append(s); NSLog("PAF %@", s); try? lignes.joined(separator: "\n").write(to: FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("essai.txt"), atomically: true, encoding: .utf8) }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { noter("\(m.body)") }
    override func viewDidLoad() {
        super.viewDidLoad(); let www = Bundle.main.bundleURL.appendingPathComponent("www"), c = WKWebViewConfiguration(); c.setURLSchemeHandler(Fichiers(www), forURLScheme: "recre"); c.mediaTypesRequiringUserActionForPlayback = []; c.userContentController.add(self, name: "noter")
        let robot = """
        const N = t => webkit.messageHandlers.noter.postMessage(String(t)); addEventListener('error', e => N('✗ ' + e.message)); addEventListener('unhandledrejection', e => N('✗ ' + (e.reason?.message || e.reason)));
        (async () => { const dors = s => new Promise(r => setTimeout(r, s * 1000)); for (let i = 0; i < 600 && !(window.jeu && jeu.dbg.st === 'choix'); i++) await dors(.1); const d = jeu.dbg; N('ouvert ' + (document.documentElement.dataset.moteur || 'js') + ' ' + (document.documentElement.dataset.panne || '') + ' ' + (d.moteur?.carte || '')); d.vis.off = true; await dors(8); N('portraits ' + document.querySelectorAll('.pd-board canvas').length); N('ETAPE accueil'); await dors(6);
          d.vis.tout = true; d.pick(1); N('jeu ' + d.st); let long = 0; for (let i = 0; i < 300 && d.st === 'play'; i++) { d.robot(); long = Math.max(long, d.M?.echange || 0); if (i === 120) N('ETAPE jeu'); await dors(.1); } N('échange le plus long ' + long + ', points ' + d.M.p.join('-') + ', jeux ' + d.M.g.join('-'));
          jeu.pause(); await dors(.5); const a = d.moteur.tableau().join(); await dors(1); N('pause ' + (d.st === 'pause' && a === d.moteur.tableau().join())); N('ETAPE pause'); await dors(5); jeu.reprendre(); await dors(1); N('reprise ' + d.st); N('FIN'); })();
        """
        c.userContentController.addUserScript(WKUserScript(source: robot, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        web = WKWebView(frame: view.bounds, configuration: c); web.autoresizingMask = [.flexibleWidth, .flexibleHeight]; web.scrollView.contentInsetAdjustmentBehavior = .never; view.addSubview(web); moteur = PafMoteur(page: web, racine: www)
        web.load(URLRequest(url: URL(string: "recre://localhost/games/paf/index.html?test&tactile&decor=mer&moteur=rust&finesse=1")!)); Timer.scheduledTimer(withTimeInterval: 10, repeats: true) { [weak self] _ in if let s = self { s.noter("images dessinées \(s.moteur.images)") } }
    }
}

@main final class Appli: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool { let w = UIWindow(frame: UIScreen.main.bounds); w.rootViewController = Page(); w.makeKeyAndVisible(); window = w; return true }
}
