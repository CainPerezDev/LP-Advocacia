// Couro marrom da capa da pasta (public/escritorio/couro-marrom.webp): cor escaneada + relevo iluminado de cima. Uso: node ferramentas/couro.mjs
import sharp from 'sharp'
const L = 640, de = (n) => sharp(`acervo/materiais/brown_leather/${n}.jpg`).resize(L, L).removeAlpha().raw().toBuffer(), [cor, rel] = await Promise.all([de('cor'), de('normal')])
const COR = [104, 62, 36], RELEVO = 2.6, luz = [-0.5, 0.62, 0.6], media = cor.reduce((a, b) => a + b) / cor.length, s = Buffer.alloc(L * L * 3)
for (let i = 0; i < s.length; i += 3) {
  const x = (rel[i] / 127.5 - 1) * RELEVO, y = (rel[i + 1] / 127.5 - 1) * RELEVO, n = Math.hypot(x, y, 1), d = Math.max(0, (x * luz[0] + y * luz[1] + luz[2]) / n) / luz[2]
  const tom = (cor[i] + cor[i + 1] + cor[i + 2]) / 3 / media
  for (let k = 0; k < 3; k++) s[i + k] = Math.min(255, COR[k] * (0.45 + 0.55 * tom) * (0.25 + 0.75 * d) + Math.max(0, d - 1.25) * 60)
}
console.log((await sharp(s, { raw: { width: L, height: L, channels: 3 } }).webp({ quality: 62 }).toFile('public/escritorio/couro-marrom.webp')).size >> 10, 'KB')
