// L'accueil : le jeu regardé remplit le haut de l'écran, les rangées défilent dessous. Ce qu'elles contiennent est dans Rangees.swift.
import SwiftUI

struct Accueil: View {
    @ObservedObject var choix: Choix
    @FocusState private var ici: String?
    @State private var vu: Jeu? = nil
    @State private var cherche = UserDefaults.standard.bool(forKey: "recherche") // pour les essais : -recherche YES
    private static let sons = [("music.note", "Musique et sons"), ("speaker.wave.2.fill", "Sons du jeu"), ("speaker.slash.fill", "Pas de son")]
    private var premier: String? { choix.rangees.first.flatMap { r in r.jeux.first.map { "\(r.id)/\($0.nom)" } } }
    var body: some View {
        ZStack(alignment: .topLeading) {
            fond
            if let j = vu ?? choix.rangees.first?.jeux.first { titre(j).padding(.leading, 80).padding(.top, 150) }
            VStack(spacing: 0) {
                barre.padding(.horizontal, 80).padding(.top, 50).focusSection(); Spacer(minLength: 0)
                ScrollViewReader { s in
                    ScrollView(.vertical, showsIndicators: false) {
                        LazyVStack(alignment: .leading, spacing: 0) { ForEach(choix.rangees) { r in rangee(r).id(r.id) } }.scrollTargetLayout().padding(.bottom, 200)
                    }
                    .scrollTargetBehavior(.viewAligned).frame(height: 540)
                    // la rangée d'où l'on vient s'efface sous le titre du jeu
                    .mask(LinearGradient(stops: [.init(color: .clear, location: 0), .init(color: .black, location: 0.035), .init(color: .black, location: 1)], startPoint: .top, endPoint: .bottom))
                    .onChange(of: ici) { _, n in suivre(n, s) }
                }
            }
        }
        .ignoresSafeArea().defaultFocus($ici, premier)
        .fullScreenCover(isPresented: $cherche) { RechercheVue(choix: choix) }
        .task { for j in Jeu.tous { _ = await Vignettes.lire(j.nom) } }
    }
    private func suivre(_ n: String?, _ s: ScrollViewProxy) {
        guard let p = n?.split(separator: "/"), p.count == 2, let j = Jeu.tous.first(where: { $0.nom == p[1] }) else { return }
        withAnimation(.easeInOut(duration: 0.3)) { s.scrollTo(String(p[0]), anchor: .top) }; if j != vu { withAnimation(.easeOut(duration: 0.35)) { vu = j } }
    }
    private var barre: some View {
        HStack(spacing: 28) {
            Text("La Récré").font(Lettres.titre(58)).foregroundStyle(.white).shadow(color: .black.opacity(0.35), radius: 12, y: 4); Spacer()
            Button { cherche = true } label: { Label("Rechercher", systemImage: "magnifyingglass").font(Lettres.texte(28)) }.focused($ici, equals: "chercher")
            Button { if let j = Jeu.tous.filter({ $0 != vu }).randomElement() { choix.ouvrir(j) } } label: { Label("Au hasard", systemImage: "dice.fill").font(Lettres.texte(28)) }.focused($ici, equals: "hasard")
            Button { choix.changerSon() } label: { Label(Self.sons[choix.son].1, systemImage: Self.sons[choix.son].0).font(Lettres.texte(28)) }.focused($ici, equals: "son")
        }
    }
    private func titre(_ j: Jeu) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(j.titre).font(Lettres.titre(104)).foregroundStyle(j.couleur).shadow(color: .black.opacity(0.4), radius: 16, y: 6)
            Text(j.tags.joined(separator: "  ·  ")).font(Lettres.texte(26, 700)).foregroundStyle(j.couleur)
            Text(j.texte).font(Lettres.texte(34)).foregroundStyle(.white).lineLimit(3).frame(maxWidth: 860, alignment: .leading).fixedSize(horizontal: false, vertical: true)
            if let r = choix.record(j) { Text(r).font(Lettres.texte(26, 700)).foregroundStyle(.white.opacity(0.8)) }
            if choix.favoris.isEmpty { Label("Appui long sur un jeu : l’ajouter aux favoris", systemImage: "heart").font(Lettres.texte(23)).foregroundStyle(.white.opacity(0.65)) }
        }.id(j.nom).transition(.opacity)
    }
    private func rangee(_ r: Rangee) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            if !r.titre.isEmpty { Text(r.titre).font(Lettres.titre(34)).foregroundStyle(.white).shadow(color: .black.opacity(0.4), radius: 8, y: 2).padding(.leading, 80).padding(.top, 20) }
            ScrollView(.horizontal, showsIndicators: false) {
                LazyHStack(spacing: 45) { ForEach(r.jeux) { j in CarteJeu(j: j, choix: choix, neuf: r.id != "nouveaux" && choix.nouveaux.contains(j.nom), coeur: r.id != "favoris" && choix.aime(j)).focused($ici, equals: "\(r.id)/\(j.nom)") } }.padding(.horizontal, 80).padding(.vertical, 26)
            }.scrollClipDisabled()
        }.focusSection()
    }
    private var fond: some View {
        let j = vu ?? choix.rangees.first?.jeux.first, encre = j?.encre ?? .black
        return ZStack {
            Color(hexa: "#4a2016")
            if let j, let i = j.vignette { Image(uiImage: i).resizable().scaledToFill().frame(width: 1920, height: 1080).clipped().offset(x: 180).id(j.nom).transition(.opacity) }
            LinearGradient(stops: [.init(color: encre, location: 0.1), .init(color: encre.opacity(0.9), location: 0.2), .init(color: encre.opacity(0.35), location: 0.5), .init(color: .clear, location: 0.8)], startPoint: .leading, endPoint: .trailing)
            LinearGradient(stops: [.init(color: encre.opacity(0.35), location: 0), .init(color: .clear, location: 0.2), .init(color: .clear, location: 0.35), .init(color: encre.opacity(0.9), location: 0.68), .init(color: encre, location: 1)], startPoint: .top, endPoint: .bottom)
        }.frame(width: 1920, height: 1080).clipped()
    }
}

