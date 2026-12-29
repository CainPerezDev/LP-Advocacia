import * as T from 'three'
/**
 * O filtro de sombra do three.js sorteia os pontos em cada pixel: rápido, mas a borda fica granulada.
 * Aqui os pontos são sempre os mesmos e em maior número, e a borda sai lisa.
 */
export function sombraMacia(amostras: number) {
  const nome = 'shadowmap_pars_fragment', velho = T.ShaderChunk[nome], ini = velho.indexOf('float phi = interleavedGradientNoise'), fim = velho.indexOf(') * 0.2;', ini)
  if (ini < 0 || fim < 0) { console.warn('O filtro de sombra do three.js mudou: usando o original.'); return }
  const soma = Array.from({ length: amostras }, (_, i) => `texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( ${i}, ${amostras}, 0.6 ) * radius, shadowCoord.z ) )`).join(' + ')
  T.ShaderChunk[nome] = velho.slice(0, ini) + `shadow = ( ${soma} ) * ${(1 / amostras).toFixed(6)};` + velho.slice(fim + ') * 0.2;'.length)
}
