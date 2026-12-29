# LP Advocacia (Átrio, nome provisório)

Página em forma de filme: a cortina abre, a pessoa dá a volta na estátua da Justiça, atravessa as portas e chega ao escritório.

## Abrir no computador

```
npm install
npm run dev
```

`npm test` roda os testes. `npm run build` gera a versão para publicar na pasta `dist`.

No ar: <https://cainperezdev.github.io/LP-Advocacia/>. Depois de mudar algo, `npm run publicar` testa, monta e atualiza esse endereço. Enviar só o código (`git push`) não muda o site.

## Onde mexer

| Quero mudar | Arquivo |
|---|---|
| Nome, WhatsApp, OAB, endereço, textos e áreas | `src/config/escritorio.ts` |
| Capa da pasta: foto, cargo e ficha de quem atende | `PROFISSIONAL` em `src/config/escritorio.ts` |
| Couro, letras douradas e orelha da capa | `.couro`, `.cartao` e `.orelha` em `src/ui/estilos.css` |
| Título da aba e descrição do Google | `index.html` |
| Caminho da câmera e ritmo das cenas | `CHAVES` em `src/domain/roteiro.ts` |
| Tempo da cortina | `3.4` (segundos) em `src/main.ts` |
| Cor e pregas da cortina | `src/three/cortina.ts` |
| Força e cor das luzes, onda do martelo na cena | `src/three/Palco.ts` |
| Círculo translúcido do clique | `.batidas` em `src/ui/estilos.css` |
| Som do martelo, da cortina e do papel | `src/ui/som.ts` |
| Salão, colunas, portas, feixe de luz e poeira | `src/three/salao.ts` |
| Onde fica cada coisa no escritório, janelas, sol | `src/three/gabinete.ts` * |
| Desenho da mesa, estantes, luminária, cortinas | `src/three/moveis.ts` * |
| Madeira, piso, parede, couro, tapete | `src/three/materiais.ts` |
| Maciez da sombra | `src/three/sombra.ts` |
| Pasta: páginas e marcadores | `src/ui/pasta.ts` |
| Cores e letras da página | `src/ui/estilos.css` |
| Corpo, rosto e roupas da estátua | `ferramentas/forma.mjs`, depois `npm run esculpir` |

`node ferramentas/prova.mjs prova.png` desenha a estátua sem abrir o site (acrescente `rosto`, `maos` ou `busto` para ver de perto).

\* Depois de mexer nesses, refaça a luz (abaixo).

## Trocar a foto

Salve a foto em `public/fotos/` (em pé, proporção 4 x 5, uns 600 x 750) e mude o nome em `PROFISSIONAL.foto`. A pessoa que está lá não existe: foi gerada por computador.

## Refazer a luz do escritório

A luz que rebate nas paredes e nos móveis é calculada uma vez e guardada em `public/escritorio/luz.bin`. Se você mover, criar ou tirar um móvel, ela fica errada (ou o site cai numa luz lisa e avisa no console). Para refazer:

1. `npm run dev` e abra `http://localhost:5173/#cena-2` (ou a porta que aparecer);
2. no console do navegador (F12), rode `await filme.assar(128)`;
3. espere cerca de um minuto e meio, até aparecer o total de pontos, e recarregue a página.

Trocar só cor ou textura não exige isso.

## De onde vieram os materiais

Modelos, texturas e luz ambiente: [Poly Haven](https://polyhaven.com), licença CC0 (uso comercial livre, sem crédito obrigatório). `node ferramentas/baixar.mjs` baixa os originais para `acervo/` e `node ferramentas/compactar.mjs` gera as versões leves em `public/escritorio/`. A pasta `acervo/` não vai para o site.

## Links diretos para anúncios

`#cena-2` abre nas pastas, `#cena-3` no escritório e `#cena-4` no contato, sem passar pela cortina.

## Antes de publicar

- [ ] Trocar nome, WhatsApp, responsável, OAB, endereço, foto e ficha da capa
- [ ] Mudar `conceito` para `false`
- [ ] Pedir ao advogado que confira os textos com as regras de publicidade da OAB (Provimento 205/2021)
- [ ] Testar num celular de verdade
