import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { suave } from '../domain/roteiro'
import { RUIDO, marmore } from './marmore'
import { almofada, caixa } from './obra'
import { texMogno, texPiso } from './texturas'

function coluna() {
  const g = new T.CylinderGeometry(0.4, 0.46, 5.4, 96, 14, true), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z), c = Math.abs(Math.sin(a * 10)), k = (r - 0.036 * Math.pow(c, 0.7)) / r; p.setX(i, x * k); p.setZ(i, z * k) }
  g.translate(0, 3.1, 0); g.computeVertexNormals()
  const torno = (pts: [number, number][]) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), 48)
  const base = torno([[0.62, 0.14], [0.66, 0.19], [0.64, 0.26], [0.54, 0.29], [0.52, 0.33], [0.57, 0.37], [0.55, 0.42], [0.46, 0.45]]), cap = torno([[0.4, 5.76], [0.44, 5.78], [0.44, 5.83], [0.41, 5.85], [0.44, 5.93], [0.56, 6.03], [0.6, 6.06]])
  const cx = (l: number, a: number, y: number) => { const b = new RoundedBoxGeometry(l, a, l, 2, 0.015); b.translate(0, y, 0); return b }
  return mergeGeometries([g.toNonIndexed(), base.toNonIndexed(), cap.toNonIndexed(), cx(1.36, 0.15, 0.075), cx(1.3, 0.14, 6.13)])!
}

