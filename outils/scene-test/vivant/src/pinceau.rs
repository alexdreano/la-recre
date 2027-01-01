//! De quoi peindre soi-même dans une image du décor : des passes de dessin écrites par le jeu (`Trace`), à la suite, avant l'image du jeu. Pour une feuille, un atlas de peinture, de l'eau.
//! Un jeu crée ses programmes dans `Regles::peindre`, dessine dans ses propres images, et en donne au décor avec `Toile::confier`.
//! Rien ici que WebGL 2 ne sache faire : ni calcul, ni tampon « storage ». Les réglages tiennent dans 16 `vec4f`, les données dans des images ou dans des exemplaires.
use crate::toile::Toile; use std::{collections::HashMap, sync::{Arc, atomic::{AtomicU8, Ordering}}}; use wgpu::util::DeviceExt;
/// posé en tête du programme du jeu. `v` va de 0 à 1 depuis la première ligne de l'image, comme `textureSample` ; `u.v` : les réglages ; `lisse` : lecture adoucie, arrêtée au bord
pub const ENTETE: &str = "struct Reglages { v: array<vec4f, 16> }
@group(0) @binding(0) var<uniform> u: Reglages;
@group(0) @binding(1) var lisse: sampler;
@group(0) @binding(2) var t0: texture_2d<f32>;
@group(0) @binding(3) var t1: texture_2d<f32>;
@group(0) @binding(4) var t2: texture_2d<f32>;
@group(0) @binding(5) var t3: texture_2d<f32>;
@group(0) @binding(6) var t4: texture_2d<f32>;
@group(0) @binding(7) var t5: texture_2d<f32>;
struct Plein { @builtin(position) p: vec4f, @location(0) v: vec2f }
@vertex fn plein(@builtin(vertex_index) i: u32) -> Plein { let q = vec2f(f32(i & 1u), f32(i >> 1u)); return Plein(vec4f(q.x * 2. - 1., 1. - q.y * 2., 0., 1.), q); }
fn lu(t: texture_2d<f32>, v: vec2f) -> vec4f { return textureSampleLevel(t, lisse, v, 0.); }
";
const REGLAGES: usize = 64; const IMAGES: usize = 6; const PAR_BLOC: u64 = 256; const BLOC: u64 = 256 * PAR_BLOC;
/// un dessin : un carré (quatre sommets), répété autant de fois qu'il y a d'exemplaires
#[derive(Clone, Copy)] pub struct Trace<'a> { /// le programme des sommets : `plein` couvre toute l'image
    pub sommets: &'a str, pub points: &'a str, /// où dessiner ; plusieurs images : le programme rend `@location(0)`, `@location(1)`… et toutes se fondent pareil
    pub vers: &'a [&'a wgpu::Texture], /// comment se fondre dans ce qui y est ; aucun : remplace
    pub fondu: Option<wgpu::BlendState>, /// 64 nombres au plus
    pub reglages: &'a [f32], /// t0 à t5 ; jamais une image où l'on dessine
    pub images: &'a [&'a wgpu::Texture], /// des `vec4f` par exemplaire, à la suite : `@location(0)`, `@location(1)`…
    pub exemplaires: &'a [f32], pub par: usize, /// x, y, largeur, hauteur, depuis la première ligne : rien n'est touché en dehors
    pub zone: Option<[u32; 4]>, /// tout prend d'abord cette couleur, même hors de la zone
    pub vide: Option<[f64; 4]> }
