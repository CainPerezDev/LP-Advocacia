import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { comLuz } from './luzAssada'
import { tela } from './texturas'

const PASTA = `${import.meta.env.BASE_URL}escritorio/`
/** cor: tinge a foto do material. m: quantos metros cabem numa repetição. albedo: cor média, usada no cálculo da luz. */
interface Receita { foto?: string; cor: string; m?: number; aspero?: number; relevo?: number; gira?: boolean; metal?: number; verniz?: number; brilhoDeTecido?: string; albedo: [number, number, number]; doisLados?: boolean }
const RECEITAS = {
  jacaranda: { foto: 'rosewood_veneer1', cor: '#86908a', m: 1.15, aspero: 0.9, relevo: 0.5, verniz: 0.18, albedo: [0.12, 0.05, 0.022] },
  escura: { foto: 'dark_wood', cor: '#7f8a88', m: 0.9, aspero: 0.95, relevo: 0.45, gira: true, verniz: 0.18, albedo: [0.1, 0.04, 0.022] },
  piso: { foto: 'herringbone_parquet', cor: '#a89684', m: 1.9, aspero: 0.85, relevo: 0.8, albedo: [0.15, 0.085, 0.045] },
  parede: { foto: 'quatrefoil_jacquard_fabric', cor: '#5f7061', m: 1.1, aspero: 1, relevo: 1, albedo: [0.07, 0.1, 0.075] },
  gesso: { foto: 'white_plaster_02', cor: '#efe6d8', m: 2.4, aspero: 1, relevo: 0.35, albedo: [0.62, 0.56, 0.47] },
  couro: { foto: 'leather_red_03', cor: '#3d4a3c', m: 0.6, aspero: 0.95, relevo: 0.7, albedo: [0.03, 0.045, 0.03] },
  veludo: { foto: 'velour_velvet', cor: '#4a151c', m: 0.8, aspero: 1, relevo: 0.8, brilhoDeTecido: '#a5525c', albedo: [0.07, 0.008, 0.012], doisLados: true },
  latao: { cor: '#b98f52', metal: 1, aspero: 0.3, albedo: [0.35, 0.24, 0.1] },
  preto: { cor: '#0d0d10', aspero: 0.18, verniz: 1, albedo: [0.01, 0.01, 0.01] },
} satisfies Record<string, Receita>
export type NomeMaterial = keyof typeof RECEITAS | 'tapete' | 'papel'
export interface Material { mat: T.MeshStandardMaterial; albedo: [number, number, number]; metros: number }

export async function carregarMateriais(leve: boolean, r: T.WebGLRenderer) {
  const luz = await ambiente(r), L = new T.TextureLoader(), sufixo = leve ? '-p' : '', nitidez = leve ? 4 : 8
  const foto = async (arq: string, cor: boolean, gira = false) => {
    const t = await L.loadAsync(`${PASTA}${arq}${sufixo}.webp`); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = nitidez; if (cor) t.colorSpace = T.SRGBColorSpace; if (gira) t.rotation = Math.PI / 2; return t
  }
  const m = {} as Record<NomeMaterial, Material>
  await Promise.all((Object.entries(RECEITAS) as [NomeMaterial, Receita][]).map(async ([nome, q]) => {
    const [map, normalMap, roughnessMap] = q.foto ? await Promise.all([foto(q.foto + '-cor', true, q.gira), foto(q.foto + '-normal', false, q.gira), foto(q.foto + '-aspero', false, q.gira)]) : [null, null, null]
    const base = { color: q.cor, map, normalMap, roughnessMap, roughness: q.aspero ?? 1, metalness: q.metal ?? 0, envMap: luz, side: q.doisLados ? T.DoubleSide : T.FrontSide }, fisico = q.verniz || q.brilhoDeTecido
    const mat = fisico ? new T.MeshPhysicalMaterial({ ...base, clearcoat: q.verniz ?? 0, clearcoatRoughness: 0.32 }) : new T.MeshStandardMaterial(base)
    if (q.brilhoDeTecido && mat instanceof T.MeshPhysicalMaterial) { mat.sheen = 0.6; mat.sheenColor.set(q.brilhoDeTecido); mat.sheenRoughness = 0.5 }
    mat.normalScale.setScalar(q.relevo ?? 1); mat.envMapIntensity = q.metal ? 1.3 : 0.5
    m[nome] = { mat: comLuz(mat), albedo: q.albedo, metros: q.m ?? 1 }
  }))
  const pelo = m.veludo.mat.normalMap!.clone(); pelo.repeat.set(9, 6)
  m.tapete = { mat: comLuz(new T.MeshStandardMaterial({ map: texTapete(leve ? 1024 : 2048), normalMap: pelo, roughness: 1, envMap: luz, envMapIntensity: 0.15 })), albedo: [0.07, 0.035, 0.03], metros: 0 }
  m.papel = { mat: comLuz(new T.MeshStandardMaterial({ map: texFolha(), roughness: 0.85, envMap: luz, envMapIntensity: 0.4 })), albedo: [0.72, 0.68, 0.58], metros: 0 }
  return { m, luz }
}

