import * as T from 'three'
import { FORCA_DA_LUZ, lerLuz } from './luzAssada'
import { carregarMateriais, carregarModelo } from './materiais'
import { type Livro, cortinaDeVeludo, estante, larguraDosLivros, luminaria, mesa, mesinha } from './moveis'
import { Obra, almofada, caixa, em, gola, moldura, plano, torno } from './obra'
import { sorte, tela } from './texturas'

export const SALA = { z0: -9.8, z1: -17.6, x: 4.8, alt: 4.1 }
const { z0: Z0, z1: Z1, x: X, alt: ALT } = SALA, MEIO = (Z0 + Z1) / 2, FUNDO = Z0 - Z1
const JANELAS = [-12.35, -15.4], JL = 1.36, JB = 1.0, JT = 3.5
/** De onde vem o sol da tarde. Palco.ts usa a mesma posição na sombra do sol. */
export const SOL = { de: [21, 13.2, -8.2] as T.Vector3Tuple, para: [X, 2.25, -13.87] as T.Vector3Tuple, cor: '#ffd6a6', forca: 12 }
const MESA = { z: -13.9, y: 0.8 }, LAMPADA: T.Vector3Tuple = [-0.95, MESA.y + 0.335, MESA.z - 0.3], LUSTRE: T.Vector3Tuple = [0, ALT - 0.02, -13.7]

/** Luzes embutidas que lavam as estantes e o quadro, como em biblioteca de verdade. [posição, força] */
const LUZ_DAS_ESTANTES = [...[-11.4, -13, -14.6, -16.2].map((z) => ({ pos: [-X + 1.35, 3.62, z], cor: [1.5, 1.12, 0.74] })), ...[-3.6, -1.9, 1.9, 3.6].map((x) => ({ pos: [x, 3.62, Z1 + 1.35], cor: [1.25, 0.93, 0.62] })), { pos: [0, 3.25, Z1 + 0.62], cor: [0.75, 0.58, 0.4] }]

