// De Java au moteur Rust (moteur/src/natif.rs) : de simples passages.
#include <android/native_window_jni.h>
#include <jni.h>
#include <stdlib.h>
#include "../paf.h"
typedef struct { Prise *p; ANativeWindow *f; } Tenue;
#define F(type, nom) JNIEXPORT type JNICALL Java_com_appmoi_larecre_PafMoteur_##nom
static jstring dire(JNIEnv *e, char *s) { jstring r = (*e)->NewStringUTF(e, s ? s : ""); paf_oublier(s); return r; }
// rend 0 et met l'explication dans erreur[0] si le téléphone n'y arrive pas
F(jlong, ouvrir)(JNIEnv *e, jclass c, jobject surface, jint l, jint h, jbyteArray fichier, jobjectArray erreur) {
  ANativeWindow *f = ANativeWindow_fromSurface(e, surface); jsize n = (*e)->GetArrayLength(e, fichier); jbyte *o = (*e)->GetByteArrayElements(e, fichier, 0); char *m = 0;
  Prise *p = f ? paf_ouvrir(f, l, h, (const uint8_t *)o, n, &m) : 0; (*e)->ReleaseByteArrayElements(e, fichier, o, JNI_ABORT);
  if (!p) { (*e)->SetObjectArrayElement(e, erreur, 0, dire(e, m)); if (f) ANativeWindow_release(f); return 0; }
  Tenue *t = malloc(sizeof *t); t->p = p; t->f = f; return (jlong)t;
}
#define P (((Tenue *)t)->p)
F(void, fermer)(JNIEnv *e, jclass c, jlong t) { paf_fermer(P); ANativeWindow_release(((Tenue *)t)->f); free((void *)t); }
F(jboolean, surface)(JNIEnv *e, jclass c, jlong t, jobject s) { ANativeWindow *f = ANativeWindow_fromSurface(e, s); if (!f) return 0; jboolean r = paf_surface(P, f); if (r) { ANativeWindow_release(((Tenue *)t)->f); ((Tenue *)t)->f = f; } else ANativeWindow_release(f); return r; }
F(void, tailler)(JNIEnv *e, jclass c, jlong t, jint l, jint h) { paf_tailler(P, l, h); }
F(void, reduire)(JNIEnv *e, jclass c, jlong t, jfloat k) { paf_reduire(P, k); }
F(jstring, cadence)(JNIEnv *e, jclass c, jlong t) { return dire(e, paf_cadence(P)); }
F(jstring, moyen)(JNIEnv *e, jclass c, jlong t) { return dire(e, paf_moyen(P)); }
F(void, camera)(JNIEnv *e, jclass c, jlong t, jint n) { paf_camera(P, (uint32_t)(n < 0 ? 0 : n)); }
F(void, choisir)(JNIEnv *e, jclass c, jlong t) { paf_choisir(P); }
F(void, commencer)(JNIEnv *e, jclass c, jlong t, jint n) { paf_commencer(P, n); }
F(void, frapper)(JNIEnv *e, jclass c, jlong t, jboolean lob, jint k) { paf_frapper(P, lob, k); }
F(void, avancer)(JNIEnv *e, jclass c, jlong t, jdouble dt, jint k) { paf_avancer(P, dt, k); }
F(jboolean, dessiner)(JNIEnv *e, jclass c, jlong t) { return paf_dessiner(P); }
F(jstring, dire)(JNIEnv *e, jclass c, jlong t) { return dire(e, paf_dire(P)); }
F(jstring, carte)(JNIEnv *e, jclass c, jlong t) { return dire(e, paf_carte(P)); }
F(jstring, camp)(JNIEnv *e, jclass c, jlong t, jint i) { return dire(e, paf_camp(P, i)); }
F(jboolean, portrait)(JNIEnv *e, jclass c, jlong t, jint i, jint cote, jbyteArray vers) { jbyte *o = (*e)->GetByteArrayElements(e, vers, 0); jboolean r = (*e)->GetArrayLength(e, vers) >= cote * cote * 4 && paf_portrait(P, i, cote, (uint8_t *)o); (*e)->ReleaseByteArrayElements(e, vers, o, 0); return r; }
