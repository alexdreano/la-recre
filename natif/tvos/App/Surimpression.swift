// Ce qu'un jeu demande de montrer par-dessus son image : fiches, tableau de bord, annonces. Le salon décide de tout, y compris du bouton choisi ; ici, on dessine.
import SwiftUI

struct Bouton: Decodable, Equatable { let id, texte: String; let principal, choix, choisi: Bool; let etoiles: Int?; let icone, image, sous, couleur: String?; let ferme: Bool? }
struct Bilan: Decodable, Equatable { let oui: Bool, texte: String; init(from d: Decoder) throws { var c = try d.unkeyedContainer(); oui = try c.decode(Bool.self); texte = try c.decode(String.self) } }
struct Fiche: Decodable, Equatable { let titre: String, lignes: [String], gestes: [[String]], bilan: [Bilan], record: String, images: [String]?, rangs: [[Bouton]], foyer: [Int] }
struct Capsule_: Decodable, Equatable { let place, icone, texte: String; let sur: [Int]?; let part: Double?; let sous, teinte, image: String?; let images: [String]? }
struct Jauge_: Decodable, Equatable { let v: Double, bien, parfait: [Double], x, y: Double }
struct Mot: Decodable, Equatable { let texte: String, gros: Bool, rang: Int }
struct Envol: Decodable, Equatable, Identifiable { let texte: String, gros, alerte: Bool, x, y: Double, rang: Int; var id: Int { rang } }
struct Voile: Decodable, Equatable { let couleur: String, force: Double; init(from d: Decoder) throws { var c = try d.unkeyedContainer(); couleur = try c.decode(String.self); force = try c.decode(Double.self) } }
struct Point_: Decodable, Equatable { let x, y: Double, couleur: String, moi: Bool; init(from d: Decoder) throws { var c = try d.unkeyedContainer(); x = try c.decode(Double.self); y = try c.decode(Double.self); couleur = try c.decode(String.self); moi = try c.decode(Bool.self) } }
struct Plan: Decodable, Equatable { let tour: [Double], points: [Point_] }
struct Main: Decodable, Equatable { let x, y: Double, tient: Bool }
struct Etiquette: Decodable, Equatable { let texte: String, x, y: Double, couleur: String, part: Double?, image, icone: String?, vise: Bool? }
struct Objet: Decodable, Equatable { let image: String, vise, pris: Bool, texte: String?, ferme: Bool? }
struct Anneau: Decodable, Equatable { let x, y, taille: Double, couleur, texte: String }
struct Dialogue: Decodable, Equatable { let image, nom, texte: String }
struct Contour: Decodable, Equatable { let points: [Double], couleur: String }
struct Vue: Decodable, Equatable { let phase: String, fiche: Fiche?, capsules: [Capsule_], mot: Mot?, aide: String, aide_geste: String, envols: [Envol], voile: Voile?, main: Main?, etiquettes: [Etiquette]?, iris, croix: Bool, jauge: Jauge_?, carte: Plan?, contours: [Contour]?, etagere: [Objet]?, anneau: Anneau?, dialogue: Dialogue? }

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
                if let l = v.contours { ContoursVue(l: l) }
                if let l = v.etiquettes { ForEach(Array(l.enumerated()), id: \.offset) { _, e in EtiquetteVue(e: e, encre: encre) } }
                if let l = v.etagere, v.fiche == nil { EtagereVue(l: l, encre: encre, vif: etat.jeu.couleur).transition(.move(edge: .bottom).combined(with: .opacity)) }
                ForEach(v.envols) { EnvolVue(e: $0, encre: encre) }
                if v.phase == "jeu" || v.phase == "choix" { tableau(v).transition(.move(edge: .top).combined(with: .opacity)); aide(v); if let p = v.carte { PlanVue(p: p, encre: encre).frame(width: 250, height: 250).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomTrailing).padding(.trailing, 80).padding(.bottom, 60) } }
                if let f = v.fiche { FicheVue(f: f, encre: encre, vif: etat.jeu.couleur, manette: etat.manette).transition(.move(edge: .leading).combined(with: .opacity)) }
            }
            if let v = etat.vue, etat.pret, let j = v.jauge, v.fiche == nil { JaugeVue(j: j, encre: encre) }
            if let v = etat.vue, etat.pret { IrisVue(ferme: v.iris, encre: encre); if let m = v.main, v.fiche == nil, !v.iris { Image(systemName: m.tient ? "hand.point.up.left.fill" : "hand.point.up.left").font(.system(size: 62, weight: .bold)).foregroundStyle(.white).shadow(color: encre, radius: 3).shadow(color: encre.opacity(0.7), radius: 12).scaleEffect(m.tient ? 0.86 : 1, anchor: .topLeading).animation(.easeOut(duration: 0.1), value: m.tient).position(x: m.x * 1920 + 24, y: m.y * 1080 + 30) } }
            if let v = etat.vue, etat.pret {
                if let a = v.anneau { AnneauVue(a: a) }
                if let d = v.dialogue { DialogueVue(d: d, encre: encre).id(d.texte).transition(.move(edge: .bottom).combined(with: .opacity)) }
                if let m = v.mot { Text(m.texte).font(Lettres.jeu(m.gros ? 118 : 60, 900)).foregroundStyle(m.gros ? .white : Color(hexa: "#fff3b0")).shadow(color: encre.opacity(0.75), radius: 3, y: 3).shadow(color: encre.opacity(0.6), radius: 22, y: 6).multilineTextAlignment(.center).id(m.rang).transition(.scale(scale: 0.7).combined(with: .opacity)).frame(maxHeight: .infinity, alignment: .top).padding(.top, 210) }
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
    @ViewBuilder private func aide(_ v: Vue) -> some View { if !v.aide.isEmpty { HStack(spacing: 18) { if !v.aide_geste.isEmpty { Signe(g: v.aide_geste, manette: etat.manette, encre: encre) }; Text(v.aide).font(Lettres.jeu(32, 700)).multilineTextAlignment(.center) }.foregroundStyle(.white).padding(.horizontal, 30).padding(.vertical, 14).background(encre.opacity(0.72), in: RoundedRectangle(cornerRadius: 36)).padding(.horizontal, 220).frame(maxHeight: .infinity, alignment: .bottom).padding(.bottom, (v.etagere ?? []).isEmpty ? 60 : 166).transition(.opacity) } }
}

