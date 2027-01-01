// Ce qu'un jeu demande de montrer par-dessus son image : fiches, tableau de bord, annonces. Le salon décide de tout, y compris du bouton choisi ; ici, on dessine.
import SwiftUI

struct Bouton: Decodable, Equatable { let id, texte: String; let principal, choix, choisi: Bool; let etoiles: Int?; let icone: String? }
struct Bilan: Decodable, Equatable { let oui: Bool, texte: String; init(from d: Decoder) throws { var c = try d.unkeyedContainer(); oui = try c.decode(Bool.self); texte = try c.decode(String.self) } }
struct Fiche: Decodable, Equatable { let titre: String, lignes: [String], gestes: [[String]], bilan: [Bilan], record: String, rangs: [[Bouton]], foyer: [Int] }
struct Capsule_: Decodable, Equatable { let place, icone, texte: String; let sur: [Int]?; let part: Double?; let sous: String? }
struct Mot: Decodable, Equatable { let texte: String, gros: Bool, rang: Int }
struct Envol: Decodable, Equatable, Identifiable { let texte: String, gros, alerte: Bool, x, y: Double, rang: Int; var id: Int { rang } }
struct Voile: Decodable, Equatable { let couleur: String, force: Double; init(from d: Decoder) throws { var c = try d.unkeyedContainer(); couleur = try c.decode(String.self); force = try c.decode(Double.self) } }
struct Vue: Decodable, Equatable { let phase: String, fiche: Fiche?, capsules: [Capsule_], mot: Mot?, aide: String, aide_geste: String, envols: [Envol], voile: Voile? }

final class EtatJeu: ObservableObject {
    @Published var vue: Vue?
    @Published var pret = false
    @Published var erreur: String?
    @Published var manette = false
    var jeu: Jeu!
    func lire(_ t: String) { guard let v = try? JSONDecoder().decode(Vue.self, from: Data(t.utf8)) else { return print("vue illisible :", t) }; if v.phase != vue?.phase || v.mot != vue?.mot || (v.fiche == nil) != (vue?.fiche == nil) { withAnimation(.spring(response: 0.42, dampingFraction: 0.74)) { vue = v } } else { vue = v } }
}

struct Surimpression: View {
    @ObservedObject var etat: EtatJeu
    var body: some View {
        ZStack {
            if let v = etat.vue, etat.pret {
                if let b = v.voile { RadialGradient(colors: [.clear, Color(hexa: b.couleur).opacity(b.force)], center: .center, startRadius: 620, endRadius: 1150).animation(.easeOut(duration: 0.15), value: b.force) }
                ForEach(v.envols) { EnvolVue(e: $0, encre: encre) }
                if v.phase == "jeu" { tableau(v).transition(.move(edge: .top).combined(with: .opacity)); aide(v) }
                if let m = v.mot { Text(m.texte).font(Lettres.jeu(m.gros ? 118 : 60, 900)).foregroundStyle(m.gros ? .white : Color(hexa: "#fff3b0")).shadow(color: encre.opacity(0.75), radius: 3, y: 3).shadow(color: encre.opacity(0.6), radius: 22, y: 6).multilineTextAlignment(.center).id(m.rang).transition(.scale(scale: 0.7).combined(with: .opacity)).frame(maxHeight: .infinity, alignment: .top).padding(.top, 210) }
                if let f = v.fiche { FicheVue(f: f, encre: encre, vif: etat.jeu.couleur, manette: etat.manette).transition(.move(edge: .leading).combined(with: .opacity)) }
            }
            if !etat.pret { attente.transition(.opacity) }
        }.frame(width: 1920, height: 1080).ignoresSafeArea()
    }
    private var encre: Color { etat.jeu.encre }
    private var attente: some View {
        ZStack { if let i = etat.jeu.vignette { Image(uiImage: i).resizable().scaledToFill().frame(width: 1920, height: 1080).clipped() }; LinearGradient(colors: [encre.opacity(0.1), encre.opacity(0.85)], startPoint: .top, endPoint: .bottom)
            VStack(spacing: 22) { Text(etat.jeu.titre).font(Lettres.jeu(120, 900)).foregroundStyle(etat.jeu.couleur); if let e = etat.erreur { Text(e).font(Lettres.jeu(36, 700)); Text("Retour pour revenir à l’accueil").font(Lettres.jeu(28, 600)).opacity(0.8) } else { ProgressView().scaleEffect(1.4).tint(.white) } }.foregroundStyle(.white).frame(maxHeight: .infinity, alignment: .bottom).padding(.bottom, 110) }
    }
    private func tableau(_ v: Vue) -> some View {
        ZStack { ForEach(["gauche", "centre", "droite", "bas"], id: \.self) { p in
            VStack(alignment: p == "gauche" ? .leading : p == "droite" ? .trailing : .center, spacing: 14) { ForEach(Array(v.capsules.enumerated()).filter { $0.element.place == p }, id: \.offset) { CapsuleVue(c: $0.element, encre: encre, vif: etat.jeu.couleur) } }
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: p == "gauche" ? .topLeading : p == "droite" ? .topTrailing : p == "bas" ? .bottom : .top)
        } }.padding(.horizontal, 80).padding(.top, 56).padding(.bottom, 130)
    }
    @ViewBuilder private func aide(_ v: Vue) -> some View { if !v.aide.isEmpty { HStack(spacing: 18) { if !v.aide_geste.isEmpty { Signe(g: v.aide_geste, manette: etat.manette, encre: encre) }; Text(v.aide).font(Lettres.jeu(32, 700)) }.foregroundStyle(.white).padding(.horizontal, 30).padding(.vertical, 14).background(encre.opacity(0.72), in: Capsule()).frame(maxHeight: .infinity, alignment: .bottom).padding(.bottom, 60).transition(.opacity) } }
}

