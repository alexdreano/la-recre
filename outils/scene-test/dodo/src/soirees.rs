//! Ce qui se passe chaque soir, sans aucun affichage. Quels bébés, quelle chambre, quelles envies, dans quel ordre, et quelles surprises. Mêmes tirages que l'ancienne version JavaScript : une graine donne la même soirée.
/// chaque bébé, son envie, et s'il a la peau lisse
pub const BEBES: [(&str, &str, bool); 10] = [("ours", "repas", false), ("elephant", "bain", true), ("herisson", "bobo", false), ("poulpe", "bain", true), ("girafe", "pyjama", false), ("chauve", "histoire", false), ("dragon", "histoire", true), ("lapin", "doudou", false), ("agneau", "brosse", false), ("tigre", "dents", false)];
const OUTILS: [&str; 3] = ["trompette", "cactus", "casserole"];
pub const DOUDOUS: [&str; 8] = ["etoile", "carotte", "nuage", "baleine", "chaussette", "champignon", "lune", "radis"];
/// ceux qui viennent volontiers le premier soir
const SAGES: [&str; 5] = ["ours", "tigre", "lapin", "agneau", "elephant"];
pub type Mot = &'static str;
pub struct Hasard(u32);
impl Hasard {
    pub fn nouveau(g: f64) -> Self { let a = (g * 2654435761.).trunc().rem_euclid(4294967296.) as u32; Hasard(if a == 0 { 7 } else { a }) }
    pub fn un(&mut self) -> f64 { self.0 = self.0.wrapping_add(0x6D2B79F5); let a = self.0; let mut t = (a ^ a >> 15).wrapping_mul(1 | a); t = t.wrapping_add((t ^ t >> 7).wrapping_mul(61 | t)) ^ t; (t ^ t >> 14) as f64 / 4294967296. }
    pub fn mele<T>(&mut self, mut l: Vec<T>) -> Vec<T> { for i in (1..l.len()).rev() { let j = (self.un() * (i + 1) as f64) as usize; l.swap(i, j); } l }
}
#[derive(Clone, Copy, PartialEq, Debug)] pub enum Lieu { Bain, Soin, Lit }
impl Lieu { pub fn x(self) -> f64 { match self { Lieu::Bain => -13., Lieu::Soin => 0., Lieu::Lit => 13. } } pub fn nom(self) -> Mot { match self { Lieu::Bain => "bain", Lieu::Soin => "soin", Lieu::Lit => "lit" } } }
/// un moment de la soirée : ce que chaque bébé attend (`files`), ou un geste pour toute la chambrée (`commun`)
#[derive(Clone, PartialEq, Debug)] pub struct Phase { pub lieu: Lieu, pub commun: Option<Mot>, pub files: Option<Vec<Vec<Mot>>>, pub evasion: Vec<bool> }
#[derive(Clone, PartialEq, Debug)] pub struct Invite { pub nom: Mot, pub doudou: Mot, pub pyjama: usize }
#[derive(Clone, PartialEq, Debug)] pub struct Soiree { pub n: usize, pub nb: usize, pub malice: f64, pub ambiance: usize, pub bebes: Vec<Invite>, pub phases: Vec<Phase>, pub histoire: usize, pub leurres: Vec<Mot>, pub graine: f64, pub patience: f64 }
pub fn envie(nom: &str) -> Mot { BEBES.iter().find(|b| b.0 == nom).map_or("", |b| b.1) }
/// `n` : le soir (1, 2, 3…) ; `vus` : combien de fois chaque bébé s'est endormi, dans l'ordre de `BEBES` ; `derniers` : ceux des soirs d'avant
pub fn creer(n: usize, graine: f64, vus: &[u32; 10], derniers: &[String]) -> Soiree {
    let mut r = Hasard::nouveau(graine);
    let nb = match n { 0..=3 => 1, 4 => 2, 5..=7 => if r.un() < 0.5 { 2 } else { 1 }, 8 => 3, _ => [1, 2, 2, 3][(r.un() * 4.) as usize] };
    let deja = |k: &str| BEBES.iter().position(|b| b.0 == k).map_or(0, |i| vus[i].min(1));
    // d'abord ceux qu'on ne connaît pas encore, jamais ceux de la veille
    let mut noms: Vec<Mot> = r.mele(BEBES.iter().map(|b| b.0).collect()).into_iter().filter(|k| !derniers.iter().any(|d| d == k)).collect(); noms.sort_by_key(|k| deja(k)); if n == 1 { noms.sort_by_key(|k| !SAGES.contains(k)); }
    let dou = r.mele(DOUDOUS.to_vec()); let pyj = r.mele((0..10).collect::<Vec<usize>>());
    let bebes: Vec<Invite> = noms.iter().take(nb).enumerate().map(|(i, nom)| Invite { nom, doudou: dou[i], pyjama: pyj[i] }).collect(); let nb = bebes.len(); let malice = ((n as f64 - 2.) / 10.).clamp(0., 1.);
    let mut avant: Vec<Vec<Mot>> = vec![vec![]; nb]; let mut apres: Vec<Vec<Mot>> = vec![vec!["seche"]; nb]; let choix = match nb { 1 => match n { 1 => 1, 2 => 2, _ => 4 }, 2 => 2, _ => 1 };
    for (i, b) in bebes.iter().enumerate() {
        let &(_, envie, lisse) = BEBES.iter().find(|x| x.0 == b.nom).unwrap(); let mut pool = vec!["repas", "dents", "bobo"]; if !lisse { pool.push("brosse"); } let pool = r.mele(pool); let mut l: Vec<Mot> = pool.iter().copied().take(choix).collect();
        if n == 1 { l = vec!["repas"]; } if pool.contains(&envie) && !l.contains(&envie) && n > 1 { l[0] = envie; }
        if l.contains(&"dents") && l.contains(&"repas") { l.sort_by_key(|x| match *x { "repas" => 0, "dents" => 2, _ => 1 }); } // on mange avant de se laver les dents
        for e in l { let tot = e == "bobo" || (e == "repas" && n > 1 && r.un() < 0.6) || (e == envie && e != "brosse" && e != "dents");
            let q: &[Mot] = match e { "repas" => if r.un() < if n == 1 { 0. } else { 0.55 } { &["puree", "serviette"] } else { &["biberon"] }, "bobo" => &["pansement", "bisou"], "dents" => &["dents"], _ => &["brosse"] };
            if tot && n > 1 { &mut avant[i] } else { &mut apres[i] }.extend_from_slice(q); }
        apres[i].extend_from_slice(&["pyjama", "boutons"]);
    }
    let evasion = bebes.iter().map(|b| n > 2 && (b.nom == "lapin" || r.un() < 0.2 + malice * 0.4)).collect();
    let tous = |l: &[Mot]| Some(vec![l.to_vec(); nb]); let ph = |lieu, commun, files| Phase { lieu, commun, files, evasion: vec![] };
    let bain = Phase { evasion, ..ph(Lieu::Bain, None, tous(&["savon", "rince"])) }; let soin = avant.iter().any(|l| !l.is_empty()).then(|| ph(Lieu::Soin, None, Some(avant)));
    let mut p = vec![]; if envie(bebes[0].nom) == "bain" { p.push(bain); p.extend(soin); } else { p.extend(soin); p.push(bain); } p.push(ph(Lieu::Soin, None, Some(apres)));
    let a = |k: &str| bebes.iter().any(|b| b.nom == k);
    if n > 2 && (a("lapin") || n == 3 || r.un() < 0.5) { p.push(ph(Lieu::Soin, Some("doudou"), tous(&["doudou"]))); }
    if n == 3 || (n > 3 && (bebes.iter().any(|b| envie(b.nom) == "histoire") || r.un() < 0.45)) { p.push(ph(Lieu::Soin, Some("histoire"), None)); }
    let un = |r: &mut Hasard, k: Mot| { let i = (r.un() * nb as f64) as usize; ph(Lieu::Lit, None, Some((0..nb).map(|j| if j == i { vec![k] } else { vec![] }).collect())) }; let lit = |k| ph(Lieu::Lit, Some(k), None);
    p.push(lit("couette")); if n > 2 && r.un() < 0.35 + malice * 0.4 { let q = un(&mut r, "ombre"); p.push(q); } p.push(lit("lampes")); if n > 1 && r.un() < 0.3 + malice * 0.5 { let q = un(&mut r, "soif"); p.push(q); } if n > 3 && r.un() < malice { p.push(lit("rallume")); } if n > 1 { p.push(lit("berce")); } p.push(ph(Lieu::Lit, None, tous(&["caresse"])));
    let histoire = (r.un() * 4.) as usize; let leurres = r.mele(OUTILS.to_vec());
    Soiree { n, nb, malice, ambiance: n.max(1).wrapping_sub(1) % 4, bebes, phases: p, histoire, leurres, graine, patience: 15. - 6. * malice }
}
pub fn total(s: &Soiree) -> usize { s.phases.iter().map(|p| p.files.as_ref().map_or(1, |f| f.iter().map(|l| l.len()).sum())).sum() }
#[cfg(test)] mod essais { use super::*;
    /// `soirees.txt` vient de l'ancienne version JavaScript : 150 soirées, une par ligne
    #[test] fn les_memes_soirees_qu_en_javascript() {
        for l in include_str!("soirees.txt").lines() { let c: Vec<&str> = l.split(' ').collect(); let n: usize = c[0].parse().unwrap(); let g: f64 = c[1].parse().unwrap(); let vus: [u32; 10] = std::array::from_fn(|i| (g as u32 >> i) & 1); let der: Vec<String> = if n > 1 { vec![BEBES[n % 10].0.into(), BEBES[(n * 3) % 10].0.into()] } else { vec![] };
            let s = creer(n, g, &vus, &der); let f = |p: &Phase| format!("{}:{}:{}:{}", p.lieu.nom(), p.commun.unwrap_or("-"), p.files.as_ref().map_or("-".into(), |f| f.iter().map(|l| l.join(",")).collect::<Vec<_>>().join("/")), p.evasion.iter().map(|e| if *e { "1" } else { "0" }).collect::<String>());
            let e = format!("{} {} {} {} {} {}", s.nb, s.bebes.iter().map(|b| format!("{},{},{}", b.nom, b.doudou, b.pyjama)).collect::<Vec<_>>().join("/"), s.phases.iter().map(f).collect::<Vec<_>>().join("|"), s.histoire, s.leurres.join(","), total(&s)); assert_eq!(e, c[2..].join(" "), "soir {n}, graine {g}"); } }
}
