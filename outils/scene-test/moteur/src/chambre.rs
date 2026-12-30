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
