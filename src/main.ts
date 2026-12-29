import '@fontsource/marcellus'
import '@fontsource/alegreya-sans/400.css'
import '@fontsource/alegreya-sans/500.css'
import '@fontsource/alegreya-sans/700.css'
import './ui/estilos.css'
import { ESCRITORIO, TEXTOS } from './config/escritorio'
import { linkWhatsapp, mensagem } from './domain/mensagem'
import { limitar, perseguir, presenca } from './domain/roteiro'
import { criarGestos } from './ui/gestos'
import { montarPagina } from './ui/pagina'
import { criarPasta } from './ui/pasta'
import { criarSom } from './ui/som'

const raiz = document.documentElement, $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
montarPagina($('#app'))
const som = criarSom(), botaoSom = $('.som'), abrir = $<HTMLButtonElement>('.abrir'), form = $<HTMLFormElement>('form'), cenas = [...document.querySelectorAll<HTMLElement>('.cena')]
let palco: Awaited<ReturnType<typeof import('./three/Palco').criarPalco>> | null = null
let p = 0, v = 0, alvo = 0, abre = 0, abrindo = false, filme = false, portas = false

const ir = (a: number) => {
  if (!filme) { cenas[Math.round(a)]?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return }
  alvo = a
}
const pasta = criarPasta($('.pasta-lugar'), { virou: () => som.papel(), parou: (f) => ($('.cena-areas > h2').textContent = f ? TEXTOS.areas.titulo : TEXTOS.areas.fechada), falar: (assunto) => { (form.elements.namedItem('assunto') as HTMLSelectElement).value = assunto; ir(4) } })
document.querySelectorAll<HTMLElement>('[data-ir]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); ir(+b.dataset.ir!) }))
form.addEventListener('submit', (e) => { e.preventDefault(); const d = new FormData(form), c = (n: string) => String(d.get(n) ?? ''); window.open(linkWhatsapp(ESCRITORIO.whatsapp, mensagem({ nome: c('nome'), assunto: c('assunto'), relato: c('relato') })), '_blank', 'noopener') })
const mostrarSom = () => { botaoSom.textContent = som.ligado ? 'Som ligado' : 'Som desligado'; botaoSom.setAttribute('aria-pressed', String(som.ligado)) }
botaoSom.addEventListener('click', () => { som.alternar(); mostrarSom() }); mostrarSom()

// Só o que realmente rola por dentro fica com o dedo; o resto do gesto vira câmera
const medirRolagem = () => document.querySelectorAll<HTMLElement>('.rolavel, .pagina').forEach((e) => e.classList.toggle('rola', e.scrollHeight > e.clientHeight + 2))
addEventListener('resize', () => setTimeout(medirRolagem, 60)); void document.fonts.ready.then(medirRolagem)

const gestos = criarGestos({ alvo: () => alvo, ir, ativo: () => filme && abre > 0.7, virarFicha: (s) => pasta.virar(s) })
const mouse = { x: 0, y: 0 }; addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1 } })

// Todo clique é uma batida de martelo: som seco e um círculo translúcido que se abre a partir do ponto
const calmo = matchMedia('(prefers-reduced-motion: reduce)')
addEventListener('click', (e) => {
  if (gestos.arrastou) return
  som.comecar(); const campo = (e.target as Element).closest('input, select, textarea, label'); som.martelo(campo ? 0.35 : 1)
  const r = (e.target as Element).getBoundingClientRect(), teclado = e.detail === 0 && !e.clientX, x = teclado ? r.x + r.width / 2 : e.clientX, y = teclado ? r.y + r.height / 2 : e.clientY
  palco?.onda(x, y); if (calmo.matches) return
  const b = document.createElement('i'); b.style.left = `${x}px`; b.style.top = `${y}px`; b.innerHTML = '<b></b><b></b>'; $('.batidas').append(b); setTimeout(() => b.remove(), 1500)
}, true)

function simples() { filme = false; raiz.classList.remove('com-filme', 'aberta'); raiz.classList.add('simples'); cenas.forEach((c) => { c.inert = false; c.style.cssText = '' }); $('.abertura').remove() }
$('.sem-filme').addEventListener('click', simples)

