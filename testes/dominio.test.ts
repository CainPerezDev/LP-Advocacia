import { describe, expect, it } from 'vitest'
import { AREAS, ESCRITORIO, PROFISSIONAL } from '../src/config/escritorio'
import { linkWhatsapp, mensagem } from '../src/domain/mensagem'
import { anguloDaFolha, aoSoltar, camadaDaFolha } from '../src/domain/pasta'
import { CHAVES, FIM, camera, girar, passo, perseguir, presenca } from '../src/domain/roteiro'

describe('roteiro', () => {
  it('a volta não passa do rosto e os passos seguem as cenas', () => {
    expect(girar(0.9, 0.5)).toBe(1); expect(girar(0.1, -1)).toBe(0)
    expect(passo(0.4, 1)).toBe(1); expect(passo(1, 1)).toBe(2); expect(passo(2, -1)).toBe(1); expect(passo(FIM, 1)).toBe(FIM); expect(passo(0, -1)).toBe(0)
  })
  it('a câmera chega ao alvo sem passar muito dele', () => {
    let s = { p: 1, v: 0 }, max = 0
    for (let i = 0; i < 60 * 8; i++) { s = perseguir(s.p, s.v, 2, 1 / 60); max = Math.max(max, s.p) }
    expect(s.p).toBe(2); expect(max).toBeLessThan(2.02)
  })
  it('a câmera nunca atravessa a estátua, as colunas nem a parede fora da porta', () => {
    for (let p = 0; p <= FIM; p += 0.005) {
      const [x, y, z] = camera(p).pos
      if (z > -8) { const r = Math.hypot(x, z); expect(r).toBeGreaterThan(2.2); if (Math.abs(x) > 1) expect(r).toBeLessThan(7.9) }
      if (z < -8.5 && z > -10) expect(Math.abs(x)).toBeLessThan(0.95)
      if (z < -10) expect(Math.abs(x)).toBeLessThan(4)
      expect(y).toBeGreaterThan(1)
    }
  })
  it('começa pelas costas e as chaves estão em ordem', () => {
    expect(camera(0).pos[2]).toBeGreaterThan(5); expect(camera(1).pos[2]).toBeLessThan(-2)
    CHAVES.forEach((c, i) => i && expect(c.p).toBeGreaterThan(CHAVES[i - 1].p))
  })
  it('cada cena aparece inteira na sua parada e sozinha', () => {
    for (let c = 0; c <= FIM; c++) for (let q = 0; q <= FIM; q++) expect(presenca(c, q)).toBe(c === q ? 1 : 0)
  })
})

describe('pasta', () => {
  it('folhas viram na ordem', () => {
    expect(anguloDaFolha(0, 0)).toBeCloseTo(0); expect(anguloDaFolha(0, 0.5)).toBe(-90); expect(anguloDaFolha(0, 3)).toBe(-180); expect(anguloDaFolha(2, 1)).toBeCloseTo(0)
    expect(camadaDaFolha(0, 0, 5)).toBeGreaterThan(camadaDaFolha(1, 0, 5)); expect(camadaDaFolha(1, 2, 5)).toBeGreaterThan(camadaDaFolha(0, 2, 5))
  })
  it('soltar volta, vira ou respeita as pontas', () => {
    expect(aoSoltar(1, 1.1, 0, 6)).toBe(1); expect(aoSoltar(1, 1.1, 2, 6)).toBe(2); expect(aoSoltar(1, 1.5, 0, 6)).toBe(2)
    expect(aoSoltar(5, 5, 3, 6)).toBe(5); expect(aoSoltar(0, 0, -3, 6)).toBe(0)
  })
})

describe('capa da pasta', () => {
  it('a foto existe e a ficha cabe na capa', () => {
    expect(Object.keys(import.meta.glob('../public/fotos/*'))).toContain('../public/' + PROFISSIONAL.foto); expect(ESCRITORIO.responsavel.length).toBeGreaterThan(0)
    expect(PROFISSIONAL.ficha.length).toBeLessThanOrEqual(4); for (const [t, v] of PROFISSIONAL.ficha) { expect(t).not.toBe(''); expect(v).not.toBe('') }
  })
})

describe('contato', () => {
  it('monta a mensagem só com o que foi preenchido', () => {
    expect(mensagem({ nome: ' Ana ', assunto: 'INSS', relato: '' })).toBe('Olá! Meu nome é Ana. Vim pelo site.\nAssunto: INSS.')
    expect(mensagem({ nome: '', assunto: '', relato: '' })).toBe('Olá! Vim pelo site.')
  })
  it('funciona com e sem número', () => {
    expect(linkWhatsapp('55 (67) 90000-0000', 'a b')).toBe('https://wa.me/5567900000000?text=a%20b'); expect(linkWhatsapp(null, 'oi')).toBe('https://wa.me/?text=oi')
  })
  it('todas as áreas estão completas', () => { for (const a of AREAS) { expect(a.quando.length).toBe(3); expect(a.trazer.length).toBe(3) } expect(new Set(AREAS.map((a) => a.id)).size).toBe(AREAS.length) })
})
