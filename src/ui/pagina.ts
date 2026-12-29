import { AREAS, ESCRITORIO as E, TEXTOS as T } from '../config/escritorio'
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const MENU = [['0', 'Início'], ['2', 'Áreas'], ['3', 'Escritório'], ['4', 'Contato']]

export function montarPagina(app: HTMLElement) {
  app.innerHTML = `
  <canvas id="palco" aria-hidden="true"></canvas>
  <header class="topo">
    <a class="marca" href="#inicio" data-ir="0">${esc(E.nome)} <span>${esc(E.ramo)}</span></a>
    <nav aria-label="Seções">${MENU.map(([c, n]) => `<a href="#cena-${c}" data-ir="${c}">${n}</a>`).join('')}</nav>
    <button class="som" type="button" aria-pressed="true">Som ligado</button>
  </header>
  <main>
    <section class="cena cena-volta" id="cena-0" data-cena="0"><h1>${esc(T.volta.titulo)}</h1><p class="dica">${esc(T.volta.texto)}</p></section>
    <section class="cena cena-frente" id="cena-1" data-cena="1"><h2>${esc(T.frente.titulo)}</h2><p>${esc(T.frente.texto)}</p><button class="botao" type="button" data-ir="2">${esc(T.frente.botao)}</button></section>
    <section class="cena cena-areas" id="cena-2" data-cena="2"><h2>${esc(T.areas.fechada)}</h2><div class="pasta-lugar"></div></section>
    <section class="cena cena-escritorio" id="cena-3" data-cena="3"><div class="rolavel"><h2>${esc(T.escritorio.titulo)}</h2>
      <ol>${T.escritorio.passos.map((p) => `<li><h3>${esc(p.titulo)}</h3><p>${esc(p.texto)}</p></li>`).join('')}</ol>
      <p class="assina">${esc(E.responsavel)}<span>${esc(E.oab)}</span><span>${esc(E.endereco)}</span></p><button class="botao" type="button" data-ir="4">Contar meu caso</button></div></section>
    <section class="cena cena-contato" id="cena-4" data-cena="4"><form class="rolavel" novalidate><h2>${esc(T.contato.titulo)}</h2><p>${esc(T.contato.texto)}</p>
      <label>Seu nome<input name="nome" autocomplete="given-name" maxlength="60" /></label>
      <label>Assunto<select name="assunto"><option value="">Ainda não sei</option>${AREAS.map((a) => `<option value="${esc(a.titulo)}">${esc(a.titulo)}</option>`).join('')}</select></label>
      <label>O que aconteceu, em poucas palavras<textarea name="relato" rows="3" maxlength="500"></textarea></label>
      <p class="aviso">${esc(T.contato.aviso)}</p><button class="botao" type="submit">${esc(T.contato.botao)}</button>
      ${E.conceito ? '<p class="conceito">Projeto conceito: o escritório e os dados são ilustrativos.</p>' : ''}</form></section>
  </main>
  <p class="espera" role="status">Abrindo o escritório</p>
  <div class="trilho" aria-hidden="true"><i></i></div>
  <div class="abertura"><p class="placa">${esc(E.nome)}<span>${esc(E.ramo)}</span></p><button class="abrir" type="button" disabled>Preparando o salão</button><button class="sem-filme" type="button">Ver sem animação</button></div>
  <div class="batidas" aria-hidden="true"></div>`
}
