.PHONY: espace verifier-rust apercu-nettoyage nettoyage

# Cache commun et sorties de chaque projet, y compris les anciens target/.
espace:
	@cd outils/scene-test && du -sk target */target 2>/dev/null | awk '\
		{ total += $$1 } \
		END { printf "Compilations Rust locales : %.2f Gio (%s)\n", total/1048576, \
			(total >= 5242880 ? "nettoyage conseillé" : total >= 2097152 ? "à surveiller" : "OK") }'

# Une passe sur tous les jeux ne justifie pas un cache incrémental par jeu.
verifier-rust:
	@set -e; for m in outils/scene-test/*/Cargo.toml; do \
		CARGO_INCREMENTAL=0 cargo check --locked --all-targets --manifest-path "$$m"; \
	done

# Fixer les deux chemins pour ne jamais nettoyer un cache extérieur au dépôt.
apercu-nettoyage nettoyage:
	@set -e; cd outils/scene-test; \
	for d in target */target; do \
		test -d "$$d" || continue; \
		test "$$d" = target || test -f "$${d%/*}/Cargo.toml" || continue; \
		test ! -L "$$d" && test ! -L "$${d%/*}" || { echo "Lien ignoré : $$d"; continue; }; \
		echo "$$d"; \
		cargo clean --offline --manifest-path moteur/Cargo.toml --target-dir "$$d" \
			--config "build.build-dir=\"$$d\"" $(if $(filter apercu-nettoyage,$@),--dry-run); \
	done
