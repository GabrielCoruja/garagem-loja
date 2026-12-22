import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { vi } from 'vitest';
import * as garage from '../api/garage';
import { storeApi } from '../api/storeApi';
import { makeStore } from '../store';
import { fakeApi } from '../test/fakeApi';
import { DarePage } from './DarePage';

vi.mock('../api/garage', { spy: true });

async function open() {
  const api = fakeApi();
  vi.mocked(garage.call).mockImplementation(async (request) => api.answer(request));
  const store = makeStore();
  const user = userEvent.setup();
  const { container } = render(<Provider store={store}><DarePage /></Provider>);
  const buy = await screen.findByRole('button', { name: 'Comprar agora' });
  /** A Oficina respondeu a cada pedido, na ordem. */
  const reply = (...answers: Array<'CONFIRMED' | 'REJECTED'>) => act(async () => {
    answers.forEach((status, i) => Object.assign(api.orders[i], { status }));
    api.products.find(({ sku }) => sku === 'MOT-120')!.available = 0;
    store.dispatch(storeApi.util.invalidateTags(['Order', 'Product']));
  });
  return { api, user, buy, reply, container };
}

describe('desafio da Loja', () => {
  it('cada clique é um pedido novo, com a própria chave', async () => {
    const { api, user, buy } = await open();
    await user.click(buy);
    await user.click(buy);
    await user.click(buy);
    expect(await screen.findAllByText('esperando a Oficina')).toHaveLength(3);
    expect(api.orders.map(({ items }) => items.map(({ sku, quantity }) => [sku, quantity]))).toEqual(Array(3).fill([['MOT-120', 1]]));
    expect(new Set(api.keys).size).toBe(3);
  });

  it('um leva o motor, que entra no carro, e os outros são recusados', async () => {
    const { user, buy, reply, container } = await open();
    const engine = () => container.querySelectorAll('[data-slot^="MOT-120:"][data-on]').length;
    await user.click(buy);
    await user.click(buy);
    expect(engine()).toBe(0);
    await reply('CONFIRMED', 'REJECTED');
    expect(await screen.findByText('levou o motor')).toBeInTheDocument();
    expect(screen.getByText('recusado, acabou')).toBeInTheDocument();
    expect(engine()).toBe(1);
  });

  it('com a gaveta vazia o botão continua funcionando: o desafio é tentar', async () => {
    const { user, buy, reply } = await open();
    await user.click(buy);
    await reply('CONFIRMED');
    expect(await screen.findByText('Acabou na Oficina')).toBeInTheDocument();
    expect(buy).toBeEnabled();
  });

  it('não mistura o desafio com a loja de sempre: nada fica guardado no navegador', async () => {
    localStorage.setItem('garagem-loja:carrinho', JSON.stringify({ items: [{ sku: 'KEY-OWL', quantity: 2 }], couponCode: null }));
    const store = makeStore({ persist: false });
    expect(store.getState().cart.items).toEqual([]);
  });
});
