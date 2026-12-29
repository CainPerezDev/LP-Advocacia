import { AREAS, ESCRITORIO as E, PROFISSIONAL as P, type Area } from '../config/escritorio'
import { anguloDaFolha, aoSoltar, camadaDaFolha } from '../domain/pasta'

// Parada 0 é a pasta fechada; da 1 em diante, uma por área
const N = AREAS.length, PARADAS = N + 1
const lista = (t: string, i: string[]) => `<h4>${t}</h4><ul>${i.map((x) => `<li>${x}</li>`).join('')}</ul>`
const frente = (a: Area) => `<h3>${a.titulo}</h3><p class="resumo">${a.resumo}</p>${lista('Procure a gente quando', a.quando)}`
const verso = (a: Area) => `${lista('Traga na primeira conversa', a.trazer)}<button class="botao" type="button" data-assunto="${a.titulo}">Falar sobre isso</button>`

const capa = () => `<div class="cartao"><figure><img src="${import.meta.env.BASE_URL}${P.foto}" alt="Retrato de ${E.responsavel}" width="576" height="720" draggable="false"></figure>
  <div class="quem"><h3>${E.responsavel}</h3><p>${P.cargo}</p><p class="oab">${E.oab}</p></div>
  <dl>${P.ficha.map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>
  ${E.conceito ? '<small>Pessoa, foto e dados ilustrativos</small>' : ''}</div>
  <button class="orelha" type="button" aria-label="${P.abrir} a pasta"><span>${P.abrir}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>`

