import * as T from 'three'
import type { PecaPronta } from './materiais'
import { Obra, almofada, caixa, em, gola, moldura, torno } from './obra'

const esfera = (r: number, x: number, y: number, z: number) => { const g = new T.SphereGeometry(r, 14, 10); g.translate(x, y, z); return g }
/** Puxador de gaveta: alça de latão com duas rosetas. */
const puxador = (x: number, y: number, z: number, l = 0.11) => {
  const c = new T.CatmullRomCurve3([[-l / 2, 0, 0.004], [-l / 2, -0.006, 0.02], [-l / 4, -0.022, 0.028], [l / 4, -0.022, 0.028], [l / 2, -0.006, 0.02], [l / 2, 0, 0.004]].map((p) => new T.Vector3(...(p as T.Vector3Tuple)))), g: T.BufferGeometry[] = [new T.TubeGeometry(c, 20, 0.0038, 7)]
  for (const s of [-1, 1]) { const d = new T.CylinderGeometry(0.013, 0.015, 0.006, 16); d.rotateX(Math.PI / 2); d.translate((s * l) / 2, 0, 0.003); g.push(d) } g.forEach((q) => q.translate(x, y, z)); return g
}

export interface Livro { tipo: number; M: T.Matrix4; cor: T.Color }
export interface Vaga { x: number; y: number; larg: number }
const TONS = ['#d9cdbd', '#b9a78f', '#8a4548', '#5d7363', '#56627e', '#a98a66', '#6e574d', '#7f4a3c']
/** Estante de biblioteca: armários embaixo, prateleiras em cima e cornija. Devolve vagas para enfeites. */
export function estante(o: Obra, larg: number, M: T.Matrix4, r: () => number, larguras: number[], livros: Livro[], enfeites: (vao: number, prat: number) => boolean) {
  const n = Math.round(larg / 1.05), v = larg / n, BAIXO = 0.92, TOPO = 3.42, vagas: Vaga[] = [], j = (g: T.BufferGeometry | T.BufferGeometry[]) => o.por('jacaranda', g, M), e = (g: T.BufferGeometry | T.BufferGeometry[]) => o.por('escura', g, M)
  e([caixa(larg, 0.1, 0.45, 0, 0.05, 0.225), caixa(larg + 0.05, 0.035, 0.53, 0, BAIXO - 0.0175, 0.265, { r: 0.012, passo: 0.2 })]); j(caixa(larg, BAIXO - 0.135, 0.46, 0, 0.1 + (BAIXO - 0.135) / 2, 0.23))
  for (let i = 0; i < n * 2; i++) { const x = -larg / 2 + (v / 2) * (i + 0.5); j(almofada(v / 2 - 0.035, 0.7, x, 0.485, 0.462)); o.por('latao', [esfera(0.013, x + (i % 2 ? -1 : 1) * (v / 4 - 0.04), 0.55, 0.488)], M) }
  // Corpo de cima
  j(caixa(larg, TOPO - BAIXO, 0.02, 0, (TOPO + BAIXO) / 2, 0.01, { veio: 1, passo: 0.2 }))
  for (let i = 0; i <= n; i++) { const x = -larg / 2 + i * v; e(caixa(0.03, TOPO - BAIXO, 0.31, x, (TOPO + BAIXO) / 2, 0.165, { r: 0.003, passo: 0.15 })); j(caixa(0.075, TOPO - BAIXO, 0.022, x, (TOPO + BAIXO) / 2, 0.325, { r: 0.004 })); for (const s of [-1, 0, 1]) j(caixa(0.012, TOPO - BAIXO - 0.3, 0.012, x + s * 0.02, (TOPO + BAIXO) / 2, 0.336, { r: 0.0058, passo: 0.6 })); e([caixa(0.088, 0.09, 0.03, x, BAIXO + 0.045, 0.328), caixa(0.088, 0.06, 0.03, x, TOPO - 0.03, 0.328)]) }
  const prat = 5, h = (TOPO - 0.06 - BAIXO) / prat
  for (let p = 1; p < prat; p++) e(caixa(larg, 0.026, 0.3, 0, BAIXO + p * h, 0.165, { r: 0.005, passo: 0.15 }))
  e(caixa(larg + 0.04, 0.2, 0.34, 0, TOPO + 0.04, 0.17)); j(moldura([[0.34, -0.02], [0.352, -0.012], [0.352, 0.01], ...gola([0.36, 0.014], [0.45, 0.11]), [0.465, 0.115], [0.465, 0.145], [0, 0.145]], larg + 0.06, 0, TOPO + 0.13, 0))
  // Livros em coleções, com respiro e um ou outro volume tombado
  for (let i = 0; i < n; i++) for (let p = 0; p < prat; p++) {
    const base = BAIXO + p * h + (p ? 0.013 : 0), x0 = -larg / 2 + i * v + 0.045, x1 = x0 + v - 0.09; let x = x0
    if (enfeites(i, p)) { const w = 0.42, meio = r() < 0.5; vagas.push({ x: meio ? x0 + w / 2 : x1 - w / 2, y: base, larg: w }); if (meio) x = x0 + w }
    const fim = enfeites(i, p) && x === x0 ? x1 - 0.42 : x1
    while (x < fim - 0.05) {
      const q = 5 + Math.floor(r() * 14), cor = new T.Color(TONS[Math.floor(r() * TONS.length)]), k = 1.05 + r() * 0.42, seq = Math.floor(r() * larguras.length), fundo = 0.312 - r() * 0.012
      if (r() < 0.1) { x += 0.06 + r() * 0.16; continue }
      for (let c = 0; c < q; c++) {
        const tipo = (seq + c) % larguras.length, w = larguras[tipo] * k; if (x + w > fim) { x = fim; break }
        const M2 = em(x + w / 2, base, fundo - r() * 0.006, 0, k); livros.push({ tipo, M: M.clone().multiply(M2), cor: cor.clone().multiplyScalar(0.86 + r() * 0.2) }); x += w + 0.0012
      }
      if (r() < 0.22 && x + 0.13 < fim) { const tipo = seq, a = 0.16 + r() * 0.08, w = larguras[tipo] * k; const M2 = em(x + (w / 2) * Math.cos(a) + 0.237 * k * Math.sin(a), base + (w / 2) * Math.sin(a), fundo, 0, k).multiply(new T.Matrix4().makeRotationZ(a)); livros.push({ tipo, M: M.clone().multiply(M2), cor }); x += w + 0.237 * k * Math.sin(a) + 0.02 }
    }
  }
  return vagas
}

