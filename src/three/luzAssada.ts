import * as T from 'three'

/**
 * Luz rebatida, calculada uma vez no computador e gravada em public/escritorio/luz.bin.
 * É o que dá canto escuro, sombra de contato e parede que "pega" a luz da janela.
 * Mudou móvel de lugar? Refaça o cálculo: veja "Refazer a luz" no README.
 */
export const LUZ_MAX = 12
export const FORCA_DA_LUZ = { value: 1 }

/** Guardada como raiz quadrada, para o escuro não ficar em degraus. */
export const guardar = (e: number) => Math.round(Math.sqrt(Math.min(1, Math.max(0, e) / LUZ_MAX)) * 255)

const LER = `vec3 abre_luz(vec3 v){return v*v*${LUZ_MAX.toFixed(1)};}`
type Modo = 'vertice' | 'livro'

/** Troca a luz ambiente do material pela luz calculada; o reflexo também some onde não chega luz. */
export function comLuz<M extends T.MeshStandardMaterial>(m: M, modo: Modo = 'vertice') {
  m.onBeforeCompile = (s) => {
    s.uniforms.uForca = FORCA_DA_LUZ
    s.vertexShader = `${modo === 'livro' ? 'attribute vec3 luzA;attribute vec3 luzB;' : 'attribute vec3 luz;'}varying vec3 vLuz;${LER}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vLuz=${modo === 'livro' ? 'mix(abre_luz(luzA),abre_luz(luzB),clamp(position.y/.237,0.,1.))*mix(.35,1.,smoothstep(-.05,-.004,position.z))' : 'abre_luz(luz)'};`)
    s.fragmentShader = 'varying vec3 vLuz;uniform float uForca;\n' + s.fragmentShader.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      {
        // O relevo inclina a superfície: a face virada para cima e para a janela clareia, a outra escurece
        vec3 deOnde=normalize((viewMatrix*vec4(.62,.7,.35,0.)).xyz);
        float relevo=clamp(1.+(dot(normal,deOnde)-dot(nonPerturbedNormal,deOnde))*1.1,.35,1.7);
        vec3 E=vLuz*uForca*relevo;irradiance=E;
        float claro=dot(E,vec3(.3,.6,.1)),chega=smoothstep(0.,2.2,claro)*.95+.05;
        radiance*=chega;
        #ifdef USE_CLEARCOAT
        clearcoatRadiance*=chega;
        #endif
      }`)
  // Couro velho: a foto original é alaranjada demais para uma estante inteira
    if (modo === 'livro') s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,.62);')
  }
  m.customProgramCacheKey = () => 'luz-' + modo
  return m
}

export interface Assada { valores: Uint8Array; vertices: number; livros: number }
/** Se a sala mudou e a luz não foi refeita, devolve null e a cena usa uma luz média. */
export async function lerLuz(vertices: number, livros: number): Promise<Assada | null> {
  const r = await fetch(`${import.meta.env.BASE_URL}escritorio/luz.bin`).catch(() => null), b = r?.ok ? await r.arrayBuffer() : null
  if (!b || b.byteLength < 8) return null
  const [v, l] = new Uint32Array(b, 0, 2)
  if (v !== vertices || l !== livros || b.byteLength !== 8 + v * 3 + l * 6) { console.warn(`A luz gravada é de outra versão da sala (${v}/${l}, agora ${vertices}/${livros}). Refaça: README, "Refazer a luz".`); return null }
  return { valores: new Uint8Array(b, 8), vertices: v, livros: l }
}
