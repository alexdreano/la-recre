//! Dessine une scène avec wgpu. Aucune fenêtre, aucun fichier, aucune plateforme ici : on donne une carte graphique et une image de la scène, on reçoit une texture.
use crate::{finale::Finale, maths::*, scene::*};
use std::{borrow::Cow, collections::HashMap};
use wgpu::util::DeviceExt;

pub const COULEUR: wgpu::TextureFormat = wgpu::TextureFormat::Rgba16Float;
const PROF: wgpu::TextureFormat = wgpu::TextureFormat::Depth32Float;
const LISSE: u32 = 4; // points de calcul par pixel, pour les bords
const PAS: u64 = 256; // écart entre deux objets dans leur tampon commun
const OS: usize = 64; // articulations au plus par squelette

struct Dessin { objet: usize, part: Part, tuyau: usize, ombre: Option<usize>, ordre: f32, tampons: Vec<(usize, usize)>, matiere: usize, miroir: Option<usize>, transparent: bool, carre: Option<u32> }
pub struct Moteur {
    dessins: Vec<Dessin>, tuyaux: Vec<wgpu::RenderPipeline>, tampons: Vec<wgpu::Buffer>, par_attribut: HashMap<(usize, String), usize>, indices: Vec<Option<(usize, wgpu::IndexFormat)>>,
    vue: wgpu::Buffer, objets: wgpu::Buffer, os: wgpu::Buffer, g_vue: wgpu::BindGroup, g_ombre: wgpu::BindGroup, g_matieres: Vec<wgpu::BindGroup>, g_objets: wgpu::BindGroup, carte_ombre: wgpu::TextureView, couleur: Option<Cible>, /// combien de fois l'image de travail a été refaite : l'image finale doit suivre
    refaites: u32,
    b_matieres: Vec<wgpu::Buffer>, vue_miroir: wgpu::Buffer, g_vue_miroir: wgpu::BindGroup, p_mat: wgpu::BindGroupLayout, filtre: wgpu::Sampler, finale: Finale, niveau: Option<f32>, ecrits: Vec<Option<([f32; 16], [f32; 3])>>,
}
struct Cible { taille: (u32, u32), lisse: wgpu::TextureView, prof: wgpu::TextureView, nette: wgpu::Texture, reflet: wgpu::TextureView, reflet_prof: wgpu::TextureView, g_mer: Option<(usize, wgpu::BindGroup)> }
/// ce qu'on veut voir : les objets opaques seuls, toute la scène, ou l'image finie
#[derive(Clone, Copy, PartialEq)] pub enum Etape { Opaques, Scene, Finale }

const BASE: &str = include_str!("commun/base.wgsl");
const CUIT: &str = include_str!("commun/cuit.wgsl");
const EFFETS: &str = include_str!("paf/effets.wgsl");
const PLEIN: &str = concat!(include_str!("commun/lumiere.wgsl"), include_str!("paf/recettes.wgsl"), include_str!("commun/plein.wgsl"));

fn vec4(v: [f32; 3], w: f32) -> [f32; 4] { [v[0], v[1], v[2], w] }

/// entrées d'un sommet : nom dans le fichier, format, type dans le programme
fn entree(nom: &str, a: &Attribut) -> (wgpu::VertexFormat, &'static str) {
    use wgpu::VertexFormat::*;
    match (a.donnees.genre.as_str(), a.n, a.normalise) { ("f32", 1, _) => (Float32, "f32"), ("f32", 2, _) => (Float32x2, "vec2f"), ("f32", 3, _) => (Float32x3, "vec3f"), ("f32", 4, _) => (Float32x4, "vec4f"), ("u32", 1, _) => (Uint32, "u32"), ("u16", 3, false) if a.pas == 4 => (Uint16x4, "vec4u"), ("u16", 2, true) => (Unorm16x2, "vec2f"), ("u8", 4, true) => (Unorm8x4, "vec4f"), x => panic!("attribut {nom} : format {x:?} inconnu") }
}