/** Reflexos: uma sala de verdade fotografada em 360 graus (Poly Haven, CC0), guardada em RGBE. */
async function ambiente(r: T.WebGLRenderer) {
  const b = await fetch(PASTA + 'ambiente.bin'); if (!b.ok) throw new Error('A luz ambiente não carregou')
  const o = new Uint8Array(await b.arrayBuffer()), d = new Uint16Array(o.length)
  for (let i = 0; i < o.length; i += 4) { const f = 2 ** (o[i + 3] - 128) / 255; for (let k = 0; k < 3; k++) d[i + k] = T.DataUtils.toHalfFloat(Math.min(5, o[i + k] * f)); d[i + 3] = 15360 }
  const t = new T.DataTexture(d, 384, 192, T.RGBAFormat, T.HalfFloatType); t.mapping = T.EquirectangularReflectionMapping; t.colorSpace = T.LinearSRGBColorSpace; t.magFilter = t.minFilter = T.LinearFilter; t.flipY = true; t.needsUpdate = true
  const g = new T.PMREMGenerator(r), e = g.fromEquirectangular(t).texture; g.dispose(); t.dispose(); return e
}

export interface PecaPronta { geo: T.BufferGeometry; mat: T.MeshStandardMaterial; vidro: boolean }
const leitor = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
/** Abre um modelo e devolve as peças já em metros, prontas para posicionar. */
export async function carregarModelo(nome: string, luz: T.Texture, modo: 'vertice' | 'livro' = 'vertice'): Promise<PecaPronta[]> {
  const g = await leitor.loadAsync(`${PASTA}${nome}.glb`), pecas: PecaPronta[] = [], feitos = new Map<string, T.MeshStandardMaterial>(); g.scene.updateMatrixWorld(true)
  g.scene.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const orig = o.material as T.MeshStandardMaterial, vidro = /glass/i.test(orig.name); let mat = feitos.get(orig.uuid)
    if (!mat) {
      mat = vidro ? new T.MeshStandardMaterial({ color: '#dfe6e4', transparent: true, opacity: 0.14, roughness: 0.06, envMap: luz, envMapIntensity: 1.2, depthWrite: false }) : comLuz(new T.MeshStandardMaterial({ map: orig.map, normalMap: orig.normalMap, roughnessMap: orig.roughnessMap, metalnessMap: orig.metalnessMap, metalness: orig.metalness, roughness: orig.roughness, color: orig.color, side: orig.side, envMap: luz, envMapIntensity: 1 }), modo)
      feitos.set(orig.uuid, mat)
    }
    // Desfaz a compactação: números comuns, na escala real
    const de = o.geometry as T.BufferGeometry, geo = new T.BufferGeometry()
    for (const [n, k] of [['position', 3], ['normal', 3], ['uv', 2]] as const) { const a = de.getAttribute(n), v = new Float32Array(a.count * k); for (let i = 0; i < a.count; i++) for (let c = 0; c < k; c++) v[i * k + c] = a.getComponent(i, c); geo.setAttribute(n, new T.BufferAttribute(v, k)) }
    geo.setIndex(Array.from(de.index!.array)); geo.applyMatrix4(o.matrixWorld); if (geo.index!.count === 6) repartir(geo); pecas.push({ geo, mat, vidro })
  })
  return pecas
}

