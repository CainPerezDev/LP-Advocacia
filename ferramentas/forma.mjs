// A forma da Justiça descrita por distâncias (SDF). Metros, em pé sobre y = 0, de frente para +z.
// Mexeu aqui? Rode `npm run esculpir` para gerar a escultura de novo.
const { hypot, abs, max, min, cos, sin, atan2, exp, PI } = Math
const lim = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x)
const mix = (a, b, t) => a + (b - a) * t
const suave = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const une = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25 }
const tira = (a, b, k) => -une(-a, b, k)
const cruza = (a, b, k) => -une(-a, -b, k)

const elip = (x, y, z, cx, cy, cz, rx, ry, rz) => {
  const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz
  const k0 = hypot(a, b, c), k1 = hypot(a / rx, b / ry, c / rz)
  return k1 < 1e-9 ? -min(rx, ry, rz) : (k0 * (k0 - 1)) / k1
}
const caps = (x, y, z, a, b, r1, r2) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]
  const h = lim((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))
  return hypot(px - bx * h, py - by * h, pz - bz * h) - mix(r1, r2, h)
}
// Curva por pontos, para os contornos do corpo
const curva = (pts) => (y) => {
  if (y <= pts[0][0]) return pts[0][1]
  for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) {
    const p0 = pts[max(0, i - 2)], p1 = pts[i - 1], p2 = pts[i], p3 = pts[min(pts.length - 1, i + 1)]
    const d = p2[0] - p1[0], t = (y - p1[0]) / d
    const m1 = ((p2[1] - p0[1]) / (p2[0] - p0[0] || 1)) * d, m2 = ((p3[1] - p1[1]) / (p3[0] - p1[0] || 1)) * d
    const t2 = t * t, t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2
  }
  return pts[pts.length - 1][1]
}

export const MAO_BALANCA = [0.475, 1.80, 0.13]
export const MAO_ESPADA = [-0.315, 0.955, 0.17]

// Contrapposto: o quadril vai para um lado e os ombros compensam
const eixoX = curva([[0, 0], [0.5, -0.008], [0.92, -0.022], [1.12, -0.006], [1.4, 0.008], [1.55, 0.006], [1.8, 0]])
const saiaX = curva([[0, 0.262], [0.08, 0.243], [0.4, 0.205], [0.7, 0.19], [0.92, 0.182], [1.04, 0.142], [1.12, 0.128]])
const saiaZ = curva([[0, 0.222], [0.08, 0.2], [0.4, 0.158], [0.7, 0.145], [0.92, 0.138], [1.04, 0.108], [1.12, 0.1]])
const troncoX = curva([[0.8, 0.198], [0.92, 0.186], [1.03, 0.15], [1.11, 0.13], [1.2, 0.143], [1.32, 0.163], [1.4, 0.168], [1.45, 0.125], [1.49, 0.062], [1.53, 0.03]])
const troncoZ = curva([[0.8, 0.156], [0.92, 0.145], [1.03, 0.117], [1.11, 0.1], [1.2, 0.108], [1.32, 0.108], [1.4, 0.085], [1.45, 0.066], [1.49, 0.05], [1.53, 0.03]])

// Prega de tecido: crista redonda, sulco fundo e estreito
const prega = (f) => { const c = 0.5 + 0.5 * cos(f); return 1 - (1 - c) * (1 - c) }
const anel = (x, z, rx, rz) => { const k = hypot(x / rx, z / rz), g = hypot(x / (rx * rx), z / (rz * rz)); return g < 1e-6 ? -min(rx, rz) : (k * (k - 1)) / g }

