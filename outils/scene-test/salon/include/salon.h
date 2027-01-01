// Ce que Swift appelle dans le salon : voir src/porte.rs, qui explique chaque fonction
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
typedef struct Salon Salon;
typedef struct Sono Sono;
char *salon_jeux(void);
Sono *salon_son(double taux);
void salon_son_remplir(const Sono *p, float *gauche, float *droite, size_t n);
void salon_son_regler(const Sono *p, uint8_t r);
char *salon_son_a_decoder(const Sono *p);
void salon_son_fournir(const Sono *p, const char *nom, double taux, uint32_t voies, const float *v, size_t n);
Salon *salon_ouvrir(void *couche, uint32_t l, uint32_t h, const char *nom, const char *dossier, const char *garde, const Sono *son, char **erreur);
void salon_fermer(Salon *p);
void salon_tailler(Salon *p, uint32_t l, uint32_t h);
bool salon_surface(Salon *p, void *couche);
void salon_touche(Salon *p, uint32_t t, bool bas);
void salon_manche(Salon *p, double x, double y);
void salon_pause(Salon *p);
bool salon_image(Salon *p, double dt);
char *salon_vue(Salon *p);
char *salon_garder(Salon *p);
char *salon_photos(Salon *p);
bool salon_parti(Salon *p);
char *salon_perdue(Salon *p);
char *salon_cadence(Salon *p);
void salon_robot(Salon *p, double adresse);
void salon_oublier(char *s);