/** Um quadrado de 4 pontos vira uma grade: sem isso a tela do quadro só recebe a luz das quinas, escondidas na moldura. */
function repartir(g: T.BufferGeometry, n = 12) {
  const p = g.getAttribute('position'), ix = g.index!, bases = [0, 1, 2].map((k) => ix.getX(k)), outro = [3, 4, 5].map((k) => ix.getX(k)).find((k) => !bases.includes(k))!, longe = (a: number) => Math.hypot(p.getX(a) - p.getX(outro), p.getY(a) - p.getY(outro), p.getZ(a) - p.getZ(outro))
  const a = [...bases].sort((x, y) => longe(y) - longe(x))[0], k = bases.indexOf(a), b = bases[(k + 1) % 3], d = bases[(k + 2) % 3]
  for (const nome of ['position', 'normal', 'uv']) { const t = g.getAttribute(nome), s = t.itemSize, v = new Float32Array((n + 1) ** 2 * s); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) for (let c = 0; c < s; c++) { const o = t.getComponent(a, c); v[(j * (n + 1) + i) * s + c] = o + ((t.getComponent(b, c) - o) * i + (t.getComponent(d, c) - o) * j) / n } g.setAttribute(nome, new T.BufferAttribute(v, s)) }
  const q: number[] = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * (n + 1) + i; q.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1) } g.setIndex(q)
}

