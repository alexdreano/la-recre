//! Les matières et les effets de Paf, pour `rendu.rs`.
use crate::scene::Programmes;
pub const PAF: Programmes = Programmes { decor: include_str!("decor.wgsl"), effets: include_str!("effets.wgsl"), recettes: include_str!("recettes.wgsl"), connues: &["gazon_bande", "gazon_lignes", "dalle", "socle", "raquette", "poil", "maille", "verre"] };