/** Pasta de processos: marcadores no alto, folhas que viram com clique, seta ou arrastando. */
export function criarPasta(lugar: HTMLElement, avisos: { virou(): void; parou?(ficha: number): void; falar(assunto: string): void }) {
  const larga = matchMedia('(min-width: 860px) and (min-height: 560px)'), calmo = matchMedia('(prefers-reduced-motion: reduce)')
  let pos = 0, alvo = 0, vel = 0, quadro = 0, antes = 0, folhas: HTMLElement[] = [], marcas: HTMLButtonElement[] = [], paginas: { el: HTMLElement; ficha: number }[] = [], raiz!: HTMLElement

  function montar() {
    const dupla = larga.matches, pag = (html: string, lado: string, ficha: number) => `<div class="pagina ${lado}" data-ficha="${ficha}">${html}</div>`, tudo = (a: Area) => frente(a) + verso(a)
    const dentro = (a: Area) => (dupla ? verso(a) : tudo(a))
    // Folha 0 é a capa de couro. O avesso de cada folha é o lado esquerdo da ficha seguinte
    const folha = (i: number) => (i ? `<div class="folha" data-folha="${i}">${pag(dentro(AREAS[i - 1]), 'dir', i)}${dupla ? pag(frente(AREAS[i]), 'esq costas', i + 1) : '<div class="pagina esq costas vazia"></div>'}</div>`
      : `<div class="folha frente-da-pasta" data-folha="0"><div class="couro fora" data-ficha="0">${capa()}</div><div class="couro avesso">${dupla ? pag(frente(AREAS[0]), 'esq', 1) : ''}</div></div>`)
    lugar.innerHTML = `<div class="pasta ${dupla ? 'dupla' : 'simples-pag'}" role="group" aria-roledescription="pasta de processos" aria-label="Áreas de atuação">
      <div class="marcadores" role="tablist" aria-label="Assuntos">${AREAS.map((a, i) => `<button type="button" role="tab" id="marca-${a.id}" style="--c:${a.cor}" data-ficha="${i + 1}">${a.marcador}</button>`).join('')}</div>
      <div class="capa"><div class="couro fundo"></div><div class="miolo">${pag(dentro(AREAS[N - 1]), 'dir fixa', N)}${Array.from({ length: N }, (_, i) => folha(i)).join('')}</div></div>
      <div class="viradores"><button type="button" class="ant">Anterior</button><span aria-live="polite"></span><button type="button" class="prox">Próxima</button></div></div>`
    raiz = lugar.firstElementChild as HTMLElement; folhas = [...raiz.querySelectorAll<HTMLElement>('.folha')]; marcas = [...raiz.querySelectorAll<HTMLButtonElement>('[role=tab]')]
    paginas = [...raiz.querySelectorAll<HTMLElement>('[data-ficha]:not([role=tab])')].map((el) => ({ el, ficha: +el.dataset.ficha! }))
    marcas.forEach((m) => m.addEventListener('click', () => ir(+m.dataset.ficha!)))
    raiz.querySelector('.ant')!.addEventListener('click', () => ir(alvo - 1)); raiz.querySelector('.prox')!.addEventListener('click', () => ir(alvo + 1))
    // A capa inteira abre; a orelha é o convite. Pelo teclado, o foco passa para a primeira aba
    raiz.querySelector<HTMLElement>('.fora')!.addEventListener('click', (e) => { ir(1); if (!e.detail) marcas[0].focus() })
    raiz.querySelectorAll<HTMLElement>('[data-assunto]').forEach((b) => b.addEventListener('click', () => avisos.falar(b.dataset.assunto!)))
    arrastar(raiz.querySelector<HTMLElement>('.miolo')!); pintar()
  }
  function pintar() {
    folhas.forEach((f, i) => { const a = anguloDaFolha(i, pos), dobra = Math.sin((-a * Math.PI) / 180); f.style.transform = `rotateY(${a}deg)`; f.style.zIndex = String(camadaDaFolha(i, pos, N)); f.style.setProperty('--dobra', dobra.toFixed(3)); f.classList.toggle('virada', a < -90) })
    const parada = Math.round(alvo); raiz.style.setProperty('--abre', Math.min(1, Math.max(0, pos)).toFixed(4)); raiz.classList.toggle('fechada', parada === 0)
    marcas.forEach((m, i) => { const eu = i + 1 === parada; m.setAttribute('aria-selected', String(eu)); m.tabIndex = eu || (!parada && !i) ? 0 : -1 })
    // Só a ficha aberta recebe foco e leitura
    const quieta = Math.abs(pos - parada) < 0.01; paginas.forEach(({ el, ficha }) => { el.inert = !(quieta && ficha === parada) })
    raiz.querySelector('.viradores span')!.textContent = parada ? `${parada} de ${N}` : 'Pasta fechada'
    const ant = raiz.querySelector<HTMLButtonElement>('.ant')!, prox = raiz.querySelector<HTMLButtonElement>('.prox')!; ant.disabled = parada === 0; ant.textContent = parada === 1 ? 'Fechar' : 'Anterior'; prox.disabled = parada === N; prox.textContent = parada ? 'Próxima' : 'Abrir'
  }
  function animar(agora: number) {
    const dt = Math.min(0.033, (agora - antes) / 1000 || 0.016); antes = agora
    vel += ((alvo - pos) * 70 - vel * 15.5) * dt; pos += vel * dt
    if (Math.abs(alvo - pos) < 0.002 && Math.abs(vel) < 0.03) { pos = alvo; vel = 0; quadro = 0 } else quadro = requestAnimationFrame(animar)
    pintar()
  }
  function ir(i: number, som = true) {
    const novo = Math.min(N, Math.max(0, i)); if (som && novo !== alvo) avisos.virou(); alvo = novo; avisos.parou?.(alvo)
    if (calmo.matches) { pos = alvo; pintar(); return }
    if (!quadro) { antes = performance.now(); quadro = requestAnimationFrame(animar) }
  }
  function arrastar(el: HTMLElement) {
    let id = -1, x0 = 0, y0 = 0, p0 = 0, ux = 0, ut = 0, v = 0, pega = false
    el.addEventListener('pointerdown', (e) => { if (e.button || (e.target as Element).closest('button:not(.orelha)')) return; id = e.pointerId; x0 = ux = e.clientX; y0 = e.clientY; ut = e.timeStamp; p0 = pos; v = 0; pega = false })
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return; const dx = e.clientX - x0
      if (!pega) { if (Math.abs(dx) < 8) return; if (Math.abs(e.clientY - y0) > Math.abs(dx)) { id = -1; return } pega = true; el.setPointerCapture(id); cancelAnimationFrame(quadro); quadro = 0; vel = 0; avisos.virou() }
      const L = el.clientWidth * (larga.matches ? 0.85 : 1), dt = (e.timeStamp - ut) / 1000; if (dt > 0) v = v * 0.6 + (-(e.clientX - ux) / L / dt) * 0.4; ux = e.clientX; ut = e.timeStamp
      pos = Math.min(N, Math.max(0, p0 - dx / L)); pintar()
    })
    const solta = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; if (pega) { ir(aoSoltar(Math.round(p0), pos, v, PARADAS), false); el.addEventListener('click', (c) => c.stopPropagation(), { capture: true, once: true }); setTimeout(() => (pega = false)) } }
    el.addEventListener('pointerup', solta); el.addEventListener('pointercancel', solta)
  }
  lugar.addEventListener('keydown', (e) => { const s = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (s) { e.preventDefault(); e.stopPropagation(); ir(alvo + s); if ((e.target as Element).matches('[role=tab]')) marcas[Math.max(0, Math.round(alvo) - 1)].focus() } })
  larga.addEventListener('change', () => { cancelAnimationFrame(quadro); quadro = 0; pos = alvo; vel = 0; montar() }); montar()
  return { ir, virar: (s: number) => ir(alvo + s), get ficha() { return alvo } }
}