/// Un mot qui grossit, monte, puis s'efface, là où c'est arrivé
private struct EnvolVue: View {
    let e: Envol, encre: Color
    @State private var vu = false
    @State private var parti = false
    var body: some View {
        Text(e.texte).font(Lettres.jeu(e.gros ? 76 : 46, 900)).foregroundStyle(e.alerte ? Color(hexa: "#ff8aa0") : e.gros ? Color(hexa: "#ffe14d") : .white).shadow(color: encre, radius: 2, y: 2).shadow(color: encre.opacity(0.8), radius: 10)
            .scaleEffect(vu ? 1 : 0.4).opacity(parti ? 0 : vu ? 1 : 0).position(x: e.x * 1920, y: e.y * 1080 - (parti ? 46 : 0))
            .onAppear { withAnimation(.spring(response: 0.25, dampingFraction: 0.55)) { vu = true }; withAnimation(.easeIn(duration: 0.3).delay(0.68)) { parti = true } }
    }
}

/// Un compteur : une icône et un nombre, ou une rangée d'icônes pleines et vides
private struct CapsuleVue: View {
    let c: Capsule_, encre: Color, vif: Color
    private static let icones: [String: (String, String)] = ["coeur": ("heart.fill", "#ff5474"), "grelot": ("bell.fill", "#ffbf3a"), "fleur": ("camera.macro", "#ff8fb5"), "avion": ("paperplane.fill", "#ffffff"), "anneau": ("circle.dashed", "#ffe08a"), "feuille": ("leaf.fill", "#b9ee5c"), "planche": ("skateboard.fill", "#ff9a5c"), "etoile": ("star.fill", "#ffc93c"), "bulle": ("bubbles.and.sparkles.fill", "#f7a6c4"), "fruit": ("carrot.fill", "#ff9a5e"), "chenille": ("ladybug.fill", "#d5e86a"), "papillon": ("sparkles", "#ff9ad0")]
    var body: some View {
        let i = Self.icones[c.icone]
        HStack(spacing: 14) {
            if let s = c.sur, c.icone != "point" { ForEach(0..<s[1], id: \.self) { k in image(i).foregroundStyle(k < s[0] ? Color(hexa: i?.1 ?? "#ffffff") : .white.opacity(0.28)).scaleEffect(k < s[0] ? 1 : 0.82).animation(.spring(response: 0.4, dampingFraction: 0.5), value: s[0]) } }
            else { if i != nil { image(i).foregroundStyle(Color(hexa: i!.1)) }
                VStack(alignment: .leading, spacing: 0) { if let t = c.sous, !t.isEmpty { Text(t).font(Lettres.jeu(23, 700)).opacity(0.85) }; if !c.texte.isEmpty { Text(c.texte).font(Lettres.jeu(48, 900)).contentTransition(.numericText()) } }
                if let p = c.part { Capsule().fill(.white.opacity(0.22)).frame(width: 230, height: 22).overlay(alignment: .leading) { Capsule().fill(c.icone == "papillon" ? Color(hexa: "#ff9ad0") : vif).frame(width: max(22, 230 * p), height: 22) }.animation(.easeOut(duration: 0.3), value: p) }
                if let s = c.sur { VStack(spacing: 8) { ForEach(0..<s[1], id: \.self) { k in Circle().fill(k < s[0] ? vif : .white.opacity(0.28)).frame(width: 17, height: 17) } } } }
        }.foregroundStyle(.white).padding(.horizontal, 28).padding(.vertical, 13).background(encre.opacity(0.66), in: Capsule()).shadow(color: encre.opacity(0.3), radius: 10, y: 5)
    }
    private func image(_ i: (String, String)?) -> some View { Image(systemName: i?.0 ?? "circle.fill").font(.system(size: 36, weight: .bold)) }
}

