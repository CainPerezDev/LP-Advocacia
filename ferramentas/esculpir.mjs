// Transforma a forma (forma.mjs) em malha 3D: public/modelos/justica.bin
// Formato: 'JUST', nVértices, nÍndices, mínimo xyz e tamanho xyz (float32), posições uint16x4,
// normais int8x3 + sombra das dobras uint8, índices uint32.
import { writeFileSync } from 'node:fs'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { MeshoptSimplifier } from 'meshoptimizer'
import { forma } from './forma.mjs'

// Corpo com malha de 4,2 mm; cabeça de 1,9 mm; mãos de 1,7 mm. Cada região fina (`dono`) substitui a do corpo
const PARTES = [
  { x: [-0.42, 0.58], z: [-0.4, 0.4], y: [-0.012, 1.9], h: 0.0042, alvo: 105000 },
  { x: [-0.13, 0.13], z: [-0.18, 0.15], y: [1.44, 1.8], h: 0.0019, alvo: 60000, dono: [-0.12, 0.12, 1.47, 2, -0.17, 0.14] },
  { x: [0.42, 0.54], z: [0.05, 0.19], y: [1.73, 1.87], h: 0.0017, alvo: 15000, dono: [0.427, 0.533, 1.745, 1.863, 0.057, 0.183] },
  { x: [-0.38, -0.255], z: [0.09, 0.235], y: [0.89, 1.02], h: 0.0017, alvo: 15000, dono: [-0.373, -0.262, 0.897, 1.012, 0.115, 0.228] },
]
const dentro = (p, x, y, z, folga = 0) => { const d = p.dono; return x > d[0] - folga && x < d[1] + folga && y > d[2] - folga && y < d[3] + folga && z > d[4] - folga && z < d[5] + folga }
// Uma pequena sobreposição evita frestas entre as malhas
const minha = (pi, x, y, z) => (pi ? dentro(PARTES[pi], x, y, z, 0.002) : !PARTES.some((p) => p.dono && dentro(p, x, y, z)))

