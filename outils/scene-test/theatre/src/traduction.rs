//! Traduit un programme de Three.js (GLSL) en WGSL. La page a déjà remplacé attributs, réglages et sorties par des variables ordinaires (commun/rendu/glsl.js) : il ne reste que des fonctions, dont `zz_main`.
//! Tous les noms globaux prennent un préfixe, pour vivre à côté de l'éclairage du moteur.
use naga::{back::wgsl, front::glsl, valid};
pub fn traduire(texte: &str, sommets: bool) -> Result<String, String> {
    let mut lecteur = glsl::Frontend::default();
    let mut m = lecteur.parse(&glsl::Options::from(if sommets { naga::ShaderStage::Vertex } else { naga::ShaderStage::Fragment }), texte).map_err(|e| { let l: Vec<&str> = texte.lines().collect(); e.errors.iter().take(4).map(|e| { let s = e.meta.location(texte); let t = l.get(s.line_number as usize - 1).unwrap_or(&""); let d = (s.line_position as usize).saturating_sub(60); format!("{} (ligne {}) : {}", e.kind, s.line_number, t.chars().skip(d).take(180).collect::<String>()) }).collect::<Vec<_>>().join("\n") })?;
    let mettre = |n: &mut Option<String>| { if let Some(n) = n { if !n.starts_with("zz_") { *n = format!("g_{n}"); } } };
    for (_, f) in m.functions.iter_mut() { mettre(&mut f.name); } for (_, g) in m.global_variables.iter_mut() { mettre(&mut g.name); } for (_, c) in m.constants.iter_mut() { mettre(&mut c.name); }
    let types: Vec<_> = m.types.iter().filter(|(_, t)| t.name.as_ref().is_some_and(|n| !n.starts_with("g_"))).map(|(h, t)| (h, t.clone())).collect(); for (h, mut t) in types { t.name = t.name.map(|n| format!("g_{n}")); m.types.replace(h, t); }
    let info = valid::Validator::new(valid::ValidationFlags::all() & !valid::ValidationFlags::CONTROL_FLOW_UNIFORMITY, valid::Capabilities::all()).validate(&m).map_err(|e| { let mut s = format!("{e}"); let mut c: &dyn std::error::Error = &e; while let Some(d) = c.source() { s += &format!(" : {d}"); c = d; } s })?;
    let mut s = wgsl::write_string(&m, &info, wgsl::WriterFlags::empty()).map_err(|e| e.to_string())?;
    // l'entrée fabriquée par le traducteur ne sert pas : la page écrit les siennes
    if let Some(i) = s.find(if sommets { "@vertex" } else { "@fragment" }) { let fin = s[i..].find("\n}\n").map_or(s.len(), |k| i + k + 3); s.replace_range(i..fin, ""); } Ok(s)
}
