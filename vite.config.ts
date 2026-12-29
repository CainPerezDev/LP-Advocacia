import { writeFile } from 'node:fs/promises'
import { type Plugin, defineConfig } from 'vite'

/** Só em desenvolvimento: recebe a luz calculada no navegador e grava em public/escritorio/luz.bin. */
const gravarLuz: Plugin = {
  name: 'gravar-luz', apply: 'serve',
  configureServer(s) {
    s.middlewares.use('/__luz', (req, res) => {
      const origem = req.headers.origin, fim = (c: number) => { res.statusCode = c; res.end() }
      if (req.method !== 'POST' || !origem || new URL(origem).host !== req.headers.host) return fim(403)
      const partes: Buffer[] = []; let n = 0
      req.on('data', (b: Buffer) => { n += b.length; if (n > 8e6) req.destroy(); else partes.push(b) })
      req.on('end', () => writeFile('public/escritorio/luz.bin', Buffer.concat(partes)).then(() => fim(204), () => fim(500)))
    })
  },
}
export default defineConfig({ base: './', plugins: [gravarLuz], build: { chunkSizeWarningLimit: 900 }, server: { watch: { ignored: ['**/acervo/**'] } } })