function saia(x, y, z) {
  const cx = x - eixoX(y), a = atan2(cx, z)
  const solto = suave(1.1, 0.25, y)
  // O joelho esquerdo avança: estica o pano e empurra as pregas para os lados
  const altJ = exp(-(((y - 0.56) / 0.27) ** 2)), frente = suave(0, 0.08, z)
  const joelho = exp(-(((cx - 0.085) / 0.085) ** 2)) * altJ * frente
  const desvio = (1.5 * (cx - 0.085) / hypot(cx - 0.085, 0.06)) * exp(-(((y - 0.5) / 0.3) ** 2)) * frente
  const some = suave(0.95, 0.55, y + 0.12 * sin(a * 5))
  const f = prega(a * 12 + 1.7 * sin(a * 2 + 0.6) + 0.8 * sin(y * 3.4 + a * 2) + desvio) * 0.66 + prega(a * 23 + 2.1 * sin(a * 3 + 1.4) - y * 1.7 + desvio) * 0.34 * some + 0.17 * (1 - some)
  const fundo = mix(0.01, 0.05, solto) * (1 - 0.86 * joelho)
  let d = anel(cx, z, saiaX(y), saiaZ(y)) + fundo * (1 - f) - 0.012 * solto
  d = une(d, caps(x, y, z, [0.07, 0.9, 0.04], [0.088, 0.52, 0.135], 0.085, 0.064), 0.1)
  d = une(d, caps(x, y, z, [0.088, 0.52, 0.135], [0.1, 0.1, 0.06], 0.062, 0.05), 0.09)
  const barra = 0.05 - 0.03 * f + 0.01 * sin(a * 3 + 1)
  return cruza((d) * 0.7, max(barra - y, y - 1.14), 0.007)
}

// Corpo por baixo do pano: busto e ombros fundidos, sem degraus
const torso = (x, y, z, cx) => {
  let d = anel(cx, z, troncoX(y), troncoZ(y))
  d = une(d, elip(x, y, z, 0.066, 1.27, 0.068, 0.06, 0.064, 0.052), 0.07)
  d = une(d, elip(x, y, z, -0.054, 1.27, 0.068, 0.06, 0.064, 0.052), 0.07)
  d = une(d, elip(x, y, z, 0.168, 1.402, -0.002, 0.066, 0.055, 0.06), 0.07)
  return une(d, elip(x, y, z, -0.156, 1.396, 0, 0.064, 0.055, 0.06), 0.07)
}

function tunica(x, y, z) {
  const cx = x - eixoX(y), a = atan2(cx, z)
  const abaixo = suave(1.1, 0.86, y), acima = suave(1.12, 1.34, y)
  const f1 = prega(a * 15 + 1.9 * sin(a * 2 + 0.3) + y * 2) * 0.72 + prega(a * 29 + 1.5 * sin(a * 3)) * 0.28
  // Dos ombros as pregas descem em V; no colo o pano cai em ondas curvas
  const v = prega(cx * 78 * (1 + (1.42 - y) * 1.2) + 1.4 * sin(y * 10 + cx * 14)), arco = hypot((cx - 0.012) * 0.88, y - 1.55)
  const u = prega(arco * 128 + 1.1 * sin(cx * 17 + 1) + 0.6), meio = exp(-((cx / 0.1) ** 4)) * suave(1.3, 1.37, y) * suave(0, 0.04, z)
  let d = torso(x, y, z, cx) + abaixo * 0.026 * (1 - f1) - abaixo * 0.022 + acima * suave(1.48, 1.42, y) * mix(0.0095 * (1 - v), 0.0075 * (1 - u), meio)
  // Pano franzido e levemente bufante sobre o cinto
  d += 0.008 * (1 - prega(a * 27 + sin(a * 5))) * exp(-(((y - 1.115) / 0.05) ** 2)) - 0.007 * exp(-(((y - 1.152) / 0.022) ** 2))
  const barra = 0.875 - 0.036 * f1 + 0.016 * sin(a * 3 + 0.5) + 0.03 * cos(a)
  const decote = hypot(cx * 0.9, (y - 1.54) * 0.84, (z - 0.06) * 0.45) - 0.088
  return cruza(tira(cruza((d) * 0.74, barra - y, 0.007), decote, 0.009), y - 1.49, 0.01)
}

