//! Les vingt énigmes, mises en scène : une par structure, dans l'ordre de `NOMS`.
use crate::base::*;
/// l'état des règles de l'énigme en cours, à lire ou à changer
macro_rules! etat { ($c:expr, $v:ident) => { match &$c.e { crate::regles::Etat::$v(e) => e, _ => unreachable!() } }; (mut $c:expr, $v:ident) => { match &mut $c.e { crate::regles::Etat::$v(e) => e, _ => unreachable!() } } }
mod a; mod b; mod c; mod d;
pub fn monter(x: &mut Ctx) -> Box<dyn Enigme> { match x.id { 0..=4 => a::monter(x), 5..=9 => b::monter(x), 10..=14 => c::monter(x), _ => d::monter(x) } }
