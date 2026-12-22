import { createSelector } from '@reduxjs/toolkit';
import { storeApi } from '../api/storeApi';
import { calculateTotals, findCoupon, isCouponEligible } from '../lib/pricing';
import type { Product } from '../types';
import type { RootState } from './index';

const NOTHING: Product[] = [];
const selectProductsRequest = storeApi.endpoints.getProducts.select();

export const selectProducts = (state: RootState) => selectProductsRequest(state).data ?? NOTHING;
export const selectCartItems = (state: RootState) => state.cart.items;
export const selectCouponCode = (state: RootState) => state.cart.couponCode;
export const selectFilters = (state: RootState) => state.filters;

/** Quantidade de cada peça no carrinho. */
export const selectQuantities = createSelector([selectCartItems], (items) =>
  Object.fromEntries(items.map(({ sku, quantity }) => [sku, quantity])) as Record<string, number>);

/** Itens do carrinho com os dados da peça. Quem saiu do catálogo fica de fora. */
export const selectCartLines = createSelector([selectCartItems, selectProducts], (items, products) =>
  items.flatMap((item) => {
    const product = products.find(({ sku }) => sku === item.sku);
    return product ? [{ product, quantity: item.quantity, lineTotal: product.priceCents * item.quantity }] : [];
  }));

export const selectCartCount = createSelector([selectCartLines], (lines) => lines.reduce((sum, { quantity }) => sum + quantity, 0));

export const selectCoupon = createSelector([selectCouponCode], (code) => (code ? findCoupon(code) : undefined));

/** Prévia da conta. O valor que vale é o que a API calcula ao receber o pedido. */
export const selectTotals = createSelector([selectCartLines, selectCoupon], (lines, coupon) =>
  calculateTotals(lines.reduce((sum, { lineTotal }) => sum + lineTotal, 0), coupon));

/** O cupom existe, mas o carrinho ainda não chegou ao valor mínimo dele. */
export const selectCouponPending = createSelector([selectCoupon, selectTotals], (coupon, totals) =>
  Boolean(coupon && !isCouponEligible(coupon, totals.subtotal)));

/** Entre estes pedidos, o que a Oficina confirmou. */
export const selectConfirmed = (state: RootState, ids: string[]) =>
  ids.map((id) => storeApi.endpoints.getOrder.select(id)(state).data).find((order) => order?.status === 'CONFIRMED');

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR');

export const selectVisibleProducts = createSelector([selectProducts, selectFilters], (products, { search, category, sort }) => {
  const term = plain(search.trim());
  const found = products.filter((product) =>
    (category === 'all' || product.category === category)
    && (!term || plain(`${product.name} ${product.description}`).includes(term)));
  if (sort === 'price-asc') found.sort((a, b) => a.priceCents - b.priceCents);
  if (sort === 'price-desc') found.sort((a, b) => b.priceCents - a.priceCents);
  if (sort === 'name') found.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  if (sort === 'rating') found.sort((a, b) => b.rating - a.rating);
  return found;
});