impl Moteur {
    /// `format` : celui de l'image finie, de l'écran s'il y en a un
    pub fn nouveau(app: &wgpu::Device, file: &wgpu::Queue, s: &Scene, format: wgpu::TextureFormat) -> Self {
        let d = &s.d;
        /* textures communes et cartes */
        let textures: Vec<_> = d.toutes.iter().map(|t| texture(app, file, t, s.octets(&t.donnees))).collect();
        let filtre = app.create_sampler(&wgpu::SamplerDescriptor { mag_filter: wgpu::FilterMode::Linear, min_filter: wgpu::FilterMode::Linear, ..Default::default() });
        let uni = |n: u32, dynamique, vu| wgpu::BindGroupLayoutEntry { binding: n, visibility: vu, ty: wgpu::BindingType::Buffer { ty: wgpu::BufferBindingType::Uniform, has_dynamic_offset: dynamique, min_binding_size: None }, count: None };
        let tex = |n: u32, t| wgpu::BindGroupLayoutEntry { binding: n, visibility: wgpu::ShaderStages::FRAGMENT, ty: wgpu::BindingType::Texture { sample_type: t, view_dimension: wgpu::TextureViewDimension::D2, multisampled: false }, count: None };
        let ech = |n: u32| wgpu::BindGroupLayoutEntry { binding: n, visibility: wgpu::ShaderStages::FRAGMENT, ty: wgpu::BindingType::Sampler(wgpu::SamplerBindingType::Filtering), count: None };
        let (tous, sommets) = (wgpu::ShaderStages::VERTEX_FRAGMENT, wgpu::ShaderStages::VERTEX); let lisible = wgpu::TextureSampleType::Float { filterable: true };
        let plan = |e: &[wgpu::BindGroupLayoutEntry]| app.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor { label: None, entries: e });
        let p_vue = plan(&[uni(0, false, tous), tex(1, wgpu::TextureSampleType::Uint), tex(2, lisible), ech(3), tex(4, lisible), tex(5, wgpu::TextureSampleType::Depth)]); let p_ombre = plan(&[uni(0, false, tous)]); let p_mat = plan(&[uni(0, false, tous), tex(1, lisible), ech(2)]); let p_obj = plan(&[uni(0, true, sommets), uni(1, true, sommets)]);
        let tampon = |octets: u64, usage| app.create_buffer(&wgpu::BufferDescriptor { label: None, size: octets, usage: usage | wgpu::BufferUsages::COPY_DST, mapped_at_creation: false }); let u = wgpu::BufferUsages::UNIFORM;
        let vue_miroir = tampon(4 * 256, u); let (vue, objets, os) = (tampon(4 * 256, u), tampon(PAS * d.objets.len() as u64, u), tampon((OS * 64 * d.squelettes.len().max(1)) as u64, u));
        let profondeur = |w, h, n, usage| app.create_texture(&wgpu::TextureDescriptor { label: None, size: wgpu::Extent3d { width: w, height: h, depth_or_array_layers: 1 }, mip_level_count: 1, sample_count: n, dimension: wgpu::TextureDimension::D2, format: PROF, usage: wgpu::TextureUsages::RENDER_ATTACHMENT | usage, view_formats: &[], texture_binding_view_dimension: None }).create_view(&Default::default());
        let carte_ombre = profondeur(d.ombre.cote, d.ombre.cote, 1, wgpu::TextureUsages::TEXTURE_BINDING);
        fn lie(b: &wgpu::Buffer, n: u64) -> wgpu::BindingResource<'_> { wgpu::BindingResource::Buffer(wgpu::BufferBinding { buffer: b, offset: 0, size: std::num::NonZeroU64::new(n) }) } fn e(binding: u32, resource: wgpu::BindingResource<'_>) -> wgpu::BindGroupEntry<'_> { wgpu::BindGroupEntry { binding, resource } }
        let groupe = |l: &wgpu::BindGroupLayout, e: &[wgpu::BindGroupEntry]| app.create_bind_group(&wgpu::BindGroupDescriptor { label: None, layout: l, entries: e }); let vt = |i: usize| wgpu::BindingResource::TextureView(&textures[i]);
        let de_vue = |b: &wgpu::Buffer| groupe(&p_vue, &[e(0, b.as_entire_binding()), e(1, vt(d.places.bruit)), e(2, vt(d.places.env)), e(3, wgpu::BindingResource::Sampler(&filtre)), e(4, vt(d.places.ombre)), e(5, wgpu::BindingResource::TextureView(&carte_ombre))]); let (g_vue, g_vue_miroir) = (de_vue(&vue), de_vue(&vue_miroir)); let g_ombre = groupe(&p_ombre, &[e(0, vue.as_entire_binding())]); let g_objets = groupe(&p_obj, &[e(0, lie(&objets, 144)), e(1, lie(&os, (OS * 64) as u64))]);
        /* matières */
        let (g_matieres, b_matieres) = d.matieres.iter().map(|m| {
            let mut v = vec![vec4(m.couleur, m.opacite), vec4(m.lueur, m.taille), [m.rugosite, m.metal, m.env, m.seuil], [m.vernis, m.vernis_rugosite, m.repetition[0], m.repetition[1]]]; let mut r = [0f32; 16]; for (a, b) in r.iter_mut().zip(&m.reglages) { *a = *b; } v.extend(r.chunks(4).map(|c| [c[0], c[1], c[2], c[3]]));
            let b = app.create_buffer_init(&wgpu::util::BufferInitDescriptor { label: None, contents: bytemuck::cast_slice(&v), usage: u | wgpu::BufferUsages::COPY_DST }); let t = m.carte.unwrap_or(d.places.ombre); let bord = if d.toutes[t].repete { wgpu::AddressMode::Repeat } else { wgpu::AddressMode::ClampToEdge };
            let ec = app.create_sampler(&wgpu::SamplerDescriptor { address_mode_u: bord, address_mode_v: bord, mag_filter: wgpu::FilterMode::Linear, min_filter: wgpu::FilterMode::Linear, mipmap_filter: wgpu::MipmapFilterMode::Linear, anisotropy_clamp: (d.toutes[t].anisotropie as u16).clamp(1, 16), ..Default::default() });
            (groupe(&p_mat, &[e(0, b.as_entire_binding()), e(1, vt(t)), e(2, wgpu::BindingResource::Sampler(&ec))]), b)
        }).unzip();
        /* formes : un tampon par tableau, partagé quand deux attributs lisent le même */
        let (mut tampons, mut par_place, mut par_attribut, mut indices) = (vec![], HashMap::new(), HashMap::new(), vec![]);
        for (gi, g) in d.geometries.iter().enumerate() {
            for (nom, a) in &g.attributs { let i = *par_place.entry(a.donnees.octets).or_insert_with(|| { tampons.push(app.create_buffer_init(&wgpu::util::BufferInitDescriptor { label: Some(nom), contents: &complet(s.octets(&a.donnees)), usage: wgpu::BufferUsages::VERTEX | wgpu::BufferUsages::COPY_DST })); tampons.len() - 1 }); par_attribut.insert((gi, nom.clone()), i); }
            indices.push(g.indices.as_ref().map(|i| { tampons.push(app.create_buffer_init(&wgpu::util::BufferInitDescriptor { label: None, contents: &complet(s.octets(&i.donnees)), usage: wgpu::BufferUsages::INDEX })); (tampons.len() - 1, if i.donnees.genre == "u16" { wgpu::IndexFormat::Uint16 } else { wgpu::IndexFormat::Uint32 }) }));
        }
        /* un tuyau par programme et réglage, jamais deux fois le même */
        let (mut tuyaux, mut faits, mut dessins) = (vec![], HashMap::<String, usize>::new(), vec![]); let reperes = if d.images.is_some() { s.image(0) } else { s.repos() }; let l_plein = app.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor { label: None, bind_group_layouts: &[Some(&p_vue), Some(&p_mat), Some(&p_obj)], immediate_size: 0 }); let l_ombre = app.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor { label: None, bind_group_layouts: &[Some(&p_ombre), None, Some(&p_obj)], immediate_size: 0 });
        for (oi, o) in d.objets.iter().enumerate() { for p in &o.parts {
            let (m, g) = (&d.matieres[p.matiere], &d.geometries[o.geometrie]); let (points, image) = (o.genre == "points", o.genre == "image"); let effet = m.base == "propre" || points || image;
            let cuit = m.nom == "cuit"; let mut noms: Vec<&String> = g.attributs.keys().filter(|n| !(cuit && *n == "vent" || image)).collect(); noms.sort(); let a_ = |n: &str| g.attributs.contains_key(n);
            let formats: Vec<_> = noms.iter().map(|n| entree(n, &g.attributs[*n])).collect(); let nommer = |n: &str| if cuit && n == "position" { "place" } else if n == "normal" { "normale" } else if n == "color" { "couleur" } else { n }.to_string();
            let struct_e = format!("struct E {{ {} }}\n", noms.iter().zip(&formats).enumerate().map(|(i, (n, f))| format!("@location({i}) {}: {}", nommer(n), f.1)).collect::<Vec<_>>().join(", "));
            let retourne = o.squelette.is_none() && normales(&reperes.matrices[oi]).1 < 0.;
            let carte = m.carte.is_some() && a_("uv"); let couleurs = m.sommets_colores && a_("color"); let recette = m.nom.replace('-', "_"); let connue = ["gazon_bande", "gazon_lignes", "dalle", "socle", "raquette", "poil", "maille", "verre"].contains(&recette.as_str()); let gazon = recette.starts_with("gazon"); let poil = recette == "poil";
            let texte = if effet {
                // les effets partagent un même programme : ce qu'une forme ne contient pas est rempli par zéro
                let lire = |n: &str, sinon: &str| if a_(n) && !image { format!("a.{}", nommer(n)) } else { sinon.to_string() }; let plein = format!("E({}, {}, {}, {}, {})", lire("position", "vec3f(0.)"), lire("uv", "vec2f(0.)"), lire("color", "vec3f(0.)"), lire("s", "0."), lire("a", "0."));
                let (entrees, appel) = if image { ("@builtin(vertex_index) i: u32", "i".to_string()) } else if points { ("a: A, @builtin(vertex_index) i: u32", format!("{plein}, i")) } else { ("a: A", plein) };
                format!("{BASE}{}struct E {{ position: vec3f, uv: vec2f, couleur: vec3f, s: f32, a: f32 }}\n{EFFETS}@vertex fn vs({entrees}) -> S {{ return vs_{recette}({appel}); }}\n@fragment fn fs(s: S) -> @location(0) vec4f {{ return fs_{recette}(s); }}\n", if image { String::new() } else { struct_e.replace("struct E", "struct A") })
            } else if cuit { format!("{BASE}{struct_e}const CARTE = {carte};\n{}", CUIT.replace("UV_SOMMET", if carte { "e.uv" } else { "vec2f(0.)" })) } else {
                let c = if !couleurs { "vec4f(1.)" } else if o.teinte { "vec4f(e.couleur.rgb + e.couleur.a * O.divers.rgb, 1.)" } else if g.attributs["color"].n == 4 { "e.couleur" } else { "vec4f(e.couleur, 1.)" };
                let place = format!("fn placer(e: E) -> Place {{ var p = e.position; {} {} }}\nfn peindre(b: vec4f, p: Point) -> vec4f {{ return peindre_{}(b, p); }}\nfn relief(n: vec3f, m: vec3f) -> vec3f {{ return {}; }}\n",
                    if poil { "p += (normalize(e.normale + 1e-5) + e.peigne.xyz * e.couche * e.couche) * e.couche * e.peigne.w * e.grain.w;" } else { "" },
                    if o.squelette.is_some() { "let o = os[e.os]; return Place((o * vec4f(p, 1.)).xyz, (o * vec4f(e.normale, 0.)).xyz);" } else { "return Place((O.place * vec4f(p, 1.)).xyz, normalize((O.normale * vec4f(e.normale, 0.)).xyz));" }, if connue { &recette } else { "standard" }, if gazon { "relief_gazon(n, m)" } else { "n" });
                let cst = [("RECOIT", o.recoit), ("OMBRE_CUITE", m.ombre_cuite), ("VERNIS", m.vernis > 0.), ("VELOURS", gazon), ("LISERE", m.lisere), ("BRUME", m.brume), ("DEUX", m.faces == "deux"), ("CARTE", carte), ("UNIE", m.nom == "unie"), ("POIL", poil)].map(|(n, v)| format!("const {n} = {v};")).join(" ");
                format!("{BASE}{struct_e}{cst}\n{place}{}", PLEIN.replace("COULEUR_SOMMET", c).replace("UV_SOMMET", if a_("uv") { "e.uv" } else { "vec2f(0.)" }).replace("GRAIN_SOMMET", if poil { "e.grain" } else { "vec4f(0.)" }).replace("COUCHE_SOMMET", if poil { "e.couche" } else { "0." })) };
            let mut tuyau = |ombre: bool, lisse: u32| { let faces = match (m.faces.as_str(), ombre) { ("deux", _) => None, _ if points || image => None, ("derriere", false) => Some(wgpu::Face::Front), (_, false) => Some(wgpu::Face::Back), (_, true) => Some(wgpu::Face::Front) }; *faits.entry(format!("{ombre}{lisse}{}{}{}{}{faces:?}{retourne}{}{:?}{texte}", m.transparente, m.additive, m.profondeur, m.decale, m.couverture, noms.iter().map(|n| (g.attributs[*n].pas, g.attributs[*n].debut)).collect::<Vec<_>>())).or_insert_with(|| {
                let module = app.create_shader_module(wgpu::ShaderModuleDescriptor { label: Some(&m.nom), source: wgpu::ShaderSource::Wgsl(Cow::Borrowed(&texte)) });
                let attr: Vec<[wgpu::VertexAttribute; 1]> = noms.iter().zip(&formats).enumerate().map(|(i, (n, f))| { let a = &g.attributs[*n]; [wgpu::VertexAttribute { format: f.0, offset: (a.debut * largeur(&a.donnees.genre)) as u64, shader_location: i as u32 }] }).collect();
                let entrees: Vec<_> = noms.iter().zip(&attr).map(|(n, x)| { let a = &g.attributs[*n]; Some(wgpu::VertexBufferLayout { array_stride: (a.pas * largeur(&a.donnees.genre)) as u64, step_mode: if a.par_exemplaire || points { wgpu::VertexStepMode::Instance } else { wgpu::VertexStepMode::Vertex }, attributes: x }) }).collect();
                let fondu = |s, d| wgpu::BlendComponent { src_factor: s, dst_factor: d, operation: wgpu::BlendOperation::Add }; use wgpu::BlendFactor::*; let cibles = [Some(wgpu::ColorTargetState { format: COULEUR, blend: if !m.transparente { None } else if m.additive { Some(wgpu::BlendState { color: fondu(SrcAlpha, One), alpha: fondu(SrcAlpha, One) }) } else { Some(wgpu::BlendState { color: fondu(SrcAlpha, OneMinusSrcAlpha), alpha: fondu(One, OneMinusSrcAlpha) }) }, write_mask: wgpu::ColorWrites::ALL })]; tuyaux.push(app.create_render_pipeline(&wgpu::RenderPipelineDescriptor { label: Some(&m.nom), layout: Some(if ombre { &l_ombre } else { &l_plein }), vertex: wgpu::VertexState { module: &module, entry_point: Some(if ombre { "vsOmbre" } else { "vs" }), compilation_options: Default::default(), buffers: &entrees },
                    primitive: wgpu::PrimitiveState { cull_mode: faces, front_face: if retourne { wgpu::FrontFace::Cw } else { wgpu::FrontFace::Ccw }, ..Default::default() }, depth_stencil: Some(wgpu::DepthStencilState { format: PROF, depth_write_enabled: Some(ombre || m.profondeur), depth_compare: Some(wgpu::CompareFunction::LessEqual), stencil: Default::default(), bias: wgpu::DepthBiasState { constant: 0, slope_scale: if ombre { 0. } else { m.decale }, clamp: 0. } }),
                    multisample: if ombre { Default::default() } else { wgpu::MultisampleState { count: lisse, mask: !0, alpha_to_coverage_enabled: m.couverture && lisse > 1 } }, fragment: if ombre { None } else { Some(wgpu::FragmentState { module: &module, entry_point: Some("fs"), compilation_options: Default::default(), targets: &cibles }) }, multiview_mask: None, cache: None })); tuyaux.len() - 1 }) };
            dessins.push(Dessin { objet: oi, part: p.clone(), tuyau: tuyau(false, LISSE), miroir: if o.miroir { Some(tuyau(false, 1)) } else { None }, transparent: m.transparente, carre: if points { Some(p.nombre) } else if image { Some(1) } else { None }, ombre: if o.jette && !cuit { Some(tuyau(true, 1)) } else { None }, ordre: o.ordre, tampons: noms.iter().enumerate().map(|(i, n)| (i, par_attribut[&(o.geometrie, n.to_string())])).collect(), matiere: p.matiere });
        } }
        dessins.sort_by(|a, b| a.ordre.total_cmp(&b.ordre)); Moteur { dessins, tuyaux, tampons, par_attribut, indices, vue, objets, os, g_vue, g_ombre, g_matieres, g_objets, carte_ombre, couleur: None, refaites: 0, b_matieres, vue_miroir, g_vue_miroir, p_mat, filtre, finale: Finale::nouveau(app, format), niveau: s.d.miroir, ecrits: vec![None; s.d.objets.len()] }
    }
    pub fn tuyaux(&self) -> usize { self.tuyaux.len() }

    /// dessine un état de la scène. L'image finie va sur `ecran` s'il est donné ; sinon la texture dessinée est rendue. Si la forme de l'image n'est pas celle de l'enregistrement, la vue s'élargit ou se resserre
    pub fn dessiner(&mut self, app: &wgpu::Device, file: &wgpu::Queue, s: &Scene, im: &Etat, taille: (u32, u32), etape: Etape, ecran: Option<&wgpu::TextureView>) -> Option<&wgpu::Texture> {
        let d = &s.d; let mut projection = im.projection; projection[0] = projection[5] * taille.1 as f32 / taille.0 as f32; let c = &d.communs; let (hemi, soleils) = im.studio.as_ref().map_or((&d.hemi, &d.soleils), |s| (&s.hemi, &s.soleils)); let reflets = im.studio.is_none() as u8 as f32; // au studio, le ciel n'éclaire pas
        /* ce qui change à chaque image */
        let ecrire_vue = |tampon: &wgpu::Buffer, vue: &M4, oeil: [f32; 3], miroir: &M4| {
        let vp = mul(&PROFONDEUR, &mul(&projection, vue)); let ombre = mul(&PROFONDEUR, &mul(&d.ombre.projection, &d.ombre.vue)); let mut v: Vec<f32> = [vp, *vue, ombre].concat();
        for x in [vec4(oeil, im.temps), vec4(c.haut, c.trans), vec4(c.bas, 0.), vec4(c.sol, 0.), vec4(c.astre, 0.), [c.brume[0], c.brume[1], c.brume[2], c.brume[3]], [c.brume[4], d.ombre.cote as f32, d.ombre.biais, d.ombre.biais_normale], vec4(hemi.ciel, 0.), vec4(hemi.terre, 0.)] { v.extend(x); } for i in 0..3 { let (a, b) = soleils.get(i).map_or(([0.; 3], [0., 1., 0.]), |s| (s.couleur, s.vers)); v.extend(vec4(a, 0.)); v.extend(vec4(b, 0.)); } v.extend(d.ombre.zone); v.extend(miroir); v.extend([taille.0 as f32, taille.1 as f32, reflets, 0.]); v.extend(projection); file.write_buffer(tampon, 0, bytemuck::cast_slice(&v)); };
        // le monde vu depuis l'autre côté de l'eau : reflété, puis retourné de gauche à droite pour garder le sens des faces
        let y = self.niveau.unwrap_or(0.); let reflechie = mul(&[-1., 0., 0., 0., 0., 1., 0., 0., 0., 0., 1., 0., 0., 0., 0., 1.], &mul(&im.vue, &[1., 0., 0., 0., 0., -1., 0., 0., 0., 0., 1., 0., 0., 2. * y, 0., 1.])); let biais = [0.5, 0., 0., 0., 0., 0.5, 0., 0., 0., 0., 0.5, 0., 0.5, 0.5, 0.5, 1.]; let vers_reflet = mul(&biais, &mul(&projection, &reflechie));
        ecrire_vue(&self.vue, &im.vue, im.oeil, &vers_reflet); ecrire_vue(&self.vue_miroir, &reflechie, [im.oeil[0], 2. * y - im.oeil[1], im.oeil[2]], &vers_reflet);
        for (m, v) in &im.uniformes { let m = *m; match d.matieres[m].base.as_str() { "propre" => if d.matieres[m].nom != "mer" { file.write_buffer(&self.b_matieres[m], 64, bytemuck::cast_slice(v)) }, _ if d.matieres[m].nom == "raquette" => file.write_buffer(&self.b_matieres[m], 64, bytemuck::cast_slice(v)), _ => file.write_buffer(&self.b_matieres[m], 12, bytemuck::cast_slice(v)) } }
        // seul ce qui a bougé repart vers la carte graphique
        for i in 0..d.objets.len() { if !im.vus[i] { continue; } let e = Some((im.matrices[i], im.teintes[i])); if self.ecrits[i] == e { continue; } self.ecrits[i] = e; let mut o = im.matrices[i].to_vec(); o.extend(normales(&im.matrices[i]).0); o.extend(vec4(im.teintes[i], 0.)); file.write_buffer(&self.objets, i as u64 * PAS, bytemuck::cast_slice(&o)); }
        for (i, b) in im.os.iter().enumerate().filter(|b| !b.1.is_empty()) { assert!(b.len() <= OS * 16); file.write_buffer(&self.os, (i * OS * 64) as u64, bytemuck::cast_slice(b)); }
        for a in im.attributs.iter().filter(|a| a.change) { file.write_buffer(&self.tampons[self.par_attribut[&(a.geometrie, a.nom.clone())]], 0, bytemuck::cast_slice(&a.nombres)); }
        if self.couleur.as_ref().is_none_or(|c| c.taille != taille) {
            let t = |(w, h): (u32, u32), format, n, usage| app.create_texture(&wgpu::TextureDescriptor { label: None, size: wgpu::Extent3d { width: w, height: h, depth_or_array_layers: 1 }, mip_level_count: 1, sample_count: n, dimension: wgpu::TextureDimension::D2, format, usage: wgpu::TextureUsages::RENDER_ATTACHMENT | usage, view_formats: &[], texture_binding_view_dimension: None });
            let petit = ((taille.0 / 4).max(4), (taille.1 / 4).max(4)); let reflet = t(petit, COULEUR, 1, wgpu::TextureUsages::TEXTURE_BINDING).create_view(&Default::default());
            let g_mer = d.matieres.iter().position(|m| m.nom == "mer").map(|m| (m, app.create_bind_group(&wgpu::BindGroupDescriptor { label: None, layout: &self.p_mat, entries: &[wgpu::BindGroupEntry { binding: 0, resource: self.b_matieres[m].as_entire_binding() }, wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::TextureView(&reflet) }, wgpu::BindGroupEntry { binding: 2, resource: wgpu::BindingResource::Sampler(&self.filtre) }] })));
            self.refaites += 1; self.couleur = Some(Cible { taille, reflet, g_mer, reflet_prof: t(petit, PROF, 1, wgpu::TextureUsages::empty()).create_view(&Default::default()), lisse: t(taille, COULEUR, LISSE, wgpu::TextureUsages::empty()).create_view(&Default::default()), prof: t(taille, PROF, LISSE, wgpu::TextureUsages::TEXTURE_BINDING).create_view(&Default::default()), nette: t(taille, COULEUR, 1, wgpu::TextureUsages::COPY_SRC | wgpu::TextureUsages::TEXTURE_BINDING) });
        }
        let vus = &im.vus;
        // les opaques dans l'ordre voulu, puis les transparents du plus loin au plus près, comme Three.js
        let vpz = mul(&PROFONDEUR, &mul(&projection, &im.vue)); let mut suite: Vec<(f32, f32, &Dessin)> = self.dessins.iter().filter(|x| vus[x.objet] && (etape != Etape::Opaques || !x.transparent && x.carre.is_none() && d.matieres[x.matiere].base != "propre")).map(|x| { let z = if x.transparent { { let m = &im.matrices[x.objet]; [m[12], m[13], m[14]] } } else { [0.; 3] }; (x.ordre, if x.transparent { vpz[2] * z[0] + vpz[6] * z[1] + vpz[10] * z[2] + vpz[14] } else { 0. }, x) }).collect(); suite.sort_by(|a, b| a.2.transparent.cmp(&b.2.transparent).then(a.0.total_cmp(&b.0)).then(b.1.total_cmp(&a.1))); let mut e = app.create_command_encoder(&Default::default()); let cible = self.couleur.as_ref().unwrap(); let nette = cible.nette.create_view(&Default::default());
        let prof = |view, store| Some(wgpu::RenderPassDepthStencilAttachment { view, depth_ops: Some(wgpu::Operations { load: wgpu::LoadOp::Clear(1.), store }), stencil_ops: None });
        let tirer = |p: &mut wgpu::RenderPass, x: &Dessin, tuyau: usize| {
            let o = &d.objets[x.objet]; p.set_pipeline(&self.tuyaux[tuyau]); p.set_bind_group(2, &self.g_objets, &[(x.objet as u64 * PAS) as u32, (o.squelette.unwrap_or(0) * OS * 64) as u32]); for (i, b) in &x.tampons { p.set_vertex_buffer(*i as u32, self.tampons[*b].slice(..)); }
            if let Some(n) = x.carre { return p.draw(0..6, 0..n); } let total = d.geometries[o.geometrie].exemplaires; let n = total - im.couches[x.objet].map_or(total, |c| c.min(total))..total; let k = x.part.debut..x.part.debut + x.part.nombre - im.retraits[x.objet]; if let Some((b, format)) = self.indices[o.geometrie] { p.set_index_buffer(self.tampons[b].slice(..), format); p.draw_indexed(k, 0, n); } else { p.draw(k, n); }
        };
        if im.ombre { let mut p = e.begin_render_pass(&wgpu::RenderPassDescriptor { label: Some("ombre"), depth_stencil_attachment: prof(&self.carte_ombre, wgpu::StoreOp::Store), ..Default::default() }); p.set_bind_group(0, &self.g_ombre, &[]); for x in self.dessins.iter().filter(|x| vus[x.objet] && im.studio.is_none()) { if let Some(t) = x.ombre { tirer(&mut p, x, t); } } }
        let peindre = |p: &mut wgpu::RenderPass, x: &Dessin, tuyau: usize| { p.set_bind_group(1, cible.g_mer.as_ref().filter(|m| m.0 == x.matiere).map_or(&self.g_matieres[x.matiere], |m| &m.1), &[]); tirer(p, x, tuyau); };
        if etape != Etape::Opaques && im.reflet { let mut p = e.begin_render_pass(&wgpu::RenderPassDescriptor { label: Some("miroir"), color_attachments: &[Some(wgpu::RenderPassColorAttachment { view: &cible.reflet, depth_slice: None, resolve_target: None, ops: Default::default() })], depth_stencil_attachment: prof(&cible.reflet_prof, wgpu::StoreOp::Discard), ..Default::default() }); p.set_bind_group(0, &self.g_vue_miroir, &[]); for (_, _, x) in &suite { if let Some(t) = x.miroir { peindre(&mut p, x, t); } } }
        { let mut p = e.begin_render_pass(&wgpu::RenderPassDescriptor { label: Some("scène"), color_attachments: &[Some(wgpu::RenderPassColorAttachment { view: &cible.lisse, depth_slice: None, resolve_target: Some(&nette), ops: wgpu::Operations { load: wgpu::LoadOp::Clear(im.studio.as_ref().map_or(wgpu::Color::BLACK, |s| wgpu::Color { r: s.fond[0] as f64, g: s.fond[1] as f64, b: s.fond[2] as f64, a: 1. })), store: wgpu::StoreOp::Discard } })], depth_stencil_attachment: prof(&cible.prof, if etape == Etape::Finale { wgpu::StoreOp::Store } else { wgpu::StoreOp::Discard }), ..Default::default() }); p.set_bind_group(0, &self.g_vue, &[]); for (_, _, x) in &suite { peindre(&mut p, x, x.tuyau); } }
        if etape == Etape::Finale { self.finale.dessiner(app, file, &mut e, (&nette, &cible.prof, self.refaites), taille, &crate::scene::Finale { net: im.net.unwrap_or(d.finale.net), ..d.finale.clone() }, c.exposition, (im.pres, im.loin), ecran); }
        file.submit([e.finish()]); if etape == Etape::Finale { self.finale.image() } else { self.couleur.as_ref().map(|c| &c.nette) }
    }
    /// relit la dernière image dessinée, sans toile (`dessiner` avec `ecran` vide) : 8 octets par pixel avant l'image finale (nombres flottants sur 16 bits), 4 après
    pub fn relire(&self, app: &wgpu::Device, file: &wgpu::Queue, etape: Etape) -> Result<impl Future<Output = Result<Vec<u8>, String>> + use<>, String> {
        let (t, o) = if etape == Etape::Finale { (self.finale.image(), 4) } else { (self.couleur.as_ref().map(|c| &c.nette), 8) }; let t = t.ok_or("aucune image")?; let (w, h) = (t.width(), t.height()); let pas = (w * o).next_multiple_of(256);
        let b = app.create_buffer(&wgpu::BufferDescriptor { label: None, size: (pas * h) as u64, usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ, mapped_at_creation: false }); let mut e = app.create_command_encoder(&Default::default()); e.copy_texture_to_buffer(t.as_image_copy(), wgpu::TexelCopyBufferInfo { buffer: &b, layout: wgpu::TexelCopyBufferLayout { offset: 0, bytes_per_row: Some(pas), rows_per_image: None } }, wgpu::Extent3d { width: w, height: h, depth_or_array_layers: 1 }); file.submit([e.finish()]);
        // la carte graphique répond quand elle a fini : `Attente` est réveillée par elle
        let q = std::sync::Arc::new(std::sync::Mutex::new((None, None::<std::task::Waker>))); let q2 = q.clone(); b.map_async(wgpu::MapMode::Read, .., move |r| { let mut q = q2.lock().unwrap(); q.0 = Some(r.map_err(|e| e.to_string())); if let Some(w) = q.1.take() { w.wake(); } }); #[cfg(not(target_arch = "wasm32"))] app.poll(wgpu::PollType::wait_indefinitely()).map_err(|e| e.to_string())?;
        Ok(async move { std::future::poll_fn(|c| { let mut q = q.lock().unwrap(); match q.0.take() { Some(r) => std::task::Poll::Ready(r), None => { q.1 = Some(c.waker().clone()); std::task::Poll::Pending } } }).await?; let v = b.get_mapped_range(..).map_err(|e| e.to_string())?; Ok((0..h).flat_map(|y| v[(y * pas) as usize..(y * pas + w * o) as usize].to_vec()).collect()) })
    }
}
/// de l'image d'avant la finition à des pixels ordinaires, sans courbe de couleurs : pour les portraits
pub fn brut(o: &[u8]) -> Vec<u8> { o.chunks_exact(8).flat_map(|p| { let n = |k: usize| (f16(u16::from_le_bytes([p[k], p[k + 1]])).clamp(0., 1.).powf(1. / 2.2) * 255. + 0.5) as u8; [n(0), n(2), n(4), 255] }).collect() }
fn largeur(genre: &str) -> usize { match genre { "u8" => 1, "u16" => 2, _ => 4 } }
/// les tampons se remplissent par quatre octets
fn complet(o: &[u8]) -> Cow<'_, [u8]> { if o.len() % 4 == 0 { Cow::Borrowed(o) } else { let mut v = o.to_vec(); v.resize(o.len().next_multiple_of(4), 0); Cow::Owned(v) } }

