//! Photographier n'importe quel jeu sans fenêtre, et vérifier qu'aucune image ne noircit. Pour les contrôles : jamais dans un jeu.
use crate::{finale::SORTIE, rendu::{Etape, Moteur}, scene::{Etat, Scene}, table::Regles}; use std::path::Path;
type Rien = Result<(), Box<dyn std::error::Error>>;
pub fn ecrire_png(f: &Path, v: &[u8], w: u32, h: u32) -> Rien { let mut p = png::Encoder::new(std::fs::File::create(f)?, w, h); p.set_color(png::ColorType::Rgb); p.write_header()?.write_image_data(v)?; Ok(()) }
/// les trois formats où un jeu se regarde
pub const FORMATS: [(&str, (u32, u32)); 3] = [("pc", (1600, 900)), ("debout", (780, 1688)), ("couche", (1688, 780))];
pub struct Chambre { app: wgpu::Device, file: wgpu::Queue, pub moteur: Moteur }
impl Chambre {
    pub fn ouvrir(s: &Scene) -> Result<Chambre, Box<dyn std::error::Error>> {
        let i = wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle()); let c = pollster::block_on(i.request_adapter(&wgpu::RequestAdapterOptions { power_preference: wgpu::PowerPreference::HighPerformance, ..Default::default() }))?;
        let (app, file) = pollster::block_on(c.request_device(&wgpu::DeviceDescriptor { required_limits: wgpu::Limits::default().or_worse_values_from(&c.limits()), ..Default::default() }))?; let moteur = Moteur::nouveau(&app, &file, s, SORTIE); Ok(Chambre { app, file, moteur })
    }
    /// rouge, vert, bleu
    pub fn tirer(&mut self, s: &Scene, e: &Etat, t: (u32, u32)) -> Result<Vec<u8>, Box<dyn std::error::Error>> { self.moteur.dessiner(&self.app, &self.file, s, e, t, Etape::Finale, None); let v = pollster::block_on(self.moteur.relire(&self.app, &self.file, Etape::Finale)?)?; Ok(v.chunks(4).flat_map(|c| [c[0], c[1], c[2]]).collect()) }
    pub fn photo(&mut self, s: &Scene, e: &Etat, t: (u32, u32), vers: &Path) -> Rien { let v = self.tirer(s, e, t)?; ecrire_png(vers, &v, t.0, t.1) }
    /// `n` images, trente par seconde, en rouge-vert-bleu à la suite : `… | ffmpeg -f rawvideo -pix_fmt rgb24 -s 800x450 -r 30 -i - film.mp4`
    pub fn film<R: Regles>(&mut self, s: &Scene, r: &mut R, t: (u32, u32), n: usize, vers: &mut impl std::io::Write, mut robot: impl FnMut(&R, usize) -> u32) -> Rien { for k in 0..n * 2 { let q = robot(r, k); r.avancer(1. / 60., q, t.0 as f64 / t.1 as f64); if k % 2 == 1 { vers.write_all(&self.tirer(s, r.etat(), t)?)?; } } Ok(()) }
    /// `n` images d'affilée d'une partie menée par `robot` : points incalculables, et images bien plus sombres que la précédente
    pub fn noir<R: Regles>(&mut self, s: &Scene, r: &mut R, n: usize, mut robot: impl FnMut(&R, usize) -> u32) -> Result<bool, Box<dyn std::error::Error>> {
        let t = (422, 195); let (mut faux, mut sombres, mut avant) = (0, 0, 0f64);
        for k in 0..n { let q = robot(r, k); r.avancer(1. / 60., q, t.0 as f64 / t.1 as f64); let v = self.tirer(s, r.etat(), t)?; let o = pollster::block_on(self.moteur.relire(&self.app, &self.file, Etape::Scene)?)?; faux += o.chunks(2).any(|c| u16::from_le_bytes([c[0], c[1]]) & 0x7c00 == 0x7c00) as u32; let clair = v.iter().map(|v| *v as f64).sum::<f64>() / v.len() as f64; sombres += (k > 0 && clair < avant * 0.93) as u32; avant = clair; }
        let bon = faux + sombres == 0; println!("{} {n} images : {faux} avec un point incalculable, {sombres} assombries d'un coup", if bon { "✓" } else { "✗" }); Ok(bon)
    }
}

