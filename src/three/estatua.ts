import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { marmore } from './marmore'
import { texInscricao } from './texturas'

/** Mesmos pontos de ferramentas/forma.mjs */
const MAO_BALANCA = [0.475, 1.8, 0.13] as const, MAO_ESPADA = [-0.315, 0.955, 0.17] as const
export const ESCALA = 1.62, BASE = 1.05

async function escultura() {
  const r = await fetch(`${import.meta.env.BASE_URL}modelos/justica.bin`); if (!r.ok) throw new Error('A escultura não carregou')
  const b = await r.arrayBuffer(), d = new DataView(b), nv = d.getUint32(4, true), ni = d.getUint32(8, true), f = (i: number) => d.getFloat32(12 + i * 4, true)
  if (d.getUint32(0, false) !== 0x4a555354) throw new Error('Arquivo da escultura inválido')
  const q = new Uint16Array(b, 36, nv * 4), n = new Int8Array(b, 36 + nv * 8, nv * 4), pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), dob = new Float32Array(nv), nu = new Uint8Array(b, 36 + nv * 8, nv * 4)
  for (let i = 0; i < nv; i++) { for (let c = 0; c < 3; c++) { pos[i * 3 + c] = f(c) + (q[i * 4 + c] / 65535) * f(3 + c); nor[i * 3 + c] = n[i * 4 + c] / 127 } dob[i] = nu[i * 4 + 3] / 255 }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('dobra', new T.BufferAttribute(dob, 1)); g.setIndex(new T.BufferAttribute(new Uint32Array(b.slice(36 + nv * 12, 36 + nv * 12 + ni * 4)), 1)); g.computeBoundingSphere()
  return g
}
const torno = (pts: [number, number][], seg = 32) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg)

