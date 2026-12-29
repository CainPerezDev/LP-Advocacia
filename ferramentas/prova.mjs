// Prova rápida da escultura, sem abrir o site: node ferramentas/prova.mjs saida.png [corpo|rosto|maos|busto]
import { spawnSync } from 'node:child_process'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { forma } from './forma.mjs'
const saida = process.argv[2] ?? 'prova.png', perto = process.argv[3] === 'corpo' ? undefined : process.argv[3], P = Math.PI
// Cada vista: ângulo, centro x y z, altura enquadrada
const VISTAS = {
  corpo: [[P, 0, 0.95, 0, 2.05], [2.2, 0, 0.95, 0, 2.05], [0.75, 0, 0.95, 0, 2.05], [0, 0, 0.95, 0, 2.05]],
  rosto: [[0.13, 0, 1.63, 0, 0.27], [0.85, 0, 1.63, 0, 0.27], [1.62, 0, 1.63, 0, 0.27]],
  maos: [[0, 0.475, 1.79, 0.12, 0.24], [1.3, 0.475, 1.79, 0.12, 0.24], [-0.3, -0.31, 0.97, 0.15, 0.24], [-1.5, -0.31, 0.97, 0.15, 0.24]],
  busto: [[-0.16, 0.05, 1.45, 0, 0.8], [0.7, 0.05, 1.45, 0, 0.8], [P, 0.05, 1.45, 0, 0.8]],
}
const vistas = VISTAS[perto ?? 'corpo'] ?? VISTAS.rosto
const W = perto ? 440 : 330, H = perto ? 440 : 620, N = vistas.length
const dot = (a, b) => Math.max(0, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])
const luz = [[-0.55, 0.75, 0.35], [0.7, 0.25, -0.65]].map((l) => { const m = Math.hypot(...l); return l.map((v) => v / m) })
if (isMainThread) {
  const px = Buffer.alloc(W * N * H * 3), fatias = 3
  await Promise.all(vistas.flatMap((_, v) => Array.from({ length: fatias }, (_, k) => new Promise((ok, erro) => {
    const j0 = Math.floor((H * k) / fatias), j1 = Math.floor((H * (k + 1)) / fatias)
    new Worker(new URL(import.meta.url), { workerData: { v, j0, j1 }, argv: process.argv.slice(2) }).on('error', erro).on('message', (b) => {
      for (let j = j0; j < j1; j++) for (let i = 0; i < W; i++) px.fill(b[(j - j0) * W + i], (j * W * N + v * W + i) * 3, (j * W * N + v * W + i) * 3 + 3)
      ok()
    })
  }))))
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W * N}x${H}`, '-i', '-', saida], { input: px, stdio: ['pipe', 'inherit', 'inherit'] })
} else {
  const { v, j0, j1 } = workerData, [ang, qx, cy, qz, alt] = vistas[v], out = new Uint8Array(W * (j1 - j0))
  const f = [-Math.sin(ang), 0, -Math.cos(ang)], r = [-f[2], 0, f[0]], ls = luz.map((l) => [r[0] * l[0] - f[0] * l[2], l[1], r[2] * l[0] - f[2] * l[2]])
  for (let j = j0; j < j1; j++) for (let i = 0; i < W; i++) {
    const u = ((i + 0.5) / W - 0.5) * alt * (W / H), w = cy + (0.5 - (j + 0.5) / H) * alt, ox = qx + r[0] * u - f[0], oz = qz + r[2] * u - f[2]
    let t = 0, bate = false, c = 0.05
    for (let k = 0; k < 170 && t < 2; k++) { const d = forma(ox + f[0] * t, w, oz + f[2] * t); if (d < 0.0006) { bate = true; break } t += d * 0.62 }
    if (bate) {
      const x = ox + f[0] * t, z = oz + f[2] * t, e = 0.0012
      let n = [forma(x + e, w, z) - forma(x - e, w, z), forma(x, w + e, z) - forma(x, w - e, z), forma(x, w, z + e) - forma(x, w, z - e)]
      const m = Math.hypot(...n) || 1; n = n.map((q) => q / m)
      let ao = 1; for (const h of [0.008, 0.02, 0.045]) ao -= (Math.max(0, h - forma(x + n[0] * h, w + n[1] * h, z + n[2] * h)) / h) * 0.27
      c = Math.max(0.1, ao) * (0.14 + 0.8 * dot(n, ls[0]) + 0.3 * dot(n, ls[1]))
    }
    out[(j - j0) * W + i] = Math.round(255 * Math.min(1, c) ** 0.6)
  }
  parentPort.postMessage(out)
}
