import { Link } from 'react-router';
import { pictureOf } from '../api/garage';
import { formatPrice } from '../lib/format';
import { FREE_SHIPPING_FROM } from '../lib/pricing';
import { stockText } from '../lib/text';
import { QuantityStepper } from '../shelf/QuantityStepper';
import { useAppDispatch, useAppSelector } from '../store';
import { clearCart } from '../store/cartSlice';
import { selectCartLines, selectTotals } from '../store/selectors';

export function CartContents({ onChange }: { onChange: (sku: string, quantity: number) => void }) {
  const dispatch = useAppDispatch();
  const lines = useAppSelector(selectCartLines);
  const { subtotal, shipping } = useAppSelector(selectTotals);

  if (lines.length === 0) {
    return (
      <div className="cart cart--empty" id="cart">
        <h2 className="subtitulo">O carro está nos cavaletes</h2>
        <p>Toque no mais de uma peça e ela voa da prateleira para o lugar dela. As rodas são um bom começo.</p>
      </div>
    );
  }
  return (
    <section className="cart" id="cart" aria-labelledby="cart-title">
      <div className="cart__head">
        <h2 className="subtitulo" id="cart-title">Carrinho</h2>
        <button type="button" className="link" onClick={() => dispatch(clearCart())}>Esvaziar</button>
      </div>
      <ul className="lines">
        {lines.map(({ product, quantity, lineTotal }) => (
          <li key={product.sku}>
            <img src={pictureOf(product.sku)} alt="" width="48" height="48" />
            <div>
              <strong>{product.name}</strong>
              <span>{formatPrice(lineTotal)} <button type="button" className="link" onClick={() => onChange(product.sku, 0)}>tirar<span className="so-leitor">: {product.name}</span></button></span>
              {quantity > product.available && <em>{stockText(product.available)}. O pedido pode ser recusado.</em>}
            </div>
            <QuantityStepper name={product.name} quantity={quantity} max={product.available} onChange={(next) => onChange(product.sku, next)} />
          </li>
        ))}
      </ul>
      <div className="cart__close">
        <p>{shipping === 0 ? 'Frete grátis.' : `Frete de ${formatPrice(shipping)}. Faltam ${formatPrice(FREE_SHIPPING_FROM - subtotal)} para sair de graça.`}</p>
        <Link className="botao" to="/entrega">Fechar pedido</Link>
      </div>
    </section>
  );
}