export async function criarEstatua() {
  const grupo = new T.Group(), corpo = new T.Group(); grupo.add(corpo); corpo.scale.setScalar(ESCALA); corpo.position.y = BASE; corpo.rotation.y = Math.PI
  const latao = new T.MeshStandardMaterial({ color: '#c08f45', metalness: 1, roughness: 0.3, envMapIntensity: 1.5 }), aco = new T.MeshStandardMaterial({ color: '#c9ced6', metalness: 1, roughness: 0.2, envMapIntensity: 1.7 })
  const pedra = new T.Mesh(await escultura(), marmore({ dobras: true, escala: 1.5 })); corpo.add(pedra)

  // Espada, de ponta para baixo
  const espada = new T.Group(); espada.position.set(MAO_ESPADA[0], 0, MAO_ESPADA[2]); corpo.add(espada)
  const lam = new T.CylinderGeometry(0.029, 0.021, 0.8, 4, 1); lam.rotateY(Math.PI / 4); lam.rotateY(Math.PI / 4); lam.scale(1, 1, 0.24); lam.translate(0, 0.46, 0); const pt = new T.ConeGeometry(0.021, 0.07, 4); pt.rotateX(Math.PI); pt.rotateY(Math.PI / 2); pt.scale(1, 1, 0.24); pt.translate(0, 0.025, 0)
  const la = mergeGeometries([lam.toNonIndexed(), pt.toNonIndexed()])!; la.computeVertexNormals(); espada.add(new T.Mesh(la, aco))
  const guarda = new T.CapsuleGeometry(0.0105, 0.19, 6, 12); guarda.rotateZ(Math.PI / 2); guarda.translate(0, 0.872, 0); const cabo = new T.CylinderGeometry(0.0125, 0.0125, 0.17, 14); cabo.translate(0, 0.955, 0); const pomo = new T.SphereGeometry(0.023, 18, 14); pomo.translate(0, 1.052, 0)
  espada.add(new T.Mesh(mergeGeometries([guarda, cabo, pomo])!, latao))

  // Balança: a haste passa pela mão, o travessão balança e os pratos ficam sempre na vertical
  const bal = new T.Group(); bal.position.set(...MAO_BALANCA); bal.rotation.y = -0.25; corpo.add(bal)
  const haste = torno([[0, -0.1], [0.011, -0.09], [0.006, -0.06], [0.008, 0], [0.008, 0.16], [0.013, 0.175], [0.007, 0.19], [0.007, 0.265], [0.015, 0.28], [0.004, 0.31], [0, 0.325]], 16); bal.add(new T.Mesh(haste, latao))
  const trav = new T.Group(); trav.position.y = 0.235; bal.add(trav)
  const meio = 0.215, curva = new T.CatmullRomCurve3([-1, -0.72, -0.35, 0, 0.35, 0.72, 1].map((t) => new T.Vector3(t * meio, 0.026 * Math.cos(t * Math.PI) - 0.008, 0)))
  const eixo = new T.CylinderGeometry(0.017, 0.017, 0.022, 20); eixo.rotateX(Math.PI / 2); trav.add(new T.Mesh(mergeGeometries([new T.TubeGeometry(curva, 40, 0.0062, 8), eixo])!, latao))
  const prato = torno([[0, -0.018], [0.045, -0.011], [0.074, 0.006], [0.079, 0.012], [0.073, 0.0095], [0.043, -0.006], [0, -0.013]], 36), alt = 0.27
  const fios = [0, 1, 2].map((i) => { const a = (i * Math.PI * 2) / 3 + 0.4, d = new T.Vector3(Math.cos(a) * 0.074, -alt + 0.01, Math.sin(a) * 0.074), c = new T.CylinderGeometry(0.0014, 0.0014, d.length(), 5); c.translate(0, -d.length() / 2, 0); c.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), d.clone().normalize())); return c })
  prato.translate(0, -alt, 0); const conj = mergeGeometries([prato, ...fios])!
  const pratos = [-1, 1].map((l) => { const g = new T.Group(); g.position.set(l * meio, -0.034, 0); g.add(new T.Mesh(conj, new T.MeshStandardMaterial({ color: '#c08f45', metalness: 1, roughness: 0.3, envMapIntensity: 1.5, side: T.DoubleSide }))); trav.add(g); return g })

  // Pedestal
  const ped = marmore({ cor: '#a39a8e', veio: '#4f4843', escala: 0.9, aspero: 0.5 }), caixa = (l: number, a: number, y: number, r = 0.02) => { const g = new RoundedBoxGeometry(l, a, l, 3, r); g.translate(0, y + a / 2, 0); return g }
  grupo.add(new T.Mesh(mergeGeometries([caixa(1.62, 0.16, 0), caixa(1.42, 0.08, 0.16, 0.035), caixa(1.2, 0.62, 0.24, 0.012), caixa(1.34, 0.07, 0.84, 0.03), caixa(1.26, 0.14, 0.91, 0.02)])!, ped))
  const letras = new T.MeshStandardMaterial({ map: texInscricao('IVSTITIA'), transparent: true, blending: T.MultiplyBlending, premultipliedAlpha: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 })
  const placa = new T.MeshBasicMaterial({ map: letras.map, blending: T.MultiplyBlending, transparent: true, premultipliedAlpha: true, depthWrite: false, toneMapped: false }); letras.dispose()
  for (const s of [1, -1]) { const p = new T.Mesh(new T.PlaneGeometry(0.98, 0.184), placa); p.position.set(0, 0.56, s * 0.604); if (s < 0) p.rotation.y = Math.PI; grupo.add(p) }
  grupo.traverse((o) => { if (o instanceof T.Mesh && o.material !== placa) o.castShadow = o.receiveShadow = true })

  let ang = 0.14, vel = 0; const osc = [0, 0], ov = [0, 0]
  return {
    grupo,
    /** O giro da câmera empurra a balança; de frente para o rosto ela se equilibra. */
    atualizar(t: number, dt: number, giro: number, p: number) {
      const passo = Math.min(dt, 1 / 30), alvo = 0.15 * (1 - T.MathUtils.smoothstep(p, 0.5, 1)) + Math.sin(t * 0.9) * 0.018
      vel += ((alvo - ang) * 9 - vel * 1.5 + giro * 2.6) * passo; ang = T.MathUtils.clamp(ang + vel * passo, -0.36, 0.36); trav.rotation.z = ang
      pratos.forEach((g, i) => { ov[i] += (-osc[i] * 26 - ov[i] * 1.6 - vel * 3.2 + Math.sin(t * 1.3 + i * 2) * 0.22) * passo; osc[i] += ov[i] * passo; g.rotation.z = -ang + osc[i] * 0.6; g.rotation.x = osc[i] * 0.35 })
    },
    bater() { vel += 0.35 },
  }
}
