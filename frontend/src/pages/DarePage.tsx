import { useState } from 'react';
import { pictureOf } from '../api/garage';
import { useGetOrderQuery, useGetProductsQuery, usePlaceOrderMutation } from '../api/storeApi';
import { Showcase } from '../cart/Showcase';
import { explain, stockText } from '../lib/text';
import { LedPrice } from '../shelf/LedPrice';
import { useAppSelector } from '../store';
import { selectConfirmed } from '../store/selectors';
import type { OrderStatus } from '../types';
import { SAMPLE_CUSTOMER } from './checkoutValidation';
import { Footer } from './Footer';

const ENGINE = 'MOT-120';
const WORDS: Record<OrderStatus, string> = {
  PENDING: 'esperando a Oficina', CONFIRMED: 'levou o motor', REJECTED: 'recusado, acabou', CANCELLED: 'cancelado',
};

/** Desafio do portfólio: compre duas vezes o último motor. Cada clique é um pedido inteiro, com a própria chave. */
export function DarePage() {
  const { data: products, error } = useGetProductsQuery();
  const [placeOrder] = usePlaceOrderMutation();
  const [ids, setIds] = useState<string[]>([]);
  const [failure, setFailure] = useState<unknown>(null);
  const engine = products?.find(({ sku }) => sku === ENGINE);
  const winner = useAppSelector((state) => selectConfirmed(state, ids));

  const buy = async () => {
    try {
      const order = await placeOrder({ request: { items: [{ sku: ENGINE, quantity: 1 }], couponCode: null, customer: SAMPLE_CUSTOMER }, idempotencyKey: crypto.randomUUID() }).unwrap();
      setIds((now) => [order.id, ...now]);
      setFailure(null);
    } catch (problem) {
      setFailure(problem);
    }
  };

  return (
    <main className="shop">
      <div className="shop__head">
        <h1 className="cartaz">O último motor</h1>
        <p className="abre">Só sobrou um na gaveta. Cada clique é um pedido completo, com cliente, endereço e pagamento.</p>
      </div>

      <section className="last" aria-label="Motor elétrico 120 cv">
        {engine ? (
          <>
            <div className="last__stand"><img src={pictureOf(ENGINE)} alt="" width="220" height="220" /></div>
            <div className="last__tag">
              <LedPrice cents={engine.priceCents} />
              <p className="last__stock" data-level={engine.available === 0 ? 'none' : 'low'}><span className="led led--limpo" aria-hidden="true">{String(engine.available).padStart(2, '0')}</span> {stockText(engine.available)}</p>
              <button type="button" className="botao botao--grande" onClick={buy}>Comprar agora</button>
              {failure !== null && <p className="last__failure" role="alert">{explain(failure)}</p>}
            </div>
          </>
        ) : <p className="shelf__note" role="status">{error ? explain(error) : 'Acendendo as etiquetas.'}</p>}
      </section>

      <Showcase parts={winner ? { [ENGINE]: 1 } : {}} count={winner ? 1 : 0} totalCents={winner?.totalCents ?? 0}>
        <section className="cart" aria-labelledby="rush-title">
          <h2 className="subtitulo" id="rush-title">{ids.length === 0 ? 'Nenhum pedido ainda' : 'Seus pedidos'}</h2>
          {ids.length === 0 ? <p>O motor entra neste carro quando a Oficina separar a peça.</p> : (
            <ol className="rush">{[...ids].sort((a, b) => Number(b === winner?.id) - Number(a === winner?.id)).map((id) => <Ticket key={id} id={id} />)}</ol>
          )}
        </section>
      </Showcase>

      <div className="shop__below shop__below--single"><owl-mail system="store" limit="4" empty="Compre o motor para a coruja levar o primeiro recado." /></div>
      <Footer />
    </main>
  );
}

function Ticket({ id }: { id: string }) {
  const { data: order } = useGetOrderQuery(id);
  const status = order?.status ?? 'PENDING';
  return <li data-status={status}><span className="led led--limpo">{order?.code ?? 'GC-'}</span><span>{WORDS[status]}</span></li>;
}
