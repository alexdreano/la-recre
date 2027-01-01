// La recherche de jeux, sans réseau : la même que celle du site (portail/recherche.js), qui explique les réglages. Un mot trouve un jeu par son titre, sa description, ses mots-clés ou une famille de mots proches, même avec une faute.
// Après un changement d'un côté ou de l'autre : natif/tvos/essai-recherche.sh, qui compare les deux.
import Foundation

final class Recherche {
    struct Jeu { let nom, titre, mots, tags, texte, detail: String }
    private typealias Mot = [UInt8]
    private let vides: Set<String>, familles: [(cles: [String], tous: [String])], jeux: [(nom: String, fiche: [(String, Double)])]
    private var ouie: [String: String] = [:]

    init(_ L: [Jeu], familles F: [String], vides V: String) {
        let vides = Set(V.split(separator: " ").map { Self.plat(String($0)) }); self.vides = vides
        let f: [(cles: [String], tous: [String])] = F.map { l in let p = l.split(separator: ":", maxSplits: 1).map(String.init); return (Self.mots(p[0]), Self.mots(p[0] + " " + (p.count > 1 ? p[1] : ""))) }; familles = f
        jeux = L.map { j in
            var poids: [String: Double] = [:]; func mettre(_ l: [String], _ v: Double) { for m in l where !vides.contains(m) && (poids[m] ?? 0) < v { poids[m] = v } }
            let t = Self.mots(j.titre); mettre(t + Self.mots(j.nom) + [t.joined()], 1); mettre(Self.mots(j.mots), 0.8); mettre(j.mots.split(separator: " ").filter { $0.contains("-") }.map { Self.mots(String($0)).joined() }, 0.8); mettre(Self.mots(j.tags), 0.8); mettre(Self.mots(j.texte), 0.62); mettre(Self.mots(j.detail), 0.4)
            let connus = Set(poids.keys.map(Self.singulier)); for g in f where g.cles.contains(where: { connus.contains(Self.singulier($0)) }) { mettre(g.tous, 0.42) }
            return (j.nom, poids.map { ($0.key, $0.value) })
        }
    }

    /// les noms des jeux trouvés, du plus au moins proche. Tous les mots utiles comptent ; si rien ne les réunit tous, un seul suffit
    func chercher(_ texte: String) -> [String] {
        let bruts = Self.mots(texte), utiles = bruts.filter { !vides.contains($0) }, q = utiles.isEmpty ? bruts : utiles; if q.isEmpty { return jeux.map(\.nom) }; let colle = q.count > 1 ? q.joined() : nil
        let notes: [(nom: String, note: Double, tous: Bool)] = jeux.map { j in
            func une(_ m: String, _ dernier: Bool) -> Double { j.fiche.reduce(0) { max($0, proche(m, $1.0, dernier) * (0.35 + 0.65 * $1.1)) } }
            let l = q.enumerated().map { une($1, $0 == q.count - 1) }; var note = l.reduce(0, +) / Double(q.count); if let colle { note = max(note, une(colle, true) * 0.95) }
            return (j.nom, note, l.allSatisfy { $0 > 0.3 } || colle.map { une($0, false) > 0.6 } ?? false)
        }
        var r = notes.filter(\.tous); if r.isEmpty { r = notes.filter { $0.note * Double(q.count) > 0.45 } }; guard !r.isEmpty else { return [] }
        r = r.enumerated().sorted { $0.element.note != $1.element.note ? $0.element.note > $1.element.note : $0.offset < $1.offset }.map(\.element); let haut = r[0].note; return r.filter { $0.note > haut * (haut > 0.8 ? 0.56 : 0.6) }.map(\.nom)
    }

