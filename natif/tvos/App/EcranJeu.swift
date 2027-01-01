// Un jeu ouvert : une couche Metal que le salon dessine, et par-dessus ce que dit sa `Vue`.
import GameController
import Metal
import SwiftUI

/// elle prend le foyer : sans lui, l'écran ne recevrait aucune pression
private final class CoucheMetal: UIView { override class var layerClass: AnyClass { CAMetalLayer.self }; override var canBecomeFocused: Bool { true } }

/// Simulateur seulement : voir PafMoteur.swift. wgpu essaie les commandes indirectes de Metal, que le simulateur annonce puis punit en fermant l'application ; on répond « aucune »
private let sansCommandesIndirectes: Void = {
    #if targetEnvironment(simulator)
    guard let d = MTLCreateSystemDefaultDevice(), let c = object_getClass(d), let m = class_getInstanceMethod(c, NSSelectorFromString("newIndirectCommandBufferWithDescriptor:maxCommandCount:options:")) else { return }
    let rien: @convention(block) (AnyObject, AnyObject, UInt, UInt) -> AnyObject? = { _, _, _, _ in nil }; method_setImplementation(m, imp_implementationWithBlock(rien))
    #endif
}()

final class EcranJeu: GCEventViewController {
    var fini: () -> Void = {}
    private let jeu: Jeu, etat = EtatJeu(), commandes = Commandes(), vue = CoucheMetal()
    private var salon: OpaquePointer?, horloge: CADisplayLink?, avant: CFTimeInterval = 0, images = 0, lentes: [Int] = [], parti = false, dehors: [NSObjectProtocol] = []

    init(_ j: Jeu) { jeu = j; super.init(nibName: nil, bundle: nil); etat.jeu = j }
    @available(*, unavailable) required init?(coder: NSCoder) { fatalError() }