function cinto(x, y, z) {
  const cx = x - eixoX(y), d = anel(cx, z, troncoX(1.11) + 0.004, troncoZ(1.11) + 0.004), a = atan2(cx, z)
  return hypot(d, y - 1.112 - 0.004 * cos(a)) - 0.0095 - 0.0016 * sin(a * 70 + y * 520)
}

// O manto: atravessa o peito, passa por cima do ombro esquerdo e cai pelas costas
function manto(x, y, z) {
  const cx = x - eixoX(y), a = atan2(cx, -z)
  const tr = suave(0.86, 1.06, y), rx = mix(saiaX(y), troncoX(y), tr), rz = mix(saiaZ(y), troncoZ(y), tr)
  const larg = mix(1.36, 1.0, suave(0.3, 1.35, y)), solto = suave(1.45, 0.35, y)
  // Pregas largas que nascem no ombro esquerdo, correm em diagonal leve e se dividem perto do chão
  const nasce = suave(1.28, 0.6, y + 0.16 * sin(a * 4 + 0.7)), cai = a * 10.6 + 0.75 * sin(a * 2.7 + 0.8) + 0.75 * sin(y * 2.6 + a * 0.9) + 0.35 * sin(y * 6 + a * 2)
  const f = prega(cai) * 0.68 + mix(0.16, prega(cai * 2.1 + 1.3 * sin(y * 3 + a * 3) + 1) * 0.32, nasce)
  const casca = anel(cx, z, rx + 0.034 + 0.016 * solto, rz + 0.03 + 0.03 * solto) + mix(0.017, 0.06, solto) * (1 - f)
  const barra = 0.2 - 0.055 * f + 0.03 * sin(a * 2.2 + 1)
  let costas = cruza(max(casca * 0.68, (abs(a) - larg - 0.05 * sin(y * 7)) * 0.16, z - 0.03), barra - y, 0.008)
  costas = cruza(costas, y - 1.452 + abs(cx) * 0.18, 0.03)
  // Faixa diagonal: junta-se no ombro esquerdo e se abre em leque no quadril direito
  const nx = -0.64, ny = 0.768, q = (cx + 0.005) * nx + (y - 1.2) * ny, w = cx * ny - (y - 1.2) * nx, meia = mix(0.1, 0.056, suave(-0.24, 0.24, w)), n = q / meia
  const pf = prega(n * 8.6 + 0.9 * sin(w * 8 + 0.5) + 0.5 * sin(n * 2.4 + w * 13)) * 0.72 + prega(n * 17 + 1.6 * sin(w * 10) + 2) * 0.28 * suave(0.2, -0.1, w) + 0.14 * suave(-0.1, 0.2, w)
  const base = une(torso(x, y, z, cx), anel(cx, z, rx, rz), 0.03), sai = 0.027 * suave(0.84, 0.99, y)
  const faixa = cruza(base - sai + 0.019 * (1 - pf) + 0.011 * n * n * n * n * 0.6, abs(q) - meia, 0.02)
  return une(costas, max(faixa * 0.7, -z - 0.03, 0.86 - y), 0.024)
}