    static func plat(_ t: String) -> String { t.lowercased().replacingOccurrences(of: "œ", with: "oe").replacingOccurrences(of: "æ", with: "ae").folding(options: .diacriticInsensitive, locale: nil) }
    static func mots(_ t: String) -> [String] { plat(t).split { !($0.isASCII && ($0.isLetter || $0.isNumber)) }.map(String.init) }
    private static func rem(_ t: String, _ motif: String, _ par: String) -> String { t.replacingOccurrences(of: motif, with: par, options: .regularExpression) }
    private static func singulier(_ m: String) -> String { m.count > 3 ? rem(rem(m, "(aux)$", "al"), "[sx]$", "") : m }
    /// à l'oreille : « padelle » et « padel », « quart » et « kart » deviennent pareils
    private func oreille(_ m: String) -> String {
        if let r = ouie[m] { return r }; var r = m
        for (a, b) in [("ph", "f"), ("(qu|q|ck|k)", "k"), ("c(?=[eiy])", "s"), ("ch", "!"), ("c", "k"), ("h", ""), ("y", "i"), ("(eau|au)", "o"), ("(ai|ei|ez$|er$|et$)", "e"), ("(an|am|en|em)(?=[^aeiou]|$)", "an"), ("(in|im|ain|ein)(?=[^aeiou]|$)", "in"), ("ss", "s"), ("z", "s"), ("ge(?=[ao])", "j"), ("g(?=[ei])", "j"), ("w", "v"), ("(.)\\1+", "$1")] { r = Self.rem(r, a, b) }
        if r.count > 3 { r = Self.rem(Self.rem(r, "e$", ""), "[dtsx]$", "") }; r = Self.rem(r, "(.)\\1+", "$1"); ouie[m] = r; return r
    }
    /// fautes entre deux mots : lettre en trop, en moins, changée, ou deux lettres inversées ; s'arrête au-delà de `max_`
    private static func fautes(_ x: String, _ y: String, _ max_: Int) -> Int {
        let a = Mot(x.utf8), b = Mot(y.utf8); if abs(a.count - b.count) > max_ { return max_ + 1 }; var av2: [Int] = [], av = Array(0...b.count); if a.isEmpty { return b.count }
        for i in 1...a.count { var l = [i], min_ = i; if !b.isEmpty { for j in 1...b.count { var v = min(av[j] + 1, l[j - 1] + 1, av[j - 1] + (a[i - 1] != b[j - 1] ? 1 : 0)); if i > 1, j > 1, a[i - 1] == b[j - 2], a[i - 2] == b[j - 1] { v = min(v, av2[j - 2] + 1) }; l.append(v); min_ = min(min_, v) } }; if min_ > max_ { return max_ + 1 }; av2 = av; av = l }
        return av[b.count]
    }
    /// ressemblance entre le mot tapé et un mot du jeu, de 0 à 1
    private func proche(_ q: String, _ m: String, _ dernier: Bool) -> Double {
        if q == m { return 1 }; let a = Self.singulier(q), b = Self.singulier(m); if a == b { return 0.97 }; let (na, nb) = (a.utf8.count, b.utf8.count)
        if m.hasPrefix(q), q.utf8.count > 1 || dernier { return q.utf8.count > 2 ? 0.9 : dernier ? 0.72 : 0 } // mot en cours de frappe
        let da = Self.double(a); if na > 4, da == Self.double(b) { return 0.92 }; if na > 3, oreille(a).count > 1, oreille(a) == oreille(b) { return 0.86 }
        if nb > 3, na > 4, a.hasPrefix(b), na - nb < 4 { return 0.78 }; if na > 3, nb > 5, b.contains(a) { return 0.66 }
        let n = min(na, nb + 1), p = n < 4 ? 0 : n < 6 ? 1 : 2; if p == 0 || nb < 3 { return 0 }
        var f = Double(Self.fautes(a, b, p)); if f > Double(p) { let (oa, ob) = (oreille(a), oreille(b)); if oa.count > 3, ob.count > 3, Self.fautes(oa, ob, 1) <= 1 { f = 1.4 } else { return 0 } }
        if a.first != b.first { f += 0.6 }; if f > Double(p) + 0.1, f > 1.6 { return 0 }; return max(0, 0.84 - f * 0.16)
    }
    private static func double(_ t: String) -> String { var o = ""; for c in t where o.last != c { o.append(c) }; return o }
}
