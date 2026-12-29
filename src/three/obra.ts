import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Material, NomeMaterial, PecaPronta } from './materiais'
import { sorte } from './texturas'

export interface Parte { malha: T.Mesh; albedo: [number, number, number] }
/** Junta as peças por material: muitas peças, poucas chamadas de desenho. */
export class Obra {
  grupo = new T.Group(); partes: Parte[] = []; semLuz: T.Mesh[] = []
  private baldes = new Map<string, { geos: T.BufferGeometry[]; mat: T.Material; albedo: [number, number, number]; vidro: boolean; metros: number }>()
  private r = sorte(11)
  constructor(private m: Record<NomeMaterial, Material>) {}
  por(nome: NomeMaterial, geos: T.BufferGeometry | T.BufferGeometry[], M?: T.Matrix4) {
    const q = this.m[nome]
    for (const g of Array.isArray(geos) ? geos : [geos]) {
      // Cada peça usa um pedaço diferente da foto, como madeira cortada de tábuas diferentes
      if (q.metros && g.userData.metros) { const u = g.getAttribute('uv') as T.BufferAttribute, a = nome === 'piso' || nome === 'parede' ? 0 : this.r(), b = nome === 'piso' || nome === 'parede' ? 0 : this.r(); for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / q.metros + a, u.getY(i) / q.metros + b) }
      this.guardar(nome, g, q.mat, q.albedo, false, M)
    }
  }
  modelo(nome: string, pecas: PecaPronta[], albedo: [number, number, number], M: T.Matrix4) { pecas.forEach((p, i) => this.guardar(`${nome}${i}`, p.geo.clone(), p.mat, albedo, p.vidro, M)) }
  private guardar(chave: string, g: T.BufferGeometry, mat: T.Material, albedo: [number, number, number], vidro: boolean, M?: T.Matrix4) {
    if (M) g.applyMatrix4(M); if (!g.index) g.setIndex(Array.from({ length: g.getAttribute('position').count }, (_, i) => i)); g.userData = {}
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n)
    const b = this.baldes.get(chave) ?? { geos: [], mat, albedo, vidro, metros: 0 }; b.geos.push(g); this.baldes.set(chave, b)
  }
  fechar() {
    for (const b of this.baldes.values()) {
      const malha = new T.Mesh(mergeGeometries(b.geos)!, b.mat); malha.castShadow = !b.vidro; malha.receiveShadow = !b.vidro; malha.matrixAutoUpdate = false; this.grupo.add(malha)
      if (b.vidro) { malha.renderOrder = 3; this.semLuz.push(malha) } else this.partes.push({ malha, albedo: b.albedo })
    }
    this.baldes.clear()
  }
}

const linhas = (t: number, r: number, passo: number) => { const n = Math.max(1, Math.ceil((t - 2 * r) / passo)), v = [-t / 2]; for (let i = 0; i <= n; i++) v.push(-t / 2 + r + ((t - 2 * r) * i) / n); v.push(t / 2); return v }
/**
 * Caixa com quinas arredondadas, dividida em pedaços pequenos para receber a luz gravada.
 * O veio da madeira segue o lado mais comprido (ou `veio`), sempre em tamanho real.
 */
export function caixa(l: number, a: number, f: number, x = 0, y = 0, z = 0, { r = 0.006, passo = 0.3, veio }: { r?: number; passo?: number; veio?: 0 | 1 | 2 } = {}) {
  const t = [l, a, f], q = Math.min(r, l / 2.01, a / 2.01, f / 2.01), L = t.map((v) => linhas(v, q, passo)), pos: number[] = [], nor: number[] = [], uv: number[] = [], ind: number[] = [], eixoVeio = veio ?? t.indexOf(Math.max(...t))
  for (const [e, u, v] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [-1, 1]) {
    const base = pos.length / 3
    for (const b of L[v]) for (const c of L[u]) {
      const p = [0, 0, 0]; p[e] = (s * t[e]) / 2; p[u] = c; p[v] = b
      const d = p.map((k, i) => Math.min(t[i] / 2 - q, Math.max(q - t[i] / 2, k))), n = p.map((k, i) => k - d[i]), m = Math.hypot(...n) || 1
      pos.push(d[0] + (n[0] / m) * q + x, d[1] + (n[1] / m) * q + y, d[2] + (n[2] / m) * q + z); nor.push(n[0] / m, n[1] / m, n[2] / m)
      const longo = eixoVeio === e ? v : eixoVeio, outro = [u, v].find((k) => k !== longo)!; uv.push(p[outro], p[longo])
    }
    const nu = L[u].length
    for (let j = 0; j < L[v].length - 1; j++) for (let i = 0; i < nu - 1; i++) { const k = base + j * nu + i; if (s > 0) ind.push(k, k + 1, k + nu, k + 1, k + nu + 1, k + nu); else ind.push(k, k + nu, k + 1, k + 1, k + nu, k + nu + 1) }
  }
  return montar(pos, nor, uv, ind)
}
function montar(pos: number[], nor: number[], uv: number[], ind: number[]) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ind); g.userData.metros = true; return g
}
/** Moldura corrida: um desenho [saliência, altura] puxado ao longo de x, encostado em z = 0. */
export function moldura(desenho: [number, number][], comp: number, x = 0, y = 0, z = 0, passo = 0.3) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], ind: number[] = [], n = Math.max(1, Math.ceil(comp / passo)); let c = 0
  for (let i = 0; i < desenho.length - 1; i++) {
    const [z0, y0] = desenho[i], [z1, y1] = desenho[i + 1], d = Math.hypot(z1 - z0, y1 - y0), nz = (y1 - y0) / d, ny = -(z1 - z0) / d, b = pos.length / 3
    for (let k = 0; k <= n; k++) { const X = -comp / 2 + (comp * k) / n; pos.push(X + x, y0 + y, z0 + z, X + x, y1 + y, z1 + z); nor.push(0, ny, nz, 0, ny, nz); uv.push(c, X, c + d, X) }
    for (let k = 0; k < n; k++) ind.push(b + k * 2, b + k * 2 + 2, b + k * 2 + 1, b + k * 2 + 1, b + k * 2 + 2, b + k * 2 + 3); c += d
  }
  return montar(pos, nor, uv, ind)
}
/** Curva suave entre dois pontos de um desenho de moldura (gola, meia-cana). */
export const gola = (a: [number, number], b: [number, number], n = 7): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = t * t * (3 - 2 * t); return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * t] })
export function plano(l: number, a: number, passo = 0.12) {
  const g = new T.PlaneGeometry(l, a, Math.ceil(l / passo), Math.ceil(a / passo)), u = g.getAttribute('uv'), p = g.getAttribute('position'); for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i), p.getY(i)); g.userData.metros = true; return g
}
export function torno(pts: [number, number][], seg = 40) { const g = new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg); g.userData.metros = false; return g }
/** Almofada de marcenaria: filete em volta e painel saltado no meio. Frente em +z. */
export function almofada(l: number, a: number, x = 0, y = 0, z = 0) {
  const w = 0.02, g = [caixa(l - 0.09, a - 0.09, 0.022, x, y, z + 0.004, { r: 0.0105 })]
  for (const s of [-1, 1]) g.push(caixa(w, a, 0.02, x + (s * (l - w)) / 2, y, z + 0.004, { r: 0.008 }), caixa(l - w * 2, w, 0.02, x, y + (s * (a - w)) / 2, z + 0.004, { r: 0.008 }))
  return g
}
export const em = (x: number, y: number, z: number, ry = 0, e = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), ry), new T.Vector3(e, e, e))