private struct FicheVue: View {
    let f: Fiche, encre: Color, vif: Color, manette: Bool
    var body: some View {
        ZStack(alignment: .leading) {
            LinearGradient(colors: [encre.opacity(0.9), encre.opacity(0.62), .clear], startPoint: .leading, endPoint: .init(x: 0.82, y: 0.5))
            VStack(alignment: .leading, spacing: 24) {
                Text(f.titre).font(Lettres.jeu(108, 900)).foregroundStyle(vif)
                if !f.lignes.isEmpty { VStack(alignment: .leading, spacing: 4) { ForEach(f.lignes, id: \.self) { Text($0).font(Lettres.jeu(36, 700)) } } }
                if !f.bilan.isEmpty { VStack(alignment: .leading, spacing: 14) { ForEach(Array(f.bilan.enumerated()), id: \.offset) { _, b in HStack(spacing: 20) { Etoile(oui: b.oui, t: 48); Text(b.texte).font(Lettres.jeu(38, 800)) }.opacity(b.oui ? 1 : 0.6) } } }
                if !f.gestes.isEmpty { VStack(alignment: .leading, spacing: 14) { ForEach(f.gestes.filter { manette || Signe.telecommande($0[0]) }, id: \.self) { g in HStack(spacing: 20) { Signe(g: g[0], manette: manette, encre: encre); Text(g[1]).font(Lettres.jeu(31, 600)) } } } }
                if !f.record.isEmpty { Text(f.record).font(Lettres.jeu(32, 800)).foregroundStyle(vif) }
                VStack(alignment: .leading, spacing: 20) { ForEach(Array(f.rangs.enumerated()), id: \.offset) { i, r in HStack(spacing: 20) { ForEach(Array(r.enumerated()), id: \.element.id) { j, b in BoutonVue(b: b, ici: f.foyer == [i, j], encre: encre, vif: vif) } } } }.padding(.top, 10)
            }.foregroundStyle(.white).padding(.leading, 110).padding(.vertical, 60)
        }
    }
}
private struct BoutonVue: View {
    let b: Bouton, ici: Bool, encre: Color, vif: Color
    private static let icones = ["soleil": "sun.max.fill", "couchant": "sunset.fill", "lune": "moon.stars.fill"]
    var body: some View {
        VStack(spacing: 8) {
            HStack(spacing: 14) { if let i = b.icone.flatMap({ Self.icones[$0] }) { Image(systemName: i).font(.system(size: 32, weight: .bold)) }; Text(b.texte).font(Lettres.jeu(b.choix ? 31 : 36, 800)) }
            if let e = b.etoiles { HStack(spacing: 5) { ForEach(0..<3, id: \.self) { Etoile(oui: e >> $0 & 1 == 1, t: 23, clair: ici || b.choisi) } } }
        }
        .frame(minWidth: b.choix ? 170 : 0).padding(.horizontal, b.choix ? 18 : 38).padding(.vertical, b.choix ? 15 : 19)
        .foregroundStyle(ici || b.choisi ? encre : .white).background(ici ? (b.principal ? vif : .white) : b.choisi ? .white.opacity(0.78) : .white.opacity(0.18), in: RoundedRectangle(cornerRadius: b.choix ? 26 : 60, style: .continuous))
        .scaleEffect(ici ? 1.09 : 1).shadow(color: .black.opacity(ici ? 0.35 : 0), radius: 18, y: 10).animation(.spring(response: 0.28, dampingFraction: 0.62), value: ici)
        .accessibilityElement(children: .combine).accessibilityAddTraits(ici ? [.isButton, .isSelected] : .isButton)
    }
}
private struct Etoile: View { let oui: Bool, t: CGFloat; var clair = false; var body: some View { Image(systemName: "star.fill").font(.system(size: t, weight: .bold)).foregroundStyle(oui ? Color(hexa: "#ffb52e") : clair ? .black.opacity(0.18) : .white.opacity(0.28)) } }

/// Le geste, tel qu'on le fait avec ce qu'on tient : télécommande ou manette
private struct Signe: View {
    let g: String, manette: Bool, encre: Color
    /// X et Y n'existent que sur une manette
    static func telecommande(_ g: String) -> Bool { !["x", "y"].contains(g) }
    var body: some View { Group { switch (g, manette) {
        case ("manche", true): signe("l.joystick.fill"); case ("cote", true): signe("l.joystick.tilt.right.fill"); case ("manche", false): signe("dpad.fill"); case ("cote", false): signe("arrow.left.and.right")
        case ("etoile", _): image("star.fill", "#ffd23e"); case ("myrtille", _): image("circle.fill", "#8ea2ff"); case ("citron", _): image("oval.fill", "#fff04a")
        case ("a", false): mot("Clic"); case ("b", false): signe("playpause.fill"); default: signe("\(g).circle.fill") } }.frame(minWidth: 74) }
    private func signe(_ n: String) -> some View { Image(systemName: n).font(.system(size: 38, weight: .bold)) }
    private func image(_ n: String, _ c: String) -> some View { signe(n).foregroundStyle(Color(hexa: c)) }
    private func mot(_ t: String) -> some View { Text(t).font(Lettres.jeu(27, 800)).foregroundStyle(encre).padding(.horizontal, 14).padding(.vertical, 5).background(.white, in: Capsule()) }
}
