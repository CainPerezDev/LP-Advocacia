import * as T from 'three'
import { guardar } from './luzAssada'
import type { Janela, Lampada, Pedido } from './assar.worker'
import type { Livro } from './moveis'
import type { Parte } from './obra'

interface Cena { partes: Parte[]; livros: Livro[]; medidas: number[]; raios: number; janelas: Janela[]; lampadas: Lampada[]; sol: Pedido['sol'] }
/** Calcula a luz da sala em todos os núcleos e grava em public/escritorio/luz.bin (pelo servidor de desenvolvimento). */
export async function assar(c: Cena) {
  const inicio = performance.now(), tri: number[] = [], cor: number[] = [], pontos: number[] = [], v = new T.Vector3(), n = new T.Vector3(), N = new T.Matrix3()
  let vertices = 0
  for (const { malha, albedo } of c.partes) {
    const g = malha.geometry, p = g.getAttribute('position'), q = g.getAttribute('normal'), M = malha.matrixWorld, ps: number[] = []; N.getNormalMatrix(M); vertices += p.count
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); n.fromBufferAttribute(q, i).applyMatrix3(N).normalize(); ps.push(v.x, v.y, v.z); pontos.push(v.x, v.y, v.z, n.x, n.y, n.z) }
    // O lustre não faz sombra dele mesmo: as velas ficam dentro da armação
    if (v.y > 2.9 && Math.hypot(v.x, v.z + 13.7) < 0.6 && albedo[0] === 0.3) continue
    const ix = g.index!; for (let i = 0; i < ix.count; i++) { const k = ix.getX(i) * 3; tri.push(ps[k], ps[k + 1], ps[k + 2]) } for (let i = 0; i < ix.count / 3; i++) cor.push(...albedo)
  }
  const cubo = new T.BoxGeometry(1, 1, 1), cp = cubo.getAttribute('position'), ci = cubo.index!
  for (const l of c.livros) {
    const w = c.medidas[l.tipo], a = new T.Color(0.2, 0.1, 0.05).multiply(l.cor); for (let i = 0; i < ci.count; i++) { v.fromBufferAttribute(cp, ci.getX(i)); v.set(v.x * w * 0.98, (v.y + 0.5) * 0.236, (v.z - 0.5) * 0.162).applyMatrix4(l.M); tri.push(v.x, v.y, v.z) } for (let i = 0; i < 12; i++) cor.push(a.r, a.g, a.b)
    N.getNormalMatrix(l.M); n.set(0, 0, 1).applyMatrix3(N).normalize(); for (const y of [0.03, 0.205]) { v.set(0, y, 0.004).applyMatrix4(l.M); pontos.push(v.x, v.y, v.z, n.x, n.y, n.z) }
  }
  const total = pontos.length / 6, base = { tri: new Float32Array(tri), cor: new Float32Array(cor), pontos: new Float32Array(pontos), janelas: c.janelas, lampadas: c.lampadas, sol: c.sol, raios: c.raios }, saida = new Uint8Array(8 + total * 3); new Uint32Array(saida.buffer, 0, 2).set([vertices, c.livros.length])
  // Fatias pequenas, para nenhum núcleo ficar esperando
  const nucleos = Math.max(1, Math.min(10, navigator.hardwareConcurrency - 2)), F = Math.ceil(total / (nucleos * 6)); let prox = 0
  await Promise.all(Array.from({ length: nucleos }, () => new Promise<void>((ok, falha) => {
    const w = new Worker(new URL('./assar.worker.ts', import.meta.url), { type: 'module' }), pega = () => { if (prox >= total) { w.terminate(); ok(); return } const de = prox; prox = Math.min(total, prox + F); w.postMessage({ ...base, de, ate: prox } satisfies Pedido) }
    w.onerror = (e) => { w.terminate(); falha(new Error(e.message)) }
    w.onmessage = (e) => { if (!e.data.saida) return; const s = e.data.saida as Float32Array; for (let i = 0; i < s.length; i++) saida[8 + e.data.de * 3 + i] = guardar(s[i]); pega() }; pega()
  })))
  const r = await fetch('/__luz', { method: 'POST', body: saida }); if (!r.ok) throw new Error('Não consegui gravar luz.bin: ' + r.status)
  return `${total} pontos, ${tri.length / 9} triângulos, ${Math.round((performance.now() - inicio) / 1000)} s`
}
