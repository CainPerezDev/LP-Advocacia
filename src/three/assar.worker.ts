/** Traça raios na sala: quanto de luz chega em cada ponto, direto e rebatida. Só roda no computador de quem edita. */
export interface Janela { x: number; y: number; z: number; ly: number; lz: number; cor: number[] }
export interface Lampada { pos: number[]; cor: number[] }
export interface Pedido { tri: Float32Array; cor: Float32Array; pontos: Float32Array; de: number; ate: number; janelas: Janela[]; lampadas: Lampada[]; sol: { de: number[]; cor: number[] }; raios: number }

const eu = self as unknown as { onmessage: (e: MessageEvent<Pedido>) => void; postMessage(m: unknown, t?: { transfer: Transferable[] }): void }
let tri: Float32Array = new Float32Array(0), ordem: Uint32Array, caixas: Float32Array, info: Int32Array, nos = 0
function montar(t: Float32Array) {
  tri = t; const n = t.length / 9; ordem = new Uint32Array(n); const c = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { ordem[i] = i; for (let k = 0; k < 3; k++) c[i * 3 + k] = (t[i * 9 + k] + t[i * 9 + 3 + k] + t[i * 9 + 6 + k]) / 3 }
  caixas = new Float32Array(n * 12 + 12); info = new Int32Array(n * 4 + 4); nos = 1
  const pilha: number[][] = [[0, 0, n]]
  while (pilha.length) {
    const [no, a, b] = pilha.pop()!, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], cm = [1e9, 1e9, 1e9], cM = [-1e9, -1e9, -1e9]
    for (let i = a; i < b; i++) { const o = ordem[i]; for (let k = 0; k < 3; k++) { for (let v = 0; v < 9; v += 3) { const q = t[o * 9 + v + k]; if (q < mn[k]) mn[k] = q; if (q > mx[k]) mx[k] = q } const q = c[o * 3 + k]; if (q < cm[k]) cm[k] = q; if (q > cM[k]) cM[k] = q } }
    for (let k = 0; k < 3; k++) { caixas[no * 6 + k] = mn[k] - 1e-5; caixas[no * 6 + 3 + k] = mx[k] + 1e-5 }
    const e = [0, 1, 2].sort((p, q) => cM[q] - cm[q] - (cM[p] - cm[p]))[0], larg = cM[e] - cm[e]
    if (b - a <= 4 || larg < 1e-7) { info[no * 2] = a; info[no * 2 + 1] = -(b - a); continue }
    // Corte pela menor área, em 12 fatias
    const B = 12, q = new Int32Array(B), bx = Array.from({ length: B }, () => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]), fat = (o: number) => Math.min(B - 1, Math.floor(((c[o * 3 + e] - cm[e]) / larg) * B))
    for (let i = a; i < b; i++) { const o = ordem[i], f = fat(o), x = bx[f]; q[f]++; for (let k = 0; k < 3; k++) for (let v = 0; v < 9; v += 3) { const w = t[o * 9 + v + k]; if (w < x[k]) x[k] = w; if (w > x[k + 3]) x[k + 3] = w } }
    const area = (x: number[]) => { const u = x[3] - x[0], v = x[4] - x[1], w = x[5] - x[2]; return u < 0 ? 0 : u * v + v * w + w * u }, junta = (x: number[], y: number[]) => x.map((v, i) => (i < 3 ? Math.min(v, y[i]) : Math.max(v, y[i])))
    let melhor = -1, custo = 1e18
    for (let s = 1; s < B; s++) { let l = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], r = l, nl = 0, nr = 0; for (let f = 0; f < B; f++) if (f < s) { l = junta(l, bx[f]); nl += q[f] } else { r = junta(r, bx[f]); nr += q[f] } const k = area(l) * nl + area(r) * nr; if (nl && nr && k < custo) { custo = k; melhor = s } }
    let m = a; for (let i = a; i < b; i++) if (fat(ordem[i]) < melhor) { const o = ordem[i]; ordem[i] = ordem[m]; ordem[m++] = o }
    if (m === a || m === b) m = (a + b) >> 1
    const f = nos; nos += 2; info[no * 2] = f; info[no * 2 + 1] = 1; pilha.push([f, a, m], [f + 1, m, b])
  }
}
const pilha = new Int32Array(128)
let bateu = -1
/** Distância até a primeira batida, ou -1. Com `basta`, para na primeira que achar (raio de sombra). */
function raio(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, basta: boolean) {
  const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let n = 0, t = max; bateu = -1; pilha[n++] = 0
  while (n) {
    const no = pilha[--n], c = no * 6
    const x1 = (caixas[c] - ox) * ix, x2 = (caixas[c + 3] - ox) * ix, y1 = (caixas[c + 1] - oy) * iy, y2 = (caixas[c + 4] - oy) * iy, z1 = (caixas[c + 2] - oz) * iz, z2 = (caixas[c + 5] - oz) * iz
    const perto = Math.max(Math.min(x1, x2), Math.min(y1, y2), Math.min(z1, z2)), longe = Math.min(Math.max(x1, x2), Math.max(y1, y2), Math.max(z1, z2))
    if (!(longe >= Math.max(0, perto)) || perto > t) continue
    const a = info[no * 2], q = info[no * 2 + 1]; if (q > 0) { pilha[n++] = a; pilha[n++] = a + 1; continue }
    for (let i = a; i < a - q; i++) {
      const o = ordem[i] * 9, ax = tri[o], ay = tri[o + 1], az = tri[o + 2], e1x = tri[o + 3] - ax, e1y = tri[o + 4] - ay, e1z = tri[o + 5] - az, e2x = tri[o + 6] - ax, e2y = tri[o + 7] - ay, e2z = tri[o + 8] - az
      const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) continue
      const inv = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue
      const d = (e2x * qx + e2y * qy + e2z * qz) * inv; if (d > 1e-4 && d < t) { t = d; bateu = ordem[i]; if (basta) return t }
    }
  }
  return bateu < 0 ? -1 : t
}
const livre = (x: number, y: number, z: number, dx: number, dy: number, dz: number, m: number) => raio(x, y, z, dx, dy, dz, m, true) < 0