impl Default for Trace<'_> { fn default() -> Self { Trace { sommets: "plein", points: "", vers: &[], fondu: None, reglages: &[], images: &[], exemplaires: &[], par: 0, zone: None, vide: None } } }
/// `s` × ce qu'on pose + `d` × ce qui y est ; la même chose pour l'opacité
pub fn fondre(s: wgpu::BlendFactor, d: wgpu::BlendFactor, sa: wgpu::BlendFactor, da: wgpu::BlendFactor) -> wgpu::BlendState { let c = |src_factor, dst_factor| wgpu::BlendComponent { src_factor, dst_factor, operation: wgpu::BlendOperation::Add }; wgpu::BlendState { color: c(s, d), alpha: c(sa, da) } }
/// garde le plus fort des deux
pub fn le_plus_fort() -> wgpu::BlendState { let c = wgpu::BlendComponent { src_factor: wgpu::BlendFactor::One, dst_factor: wgpu::BlendFactor::One, operation: wgpu::BlendOperation::Max }; wgpu::BlendState { color: c, alpha: c } }
type Cle = (String, String, Vec<wgpu::TextureFormat>, Option<wgpu::BlendState>, usize);
pub struct Pinceau { app: wgpu::Device, file: wgpu::Queue, module: wgpu::ShaderModule, plan: wgpu::BindGroupLayout, mise: wgpu::PipelineLayout, lisse: wgpu::Sampler, rien: wgpu::TextureView, tuyaux: HashMap<Cle, wgpu::RenderPipeline>, blocs: Vec<wgpu::Buffer>, pris: u64, reglages: Vec<u8>, suite: Option<wgpu::CommandEncoder>, /// dessins faits depuis l'ouverture
    pub traces: u64 }
