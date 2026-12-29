import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { camera as roteiroDaCamera, suave } from '../domain/roteiro'
import { criarCortina } from './cortina'
import { criarEstatua } from './estatua'
import { SOL, criarGabinete } from './gabinete'
import { criarSalao } from './salao'
import { sombraMacia } from './sombra'

const ONDAS = 4
/** Último passo da imagem: a batida do martelo dobra a cena em círculos, depois cor, vinheta e grão. */
const FINAL = {
  uniforms: { tDiffuse: { value: null }, asp: { value: 1 }, t: { value: 0 }, ondas: { value: Array.from({ length: ONDAS }, () => new T.Vector3(0, 0, 9)) } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 vUv;uniform sampler2D tDiffuse;uniform float asp,t;uniform vec3 ondas[${ONDAS}];
  vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){vec2 uv=vUv;float br=0.;
   for(int i=0;i<${ONDAS};i++){float a=ondas[i].z;if(a<1.5){vec2 d=(vUv-ondas[i].xy)*vec2(asp,1.);float r=length(d),k=a/1.5,R=(1.-pow(1.-k,2.6))*1.25,w=.035+.07*k,q=(r-R)/w,som=pow(1.-k,1.7);
     float o=exp(-q*q)*sin(q*2.6)+.45*exp(-pow((r-R*.72)/(w*.8),2.))*sin((r-R*.72)/w*3.);uv-=d/max(r,.001)/vec2(asp,1.)*o*.026*som;br+=exp(-q*q*2.2)*.055*som;}}
   vec3 c=texture2D(tDiffuse,uv).rgb;c+=br*(c+.12);vec2 v=(vUv-.5)*vec2(1.05,.95);c*=1.-smoothstep(.22,.86,length(v))*.62;
   c=aces(c*.92);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.6,.1));c=mix(c,c*vec3(.96,.99,1.05),(1.-l)*.35);
   c+=(fract(sin(dot(gl_FragCoord.xy+fract(t)*91.,vec2(12.9898,78.233)))*43758.5453)-.5)*.022;gl_FragColor=vec4(c,1.);}`,
}

export async function criarPalco(canvas: HTMLCanvasElement, completa: boolean) {
  sombraMacia(completa ? 16 : 12)
  const r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NoToneMapping
  const cena = new T.Scene(); cena.background = new T.Color('#070506'); cena.fog = new T.FogExp2('#0d090a', 0.022)
  const cam = new T.PerspectiveCamera(40, 1, 0.1, 60); cena.add(cam)

  // Ambiente para os reflexos: uma sala escura com painéis de luz quente e fria
  { const e = new T.Scene(), p = (cor: string, f: number, x: number, y: number, z: number, l: number, a: number) => { const m = new T.Mesh(new T.PlaneGeometry(l, a), new T.MeshBasicMaterial({ color: new T.Color(cor).multiplyScalar(f), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m) }
    e.background = new T.Color('#0c090a'); p('#ffd9a0', 11, 0, 8, 0, 4, 4); p('#b9c6e6', 1.5, -8, 2, -4, 3, 7); p('#ffb070', 2.6, 8, 1, 3, 2, 6); p('#ffffff', 1.4, 0, 2, 9, 8, 2); p('#3a2a20', 1, 0, -6, 0, 20, 20)
    const g = new T.PMREMGenerator(r); cena.environment = g.fromScene(e, 0.05).texture; cena.environmentIntensity = 0.3; g.dispose() }

  const [estatua] = await Promise.all([criarEstatua(), document.fonts.load('116px Marcellus')]); const salao = criarSalao(!completa), cortina = criarCortina(); let gab: Awaited<ReturnType<typeof criarGabinete>> | null = null
  cena.add(estatua.grupo, salao.grupo); cam.add(cortina.grupo)

  const foco = (cor: string, f: number, pos: T.Vector3Tuple, alvo: T.Vector3Tuple, ang: number, pen: number) => { const l = new T.SpotLight(cor, f, 0, ang, pen, 1.4); l.position.set(...pos); l.target.position.set(...alvo); cena.add(l, l.target); return l }
  const topo = foco('#ffdcae', 0, [-1.5, 10.4, 0.5], [0, 1.6, 0], 0.32, 0.75); topo.castShadow = true; topo.shadow.mapSize.setScalar(completa ? 2048 : 1024); topo.shadow.bias = -0.0004; topo.shadow.normalBias = 0.02; topo.shadow.radius = completa ? 5 : 3.4; topo.shadow.autoUpdate = false; topo.shadow.camera.near = 3; topo.shadow.camera.far = 14
  const frio = foco('#a9bbea', 0, [6.4, 5.2, 4.6], [0, 2.6, 0], 0.4, 0.9), quente = foco('#ffc092', 0, [-5.6, 2.2, 3.4], [0, 2.7, 0], 0.42, 1), rosto = foco('#ffe6c8', 0, [3.0, 5.4, -4.6], [0, 3.4, 0], 0.22, 1)
  // Sol da tarde: entra pelas janelas do escritório. A sombra é fixa, calculada uma vez
  const sol = foco(SOL.cor, 0, SOL.de, SOL.para, 0.175, 0.15); sol.decay = 0; sol.castShadow = true; sol.visible = false; sol.shadow.mapSize.setScalar(completa ? 2048 : 1024); sol.shadow.bias = -0.0002; sol.shadow.normalBias = 0.015; sol.shadow.radius = 2.6; sol.shadow.camera.near = 12; sol.shadow.camera.far = 32; sol.shadow.autoUpdate = false
  const luzesDoSalao = [topo, frio, quente, rosto]

  const alvoR = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: completa ? 4 : 2 }), comp = new EffectComposer(r, alvoR); comp.addPass(new RenderPass(cena, cam))
  if (completa) comp.addPass(new UnrealBloomPass(new T.Vector2(256, 256), 0.16, 0.6, 1))
  const fim = new ShaderPass(FINAL); comp.addPass(fim); const ondas = fim.uniforms.ondas.value as T.Vector3[]

  let asp = 1, W = 1, H = 1, escala = Math.min(devicePixelRatio, completa ? 1.75 : 1.5)
  const medir = () => { W = innerWidth; H = innerHeight; asp = W / H; r.setPixelRatio(escala); r.setSize(W, H, false); comp.setPixelRatio(escala); comp.setSize(W, H); cam.aspect = asp; fim.uniforms.asp.value = asp }
  medir(); addEventListener('resize', medir)

  let pAnt = 0, tranco = 0, qual = 0, lentos = 0, mx = 0, my = 0, tempo = 0
  const olho = new T.Vector3()
  function quadro(dt: number, p: number, abre: number, mouse: { x: number; y: number }) {
    tempo += dt; const t = tempo, giro = dt > 0 ? (p - pAnt) / dt : 0; pAnt = p; tranco *= Math.exp(-dt * 9); mx += (mouse.x - mx) * Math.min(1, dt * 3); my += (mouse.y - my) * Math.min(1, dt * 3)
    const c = roteiroDaCamera(p), retrato = asp < 0.85, fov = retrato ? c.fov * 1.34 : asp < 1.3 ? c.fov * 1.14 : c.fov
    // Chega devagar enquanto a cortina abre, e respira como câmera na mão
    const chega = (1 - suave(0.1, 1, abre)) * 0.5, dir = olho.set(c.pos[0] - c.alvo[0], 0, c.pos[2] - c.alvo[2]).normalize(), amp = p > 1.9 ? 0.5 : 1
    cam.position.set(c.pos[0] + dir.z * mx * 0.22 * amp + Math.sin(t * 0.47) * 0.035 * amp, c.pos[1] - my * 0.12 * amp + Math.sin(t * 0.61 + 1) * 0.026 * amp + tranco * 0.018, c.pos[2] - dir.x * mx * 0.22 * amp + chega * 0.6)
    cam.fov = fov; cam.lookAt(c.alvo[0], c.alvo[1], c.alvo[2]); cam.rotation.z += Math.sin(t * 0.39) * 0.0035 * amp + tranco * 0.004
    // Deixa espaço para o texto: ao lado no computador, embaixo no celular
    const lado = retrato ? 0 : c.dx, sobe = retrato ? Math.abs(c.dx) * 0.75 : 0
    if (Math.abs(lado) + sobe > 0.001) cam.setViewOffset(W, H, -lado * W, sobe * H, W, H); else cam.clearViewOffset()
    cam.updateProjectionMatrix(); if (abre < 1) { cortina.medida(fov, asp); const h = 6 * Math.tan((fov * Math.PI) / 360); cortina.grupo.position.x = -lado * h * asp; cortina.grupo.position.y = -sobe * h }

    const acende = suave(0.12, 0.9, abre), fora = 1 - suave(1.7, 1.95, p), dentro = suave(1.3, 1.8, p)
    topo.intensity = 150 * acende * fora * (1 - 0.45 * suave(0.55, 1, p)); frio.intensity = 26 * acende * fora; quente.intensity = 6 * acende * fora * (1 - 0.5 * suave(0.5, 1, p)); rosto.intensity = 11 * suave(0.45, 1, p) * fora; sol.intensity = SOL.forca * dentro
    for (const l of luzesDoSalao) l.visible = p < 1.95; sol.visible = !!gab && p > 1.28
    cena.environmentIntensity = 0.26 + 0.24 * dentro
    estatua.grupo.visible = p < 1.95; salao.grupo.visible = p < 2.3
    cortina.atualizar(t, abre); estatua.atualizar(t, dt, giro, p); salao.atualizar(t, p, acende); salao.medida(H * escala, fov); gab?.atualizar(dt, p)
    // A sombra só muda com a balança: no celular basta atualizar de vez em quando
if (p < 1.9 && (completa || ++qual % 4 === 0)) topo.shadow.needsUpdate = true
    ondas.forEach((o) => (o.z += dt)); fim.uniforms.t.value = t; comp.render(dt)
    // Aparelho lento: baixa a nitidez antes de travar
    if (dt > 0.03 && dt < 0.05 && abre >= 1) { if (++lentos > 45 && escala > 0.8) { escala = Math.max(0.8, escala * 0.82); lentos = 0; medir() } } else lentos = Math.max(0, lentos - 0.5)
  }
  return {
    quadro,
    /** Desenha tudo uma vez antes de abrir, para nada engasgar na primeira aparição. */
    async aquecer() { for (const p of [0, 0.5, 1]) { quadro(0.016, p, p ? 1 : 0.5, { x: 0, y: 0 }); await new Promise((ok) => setTimeout(ok)) } pAnt = 0; quadro(0, 0, 0, { x: 0, y: 0 }) },
    get salaPronta() { return !!gab },
    /** O escritório vem depois da abertura, em segundo plano. Desenha uma vez fora da tela para não engasgar ao entrar. */
    async carregarSala() {
      const nova = await criarGabinete(r, !completa); await new Promise((ok) => setTimeout(ok)); salao.vestirPortas(nova.portas); cena.add(nova.grupo); nova.atualizar(0, 2)
      const mini = new T.WebGLRenderTarget(16, 16, { type: T.HalfFloatType }), c = new T.PerspectiveCamera(120, 1, 0.05, 60), antes = [estatua.grupo.visible, salao.grupo.visible, topo.visible, sol.visible]
      for (const soSala of [false, true]) {
        estatua.grupo.visible = !soSala; salao.grupo.visible = true; for (const l of luzesDoSalao) l.visible = !soSala; sol.visible = true; sol.shadow.needsUpdate = true
        await r.compileAsync(cena, c); for (const giro of [0, 2.1, 4.2]) { c.position.set(0, 2, -13); c.rotation.y = giro; c.updateMatrixWorld(); r.setRenderTarget(mini); r.render(cena, c); r.setRenderTarget(null) }
      }
      ;[estatua.grupo.visible, salao.grupo.visible] = antes; for (const l of luzesDoSalao) l.visible = antes[2]; sol.visible = antes[3]; mini.dispose(); gab = nova; nova.atualizar(0, pAnt)
    },
    assar: (raios?: number) => gab?.assar?.(raios),
    onda(x: number, y: number) { const o = ondas.reduce((a, b) => (a.z > b.z ? a : b)); o.set(x / W, 1 - y / H, 0); tranco = 1; gab?.bater(); estatua.bater() },
    /** Só para testes: tempo real de um quadro na placa de vídeo, em milissegundos. */
    medir(p: number) { const g = r.getContext(), px = new Uint8Array(4), um = () => { const a = performance.now(); quadro(0.016, p, 1, { x: 0, y: 0 }); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - a }; um(); const v = Array.from({ length: 12 }, um).sort((a, b) => a - b); return +v[6].toFixed(1) },
    info: () => ({ ...r.info.render, escala }),
  }
}
