// Transforma os originais de acervo/ nos arquivos leves de public/. Uso: node ferramentas/compactar.mjs
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, meshopt, prune, simplify, textureCompress, weld } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import { FloatType } from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { MATERIAIS, MODELOS } from './baixar.mjs'

const SAIDA = 'public/escritorio'
await mkdir(SAIDA, { recursive: true }); await mkdir('public/fotos', { recursive: true })
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })

/** Tecidos, couro e gesso saem em cinza claro: a cor é escolhida em src/three/materiais.ts. [ganho, soma] */
const NEUTROS = { leather_red_03: [1.25, 10], velour_velvet: [2.2, 20], quatrefoil_jacquard_fabric: [2.6, 20], white_plaster_02: [0.75, 105] }
/** Quanto da malha fica, erro aceito e lado máximo da textura. */
const AJUSTE = {
  ArmChair_01: [1, 0, 1024], book_encyclopedia_set_01: [0.03, 0.05, 1024], vintage_grandfather_clock_01: [0.7, 0.001, 1024], marble_bust_01: [0.4, 0.002, 512],
  brass_vase_03: [0.5, 0.003, 512], Chandelier_03: [0.4, 0.004, 512], mantel_clock_01: [0.25, 0.003, 512], fancy_picture_frame_02: [0.3, 0.003, 1024],
}
/** Fica só a capa de 10 volumes, e a lombada passa a ter títulos de biblioteca jurídica. */
// Início e fim de cada lombada na imagem, em pontos
const LOMBADAS = [[602.5, 626], [652, 668.5], [691, 705.5], [726, 743], [764, 779.5], [800, 812.5], [836, 860.5], [890, 913.5], [940.5, 964], [986.5, 1001]]
const TITULOS = ['DIREITO CIVIL', 'JURISPRUDÊNCIA', 'PROCESSO CIVIL', 'CONTRATOS', 'DIREITO PENAL', 'FAMÍLIA', 'TRABALHO', 'CONSTITUIÇÃO', 'OBRIGAÇÕES', 'SUCESSÕES']
async function prepararLivros(d) {
  let faixas = ''
  d.getRoot().listNodes().filter((n) => n.getMesh()).forEach((n, i) => {
    if (i % 2) return n.dispose()
    for (const p of n.getMesh().listPrimitives()) if (/paper/.test(p.getMaterial().getName())) p.dispose()
    const [a, b] = LOMBADAS[i / 2], t = TITULOS[(i / 2) % 10]
    faixas += `<rect x="${a}" y="23.5" width="${b - a}" height="80" fill="url(#c)"/><text transform="translate(${(a + b) / 2 - 2.6} 63) rotate(90)" text-anchor="middle" font-family="Georgia" font-size="7.4" font-weight="700" ${t.length > 12 ? 'textLength="70" lengthAdjust="spacingAndGlyphs"' : ''} fill="#f3dfa6">${t}</text>`
  })
  const cor = d.getRoot().listTextures().find((t) => /cover_diff/.test(t.getURI() + t.getName()))
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><defs><linearGradient id="c" x2="1" y2="0"><stop stop-color="#6b4017"/><stop offset=".3" stop-color="#a56a2e"/><stop offset=".65" stop-color="#9b6129"/><stop offset="1" stop-color="#653b14"/></linearGradient></defs>${faixas}</svg>`
  cor.setImage(await sharp(cor.getImage()).composite([{ input: Buffer.from(svg) }]).png().toBuffer()).setMimeType('image/png')
}
const kb = async (f) => Math.round((await stat(f)).size / 1024)

await Promise.all(MODELOS.map(async (m) => {
  const d = await io.read(`acervo/${m}/${m}.gltf`), [ratio, error, lado] = AJUSTE[m]
  const conta = () => d.getRoot().listMeshes().flatMap((x) => x.listPrimitives()).reduce((s, p) => s + p.getIndices().getCount() / 3, 0), antes = conta()
  if (m.startsWith('book')) await prepararLivros(d)
  await d.transform(dedup(), weld(), ...(ratio < 1 ? [simplify({ simplifier: MeshoptSimplifier, ratio, error })] : []), prune(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [lado, lado], quality: 80 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
  const f = `${SAIDA}/${m}.glb`; await io.write(f, d); console.log(m, antes, '->', conta(), 'triângulos,', await kb(f), 'KB')
}))

// Materiais: cor, relevo e aspereza. A versão "-p" é a do celular
await Promise.all(MATERIAIS.flatMap((m) => [['', 1024], ['-p', 512]].map(async ([s, lado]) => {
  const de = (n) => sharp(`acervo/materiais/${m}/${n}.jpg`).resize(lado, lado), cinza = NEUTROS[m], para = (n) => `${SAIDA}/${m}-${n}${s}.webp`
  await Promise.all([(cinza ? de('cor').grayscale().linear(...cinza) : de('cor')).webp({ quality: 78 }).toFile(para('cor')), de('normal').webp({ quality: 82 }).toFile(para('normal')), de('arm').resize(lado / 2, lado / 2).extractChannel('green').webp({ quality: 75 }).toFile(para('aspero'))])
  if (!s) console.log(m, await kb(para('cor')) + await kb(para('normal')) + await kb(para('aspero')), 'KB')
})))

// Luz ambiente: 384 x 192, 4 bytes por ponto (RGBE)
{
  const b = await readFile('acervo/luz.hdr'), o = new HDRLoader().setDataType(FloatType).parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), W = 384, H = 192, s = new Uint8Array(W * H * 4)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = [0, 0, 0], x0 = Math.floor((x * o.width) / W), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * o.width) / W)), y0 = Math.floor((y * o.height) / H), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * o.height) / H)); let n = 0
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++, n++) for (let k = 0; k < 3; k++) c[k] += o.data[(j * o.width + i) * 4 + k]
    const m = Math.max(...c) / n, e = m > 1e-6 ? Math.ceil(Math.log2(m) + 1e-9) : -128, f = 255 / 2 ** e
    s.set([...c.map((v) => Math.min(255, Math.round((v / n) * f))), e + 128], (y * W + x) * 4)
  }
  await writeFile(`${SAIDA}/ambiente.bin`, s); console.log('ambiente', await kb(`${SAIDA}/ambiente.bin`), 'KB')
}
// Retrato: recorte vertical 4 x 5 em volta do rosto
await sharp('acervo/retrato/advogada.png').extract({ left: 322, top: 0, width: 576, height: 720 }).webp({ quality: 86 }).toFile('public/fotos/responsavel.webp')
console.log('retrato', await kb('public/fotos/responsavel.webp'), 'KB')

await import('./couro.mjs')
