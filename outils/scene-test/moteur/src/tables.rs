//! WebGL 2 ne lit pas de grand tableau dans un tampon : les nombres des objets y sont rangés dans des images, seize octets par point, et les programmes réécrits pour les y lire.
/// objets par rangée ; largeur d'une image de nombres sans rangées
pub const PAR_RANG: usize = 100; pub const LARGE: usize = 1024;
pub fn faut_il(app: &wgpu::Device) -> bool { app.limits().max_storage_buffers_per_shader_stage == 0 }
/// remplace `objets`, déclaré par `declaration`, par une image de `points` points par objet ; `champs` : ceux de la structure, `mat4x4f` (quatre points) ou rien (un seul)
pub fn sans_tampon(t: &str, declaration: &str, points: usize, champs: &[&str]) -> String {
    assert!(!t.contains(" objets: ") || t.contains(declaration), "les objets ont changé de déclaration"); let mut k = 0; let mut lit = || { k += 1; format!("textureLoad(objetsT, c + vec2i({}, 0), 0)", k - 1) }; let l = champs.iter().map(|c| if c.is_empty() { lit() } else { format!("{c}({}, {}, {}, {})", lit(), lit(), lit(), lit()) }).collect::<Vec<_>>().join(", "); assert_eq!(k, points);
    crochets(&sans_masque(t).replace(declaration, &format!("@group(2) @binding(2) var objetsT: texture_2d<f32>;\nfn objet_(i: u32) -> Objet {{ let c = vec2i(i32(i % {PAR_RANG}u) * {points}, i32(i / {PAR_RANG}u)); return Objet({l}); }}")), "objets", "objet_")
}
/// WebGL 2 ne laisse pas un programme choisir, parmi les quatre points d'un pixel, ceux qu'il couvre : une feuille est là ou n'y est pas, et ce qui s'efface au loin s'efface point par point
pub fn sans_masque(t: &str) -> String {
    if !t.contains("@builtin(sample_mask)") { return t.into(); } let mut s = t.replace(", @builtin(sample_mask) points: u32", "").replace("if (a < .3) { discard; }", "if (a < .5) { discard; }").replace("if (k == 0u) { discard; }", "if (a < grain) { discard; }");
    while let Some(k) = s.find(", POINTS[") { let a = k + ", POINTS[".len(); let mut n = 1; let mut f = a; for (j, c) in s[a..].char_indices() { match c { '[' => n += 1, ']' => n -= 1, _ => {} } if n == 0 { f = a + j; break; } } s.replace_range(k..=f, ""); } s
}
/// `de[x]` devient `vers(u32(x))`
pub fn crochets(t: &str, de: &str, vers: &str) -> String {
    let (de, vers) = (format!("{de}["), format!("{vers}(u32(")); let mut s = t.to_string(); let mut i = 0;
    while let Some(k) = s[i..].find(&de).map(|k| k + i) { let a = k + de.len(); if s[..k].ends_with(|c: char| c.is_alphanumeric() || c == '_') { i = a; continue; } let mut n = 1; let mut f = a; for (j, c) in s[a..].char_indices() { match c { '[' => n += 1, ']' => n -= 1, _ => {} } if n == 0 { f = a + j; break; } } s.replace_range(f..=f, "))"); s.replace_range(k..a, &vers); i = k + vers.len(); } s
}
pub fn table(app: &wgpu::Device, l: usize, h: usize) -> wgpu::Texture { app.create_texture(&wgpu::TextureDescriptor { label: Some("table"), size: wgpu::Extent3d { width: l as u32, height: h.max(1) as u32, depth_or_array_layers: 1 }, mip_level_count: 1, sample_count: 1, dimension: wgpu::TextureDimension::D2, format: wgpu::TextureFormat::Rgba32Float, usage: wgpu::TextureUsages::TEXTURE_BINDING | wgpu::TextureUsages::COPY_DST, view_formats: &[], texture_binding_view_dimension: None }) }
/// écrit des rangées entières de points de seize octets
pub fn ranger(file: &wgpu::Queue, t: &wgpu::Texture, o: &[u8]) { let l = t.width() as usize * 16; let n = o.len() / l; let ecrire = |y: usize, o: &[u8], l_: usize, h: usize| file.write_texture(wgpu::TexelCopyTextureInfo { texture: t, mip_level: 0, origin: wgpu::Origin3d { x: 0, y: y as u32, z: 0 }, aspect: wgpu::TextureAspect::All }, o, wgpu::TexelCopyBufferLayout { offset: 0, bytes_per_row: Some(l_ as u32), rows_per_image: None }, wgpu::Extent3d { width: l_ as u32 / 16, height: h as u32, depth_or_array_layers: 1 }); if n > 0 { ecrire(0, &o[..n * l], l, n); } if o.len() > n * l { ecrire(n, &o[n * l..], o.len() - n * l, 1); } }
