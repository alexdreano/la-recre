//! Les matières et les effets de Paf, pour `rendu.rs`.
use crate::scene::Programmes;
pub const PAF: Programmes = Programmes { decor: concat!(include_str!("decor.wgsl"), include_str!("../commun/decor.wgsl")), effets: include_str!("effets.wgsl"), recettes: include_str!("recettes.wgsl"), connues: &["gazon_bande", "gazon_lignes", "dalle", "socle", "raquette", "poil", "maille", "verre"], heures: false, images: "", reflet: 0 };
