import { girar, naVolta, passo } from '../domain/roteiro'
/** Roda do mouse, dedo e teclado viram movimento de câmera. Na estátua, giram; no escritório, um gesto por cena. */
export function criarGestos(m: { alvo(): number; ir(a: number): void; ativo(): boolean; virarFicha(s: number): void }) {
  let parado = 0, trava = 0
  const avancar = (s: 1 | -1, agora: number) => { if (agora < trava) return; trava = agora + 1000; m.ir(passo(m.alvo(), s)) }
  const rolaDentro = (e: Event, dy: number) => { const r = (e.target as Element).closest?.('.rolavel, .pagina'); return !!r && r.scrollHeight > r.clientHeight + 2 && (dy > 0 ? r.scrollTop + r.clientHeight < r.scrollHeight - 2 : r.scrollTop > 1) }
  addEventListener('wheel', (e) => {
    if (!m.ativo() || e.ctrlKey) return; if (rolaDentro(e, e.deltaY)) return; e.preventDefault()
    const d = (e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY) + e.deltaX, a = m.alvo(), pausa = e.timeStamp - parado; parado = e.timeStamp
    if (Math.abs(d) < 2) return
    if (naVolta(a) && !(a === 1 && d > 0) && e.timeStamp > trava) { const n = girar(a, Math.max(-160, Math.min(160, d)) * 0.00062); if (n === 1) trava = e.timeStamp + 700; m.ir(n) }
    // Um embalo de trackpad não conta como novo gesto
    else if (pausa > 140 || Math.abs(d) >= 90) avancar(d > 0 ? 1 : -1, e.timeStamp)
  }, { passive: false })

  let id = -1, x0 = 0, y0 = 0, a0 = 0, moveu = false, livre = false, eixo = ''
  addEventListener('pointerdown', (e) => {
    moveu = false; const alvo = e.target as Element; if (!m.ativo() || e.button || alvo.closest('button, a, input, select, textarea, label')) return
    id = e.pointerId; x0 = e.clientX; y0 = e.clientY; a0 = m.alvo(); eixo = ''; livre = !alvo.closest('.miolo')
  })
  addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return; const dx = e.clientX - x0, dy = e.clientY - y0; if (Math.hypot(dx, dy) < 8) return; moveu = true; eixo ||= Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
    if (a0 < 1) m.ir(girar(a0, -(eixo === 'x' ? dx / Math.min(innerWidth, 900) : dy / innerHeight) * 0.8))
  })
  const fim = (e: PointerEvent) => {
    if (e.pointerId !== id) return; id = -1; const dx = e.clientX - x0, dy = e.clientY - y0; if (!moveu || a0 < 1 || e.type === 'pointercancel') return
    if (eixo === 'y' && Math.abs(dy) > 50 && !rolaDentro(e, -dy)) avancar(dy < 0 ? 1 : -1, e.timeStamp); else if (eixo === 'x' && livre && Math.abs(dx) > 60 && Math.round(m.alvo()) !== 2) avancar(dx < 0 ? 1 : -1, e.timeStamp)
  }
  addEventListener('pointerup', fim); addEventListener('pointercancel', fim)
  addEventListener('keydown', (e) => {
    if (!m.ativo() || e.altKey || e.ctrlKey || e.metaKey || (e.target as Element).matches('input, select, textarea')) return
    const s = ['ArrowDown', 'PageDown', 'ArrowRight'].includes(e.key) ? 1 : ['ArrowUp', 'PageUp', 'ArrowLeft'].includes(e.key) ? -1 : 0; if (!s) return; e.preventDefault()
    const a = m.alvo(), h = e.key === 'ArrowRight' || e.key === 'ArrowLeft'
    if (h && Math.round(a) === 2) m.virarFicha(s); else if (naVolta(a) && !(a === 1 && s > 0)) m.ir(girar(a, s * 0.125)); else avancar(s as 1 | -1, e.timeStamp)
  })
  return { get arrastou() { return moveu } }
}