// Mão fechada em volta de um cabo vertical. o = lado de fora, f = frente dos dedos, pulso = [fora, altura, frente]
const DEDOS = [[0.0285, 1, 0], [0.0095, 1.06, 0.001], [-0.0095, 1, 0], [-0.0275, 0.84, -0.003]]
function mao(X, Y, Z, c, lado, pulso) {
  const o = (X - c[0]) * lado, y = Y - c[1], f = Z - c[2]
  if (hypot(o, y, f) > 0.13) return hypot(o, y, f) - 0.1
  let dorso = 9, dedos = 9
  DEDOS.forEach(([dy, k, av], i) => {
    const r = 0.0098 * (0.88 + 0.12 * k), inc = -0.0035, no = [0.0235, dy, 0.0155 * k + av]
    // Osso do dorso, nó e as três falanges enroladas no cabo
    dorso = une(dorso, caps(o, y, f, [pulso[0] + 0.001, pulso[1] + dy * 0.42, pulso[2] + 0.006], [0.0205, dy, 0.012 + av], 0.0125, r * 1.06), 0.012)
    let d = caps(o, y, f, no, [0.0075, dy + inc, 0.0315 * k + av], r * 1.04, r * 0.97)
    d = une(d, caps(o, y, f, [0.0075, dy + inc, 0.0315 * k + av], [-0.0165, dy + inc * 2, 0.0225 * k + av], r * 0.97, r * 0.9), 0.0025)
    d = une(d, caps(o, y, f, [-0.0165, dy + inc * 2, 0.0225 * k + av], [-0.0215, dy + inc * 2.4, 0.004 + av], r * 0.9, r * 0.8), 0.0025)
    d = une(d, hypot(o - 0.0245, y - dy, f - 0.0165 * k - av) - r * 1.07, 0.004)
    d += 0.0007 * exp(-(((o + 0.0165) / 0.0022) ** 2)) * suave(0.012, 0.03, f)
    dedos = i ? une(dedos, d, 0.0022) : d
  })
  let d = une(dorso, dedos, 0.007)
  // Palma e base do polegar
  d = une(d, elip(o, y, f, 0.006, pulso[1] * 0.35, -0.021, 0.0185, 0.032, 0.017), 0.014)
  d = une(d, elip(o, y, f, -0.008, 0.004 + pulso[1] * 0.2, -0.025, 0.0145, 0.026, 0.0155), 0.012)
  // Polegar por cima dos dedos
  let p = caps(o, y, f, [-0.009, 0.004, -0.028], [-0.027, 0.0165, -0.014], 0.0135, 0.0108)
  p = une(p, caps(o, y, f, [-0.027, 0.0165, -0.014], [-0.0345, 0.0215, 0.0075], 0.0106, 0.0096), 0.004)
  p = une(p, elip(o, y, f, -0.0318, 0.0228, 0.0185, 0.0078, 0.0094, 0.0155), 0.004)
  p = tira(p, elip(o, y, f, -0.0412, 0.0232, 0.0225, 0.0022, 0.0062, 0.0078), 0.0015)
  return une(d, p, 0.0035)
}

const menos = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], esc = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a); return a.map((v) => v / l) }
/** Manga: tubo de pano preso no ombro; `cai` é quanto o pano pende para baixo do braço. */
const criarManga = (A, B, rA, rB, cai) => {
  const v = menos(B, A), L = hypot(...v), e = unit(v), n1 = unit(menos([0, 1, 0], e.map((k) => k * e[1]))), n2 = cruz(e, n1)
  return (x, y, z, braco) => {
    const p = [x - A[0], y - A[1], z - A[2]], t = esc(p, e), h = lim(t / L), q = suave(0.05, 1, h), b0 = esc(p, n1), c = esc(p, n2), pend = 1 + cai * q
    const b = b0 < 0 ? b0 / pend : b0, an = atan2(c, b0), r = hypot(b, c, t < 0 ? t : 0)
    const f = prega(an * 5 + 0.9 * sin(an * 2 + 1) + h * 1.6) * 0.7 + prega(an * 11 + 1.2 * sin(an * 3) - h * 2) * 0.3
    const R = mix(rA, rB, q) - 0.017 * q * (1 - f), fim = t - L - 0.007 * f + 0.05 * cai * lim(-b0 / 0.1) * 0.4
    const fora = cruza((r - R) * 0.66, fim * 0.9, 0.008)
    const oco = max((r - R + 0.0095) * 0.66, L * 0.55 - t)
    return min(tira(fora, oco, 0.005), braco)
  }
}
const MANGA_E = criarManga([0.165, 1.4, 0], [0.33, 1.458, 0.025], 0.06, 0.072, 0.62), MANGA_D = criarManga([-0.156, 1.392, 0], [-0.234, 1.235, 0.004], 0.06, 0.074, 0)

