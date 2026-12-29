import * as T from 'three'
/** Texturas desenhadas na hora: nada para baixar. */
type Pincel = (g: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void
export const sorte = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
export function tela(w: number, h: number, pinta: Pincel, cor = true, rep: [number, number] = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d')!, w, h, sorte(7))
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; if (cor) t.colorSpace = T.SRGBColorSpace
  return t
}
const madeira = (base: string, veio: string, luz: string): Pincel => (g, w, h, r) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 420; i++) {
    const x = r() * w, f = r() * 6, a = 2 + r() * 9; g.globalAlpha = 0.05 + r() * 0.17; g.strokeStyle = r() < 0.72 ? veio : luz; g.lineWidth = 0.5 + r() * 2.6; g.beginPath()
    for (let y = -10; y <= h + 10; y += 16) { const X = x + Math.sin((y / h) * Math.PI * 2 + f) * a + Math.sin((y / h) * Math.PI * 4 + f * 2) * a * 0.35; if (y < 0) g.moveTo(X, y); else g.lineTo(X, y) }
    g.stroke()
  }
  g.globalAlpha = 0.25; g.fillStyle = veio; for (let i = 0; i < 1600; i++) g.fillRect(r() * w, r() * h, 1, 3 + r() * 12)
  g.globalAlpha = 1
}
export const texMogno = () => tela(512, 512, madeira('#57351f', '#1f0f08', '#94693f'))
export const texPiso = (rep: number) => tela(1024, 1024, (g, w, _h, r) => {
  const n = 4, q = w / n
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    const claro = (a + b) % 2 === 0; g.save(); g.beginPath(); g.rect(a * q, b * q, q, q); g.clip()
    const v = r() * 14; g.fillStyle = claro ? `rgb(${196 + v},${188 + v},${176 + v})` : `rgb(${34 + v},${32 + v},${34 + v})`; g.fillRect(a * q, b * q, q, q)
    for (let i = 0; i < 16; i++) {
      let x = a * q + r() * q, y = b * q + r() * q, d = r() * 6.3; g.strokeStyle = claro ? '#6d655c' : '#b9ae9d'; g.globalAlpha = 0.06 + r() * (claro ? 0.2 : 0.24); g.lineWidth = 0.4 + r() * 2; g.beginPath(); g.moveTo(x, y)
      for (let k = 0; k < 26; k++) { d += (r() - 0.5) * 0.9; x += Math.cos(d) * 13; y += Math.sin(d) * 13; g.lineTo(x, y) } g.stroke()
    }
    g.globalAlpha = 0.8; g.strokeStyle = '#151212'; g.lineWidth = 2; g.strokeRect(a * q, b * q, q, q); g.restore()
  }
}, true, [rep, rep])
export const texInscricao = (texto: string) => tela(1024, 192, (g, w, h) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.font = '116px Marcellus, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '26px'
  g.fillStyle = '#ffffff'; g.fillText(texto, w / 2 + 14, h / 2 + 7); g.fillStyle = '#4a4238'; g.fillText(texto, w / 2 + 13, h / 2 + 4)
})
