/* Pênaltis: física da bola (cópia de fisica.js da Arena). Linha do gol em x = 52,5 do espaço do jogo; o grupo é posto de modo que isso caia na linha do gol do Vieirão (50 m do centro). */
window.CriarFisicaPen = function () {
  'use strict';
  var R = .11, G = 9.81, K = .0118, MG = .0056, X = 52.5, Z = 3.66, H = 2.44, RP = .06, DT = 1 / 240;
  function nova(x, z) { return { x: x, y: R, z: z || 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, dentro: false, boca: false, ev: [], t: 0, preso: false }; }
  function ev(b, n, f) { b.ev.push({ n: n, f: f, t: b.t, x: b.x, y: b.y, z: b.z }); }
  // rebate numa superfície de normal (nx,ny,nz), com restituição e perda de lado
  function rebate(b, nx, ny, nz, e, at, ux, uy, uz) { var rx = b.vx - (ux || 0), ry = b.vy - (uy || 0), rz = b.vz - (uz || 0), vn = rx * nx + ry * ny + rz * nz; if (vn >= 0) return 0; var tx = rx - vn * nx, ty = ry - vn * ny, tz = rz - vn * nz, f = 1 - at; b.vx = (ux || 0) + tx * f - vn * e * nx; b.vy = (uy || 0) + ty * f - vn * e * ny; b.vz = (uz || 0) + tz * f - vn * e * nz; return -vn; }
  function trave(b, ax, ay, az, bx, by, bz) { var dx = bx - ax, dy = by - ay, dz = bz - az, k = Math.max(0, Math.min(1, ((b.x - ax) * dx + (b.y - ay) * dy + (b.z - az) * dz) / (dx * dx + dy * dy + dz * dz))), nx = b.x - ax - dx * k, ny = b.y - ay - dy * k, nz = b.z - az - dz * k, d = Math.hypot(nx, ny, nz); if (d >= R + RP || d < 1e-6) return; nx /= d; ny /= d; nz /= d; var s = R + RP - d; b.x += nx * s; b.y += ny * s; b.z += nz * s; var f = rebate(b, nx, ny, nz, .62, .08); if (f > .5) { ev(b, 'trave', f); b.wx *= .5; b.wy *= .5; b.wz *= .5; } }
  // pano da rede: freia muito e devolve pouco
  function rede(b, nx, ny, nz, s) { b.x += nx * s; b.y += ny * s; b.z += nz * s; var f = rebate(b, nx, ny, nz, .10, .55); b.wx *= .3; b.wy *= .3; b.wz *= .3; if (f > 1.2) ev(b, 'rede', f); }
  // corpo: lista de cápsulas {ax..bz, r, e, mao, vx, vy, vz}
  function corpo(b, L) { for (var i = 0; i < L.length; i++) { var c = L[i], dx = c.bx - c.ax, dy = c.by - c.ay, dz = c.bz - c.az, q = dx * dx + dy * dy + dz * dz, k = q ? Math.max(0, Math.min(1, ((b.x - c.ax) * dx + (b.y - c.ay) * dy + (b.z - c.az) * dz) / q)) : 0, nx = b.x - c.ax - dx * k, ny = b.y - c.ay - dy * k, nz = b.z - c.az - dz * k, d = Math.hypot(nx, ny, nz); if (d >= R + c.r || d < 1e-6) continue; nx /= d; ny /= d; nz /= d; var s = R + c.r - d; b.x += nx * s; b.y += ny * s; b.z += nz * s; var vel = Math.hypot(b.vx - c.vx, b.vy - c.vy, b.vz - c.vz), f = rebate(b, nx, ny, nz, c.e, .35, c.vx, c.vy, c.vz); if (f > .6 && vel > 4 && nx < .45) { /* quem defende empurra a bola para a frente e para o lado, não para dentro */ var q_ = c.mao ? .16 : .09; if (b.vx > -1 - q_ * vel) b.vx = -1 - q_ * vel; if (c.mao) b.vz += Math.sign(b.z || 1) * .12 * vel; } if (f > .6) ev(b, c.mao ? 'mao' : 'corpo', f); } }
  function passo(b, L) {
    b.t += DT; if (b.preso) return; var v = Math.hypot(b.vx, b.vy, b.vz), a = K * v, chao = b.y <= R + .002 && Math.abs(b.vy) < .35, x0 = b.x;
    b.vx += (-a * b.vx + MG * (b.wy * b.vz - b.wz * b.vy)) * DT; b.vz += (-a * b.vz + MG * (b.wx * b.vy - b.wy * b.vx)) * DT; b.vy += (-a * b.vy + MG * (b.wz * b.vx - b.wx * b.vz) - G) * DT;
    if (chao) { b.y = R; b.vy = 0; var vh = Math.hypot(b.vx, b.vz), q = Math.max(0, vh - (.85 + .05 * vh) * DT * 1.6); if (vh > 0) { b.vx *= q / vh; b.vz *= q / vh; } b.wx += (b.vz / R - b.wx) * .05; b.wz += (-b.vx / R - b.wz) * .05; b.wy *= .995; }
    b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT;
    if (b.y < R) { b.y = R; if (b.vy < -.35) { var f = -b.vy; b.vy = f * (f > 1 ? .60 : .4); /* a grama pega: parte do giro vira avanço */ b.vx += (-b.wz * R - b.vx) * .16; b.vz += (b.wx * R - b.vz) * .16; b.wx = b.wx * .6 + b.vz / R * .4; b.wz = b.wz * .6 - b.vx / R * .4; if (f > 1) ev(b, 'quique', f); } else b.vy = 0; }
    trave(b, X, 0, -Z, X, H, -Z); trave(b, X, 0, Z, X, H, Z); trave(b, X, H, -Z, X, H, Z);
    var entre = Math.abs(b.z) < Z && b.y < H, tx = X + 1 + Math.max(0, (H - b.y) / H);                              // fundo inclinado: 1 m em cima, 2 m embaixo
    if (x0 <= X && b.x > X && entre) b.boca = true; else if (b.x <= X && !b.dentro) b.boca = false;                        // passou pela boca do gol
    if (b.boca && !b.dentro && b.x - R > X) { b.dentro = true; ev(b, 'gol', v); }
    if (b.x > X) { if (b.boca || b.dentro) { var nf = .925, ny = .379, d = (b.x + R - tx) * nf; if (d > 0) rede(b, -nf, -ny * .0, 0, d / nf); if (Math.abs(b.z) + R > Z) rede(b, 0, 0, -Math.sign(b.z), Math.abs(b.z) + R - Z); if (b.y + R > H) rede(b, 0, -1, 0, b.y + R - H); }
      else if (b.x < tx + R && b.y < H + R && Math.abs(b.z) < Z + R) { var sl = Z + R - Math.abs(b.z), st = H + R - b.y, sf = tx + R - b.x; if (b.x > X + .02) { if (st < sl && st < sf) rede(b, 0, 1, 0, st); else if (sl < sf) rede(b, 0, 0, Math.sign(b.z), sl); else rede(b, 1, 0, 0, sf); } } }
    if (b.x > 58.55 - R && b.y < 1.1) { b.x = 58.55 - R; if (rebate(b, -1, 0, 0, .38, .2) > 1) ev(b, 'placa', 1); } if (b.x > 63) { b.vx *= -.1; b.x = 63; }
    if (L) corpo(b, L);
  }
  // onde e quando a bola cruza a linha do gol, sem goleiro
  function preve(b) { var c = Object.assign({}, b, { ev: [] }), x0, y0, z0, n = 0; while (n++ < 720) { x0 = c.x; y0 = c.y; z0 = c.z; passo(c); if (c.x >= X - .30) { var k = (X - .30 - x0) / (c.x - x0); return { t: n * DT - (1 - k) * DT, y: y0 + (c.y - y0) * k, z: z0 + (c.z - z0) * k }; } if (c.vx < .5) break; } return null; }
  // velocidade inicial para a bola passar em (z, y) na linha, com certa rapidez e efeito
  function mira(b, z, y, vel, wy, wz) { var d = X - b.x, az = Math.atan2(z - b.z, d), el = Math.atan2(y - b.y + .5 * G * Math.pow(d / vel, 2) * .9, d), i, o; for (i = 0; i < 7; i++) { b.vx = vel * Math.cos(el) * Math.cos(az); b.vz = vel * Math.cos(el) * Math.sin(az); b.vy = vel * Math.sin(el); b.wx = 0; b.wy = wy || 0; b.wz = wz || 0; o = preve(b); if (!o) break; az += (z - o.z) / d * .9; el = Math.max(y < .25 ? -.02 : -.005, el + (y - o.y) / d * .85); } return o; }
  return { R: R, DT: DT, X: X, Z: Z, H: H, nova: nova, passo: passo, preve: preve, mira: mira };
};