impl Pinceau {
    /// `texte` : les programmes du jeu, sans l'en-tête
    pub fn nouveau(t: &Toile, texte: &str) -> Pinceau {
        let app = t.app.clone(); let module = app.create_shader_module(wgpu::ShaderModuleDescriptor { label: Some("pinceau"), source: wgpu::ShaderSource::Wgsl(format!("{ENTETE}{texte}").into()) }); let les_deux = wgpu::ShaderStages::VERTEX_FRAGMENT;
        let mut l = vec![wgpu::BindGroupLayoutEntry { binding: 0, visibility: les_deux, ty: wgpu::BindingType::Buffer { ty: wgpu::BufferBindingType::Uniform, has_dynamic_offset: true, min_binding_size: wgpu::BufferSize::new(REGLAGES as u64 * 4) }, count: None }, wgpu::BindGroupLayoutEntry { binding: 1, visibility: les_deux, ty: wgpu::BindingType::Sampler(wgpu::SamplerBindingType::Filtering), count: None }]; for i in 0..IMAGES { l.push(wgpu::BindGroupLayoutEntry { binding: 2 + i as u32, visibility: les_deux, ty: wgpu::BindingType::Texture { sample_type: wgpu::TextureSampleType::Float { filterable: true }, view_dimension: wgpu::TextureViewDimension::D2, multisampled: false }, count: None }); }
        let plan = app.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor { label: Some("pinceau"), entries: &l }); let mise = app.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor { label: Some("pinceau"), bind_group_layouts: &[Some(&plan)], ..Default::default() }); let f = wgpu::FilterMode::Linear;
        let lisse = app.create_sampler(&wgpu::SamplerDescriptor { mag_filter: f, min_filter: f, mipmap_filter: wgpu::MipmapFilterMode::Linear, ..Default::default() }); let rien = image(&app, 1, 1, wgpu::TextureFormat::Rgba8Unorm, false).create_view(&Default::default());
        Pinceau { file: t.file.clone(), app, module, plan, mise, lisse, rien, tuyaux: HashMap::new(), blocs: vec![], pris: 0, reglages: vec![], suite: None, traces: 0 }
    }
    /// une image où dessiner, vide au départ ; `mips` : avec ses versions réduites, à refaire avec `Toile::reduire`
    pub fn image(&self, l: u32, h: u32, format: wgpu::TextureFormat, mips: bool) -> wgpu::Texture { image(&self.app, l, h, format, mips) }
    fn suite(&mut self) -> &mut wgpu::CommandEncoder { let app = &self.app; self.suite.get_or_insert_with(|| app.create_command_encoder(&wgpu::CommandEncoderDescriptor { label: Some("pinceau") })) }
    fn tuyau(&mut self, t: &Trace) -> wgpu::RenderPipeline {
        let formats: Vec<_> = t.vers.iter().map(|v| v.format()).collect(); let par = t.par; let cle: Cle = (t.sommets.into(), t.points.into(), formats, t.fondu, par); if let Some(p) = self.tuyaux.get(&cle) { return p.clone(); } let attributs: Vec<_> = (0..par as u32).map(|i| wgpu::VertexAttribute { format: wgpu::VertexFormat::Float32x4, offset: i as u64 * 16, shader_location: i }).collect(); let lits = [Some(wgpu::VertexBufferLayout { array_stride: par as u64 * 16, step_mode: wgpu::VertexStepMode::Instance, attributes: &attributs })]; let cibles: Vec<_> = cle.2.iter().map(|f| Some(wgpu::ColorTargetState { format: *f, blend: t.fondu, write_mask: wgpu::ColorWrites::ALL })).collect();
        let p = self.app.create_render_pipeline(&wgpu::RenderPipelineDescriptor { label: Some(t.points), layout: Some(&self.mise), vertex: wgpu::VertexState { module: &self.module, entry_point: Some(t.sommets), compilation_options: Default::default(), buffers: if par > 0 { &lits } else { &[] } }, primitive: wgpu::PrimitiveState { topology: wgpu::PrimitiveTopology::TriangleStrip, ..Default::default() }, depth_stencil: None, multisample: Default::default(), fragment: Some(wgpu::FragmentState { module: &self.module, entry_point: Some(t.points), compilation_options: Default::default(), targets: &cibles }), multiview_mask: None, cache: None }); self.tuyaux.insert(cle, p.clone()); p
    }
    /// un dessin de plus, après les précédents
    pub fn tracer(&mut self, t: &Trace) {
        assert!(t.reglages.len() <= REGLAGES && t.images.len() <= IMAGES, "trop de réglages ou d'images"); let n = if t.par > 0 { (t.exemplaires.len() / (t.par * 4)) as u32 } else { 1 }; if n == 0 && t.vide.is_none() { return; } let tuyau = self.tuyau(t);
        let b = (self.pris / BLOC) as usize; let place = self.pris % BLOC; if place == 0 { self.verser(); } if b == self.blocs.len() { self.blocs.push(self.app.create_buffer(&wgpu::BufferDescriptor { label: Some("réglages du pinceau"), size: BLOC, usage: wgpu::BufferUsages::UNIFORM | wgpu::BufferUsages::COPY_DST, mapped_at_creation: false })); } self.pris += PAR_BLOC; let mut v = [0f32; REGLAGES]; v[..t.reglages.len()].copy_from_slice(t.reglages); self.reglages.extend_from_slice(bytemuck::cast_slice(&v));
        let vues: Vec<_> = t.images.iter().map(|i| i.create_view(&Default::default())).collect(); let mut l = vec![wgpu::BindGroupEntry { binding: 0, resource: wgpu::BindingResource::Buffer(wgpu::BufferBinding { buffer: &self.blocs[b], offset: 0, size: wgpu::BufferSize::new(PAR_BLOC) }) }, wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::Sampler(&self.lisse) }]; for i in 0..IMAGES { l.push(wgpu::BindGroupEntry { binding: 2 + i as u32, resource: wgpu::BindingResource::TextureView(vues.get(i).unwrap_or(&self.rien)) }); } let lie = self.app.create_bind_group(&wgpu::BindGroupDescriptor { label: None, layout: &self.plan, entries: &l });
        let ex = (t.par > 0 && n > 0).then(|| self.app.create_buffer_init(&wgpu::util::BufferInitDescriptor { label: None, contents: bytemuck::cast_slice(t.exemplaires), usage: wgpu::BufferUsages::VERTEX })); let cibles: Vec<_> = t.vers.iter().map(|v| v.create_view(&wgpu::TextureViewDescriptor { mip_level_count: Some(1), ..Default::default() })).collect(); let (l, h) = (t.vers[0].width(), t.vers[0].height()); let load = t.vide.map_or(wgpu::LoadOp::Load, |c| wgpu::LoadOp::Clear(wgpu::Color { r: c[0], g: c[1], b: c[2], a: c[3] })); self.traces += 1;
        let at: Vec<_> = cibles.iter().map(|view| Some(wgpu::RenderPassColorAttachment { view, depth_slice: None, resolve_target: None, ops: wgpu::Operations { load, store: wgpu::StoreOp::Store } })).collect(); let mut p = self.suite().begin_render_pass(&wgpu::RenderPassDescriptor { label: Some("pinceau"), color_attachments: &at, ..Default::default() }); if let Some([x, y, w, q]) = t.zone { let (x, y) = (x.min(l), y.min(h)); let (w, q) = (w.min(l - x), q.min(h - y)); if w == 0 || q == 0 { return; } p.set_scissor_rect(x, y, w, q); } if n == 0 { return; } p.set_pipeline(&tuyau); p.set_bind_group(0, &lie, &[place as u32]); if let Some(b) = &ex { p.set_vertex_buffer(0, b.slice(..)); } p.draw(0..4, 0..n);
    }
    /// met toute une image à la même couleur
    pub fn vider(&mut self, t: &wgpu::Texture, c: [f64; 4]) { let v = t.create_view(&wgpu::TextureViewDescriptor { mip_level_count: Some(1), ..Default::default() }); self.suite().begin_render_pass(&wgpu::RenderPassDescriptor { label: Some("vider"), color_attachments: &[Some(wgpu::RenderPassColorAttachment { view: &v, depth_slice: None, resolve_target: None, ops: wgpu::Operations { load: wgpu::LoadOp::Clear(wgpu::Color { r: c[0], g: c[1], b: c[2], a: c[3] }), store: wgpu::StoreOp::Store } })], ..Default::default() }); }
    /// recopie un morceau d'une image dans une autre du même format, sans rien changer : de (x, y) vers (x, y), largeur, hauteur
    pub fn copier(&mut self, de: &wgpu::Texture, (x, y): (u32, u32), vers: &wgpu::Texture, (u, v): (u32, u32), (l, h): (u32, u32)) { if l == 0 || h == 0 { return; } let i = |texture, x, y| wgpu::TexelCopyTextureInfo { texture, mip_level: 0, origin: wgpu::Origin3d { x, y, z: 0 }, aspect: wgpu::TextureAspect::All }; self.suite().copy_texture_to_texture(i(de, x, y), i(vers, u, v), wgpu::Extent3d { width: l, height: h, depth_or_array_layers: 1 }); }
    /// demande à relire une image, sans attendre : la réponse vient quelques images plus tard
    pub fn relire(&mut self, t: &wgpu::Texture) -> Relecture { let (l, h) = (t.width(), t.height()); let par = t.format().block_copy_size(None).unwrap_or(4); let pas = (l * par).next_multiple_of(256); let tampon = self.app.create_buffer(&wgpu::BufferDescriptor { label: Some("relecture"), size: (pas * h) as u64, usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ, mapped_at_creation: false }); self.suite().copy_texture_to_buffer(t.as_image_copy(), wgpu::TexelCopyBufferInfo { buffer: &tampon, layout: wgpu::TexelCopyBufferLayout { offset: 0, bytes_per_row: Some(pas), rows_per_image: None } }, t.size()); self.finir(); let etat = Arc::new(AtomicU8::new(0)); let e = etat.clone(); tampon.slice(..).map_async(wgpu::MapMode::Read, move |r| e.store(if r.is_ok() { 1 } else { 2 }, Ordering::Release)); Relecture { app: self.app.clone(), tampon, etat, l: l * par, h, pas } }
    fn verser(&mut self) { if self.reglages.is_empty() { return; } let fin = self.pris; let debut = fin - self.reglages.len() as u64; self.file.write_buffer(&self.blocs[(debut / BLOC) as usize], debut % BLOC, &self.reglages); self.reglages.clear(); }
    /// envoie tout à la carte graphique : à appeler à la fin de `Regles::peindre`
    pub fn finir(&mut self) { self.verser(); self.pris = 0; if let Some(s) = self.suite.take() { self.file.submit([s.finish()]); } }
}
fn image(app: &wgpu::Device, l: u32, h: u32, format: wgpu::TextureFormat, mips: bool) -> wgpu::Texture { use wgpu::TextureUsages as T; app.create_texture(&wgpu::TextureDescriptor { label: Some("pinceau"), size: wgpu::Extent3d { width: l.max(1), height: h.max(1), depth_or_array_layers: 1 }, mip_level_count: if mips { l.max(h).max(1).ilog2() + 1 } else { 1 }, sample_count: 1, dimension: wgpu::TextureDimension::D2, format, usage: T::RENDER_ATTACHMENT | T::TEXTURE_BINDING | T::COPY_SRC | T::COPY_DST, view_formats: &[], texture_binding_view_dimension: None }) }
/// une image qui revient de la carte graphique
pub struct Relecture { app: wgpu::Device, tampon: wgpu::Buffer, etat: Arc<AtomicU8>, l: u32, h: u32, pas: u32 }
impl Relecture {
    /// les octets, ligne après ligne ; rien tant qu'ils ne sont pas là ; une erreur s'ils ne viendront pas
    pub fn prete(&self) -> Option<Result<Vec<u8>, String>> { let _ = self.app.poll(wgpu::PollType::Poll); match self.etat.load(Ordering::Acquire) { 0 => None, 1 => { let o = match self.tampon.slice(..).get_mapped_range() { Ok(o) => o, Err(e) => return Some(Err(e.to_string())) }; let mut r = Vec::with_capacity((self.l * self.h) as usize); for y in 0..self.h { let d = (y * self.pas) as usize; r.extend_from_slice(&o[d..d + self.l as usize]); } Some(Ok(r)) } _ => Some(Err("image perdue".into())) } }
    #[cfg(not(target_arch = "wasm32"))] pub fn attendre(&self) -> Result<Vec<u8>, String> { let _ = self.app.poll(wgpu::PollType::wait_indefinitely()); self.prete().unwrap_or(Err("image pas encore lue".into())) }
}
#[cfg(test)] mod essais { use super::*; use wgpu::{BlendFactor as B, TextureFormat as F};
    const TEXTE: &str = "struct Q { @builtin(position) p: vec4f, @location(0) c: vec4f } @vertex fn carre(@builtin(vertex_index) i: u32, @location(0) a: vec4f, @location(1) c: vec4f) -> Q { let q = a.xy + a.zw * vec2f(f32(i & 1u), f32(i >> 1u)); return Q(vec4f(q.x * 2. - 1., 1. - q.y * 2., 0., 1.), c); } @fragment fn teinte(e: Q) -> @location(0) vec4f { return e.c; } @fragment fn regle(e: Plein) -> @location(0) vec4f { return u.v[0] * step(e.v.y, .5) + lu(t0, e.v); } struct Deux { @location(0) a: vec4f, @location(1) b: vec4f } @fragment fn deux() -> Deux { return Deux(vec4f(1.), vec4f(.2)); }";
    /// un relevé sans rien dedans
    fn vide() -> crate::Monde { let mut o = vec![0; 4]; o.extend(br#"{"noeuds":[],"formes":[],"matieres":[],"images":[],"programmes":[],"lignes":[],"partages":[],"scenes":{},"noms":{},"mats":{},"os":[],"cameras":{},"blocs":[]}"#); let n = o.len() as u32 - 4; o[..4].copy_from_slice(&n.to_le_bytes()); let l = o.len() as u16; let mut f = vec![1]; f.extend(l.to_le_bytes()); f.extend((!l).to_le_bytes()); f.extend(o); crate::Monde::ouvrir(&f).unwrap() }
    fn toile() -> Option<Toile> { let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle()); pollster::block_on(Toile::ouvrir(&i, None, (16, 16), &mut vide())).map_err(|e| eprintln!("sans carte graphique : {e}")).ok() }
    fn point(o: &[u8], l: usize, x: usize, y: usize) -> [u8; 4] { std::array::from_fn(|k| o[(y * l + x) * 4 + k]) }
    #[test] fn on_peint_a_la_suite() { let Some(t) = toile() else { return }; let mut p = Pinceau::nouveau(&t, TEXTE); let (a, b, c) = (p.image(70, 40, F::Rgba8Unorm, false), p.image(70, 40, F::Rgba8Unorm, false), p.image(70, 40, F::Rgba8Unorm, false));
        // deux carrés : en haut à gauche, puis un moitié transparent par-dessus, à droite
        p.tracer(&Trace { sommets: "carre", points: "teinte", vers: &[&a], fondu: Some(fondre(B::SrcAlpha, B::OneMinusSrcAlpha, B::One, B::OneMinusSrcAlpha)), exemplaires: &[0., 0., 0.5, 0.5, 1., 0., 0., 1., 0.25, 0., 0.25, 0.5, 0., 1., 0., 0.5], par: 2, vide: Some([0.; 4]), ..Default::default() });
        // les réglages de chaque dessin restent les siens, même au-delà d'un bloc
        for i in 0..600 { p.tracer(&Trace { points: "regle", vers: &[&b], images: &[&a], reglages: &[0., 0., if i == 599 { 1. } else { 0.5 }, 0.], zone: Some([10, 0, 50, 40]), vide: Some([0., 0., 0., 1.]), ..Default::default() }); } p.copier(&b, (10, 0), &c, (0, 5), (20, 10));
        let (ra, rb, rc) = (p.relire(&a), p.relire(&b), p.relire(&c)); let (oa, ob, oc) = (ra.attendre().unwrap(), rb.attendre().unwrap(), rc.attendre().unwrap());
        assert_eq!(point(&oa, 70, 5, 5), [255, 0, 0, 255]); let m = point(&oa, 70, 25, 5); assert!((m[0] as i32 - 128).abs() < 3 && (m[1] as i32 - 128).abs() < 3, "{m:?}"); assert_eq!(point(&oa, 70, 5, 30), [0; 4]); assert_eq!(point(&ob, 70, 12, 5), [255, 0, 255, 255]); assert_eq!(point(&ob, 70, 5, 5), [0, 0, 0, 255]); assert_eq!(point(&ob, 70, 12, 30), [0; 4]); assert_eq!(point(&oc, 70, 2, 10), [255, 0, 255, 255]); assert_eq!(point(&oc, 70, 2, 2), [0; 4]); assert!(t.perdue().is_empty(), "{}", t.perdue());
    }
    #[test] fn on_peint_deux_images_d_un_coup() { let Some(mut t) = toile() else { return }; let mut p = Pinceau::nouveau(&t, TEXTE); let (a, b) = (p.image(8, 8, F::Rgba8Unorm, true), p.image(8, 8, F::Rgba16Float, false)); p.tracer(&Trace { points: "deux", vers: &[&a, &b], fondu: Some(le_plus_fort()), zone: Some([0, 0, 4, 8]), ..Default::default() }); let r = p.relire(&a); let o = r.attendre().unwrap(); assert_eq!(point(&o, 8, 1, 1), [255; 4]); assert_eq!(point(&o, 8, 6, 1), [0; 4]);
        // confiée au décor, l'image lui sert ; rendue une seconde fois, l'ancienne est oubliée
        let mut m = vide(); let i = m.ajouter_image(crate::Points::Cible { l: 4, h: 4, mips: false }, 0); t.confier(&m, i, a.clone()); assert_eq!(t.texture(i).unwrap().width(), 8); t.reduire(i); t.confier(&m, i, b); assert_eq!(t.texture(i).unwrap().format(), F::Rgba16Float); assert!(t.perdue().is_empty(), "{}", t.perdue()); }
}
