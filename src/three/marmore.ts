import * as T from 'three'
export const RUIDO = /* glsl */ `
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float r3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return r3(p)*.5+r3(p*2.03)*.27+r3(p*4.1)*.15+r3(p*8.3)*.08;}`
/** Mármore com veios que atravessam a pedra (não é imagem colada). `dobras` usa a sombra calculada na escultura. */
export function marmore({ cor = '#e9e3da', veio = '#8d8782', escala = 1, dobras = false, aspero = 0.42 } = {}) {
  const m = new T.MeshPhysicalMaterial({ color: cor, roughness: aspero, clearcoat: 0.22, clearcoatRoughness: 0.35, envMapIntensity: 0.9 })
  m.onBeforeCompile = (s) => {
    s.uniforms.uVeio = { value: new T.Color(veio) }
    s.vertexShader = `varying vec3 vPedra;${dobras ? 'attribute float dobra;' : ''}varying float vDobra;\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 pedra=vec4(position,1.);
      #ifdef USE_INSTANCING
      pedra=instanceMatrix*pedra;
      #endif
      vPedra=pedra.xyz*${escala.toFixed(3)};vDobra=${dobras ? 'dobra' : '1.'};`)
    s.fragmentShader = `varying vec3 vPedra;varying float vDobra;uniform vec3 uVeio;${RUIDO}\n` + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 q=vPedra*vec3(1.,.62,1.);float n1=fb(q*2.1+4.),n2=fb(q*5.3+n1*3.);
        float ve=pow(1.-abs(sin((q.x*1.4+q.y*1.9+q.z*.9+n1*3.4)*3.1)),16.)*smoothstep(.36,.62,n2);
        float sj=smoothstep(.95,.25,vDobra);
        diffuseColor.rgb=mix(diffuseColor.rgb,uVeio,ve*.55);diffuseColor.rgb*=.86+.24*n2;
        diffuseColor.rgb*=mix(vec3(1.),vec3(.30,.235,.19),sj);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+sj*.3-ve*.1,.08,1.);')
      // Luz que entra um pouco na pedra, como no mármore de verdade
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.020,.015,.012)*vDobra;')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=vDobra;reflectedLight.indirectSpecular*=vDobra*vDobra;')
  }
  m.customProgramCacheKey = () => `marmore${escala}${dobras}`
  return m
}
