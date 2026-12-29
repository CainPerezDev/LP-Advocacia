// Baixa os originais do Poly Haven (licença CC0) para acervo/. Depois rode ferramentas/compactar.mjs.
// Uso: node ferramentas/baixar.mjs
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { dirname, resolve, sep } from 'node:path'

export const MODELOS = ['ArmChair_01', 'book_encyclopedia_set_01', 'vintage_grandfather_clock_01', 'marble_bust_01', 'brass_vase_03', 'Chandelier_03', 'mantel_clock_01', 'fancy_picture_frame_02']
export const MATERIAIS = ['rosewood_veneer1', 'dark_wood', 'herringbone_parquet', 'leather_red_03', 'velour_velvet', 'quatrefoil_jacquard_fabric', 'white_plaster_02']
const DIRETO = process.argv[1]?.endsWith('baixar.mjs')
const LUZ = 'wooden_lounge', API = 'https://api.polyhaven.com/files/', DEST = resolve('acervo'), cab = { headers: { 'User-Agent': 'Mozilla/5.0' } }
let total = 0

async function salvar(arq, caminho) {
  const alvo = resolve(DEST, caminho)
  if (!alvo.startsWith(DEST + sep)) throw new Error('Caminho fora do acervo: ' + caminho)
  if (existsSync(alvo)) return
  if (new URL(arq.url).hostname !== 'dl.polyhaven.org') throw new Error('Endereço inesperado: ' + arq.url)
  const r = await fetch(arq.url, cab); if (!r.ok) throw new Error(r.status + ' ' + arq.url)
  const b = Buffer.from(await r.arrayBuffer())
  if (arq.md5 && createHash('md5').update(b).digest('hex') !== arq.md5) throw new Error('Arquivo corrompido: ' + caminho)
  await mkdir(dirname(alvo), { recursive: true }); await writeFile(alvo, b); total += b.length
}
const lista = async (id) => (await fetch(API + id, cab)).json()

if (DIRETO) await Promise.all([
  ...MODELOS.map(async (id) => { const g = (await lista(id)).gltf['1k'].gltf; await salvar(g, `${id}/${id}.gltf`); await Promise.all(Object.entries(g.include).map(([c, a]) => salvar(a, `${id}/${c}`))) }),
  ...[...MATERIAIS, 'brown_leather'].map(async (id) => {
    const f = await lista(id), cor = f.Diffuse ?? f[Object.keys(f).find((k) => /diff|^col/i.test(k))]
    if (!cor) throw new Error(id + ' sem cor: ' + Object.keys(f))
    await Promise.all([['cor', cor], ['normal', f.nor_gl], ['arm', f.arm]].map(([n, m]) => salvar(m['1k'].jpg, `materiais/${id}/${n}.jpg`)))
  }),
  lista(LUZ).then((f) => salvar(f.hdri['1k'].hdr, 'luz.hdr')),
])
if (DIRETO) console.log((total / 1e6).toFixed(1), 'MB baixados')