/** Mesa de sócio: tampo com couro e filete dourado, dois corpos com almofadas e gavetas do lado de quem trabalha. */
export function mesa(o: Obra, M: T.Matrix4, alt: number) {
  const j = (g: T.BufferGeometry | T.BufferGeometry[]) => o.por('jacaranda', g, M), e = (g: T.BufferGeometry | T.BufferGeometry[]) => o.por('escura', g, M), L = 2.5, F = 1.3
  // Moldura do tampo em quatro réguas; o couro fica embutido
  const b = 0.17; for (const s of [-1, 1]) j([caixa(L, 0.034, b, 0, alt - 0.017, (s * (F - b)) / 2, { r: 0.009, passo: 0.1 }), caixa(b, 0.034, F - 2 * b, (s * (L - b)) / 2, alt - 0.017, 0, { r: 0.004, passo: 0.1 })])
  o.por('couro', caixa(L - 2 * b, 0.03, F - 2 * b, 0, alt - 0.0172, 0, { r: 0.002, passo: 0.06 }), M)
  for (const s of [-1, 1]) for (const [d, w] of [[0.03, 0.0045], [0.042, 0.0018]]) o.por('latao', [caixa(L - 2 * b - 2 * d, 0.0008, w, 0, alt - 0.0019, s * (F / 2 - b - d), { r: 0.0002 }), caixa(w, 0.0008, F - 2 * b - 2 * d, s * (L / 2 - b - d), alt - 0.0019, 0, { r: 0.0002 })], M)
  e(caixa(L - 0.05, 0.022, F - 0.05, 0, alt - 0.045, 0, { r: 0.01 })); j(caixa(L - 0.1, 0.1, F - 0.1, 0, alt - 0.106, 0))
  for (const s of [-1, 1]) {
    const x = s * 0.83, w = 0.7, f = F - 0.16; j(caixa(w, alt - 0.23, f, x, 0.08 + (alt - 0.23) / 2, 0, { veio: 1 })); e([caixa(w + 0.05, 0.08, f + 0.05, x, 0.04, 0, { r: 0.014 }), caixa(w + 0.025, 0.02, f + 0.025, x, 0.09, 0, { r: 0.009 })])
    j(almofada(w - 0.09, 0.5, x, 0.36, f / 2)); j(almofada(f - 0.12, 0.5, 0, 0.36, 0).map((g) => g.rotateY((s * Math.PI) / 2).translate(x + (s * w) / 2, 0, 0)))
    for (const [y, a] of [[0.2, 0.2], [0.415, 0.17], [0.6, 0.14]]) { j([caixa(w - 0.08, a, 0.022, x, y, -f / 2, { r: 0.007, veio: 0 })]); o.por('latao', puxador(-x, y + 0.012, f / 2 + 0.011).map((g) => g.rotateY(Math.PI)), M) }
  }
  j(caixa(0.98, 0.5, 0.03, 0, 0.42, 0.42)); j(almofada(0.86, 0.4, 0, 0.42, 0.435))
}