function textos() {
  cenas.forEach((c, i) => { const q = abre >= 1 || i ? presenca(i, p) * (abre > 0.85 ? 1 : 0) : 0; c.style.opacity = q.toFixed(3); c.style.setProperty('--q', q.toFixed(3)); c.style.visibility = q > 0.01 ? 'visible' : 'hidden'; c.inert = q < 0.6 })
  $('.trilho i').style.transform = `scaleY(${(p / 4).toFixed(4)})`
  const perto = String(alvo <= 1 ? 0 : Math.round(alvo)); document.querySelectorAll<HTMLElement>('nav [data-ir]').forEach((a) => (a.dataset.ir === perto ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')))
}
async function comecar() {
  let gl = false; try { const g = document.createElement('canvas').getContext('webgl2'); gl = !!g; g?.getExtension('WEBGL_lose_context')?.loseContext() } catch { /* sem 3D */ }
  if (!gl || calmo.matches) return simples()
  raiz.classList.add('com-filme'); filme = true; medirRolagem()
  const memoria = (navigator as { deviceMemory?: number }).deviceMemory ?? 8, completa = innerWidth > 860 && memoria >= 4 && navigator.hardwareConcurrency >= 6
  try { const { criarPalco } = await import('./three/Palco'); if (!filme) return; palco = await criarPalco($<HTMLCanvasElement>('#palco'), completa); await palco.aquecer(); if (/^#cena-[2-4]$/.test(location.hash)) await palco.carregarSala() } catch (e) { console.warn('Cena 3D indisponível, mostrando a página simples.', e); if (filme) simples(); return }
  if (!filme) return
  abrir.disabled = false; abrir.textContent = 'Abrir a cortina'; raiz.classList.add('pronta')
  $('.abertura').addEventListener('click', (e) => { if ((e.target as Element).closest('.sem-filme') || abrindo) return; abrindo = true; som.comecar(); setTimeout(() => som.cortina(), 220); raiz.classList.add('aberta'); setTimeout(() => $('.abertura')?.remove(), 1200) })
  // Link direto de anúncio: #cena-2 abre já nas pastas
  const direto = Number(location.hash.match(/^#cena-([0-4])$/)?.[1]); if (direto) { p = alvo = direto; abre = 1; abrindo = true; raiz.classList.add('aberta'); $('.abertura').remove() }
  // O escritório carrega enquanto a pessoa olha a estátua
  if (!palco.salaPronta) setTimeout(() => palco!.carregarSala().catch((e) => { console.warn('O escritório não carregou, mostrando a página simples.', e); if (filme) simples() }), 300)
  let antes = performance.now()
  const laco = (agora: number) => {
    if (!filme) return; requestAnimationFrame(laco); const real = (agora - antes) / 1000, dt = Math.min(0.05, real); antes = agora
    if (abrindo && abre < 1) abre = limitar(abre + Math.min(0.25, real) / 3.4)
    const espera = !palco!.salaPronta && alvo > 1.2; raiz.classList.toggle('esperando', espera && p > 1.1)
    const s = perseguir(p, v, espera ? 1.2 : alvo, dt); p = s.p; v = s.v
    if (p > 1.28 && p < 1.7 && v > 0) { if (!portas) { portas = true; som.portas() } } else if (p < 1.2) portas = false
    textos(); palco!.quadro(dt, p, abre, mouse)
  }
  requestAnimationFrame(laco)
  if (import.meta.env.DEV) Object.assign(window, { filme: { ir, pular(a: number, s = 2) { p = alvo = a; v = 0; for (let i = 0; i < s * 60; i++) if (i % 6 === 0 || i > s * 60 - 4) palco!.quadro(1 / 30, p, abre, mouse); textos() }, cortina(a: number) { abre = a; abrindo = false; palco!.quadro(0.016, p, a, mouse); textos() }, assar: (n?: number) => palco!.assar(n), medir: (a: number) => palco!.medir(a), abrir() { abre = 1; abrindo = true }, estado: () => ({ p, alvo, abre, ...palco!.info() }) } })
}
void comecar()
