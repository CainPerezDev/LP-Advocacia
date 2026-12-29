import { limitar } from './roteiro'
/** posicao 0..n-1: a parte inteira diz a ficha aberta, a fração é a folha no ar. */
export const anguloDaFolha = (folha: number, posicao: number) => -180 * limitar(posicao - folha)
/** Folha que ainda não virou fica por cima das seguintes; a que virou, por cima das anteriores. */
export const camadaDaFolha = (folha: number, posicao: number, total: number) => (posicao - folha > 0.5 ? folha + 1 : total - folha)
/** Ao soltar: um arrasto curto e rápido também vira a página. */
export function aoSoltar(inicio: number, posicao: number, velocidade: number, total: number) {
  const ida = posicao - inicio
  const alvo = Math.abs(ida) > 0.32 || Math.abs(velocidade) > 0.9 ? (Math.abs(ida) > 1 ? Math.round(posicao) : inicio + Math.sign(ida || velocidade)) : inicio
  return limitar(alvo, 0, total - 1)
}