export async function criarGabinete(renderer: T.WebGLRenderer, leve: boolean) {
  const { m, luz } = await carregarMateriais(leve, renderer)
  const [livrosM, cadeira, relogio, busto, vaso, lustre, deMesa, quadro] = await Promise.all([carregarModelo('book_encyclopedia_set_01', luz, 'livro'), ...['ArmChair_01', 'vintage_grandfather_clock_01', 'marble_bust_01', 'brass_vase_03', 'Chandelier_03', 'mantel_clock_01', 'fancy_picture_frame_02'].map((n) => carregarModelo(n, luz))])
  const o = new Obra(m), grupo = o.grupo, r = sorte(21)

  // ---- Paredes, piso e teto
  const piso = plano(X * 2, FUNDO, 0.1); piso.rotateX(-Math.PI / 2); o.por('piso', piso, em(0, 0.002, MEIO))
  const teto = plano(X * 2, FUNDO, 0.2); teto.rotateX(Math.PI / 2); o.por('gesso', teto, em(0, ALT, MEIO))
  const parede = (l: number, a: number, x: number, y: number, z: number, ry: number) => o.por('parede', plano(l, a, 0.14), em(x, y, z, ry))
  parede(X * 2, ALT, 0, ALT / 2, Z1, 0); parede(FUNDO, ALT, -X, ALT / 2, MEIO, Math.PI / 2); for (const s of [-1, 1]) parede(X - 1.3, ALT, (s * (X + 1.3)) / 2, ALT / 2, Z0, Math.PI); parede(2.6, ALT - 3.7, 0, (ALT + 3.7) / 2, Z0, Math.PI)
  // Parede das janelas, com vãos fundos de verdade
  const D = Math.PI / -2, cortes = [Z0, JANELAS[0] + JL / 2, JANELAS[0] - JL / 2, JANELAS[1] + JL / 2, JANELAS[1] - JL / 2, Z1]
  parede(FUNDO, ALT - JT, X, (ALT + JT) / 2, MEIO, D); parede(FUNDO, JB, X, JB / 2, MEIO, D); for (let i = 0; i < 6; i += 2) parede(cortes[i] - cortes[i + 1], JT - JB, X, (JT + JB) / 2, (cortes[i] + cortes[i + 1]) / 2, D)
  // Bloqueio por fora: só para o sol não atravessar a parede
  const massa: T.BufferGeometry[] = [caixa(0.05, 3, FUNDO + 3, X + 0.34, JT + 1.5, MEIO), caixa(0.05, JB, FUNDO + 3, X + 0.34, JB / 2, MEIO)]; for (let i = 0; i < 6; i += 2) massa.push(caixa(0.05, JT - JB, cortes[i] - cortes[i + 1] + (i === 2 ? 0 : 1.5), X + 0.34, (JT + JB) / 2, (cortes[i] + cortes[i + 1]) / 2 + (i === 0 ? 0.75 : i === 4 ? -0.75 : 0))); o.por('gesso', massa)

  // ---- Lambri, rodapé, guarda-cadeira e sancas em toda a volta
  const RODAPE: [number, number][] = [[0.03, 0], [0.03, 0.12], ...gola([0.03, 0.125], [0.012, 0.16]), [0, 0.165]], GUARDA: [number, number][] = [[0.012, 0], ...gola([0.014, 0.004], [0.045, 0.035]), [0.055, 0.04], [0.055, 0.06], ...gola([0.05, 0.063], [0.02, 0.085]), [0, 0.09]]
  const SANCA: [number, number][] = [[0.015, 0], [0.02, 0.012], [0.02, 0.03], ...gola([0.03, 0.034], [0.09, 0.11]), [0.105, 0.112], [0.105, 0.13], ...gola([0.115, 0.133], [0.22, 0.235], 10), [0.24, 0.24], [0.24, 0.262]]
  const lambri = (l: number, x: number, z: number, ry: number) => {
    const M = em(x, 0, z, ry), n = Math.max(1, Math.round(l / 0.78)), v = l / n; o.por('jacaranda', caixa(l, 0.92, 0.02, 0, 0.46, 0.01, { r: 0.001, veio: 1, passo: 0.2 }), M); for (let i = 0; i < n; i++) o.por('jacaranda', almofada(v - 0.13, 0.58, -l / 2 + v * (i + 0.5), 0.52, 0.02), M)
    o.por('escura', [moldura(RODAPE, l, 0, 0, 0.012), moldura(GUARDA, l, 0, 0.88, 0.008)], M)
  }
  const sanca = (l: number, x: number, z: number, ry: number) => o.por('gesso', moldura(SANCA, l, 0, ALT - 0.262, 0, 0.2), em(x, 0, z, ry))
  lambri(2.1, 0, Z1, 0); lambri(FUNDO, X, MEIO, D); for (const s of [-1, 1]) lambri(X - 1.7, (s * (X + 1.7)) / 2, Z0, Math.PI); sanca(X * 2, 0, Z1, 0); sanca(X * 2, 0, Z0, Math.PI); sanca(FUNDO, -X, MEIO, -D); sanca(FUNDO, X, MEIO, D)
  // Teto em caixotões
  const vig: T.BufferGeometry[] = []; for (const x of [-1.75, 1.75]) vig.push(caixa(0.24, 0.16, FUNDO, x, ALT - 0.08, MEIO, { r: 0.012 }), caixa(0.32, 0.05, FUNDO, x, ALT - 0.025, MEIO, { r: 0.02 })); for (const z of [-11.9, -15.5]) vig.push(caixa(X * 2, 0.158, 0.24, 0, ALT - 0.079, z, { r: 0.012 }), caixa(X * 2, 0.05, 0.32, 0, ALT - 0.025, z, { r: 0.02 })); o.por('gesso', vig)
  o.por('gesso', torno([[0, -0.05], [0.05, -0.05], [0.09, -0.035], [0.16, -0.03], [0.2, -0.045], [0.25, -0.035], [0.3, -0.012], [0.32, 0]].map(([a, b]) => [a, b] as [number, number]), 64), em(LUSTRE[0], ALT - 0.001, LUSTRE[2]))

  // ---- Janelas: batente, caixilho, peitoril, cortinas
  const vista = new T.MeshBasicMaterial({ map: texVista(), color: new T.Color(1.75, 1.65, 1.5) })
  JANELAS.forEach((z, i) => {
    const v = new T.Mesh(new T.PlaneGeometry(i ? 3.6 : 5.2, 4.6), vista); v.rotation.y = D; v.position.set(X + 1.5, 2.5, z + (i ? -0.25 : 1.1)); grupo.add(v)
    const f: T.BufferGeometry[] = [caixa(0.34, 0.035, JL, X + 0.17, JT - 0.017, z), caixa(0.44, 0.045, JL + 0.2, X + 0.13, JB, z, { r: 0.014, passo: 0.12 })]; for (const s of [-1, 1]) f.push(caixa(0.34, JT - JB, 0.035, X + 0.17, (JT + JB) / 2, z + s * (JL / 2 - 0.017), { passo: 0.15 }))
    o.por('gesso', f)
    // Guarnição em volta e folhas com vidros pequenos
    const g: T.BufferGeometry[] = []; for (const s of [-1, 1]) g.push(caixa(0.035, JT - JB + 0.12, 0.11, X - 0.012, (JT + JB) / 2 + 0.05, z + s * (JL / 2 + 0.045), { r: 0.01 })); g.push(caixa(0.045, 0.13, JL + 0.24, X - 0.017, JT + 0.06, z, { r: 0.012 }), caixa(0.075, 0.03, JL + 0.32, X - 0.03, JT + 0.135, z, { r: 0.012 }))
    const xf = X + 0.22; for (const s of [-1, 1]) { const c = z + (s * JL) / 4; g.push(caixa(0.045, JT - JB - 0.06, 0.055, xf, (JT + JB) / 2, c - JL / 4 + 0.045), caixa(0.045, JT - JB - 0.06, 0.055, xf, (JT + JB) / 2, c + JL / 4 - 0.045)); for (const y of [JB + 0.07, JT - 0.07]) g.push(caixa(0.045, 0.07, JL / 2 - 0.05, xf, y, c)); for (let k = 1; k < 4; k++) g.push(caixa(0.03, 0.02, JL / 2 - 0.1, xf, JB + ((JT - JB) * k) / 4, c, { r: 0.007 })); g.push(caixa(0.03, JT - JB - 0.14, 0.018, xf, (JT + JB) / 2, c, { r: 0.007 })) }
    o.por('jacaranda', g)
    for (const s of [-1, 1]) o.por('veludo', cortinaDeVeludo(0.46, 3.42, i * 3 + s + 2), em(X - 0.16, 1.73, z + s * (JL / 2 + 0.17), D))
    const vara = new T.CylinderGeometry(0.016, 0.016, JL + 0.92, 16); vara.rotateX(Math.PI / 2); vara.translate(X - 0.16, 3.5, z); o.por('latao', vara)
    for (const s of [-1, 1]) { const b = torno([[0, 0], [0.018, 0], [0.022, 0.012], [0.014, 0.024], [0.03, 0.045], [0.032, 0.065], [0.018, 0.09], [0, 0.1]], 20); b.rotateX((s * Math.PI) / 2); b.translate(X - 0.16, 3.5, z + s * (JL / 2 + 0.46)); o.por('latao', b); for (let k = 0; k < 6; k++) { const a = new T.TorusGeometry(0.024, 0.0035, 8, 20); a.translate(X - 0.16, 3.494, z + s * (JL / 2 - 0.02 + k * 0.075)); o.por('latao', a) } }
  })

  // ---- Estantes e livros
  const livros: Livro[] = [], larguras = larguraDosLivros(livrosM), fundo = 0.01
  const Me = em(-X + fundo, 0, -13.9, Math.PI / 2), M1 = em(-2.72, 0, Z1 + fundo), M2 = em(2.72, 0, Z1 + fundo)
  const vE = estante(o, 6.3, Me, r, larguras, livros, (i, p) => (i === 1 && p === 2) || (i === 3 && p === 1) || (i === 4 && p === 3)), v1 = estante(o, 3.15, M1, r, larguras, livros, (i, p) => i === 1 && p === 2), v2 = estante(o, 3.15, M2, r, larguras, livros, (i, p) => i === 1 && p === 1)
  const BUSTO: [number, number, number] = [0.6, 0.57, 0.5], pousar = (M: T.Matrix4, v: { x: number; y: number }, ry = 0, e = 1, z = 0.19) => M.clone().multiply(em(v.x, v.y, z, ry, e))
  o.modelo('busto', busto, BUSTO, pousar(Me, vE[1], 0.3, 0.82)); o.modelo('vaso', vaso, [0.2, 0.1, 0.05], pousar(Me, vE[0], 0, 1.75)); o.modelo('relogioMesa', deMesa, [0.08, 0.04, 0.03], pousar(Me, vE[2], 0, 1.05, 0.22))
  o.modelo('busto', busto, BUSTO, pousar(M1, v1[0], -0.25, 0.82)); o.modelo('vaso', vaso, [0.2, 0.1, 0.05], pousar(M2, v2[0], 1, 1.75))

  // ---- Mesa e o que fica sobre ela
  const Mm = em(0, 0, MESA.z), my = MESA.y - 0.0015; mesa(o, Mm, MESA.y); const cupula = luminaria(o, em(LAMPADA[0], MESA.y, LAMPADA[2], 0.18))
  o.por('escura', torno([[0, 0], [0.098, 0], [0.104, 0.005], [0.104, 0.014], [0.097, 0.02], [0.094, 0.03], [0.086, 0.036], [0, 0.036]], 56), em(0.92, my, MESA.z + 0.28))
  for (let i = 0; i < 6; i++) o.por('papel', new T.BoxGeometry(0.21, 0.0022, 0.297), em(0.88 + (r() - 0.5) * 0.012, my + 0.002 + i * 0.0024, MESA.z - 0.24, 0.28 + (r() - 0.5) * 0.1))
  const caneta = torno([[0, 0], [0.0012, 0.004], [0.0032, 0.02], [0.0052, 0.028], [0.0058, 0.06], [0.0062, 0.075], [0.0062, 0.128], [0.004, 0.137], [0, 0.138]], 20); caneta.rotateX(Math.PI / 2); o.por('preto', caneta, em(0.86, my + 0.0225, MESA.z - 0.3, 0.95)); const clipe = caixa(0.0022, 0.0016, 0.04, 0, 0.0068, 0.108, { r: 0.0006 }); o.por('latao', clipe, em(0.86, my + 0.0225, MESA.z - 0.3, 0.95))
  // Livros deitados: a lombada fica virada para quem entra
  { let y = my; for (const [t, k, g] of [[6, 1.22, 0.12], [8, 1.12, -0.1], [2, 1.05, 0.2]]) { const w = larguras[t] * k, M = em(-0.98 - 0.118 * k * Math.cos(g), y + w / 2, MESA.z + 0.3 + 0.118 * k * Math.sin(g), g, k).multiply(new T.Matrix4().makeRotationZ(-Math.PI / 2)); livros.push({ tipo: t, M, cor: new T.Color(['#8a4548', '#5d7363', '#d9cdbd'][t % 3]) }); y += w } }
  o.modelo('cadeira', cadeira, [0.3, 0.27, 0.23], em(0.05, 0, MESA.z - 1.12, 0.08, 1.06))

  // ---- Canto da conversa, relógio, quadro e lustre
  o.modelo('cadeira', cadeira, [0.3, 0.27, 0.23], em(3.3, 0, -12.6, -1.05, 1.04)); o.modelo('cadeira', cadeira, [0.3, 0.27, 0.23], em(3.35, 0, -15.15, -1.95, 1.04)); mesinha(o, em(3.45, 0, -13.85)); o.modelo('vaso', vaso, [0.2, 0.1, 0.05], em(3.5, 0.595, -13.8, 0.6, 1.3))
  livros.push({ tipo: 4, M: em(3.3 - 0.13, 0.595 + larguras[4] * 0.55, -13.98, 0.5, 1.1).multiply(new T.Matrix4().makeRotationZ(-Math.PI / 2)), cor: new T.Color('#8a4548') })
  o.modelo('relogio', relogio, [0.11, 0.05, 0.03], em(X - 0.23, 0, -13.88, D, 1.0)); o.modelo('quadro', quadro, [0.3, 0.2, 0.09], em(0, 2.2, Z1 + 0.012, 0, 1.75)); o.modelo('lustre', lustre, [0.3, 0.2, 0.09], em(...LUSTRE, 0, 1.15))
  const tap = caixa(5.4, 0.012, 3.56, 0, 0.007, 0, { r: 0.005, passo: 0.1 }), ut = tap.getAttribute('uv'), pt = tap.getAttribute('position'); for (let i = 0; i < ut.count; i++) ut.setXY(i, pt.getX(i) / 5.4 + 0.5, 0.5 - pt.getZ(i) / 3.56); o.por('tapete', tap, em(0.55, 0, -13.35))
  o.fechar()

  // ---- Martelo: gira pela ponta do cabo, para a cabeça bater na base
  const mart = new T.Group(), cab = torno([[0, -0.066], [0.036, -0.066], [0.041, -0.062], [0.041, -0.046], [0.034, -0.041], [0.037, -0.035], [0.034, -0.029], [0.0365, -0.02], [0.0365, 0.02], [0.034, 0.029], [0.037, 0.035], [0.034, 0.041], [0.041, 0.046], [0.041, 0.062], [0.036, 0.066], [0, 0.066]], 48), anel = torno([[0.0366, -0.012], [0.0385, -0.01], [0.0385, 0.01], [0.0366, 0.012]], 48), cabo = torno([[0, 0], [0.0095, 0.004], [0.0085, 0.03], [0.0105, 0.05], [0.0085, 0.07], [0.0115, 0.15], [0.0095, 0.2], [0.014, 0.235], [0.0125, 0.255], [0, 0.262]], 24); cabo.rotateZ(-Math.PI / 2); cabo.translate(0.034, 0, 0)
  const pecas: [T.BufferGeometry, 'escura' | 'jacaranda' | 'latao'][] = [[cab, 'escura'], [cabo, 'jacaranda'], [anel, 'latao']]
  const pivo = new T.Group(); pivo.position.set(1.2, my + 0.036 + 0.066, MESA.z + 0.4); pivo.rotation.y = 0.42; mart.position.x = -0.29; pivo.add(mart); grupo.add(pivo); pecas.forEach(([g, n]) => { const a = new T.Mesh(g, m[n].mat); a.castShadow = a.receiveShadow = true; mart.add(a); o.partes.push({ malha: a, albedo: m[n].albedo }) }); grupo.updateMatrixWorld(true)

  // ---- Luz gravada
  const vertices = o.partes.reduce((s, p) => s + p.malha.geometry.getAttribute('position').count, 0), lida = await lerLuz(vertices, livros.length); let i = 0
  for (const p of o.partes) { const n = p.malha.geometry.getAttribute('position').count; p.malha.geometry.setAttribute('luz', new T.BufferAttribute(lida ? lida.valores.slice(i * 3, (i + n) * 3) : new Uint8Array(n * 3).fill(95), 3, true)); i += n }
  const doLivro = lida?.valores.subarray(vertices * 3), porTipo = larguras.map((_, t) => livros.map((l, k) => [l, k] as const).filter(([l]) => l.tipo === t))
  porTipo.forEach((lista, t) => {
    const g = livrosM[t].geo, A = new Uint8Array(lista.length * 3).fill(95), B = A.slice(), im = new T.InstancedMesh(g, livrosM[t].mat, lista.length)
    lista.forEach(([l, k], q) => { im.setMatrixAt(q, l.M); im.setColorAt(q, l.cor); if (doLivro) { A.set(doLivro.subarray(k * 6, k * 6 + 3), q * 3); B.set(doLivro.subarray(k * 6 + 3, k * 6 + 6), q * 3) } })
    g.setAttribute('luzA', new T.InstancedBufferAttribute(A, 3, true)); g.setAttribute('luzB', new T.InstancedBufferAttribute(B, 3, true)); im.castShadow = im.receiveShadow = true; grupo.add(im)
  })

  let bate = 9
  return {
    grupo, portas: { madeira: m.jacaranda.mat, luz },
    bater() { bate = 0 },
    atualizar(dt: number, p: number) {
      grupo.visible = p > 1.28; bate += dt
      // Sobe pouco e desce rápido; a batida já aconteceu no som, então começa no impacto e repica
      pivo.rotation.z = bate < 0.5 ? -Math.abs(Math.sin(bate * 13)) * 0.42 * Math.exp(-bate * 7) : 0
      const l = T.MathUtils.smoothstep(p, 1.3, 1.75); FORCA_DA_LUZ.value = l; cupula.fora.emissiveIntensity = l * 0.3
    },
    /** Só no computador de quem edita: refaz a luz gravada. */
    assar: import.meta.env.DEV ? async (raios = 128) => (await import('./assar')).assar({
      partes: o.partes, livros, medidas: larguras, raios,
      janelas: JANELAS.map((z) => ({ x: X + 0.3, y: (JB + JT) / 2, z, ly: JT - JB - 0.1, lz: JL - 0.1, cor: [8.4, 7.9, 7.2] })),
      lampadas: [...Array.from({ length: 6 }, (_, k) => ({ pos: [LUSTRE[0] + Math.cos(k * 1.047) * 0.42, ALT - 0.75, LUSTRE[2] + Math.sin(k * 1.047) * 0.42], cor: [2.1, 1.5, 0.9] })), ...[-0.08, 0.08].map((d) => ({ pos: [LAMPADA[0] + d, LAMPADA[1] - 0.012, LAMPADA[2]], cor: [0.42, 0.28, 0.14] })), ...LUZ_DAS_ESTANTES],
      sol: { de: SOL.de, cor: new T.Color(SOL.cor).toArray().map((c) => c * SOL.forca) },
    }) : undefined,
  }
}