    override func viewDidLoad() {
        super.viewDidLoad(); _ = sansCommandesIndirectes; view.backgroundColor = .black
        vue.frame = view.bounds; vue.autoresizingMask = [.flexibleWidth, .flexibleHeight]; view.addSubview(vue)
        let s = UIHostingController(rootView: Surimpression(etat: etat)); s.view.backgroundColor = .clear; s.view.isUserInteractionEnabled = false; addChild(s); s.view.frame = view.bounds; s.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]; view.addSubview(s.view); s.didMove(toParent: self)
        let n = NotificationCenter.default
        dehors = [n.addObserver(forName: UIApplication.willResignActiveNotification, object: nil, queue: .main) { [weak self] _ in self?.quitterEcran() }, n.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { [weak self] _ in self?.revenir() }, n.addObserver(forName: .GCControllerDidDisconnect, object: nil, queue: .main) { [weak self] _ in if let p = self?.salon { salon_pause(p) } }]
        ouvrir()
    }
    deinit { for d in dehors { NotificationCenter.default.removeObserver(d) } }
    override var canBecomeFirstResponder: Bool { true }
    override var preferredFocusEnvironments: [UIFocusEnvironment] { [vue] }
    override func viewDidAppear(_ a: Bool) { super.viewDidAppear(a); becomeFirstResponder(); UIApplication.shared.isIdleTimerDisabled = true }
    override func viewWillDisappear(_ a: Bool) { super.viewWillDisappear(a); UIApplication.shared.isIdleTimerDisabled = false }

    private func ouvrir() {
        let c = vue.layer as! CAMetalLayer, k = UIScreen.main.nativeScale, t = CGSize(width: view.bounds.width * k, height: view.bounds.height * k); c.contentsScale = k; c.drawableSize = t; c.isOpaque = true
        let couche = UInt(bitPattern: Unmanaged.passUnretained(c).toOpaque()), nom = jeu.nom, garde = Garde.json, son = Sono.commune.salon, dossier = Jeu.dossier.path
        // une à trois secondes de travail : hors du fil principal, pour que l'image d'attente reste vivante. La vue est retenue jusqu'au bout
        DispatchQueue.global(qos: .userInitiated).async { [self] in
            var e: UnsafeMutablePointer<CChar>?; let debut = CACurrentMediaTime()
            let p = salon_ouvrir(UnsafeMutableRawPointer(bitPattern: couche), UInt32(t.width), UInt32(t.height), nom, dossier, garde, son, &e), erreur = prendre(e)
            DispatchQueue.main.async { [self] in
                guard let p else { print("salon :", nom, erreur); etat.erreur = "Ce jeu n’a pas pu s’ouvrir sur cette Apple TV."; return }
                if parti { salon_fermer(p); return }; salon = p; print("salon : \(nom) ouvert en \(String(format: "%.1f", CACurrentMediaTime() - debut)) s, \(prendre(salon_cadence(p)))")
                if UserDefaults.standard.object(forKey: "robot") != nil { DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { [weak self] in if let p = self?.salon { salon_robot(p, UserDefaults.standard.double(forKey: "robot")) } } }
                let h = CADisplayLink(target: self, selector: #selector(image)); h.preferredFrameRateRange = CAFrameRateRange(minimum: 30, maximum: 60, preferred: 60); h.add(to: .main, forMode: .common); horloge = h; if UIApplication.shared.applicationState != .active { quitterEcran() }
            }
        }
    }

    @objc private func image(_ h: CADisplayLink) {
        guard let p = salon else { return }; let t = h.timestamp, dt = avant > 0 ? t - avant : 0; avant = t
        if images < 600, dt > 0.05 { lentes.append(Int(dt * 1000)) } // les premières secondes, pendant que la carte finit de préparer le reste
        // une seule source à la fois : les boutons du système ne servent que si aucune télécommande ni manette ne se lit directement (au simulateur) ; sinon B, sur une manette, compterait aussi comme Retour
        let systeme = GCController.controllers().isEmpty; if controllerUserInteractionEnabled != systeme { controllerUserInteractionEnabled = systeme }
        commandes.lire(p); if etat.manette != commandes.manette { etat.manette = commandes.manette }
        let bon = salon_image(p, dt); images += 1; Sono.commune.servir()
        if let v = salon_vue(p) { etat.lire(prendre(v)); commandes.enPartie = etat.vue?.phase == "jeu"; commandes.croix = etat.vue?.croix ?? false }
        if let f = salon_photos(p) { ImageDeJeu.recevoir(prendre(f)) }
        if let g = salon_garder(p), let l = try? JSONSerialization.jsonObject(with: Data(prendre(g).utf8)) as? [[String]] { Garde.ecrire(l) }
        if !etat.pret, bon { withAnimation(.easeOut(duration: 0.4)) { etat.pret = true } }
        if images % 600 == 0 { print("salon : \(jeu.nom), \(prendre(salon_cadence(p)))\(images == 600 ? ", images de plus de 50 ms au début : \(lentes)" : "")") }
        if salon_parti(p) { return fermer() }
        if images % 30 == 0 { let e = prendre(salon_perdue(p)); if !e.isEmpty { print("salon : carte graphique perdue,", e); fermer() } }
    }
    private func fermer() { guard !parti else { return }; parti = true; horloge?.invalidate(); horloge = nil; if let p = salon { salon_fermer(p) }; salon = nil; fini() }
    private func quitterEcran() { commandes.lacher(); if let p = salon { salon_pause(p); if let v = salon_vue(p) { etat.lire(prendre(v)) }; commandes.enPartie = false }; horloge?.isPaused = true; Sono.commune.arreter() }
    private func revenir() { avant = 0; horloge?.isPaused = false; Sono.commune.relancer() }

    override func pressesBegan(_ l: Set<UIPress>, with e: UIPressesEvent?) {
        // avant que le jeu soit là, ou s'il n'a pas pu s'ouvrir : Retour ramène à l'accueil
        if salon == nil { if l.contains(where: { $0.type == .menu || $0.key?.keyCode == .keyboardEscape || (etat.erreur != nil && $0.type == .select) }) { fermer() }; return }
        let reste = l.filter { !commandes.presse($0, true) }; if !reste.isEmpty { super.pressesBegan(reste, with: e) }
    }
    override func pressesEnded(_ l: Set<UIPress>, with e: UIPressesEvent?) { let reste = l.filter { !commandes.presse($0, false) }; if !reste.isEmpty, salon != nil { super.pressesEnded(reste, with: e) } }
    override func pressesCancelled(_ l: Set<UIPress>, with e: UIPressesEvent?) { for p in l { _ = commandes.presse(p, false) } }
}