function bracos(x, y, z) {
  let d = 9
  // Longe do braço basta a distância aproximada
  const perto = min(caps(x, y, z, [0.165, 1.4, 0], [0.38, 1.46, 0.03], 0.13, 0.13), caps(x, y, z, [0.38, 1.46, 0.03], [0.475, 1.8, 0.13], 0.09, 0.09), caps(x, y, z, [-0.156, 1.4, 0], [-0.262, 1.158, 0], 0.11, 0.11), caps(x, y, z, [-0.262, 1.158, 0], [-0.315, 0.955, 0.17], 0.09, 0.09))
  if (perto > 0.03) return perto
  if (x > 0.05) {
    const om = [0.172, 1.405, 0], co = [0.375, 1.475, 0.035], pl = [0.012, -0.03, -0.04], pu = [MAO_BALANCA[0] + pl[0], MAO_BALANCA[1] + pl[1], MAO_BALANCA[2] + pl[2]]
    d = une(caps(x, y, z, om, co, 0.048, 0.036), caps(x, y, z, co, pu, 0.034, 0.0195), 0.03)
    d = une(d, elip(x, y, z, 0.401, 1.555, 0.05, 0.036, 0.078, 0.038), 0.04)       // músculo do antebraço
    d = une(d, elip(x, y, z, 0.383, 1.462, 0.022, 0.02, 0.02, 0.02), 0.03)         // cotovelo
    d = une(d, mao(x, y, z, MAO_BALANCA, 1, pl), 0.012)
    d = MANGA_E(x, y, z, d)
  }
  if (x < -0.05) {
    const om = [-0.163, 1.4, 0], co = [-0.262, 1.158, 0.0], pl = [0.01, 0.026, -0.042], pu = [MAO_ESPADA[0] - pl[0], MAO_ESPADA[1] + pl[1], MAO_ESPADA[2] + pl[2]]
    let e = une(caps(x, y, z, om, co, 0.048, 0.035), caps(x, y, z, co, pu, 0.034, 0.0195), 0.03)
    e = une(e, elip(x, y, z, -0.273, 1.118, 0.036, 0.035, 0.05, 0.05), 0.04)
    e = une(e, elip(x, y, z, -0.264, 1.158, -0.016, 0.02, 0.02, 0.02), 0.03)
    e = une(e, mao(x, y, z, MAO_ESPADA, -1, pl), 0.012)
    d = min(d, MANGA_D(x, y, z, e))
  }
  return d
}

