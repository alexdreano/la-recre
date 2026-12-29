//! L'image finie, calculée plus petite, puis agrandie à la taille de l'écran : par MetalFX sur un vrai appareil Apple qui sait le faire, sinon par un simple lissage (simulateur, Android). Un choix fait au lancement, jamais imposé : `Ecran::reduire`.
pub struct Agrandir { arrivee: (u32, u32), depart: (u32, u32), tuyau: wgpu::RenderPipeline, filtre: wgpu::Sampler, #[cfg(all(target_vendor = "apple", not(target_abi = "sim")))] fx: Option<fx::Fx> }
const SHADER: &str = "@group(0) @binding(0) var t: texture_2d<f32>; @group(0) @binding(1) var s: sampler; struct S { @builtin(position) p: vec4f, @location(0) u: vec2f } @vertex fn vs(@builtin(vertex_index) i: u32) -> S { let u = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return S(vec4f(u.x * 2. - 1., 1. - u.y * 2., 0., 1.), u); } @fragment fn fs(e: S) -> @location(0) vec4f { return textureSampleLevel(t, s, e.u, 0.); }";
impl Agrandir {
    pub fn nouveau(app: &wgpu::Device, format: wgpu::TextureFormat, depart: (u32, u32), arrivee: (u32, u32), metalfx: bool) -> Self { let _ = metalfx;
        let m = app.create_shader_module(wgpu::ShaderModuleDescriptor { label: Some("agrandir"), source: wgpu::ShaderSource::Wgsl(SHADER.into()) }); let tuyau = app.create_render_pipeline(&wgpu::RenderPipelineDescriptor { label: Some("agrandir"), layout: None, vertex: wgpu::VertexState { module: &m, entry_point: None, compilation_options: Default::default(), buffers: &[] }, primitive: Default::default(), depth_stencil: None, multisample: Default::default(), fragment: Some(wgpu::FragmentState { module: &m, entry_point: None, compilation_options: Default::default(), targets: &[Some(format.into())] }), multiview_mask: None, cache: None });
        Agrandir { arrivee, depart, tuyau, filtre: app.create_sampler(&wgpu::SamplerDescriptor { mag_filter: wgpu::FilterMode::Linear, min_filter: wgpu::FilterMode::Linear, ..Default::default() }), #[cfg(all(target_vendor = "apple", not(target_abi = "sim")))] fx: if metalfx { fx::Fx::nouveau(app, format, depart, arrivee) } else { None } }
    }
    pub fn convient(&self, depart: (u32, u32), arrivee: (u32, u32)) -> bool { self.depart == depart && self.arrivee == arrivee }
    /// « MetalFX » ou « lissage »
    pub fn moyen(&self) -> &'static str { #[cfg(all(target_vendor = "apple", not(target_abi = "sim")))] if self.fx.is_some() { return "MetalFX"; } "lissage" }
    pub fn passer(&self, app: &wgpu::Device, file: &wgpu::Queue, petite: &wgpu::Texture, vers: &wgpu::TextureView) {
        #[allow(unused_mut)] let mut source = petite; #[cfg(all(target_vendor = "apple", not(target_abi = "sim")))] if let Some(f) = &self.fx && f.passer(app, file, petite) { source = &f.1; }
        let v = source.create_view(&Default::default()); let g = app.create_bind_group(&wgpu::BindGroupDescriptor { label: None, layout: &self.tuyau.get_bind_group_layout(0), entries: &[wgpu::BindGroupEntry { binding: 0, resource: wgpu::BindingResource::TextureView(&v) }, wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::Sampler(&self.filtre) }] }); let mut e = app.create_command_encoder(&Default::default());
        { let mut p = e.begin_render_pass(&wgpu::RenderPassDescriptor { label: Some("agrandir"), color_attachments: &[Some(wgpu::RenderPassColorAttachment { view: vers, depth_slice: None, resolve_target: None, ops: Default::default() })], ..Default::default() }); p.set_pipeline(&self.tuyau); p.set_bind_group(0, &g, &[]); p.draw(0..3, 0..1); } file.submit([e.finish()]);
    }
}

#[cfg(all(target_vendor = "apple", not(target_abi = "sim")))]
mod fx {
    //! MetalFX, mode spatial : l'image a déjà ses couleurs d'écran, d'où « Perceptual ».
    use objc2::{rc::Retained, runtime::{AnyClass, ProtocolObject}}; use objc2_metal::{MTLPixelFormat, MTLTexture}; use objc2_metal_fx::*; use wgpu::hal::api::Metal;
    pub struct Fx(Retained<ProtocolObject<dyn MTLFXSpatialScaler>>, pub wgpu::Texture);
    impl Fx {
        pub fn nouveau(app: &wgpu::Device, format: wgpu::TextureFormat, d: (u32, u32), a: (u32, u32)) -> Option<Fx> {
            let grande = app.create_texture(&wgpu::TextureDescriptor { label: Some("agrandie"), size: wgpu::Extent3d { width: a.0, height: a.1, depth_or_array_layers: 1 }, mip_level_count: 1, sample_count: 1, dimension: wgpu::TextureDimension::D2, format, usage: wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::TEXTURE_BINDING, view_formats: &[], texture_binding_view_dimension: None });
            AnyClass::get(c"MTLFXSpatialScalerDescriptor")?; let f = match format { wgpu::TextureFormat::Bgra8Unorm => MTLPixelFormat::BGRA8Unorm, wgpu::TextureFormat::Rgba8Unorm => MTLPixelFormat::RGBA8Unorm, _ => return None };
            // SAFETY : la carte graphique vit pendant l'appel ; toutes les tailles sont positives
            unsafe { let h = app.as_hal::<Metal>()?; let m = h.raw_device(); if !MTLFXSpatialScalerDescriptor::supportsDevice(m) { return None; } let q = MTLFXSpatialScalerDescriptor::new(); q.setColorTextureFormat(f); q.setOutputTextureFormat(f); q.setInputWidth(d.0 as usize); q.setInputHeight(d.1 as usize); q.setOutputWidth(a.0 as usize); q.setOutputHeight(a.1 as usize); q.setColorProcessingMode(MTLFXSpatialScalerColorProcessingMode::Perceptual); q.newSpatialScalerWithDevice(m).map(|x| Fx(x, grande)) }
        }
        pub fn passer(&self, app: &wgpu::Device, file: &wgpu::Queue, petite: &wgpu::Texture) -> bool { let grande = &self.1;
            // SAFETY : les deux textures viennent de cette carte et restent en vie jusqu'à l'envoi ; l'encodeur ne sert à rien d'autre entre-temps
            unsafe {
                let (Some(p), Some(g)) = (petite.as_hal::<Metal>(), grande.as_hal::<Metal>()) else { return false; }; let (p, g): (&ProtocolObject<dyn MTLTexture>, _) = (p.raw_handle(), g.raw_handle()); let mut e = app.create_command_encoder(&Default::default());
                let fait = e.as_hal_mut::<Metal, _, _>(|e| e.and_then(|e| e.raw_command_buffer()).map(|c| { self.0.setColorTexture(Some(p)); self.0.setOutputTexture(Some(g)); self.0.encodeToCommandBuffer(c); }).is_some()); if fait { grande.mark_externally_initialized(); file.submit([e.finish()]); } fait
            }
        }
    }
}
