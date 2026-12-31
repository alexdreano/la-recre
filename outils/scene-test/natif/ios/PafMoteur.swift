// Paf en natif sur iPhone et iPad : une couche Metal sous la page, rendue transparente. La page garde fiches, tableau de score, touches et sons ; le moteur Rust dessine et tient l'horloge.
// À brancher sur n'importe quelle WKWebView, celle de Capacitor comprise :  moteur = PafMoteur(page: webView, racine: dossier de www)
// Protocole : games/paf/rust/natif.js. Tout se passe sur le fil principal, sauf l'ouverture.
import Metal
import QuartzCore
import UIKit
import WebKit

private final class CoucheMetal: UIView {
    override class var layerClass: AnyClass { CAMetalLayer.self }
}

/// WKUserContentController garde fortement ce qu'on lui donne : ce relais évite de garder la page pour toujours
private final class Relais: NSObject, WKScriptMessageHandler {
    weak var but: PafMoteur?
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { if let t = m.body as? String { but?.recevoir(t) } }
}

/// Simulateur seulement : wgpu essaie à l'ouverture les commandes indirectes de Metal, que le simulateur dit connaître puis punit en fermant l'application. Répondre « aucune » suffit : wgpu s'en passe, et Paf ne s'en sert pas
private let sansCommandesIndirectes: Void = {
    #if targetEnvironment(simulator)
    guard let d = MTLCreateSystemDefaultDevice(), let c = object_getClass(d), let m = class_getInstanceMethod(c, NSSelectorFromString("newIndirectCommandBufferWithDescriptor:maxCommandCount:options:")) else { return }
    let rien: @convention(block) (AnyObject, AnyObject, UInt, UInt) -> AnyObject? = { _, _, _, _ in nil }; method_setImplementation(m, imp_implementationWithBlock(rien))
    #endif
}()

final class PafMoteur: NSObject {
    private weak var page: WKWebView?
    private let racine: URL
    private var couche: CoucheMetal?
    private var jeu: OpaquePointer?
    private var horloge: CADisplayLink?
    private var avant: CFTimeInterval = 0
    private var touches: UInt8 = 0
    private var partie = 0
    private var marche = false, tout = false, aRedessiner = false
    private var fond: (Bool, UIColor?, UIColor?)?
    private var dernier = ""
    /// images dessinées depuis l'ouverture, pour les essais
    private(set) var images = 0

    init(page: WKWebView, racine: URL) {
        self.page = page; self.racine = racine; super.init(); _ = sansCommandesIndirectes
        let r = Relais(); r.but = self; page.configuration.userContentController.add(r, name: "pafMoteur")
    }
    deinit { fermer() }

    fileprivate func recevoir(_ texte: String) {
        guard let d = texte.data(using: .utf8), let m = (try? JSONSerialization.jsonObject(with: d)) as? [String: Any], let quoi = m["quoi"] as? String else { return }
        let id = m["id"] as? Int ?? 0, n = { (k: String) -> Int in (m[k] as? NSNumber)?.intValue ?? 0 }, oui = { (k: String) -> Bool in (m[k] as? NSNumber)?.boolValue ?? false }
        if quoi == "ouvrir" { return ouvrir(id, l: n("l"), h: n("h"), fichier: m["fichier"] as? String ?? "") }
        if quoi == "fermer" { return fermer() }
        guard let j = jeu else { if id > 0 { repondre(id, nil, "moteur fermé") }; return }
        switch quoi {
        case "tailler": tailler(j, n("l"), n("h"))
        case "camera": paf_camera(j, UInt32(max(0, n("n")))); aRedessiner = true
        case "choisir": partie = n("partie"); paf_choisir(j); dernier = ""
        case "commencer": partie = n("partie"); touches = 0; paf_commencer(j, UInt32(max(0, n("niveau")))); dernier = ""
        case "frapper": paf_frapper(j, oui("lob"), UInt8(truncatingIfNeeded: n("touches")))
        case "touches": touches = UInt8(truncatingIfNeeded: n("touches"))
        case "marche": marche = oui("oui"); tout = oui("tout"); avant = 0; aRedessiner = true
        case "reduire": paf_reduire(j, (m["k"] as? NSNumber)?.floatValue ?? 1); aRedessiner = true
        case "cadence": repondre(id, prendre(paf_cadence(j)), nil)
        case "moyen": repondre(id, prendre(paf_moyen(j)), nil)
        case "passer": for _ in 0..<min(600, max(0, n("images"))) { paf_avancer(j, 1.0 / 60, touches); page?.evaluateJavaScript("PafNatif.etat({partie:\(partie),\(prendre(paf_dire(j)).dropFirst()))") }; repondre(id, "", nil)
        case "camp": repondre(id, prendre(paf_camp(j, UInt32(max(0, n("i"))))), nil)
        case "portrait":
            let c = min(512, max(1, n("cote"))); var v = [UInt8](repeating: 0, count: c * c * 4)
            if paf_portrait(j, UInt32(max(0, n("i"))), UInt32(c), &v) { repondre(id, Data(v).base64EncodedString(), nil) } else { repondre(id, nil, "portrait impossible") }
        default: break
        }
    }