/// Une jauge debout : la zone qui convient, la zone parfaite, et le repère
private struct JaugeVue: View {
    let j: Jauge_, encre: Color
    var body: some View {
        let h: CGFloat = 260, zone = { (a: [Double], c: String) in Capsule().fill(Color(hexa: c)).frame(width: 30, height: max(6, h * (a[1] - a[0]))).offset(y: -h * a[0]) }
        ZStack(alignment: .bottom) { Capsule().fill(encre.opacity(0.85)).frame(width: 46, height: h + 16).offset(y: 8); zone(j.bien, "#ffd35a"); zone(j.parfait, "#57d98a"); Capsule().fill(.white).frame(width: 62, height: 12).offset(y: -h * j.v + 6).shadow(radius: 4) }.position(x: min(1840, j.x * 1920), y: j.y * 1080)
    }
}
/// Le tour et les karts, vus de haut
/// des contours en pointillés qui respirent, là où un objet irait bien
private struct ContoursVue: View {
    let l: [Contour]
    @State private var fort = false
    var body: some View {
        GeometryReader { g in ForEach(Array(l.enumerated()), id: \.offset) { _, c in
            let t = Path { p in for i in stride(from: 0, to: c.points.count - 1, by: 2) { let q = CGPoint(x: c.points[i] * g.size.width, y: c.points[i + 1] * g.size.height); if i == 0 { p.move(to: q) } else { p.addLine(to: q) } }; p.closeSubpath() }
            t.fill(Color(hexa: c.couleur).opacity(0.22)); t.stroke(Color(hexa: c.couleur), style: StrokeStyle(lineWidth: 5, lineCap: .round, lineJoin: .round, dash: [16, 12]))
        } }.opacity(fort ? 1 : 0.55).ignoresSafeArea().allowsHitTesting(false).onAppear { withAnimation(.easeInOut(duration: 0.8).repeatForever(autoreverses: true)) { fort = true } }
    }
}
private struct PlanVue: View {
    let p: Plan, encre: Color
    var body: some View {
        Canvas { g, t in
            var c = Path(); for i in stride(from: 0, to: p.tour.count - 1, by: 2) { let q = CGPoint(x: p.tour[i] * t.width, y: p.tour[i + 1] * t.height); if i == 0 { c.move(to: q) } else { c.addLine(to: q) } }; c.closeSubpath()
            g.stroke(c, with: .color(encre.opacity(0.8)), style: StrokeStyle(lineWidth: 18, lineJoin: .round)); g.stroke(c, with: .color(.white), style: StrokeStyle(lineWidth: 10, lineJoin: .round))
            for q in p.points.reversed() { let r: CGFloat = q.moi ? 15 : 10, o = CGRect(x: q.x * t.width - r, y: q.y * t.height - r, width: r * 2, height: r * 2); g.fill(Path(ellipseIn: o), with: .color(Color(hexa: q.couleur))); g.stroke(Path(ellipseIn: o), with: .color(.white), lineWidth: q.moi ? 5 : 2) }
        }
    }
}
/// Un petit mot posé sur un objet, avec sa barre
private struct EtiquetteVue: View {
    let e: Etiquette, encre: Color
    var body: some View {
        if let i = e.image, e.texte.isEmpty { bulle { ImageDeJeu(nom: i, cote: 104) } } else if let i = e.icone.flatMap({ CapsuleVue.icones[$0] }) { bulle { Image(systemName: i.0).font(.system(size: 62, weight: .bold)).foregroundStyle(Color(hexa: i.1)) } } else { mot }
    }
    /// ce que demande un personnage ; l'anneau se remplit quand on l'aide
    private func bulle<C: View>(@ViewBuilder _ c: () -> C) -> some View {
        c().frame(width: 150, height: 150).background(Color(hexa: "#fffaf0"), in: Circle()).overlay { Circle().trim(from: 0, to: e.part ?? 0).stroke(couleur, style: StrokeStyle(lineWidth: 12, lineCap: .round)).rotationEffect(.degrees(-90)) }.shadow(color: encre.opacity(0.35), radius: 12, y: 6).position(x: e.x * 1920, y: e.y * 1080)
    }
    private var mot: some View {
        VStack(spacing: 5) { if !e.texte.isEmpty { HStack(spacing: 10) { if let i = e.image { ImageDeJeu(nom: i, cote: 46) }; Text(e.texte).font(Lettres.jeu(27, 800)).foregroundStyle(.white) } }; if let p = e.part { Capsule().fill(.black.opacity(0.4)).frame(width: 96, height: 13).overlay(alignment: .leading) { Capsule().fill(couleur).frame(width: max(13, 96 * p), height: 13) } } }
            .padding(.horizontal, 14).padding(.vertical, 7).background(encre.opacity(0.7), in: RoundedRectangle(cornerRadius: 16, style: .continuous)).overlay { if e.vise == true { RoundedRectangle(cornerRadius: 16, style: .continuous).stroke(.white, lineWidth: 5) } }.scaleEffect(e.vise == true ? 1.15 : 1).position(x: e.x * 1920, y: e.y * 1080)
    }
    private var couleur: Color { Color(hexa: e.couleur.isEmpty ? "#8ff0a0" : e.couleur) }
}
/// Le cercle se referme sur le but : c'est le moment d'appuyer
private struct AnneauVue: View {
    let a: Anneau
    var body: some View {
        ZStack { Circle().stroke(.white, lineWidth: 12).frame(width: 150, height: 150); Circle().stroke(Color(hexa: a.couleur), lineWidth: 14).frame(width: 150 * a.taille, height: 150 * a.taille); Text(a.texte).font(Lettres.jeu(44, 900)).foregroundStyle(.white).offset(y: 130) }.shadow(color: .black.opacity(0.5), radius: 8).position(x: a.x * 1920, y: a.y * 1080)
    }
}
private struct DialogueVue: View {
    let d: Dialogue, encre: Color
    var body: some View {
        HStack(spacing: 34) { ImageDeJeu(nom: d.image, cote: 190).frame(width: 190); VStack(alignment: .leading, spacing: 8) { Text(d.nom).font(Lettres.jeu(36, 900)).opacity(0.75); Text(d.texte).font(Lettres.jeu(46, 700)) }.frame(maxWidth: 1040, alignment: .leading); Image(systemName: "play.fill").font(.system(size: 34)).opacity(0.6) }
            .foregroundStyle(.white).padding(.horizontal, 46).padding(.vertical, 28).background(encre.opacity(0.86), in: RoundedRectangle(cornerRadius: 50, style: .continuous)).frame(maxHeight: .infinity, alignment: .bottom).padding(.bottom, 70)
    }
}
/// Les objets à prendre, en bas de l'écran
private struct EtagereVue: View {
    let l: [Objet], encre: Color, vif: Color
    var body: some View {
        HStack(spacing: 14) { ForEach(Array(l.enumerated()), id: \.offset) { _, o in VStack(spacing: 2) { ImageDeJeu(nom: o.image, cote: o.texte == nil ? 92 : 76); if let t = o.texte { Text(t).font(Lettres.jeu(21, 800)).foregroundStyle(o.vise ? encre : .white) } }.opacity(o.ferme == true ? 0.4 : 1).frame(width: 112, height: 112).background(o.vise || o.pris ? Color.white : .white.opacity(0.3), in: RoundedRectangle(cornerRadius: 30, style: .continuous)).overlay { if o.pris { RoundedRectangle(cornerRadius: 30, style: .continuous).stroke(vif, lineWidth: 7) } }.scaleEffect(o.vise ? 1.16 : 1).animation(.spring(response: 0.28, dampingFraction: 0.6), value: o.vise) } }
            .padding(14).background(encre.opacity(0.6), in: RoundedRectangle(cornerRadius: 42, style: .continuous)).position(x: 960, y: 1002)
    }
}
/// L'écran qui se ferme en rond, puis se rouvre ailleurs
private struct IrisVue: View {
    let ferme: Bool, encre: Color
    var body: some View { Rectangle().fill(encre).overlay { Circle().frame(width: ferme ? 1 : 2400, height: ferme ? 1 : 2400).blendMode(.destinationOut) }.compositingGroup().opacity(ferme ? 1 : 0.999).animation(ferme ? .easeIn(duration: 0.36) : .easeOut(duration: 0.5), value: ferme).allowsHitTesting(false) }
}
/// Une image de `games/`, ou une case d'une planche : « chemin#case/colonnes/rangées »
struct ImageDeJeu: View {
    let nom: String, cote: CGFloat
    private static let garde = NSCache<NSString, UIImage>()
    var body: some View { if let i = Self.lire(nom) { Image(uiImage: i).resizable().scaledToFit().frame(width: cote * min(1.8, i.size.width / max(1, i.size.height)), height: cote).clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous)) } }
    /// les photos que le jeu vient de prendre : [[clé, côté, points en hexadécimal]]
    static func recevoir(_ t: String) {
        guard let l = try? JSONSerialization.jsonObject(with: Data(t.utf8)) as? [[Any]] else { return }
        for f in l { guard f.count == 3, let cle = f[0] as? String, let n = f[1] as? Int, let h = f[2] as? String else { continue }; var o = [UInt8](); o.reserveCapacity(n * n * 4); var haut: UInt8?; for c in h.utf8 { let v = c < 58 ? c - 48 : c - 87; if let a = haut { o.append(a << 4 | v); haut = nil } else { haut = v } }
            guard o.count == n * n * 4, let p = CGDataProvider(data: Data(o) as CFData), let i = CGImage(width: n, height: n, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: n * 4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.last.rawValue), provider: p, decode: nil, shouldInterpolate: true, intent: .defaultIntent) else { continue }; garde.setObject(UIImage(cgImage: i), forKey: cle as NSString) }
    }
    private static func lire(_ nom: String) -> UIImage? {
        if let i = garde.object(forKey: nom as NSString) { return i }; let p = nom.split(separator: "#"); guard let f = p.first, var i = UIImage(contentsOfFile: Jeu.dossier.appendingPathComponent(String(f)).path) else { return nil }
        if p.count > 1 { let n = p[1].split(separator: "/").compactMap { Int($0) }; if n.count == 3, n[1] > 0, n[2] > 0, let c = i.cgImage { let l = c.width / n[1], h = c.height / n[2]; if let d = c.cropping(to: CGRect(x: n[0] % n[1] * l, y: n[0] / n[1] * h, width: l, height: h)) { i = UIImage(cgImage: d) } } }
        garde.setObject(i, forKey: nom as NSString); return i
    }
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
    static let icones: [String: (String, String)] = ["robe": ("tshirt.fill", "#ffb5e0"), "bisou": ("heart.fill", "#ff6f8f"), "boutons": ("circle.grid.2x2.fill", "#e0a04a"), "couette": ("bed.double.fill", "#7a8cf0"), "lampes": ("lightbulb.slash.fill", "#e8a820"), "berce": ("arrow.left.arrow.right", "#7a6af0"), "caresse": ("hand.raised.fill", "#e09a68"), "coeur": ("heart.fill", "#ff5474"), "grelot": ("bell.fill", "#ffbf3a"), "fleur": ("camera.macro", "#ff8fb5"), "avion": ("paperplane.fill", "#ffffff"), "anneau": ("circle.dashed", "#ffe08a"), "feuille": ("leaf.fill", "#b9ee5c"), "planche": ("skateboard.fill", "#ff9a5c"), "etoile": ("star.fill", "#ffc93c"), "loin": ("figure.run", "#ffffff"), "vol": ("umbrella.fill", "#ff8fb0"), "melon": ("circle.lefthalf.filled", "#6fd05a"), "aimant": ("dot.radiowaves.left.and.right", "#ff6f7a"), "ressort": ("arrow.up.and.down", "#a8b4ff"), "bulles": ("bubble.fill", "#8fe0ff"), "chat": ("cat.fill", "#ffd83d"), "biscuit": ("circle.grid.2x2.fill", "#f0ad5c"), "lune": ("moon.fill", "#fff0b8"), "bruit": ("ear.fill", "#ffffff"), "reveil": ("eye.fill", "#ff5f7a"), "casque": ("shield.fill", "#ffd86a"), "couteau": ("fork.knife", "#e6f0f8"), "cube": ("cube.fill", "#fff6e6"), "place": ("flag.checkered", "#ffffff"), "tour": ("arrow.triangle.2.circlepath", "#8fe3ff"), "piment": ("flame.fill", "#ff4a3d"), "ballon": ("soccerball", "#ffffff"), "confiture": ("drop.fill", "#e8307a"), "protection": ("shield.lefthalf.filled", "#8fe3ff"), "sous": ("centsign.circle.fill", "#ffc24a"), "ravi": ("face.smiling.fill", "#ffb45c"), "maison": ("house.fill", "#ff7f6a"), "gant": ("hand.raised.fill", "#8fb4ff"), "flamme": ("flame.fill", "#ff8a2a"), "note": ("music.note", "#ffb92b"), "manche": ("circle.fill", "#ffe14d"), "coupe": ("trophy.fill", "#ffc83a"), "drapeau": ("flag.fill", "#ff5f4a"), "maillet": ("figure.golf", "#ffffff"), "joueur": ("person.fill", "#8fe3ff"), "elan": ("bolt.fill", "#ffc93c"), "tasse": ("cup.and.saucer.fill", "#ffffff"), "lampion": ("lightbulb.fill", "#ffc24a"), "oeil": ("eye.fill", "#ffffff"), "cloche": ("bell.fill", "#ffb45c"), "sourire": ("face.smiling.fill", "#ffffff"), "piece": ("star.circle.fill", "#ffc24a"), "bille": ("circle.fill", "#e8eefc"), "manege": ("tent.fill", "#ff86c8"), "canard": ("bird.fill", "#ffd257"), "boites": ("shippingbox.fill", "#4db4ff"), "rampe": ("point.topleft.down.to.point.bottomright.curvepath.fill", "#3fe0bd"), "roue": ("circle.hexagongrid.fill", "#ff9540"), "pinceau": ("paintpalette.fill", "#ffffff"), "monde": ("globe.europe.africa.fill", "#8fd8ff"), "chrono": ("stopwatch.fill", "#ffffff"), "grande": ("star.circle.fill", "#ff6fc4"), "bulle": ("bubbles.and.sparkles.fill", "#f7a6c4"), "fruit": ("carrot.fill", "#ff9a5e"), "chenille": ("ladybug.fill", "#d5e86a"), "papillon": ("sparkles", "#ff9ad0")]
    var body: some View {
        let i = Self.icones[c.icone].map { ($0.0, c.teinte ?? $0.1) }
        HStack(spacing: 14) {
            if let f = c.image { ImageDeJeu(nom: f, cote: c.place == "haut" ? 190 : 62) }
            if let l = c.images { ForEach(Array(l.enumerated()), id: \.offset) { i, f in ImageDeJeu(nom: f, cote: i == 0 ? 74 : 52).opacity(i == 0 ? 1 : 0.8) } }
            if let s = c.sur, c.icone != "point" { ForEach(0..<s[1], id: \.self) { k in image(i).foregroundStyle(k < s[0] ? Color(hexa: i?.1 ?? "#ffffff") : .white.opacity(0.28)).scaleEffect(k < s[0] ? 1 : 0.82).animation(.spring(response: 0.4, dampingFraction: 0.5), value: s[0]) } }
            else { if i != nil { image(i).foregroundStyle(Color(hexa: i!.1)) }
                VStack(alignment: .leading, spacing: 0) { if let t = c.sous, !t.isEmpty { Text(t).font(Lettres.jeu(23, 700)).opacity(0.85) }; if !c.texte.isEmpty { Text(c.texte).font(Lettres.jeu(48, 900)).contentTransition(.numericText()) } }
                if let p = c.part { Capsule().fill(.white.opacity(0.22)).frame(width: 230, height: 22).overlay(alignment: .leading) { Capsule().fill(c.teinte.map { Color(hexa: $0) } ?? (c.icone == "papillon" ? Color(hexa: "#ff9ad0") : vif)).frame(width: max(22, 230 * p), height: 22) }.animation(.easeOut(duration: 0.3), value: p) }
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
                if !f.lignes.isEmpty { VStack(alignment: .leading, spacing: 4) { ForEach(f.lignes, id: \.self) { Text($0).font(Lettres.jeu(36, 700)).fixedSize(horizontal: false, vertical: true) } }.frame(maxWidth: 1000, alignment: .leading) }
                if !f.bilan.isEmpty { VStack(alignment: .leading, spacing: 14) { ForEach(Array(f.bilan.enumerated()), id: \.offset) { _, b in HStack(spacing: 20) { Etoile(oui: b.oui, t: 48); Text(b.texte).font(Lettres.jeu(38, 800)) }.opacity(b.oui ? 1 : 0.6) } } }
                if let l = f.images { HStack(spacing: 14) { ForEach(l, id: \.self) { ImageDeJeu(nom: $0, cote: l.count > 6 ? 110 : 150) } } }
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
        if b.texte.isEmpty, b.image == nil, let t = teinte { Circle().fill(t).frame(width: 78, height: 78).overlay { Circle().stroke(.white, lineWidth: b.choisi ? 10 : 3).padding(b.choisi ? -8 : 0) }.scaleEffect(ici ? 1.25 : 1).shadow(color: .black.opacity(ici ? 0.4 : 0.15), radius: ici ? 14 : 4, y: 4).animation(.spring(response: 0.28, dampingFraction: 0.62), value: ici).accessibilityAddTraits(ici ? [.isButton, .isSelected] : .isButton) } else { plein }
    }
    private var plein: some View {
        VStack(spacing: 8) {
            if let i = b.image { ImageDeJeu(nom: i, cote: 128) }
            HStack(spacing: 14) { if b.ferme == true { Image(systemName: "lock.fill").font(.system(size: 26, weight: .bold)) }; if let i = b.icone.flatMap({ Self.icones[$0] }) { Image(systemName: i).font(.system(size: 32, weight: .bold)) }; Text(b.texte).font(Lettres.jeu(b.choix ? 31 : 36, 800)) }
            if let t = b.sous { Text(t).font(Lettres.jeu(24, 700)).opacity(0.85).multilineTextAlignment(.center).frame(maxWidth: 330) }
            if let e = b.etoiles { HStack(spacing: 5) { ForEach(0..<3, id: \.self) { Etoile(oui: e >> $0 & 1 == 1, t: 23, clair: ici || b.choisi) } } }
        }
        .frame(minWidth: b.choix || b.image != nil ? 170 : 0).padding(.horizontal, b.choix || b.image != nil ? 18 : 38).padding(.vertical, b.choix ? 15 : 19)
        .foregroundStyle(ici || b.choisi ? encre : .white).background(fond, in: RoundedRectangle(cornerRadius: b.choix ? 26 : 60, style: .continuous)).background(encre.opacity(ici || b.choisi ? 0 : 0.45), in: RoundedRectangle(cornerRadius: b.choix ? 26 : 60, style: .continuous))
        .scaleEffect(ici ? 1.09 : 1).shadow(color: .black.opacity(ici ? 0.35 : 0), radius: 18, y: 10).animation(.spring(response: 0.28, dampingFraction: 0.62), value: ici)
        .opacity(b.ferme == true ? 0.5 : 1).accessibilityElement(children: .combine).accessibilityAddTraits(ici ? [.isButton, .isSelected] : .isButton)
    }
    private var teinte: Color? { b.couleur.map { Color(hexa: $0) } }
    private var fond: Color { ici ? (b.principal ? vif : teinte ?? .white) : b.choisi ? (teinte ?? .white).opacity(0.78) : (teinte ?? .white).opacity(teinte == nil ? 0.18 : 0.34) }
}
private struct Etoile: View { let oui: Bool, t: CGFloat; var clair = false; var body: some View { Image(systemName: "star.fill").font(.system(size: t, weight: .bold)).foregroundStyle(oui ? Color(hexa: "#ffb52e") : clair ? .black.opacity(0.18) : .white.opacity(0.28)) } }

/// Le geste, tel qu'on le fait avec ce qu'on tient : télécommande ou manette
private struct Signe: View {
    let g: String, manette: Bool, encre: Color
    /// X et Y n'existent que sur une manette
    static func telecommande(_ g: String) -> Bool { !["x", "y"].contains(g) }
    var body: some View { Group { switch (g, manette) {
        case ("manche", true): signe("l.joystick.fill"); case ("cote", true): signe("l.joystick.tilt.right.fill"); case ("manche", false): signe("dpad.fill"); case ("cote", false): signe("arrow.left.and.right"); case ("croix", _): signe("dpad.fill"); case ("vertical", _): signe("arrow.up.and.down"); case ("retour", _): signe("chevron.backward.circle.fill"); case ("haut", _): signe("arrow.up"); case ("bas", _): signe("arrow.down")
        case ("etoile", _): image("star.fill", "#ffd23e"); case ("myrtille", _): image("circle.fill", "#8ea2ff"); case ("citron", _): image("oval.fill", "#fff04a")
        case ("a", false): mot("Clic"); case ("b", false): signe("playpause.fill"); default: signe("\(g).circle.fill") } }.frame(minWidth: 74) }
    private func signe(_ n: String) -> some View { Image(systemName: n).font(.system(size: 38, weight: .bold)) }
    private func image(_ n: String, _ c: String) -> some View { signe(n).foregroundStyle(Color(hexa: c)) }
    private func mot(_ t: String) -> some View { Text(t).font(Lettres.jeu(27, 800)).foregroundStyle(encre).padding(.horizontal, 14).padding(.vertical, 5).background(.white, in: Capsule()) }
}
