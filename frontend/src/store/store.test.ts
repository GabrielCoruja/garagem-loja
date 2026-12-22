import { vi } from 'vitest';
import * as garage from '../api/garage';
import { storeApi } from '../api/storeApi';
import { fakeApi, PRODUCTS } from '../test/fakeApi';
import { applyCoupon, clearCart, fillCart, setQuantity } from './cartSlice';
import { setCategory, setSearch, setSort } from './filtersSlice';
import { loadCart, makeStore } from './index';
import { rememberOrder } from './ordersSlice';
import { selectCartCount, selectCartLines, selectCouponPending, selectTotals, selectVisibleProducts } from './selectors';

vi.mock('../api/garage', { spy: true });

const [battery, , pads, , key] = PRODUCTS;

/** Loja com o catálogo já carregado. */
async function openStore() {
  vi.mocked(garage.call).mockImplementation(async (request) => fakeApi().answer(request));
  const store = makeStore();
  await store.dispatch(storeApi.endpoints.getProducts.initiate());
  return store;
}

describe('carrinho', () => {
  it('soma as peças e calcula o total', async () => {
    const store = await openStore();
    store.dispatch(setQuantity({ sku: pads.sku, quantity: 2 }));
    store.dispatch(setQuantity({ sku: key.sku, quantity: 1 }));
    expect(selectCartCount(store.getState())).toBe(3);
    expect(selectTotals(store.getState())).toEqual({ subtotal: 46_970, discount: 0, shipping: 0, total: 46_970 });
  });

  it('zero tira a peça, e o limite por pedido é 99', async () => {
    const store = await openStore();
    store.dispatch(setQuantity({ sku: key.sku, quantity: 500 }));
    expect(store.getState().cart.items).toEqual([{ sku: key.sku, quantity: 99 }]);
    store.dispatch(setQuantity({ sku: key.sku, quantity: 0 }));
    expect(store.getState().cart.items).toEqual([]);
  });

  it('troca o carrinho pelo que a Oficina disse que tem', async () => {
    const store = await openStore();
    store.dispatch(fillCart([{ sku: battery.sku, quantity: 0 }, { sku: pads.sku, quantity: 1 }]));
    expect(selectCartLines(store.getState()).map(({ product, quantity }) => [product.sku, quantity])).toEqual([[pads.sku, 1]]);
  });

  it('ignora cupom que não existe e avisa quando falta valor', async () => {
    const store = await openStore();
    store.dispatch(setQuantity({ sku: key.sku, quantity: 1 }));
    store.dispatch(applyCoupon('NADA'));
    expect(store.getState().cart.couponCode).toBeNull();
    store.dispatch(applyCoupon(' bemvindo20 '));
    expect(selectCouponPending(store.getState())).toBe(true);
    store.dispatch(clearCart());
    expect(store.getState().cart).toEqual({ items: [], couponCode: null });
  });

  it('peça que saiu do catálogo não entra na conta', async () => {
    const store = await openStore();
    store.dispatch(setQuantity({ sku: 'SUMIU', quantity: 3 }));
    expect(selectCartCount(store.getState())).toBe(0);
  });
});

describe('o que o navegador guarda', () => {
  it('lembra do carrinho e dos últimos seis pedidos', async () => {
    const store = await openStore();
    store.dispatch(setQuantity({ sku: key.sku, quantity: 1 }));
    store.dispatch(applyCoupon('coruja10'));
    ['1', '2', '3', '4', '5', '6', '7', '3'].forEach((id) => store.dispatch(rememberOrder(id)));
    const again = makeStore().getState();
    expect(again.cart).toEqual({ items: [{ sku: key.sku, quantity: 1 }], couponCode: 'CORUJA10' });
    expect(again.orders).toEqual(['3', '7', '6', '5', '4', '2']);
  });

  it('descarta dados estragados', () => {
    localStorage.setItem('garagem-loja:carrinho', JSON.stringify({ items: [{ sku: 5, quantity: 1 }, null, { sku: 'KEY-OWL', quantity: -1 }, { sku: 'BRK-PAD', quantity: 2, price: 1 }], couponCode: 'X' }));
    expect(loadCart()).toEqual({ items: [{ sku: 'BRK-PAD', quantity: 2 }], couponCode: null });
    localStorage.setItem('garagem-loja:carrinho', '{json quebrado');
    expect(loadCart()).toEqual({ items: [], couponCode: null });
  });
});

describe('prateleira', () => {
  it('filtra por grupo e busca sem ligar para acento e maiúscula', async () => {
    const store = await openStore();
    store.dispatch(setCategory('freios'));
    expect(selectVisibleProducts(store.getState()).map(({ sku }) => sku)).toEqual(['BRK-PAD', 'BRK-DSC']);
    store.dispatch(setCategory('all'));
    store.dispatch(setSearch('ELETRICO'));
    expect(selectVisibleProducts(store.getState()).map(({ sku }) => sku)).toEqual(['MOT-120']);
  });

  it.each([['price-asc', 'KEY-OWL'], ['price-desc', 'MOT-120'], ['name', 'KEY-OWL'], ['rating', 'KEY-OWL']] as const)('ordena por %s', async (sort, first) => {
    const store = await openStore();
    store.dispatch(setSort(sort));
    expect(selectVisibleProducts(store.getState())[0].sku).toBe(first);
  });
});
