// Ce que l'accueil propose, rangée par rangée, et ce qu'il retient du joueur. Les mêmes règles et les mêmes clés que le site (portail/tris.js, portail/carnet.js).
import SwiftUI

struct Rangee: Identifiable, Equatable { let id, titre: String, jeux: [Jeu] }

/// Les catégories, tirées des étiquettes de projets.json : un nouveau jeu y entre tout seul. L'ordre est celui de l'écran
private let CATEGORIES: [(id: String, titre: String, tags: Set<String>)] = [
    ("animaux", "Avec des animaux", ["Animaux", "Chat"]), ("calme", "Tout en douceur", ["Calme", "Soin"]), ("vite", "Vite, vite !", ["Course", "Vitesse", "Réflexes", "Rapide", "Karts"]),
    ("creer", "Créer et construire", ["Création", "Créatif", "Construction", "Construire", "Dessin", "Peinture", "Mode", "Bricolage"]), ("reflechir", "Pour réfléchir", ["Réflexion", "Énigmes", "Stratégie", "Mystère"]), ("sport", "Sport", ["Sport", "Skate", "Tennis"]),
    ("adresse", "Jeux d’adresse", ["Adresse", "Équilibre", "Visée", "Flipper"]), ("aventure", "À l’aventure", ["Aventure", "Exploration", "Grands espaces", "Discrétion"]), ("musique", "En musique", ["Musique", "Rythme"]), ("plusieurs", "À plusieurs", ["À deux", "À plusieurs"])]

final class Choix: ObservableObject {
    @Published private(set) var rangees: [Rangee] = []
    @Published private(set) var favoris: [String] = []
    @Published var son = Sono.commune.reglage
    private var records: [String: String] = [:]
    let nouveaux: Set<String>, recherche: Recherche
    var ouvrir: (Jeu) -> Void = { _ in }
    private static let NEUFS = 5 // comme sur le site

    init() {
        nouveaux = Set(Self.parDate().prefix(Self.NEUFS).map(\.nom))
        let m = (try? JSONSerialization.jsonObject(with: Data(contentsOf: Jeu.dossier.appendingPathComponent("recherche.json")))) as? [String: Any]
        recherche = Recherche(Jeu.tous.map { .init(nom: $0.nom, titre: $0.titre, mots: $0.mots, tags: $0.tags.joined(separator: " "), texte: $0.texte, detail: $0.detail) }, familles: m?["familles"] as? [String] ?? [], vides: m?["vides"] as? String ?? ""); relire()
    }
    private static func parDate() -> [Jeu] { Jeu.tous.enumerated().sorted { $0.element.ajoute != $1.element.ajoute ? $0.element.ajoute > $1.element.ajoute : $0.offset < $1.offset }.map(\.element) }
    private static func vus() -> [String: [String: Double]] { Garde.lire("recre:vus").flatMap { try? JSONDecoder().decode([String: [String: Double]].self, from: Data($0.utf8)) } ?? [:] }

    /// un jeu s'ouvre : il passera en tête des derniers joués
    func ouvert(_ j: Jeu) { var v = Self.vus(); v[j.nom] = ["n": (v[j.nom]?["n"] ?? 0) + 1, "t": (Date().timeIntervalSince1970 * 1000).rounded()]; if let d = try? JSONEncoder().encode(v) { Garde.ecrire([["recre:vus", String(decoding: d, as: UTF8.self)]]) } }
    func aime(_ j: Jeu) -> Bool { favoris.contains(j.nom) }
    func basculer(_ j: Jeu) { var l = favoris; if let i = l.firstIndex(of: j.nom) { l.remove(at: i) } else { l.append(j.nom) }; if let d = try? JSONEncoder().encode(l) { Garde.ecrire([["recre:favoris", String(decoding: d, as: UTF8.self)]]) }; withAnimation { relire() } }
    func changerSon() { son = (son + 1) % 3; Sono.commune.regler(son) }

    func relire() {
        let g = Garde.tout, tous = Jeu.tous, v = Self.vus(), parNom = Dictionary(uniqueKeysWithValues: tous.map { ($0.nom, $0) })
        records = Dictionary(uniqueKeysWithValues: tous.map { ($0.nom, g["\($0.cle):record"] ?? "") }); favoris = (g["recre:favoris"].flatMap { try? JSONDecoder().decode([String].self, from: Data($0.utf8)) } ?? []).filter { parNom[$0] != nil }
        // déjà joués : notés ici, ou reconnus à la sauvegarde qu'ils ont laissée, qui n'a pas de date
        let prefixes = Set(g.keys.compactMap { $0.split(whereSeparator: { ":-".contains($0) }).first.map(String.init) }), quand = { (j: Jeu) -> Double in v[j.nom]?["t"] ?? (prefixes.contains(j.cle) || j.nom == "froufrou" && prefixes.contains("girlz") ? 1 : 0) }
        let joues = tous.filter { quand($0) > 0 }.enumerated().sorted { let (a, b) = (quand($0.element), quand($1.element)); return a != b ? a > b : $0.offset < $1.offset }.map(\.element), pas = tous.filter { quand($0) == 0 }
        var r: [Rangee] = [.init(id: "joues", titre: "Derniers joués", jeux: Array(joues.prefix(10))), .init(id: "favoris", titre: "Tes favoris", jeux: favoris.compactMap { parNom[$0] }), .init(id: "nouveaux", titre: "Nouveautés", jeux: Array(Self.parDate().prefix(Self.NEUFS))), .init(id: "choix", titre: "Notre choix", jeux: Array(tous.filter { !nouveaux.contains($0.nom) }.prefix(8)))]
        if !joues.isEmpty { r.append(.init(id: "pas", titre: "Pas encore essayés", jeux: Array(pas.prefix(10)))) }
        r += CATEGORIES.map { c in .init(id: c.id, titre: c.titre, jeux: tous.filter { !c.tags.isDisjoint(with: $0.tags) }) }; r = r.filter { !$0.jeux.isEmpty }
        // tout, par ordre alphabétique, cinq par ligne : le titre n'est que sur la première
        let abc = tous.sorted { $0.titre.localizedStandardCompare($1.titre) == .orderedAscending }; for i in stride(from: 0, to: abc.count, by: 5) { r.append(.init(id: "tous\(i)", titre: i == 0 ? "Tous les jeux" : "", jeux: Array(abc[i..<min(i + 5, abc.count)]))) }
        rangees = r
    }
    func record(_ j: Jeu) -> String? { guard let v = records[j.nom].flatMap(Double.init), v > 0 else { return nil }; let n = v.formatted(.number.precision(.fractionLength(0)).locale(Locale(identifier: "fr_FR"))); return j.nom == "houla" ? "\(n) étoiles sur 24" : "Ton record : \(n)" }
}

/// Les vignettes, réduites une fois à la taille d'une carte : l'originale est bien plus grande
enum Vignettes {
    private static let garde = NSCache<NSString, UIImage>()
    static func prete(_ n: String) -> UIImage? { garde.object(forKey: n as NSString) }
    static func lire(_ n: String) async -> UIImage? { if let i = prete(n) { return i }; guard let i = await UIImage(contentsOfFile: Jeu.dossier.appendingPathComponent("images/\(n).jpg").path)?.byPreparingThumbnail(ofSize: CGSize(width: 720, height: 450)) else { return nil }; garde.setObject(i, forKey: n as NSString); return i }
}