/// envoie une texture ; ses versions réduites sont calculées par la carte graphique, chacune moyenne de la précédente
fn texture(app: &wgpu::Device, file: &wgpu::Queue, t: &Texture, octets: &[u8]) -> wgpu::TextureView {
    use wgpu::TextureFormat::*; let (format, pixel) = match t.format.as_str() { "r8" => (R8Unorm, 1), "rgba8" => (Rgba8Unorm, 4), "rgba8-srgb" => (Rgba8UnormSrgb, 4), "rgba16f" => (Rgba16Float, 8), "rgba32u" => (Rgba32Uint, 16), f => panic!("texture {f}") };
    let n = if t.mips { t.largeur.max(t.hauteur).ilog2() + 1 } else { 1 }; let taille = wgpu::Extent3d { width: t.largeur, height: t.hauteur, depth_or_array_layers: 1 };
    let x = app.create_texture(&wgpu::TextureDescriptor { label: Some(&t.nom), size: taille, mip_level_count: n, sample_count: 1, dimension: wgpu::TextureDimension::D2, format, usage: wgpu::TextureUsages::TEXTURE_BINDING | wgpu::TextureUsages::COPY_DST | if n > 1 { wgpu::TextureUsages::RENDER_ATTACHMENT } else { wgpu::TextureUsages::empty() }, view_formats: &[], texture_binding_view_dimension: None });
    file.write_texture(x.as_image_copy(), octets, wgpu::TexelCopyBufferLayout { offset: 0, bytes_per_row: Some(t.largeur * pixel), rows_per_image: None }, taille);
    if n > 1 {
        let m = app.create_shader_module(wgpu::ShaderModuleDescriptor { label: Some("réduire"), source: wgpu::ShaderSource::Wgsl("@group(0) @binding(0) var t: texture_2d<f32>; @group(0) @binding(1) var s: sampler; struct S { @builtin(position) p: vec4f, @location(0) u: vec2f } @vertex fn vs(@builtin(vertex_index) i: u32) -> S { let u = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return S(vec4f(u.x * 2. - 1., 1. - u.y * 2., 0., 1.), u); } @fragment fn fs(s_: S) -> @location(0) vec4f { return textureSampleLevel(t, s, s_.u, 0.); }".into()) });
        let p = app.create_render_pipeline(&wgpu::RenderPipelineDescriptor { label: None, layout: None, vertex: wgpu::VertexState { module: &m, entry_point: None, compilation_options: Default::default(), buffers: &[] }, primitive: Default::default(), depth_stencil: None, multisample: Default::default(), fragment: Some(wgpu::FragmentState { module: &m, entry_point: None, compilation_options: Default::default(), targets: &[Some(format.into())] }), multiview_mask: None, cache: None });
        let s = app.create_sampler(&wgpu::SamplerDescriptor { mag_filter: wgpu::FilterMode::Linear, min_filter: wgpu::FilterMode::Linear, ..Default::default() }); let v: Vec<_> = (0..n).map(|i| x.create_view(&wgpu::TextureViewDescriptor { base_mip_level: i, mip_level_count: Some(1), ..Default::default() })).collect(); let mut e = app.create_command_encoder(&Default::default());
        for i in 1..n as usize { let g = app.create_bind_group(&wgpu::BindGroupDescriptor { label: None, layout: &p.get_bind_group_layout(0), entries: &[wgpu::BindGroupEntry { binding: 0, resource: wgpu::BindingResource::TextureView(&v[i - 1]) }, wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::Sampler(&s) }] }); let mut r = e.begin_render_pass(&wgpu::RenderPassDescriptor { color_attachments: &[Some(wgpu::RenderPassColorAttachment { view: &v[i], depth_slice: None, resolve_target: None, ops: Default::default() })], ..Default::default() }); r.set_pipeline(&p); r.set_bind_group(0, &g, &[]); r.draw(0..3, 0..1); }
        file.submit([e.finish()]);
    }
    x.create_view(&Default::default())
}