/// Une carte : clic pour jouer, clic long pour mettre en favori
struct CarteJeu: View {
    let j: Jeu; @ObservedObject var choix: Choix; var neuf = false, coeur = false
    @State private var image: UIImage?
    var body: some View {
        Button { choix.ouvrir(j) } label: {
            ZStack(alignment: .topTrailing) {
                j.couleur.opacity(0.5); if let i = image ?? Vignettes.prete(j.nom) { Image(uiImage: i).resizable().scaledToFill() }
            }.frame(width: 316, height: 198).clipped()
            .overlay(alignment: .topLeading) { if neuf { Text("Nouveau").font(Lettres.texte(19, 800)).foregroundStyle(j.encre).padding(.horizontal, 12).padding(.vertical, 5).background(j.couleur, in: Capsule()).padding(10) } }
            .overlay(alignment: .topTrailing) { if coeur { Image(systemName: "heart.fill").font(.system(size: 24, weight: .bold)).foregroundStyle(Color(hexa: "#ff5474")).padding(9).background(.white, in: Circle()).padding(10) } }
        }
        .buttonStyle(.card).accessibilityLabel("\(j.titre). \(j.texte)")
        .contextMenu { Button { choix.ouvrir(j) } label: { Label("Jouer", systemImage: "play.fill") }; Button { choix.basculer(j) } label: { choix.aime(j) ? Label("Retirer des favoris", systemImage: "heart.slash") : Label("Ajouter aux favoris", systemImage: "heart") } }
        .task { if image == nil { image = await Vignettes.lire(j.nom) } }
    }
}

/// La recherche : le clavier et la dictée sont ceux de l'Apple TV, les jeux trouvés changent à chaque lettre
struct RechercheVue: View {
    @ObservedObject var choix: Choix
    @State private var texte = UserDefaults.standard.string(forKey: "cherche") ?? "" // pour les essais : -cherche chat
    private var trouves: [Jeu] { let t = texte.trimmingCharacters(in: .whitespaces); return t.isEmpty ? Jeu.tous : choix.recherche.chercher(t).compactMap { n in Jeu.tous.first { $0.nom == n } } }
    var body: some View {
        let l = trouves
        NavigationStack {
            ScrollView(.vertical, showsIndicators: false) {
                VStack(alignment: .leading, spacing: 34) {
                    if l.isEmpty { Text("Rien trouvé. Et si tu essayais…").font(Lettres.texte(32)).foregroundStyle(.white) }
                    LazyVGrid(columns: Array(repeating: GridItem(.fixed(316), spacing: 45), count: 5), spacing: 46) { ForEach(l.isEmpty ? Array(Jeu.tous.prefix(5)) : l) { j in VStack(spacing: 20) { CarteJeu(j: j, choix: choix, neuf: choix.nouveaux.contains(j.nom), coeur: choix.aime(j)); Text(j.titre).font(Lettres.titre(27)).foregroundStyle(j.couleur) } } }
                }.padding(.vertical, 40).frame(maxWidth: .infinity)
            }.scrollClipDisabled()
            .searchable(text: $texte, prompt: "Un jeu, un animal, une envie…").background(Color(hexa: "#2a1712").ignoresSafeArea())
        }
    }
}