if (isMainThread) {
  await MeshoptSimplifier.ready
  const pos = [], nor = [], ind = []
  for (const [pi, p] of PARTES.entries()) {
    const nk = Math.ceil((p.y[1] - p.y[0]) / p.h), T = 11
    const fatias = await Promise.all(Array.from({ length: T }, (_, t) => new Promise((ok, er) => new Worker(new URL(import.meta.url), { workerData: { pi, k0: Math.floor((nk * t) / T), k1: Math.floor((nk * (t + 1)) / T) } }).on('message', ok).on('error', er))))
    // Junta as fatias: vértices da camada repetida têm a mesma chave
    const mapa = new Map(), v = [], n = [], id = []
    for (const f of fatias) {
      const novo = new Uint32Array(f.chaves.length)
      for (let i = 0; i < f.chaves.length; i++) { let j = mapa.get(f.chaves[i]); if (j === undefined) { j = v.length / 3; mapa.set(f.chaves[i], j); v.push(f.v[i * 3], f.v[i * 3 + 1], f.v[i * 3 + 2]); n.push(f.n[i * 4], f.n[i * 4 + 1], f.n[i * 4 + 2], f.n[i * 4 + 3]) } novo[i] = j }
      for (const i of f.id) id.push(novo[i])
    }
    const V = new Float32Array(v), [simples, erro] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(id), V, 3, new Float32Array(n), 4, [0.35, 0.35, 0.35, 0.15], null, p.alvo * 3, 0.02, [])
    const base = pos.length / 3, usa = new Map()
    for (const i of simples) { let j = usa.get(i); if (j === undefined) { j = base + usa.size; usa.set(i, j); pos.push(V[i * 3], V[i * 3 + 1], V[i * 3 + 2]); nor.push(n[i * 4], n[i * 4 + 1], n[i * 4 + 2], n[i * 4 + 3]) } ind.push(j) }
    console.log(`parte ${pi}: ${id.length / 3} -> ${simples.length / 3} triângulos, erro ${erro.toFixed(5)}`)
  }
  const nv = pos.length / 3, mn = [9, 9, 9], mx = [-9, -9, -9]
  pos.forEach((q, i) => { mn[i % 3] = Math.min(mn[i % 3], q); mx[i % 3] = Math.max(mx[i % 3], q) })
  const tam = mx.map((q, i) => q - mn[i]), buf = Buffer.alloc(36 + nv * 12 + ind.length * 4)
  buf.write('JUST', 0); buf.writeUInt32LE(nv, 4); buf.writeUInt32LE(ind.length, 8)
  ;[...mn, ...tam].forEach((q, i) => buf.writeFloatLE(q, 12 + i * 4))
  for (let i = 0; i < nv; i++) {
    for (let c = 0; c < 3; c++) buf.writeUInt16LE(Math.round(((pos[i * 3 + c] - mn[c]) / tam[c]) * 65535), 36 + i * 8 + c * 2)
    for (let c = 0; c < 3; c++) buf.writeInt8(Math.round(nor[i * 4 + c] * 127), 36 + nv * 8 + i * 4 + c)
    buf.writeUInt8(Math.round(nor[i * 4 + 3] * 255), 36 + nv * 8 + i * 4 + 3)
  }
  ind.forEach((q, i) => buf.writeUInt32LE(q, 36 + nv * 12 + i * 4))
  writeFileSync(new URL('../public/modelos/justica.bin', import.meta.url), buf)
  console.log(`${nv} vértices, ${ind.length / 3} triângulos, ${(buf.length / 1e6).toFixed(2)} MB`)
} else {
  const { pi, k0, k1 } = workerData, p = PARTES[pi], h = p.h
  const nx = Math.ceil((p.x[1] - p.x[0]) / h) + 1, nz = Math.ceil((p.z[1] - p.z[0]) / h) + 1
  const X = (i) => p.x[0] + i * h, Z = (i) => p.z[0] + i * h, Y = (k) => p.y[0] + k * h, L = nx * nz
  // Camadas k0..k1+1, pulando blocos longe da superfície
  const nk = k1 - k0 + 2, g = new Float32Array(L * nk), B = 6
  for (let kb = 0; kb < nk; kb += B) for (let jb = 0; jb < nz; jb += B) for (let ib = 0; ib < nx; ib += B) {
    const c = forma(X(ib + B / 2), Y(k0 + kb + B / 2), Z(jb + B / 2)), longe = Math.abs(c) > B * h * 1.9
    for (let k = kb; k < Math.min(nk, kb + B); k++) for (let j = jb; j < Math.min(nz, jb + B); j++) for (let i = ib; i < Math.min(nx, ib + B); i++) g[k * L + j * nx + i] = longe ? c : forma(X(i), Y(k0 + k), Z(j))
  }
  const chaves = [], v = [], n = [], id = [], vert = new Map()
  const cel = (i, j, k) => {
    const ch = (k0 + k) * L + j * nx + i; let q = vert.get(ch); if (q !== undefined) return q
    let sx = 0, sy = 0, sz = 0, m = 0
    const val = (a, b, c) => g[(k + c) * L + (j + b) * nx + i + a]
    for (let e = 0; e < 12; e++) {
      const ax = e >> 2, u = e & 1, w = (e >> 1) & 1, a = ax === 0 ? [0, u, w] : ax === 1 ? [u, 0, w] : [u, w, 0], b = [...a]; b[ax] = 1
      const va = val(...a), vb = val(...b); if (va < 0 === vb < 0) continue
      const t = va / (va - vb); sx += a[0] + (b[0] - a[0]) * t; sz += a[1] + (b[1] - a[1]) * t; sy += a[2] + (b[2] - a[2]) * t; m++
    }
    let x = X(i) + (sx / m) * h, y = Y(k0 + k) + (sy / m) * h, z = Z(j) + (sz / m) * h
    const e = h * 0.35
    const grad = () => { const a = forma(x + e, y, z) - forma(x - e, y, z), b = forma(x, y + e, z) - forma(x, y - e, z), c = forma(x, y, z + e) - forma(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l, l / (2 * e)] }
    const G = grad(), d = forma(x, y, z), passo = Math.max(-h * 0.5, Math.min(h * 0.5, d / Math.max(0.5, G[3])))
    x -= G[0] * passo; y -= G[1] * passo; z -= G[2] * passo
    let ao = 1; for (const r of [0.006, 0.016, 0.036, 0.07]) ao -= (Math.max(0, r - forma(x + G[0] * r, y + G[1] * r, z + G[2] * r)) / r) * 0.235
    q = chaves.length; vert.set(ch, q); chaves.push(ch); v.push(x, y, z); n.push(G[0], G[1], G[2], Math.max(0.04, Math.min(1, ao))); return q
  }
  const quad = (a, b, c, d, vira) => (vira ? id.push(a, c, b, a, d, c) : id.push(a, b, c, a, c, d))
  for (let k = 0; k <= k1 - k0; k++) for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) {
    if (!minha(pi, X(i), Y(k0 + k), Z(j))) continue
    const o = g[k * L + j * nx + i], s = o < 0
    if (s !== g[k * L + j * nx + i + 1] < 0 && k > 0) quad(cel(i, j - 1, k - 1), cel(i, j, k - 1), cel(i, j, k), cel(i, j - 1, k), s)
    if (s !== g[k * L + (j + 1) * nx + i] < 0 && k > 0) quad(cel(i - 1, j, k - 1), cel(i, j, k - 1), cel(i, j, k), cel(i - 1, j, k), !s)
    if (k < k1 - k0 && s !== g[(k + 1) * L + j * nx + i] < 0) quad(cel(i - 1, j - 1, k), cel(i, j - 1, k), cel(i, j, k), cel(i - 1, j, k), s)
  }
  parentPort.postMessage({ chaves, v: new Float32Array(v), n: new Float32Array(n), id })
}
