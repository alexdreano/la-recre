import Capacitor
import GameKit

// Game Center pour natif/pont.js : se connecter, envoyer un record, un succès, montrer le bouton de l'accueil.
// Tout est facultatif : sans compte, ou si le contrôle parental refuse Game Center, les jeux gardent leurs records sur l'appareil.
@objc(RecordsPlugin)
class RecordsPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "RecordsPlugin"
    let jsName = "Records"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "connecter", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "record", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "succes", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "bouton", returnType: CAPPluginReturnPromise)
    ]
    private var demande = false
    private var attente: [CAPPluginCall] = []

    @objc func connecter(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let joueur = GKLocalPlayer.local
            if joueur.isAuthenticated || self.demande && self.attente.isEmpty { return call.resolve(["connecte": joueur.isAuthenticated]) }
            self.attente.append(call)
            if self.demande { return }
            self.demande = true
            joueur.authenticateHandler = { [weak self] ecran, _ in
                guard let self else { return }
                if let ecran { self.bridge?.viewController?.present(ecran, animated: true); return }
                self.attente.forEach { $0.resolve(["connecte": GKLocalPlayer.local.isAuthenticated]) }
                self.attente = []
            }
        }
    }

    @objc func record(_ call: CAPPluginCall) {
        guard let classement = call.getString("classement"), let valeur = call.getInt("valeur") else { return call.reject("classement et valeur attendus") }
        guard GKLocalPlayer.local.isAuthenticated else { return call.reject("Game Center n'est pas connecté") }
        GKLeaderboard.submitScore(valeur, context: 0, player: GKLocalPlayer.local, leaderboardIDs: [classement]) { erreur in
            if let erreur { call.reject(erreur.localizedDescription) } else { call.resolve() }
        }
    }

    @objc func succes(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { return call.reject("id attendu") }
        guard GKLocalPlayer.local.isAuthenticated else { return call.reject("Game Center n'est pas connecté") }
        let succes = GKAchievement(identifier: id)
        succes.percentComplete = call.getDouble("part") ?? 100
        succes.showsCompletionBanner = true
        GKAchievement.report([succes]) { erreur in
            if let erreur { call.reject(erreur.localizedDescription) } else { call.resolve() }
        }
    }

    @objc func bouton(_ call: CAPPluginCall) {
        let visible = call.getBool("visible") ?? false
        DispatchQueue.main.async {
            GKAccessPoint.shared.location = .bottomTrailing
            GKAccessPoint.shared.isActive = visible && GKLocalPlayer.local.isAuthenticated
            call.resolve()
        }
    }
}

class RecreViewController: CAPBridgeViewController {
    private var chargement: NSKeyValueObservation?
    private var paf: PafMoteur? // Paf en Rust, dessiné sous la page : outils/scene-test/natif/ios/PafMoteur.swift

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(RecordsPlugin())
        if let page = webView, let racine = Bundle.main.url(forResource: "public", withExtension: nil) { paf = PafMoteur(page: page, racine: racine) }
        // Au lancement, l'accueil s'affiche souvent avant de connaître les marges de l'écran et passe sous l'encoche.
        // Les changer d'un point, le temps que WebKit les transmette, puis les remettre : la page reçoit les bonnes.
        chargement = webView?.observe(\.isLoading) { [weak self] vue, _ in
            guard let self, !vue.isLoading, vue.url?.path.hasPrefix("/app/") == true else { return }
            self.chargement = nil
            self.additionalSafeAreaInsets.top = 1
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { [weak self] in self?.additionalSafeAreaInsets.top = 0 }
        }
    }
}