/** O lado de fora, como a câmera veria de dentro: claro demais e fora de foco. */
const texVista = () => tela(256, 346, (g, w, h, r) => {
  const c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, '#dfe6ec'); c.addColorStop(0.5, '#fff1d8'); c.addColorStop(0.72, '#f4d9ae'); c.addColorStop(1, '#a8946a'); g.fillStyle = c; g.fillRect(0, 0, w, h); g.filter = 'blur(7px)'
  for (let i = 0; i < 70; i++) { const x = r() * w, y = h * (0.62 + r() * 0.42), t = 14 + r() * 26; g.globalAlpha = 0.28; g.fillStyle = ['#6f7a4e', '#8d8a52', '#5c6a48', '#b39a5a'][Math.floor(r() * 4)]; g.beginPath(); g.ellipse(x, y, t, t * 0.8, 0, 0, 7); g.fill() }
  for (const x of [w * 0.2, w * 0.86]) for (let i = 0; i < 34; i++) { g.globalAlpha = 0.2; g.fillStyle = r() < 0.6 ? '#7c8454' : '#c2a867'; g.beginPath(); g.arc(x + (r() - 0.5) * 90, h * (0.3 + r() * 0.4), 9 + r() * 16, 0, 7); g.fill() }
  g.filter = 'none'; g.globalAlpha = 1
})
