/** O filme é uma linha: 0 costas da estátua, 1 rosto, 2 pastas, 3 escritório, 4 contato. */
export const CENAS = ['justica', 'rosto', 'areas', 'escritorio', 'contato'] as const
export const FIM = CENAS.length - 1
export const limitar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const mistura = (a: number, b: number, t: number) => a + (b - a) * t
export const suave = (a: number, b: number, x: number) => { const t = limitar((x - a) / (b - a)); return t * t * (3 - 2 * t) }

/** Volta em torno da estátua: a pessoa controla livremente. Depois dela, um gesto por cena. */
export const naVolta = (alvo: number) => alvo <= 1

export function girar(alvo: number, quanto: number) { return limitar(alvo + quanto, 0, 1) }
export function passo(alvo: number, sentido: 1 | -1) {
  if (sentido > 0) return Math.min(FIM, Math.floor(alvo + 1e-6) + 1)
  return Math.max(0, Math.ceil(alvo - 1e-6) - 1)
}

/** Aproxima com aceleração suave e velocidade limitada, para a câmera nunca dar tranco. */
export function perseguir(atual: number, vel: number, alvo: number, dt: number) {
  // Atravessar o salão leva mais tempo que passar de uma parede para outra
  const teto = atual > 1 && atual < 2 ? 0.36 : 0.6
  const quer = limitar((alvo - atual) * 2.6, -teto, teto), v = vel + (quer - vel) * (1 - Math.exp(-dt * 5))
  const prox = atual + v * dt
  return Math.abs(alvo - prox) < 0.0004 && Math.abs(v) < 0.004 ? { p: alvo, v: 0 } : { p: prox, v }
}

/** Quanto do texto de cada cena aparece. */
export function presenca(cena: number, p: number) {
  if (cena === 0) return 1 - suave(0.3, 0.45, p)
  if (cena === 1) return suave(0.86, 0.98, p) * (1 - suave(1.03, 1.12, p))
  return suave(cena - 0.14, cena - 0.03, p) * (1 - suave(cena + 0.06, cena + 0.2, p))
}

type Trio = readonly [number, number, number]
export interface Chave { p: number; pos: Trio; alvo: Trio; fov: number; dx: number }
/** Volta de 180 graus até o rosto, meia volta pelo outro lado e travessia das portas. */
const volta = (p: number, graus: number, raio: number, y: number, olha: number, fov: number, dx: number): Chave => {
  const a = (graus * Math.PI) / 180
  return { p, pos: [-Math.sin(a) * raio, y, Math.cos(a) * raio], alvo: [0, olha, 0], fov, dx }
}
export const CHAVES: Chave[] = [
  volta(0, 0, 7.5, 1.5, 2.65, 40, 0.17), volta(0.25, 45, 6.6, 1.7, 2.65, 40, 0.14), volta(0.5, 92, 5.5, 2.1, 2.75, 39, 0.05),
  volta(0.75, 138, 4.4, 2.9, 3.15, 37, 0.1), volta(1, 171, 3.0, 3.7, 3.72, 35, 0.17), volta(1.18, 214, 3.9, 3.2, 3.2, 38, 0.06),
  { p: 1.36, pos: [3.4, 2.35, -1.9], alvo: [0.5, 2.1, -5.5], fov: 44, dx: 0 }, { p: 1.54, pos: [1.35, 1.95, -4.3], alvo: [0, 1.75, -10], fov: 46, dx: 0 },
  { p: 1.72, pos: [0.3, 1.8, -7.4], alvo: [0, 1.55, -13], fov: 44, dx: 0 }, { p: 1.88, pos: [0, 1.85, -10.4], alvo: [0, 1.15, -14], fov: 42, dx: 0 },
  { p: 2, pos: [0, 2.15, -11.9], alvo: [0, 0.78, -13.75], fov: 42, dx: 0 }, { p: 2.5, pos: [0.2, 1.95, -11.9], alvo: [-2.6, 1.3, -14.4], fov: 43, dx: 0 },
  { p: 3, pos: [0.3, 1.75, -12.3], alvo: [-4.3, 1.85, -14.2], fov: 42, dx: -0.14 }, { p: 3.5, pos: [-0.6, 1.75, -11.6], alvo: [1.2, 1.6, -17], fov: 44, dx: 0 },
  { p: 4, pos: [-0.7, 1.6, -11.2], alvo: [4.4, 1.55, -14.3], fov: 42, dx: 0.17 },
]
const hermite = (a: number, b: number, c: number, d: number, pa: number, pb: number, pc: number, pd: number, p: number) => {
  const h = pc - pb, t = (p - pb) / h, m1 = pc === pa ? 0 : ((c - a) / (pc - pa)) * h, m2 = pd === pb ? 0 : ((d - b) / (pd - pb)) * h, t2 = t * t, t3 = t2 * t
  return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * c + (t3 - t2) * m2
}
export function camera(progresso: number) {
  const p = limitar(progresso, 0, FIM); let i = 0
  while (i < CHAVES.length - 2 && p > CHAVES[i + 1].p) i++
  const k = [CHAVES[Math.max(0, i - 1)], CHAVES[i], CHAVES[i + 1], CHAVES[Math.min(CHAVES.length - 1, i + 2)]]
  const v = (f: (c: Chave) => number) => hermite(f(k[0]), f(k[1]), f(k[2]), f(k[3]), k[0].p, k[1].p, k[2].p, k[3].p, p)
  const trio = (n: 'pos' | 'alvo') => [v((c) => c[n][0]), v((c) => c[n][1]), v((c) => c[n][2])] as [number, number, number]
  return { pos: trio('pos'), alvo: trio('alvo'), fov: v((c) => c.fov), dx: v((c) => c.dx) }
}
