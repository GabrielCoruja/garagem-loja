import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { storeApi } from '../api/storeApi';
import { findCoupon } from '../lib/pricing';
import type { CartItem } from '../types';
import cart, { initialCartState, MAX_PER_ITEM, type CartState } from './cartSlice';
import filters from './filtersSlice';
import orders from './ordersSlice';

const rootReducer = combineReducers({ cart, filters, orders, [storeApi.reducerPath]: storeApi.reducer });
export type RootState = ReturnType<typeof rootReducer>;

const CART_KEY = 'garagem-loja:carrinho';
const ORDERS_KEY = 'garagem-loja:pedidos';

const read = (key: string): unknown => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
};

const save = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Sem localStorage, como na navegação privada: só não é lembrado.
  }
};

const isItem = (item: Partial<CartItem> | null): item is CartItem =>
  typeof item?.sku === 'string' && Number.isInteger(item.quantity) && item.quantity! > 0 && item.quantity! <= MAX_PER_ITEM;

/** Lê o carrinho salvo e descarta o que não faz sentido. Peça que saiu do catálogo some na seleção. */
export function loadCart(): CartState {
  const saved = read(CART_KEY) as Partial<CartState> | null;
  if (!saved || !Array.isArray(saved.items)) return initialCartState;
  const coupon = typeof saved.couponCode === 'string' ? findCoupon(saved.couponCode) : undefined;
  return { items: saved.items.filter(isItem).map(({ sku, quantity }) => ({ sku, quantity })), couponCode: coupon?.code ?? null };
}

const loadOrders = () => {
  const saved = read(ORDERS_KEY);
  return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : [];
};

/** persist: lembra o carrinho e os pedidos neste navegador. No desafio do portfólio, começa vazio e não guarda nada. */
export const makeStore = ({ persist = true } = {}) => {
  const store = configureStore({
    reducer: rootReducer,
    middleware: (defaults) => defaults().concat(storeApi.middleware),
    preloadedState: persist ? { cart: loadCart(), orders: loadOrders() } : {},
  });
  if (!persist) return store;
  let last = store.getState();
  store.subscribe(() => {
    const now = store.getState();
    if (now.cart !== last.cart) save(CART_KEY, now.cart);
    if (now.orders !== last.orders) save(ORDERS_KEY, now.orders);
    last = now;
  });
  return store;
};

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