/** Luminária de banqueiro. A cúpula verde fica fora do cálculo de luz porque ela mesma acende. */
export function luminaria(o: Obra, M: T.Matrix4) {
  const pe = torno([[0, 0], [0.098, 0], [0.104, 0.004], [0.104, 0.011], [0.098, 0.015], [0.09, 0.016], [0.082, 0.021], [0.05, 0.028], [0.026, 0.038], [0.016, 0.052], [0.0135, 0.07], [0.017, 0.08], [0.0135, 0.09], [0.0085, 0.1], [0.0085, 0.2], [0.014, 0.206], [0.014, 0.216], [0.0085, 0.222], [0.0085, 0.33], [0.012, 0.336], [0.012, 0.35], [0, 0.352]], 48), hastes: T.BufferGeometry[] = [pe]
  const braco = new T.TorusGeometry(0.062, 0.0045, 10, 40, Math.PI); braco.rotateY(Math.PI / 2); braco.rotateX(Math.PI / 2); braco.translate(0, 0.336, 0); hastes.push(braco.toNonIndexed())
  const eixo = new T.CylinderGeometry(0.004, 0.004, 0.3, 10); eixo.rotateZ(Math.PI / 2); eixo.translate(0, 0.372, 0); hastes.push(eixo)
  for (const s of [-1, 1]) hastes.push(esfera(0.009, s * 0.15, 0.372, 0)); const corr = new T.CylinderGeometry(0.0011, 0.0011, 0.12, 5); corr.translate(0.075, 0.3, 0.02); hastes.push(corr, esfera(0.0055, 0.075, 0.238, 0.02)); o.por('latao', hastes, M)
  const casca = (R: number, folga: number) => {
    const C = 0.142 - folga, nu = 44, nv = 26, pos: number[] = [], ind: number[] = []
    for (let i = 0; i <= nu; i++) { const u = (i / nu) * 2 - 1, k = Math.abs(u) > 0.78 ? Math.sqrt(Math.max(0, 1 - ((Math.abs(u) - 0.78) / 0.22) ** 2)) : 1, R2 = Math.max(0.004, R * k); for (let q = 0; q <= nv; q++) { const a = (q / nv - 0.5) * 3.7; pos.push(u * C, 0.352 + Math.cos(a) * R2 * 0.8, Math.sin(a) * R2 * 1.12) } }
    for (let i = 0; i < nu; i++) for (let q = 0; q < nv; q++) { const b = i * (nv + 1) + q; ind.push(b, b + 1, b + nv + 1, b + 1, b + nv + 2, b + nv + 1) }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals(); g.applyMatrix4(M); return g
  }
  const fora = new T.MeshPhysicalMaterial({ color: '#06281a', emissive: '#0a4526', emissiveIntensity: 0.3, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, side: T.DoubleSide }), dentro = new T.MeshBasicMaterial({ color: new T.Color(3.2, 2.3, 1.35), side: T.DoubleSide })
  const a = new T.Mesh(casca(0.084, 0), fora), b = new T.Mesh(casca(0.079, 0.004), dentro); a.castShadow = true; o.grupo.add(a, b); return { fora, dentro }
}

/** Cortina de veludo: pregas irregulares que abrem para baixo. */
export function cortinaDeVeludo(l: number, a: number, semente: number) {
  const g = new T.PlaneGeometry(l, a, 90, 14), p = g.getAttribute('position'), u = g.getAttribute('uv')
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) / a + 0.5, k = 1 - y * 0.35, f = x * 52 + semente + Math.sin(x * 9 + semente) * 1.3 + Math.sin(y * 3 + semente) * 0.25; p.setXYZ(i, x * (1 - 0.1 * y), p.getY(i), (Math.sin(f) * 0.05 + Math.sin(f * 2.1 + 1) * 0.012 + Math.sin(x * 17 + semente) * 0.015) * k); u.setXY(i, x * 1.9, p.getY(i)) }
  g.computeVertexNormals(); g.userData.metros = true; return g
}

export function mesinha(o: Obra, M: T.Matrix4) {
  o.por('jacaranda', torno([[0, 0.565], [0.29, 0.565], [0.305, 0.572], [0.31, 0.582], [0.305, 0.592], [0.298, 0.595], [0, 0.595]], 64), M)
  o.por('escura', torno([[0, 0.12], [0.03, 0.12], [0.045, 0.15], [0.05, 0.19], [0.032, 0.23], [0.024, 0.27], [0.03, 0.29], [0.024, 0.31], [0.022, 0.46], [0.034, 0.5], [0.05, 0.53], [0.09, 0.56], [0.09, 0.565], [0, 0.565]], 40), M)
  for (let i = 0; i < 3; i++) { const c = new T.CatmullRomCurve3([[0.02, 0.2, 0], [0.1, 0.19, 0], [0.18, 0.09, 0], [0.25, 0.022, 0], [0.29, 0.024, 0]].map((q) => new T.Vector3(...(q as T.Vector3Tuple)))), t = new T.TubeGeometry(c, 24, 0.017, 10); t.rotateY((i * Math.PI * 2) / 3 + 0.4); o.por('escura', t, M) }
}
export const larguraDosLivros = (pecas: PecaPronta[]) => pecas.map((p) => { p.geo.computeBoundingBox(); const b = p.geo.boundingBox!; p.geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -b.max.z); return b.max.x - b.min.x })
