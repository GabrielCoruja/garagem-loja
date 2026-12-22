import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

const KEEP = 6;

/** Números dos pedidos feitos neste navegador, do mais novo ao mais antigo. O resto vem da API. */
const ordersSlice = createSlice({
  name: 'orders',
  initialState: [] as string[],
  reducers: {
    rememberOrder: (state, { payload }: PayloadAction<string>) => [payload, ...state.filter((id) => id !== payload)].slice(0, KEEP),
    forgetOrder: (state, { payload }: PayloadAction<string>) => state.filter((id) => id !== payload),
  },
});

export const { rememberOrder, forgetOrder } = ordersSlice.actions;
export default ordersSlice.reducer;