function cabeca(X, Y, Z) {
  const longe = hypot(X, Y - 1.59, Z + 0.02) - 0.23; if (longe > 0.05) return longe
  // Rosto levemente baixo e virado, sereno
  const px = X - 0.006, py = Y - 1.55, pz = Z - 0.004, g = 0.13, gx = 0.09
  const x1 = px * cos(g) - pz * sin(g), z1 = px * sin(g) + pz * cos(g)
  const y = py * cos(gx) + z1 * sin(gx) + 1.55, z = -py * sin(gx) + z1 * cos(gx) + 0.004, x = x1, s = abs(x)
  let d = elip(x, y, z, 0, 1.667, 0, 0.0715, 0.088, 0.09)                               // crânio
  d = une(d, elip(x, y, z, 0, 1.617, 0.026, 0.0545, 0.078, 0.0605), 0.035)               // rosto
  d = une(d, caps(s, y, z, [0.049, 1.592, 0.002], [0.013, 1.556, 0.06], 0.0105, 0.0115), 0.04) // mandíbula
  d = une(d, elip(x, y, z, 0, 1.5545, 0.0695, 0.0165, 0.0135, 0.0155), 0.026)            // queixo
  d = une(d, elip(s, y, z, 0.0335, 1.624, 0.052, 0.0235, 0.024, 0.0225), 0.04)           // maçãs
  d = une(d, elip(s, y, z, 0.027, 1.672, 0.073, 0.03, 0.011, 0.014), 0.024)              // sobrancelha
  d = tira(d, elip(s, y, z, 0.031, 1.648, 0.097, 0.018, 0.012, 0.013), 0.022)            // órbita
  d = une(d, caps(x, y, z, [0, 1.664, 0.083], [0, 1.62, 0.1025], 0.0056, 0.006), 0.014)  // nariz
  d = une(d, elip(x, y, z, 0, 1.6165, 0.1045, 0.0068, 0.0062, 0.0078), 0.007)
  d = une(d, elip(s, y, z, 0.0083, 1.6142, 0.0965, 0.0046, 0.005, 0.0078), 0.0055)
  d = tira(d, elip(s, y, z, 0.0048, 1.6095, 0.1015, 0.0026, 0.0024, 0.0042), 0.003)
  // Boca: volume dos dentes, lábio de cima em arco, lábio de baixo cheio
  d = une(d, elip(x, y, z, 0, 1.589, 0.0765, 0.026, 0.02, 0.0165), 0.024)
  const sorri = y - 2 * s * s, sulco = 0.0016 * exp(-((x / 0.0035) ** 2)), zl = z + s * s * 9
  d = une(d, elip(s, y + sulco + s * 0.05, zl, 0.0045, 1.5945, 0.0912, 0.0175, 0.0052, 0.0072), 0.0055)
  d = une(d, elip(x, sorri, zl, 0, 1.5828, 0.0908, 0.0155, 0.0064, 0.0082), 0.006)
  d = tira(d, elip(x, sorri, zl, 0, 1.5887, 0.0985, 0.0188, 0.0014, 0.0068), 0.005)
  d = tira(d, caps(x, y, z, [0, 1.6015, 0.1008], [0, 1.6085, 0.1015], 0.0017, 0.0013), 0.007)
  d = tira(d, elip(x, y, z, 0, 1.5715, 0.0965, 0.013, 0.0042, 0.006), 0.014)             // vinco do queixo
  d = une(d, caps(X, Y, Z, [0.006, 1.44, -0.012], [0.006, 1.575, -0.006], 0.041, 0.036), 0.022) // pescoço
  for (const l of [-1, 1]) d = une(d, caps(X, Y, Z, [0.006 + l * 0.04, 1.585, -0.022], [0.006 + l * 0.012, 1.448, 0.026], 0.008, 0.0065), 0.026)
  // Venda
  const dentro = une(elip(x, y, z, 0, 1.667, 0, 0.0715, 0.088, 0.09), elip(x, y, z, 0, 1.64, 0.03, 0.058, 0.075, 0.062), 0.03)
  const yb = y - 1.654 - z * 0.05, vinco = 0.0024 * prega(yb * 420 + sin(x * 60) * 1.2) + 0.0014 * prega(yb * 230 + x * 25)
  // Cabelo: repartido ao meio, ondas para trás e coque
  const alto = y - 1.667, ang = atan2(s, alto + 0.03)
  const onda = prega(ang * 21 + 2.2 * sin(z * 38 + ang * 3) - z * 40) * 0.0058 + prega(ang * 47 + 1.7 * sin(z * 52)) * 0.0028
  const calota = elip(x, y, z, 0, 1.672, -0.012, 0.0815, 0.094, 0.098)
  // Linha do cabelo: arco repartido na testa, desce pelas têmporas e cobre as orelhas
  const linha = une(1.7135 - 9.5 * s * s - y, z - 0.014 + max(0, 1.64 - y) * 0.6, 0.02)
  let cab = calota - onda * (0.55 + 0.45 * suave(0, -0.03, linha)) - 0.0045 * exp(-(((linha + 0.012) / 0.012) ** 2))
  cab = une(cab, elip(s, y, z, 0.0665, 1.625, -0.012, 0.0165, 0.034, 0.03) - onda * 0.7, 0.02)
  cab = cruza(cab, linha, 0.012)
  cab = cruza(cab, 1.585 - y - z * 0.35, 0.012)
  cab += 0.006 * exp(-((x / 0.0042) ** 2)) * suave(1.69, 1.73, y)
  const cq = [0, 1.652, -0.122], rq = hypot(x - cq[0], y - cq[1]), aq = atan2(y - cq[1], x)
  const coque = elip(x, y, z, cq[0], cq[1], cq[2], 0.046, 0.044, 0.037) - 0.0048 * prega(aq * 3 + rq * 190 + z * 30) - 0.0016 * prega(aq * 11 + rq * 420)
  cab = une(cab, coque, 0.012)
  // Mechas soltas na nuca
  for (const [l, fim, g0] of [[1, 1.495, 0], [-1, 1.51, 2]]) {
    const gi = y * 175 + g0, cx2 = x - 0.0042 * sin(gi), cz2 = z - 0.0042 * cos(gi)
    cab = une(cab, caps(cx2, y, cz2, [l * 0.034, 1.6, -0.055], [l * 0.05, fim, -0.044], 0.0088, 0.0042) * 0.8, 0.01)
  }
  d = une(d, cab, 0.004)
  // Diadema
  const dia = cruza(abs(calota - 0.0088) - 0.0042, abs(y - 1.7385 - (z - 0.02) * 0.3) - 0.0062 - 0.0075 * exp(-((x / 0.026) ** 2)), 0.003) + 0.004 * suave(0.01, -0.02, z)
  d = une(d, dia, 0.003)
  const venda = cruza(une(dentro - 0.0125, calota - 0.004, 0.012) - vinco - 0.007 * suave(0.03, -0.06, z), abs(yb) - 0.0205, 0.005)
  d = min(d, venda)
  // Nó da venda e as duas pontas caindo pelas costas
  let no = elip(x, y, z, 0.022, 1.606, -0.1, 0.021, 0.014, 0.016)
  for (const [dx, dz, fim] of [[0.052, -0.118, 1.39], [0.004, -0.112, 1.43]]) {
    const t = lim((1.603 - y) / (1.603 - fim)), lx = mix(0.022, dx, t) + 0.006 * sin(t * 7), lz = mix(-0.105, dz, t) - 0.008 * sin(t * 5)
    const larg = mix(0.009, 0.019, t)
    no = une(no, max(hypot(max(abs(x - lx) - larg, 0), z - lz - 0.004 * cos((x - lx) * 260)) - 0.0042, y - 1.606, fim + (x - lx) * 0.5 - y) * 0.8, 0.006)
  }
  return min(d, no)
}

