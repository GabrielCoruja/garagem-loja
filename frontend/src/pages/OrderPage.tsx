import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { centralUrl, workshopUrl } from '../api/garage';
import { useCancelOrderMutation, useGetOrderQuery } from '../api/storeApi';
import { Showcase } from '../cart/Showcase';
import { Totals } from '../cart/Totals';
import { formatPrice } from '../lib/format';
import { countParts, describeOrder, explain, firstName, timeOf } from '../lib/text';
import { useAppDispatch } from '../store';
import { fillCart } from '../store/cartSlice';
import type { Order } from '../types';
import { Footer } from './Footer';

const LATE_MS = 8_000;

/** Verdadeiro quando a resposta está demorando: a Oficina pode estar desligada. */
function useLate(order?: Order) {
  const [late, setLate] = useState(false);
  const waitingSince = order?.status === 'PENDING' ? Date.parse(order.createdAt) : null;
  useEffect(() => {
    if (waitingSince === null) return;
    const timer = setTimeout(() => setLate(true), Math.max(0, waitingSince + LATE_MS - Date.now()));
    return () => { clearTimeout(timer); setLate(false); };
  }, [waitingSince]);
  return late;
}

export function OrderPage() {
  const { orderId = '' } = useParams();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { data: order, error } = useGetOrderQuery(orderId);
  const [cancelOrder, { isLoading: cancelling, error: refusal }] = useCancelOrderMutation();
  const late = useLate(order);

  if (!order) {
    return (
      <main className="shop shop--note">
        <h1 className="cartaz">{error ? 'Pedido não encontrado' : 'Procurando o pedido'}</h1>
        {error && <p className="abre">{'status' in error && error.status === 404 ? 'Confira o endereço. Na demonstração, cada navegador guarda os próprios pedidos.' : explain(error)}</p>}
        {error && <Link to="/" className="botao">Voltar para a loja</Link>}
      </main>
    );
  }

  const { title, text } = describeOrder(order);
  const parts = Object.fromEntries(order.items.map(({ sku, quantity }) => [sku, quantity]));
  const open = order.status === 'PENDING' || order.status === 'CONFIRMED';

  // O que dá para levar, pelo que a Oficina respondeu.
  const possible = order.items
    .map(({ sku, quantity }) => ({ sku, quantity: Math.min(quantity, order.missing.find((item) => item.sku === sku)?.available ?? quantity) }))
    .filter(({ quantity }) => quantity > 0);
  const adjust = () => {
    dispatch(fillCart(possible));
    navigate('/');
  };

  return (
    <main className="shop">
      <div className="shop__head" data-status={order.status}>
        <Link to="/" className="back">Voltar para a loja</Link>
        <p className="order__code tela"><span className="so-leitor">Pedido {order.code}</span><span className="led" aria-hidden="true">{order.code}</span></p>
        <div className="order__status" role="status">
          <h1 className="cartaz">{title}</h1>
          <p className="abre">{text}</p>
        </div>
        {late && (
          <p className="order__late">Está demorando. Se a Oficina estiver desligada, a mensagem espera na fila e o pedido anda sozinho quando ela voltar. <a href={centralUrl}>Ver na central da coruja</a></p>
        )}
      </div>

      <section className="trip" data-status={order.status} aria-label="Caminho do pedido">
        <ol>
          <li data-done><strong>Loja</strong><span>recebeu às {timeOf(order.createdAt)}</span></li>
          <li data-done={order.status === 'CONFIRMED' || order.status === 'REJECTED' || undefined}>
            <strong>Oficina</strong>
            <span>{order.status === 'CONFIRMED' && `separou às ${timeOf(order.updatedAt)}`}{order.status === 'REJECTED' && `recusou às ${timeOf(order.updatedAt)}`}{order.status === 'PENDING' && 'ainda não respondeu'}{order.status === 'CANCELLED' && `avisada às ${timeOf(order.updatedAt)}`}</span>
          </li>
        </ol>
        {order.missing.length > 0 && (
          <ul className="missing">
            {order.missing.map((item) => <li key={item.sku}><strong>{item.name}</strong>: você pediu {item.requested} e {item.available === 0 ? 'não tem nenhum' : `só tem ${item.available}`}.</li>)}
          </ul>
        )}
        <div className="trip__act">
          {order.status === 'REJECTED' && (possible.length > 0
            ? <button type="button" className="botao" onClick={adjust}>Levar o que tem</button>
            : <a className="botao" href={workshopUrl}>Repor a peça na Oficina</a>)}
          {open && <button type="button" className="botao botao--ceramica" disabled={cancelling} onClick={() => cancelOrder(order.id)}>Cancelar o pedido</button>}
          {refusal && <p className="campo__erro" role="alert">{explain(refusal)}</p>}
        </div>
      </section>

      <Showcase parts={parts} count={order.items.reduce((sum, { quantity }) => sum + quantity, 0)} totalCents={order.totalCents}>
        <section className="cart" aria-labelledby="items-title">
          <h2 className="subtitulo" id="items-title">{countParts(order.items.reduce((sum, { quantity }) => sum + quantity, 0))} para {firstName(order.customer.name)}</h2>
          <ul className="plain">
            {order.items.map((item) => <li key={item.sku}><span>{item.quantity} × {item.name}</span><span>{formatPrice(item.unitPriceCents * item.quantity)}</span></li>)}
          </ul>
          <Totals subtotal={order.subtotalCents} discount={order.discountCents} shipping={order.shippingCents} total={order.totalCents} couponCode={order.couponCode} />
        </section>
      </Showcase>

      <div className="shop__below shop__below--single"><owl-mail system="store" limit="5" empty="A coruja ainda não levou nada." /></div>
      <Footer />
    </main>
  );
}
