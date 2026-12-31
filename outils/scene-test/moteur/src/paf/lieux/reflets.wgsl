// la lumière qui danse au fond de l'eau
fn cau(p: vec2f) -> f32 { var q = p; var c = 0.; let t = V.oeil.w * .55; for (var i = 0; i < 3; i++) { let f = f32(i); q += vec2f(sin(q.y * 1.7 + t + f * 1.9), cos(q.x * 1.6 - t * .9 + f)) * .42; c += 1. / (.12 + 9. * abs(sin(q.x * 1.35 + f) * cos(q.y * 1.25 - f * .7) + .12)); } return clamp(c * .16 - .12, 0., 1.); }
