// L'accueil : le jeu regardé remplit l'écran, les autres attendent en bas.
import SwiftUI

final class Choix: ObservableObject {
    @Published var records: [String: String] = [:]
    @Published var son = Sono.commune.reglage
    var ouvrir: (Jeu) -> Void = { _ in }
    init() { relire() }
    func relire() { let g = Garde.tout; records = Dictionary(uniqueKeysWithValues: Jeu.tous.map { ($0.nom, g["\($0.cle):record"] ?? "") }) }
    func changerSon() { son = (son + 1) % 3; Sono.commune.regler(son) }
    func record(_ j: Jeu) -> String? { guard let v = records[j.nom].flatMap(Double.init), v > 0 else { return nil }; let n = v.formatted(.number.precision(.fractionLength(0)).locale(Locale(identifier: "fr_FR"))); return j.nom == "houla" ? "\(n) étoiles sur 24" : "Ton record : \(n)" }
}

struct Accueil: View {
    @ObservedObject var choix: Choix
    @FocusState private var ici: String?
    @State private var vu: Jeu? = Jeu.tous.first
    private static let sons = [("music.note", "Musique et sons"), ("speaker.wave.2.fill", "Sons du jeu"), ("speaker.slash.fill", "Pas de son")]
    var body: some View {
        ZStack(alignment: .topLeading) {
            fond
            VStack(alignment: .leading, spacing: 0) {
                HStack {
                    Text("La Récré").font(Lettres.titre(58)).foregroundStyle(.white).shadow(color: .black.opacity(0.35), radius: 12, y: 4); Spacer()
                    Button { choix.changerSon() } label: { Label(Self.sons[choix.son].1, systemImage: Self.sons[choix.son].0).font(Lettres.texte(28)) }.focused($ici, equals: "son")
                }.focusSection()
                Spacer(minLength: 0)
                if let j = vu {
                    VStack(alignment: .leading, spacing: 14) {
                        Text(j.titre).font(Lettres.titre(118)).foregroundStyle(j.couleur).shadow(color: .black.opacity(0.4), radius: 16, y: 6)
                        Text(j.texte).font(Lettres.texte(36)).foregroundStyle(.white).lineLimit(2).frame(maxWidth: 900, alignment: .leading).fixedSize(horizontal: false, vertical: true)
                        Text(choix.record(j) ?? " ").font(Lettres.texte(28, 700)).foregroundStyle(j.couleur)
                    }.id(j.nom).transition(.opacity.combined(with: .offset(y: 18)))
                }
                ScrollView(.horizontal, showsIndicators: false) {
                    LazyHStack(spacing: 44) { ForEach(Jeu.tous) { j in
                        Button { choix.ouvrir(j) } label: { Image(uiImage: j.vignette ?? UIImage()).resizable().aspectRatio(1100.0 / 688, contentMode: .fill).frame(width: 330, height: 206) }
                            .buttonStyle(.card).focused($ici, equals: j.nom).accessibilityLabel("\(j.titre). \(j.texte)")
                    } }.padding(.vertical, 44).padding(.horizontal, 80)
                }.frame(height: 294).scrollClipDisabled().padding(.horizontal, -80).focusSection()
            }.padding(.horizontal, 80).padding(.top, 50).padding(.bottom, 16)
        }
        .ignoresSafeArea().defaultFocus($ici, Jeu.tous.first?.nom)
        .onChange(of: ici) { _, n in if let j = Jeu.tous.first(where: { $0.nom == n }), j != vu { withAnimation(.easeOut(duration: 0.35)) { vu = j } } }
    }
    private var fond: some View {
        ZStack {
            Color(hexa: "#4a2016")
            if let j = vu, let i = j.vignette { Image(uiImage: i).resizable().scaledToFill().frame(width: 1920, height: 1080).clipped().id(j.nom).transition(.opacity) }
            LinearGradient(colors: [(vu?.encre ?? .black).opacity(0.92), (vu?.encre ?? .black).opacity(0.35), .clear], startPoint: .leading, endPoint: .init(x: 0.75, y: 0.5))
            LinearGradient(colors: [.clear, (vu?.encre ?? .black).opacity(0.85)], startPoint: .init(x: 0.5, y: 0.5), endPoint: .bottom)
        }.frame(width: 1920, height: 1080)
    }
}
