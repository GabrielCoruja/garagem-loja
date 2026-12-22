import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import * as garage from './api/garage';
import { storeApi } from './api/storeApi';
import { App } from './App';
import { FULL_KIT } from './car/kit';
import { makeStore } from './store';
import { fillCart } from './store/cartSlice';
import { fakeApi } from './test/fakeApi';
import type { Order } from './types';

vi.mock('./api/garage', { spy: true });

async function open() {
  const api = fakeApi();
  vi.mocked(garage.call).mockImplementation(async (request) => api.answer(request));
  const store = makeStore();
  const user = userEvent.setup();
  const { container } = render(<App store={store} />);
  await screen.findByRole('heading', { name: 'Chaveiro da coruja' });
  /** A Oficina respondeu, e o servidor avisou a tela. */
  const reply = (change: Partial<Order>) => act(async () => {
    Object.assign(api.orders.at(-1)!, change);
    store.dispatch(storeApi.util.invalidateTags(['Order']));
  });
  return { api, store, user, container, reply };
}

const add = (name: string) => screen.getByRole('button', { name: `Pôr no carrinho: ${name}` });
const inTheCar = (container: HTMLElement, sku: string) => container.querySelectorAll(`[data-slot^="${sku}:"][data-on]`).length;

describe('Loja', () => {
  it('a peça posta no carrinho entra no carro, e o estoque limita', async () => {
    const { user, container } = await open();
    expect(screen.getByRole('heading', { name: 'O carro está nos cavaletes' })).toBeInTheDocument();
    expect(inTheCar(container, 'MOT-120')).toBe(0);

    await user.click(add('Motor elétrico 120 cv'));
    expect(inTheCar(container, 'MOT-120')).toBe(1);
    expect(screen.getAllByRole('button', { name: 'Pôr mais um: Motor elétrico 120 cv' })[0]).toBeDisabled();
    expect(add('Disco de freio ventilado')).toBeDisabled();
    expect(within(screen.getByTestId('total')).getByText('R$ 12.900,00')).toBeInTheDocument();
  });

  it('monta tudo de uma vez até onde o estoque deixa, e a carroceria só desce com o carro completo', async () => {
    const { user, store, container } = await open();
    await user.click(screen.getByRole('button', { name: 'Montar o carro inteiro' }));
    expect(inTheCar(container, 'BAT-MOD')).toBe(4);
    expect(inTheCar(container, 'BRK-DSC')).toBe(0);
    expect(container.querySelector('.build')).not.toHaveAttribute('data-closed');

    act(() => { store.dispatch(fillCart(Object.entries(FULL_KIT).map(([sku, quantity]) => ({ sku, quantity })))); });
    expect(container.querySelector('.build')).toHaveAttribute('data-closed');
    await user.click(screen.getByRole('button', { name: 'Desmontar tudo' }));
    expect(inTheCar(container, 'BAT-MOD')).toBe(0);
  });

  it('filtra, busca e mostra tudo de novo', async () => {
    const { user } = await open();
    await user.click(screen.getByRole('radio', { name: 'Freios' }));
    expect(screen.getAllByRole('listitem').filter((item) => item.dataset.product)).toHaveLength(2);
    await user.type(screen.getByRole('searchbox', { name: 'Buscar peças' }), 'xyz');
    expect(screen.getByText('Nenhuma peça com esse nome neste grupo.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mostrar tudo' }));
    expect(screen.getByRole('heading', { name: 'Chaveiro da coruja' })).toBeInTheDocument();
  });

  it('confere a entrega, manda o pedido e acompanha a resposta da Oficina', async () => {
    const { api, user, reply } = await open();
    await user.click(add('Jogo de pastilhas'));
    await user.click(screen.getByRole('link', { name: 'Fechar pedido' }));

    const confirm = screen.getByRole('button', { name: 'Confirmar pedido de R$ 219,90' });
    await user.click(confirm);
    expect(screen.getByText('Informe seu nome completo')).toBeInTheDocument();
    expect(screen.getByLabelText('Nome completo')).toHaveFocus();
    expect(api.orders).toHaveLength(0);

    await user.type(screen.getByLabelText('CEP'), '30130000');
    expect(screen.getByLabelText('CEP')).toHaveValue('30130-000');
    await user.click(screen.getByRole('button', { name: 'Preencher com um exemplo' }));
    await user.click(screen.getByRole('radio', { name: 'Boleto' }));
    await user.click(confirm);

    expect(await screen.findByRole('heading', { name: 'Esperando a Oficina' })).toBeInTheDocument();
    expect(api.orders[0].customer.payment).toBe('boleto');
    await reply({ status: 'CONFIRMED' });
    expect(await screen.findByRole('heading', { name: 'Peças separadas' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cancelar o pedido' }));
    expect(await screen.findByRole('heading', { name: 'Pedido cancelado' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancelar o pedido' })).not.toBeInTheDocument();
  });

  it('tentar de novo depois de uma queda usa a mesma chave', async () => {
    const { api, user } = await open();
    await user.click(add('Chaveiro da coruja'));
    await user.click(screen.getByRole('link', { name: 'Fechar pedido' }));
    await user.click(screen.getByRole('button', { name: 'Preencher com um exemplo' }));

    const keys: Array<string | undefined> = [];
    vi.mocked(garage.call).mockImplementationOnce(async ({ idempotencyKey }) => { keys.push(idempotencyKey); throw new Error('sem rede'); });
    await user.click(screen.getByRole('button', { name: /Confirmar pedido/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('A Loja não respondeu');

    await user.click(screen.getByRole('button', { name: /Confirmar pedido/ }));
    await screen.findByRole('heading', { name: 'Esperando a Oficina' });
    expect(keys[0]).toBeTruthy();
    expect(api.keys).toEqual(keys);
  });

  it('pedido recusado diz o que faltou e leva de volta com o que tem', async () => {
    const { user, store, reply } = await open();
    await user.click(screen.getByRole('button', { name: 'Pedir 9 motores' }));
    await screen.findByRole('heading', { name: 'Esperando a Oficina' });
    await reply({ status: 'REJECTED', missing: [{ sku: 'MOT-120', name: 'Motor elétrico 120 cv', requested: 9, available: 1 }] });
    expect(await screen.findByText(/você pediu 9 e só tem 1/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Levar o que tem' }));
    await waitFor(() => expect(store.getState().cart.items).toEqual([{ sku: 'MOT-120', quantity: 1 }]));
    expect(await screen.findByRole('link', { name: /GC-00001/ })).toHaveTextContent('Faltou peça');
  });
});
