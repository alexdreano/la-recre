//! Les programmes graphiques, traduits à plusieurs. Hors du navigateur, la carte en demande cent et plus à la première ouverture d'un jeu : l'un après l'autre, 39 secondes pour Boing sur une Apple TV.
//! Un `Tuyau` est une promesse : d'autres fils la tiennent pendant que le jeu se construit, et qui en a besoin tout de suite (`lire`) la tient lui-même. Dans le navigateur, rien de tout cela : commun/rendu/devancer.js et webgl.js s'en chargent.
#[cfg(target_arch = "wasm32")] mod ici {
    pub struct Tuyau(wgpu::RenderPipeline);
    impl Tuyau { pub fn nouveau(f: impl FnOnce() -> wgpu::RenderPipeline + 'static) -> Tuyau { Tuyau(f()) } pub fn pret(&self) -> bool { true } pub fn lire(&self) -> &wgpu::RenderPipeline { &self.0 } pub fn tous<'a>(_: impl Iterator<Item = &'a Tuyau>) {} }
    #[derive(Clone)] pub struct Module(wgpu::ShaderModule);
    impl Module { pub fn nouveau(f: impl FnOnce() -> wgpu::ShaderModule + 'static) -> Module { Module(f()) } pub fn lire(&self) -> &wgpu::ShaderModule { &self.0 } }
    pub fn doucement(_: bool) {}
}
#[cfg(not(target_arch = "wasm32"))] mod ici {
    use std::{collections::VecDeque, panic::{AssertUnwindSafe, catch_unwind}, sync::{Arc, Mutex, OnceLock, Weak, atomic::{AtomicBool, Ordering::Relaxed}}};
    type Travail<T> = Box<dyn FnOnce() -> T + Send>;
    /// `None` : la préparation a échoué, et `lire` le dira au lieu d'attendre pour toujours
    struct Promesse<T> { fait: OnceLock<Option<T>>, faire: Mutex<Option<Travail<T>>> }
    impl<T> Promesse<T> {
        fn nouvelle(f: Travail<T>) -> Self { Promesse { fait: OnceLock::new(), faire: Mutex::new(Some(f)) } }
        /// tient la promesse si personne ne s'en occupe déjà
        fn tenir(&self) { let f = self.faire.lock().unwrap().take(); if let Some(f) = f { let _ = self.fait.set(catch_unwind(AssertUnwindSafe(f)).ok()); } }
        fn lire(&self) -> &T { self.tenir(); self.fait.wait().as_ref().expect("un programme graphique n'a pas pu être préparé") }
    }
    type Programme = Promesse<wgpu::RenderPipeline>;
    pub struct Tuyau(Arc<Programme>);
    /// ce qui attend, et combien de fils y travaillent. Un jeu quitté emporte ses promesses : les siennes sont passées sans rien faire
    static FILE: Mutex<(VecDeque<Weak<Programme>>, usize)> = Mutex::new((VecDeque::new(), 0)); static DOUX: AtomicBool = AtomicBool::new(false);
    /// la partie a commencé : ce qui reste se prépare sans gêner l'image
    pub fn doucement(oui: bool) { DOUX.store(oui, Relaxed); }
    #[cfg(target_vendor = "apple")] fn priorite(douce: bool) { unsafe extern "C" { fn pthread_set_qos_class_self_np(classe: u32, rang: i32) -> i32; } /* « utility » ou « user initiated » (sys/qos.h) */ unsafe { pthread_set_qos_class_self_np(if douce { 0x11 } else { 0x19 }, 0); } }
    #[cfg(not(target_vendor = "apple"))] fn priorite(_: bool) {}
    fn travailler() { let mut avant = None; loop { let doux = DOUX.load(Relaxed); let p = { let mut f = FILE.lock().unwrap(); let p = if doux && f.1 > 3 { None } else { f.0.pop_front() }; if p.is_none() { f.1 -= 1; return; } p }; if avant != Some(doux) { priorite(doux); avant = Some(doux); } if let Some(p) = p.and_then(|p| p.upgrade()) { p.tenir(); } } }
    fn confier(l: impl Iterator<Item = Weak<Programme>>, devant: bool) { let mut f = FILE.lock().unwrap(); let l: Vec<_> = l.collect(); if devant { for p in l.into_iter().rev() { f.0.push_front(p); } } else { f.0.extend(l); } let n = if DOUX.load(Relaxed) { 3 } else { std::thread::available_parallelism().map_or(4, |n| n.get().clamp(2, 8)) }; while f.1 < n.min(f.0.len()) { if std::thread::Builder::new().name("programmes".into()).stack_size(4 << 20).spawn(travailler).is_err() { break; } f.1 += 1; } }
    impl Tuyau {
        pub fn nouveau(f: impl FnOnce() -> wgpu::RenderPipeline + Send + 'static) -> Tuyau { let p = Arc::new(Promesse::nouvelle(Box::new(f))); confier(std::iter::once(Arc::downgrade(&p)), false); Tuyau(p) }
        pub fn pret(&self) -> bool { self.0.fait.get().is_some() }
        pub fn lire(&self) -> &wgpu::RenderPipeline { self.0.lire() }
        /// ceux-là d'abord, et tous ensemble : rend la main quand ils sont prêts
        pub fn tous<'a>(l: impl Iterator<Item = &'a Tuyau>) { let l: Vec<&Tuyau> = l.filter(|t| !t.pret()).collect(); if l.is_empty() { return; } /* une image attend : à pleine vitesse jusque-là */ let avant = DOUX.swap(false, Relaxed); confier(l.iter().map(|t| Arc::downgrade(&t.0)), true); for t in l { t.lire(); } DOUX.store(avant, Relaxed); }
    }
    /// le texte d'un programme, lu par le premier tuyau qui s'en sert
    #[derive(Clone)] pub struct Module(Arc<Promesse<wgpu::ShaderModule>>);
    impl Module { pub fn nouveau(f: impl FnOnce() -> wgpu::ShaderModule + Send + 'static) -> Module { Module(Arc::new(Promesse::nouvelle(Box::new(f)))) } pub fn lire(&self) -> &wgpu::ShaderModule { self.0.lire() } }

    #[cfg(test)] mod essais {
        use super::*;
        #[test] fn chacun_une_fois() { let n = Arc::new(std::sync::atomic::AtomicUsize::new(0)); let p: Vec<Arc<Promesse<usize>>> = (0..200).map(|i| { let n = n.clone(); Arc::new(Promesse::nouvelle(Box::new(move || { n.fetch_add(1, Relaxed); i }))) }).collect(); let f: Vec<_> = (0..6).map(|_| { let p = p.clone(); std::thread::spawn(move || p.iter().map(|p| *p.lire()).sum::<usize>()) }).collect(); for f in f { assert_eq!(f.join().unwrap(), 199 * 100); } assert_eq!(n.load(Relaxed), 200); }
        #[test] fn un_echec_se_dit() { let p: Promesse<usize> = Promesse::nouvelle(Box::new(|| panic!("exprès"))); p.tenir(); assert!(p.fait.get().is_some()); assert!(catch_unwind(AssertUnwindSafe(|| *p.lire())).is_err()); }
    }
}
pub use ici::*;
