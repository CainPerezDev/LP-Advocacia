export interface Pedido { nome: string; assunto: string; relato: string }
export function mensagem({ nome, assunto, relato }: Pedido) {
  const n = nome.trim(), r = relato.trim()
  return [`Olá!${n ? ` Meu nome é ${n}.` : ''} Vim pelo site.`, assunto && `Assunto: ${assunto}.`, r && `O que aconteceu: ${r}`].filter(Boolean).join('\n')
}
export const linkWhatsapp = (numero: string | null, texto: string) => `https://wa.me/${(numero ?? '').replace(/\D/g, '')}?text=${encodeURIComponent(texto)}`