export function criarSalao(leve: boolean) {
  const grupo = new T.Group(), pedra = marmore({ cor: '#b5aa9c', veio: '#5b524b', escala: 0.45, aspero: 0.55 })
  const cols = new T.InstancedMesh(coluna(), pedra, 12), m = new T.Matrix4()
  for (let i = 0; i < 12; i++) { const a = ((i * 30 + 15) * Math.PI) / 180; m.makeRotationY(-a).setPosition(Math.sin(a) * 8.4, 0, Math.cos(a) * 8.4); cols.setMatrixAt(i, m) }
  cols.receiveShadow = true; cols.castShadow = !leve; grupo.add(cols)
  const piso = new T.Mesh(new T.CircleGeometry(10, 72), new T.MeshStandardMaterial({ map: texPiso(5), roughness: 0.24, metalness: 0.05, envMapIntensity: 0.75 })); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; grupo.add(piso)
  // Parede redonda com vão para a porta, em -z
  const vao = 0.17, parede = new T.Mesh(new T.CylinderGeometry(9.5, 9.5, 7, 80, 1, true, Math.PI + vao, Math.PI * 2 - vao * 2), new T.MeshStandardMaterial({ color: '#4d3c36', roughness: 0.9, side: T.BackSide })); parede.position.y = 3.5; grupo.add(parede)
  const arq = new T.Mesh(new T.TorusGeometry(8.4, 0.42, 4, 80), pedra); arq.rotation.x = Math.PI / 2; arq.position.y = 6.5; grupo.add(arq)
  const cupula = new T.Mesh(new T.SphereGeometry(9.6, 64, 24, 0, Math.PI * 2, 0.17, Math.PI / 2 - 0.17), new T.MeshStandardMaterial({ color: '#54433c', roughness: 0.95, side: T.BackSide })); cupula.scale.y = 0.55; cupula.position.y = 6.6; grupo.add(cupula)

  // Portal e portas
  const cx = (l: number, a: number, f: number, x: number, y: number, z: number, r = 0.02) => { const g = new RoundedBoxGeometry(l, a, f, 2, r); g.translate(x, y, z); return g }
  const portal = new T.Mesh(mergeGeometries([cx(0.42, 3.7, 0.9, -1.42, 1.85, -9.3), cx(0.42, 3.7, 0.9, 1.42, 1.85, -9.3), cx(3.5, 0.46, 0.95, 0, 3.86, -9.3), cx(3.8, 0.12, 1.08, 0, 4.14, -9.3, 0.04), cx(4.2, 3.0, 0.3, 0, 5.6, -9.45)])!, pedra); portal.castShadow = portal.receiveShadow = true; grupo.add(portal)
  const mogno = new T.MeshPhysicalMaterial({ map: texMogno(), roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.3 }), latao = new T.MeshStandardMaterial({ color: '#c9974a', metalness: 1, roughness: 0.28, envMapIntensity: 1.6 })
  const portas: T.Mesh[] = []
  const folhas = [-1, 1].map((l) => {
    const f = new T.Group(), L = 1.2; f.position.set(l * 1.21, 0, -9.35)
    const pecas = [caixa(L, 3.62, 0.07, 0, 1.82, 0, { r: 0.01 })]
    for (const [y, a] of [[0.62, 0.8], [1.85, 1.3], [3.05, 0.72]]) for (const s of [1, -1]) pecas.push(...almofada(L - 0.3, a, 0, y, 0.035).map((g) => (s < 0 ? g.rotateY(Math.PI) : g)))
    const porta = new T.Mesh(mergeGeometries(pecas)!, mogno); portas.push(porta); porta.position.x = -l * L / 2; porta.castShadow = porta.receiveShadow = true; f.add(porta)
    for (const s of [1, -1]) { const a = new T.Mesh(new T.TorusGeometry(0.075, 0.012, 10, 28), latao); a.position.set(-l * (L - 0.13), 1.5, s * 0.1); const b = new T.Mesh(new T.SphereGeometry(0.032, 16, 12), latao); b.position.set(-l * (L - 0.13), 1.58, s * 0.09); f.add(a, b) }
    grupo.add(f); return f
  })

  // Feixe de luz que desce do óculo da cúpula
  const uni = { t: { value: 0 }, forca: { value: 1 } }
  const cone = new T.CylinderGeometry(0.95, 2.3, 9.6, 48, 1, true); cone.translate(0, 4.8, 0)
  const feixe = new T.Mesh(cone, new T.ShaderMaterial({
    uniforms: uni, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: 'varying vec3 vP,vN,vV;void main(){vP=position;vN=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);vV=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',
    fragmentShader: `varying vec3 vP,vN,vV;uniform float t,forca;${RUIDO}
      void main(){float b=pow(abs(dot(normalize(vN),normalize(vV))),2.4);float n=fb(vec3(atan(vP.z,vP.x)*3.,vP.y*.35-t*.05,t*.06));float y=smoothstep(0.,2.6,vP.y)*(.35+.65*smoothstep(1.,9.,vP.y));gl_FragColor=vec4(vec3(1.,.86,.66)*b*y*(.35+n)*.11*forca,1.);}`,
  })); grupo.add(feixe)

  // Poeira no ar
  const n = leve ? 500 : 1400, pos = new Float32Array(n * 3), sem = new Float32Array(n)
  for (let i = 0; i < n; i++) { const perto = i % 3 > 0, r = perto ? Math.sqrt(Math.random()) * 2.4 : 1 + Math.random() * 6.4, a = Math.random() * 6.283; pos.set([Math.cos(a) * r, Math.random() * 6.5, Math.sin(a) * r], i * 3); sem[i] = Math.random() }
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3)); pg.setAttribute('sem', new T.BufferAttribute(sem, 1))
  const po = { ...uni, px: { value: 1 } }
  const poeira = new T.Points(pg, new T.ShaderMaterial({
    uniforms: po, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute float sem;uniform float t,px;varying float vB;void main(){vec3 p=position;float f=sem*6.283;p.y=mod(p.y-t*(.025+.05*sem),6.5);p.x+=sin(t*.16+f)*.35;p.z+=cos(t*.13+f*2.)*.35;float r=length(p.xz),R=mix(2.3,1.,p.y/9.6);
      vB=(.1+.9*(1.-smoothstep(R*.55,R,r)))*(.55+.45*sin(t*.9+f*5.));vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;float tam=(.010+.018*sem*sem)*px/max(.3,-q.z);vB*=min(1.,tam*.6)*smoothstep(.4,1.4,-q.z);gl_PointSize=max(tam,1.4);}`,
    fragmentShader: 'varying float vB;uniform float forca;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.88,.7)*(1.-smoothstep(0.,.5,d))*max(vB,0.)*forca*.85,1.);}',
  })); poeira.frustumCulled = false; grupo.add(poeira)

  return {
    grupo,
    /** As portas ganham a mesma madeira do escritório assim que ela chega. */
    vestirPortas({ madeira, luz }: { madeira: T.MeshStandardMaterial; luz: T.Texture }) {
      const m = new T.MeshPhysicalMaterial({ color: madeira.color, map: madeira.map, normalMap: madeira.normalMap, roughnessMap: madeira.roughnessMap, roughness: 0.9, clearcoat: 0.2, clearcoatRoughness: 0.4, envMap: luz, envMapIntensity: 0.14 }); m.normalScale.setScalar(0.5)
      for (const p of portas) p.material = m
    },
    medida: (alturaPx: number, fov: number) => { po.px.value = alturaPx / (2 * Math.tan((fov * Math.PI) / 360)) },
    atualizar(t: number, p: number, forca: number) { uni.t.value = t; uni.forca.value = forca * (1 - 0.6 * suave(0.55, 1, p) * (1 - suave(1.1, 1.4, p))); feixe.visible = poeira.visible = p < 1.95; const a = suave(1.3, 1.66, p) * 1.75; folhas[0].rotation.y = a; folhas[1].rotation.y = -a },
  }
}
