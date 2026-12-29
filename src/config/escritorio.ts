/* =====================================================================
   DADOS DO ESCRITÓRIO
   Tudo que o cliente lê na página está aqui. Mude, salve, recarregue.
   ===================================================================== */
export interface Area { id: string; marcador: string; titulo: string; resumo: string; quando: string[]; trazer: string[]; cor: string }

export const ESCRITORIO = {
  // Nome provisório (projeto conceito). Troque também o <title> em index.html
  nome: 'Átrio',
  ramo: 'Advocacia',
  // Só números: 55 + DDD + número. Com null, o WhatsApp abre e a pessoa escolhe o contato
  whatsapp: null as string | null,
  // Obrigatório na publicidade da advocacia: nome e número de inscrição na OAB
  responsavel: 'Dra. Helena Duarte',
  oab: 'OAB/UF 000.000',
  endereco: 'Rua, número, cidade',
  conceito: true,
}

/* ---------------------------------------------------------------------
   CAPA DA PASTA: foto e ficha de quem atende.
   Tudo aqui é FICTÍCIO e a foto foi gerada por computador. Para trocar:
   1. salve a foto real em public/fotos/ (em pé, 4 x 5, uns 600 x 750);
   2. mude o nome do arquivo em `foto` e as linhas de `ficha`.
   Nome e OAB vêm de ESCRITORIO, logo acima.
   --------------------------------------------------------------------- */
export const PROFISSIONAL = {
  foto: 'fotos/responsavel.webp',
  cargo: 'Advogada responsável',
  // Pode tirar, acrescentar ou mudar a ordem. Até 4 linhas cabem bem na capa
  ficha: [
    ['Formação', 'Direito, Universidade Exemplo'],
    ['Advoga desde', '2008'],
    ['Atendimento', 'Presencial e por vídeo'],
    ['Horário', 'Segunda a sexta, das 9h às 18h'],
  ] as [string, string][],
  // Palavra que aparece debaixo da orelha dobrada
  abrir: 'Abrir',
}

export const TEXTOS = {
  convite: 'Abrir a cortina',
  volta: { titulo: 'Toda história tem mais de um lado.', texto: 'Arraste ou role para dar a volta.' },
  frente: { titulo: 'A Justiça é cega. O seu advogado, não.', texto: 'Antes de falar em lei, a gente olha para você e para o que aconteceu.', botao: 'Entrar no escritório' },
  areas: { titulo: 'Qual destes assuntos é o seu?', fechada: 'Quem vai cuidar do seu caso' },
  escritorio: {
    titulo: 'Como é a primeira conversa',
    passos: [
      { titulo: 'Você conta', texto: 'Do seu jeito, sem precisar saber o nome da lei.' },
      { titulo: 'Nós analisamos', texto: 'Lemos os documentos e explicamos os caminhos, os prazos e os riscos.' },
      { titulo: 'Você decide', texto: 'Os honorários ficam combinados por escrito antes de qualquer passo.' },
    ],
  },
  contato: { titulo: 'Conte o que aconteceu', texto: 'Sua mensagem abre pronta no WhatsApp. Você revisa antes de enviar.', aviso: 'Não mande documentos nem dados pessoais por aqui.', botao: 'Abrir no WhatsApp' },
}

export const AREAS: Area[] = [
  { id: 'familia', marcador: 'Família', cor: '#7c1f2b', titulo: 'Família e herança', resumo: 'Decisões difíceis, tratadas com discrição e respeito por todos os lados.',
    quando: ['Você quer se separar ou formalizar uma união', 'Precisa definir guarda, visitas ou pensão', 'Alguém faleceu e deixou bens a dividir'], trazer: ['Certidões de casamento e nascimento', 'Lista de bens e dívidas', 'Comprovantes de renda e de gastos'] },
  { id: 'trabalho', marcador: 'Trabalho', cor: '#2c4a3b', titulo: 'Direito do trabalho', resumo: 'Para entender o que foi pago, o que faltou e o que a lei prevê.',
    quando: ['Você saiu da empresa e tem dúvida sobre as verbas', 'Trabalhou sem registro ou fez horas extras', 'Sofreu acidente ou assédio no trabalho'], trazer: ['Carteira de trabalho', 'Contracheques e extrato do FGTS', 'Mensagens e nomes de testemunhas'] },
  { id: 'inss', marcador: 'INSS', cor: '#2b4664', titulo: 'INSS e aposentadoria', resumo: 'Do planejamento da aposentadoria à revisão de um pedido negado.',
    quando: ['Seu benefício foi negado ou cortado', 'Quer saber quando pode se aposentar', 'Está sem condições de trabalhar por doença'], trazer: ['Extrato do CNIS, no Meu INSS', 'Carta de decisão do INSS', 'Laudos e exames médicos'] },
  { id: 'consumidor', marcador: 'Consumidor', cor: '#8a5a1c', titulo: 'Direito do consumidor', resumo: 'Quando a empresa não resolve e o problema continua com você.',
    quando: ['Seu nome foi negativado por engano', 'Há cobrança ou empréstimo que você não reconhece', 'O plano de saúde negou um atendimento'], trazer: ['Notas, contratos e faturas', 'Protocolos de atendimento', 'Capturas de tela das conversas'] },
  { id: 'imoveis', marcador: 'Imóveis', cor: '#5a4030', titulo: 'Direito imobiliário', resumo: 'Segurança para comprar, vender, alugar ou regularizar.',
    quando: ['Vai assinar um contrato de compra ou aluguel', 'O imóvel está sem escritura ou registro', 'Há atraso na obra ou briga no condomínio'], trazer: ['Contrato ou proposta', 'Matrícula atualizada do imóvel', 'Comprovantes de pagamento'] },
  { id: 'empresas', marcador: 'Empresas', cor: '#3c3650', titulo: 'Direito empresarial', resumo: 'Contratos claros e apoio para o dia a dia do seu negócio.',
    quando: ['Vai abrir empresa ou receber um sócio', 'Precisa criar ou revisar contratos', 'Tem valores a receber de clientes'], trazer: ['Contrato social', 'Contratos em vigor', 'Resumo do problema com datas'] },
]