/// L'image d'un cube de l'accueil (780 × 450) : le héros détouré, son liseré crème, un disque clair, un fond uni. `noir`, `blanc` : la même photo carrée, de côté `n`, sur ces deux fonds ; `haut` : part de la hauteur qu'il occupe
pub fn cube(noir: &[u8], blanc: &[u8], n: usize, fond: [u8; 3], rond: [u8; 3], haut: f64) -> (Vec<u8>, u32, u32) {
    const L: usize = 780; const H: usize = 450; const S: usize = 2; let vide = blanc[..3].iter().map(|v| *v as f64).sum::<f64>() / 3.; let al: Vec<f64> = (0..n * n).map(|i| { let d = (0..3).map(|k| blanc[i * 3 + k] as f64 - noir[i * 3 + k] as f64).sum::<f64>() / 3.; let a = 1. - d / vide; ((a - 0.25) / 0.6).clamp(0., 1.) }).collect();
    let (mut x0, mut x1, mut y0, mut y1) = (n, 0, n, 0); for y in 0..n { for x in 0..n { if al[y * n + x] > 0.5 { x0 = x0.min(x); x1 = x1.max(x); y0 = y0.min(y); y1 = y1.max(y); } } } let e = (y1 - y0) as f64 / (H as f64 * haut); let (cx, cy) = ((x0 + x1) as f64 / 2., (y0 + y1) as f64 / 2.);
    // couleur et couverture du héros à cette place de l'image finie, moyennées
    let lire = |x: f64, y: f64| -> [f64; 4] { let (px, py) = (cx + (x - L as f64 / 2.) * e, cy + (y - H as f64 / 2.) * e); let r = (e / S as f64 / 2.).max(0.5); let mut o = [0.; 4]; let mut m = 0.; let (a, b) = ((px - r).round() as i64, (px + r).round() as i64); let (c, d) = ((py - r).round() as i64, (py + r).round() as i64); for v in c..=d { for u in a..=b { m += 1.; if u < 0 || v < 0 || u >= n as i64 || v >= n as i64 { continue; } let i = v as usize * n + u as usize; let w = al[i]; for k in 0..3 { o[k] += noir[i * 3 + k] as f64 * w; } o[3] += w; } } if o[3] > 0. { for k in 0..3 { o[k] /= o[3]; } } o[3] /= m; o };
    let (gl, gh) = (L * S, H * S); let g: Vec<[f64; 4]> = (0..gl * gh).map(|i| lire((i % gl) as f64 / S as f64, (i / gl) as f64 / S as f64)).collect(); let bord = 5.5 * S as f64; let r = bord.ceil() as i64; let mut lis = vec![0f64; gl * gh]; for y in 0..gh as i64 { for x in 0..gl as i64 { let a = g[y as usize * gl + x as usize][3]; if a < 0.5 { continue; } for v in -r..=r { for u in -r..=r { let (p, q) = (x + u, y + v); if p < 0 || q < 0 || p >= gl as i64 || q >= gh as i64 { continue; } let d = ((u * u + v * v) as f64).sqrt(); let w = (bord - d + 0.5).clamp(0., 1.); let o = &mut lis[q as usize * gl + p as usize]; if w > *o { *o = w; } } } } }
    let mel = |a: [f64; 3], b: [f64; 3], t: f64| -> [f64; 3] { std::array::from_fn(|k| a[k] + (b[k] - a[k]) * t) }; let f = |c: [u8; 3]| c.map(|v| v as f64); let mut o = vec![0u8; L * H * 3];
    for y in 0..H { for x in 0..L { let mut s = [0.; 3]; for v in 0..S { for u in 0..S { let i = (y * S + v) * gl + x * S + u; let (px, py) = (x as f64 + u as f64 / S as f64, y as f64 + v as f64 / S as f64); let d = ((px - L as f64 / 2.).powi(2) + (py - H as f64 / 2.).powi(2)).sqrt(); let mut c = mel(f(fond), f(rond), (H as f64 * 0.455 - d + 0.5).clamp(0., 1.)); c = mel(c, [255., 248., 232.], lis[i]); c = mel(c, [g[i][0], g[i][1], g[i][2]], g[i][3]); for k in 0..3 { s[k] += c[k]; } } } for k in 0..3 { o[(y * L + x) * 3 + k] = (s[k] / (S * S) as f64).round().clamp(0., 255.) as u8; } } } (o, L as u32, H as u32)
}