    private func lire(_ fichiers: [URL]) throws -> Data {
        if fichiers.count == 1 { return try Data(contentsOf: fichiers[0], options: .mappedIfSafe) }
        var o = Data(); for f in fichiers { o.append(try Data(contentsOf: f, options: .mappedIfSafe)) }; return o
    }
    private func ouvrir(_ id: Int, l: Int, h: Int, fichier: String) {
        fermer()
        // un lieu, puis les animaux : plusieurs fichiers séparés par « + », mis bout à bout
        let dossier = racine.standardizedFileURL.path + "/", fichiers = fichier.split(separator: "+").map { racine.appendingPathComponent(String($0)).standardizedFileURL }
        guard let page, let dessous = page.superview, !fichiers.isEmpty, fichiers.allSatisfy({ $0.path.hasPrefix(dossier) }), let octets = try? lire(fichiers) else { return repondre(id, nil, "fichier du jeu introuvable") }
        let v = CoucheMetal(frame: page.frame); v.autoresizingMask = [.flexibleWidth, .flexibleHeight]; v.isUserInteractionEnabled = false; let m = v.layer as! CAMetalLayer; m.drawableSize = CGSize(width: max(1, l), height: max(1, h)); m.isOpaque = true
        dessous.insertSubview(v, belowSubview: page); couche = v; let adresse = UInt(bitPattern: Unmanaged.passUnretained(m).toOpaque())
        // une seconde de travail : hors du fil principal, pour que l'écran d'attente reste vivant
        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            var e: UnsafeMutablePointer<CChar>?
            let p = octets.withUnsafeBytes { paf_ouvrir(UnsafeMutableRawPointer(bitPattern: adresse), UInt32(max(1, l)), UInt32(max(1, h)), $0.bindMemory(to: UInt8.self).baseAddress, octets.count, &e) }
            DispatchQueue.main.async {
                guard let self, self.couche === v else { paf_fermer(p); if let e { paf_oublier(e) }; return }
                guard let p else { let t = self.prendre(e); self.fermer(); return self.repondre(id, nil, t) }
                self.jeu = p; self.fond = (page.isOpaque, page.backgroundColor, page.scrollView.backgroundColor); page.isOpaque = false; page.backgroundColor = .clear; page.scrollView.backgroundColor = .clear
                let h = CADisplayLink(target: self, selector: #selector(self.image)); h.preferredFrameRateRange = CAFrameRateRange(minimum: 30, maximum: 60, preferred: 60); h.add(to: .main, forMode: .common); self.horloge = h
                paf_avancer(p, 0, 0); if paf_dessiner(p) { self.images += 1 } // la page garde son écran d'attente jusqu'à la première image
                self.repondre(id, self.prendre(paf_carte(p)), nil)
            }
        }
    }

    @objc private func image(_ h: CADisplayLink) {
        guard let j = jeu, UIApplication.shared.applicationState != .background else { avant = 0; return }
        let t = h.timestamp, dt = avant > 0 ? t - avant : 0; avant = t
        guard marche else { if aRedessiner { aRedessiner = !paf_dessiner(j) }; return }
        paf_avancer(j, dt, touches); if paf_dessiner(j) { images += 1 }
        // la page n'est prévenue que s'il y a du nouveau : seuls les neuf premiers nombres du tableau l'intéressent
        let dit = prendre(paf_dire(j)), cle = tout || !dit.hasPrefix("{\"faits\":[]") ? nil : dit.range(of: "\"tableau\":[").map { d in dit[d.upperBound...].split(separator: ",").prefix(9).joined(separator: ",") }
        if let cle { if cle == dernier, dit.hasSuffix("\"perdue\":\"\"}") { return }; dernier = cle } else { dernier = "" }
        page?.evaluateJavaScript("PafNatif.etat({partie:\(partie),\(dit.dropFirst()))")
    }

    private func tailler(_ j: OpaquePointer, _ l: Int, _ h: Int) { (couche?.layer as? CAMetalLayer)?.drawableSize = CGSize(width: max(1, l), height: max(1, h)); paf_tailler(j, UInt32(max(1, l)), UInt32(max(1, h))); aRedessiner = true }

    func fermer() {
        horloge?.invalidate(); horloge = nil; marche = false; if let j = jeu { paf_fermer(j) }; jeu = nil; couche?.removeFromSuperview(); couche = nil
        if let f = fond, let p = page { p.isOpaque = f.0; p.backgroundColor = f.1; p.scrollView.backgroundColor = f.2 }; fond = nil
    }

    private func prendre(_ s: UnsafeMutablePointer<CChar>?) -> String { guard let s else { return "" }; defer { paf_oublier(s) }; return String(cString: s) }
    private func repondre(_ id: Int, _ v: String?, _ erreur: String?) {
        let t = { (s: String?) -> String in s.flatMap { try? JSONSerialization.data(withJSONObject: [$0]) }.flatMap { String(data: $0, encoding: .utf8) }.map { String($0.dropFirst().dropLast()) } ?? "null" }
        page?.evaluateJavaScript("PafNatif.repondre(\(id),\(t(v)),\(t(erreur)))")
    }
}
