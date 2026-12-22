import { Provider } from 'react-redux';
import { createHashRouter, Outlet, RouterProvider, ScrollRestoration } from 'react-router';
import { isDare } from './api/garage';
import { CatalogPage } from './pages/CatalogPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { DarePage } from './pages/DarePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { OrderPage } from './pages/OrderPage';
import type { AppStore } from './store';

// O GitHub Pages só serve arquivos: /entrega não existe no servidor. Com hash (#/entrega), recarregar funciona.
const router = createHashRouter([
  {
    path: '/',
    element: <><Outlet /><ScrollRestoration /></>,
    children: [
      { index: true, element: isDare ? <DarePage /> : <CatalogPage /> },
      { path: 'entrega', element: <CheckoutPage /> },
      { path: 'pedido/:orderId', element: <OrderPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export function App({ store }: { store: AppStore }) {
  return <Provider store={store}><RouterProvider router={router} /></Provider>;
}
