// Ce que Swift appelle dans le moteur Rust : voir moteur/src/natif.rs
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
typedef struct Prise Prise;
Prise *paf_ouvrir(void *couche, uint32_t l, uint32_t h, const uint8_t *fichier, size_t n, char **erreur);
void paf_fermer(Prise *p);
void paf_tailler(Prise *p, uint32_t l, uint32_t h);
bool paf_surface(Prise *p, void *couche);
void paf_reduire(Prise *p, float k);
char *paf_moyen(Prise *p);
char *paf_cadence(Prise *p);
void paf_camera(Prise *p, uint32_t n);
void paf_choisir(Prise *p);
void paf_commencer(Prise *p, uint32_t niveau);
void paf_frapper(Prise *p, bool lob, uint8_t touches);
void paf_avancer(Prise *p, double dt, uint8_t touches);
bool paf_dessiner(Prise *p);
char *paf_dire(Prise *p);
char *paf_carte(Prise *p);
char *paf_camp(Prise *p, uint32_t i);
bool paf_portrait(Prise *p, uint32_t i, uint32_t cote, uint8_t *vers);
void paf_oublier(char *s);