let P: Pedido
function direta(x: number, y: number, z: number, nx: number, ny: number, nz: number, s: number, sol: boolean, sai: Float64Array) {
  for (const j of P.janelas) for (let a = 0; a < s; a++) for (let b = 0; b < s * 2; b++) {
    const px = j.x, py = j.y + ((b + 0.5) / (s * 2) - 0.5) * j.ly, pz = j.z + ((a + 0.5) / s - 0.5) * j.lz; let dx = px - x, dy = py - y, dz = pz - z
    const d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2); dx /= d; dy /= d; dz /= d; const c = nx * dx + ny * dy + nz * dz; if (c <= 0 || dx <= 0) continue
    if (!livre(x, y, z, dx, dy, dz, d)) continue; const f = (c * dx * j.ly * j.lz) / (s * s * 2) / Math.max(d2, 0.02); for (let k = 0; k < 3; k++) sai[k] += j.cor[k] * f
  }
  for (const l of P.lampadas) { let dx = l.pos[0] - x, dy = l.pos[1] - y, dz = l.pos[2] - z; const d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2); dx /= d; dy /= d; dz /= d; const c = nx * dx + ny * dy + nz * dz; if (c <= 0 || !livre(x, y, z, dx, dy, dz, d)) continue; const f = c / Math.max(d2, 0.03); for (let k = 0; k < 3; k++) sai[k] += l.cor[k] * f }
  if (sol) { let dx = P.sol.de[0] - x, dy = P.sol.de[1] - y, dz = P.sol.de[2] - z; const d = Math.hypot(dx, dy, dz); dx /= d; dy /= d; dz /= d; const c = nx * dx + ny * dy + nz * dz; if (c > 0 && livre(x, y, z, dx, dy, dz, d)) for (let k = 0; k < 3; k++) sai[k] += P.sol.cor[k] * c }
}
eu.onmessage = (e) => {
  P = e.data; if (!tri || tri.length !== P.tri.length) montar(P.tri); const { pontos, cor, de, ate, raios } = P, saida = new Float32Array((ate - de) * 3), E = new Float64Array(3), R = new Float64Array(3)
  // A mesma distribuição para todos os pontos: vizinhos concordam entre si e não aparece granulado
  const dirs = Array.from({ length: raios }, (_, i) => { let v = 0, f = 0.5, k = i; while (k) { v += f * (k & 1); k >>= 1; f /= 2 } const r = Math.sqrt((i + 0.5) / raios), a = 6.28318 * v; return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)] })
  for (let i = de; i < ate; i++) {
    const [nx, ny, nz] = [pontos[i * 6 + 3], pontos[i * 6 + 4], pontos[i * 6 + 5]], x = pontos[i * 6] + nx * 0.004, y = pontos[i * 6 + 1] + ny * 0.004, z = pontos[i * 6 + 2] + nz * 0.004
    E.fill(0); direta(x, y, z, nx, ny, nz, 3, false, E)
    const s = nz >= 0 ? 1 : -1, a = -1 / (s + nz), b = nx * ny * a, tx = 1 + s * nx * nx * a, ty = s * b, tz = -s * nx, bx = b, by = s + ny * ny * a, bz = -ny
    for (const [u, v, w] of dirs) {
      const dx = tx * u + bx * v + nx * w, dy = ty * u + by * v + ny * w, dz = tz * u + bz * v + nz * w, t = raio(x, y, z, dx, dy, dz, 40, false); if (t < 0) continue
      const o = bateu * 9, q = bateu * 3, c = tri; let mx = (c[o + 4] - c[o + 1]) * (c[o + 8] - c[o + 2]) - (c[o + 5] - c[o + 2]) * (c[o + 7] - c[o + 1]), my = (c[o + 5] - c[o + 2]) * (c[o + 6] - c[o]) - (c[o + 3] - c[o]) * (c[o + 8] - c[o + 2]), mz = (c[o + 3] - c[o]) * (c[o + 7] - c[o + 1]) - (c[o + 4] - c[o + 1]) * (c[o + 6] - c[o]); let m = Math.hypot(mx, my, mz) || 1; if (mx * dx + my * dy + mz * dz > 0) m = -m; mx /= m; my /= m; mz /= m
      R.fill(0); const hx = x + dx * t + mx * 0.004, hy = y + dy * t + my * 0.004, hz = z + dz * t + mz * 0.004; direta(hx, hy, hz, mx, my, mz, 1, true, R)
      // Rebatidas seguintes: um resto pequeno e quente, que nunca chega a zero na sala
      const perto = Math.min(1, t / 0.6); for (let k = 0; k < 3; k++) E[k] += (cor[q + k] * (R[k] + [1.0, 0.8, 0.6][k] * perto)) / raios
    }
    saida.set(E, (i - de) * 3); if ((i - de) % 500 === 499) eu.postMessage({ feitos: 500 })
  }
  eu.postMessage({ de, saida }, { transfer: [saida.buffer] })
}
