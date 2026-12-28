# Ce qu'il faut faire de chaque store, décidé sans réseau : les voies du Fastfile lisent les stores,
# ces fonctions jugent. Chacune rend [décision, message] ou [décision, message, numéro], la décision
# valant :faire, :sauter ou :refus. scripts/publie.test.mjs les essaie avec ruby, sans fastlane.
module Publication
  # États App Store Connect d'une version qu'une soumission peut encore prendre.
  # Tout autre état veut dire déjà soumise, validée ou en ligne : Apple est sauté.
  MODIFIABLE = %w[PREPARE_FOR_SUBMISSION DEVELOPER_REJECTED REJECTED METADATA_REJECTED INVALID_BINARY].freeze
  EN_REVUE = %w[WAITING_FOR_REVIEW IN_REVIEW].freeze

  # etats : { "1.0.0" => "READY_FOR_DISTRIBUTION", ... }, l'état de chaque version iOS.
  def self.apple(version, etats, remplace)
    etat = etats[version]
    # Ajoutée à une soumission jamais envoyée : ni soumise, ni reprise par fastlane.
    if etat == "READY_FOR_REVIEW"
      return [:refus, "La version #{version} est prête pour la revue sans y être soumise : la soumettre ou la retirer dans App Store Connect"]
    end
    if etat && !MODIFIABLE.include?(etat)
      return [:sauter, "Version #{version} déjà soumise ou en ligne sur l'App Store (#{etat})"]
    end
    autre, attente = etats.find { |v, e| v != version && EN_REVUE.include?(e) }
    if autre && !remplace
      return [:refus, "La version #{autre} attend la revue Apple (#{attente}) : « npm run publie -- production remplace » la retire et soumet la #{version}"]
    end
    [:faire, "Version #{version} à soumettre à la revue Apple"]
  end

  # builds : [[numéro, état de traitement], ...] des builds TestFlight de la version, le plus récent d'abord.
  def self.build_apple(version, builds)
    numero, etat = builds.first
    return [:refus, "Aucun build TestFlight de la version #{version} : la publier d'abord en test"] unless numero
    return [:refus, "Le build #{numero} de la version #{version} est encore en traitement chez Apple : réessayer plus tard"] if etat == "PROCESSING"
    return [:refus, "Le build #{numero} de la version #{version} est refusé par Apple (#{etat}) : en envoyer un autre en test"] unless etat == "VALID"
    [:faire, "Build TestFlight #{numero} de la version #{version} retenu", numero.to_s]
  end

  # production : noms des versions de la piste production ; interne : [[nom, codes], ...] de la piste
  # interne. Seule une version nommée par la voie interne compte.
  def self.play(version, production, interne)
    return [:sauter, "Version #{version} déjà en production sur Google Play"] if en_production?(version, production)
    codes = interne.select { |nom, _| nom == version }.flat_map { |_, c| c }.map(&:to_i)
    return [:refus, "Aucun build de la version #{version} sur la piste interne de Google Play : la publier d'abord en test"] if codes.empty?
    [:faire, "Build #{codes.max} de la version #{version} retenu sur la piste interne de Google Play", codes.max]
  end

  # En test, une version déjà en ligne n'est pas renvoyée : ce n'est pas une erreur, le store est sauté.
  def self.test_apple(version, en_ligne)
    return [:sauter, "Version #{version} déjà en ligne sur l'App Store"] if en_ligne == version
    [:faire, "Version #{version} à envoyer sur TestFlight (en ligne : #{en_ligne || 'aucune'})"]
  end

  def self.test_play(version, production)
    return [:sauter, "Version #{version} déjà en production sur Google Play"] if en_production?(version, production)
    [:faire, "Version #{version} à envoyer sur la piste interne de Google Play"]
  end

  # Une version nommée par la console s'appelle « build (version) ».
  def self.en_production?(version, production)
    production.any? { |nom| nom == version || nom.end_with?("(#{version})") }
  end
end