function pes(x, y, z) {
  if (y > 0.16) return 9
  let d = 9
  for (const [px, pz, ab] of [[0.115, 0.215, 0.22], [-0.075, 0.165, -0.14]]) {
    const u = (x - px) * cos(ab) - (z - pz) * sin(ab), v = (x - px) * sin(ab) + (z - pz) * cos(ab)
    let p = elip(u, y, v, 0, 0.034, -0.02, 0.041, 0.034, 0.095)
    for (let i = 0; i < 5; i++) p = une(p, elip(u, y, v, (i - 2) * 0.0155, 0.026 - i * 0.001, 0.072 - abs(i - 1.2) * 0.009, 0.0092, 0.012, 0.021), 0.006)
    p = min(p, max(hypot(max(abs(u) - 0.024, 0), max(abs(v + 0.005) - 0.07, 0)) - 0.018, abs(y - 0.008) - 0.009)) // sandália
    d = min(d, p)
  }
  return d
}

export function forma(x, y, z) {
  let d = min(saia(x, y, z), pes(x, y, z))
  if (y > 0.8) d = min(d, une(tunica(x, y, z), bracos(x, y, z), y > 1.2 ? 0.018 : 0.0001), cinto(x, y, z))
  if (y > 0.05) d = min(d, manto(x, y, z))
  // Colo e ombros por baixo do decote
  if (y > 1.3) d = min(d, une(elip(x, y, z, 0.006, 1.405, 0.0, 0.15, 0.075, 0.076), caps(x, y, z, [0.006, 1.42, -0.01], [0.006, 1.52, -0.008], 0.046, 0.038), 0.05))
  d = min(d, cabeca(x, y, z))
  return max(d, -y)
}
