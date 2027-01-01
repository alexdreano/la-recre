// Le son : le salon fabrique tout, l'appareil réclame ; les musiques enregistrées sont décodées ici, puis rendues au salon.
import AVFoundation

final class Sono {
    static let commune = Sono()
    let salon: OpaquePointer
    private let taux = 48000.0
    private var moteur = AVAudioEngine()
    private let atelier = DispatchQueue(label: "decodage", qos: .userInitiated)
    // comme « recre:muet » sur le site : 0 tout, 2 sons du jeu, 1 rien
    private static let codes = ["0", "2", "1"]
    private(set) var reglage = codes.firstIndex(of: Garde.lire("recre:muet") ?? "0") ?? 0
    private init() { salon = salon_son(taux); salon_son_regler(salon, UInt8(reglage)) }

    func demarrer() {
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default); try? AVAudioSession.sharedInstance().setActive(true); lancer()
        let n = NotificationCenter.default
        // écouteurs branchés, autre application, système audio relancé : on repart
        n.addObserver(forName: .AVAudioEngineConfigurationChange, object: nil, queue: .main) { [weak self] _ in self?.relancer() }
        n.addObserver(forName: AVAudioSession.mediaServicesWereResetNotification, object: nil, queue: .main) { [weak self] _ in self?.moteur = AVAudioEngine(); self?.lancer() }
        n.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { [weak self] i in if (i.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt) == AVAudioSession.InterruptionType.ended.rawValue { self?.relancer() } }
    }
    private func lancer() {
        let s = salon, f = AVAudioFormat(standardFormatWithSampleRate: taux, channels: 2)!
        let source = AVAudioSourceNode(format: f) { _, _, n, liste in
            let b = UnsafeMutableAudioBufferListPointer(liste); guard b.count == 2, let g = b[0].mData, let d = b[1].mData else { return noErr }
            salon_son_remplir(s, g.assumingMemoryBound(to: Float.self), d.assumingMemoryBound(to: Float.self), Int(n)); return noErr
        }
        moteur.attach(source); moteur.connect(source, to: moteur.mainMixerNode, format: f); relancer()
    }
    func relancer() { guard !moteur.isRunning else { return }; try? AVAudioSession.sharedInstance().setActive(true); moteur.prepare(); try? moteur.start() }
    func arreter() { moteur.pause() }
    func regler(_ r: Int) { reglage = r; salon_son_regler(salon, UInt8(r)); Garde.ecrire([["recre:muet", Self.codes[r]]]) }

    /// à chaque image : le salon demande-t-il un enregistrement ?
    func servir() {
        guard let t = salon_son_a_decoder(salon), let l = try? JSONSerialization.jsonObject(with: Data(prendre(t).utf8)) as? [String] else { return }
        for nom in l { atelier.async { [salon] in
            let u = Jeu.dossier.appendingPathComponent(nom.hasPrefix("#") ? String(nom.dropFirst()) : nom)
            guard let f = try? AVAudioFile(forReading: u, commonFormat: .pcmFormatFloat32, interleaved: true), let b = AVAudioPCMBuffer(pcmFormat: f.processingFormat, frameCapacity: AVAudioFrameCount(f.length)) else { return print("son illisible :", nom) }
            do { while f.framePosition < f.length { let avant = f.framePosition; let bout = AVAudioPCMBuffer(pcmFormat: f.processingFormat, frameCapacity: 65536)!; try f.read(into: bout); if f.framePosition == avant { break }; let c = Int(f.processingFormat.channelCount); (b.floatChannelData![0] + Int(b.frameLength) * c).update(from: bout.floatChannelData![0], count: Int(bout.frameLength) * c); b.frameLength += bout.frameLength } } catch { return print("son illisible :", nom, error) }
            salon_son_fournir(salon, nom, f.processingFormat.sampleRate, f.processingFormat.channelCount, b.floatChannelData![0], Int(b.frameLength))
        } }
    }
}
