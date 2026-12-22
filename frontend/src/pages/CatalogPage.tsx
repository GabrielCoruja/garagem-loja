import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useGetProductsQuery, usePlaceOrderMutation } from '../api/storeApi';
import { FULL_KIT, isComplete } from '../car/kit';
import { useFlights } from '../car/useFlights';
import { CartContents } from '../cart/CartContents';
import { Showcase } from '../cart/Showcase';
import { countParts, explain } from '../lib/text';
import { Filters } from '../shelf/Filters';
import { ShelfItem } from '../shelf/ShelfItem';
import { useAppDispatch, useAppSelector } from '../store';
import { clearCart, setQuantity } from '../store/cartSlice';
import { resetFilters } from '../store/filtersSlice';
import { rememberOrder } from '../store/ordersSlice';
import { selectCartCount, selectProducts, selectQuantities, selectTotals, selectVisibleProducts } from '../store/selectors';
import { SAMPLE_CUSTOMER } from './checkoutValidation';
import { Footer } from './Footer';
import { OrderList } from './OrderList';

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const reveal = (selector: string, block: ScrollLogicalPosition) =>
  document.querySelector(selector)?.scrollIntoView({ block, behavior: calm() ? 'auto' : 'smooth' });

export function CatalogPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { error, refetch } = useGetProductsQuery();
  const [placeOrder, { isLoading: ordering, error: refusal }] = usePlaceOrderMutation();
  const products = useAppSelector(selectProducts);
  const visible = useAppSelector(selectVisibleProducts);
  const quantities = useAppSelector(selectQuantities);
  const count = useAppSelector(selectCartCount);
  const totals = useAppSelector(selectTotals);
  const { launch, landed } = useFlights();
  const [spot, setSpot] = useState<string | null>(null);

  const change = (sku: string, quantity: number, delay = 0) => {
    const before = quantities[sku] ?? 0;
    dispatch(setQuantity({ sku, quantity }));
    for (let unit = before + 1; unit <= quantity; unit += 1) launch(sku, unit, delay + (unit - before - 1) * 90);
  };

  // Põe o que falta para o carro inteiro, até onde o estoque deixa.
  const buildAll = () => {
    let turn = 0;
    Object.entries(FULL_KIT).forEach(([sku, wanted]) => {
      const goal = Math.min(wanted, products.find((product) => product.sku === sku)?.available ?? 0);
      const have = quantities[sku] ?? 0;
      if (goal <= have) return;
      change(sku, goal, turn * 90);
      turn += goal - have;
    });
  };

  const provoke = async () => {
    const order = await placeOrder({
      request: { items: [{ sku: 'MOT-120', quantity: 9 }], couponCode: null, customer: SAMPLE_CUSTOMER },
      idempotencyKey: crypto.randomUUID(),
    }).unwrap().catch(() => null);
    if (!order) return;
    dispatch(rememberOrder(order.id));
    navigate(`/pedido/${order.id}`);
  };

  const pick = (sku: string) => {
    if (!visible.some((product) => product.sku === sku)) dispatch(resetFilters());
    setSpot(sku);
    requestAnimationFrame(() => reveal(`[data-product="${sku}"]`, 'center'));
  };

  const complete = isComplete(quantities);
  return (
    <main className="shop">
      <div className="shop__head">
        <h1 className="cartaz">A loja, peça por peça</h1>
        <p className="abre">O carro da vitrine começa vazio. Cada peça que você põe no carrinho vai para o lugar dela.</p>
        {products.length > 0 && (complete
          ? <button type="button" className="botao botao--ceramica" onClick={() => dispatch(clearCart())}>Desmontar tudo</button>
          : <button type="button" className="botao botao--vidro" onClick={buildAll}>Montar o carro inteiro</button>)}
      </div>

      <section className="shelf" aria-label="Prateleira">
        <Filters />
        {products.length === 0 ? (
          <div className="shelf__note" role="status">
            <p>{error ? explain(error) : 'Acendendo as etiquetas.'}</p>
            {error && <button type="button" className="botao" onClick={refetch}>Tentar de novo</button>}
          </div>
        ) : (
          <>
            <p className="so-leitor" role="status">{countParts(visible.length)} na prateleira</p>
            {visible.length === 0 ? (
              <div className="shelf__note"><p>Nenhuma peça com esse nome neste grupo.</p><button type="button" className="botao" onClick={() => dispatch(resetFilters())}>Mostrar tudo</button></div>
            ) : (
              <ul className="shelf__items">
                {visible.map((product) => (
                  <ShelfItem key={product.sku} product={product} quantity={quantities[product.sku] ?? 0} onChange={(quantity) => change(product.sku, quantity)} onLook={setSpot} />
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      <Showcase parts={landed(quantities)} count={count} totalCents={totals.total} spot={spot} onPick={pick} onOpen={() => reveal('#cart', 'center')}>
        <CartContents onChange={change} />
      </Showcase>

      <div className="shop__below">
        <OrderList />
        <section className="lab">
          <h2 className="subtitulo">Provoque uma recusa</h2>
          <p>A Loja não conhece o estoque de verdade: ela pergunta por mensagem. Peça nove motores e veja a Oficina dizer que não tem.</p>
          <button type="button" className="botao botao--vidro" onClick={provoke} disabled={ordering}>Pedir 9 motores</button>
          {refusal && <p className="campo__erro" role="alert">{explain(refusal)}</p>}
        </section>
        <owl-mail system="store" limit="4" empty="Faça um pedido para a coruja levar a primeira mensagem." />
      </div>
      <Footer />
    </main>
  );
}
