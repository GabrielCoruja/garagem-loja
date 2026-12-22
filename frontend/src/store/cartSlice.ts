import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { findCoupon } from '../lib/pricing';
import type { CartItem } from '../types';

export interface CartState {
  items: CartItem[];
  couponCode: string | null;
}

export const MAX_PER_ITEM = 99;
export const initialCartState: CartState = { items: [], couponCode: null };

const cartSlice = createSlice({
  name: 'cart',
  initialState: initialCartState,
  reducers: {
    /** Zero tira a peça do carrinho. Quem chama respeita o estoque: aqui vale só o limite do pedido. */
    setQuantity(state, { payload }: PayloadAction<CartItem>) {
      const quantity = Math.min(Math.max(Math.trunc(payload.quantity), 0), MAX_PER_ITEM);
      const item = state.items.find(({ sku }) => sku === payload.sku);
      if (quantity === 0) state.items = state.items.filter(({ sku }) => sku !== payload.sku);
      else if (item) item.quantity = quantity;
      else state.items.push({ sku: payload.sku, quantity });
    },
    fillCart(state, { payload }: PayloadAction<CartItem[]>) {
      state.items = payload.filter(({ quantity }) => quantity > 0);
    },
    clearCart: () => initialCartState,
    /** Só guarda cupom que existe. O valor mínimo é conferido na conta. */
    applyCoupon(state, { payload }: PayloadAction<string>) {
      state.couponCode = findCoupon(payload)?.code ?? state.couponCode;
    },
    removeCoupon(state) {
      state.couponCode = null;
    },
  },
});

export const { setQuantity, fillCart, clearCart, applyCoupon, removeCoupon } = cartSlice.actions;
export default cartSlice.reducer;
