import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { isDare, listen } from './api/garage';
import { storeApi } from './api/storeApi';
import { App } from './App';
import { makeStore } from './store';
import './styles.css';

const store = makeStore({ persist: !isDare });

// O servidor só avisa que algo mudou. Várias mudanças seguidas viram uma busca só.
let timer: ReturnType<typeof setTimeout> | undefined;
listen(() => {
  clearTimeout(timer);
  timer = setTimeout(() => store.dispatch(storeApi.util.invalidateTags(['Product', 'Order'])), 60);
});

createRoot(document.getElementById('root')!).render(<StrictMode><App store={store} /></StrictMode>);