/** Folha datilografada, vista de longe: linhas de palavras, não um texto legível. */
const texFolha = () => tela(256, 360, (g, w, h, r) => {
  g.fillStyle = '#efe9db'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a4740'; g.fillRect(74, 34, 108, 5)
  for (let y = 60; y < h - 40; y += 8) { if (r() < 0.12) continue; let x = 30; const fim = r() < 0.2 ? 60 + r() * 120 : w - 30; while (x < fim) { const l = 5 + r() * 18; g.globalAlpha = 0.55 + r() * 0.25; g.fillRect(x, y, Math.min(l, fim - x), 2.4); x += l + 4 } }
  g.globalAlpha = 1
})
/** Tapete persa sóbrio: desenho miúdo repetido (herati), medalhão discreto e barras. De perto é trama, de longe é cor. */
const texTapete = (W: number) => tela(W, Math.round(W * 0.66), (g, w, h, r) => {
  const e = w / 2048, VINHO = [66, 24, 24], AZUL = [26, 33, 45], AREIA = [138, 114, 82], FERRUGEM = [104, 50, 36], OLIVA = [74, 70, 48]
  const cor = (c: number[], v = 16) => { const d = (r() - 0.5) * v; return `rgb(${c.map((k) => Math.round(k + d)).join()})` }
  g.fillStyle = cor(AZUL, 0); g.fillRect(0, 0, w, h)
  const flor = (x: number, y: number, t: number, a: number[], b: number[], giro = 0) => {
    for (const [k, c] of [[1, a], [0.62, b]] as const) { g.fillStyle = cor(c); g.beginPath(); for (let i = 0; i <= 24; i++) { const q = giro + (i / 24) * 6.2832, d = t * k * (0.72 + 0.28 * Math.cos((q - giro) * 6)); g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d) } g.fill() } g.fillStyle = cor(a); g.beginPath(); g.arc(x, y, t * 0.2, 0, 7); g.fill()
  }
  const folha = (x: number, y: number, t: number, q: number, c: number[]) => { g.save(); g.translate(x, y); g.rotate(q); g.fillStyle = cor(c); g.beginPath(); g.moveTo(-t, 0); g.quadraticCurveTo(-t * 0.1, -t * 0.62, t, 0); g.quadraticCurveTo(0, -t * 0.12, -t, 0); g.fill(); g.restore() }
  const quadro = (d: number, c: number[], l: number) => { g.strokeStyle = cor(c, 0); g.lineWidth = l * e; g.strokeRect(d * e, d * e, w - 2 * d * e, h - 2 * d * e) }
  // Barras: fio, barra estreita, barra larga, barra estreita, fio
  quadro(20, VINHO, 40); quadro(44, AREIA, 4); quadro(62, FERRUGEM, 30); quadro(80, AREIA, 4); quadro(228, AREIA, 4); quadro(246, FERRUGEM, 30); quadro(264, AREIA, 4)
  const volta = (d: number, p: number, f: (x: number, y: number, n: number, q: number) => void) => { const L = w - 2 * d * e, H = h - 2 * d * e, a = Math.round(L / (p * e)), b = Math.round(H / (p * e)); let n = 0; for (let i = 0; i < a; i++) { f(d * e + (L * i) / a, d * e, n++, 0); f(w - d * e - (L * i) / a, h - d * e, n, Math.PI) } for (let i = 0; i < b; i++) { f(w - d * e, d * e + (H * i) / b, n++, Math.PI / 2); f(d * e, h - d * e - (H * i) / b, n, -Math.PI / 2) } }
  for (const d of [62, 246]) volta(d, 22, (x, y, n) => flor(x, y, 7 * e, n % 2 ? AREIA : AZUL, FERRUGEM, 0.3))
  volta(154, 104, (x, y, n, q) => { const c = Math.cos(q), s = Math.sin(q); for (const k of [-1, 1]) { folha(x + (c * 34 - s * 26 * k) * e, y + (s * 34 + c * 26 * k) * e, 26 * e, q + k * 0.7, k > 0 ? OLIVA : FERRUGEM); folha(x + (-c * 34 - s * 34 * k) * e, y + (-s * 34 + c * 34 * k) * e, 20 * e, q + Math.PI - k * 0.6, AREIA) } flor(x, y, 27 * e, n % 2 ? VINHO : AREIA, n % 2 ? AREIA : VINHO); flor(x + c * 52 * e, y + s * 52 * e, 13 * e, FERRUGEM, AREIA) })
  // Campo
  const B = 272 * e; g.fillStyle = cor(VINHO, 0); g.fillRect(B, B, w - 2 * B, h - 2 * B); g.save(); g.beginPath(); g.rect(B, B, w - 2 * B, h - 2 * B); g.clip()
  const P = 66 * e, herati = (fundo: number[]) => { for (let b = -9; b <= 9; b++) for (let a = -13; a <= 13; a++) { const x = w / 2 + (a + (b & 1 ? 0.5 : 0)) * P, y = h / 2 + b * P * 0.62; g.strokeStyle = cor(OLIVA, 10); g.lineWidth = 2.2 * e; g.beginPath(); g.moveTo(x - P * 0.5, y); g.lineTo(x, y - P * 0.31); g.lineTo(x + P * 0.5, y); g.lineTo(x, y + P * 0.31); g.closePath(); g.stroke(); flor(x, y, 11 * e, (a + b) & 1 ? AREIA : FERRUGEM, fundo); for (const s of [-1, 1]) { folha(x + s * 19 * e, y - 9 * e, 9 * e, s * 0.6, OLIVA); folha(x + s * 19 * e, y + 9 * e, 9 * e, -s * 0.6, FERRUGEM) } flor(x + P * 0.5, y, 5 * e, AREIA, fundo) } }
  herati(AZUL)
  const contorno = (k: number) => { g.beginPath(); for (let i = 0; i <= 360; i++) { const a = (i / 360) * 6.2832, q = k * (0.94 + 0.06 * Math.abs(Math.cos(a * 8))) * (1 + 0.12 * Math.abs(Math.cos(a)) ** 6); g.lineTo(w / 2 + Math.cos(a) * 400 * e * q, h / 2 + Math.sin(a) * 235 * e * q) } }
  for (const [k, c] of [[1, AREIA], [0.985, AZUL]] as const) { contorno(k); g.fillStyle = cor(c, 0); g.fill() } g.save(); contorno(0.95); g.clip(); herati(VINHO); g.restore()
  for (const [k, c] of [[0.46, AREIA], [0.445, FERRUGEM], [0.3, AREIA], [0.288, VINHO]] as const) { contorno(k); g.fillStyle = cor(c, 0); g.fill() } for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.2832; flor(w / 2 + Math.cos(a) * 150 * e, h / 2 + Math.sin(a) * 88 * e, 13 * e, i & 1 ? AREIA : AZUL, VINHO) } for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832; folha(w / 2 + Math.cos(a) * 58 * e, h / 2 + Math.sin(a) * 36 * e, 24 * e, a, AREIA) } flor(w / 2, h / 2, 26 * e, AREIA, AZUL); g.restore()
  // Lã: faixas de tingimento e fio a fio
  for (let i = 0; i < 200; i++) { g.globalAlpha = 0.07; g.fillStyle = r() < 0.55 ? '#000' : '#8a7050'; const x = r() * w; g.fillRect(x, 0, (3 + r() * 26) * e, h) }
  for (let i = 0; i < 130000; i++) { g.globalAlpha = 0.13; g.fillStyle = r() < 0.55 ? '#000' : '#cdb894'; g.fillRect(r() * w, r() * h, 1.6 * e, 4 * e) } g.globalAlpha = 1
})
