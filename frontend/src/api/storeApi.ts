import { createApi, type BaseQueryFn } from '@reduxjs/toolkit/query/react';
import type { Order, OrderRequest, Product } from '../types';
import { ApiError, call, type GarageRequest } from './garage';

/** O que a tela precisa saber de uma falha. Estado 0: ninguém respondeu. */
export interface GarageError {
  status: number;
  message: string;
}

const garageQuery: BaseQueryFn<GarageRequest, unknown, GarageError> = async (request) => {
  try {
    return { data: await call(request) };
  } catch (failure) {
    return { error: failure instanceof ApiError ? { status: failure.status, message: failure.message } : { status: 0, message: '' } };
  }
};

export const storeApi = createApi({
  reducerPath: 'api',
  baseQuery: garageQuery,
  tagTypes: ['Product', 'Order'],
  endpoints: (build) => ({
    getProducts: build.query<Product[], void>({
      query: () => ({ path: '/products' }),
      providesTags: ['Product'],
    }),
    getOrder: build.query<Order, string>({
      query: (id) => ({ path: `/orders/${encodeURIComponent(id)}` }),
      providesTags: ['Order'],
    }),
    placeOrder: build.mutation<Order, { request: OrderRequest; idempotencyKey: string }>({
      query: ({ request, idempotencyKey }) => ({ path: '/orders', method: 'POST', body: request, idempotencyKey }),
      invalidatesTags: ['Order'],
    }),
    cancelOrder: build.mutation<Order, string>({
      query: (id) => ({ path: `/orders/${encodeURIComponent(id)}/cancel`, method: 'POST' }),
      invalidatesTags: ['Order'],
    }),
  }),
});

export const { useGetProductsQuery, useGetOrderQuery, usePlaceOrderMutation, useCancelOrderMutation } = storeApi;
