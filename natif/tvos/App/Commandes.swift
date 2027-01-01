// La télécommande et la manette, lues à chaque image et données au salon sous une seule forme.
import GameController
import UIKit

/// les numéros de `Touche` (salon/src/cadre.rs)
enum Touche: Int, CaseIterable { case gauche, droite, haut, bas, a, b, x, y, l, r, pause, retour }

final class Commandes {
    /// ce qu'appuient les boutons de la télécommande quand le système nous les donne (et le clavier, au simulateur)
    private var pressees = Set<Touche>()
    /// pressées depuis la dernière image, même déjà relâchées : un appui bref ne se perd pas
    private var breves = Set<Touche>()
    private var tenues = Set<Touche>()
    private var depart: (Float, Float)?
    private var pulsion: (Touche, Int)?
    private var clic: Touche?
    private(set) var manette = false
    var enPartie = false
    /// le jeu se joue aux quatre directions : un clic au bord en est une, même en partie
    var croix = false

    /// vrai si la pression est pour nous. Un clavier Bluetooth joue comme sur le site
    func presse(_ p: UIPress, _ bas: Bool) -> Bool {
        let t: Touche; if let k = p.key { switch k.keyCode { case .keyboardLeftArrow: t = .gauche; case .keyboardRightArrow: t = .droite; case .keyboardUpArrow: t = .haut; case .keyboardDownArrow: t = .bas; case .keyboardReturnOrEnter, .keypadEnter, .keyboardSpacebar: t = .a; case .keyboardF: t = .b; case .keyboardG: t = .x; case .keyboardV: t = .y; case .keyboardP: t = .pause; case .keyboardEscape: t = .retour; default: return false } } else { switch p.type { case .leftArrow: t = .gauche; case .rightArrow: t = .droite; case .upArrow: t = .haut; case .downArrow: t = .bas; case .select: t = .a; case .playPause: t = enPartie ? .b : .pause; case .menu: t = .retour; default: return false } }
        if bas { pressees.insert(t); breves.insert(t) } else if p.type == .playPause { pressees.subtract([.b, .pause]) } else { pressees.remove(t) }; return true
    }
    func lacher() { pressees = []; breves = []; tenues = []; depart = nil; pulsion = nil; clic = nil }

    func lire(_ salon: OpaquePointer) {
        var t = pressees.union(breves), x: Float = 0, y: Float = 0; breves = []
        if !t.isEmpty { manette = false }
        for c in GCController.controllers() {
            if let g = c.extendedGamepad {
                var m = Set<Touche>(); for (b, k) in [(g.dpad.left, .gauche), (g.dpad.right, .droite), (g.dpad.up, .haut), (g.dpad.down, .bas), (g.buttonA, .a), (g.buttonB, .b), (g.buttonX, .x), (g.buttonY, .y), (g.leftShoulder, .l), (g.rightShoulder, .r), (g.buttonMenu, .pause)] as [(GCControllerButtonInput, Touche)] where b.isPressed { m.insert(k) }
                let s = Self.zone(g.leftThumbstick.xAxis.value, -g.leftThumbstick.yAxis.value, 0.18, 0.92); if s != (0, 0) { (x, y) = s }; if !m.isEmpty || s != (0, 0) { manette = true }; t.formUnion(m)
            } else if let g = c.microGamepad { telecommande(g, &t, &x, &y) }
        }
        if let (k, n) = pulsion { if n > 0 { t.insert(k); pulsion = (k, n - 1) } else { pulsion = nil } }
        for k in tenues.subtracting(t) { salon_touche(salon, UInt32(k.rawValue), false) }; for k in t.subtracting(tenues) { salon_touche(salon, UInt32(k.rawValue), true) }; tenues = t; salon_manche(salon, Double(x), Double(y))
    }
    /// En partie, le pouce posé sur la surface est un manche. Dans une fiche, glisser fait un pas, et cliquer sur un bord aussi
    private func telecommande(_ g: GCMicroGamepad, _ t: inout Set<Touche>, _ x: inout Float, _ y: inout Float) {
        g.reportsAbsoluteDpadValues = true; g.allowsRotation = false; let (px, py) = (g.dpad.xAxis.value, -g.dpad.yAxis.value), pose = px != 0 || py != 0
        if pose || g.buttonA.isPressed { manette = false }; if g.buttonX.isPressed { t.insert(enPartie ? .b : .pause) }; if g.buttonMenu.isPressed { t.insert(.retour) }
        if enPartie, croix { if g.buttonA.isPressed { if clic == nil { clic = hypot(px, py) > 0.4 ? Self.sens(px, py) : .a }; t.insert(clic!) } else { clic = nil }; depart = nil; return }
        if enPartie { if pose { (x, y) = Self.zone(px, py, 0.16, 0.8) }; if g.buttonA.isPressed { t.insert(.a) }; depart = nil; clic = nil; return }
        if g.buttonA.isPressed { if clic == nil { clic = hypot(px, py) > 0.72 && t.isDisjoint(with: [.a]) ? Self.sens(px, py) : .a }; t.insert(clic!); depart = nil; return }; clic = nil
        guard pose else { depart = nil; return }; guard let d = depart else { depart = (px, py); return }; let (dx, dy) = (px - d.0, py - d.1); if hypot(dx, dy) > 0.55 { pulsion = (Self.sens(dx, dy), 2); depart = (px, py) }
    }
    private static func sens(_ x: Float, _ y: Float) -> Touche { abs(x) > abs(y) ? (x < 0 ? .gauche : .droite) : (y < 0 ? .haut : .bas) }
    /// repos au centre, plein avant le bord
    private static func zone(_ x: Float, _ y: Float, _ mort: Float, _ plein: Float) -> (Float, Float) { let l = hypot(x, y); if l < mort { return (0, 0) }; let k = min(1, (l - mort) / (plein - mort)) / l; return (x * k, y * k) }
}
