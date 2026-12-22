import { ApiError, type GarageRequest } from '../api/garage';
import type { Order, OrderRequest, Product } from '../types';

export const PRODUCTS: Product[] = [
  { sku: 'BAT-MOD', name: 'Módulo de bateria 5 kWh', description: 'Células de ferro e fosfato.', priceCents: 489_000, category: 'eletrica', rating: 4.9, available: 4 },
  { sku: 'MOT-120', name: 'Motor elétrico 120 cv', description: 'Encaixa no câmbio original.', priceCents: 1_290_000, category: 'eletrica', rating: 4.8, available: 1 },
  { sku: 'BRK-PAD', name: 'Jogo de pastilhas', description: 'Pouco pó e silêncio na frenagem.', priceCents: 21_990, category: 'freios', rating: 4.6, available: 6 },
  { sku: 'BRK-DSC', name: 'Disco de freio ventilado', description: 'Furado e ranhurado.', priceCents: 38_900, category: 'freios', rating: 4.7, available: 0 },
  { sku: 'KEY-OWL', name: 'Chaveiro da coruja', description: 'Brilha no escuro.', priceCents: 2_990, category: 'acessorios', rating: 5, available: 40 },
];

/** Uma Loja de mentira, com o mínimo das regras. Guarda os pedidos e as chaves que recebeu. */
export function fakeApi() {
  const products = structuredClone(PRODUCTS);
  const orders: Order[] = [];
  const keys: Array<string | undefined> = [];

  const answer = ({ path, method = 'GET', body, idempotencyKey }: GarageRequest): unknown => {
    if (path === '/products') return structuredClone(products);
    if (path === '/orders' && method === 'POST') {
      keys.push(idempotencyKey);
      const { items, couponCode, customer } = body as OrderRequest;
      const lines = items.map(({ sku, quantity }) => {
        const { name, priceCents } = products.find((product) => product.sku === sku)!;
        return { sku, name, quantity, unitPriceCents: priceCents };
      });
      const subtotal = lines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0);
      const now = new Date().toISOString();
      orders.push({
        id: `pedido-${orders.length + 1}`, code: `GC-0000${orders.length + 1}`, status: 'PENDING', cancelReason: null, createdAt: now, updatedAt: now,
        couponCode, customer, items: lines, missing: [], subtotalCents: subtotal, discountCents: 0, shippingCents: 1_990, totalCents: subtotal + 1_990,
      });
      return structuredClone(orders.at(-1));
    }
    const [, id, action] = /^\/orders\/([^/]+)(\/cancel)?$/.exec(path) ?? [];
    const order = orders.find((item) => item.id === id);
    if (!order) throw new ApiError(404, 'Pedido não encontrado');
    if (action) Object.assign(order, { status: 'CANCELLED', cancelReason: 'customer' });
    return structuredClone(order);
  };

  return { products, orders, keys, answer };
}
