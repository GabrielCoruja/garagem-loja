import type { GarageError } from '../api/storeApi';
import type { Category, Order } from '../types';

export const CATEGORIES: Record<Category, string> = {
  eletrica: 'Elétrica', freios: 'Freios', revisao: 'Revisão', rodagem: 'Rodagem', acessorios: 'Acessórios',
};

export const countParts = (count: number) => (count === 1 ? '1 peça' : `${count} peças`);
export const firstName = (fullname: string) => fullname.trim().split(' ')[0];

export function stockText(available: number): string {
  if (available === 0) return 'Acabou na Oficina';
  return available === 1 ? 'Só 1 na Oficina' : `${available} na Oficina`;
}

const clock = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
export const timeOf = (iso: string) => clock.format(new Date(iso));

/** O que aconteceu com o pedido, em uma frase curta e uma explicação. */
export function describeOrder(order: Order): { title: string; text: string } {
  switch (order.status) {
    case 'PENDING':
      return { title: 'Esperando a Oficina', text: 'A Loja já aceitou o pedido e mandou a lista de peças. Quem diz se tem tudo é a Oficina, dona do estoque.' };
    case 'CONFIRMED':
      return { title: 'Peças separadas', text: 'A Oficina tirou tudo das gavetas e reservou para você.' };
    case 'REJECTED':
      return { title: 'Faltou peça', text: 'A Oficina não tinha tudo. Nada foi reservado nem cobrado.' };
    default:
      return order.cancelReason === 'timeout'
        ? { title: 'Pedido cancelado', text: 'A Oficina não respondeu em dez minutos. A Loja desistiu sozinha e avisou.' }
        : { title: 'Pedido cancelado', text: 'Você desistiu. Se as peças já estavam separadas, elas voltam para a gaveta.' };
  }
}

/** Frase para quem usa a loja, a partir da falha. */
export function explain(error: unknown): string {
  const { status = 0, message = '' } = (error ?? {}) as Partial<GarageError>;
  if (status === 503) return 'A Loja está desligada na central da coruja. Ligue por lá e tente de novo.';
  if (status >= 400 && status < 500 && message) return `${message}.`;
  return 'A Loja não respondeu. Espere um pouco e tente de novo.';
}
