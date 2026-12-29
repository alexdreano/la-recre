// Application d'essai : la page de Paf, le moteur natif dessous, et rien d'autre. Construite par construire.sh, sans projet Xcode ni signature, pour le simulateur seulement. Un robot joue ; ce qui se passe est écrit dans Documents/essai.txt.
import Metal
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
        let robot = "const NOTER = t => webkit.messageHandlers.noter.postMessage(String(t));\n" + ((try? String(contentsOf: www.appendingPathComponent("robot.js"), encoding: .utf8)) ?? "NOTER('✗ robot absent')")
        c.userContentController.addUserScript(WKUserScript(source: robot, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        web = WKWebView(frame: view.bounds, configuration: c); web.autoresizingMask = [.flexibleWidth, .flexibleHeight]; web.scrollView.contentInsetAdjustmentBehavior = .never; view.addSubview(web); moteur = PafMoteur(page: web, racine: www)
        web.load(URLRequest(url: URL(string: "recre://localhost/games/paf/index.html?test&tactile&decor=mer&moteur=rust&finesse=1")!)); Timer.scheduledTimer(withTimeInterval: 10, repeats: true) { [weak self] _ in if let s = self { s.noter("images dessinées \(s.moteur.images)") } }
    }
}

/// Simulateur seulement : wgpu essaie à l'ouverture les commandes indirectes de Metal, que le simulateur dit connaître puis punit en fermant l'application. Répondre « aucune » suffit : wgpu s'en passe, et Paf ne s'en sert pas
func sansCommandesIndirectes() {
    #if targetEnvironment(simulator)
    guard let d = MTLCreateSystemDefaultDevice(), let c = object_getClass(d), let m = class_getInstanceMethod(c, NSSelectorFromString("newIndirectCommandBufferWithDescriptor:maxCommandCount:options:")) else { return }
    let rien: @convention(block) (AnyObject, AnyObject, UInt, UInt) -> AnyObject? = { _, _, _, _ in nil }; method_setImplementation(m, imp_implementationWithBlock(rien))
    #endif
}

@main final class Appli: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool { sansCommandesIndirectes(); let w = UIWindow(frame: UIScreen.main.bounds); w.rootViewController = Page(); w.makeKeyAndVisible(); window = w; return true }
}
