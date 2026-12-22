import { useEffect } from 'react';
import { Link } from 'react-router';
import { useGetOrderQuery } from '../api/storeApi';
import { formatPrice } from '../lib/format';
import { describeOrder } from '../lib/text';
import { useAppDispatch, useAppSelector } from '../store';
import { forgetOrder } from '../store/ordersSlice';

function OrderSlip({ id }: { id: string }) {
  const dispatch = useAppDispatch();
  const { data: order, error } = useGetOrderQuery(id);
  const gone = Boolean(error && 'status' in error && error.status === 404);
  useEffect(() => { if (gone) dispatch(forgetOrder(id)); }, [gone, id, dispatch]);
  if (!order) return null;
  return (
    <li>
      <Link to={`/pedido/${id}`} data-status={order.status}>
        <span className="led" aria-hidden="true">{order.code}</span>
        <span><strong>{describeOrder(order).title}</strong><span className="so-leitor">, pedido {order.code}</span> {formatPrice(order.totalCents)}</span>
      </Link>
    </li>
  );
}

export function OrderList() {
  const orders = useAppSelector((state) => state.orders);
  return (
    <section>
      <h2 className="subtitulo">Seus pedidos</h2>
      {orders.length === 0
        ? <p>Os pedidos feitos neste navegador aparecem aqui, e mudam sozinhos quando a Oficina responde.</p>
        : <ul className="slips">{orders.map((id) => <OrderSlip key={id} id={id} />)}</ul>}
    </section>
  );
}
