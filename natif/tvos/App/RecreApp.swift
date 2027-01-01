// La Récré sur Apple TV. Aucune page web : les jeux viennent du salon (outils/scene-test/salon), en Rust, et se dessinent avec Metal ; l'accueil et les fiches sont en SwiftUI.
import SwiftUI
import UIKit

@main
final class RecreApp: UIResponder, UIApplicationDelegate {
    func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool { Lettres.charger(); Sono.commune.demarrer(); return true }
}

/// tvOS 27 ferme une application sans scène
final class Fenetre: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ s: UIScene, willConnectTo: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let s = s as? UIWindowScene else { return }; let f = UIWindow(windowScene: s), racine = Racine(); f.rootViewController = racine; f.makeKeyAndVisible(); window = f
        // pour les essais : -jeu houla ouvre ce jeu, -robot 0.8 le laisse jouer
        if let nom = UserDefaults.standard.string(forKey: "jeu"), let j = Jeu.tous.first(where: { $0.nom == nom }) { DispatchQueue.main.async { racine.ouvrir(j) } }
    }
}

final class Racine: UIHostingController<Accueil> {
    private let choix = Choix()
    init() { super.init(rootView: Accueil(choix: choix)); choix.ouvrir = { [weak self] in self?.ouvrir($0) } }
    @available(*, unavailable) required init?(coder: NSCoder) { fatalError() }
    func ouvrir(_ j: Jeu) {
        // par-dessus l'accueil, ou par-dessus la recherche
        var dessous: UIViewController = self; while let d = dessous.presentedViewController, !d.isBeingDismissed { dessous = d }; guard !(dessous is EcranJeu) else { return }
        choix.ouvert(j); let e = EcranJeu(j); e.modalPresentationStyle = .fullScreen; e.modalTransitionStyle = .crossDissolve; e.fini = { [weak self, weak dessous] in dessous?.dismiss(animated: true); self?.choix.relire() }; dessous.present(e, animated: true)
    }
}

/// Un jeu prêt : ce que dit projets.json, pour ceux que le salon sait ouvrir. L'ordre est « Notre choix »
struct Jeu: Identifiable, Hashable {
    let nom, cle, titre, texte: String, couleur: Color, encre: Color, ajoute: Date, tags: [String], mots, detail: String
    var id: String { nom }
    static let dossier = Bundle.main.resourceURL!.appendingPathComponent("jeux")
    var vignette: UIImage? { UIImage(contentsOfFile: Self.dossier.appendingPathComponent("images/\(nom).jpg").path) }
    /// « 2026-12-28T08:06+01:00 », avec ou sans les secondes
    private static func date(_ t: String) -> Date { let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); for m in ["yyyy-MM-dd'T'HH:mmXXX", "yyyy-MM-dd'T'HH:mm:ssXXX"] { f.dateFormat = m; if let d = f.date(from: t) { return d } }; return .distantPast }
    static let tous: [Jeu] = {
        guard let d = try? Data(contentsOf: dossier.appendingPathComponent("liste.json")), let l = try? JSONSerialization.jsonObject(with: d) as? [[String: String]], let p = try? JSONSerialization.jsonObject(with: Data(prendre(salon_jeux()).utf8)) as? [[String: String]] else { return [] }
        let cles = Dictionary(uniqueKeysWithValues: p.compactMap { j in j["nom"].flatMap { n in j["cle"].map { (n, $0) } } })
        return l.compactMap { j in guard let n = j["nom"], let c = cles[n] else { return nil }; return Jeu(nom: n, cle: c, titre: j["titre"] ?? n, texte: j["texte"] ?? "", couleur: Color(hexa: j["couleur"] ?? "#ffc65c"), encre: Color(hexa: j["encre"] ?? "#17121f"), ajoute: date(j["ajoute"] ?? ""), tags: (j["tags"] ?? "").split(separator: "|").map(String.init), mots: j["mots"] ?? "", detail: j["detail"] ?? "") }
    }()
}

/// Un texte rendu par le salon : copié, puis libéré
func prendre(_ s: UnsafeMutablePointer<CChar>?) -> String { guard let s else { return "" }; defer { salon_oublier(s) }; return String(cString: s) }

/// Records et réglages, sous les mêmes clés que sur le site
enum Garde {
    private static let cle = "garde"
    static var tout: [String: String] { UserDefaults.standard.dictionary(forKey: cle) as? [String: String] ?? [:] }
    static func lire(_ k: String) -> String? { tout[k] }
    static func ecrire(_ l: [[String]]) { var t = tout; for p in l where p.count == 2 { t[p[0]] = p[1] }; UserDefaults.standard.set(t, forKey: cle) }
    static var json: String { (try? JSONSerialization.data(withJSONObject: tout)).flatMap { String(data: $0, encoding: .utf8) } ?? "{}" }
}

extension Color { init(hexa: String) { let v = UInt32(hexa.dropFirst(), radix: 16) ?? 0; self.init(red: Double(v >> 16 & 255) / 255, green: Double(v >> 8 & 255) / 255, blue: Double(v & 255) / 255) } }

/// Les lettres du site : Paytone One pour les titres de l'accueil, Figtree pour son texte, Grandstander dans les jeux
enum Lettres {
    static func charger() { for n in ["Grandstander", "PaytoneOne", "Figtree"] { if let u = Bundle.main.url(forResource: n, withExtension: "ttf") { CTFontManagerRegisterFontsForURL(u as CFURL, .process, nil) } } }
    private static func police(_ nom: String, _ t: CGFloat, _ gras: Int?) -> Font {
        var a: [UIFontDescriptor.AttributeName: Any] = [.name: nom]; if let gras { a[UIFontDescriptor.AttributeName(rawValue: kCTFontVariationAttribute as String)] = [0x77676874: gras] }
        return Font(UIFont(descriptor: UIFontDescriptor(fontAttributes: a), size: t) as CTFont)
    }
    static func jeu(_ t: CGFloat, _ gras: Int = 800) -> Font { police("Grandstander-Thin", t, gras) }
    static func titre(_ t: CGFloat) -> Font { police("PaytoneOne-Regular", t, nil) }
    static func texte(_ t: CGFloat, _ gras: Int = 600) -> Font { police("Figtree-Light", t, gras) }
}
