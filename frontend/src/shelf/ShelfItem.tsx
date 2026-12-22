import { pictureOf } from '../api/garage';
import { stockText } from '../lib/text';
import type { Product } from '../types';
import { LedPrice } from './LedPrice';
import { QuantityStepper } from './QuantityStepper';

interface Props {
  product: Product;
  quantity: number;
  onChange: (quantity: number) => void;
  /** Avisa em qual peça a pessoa está de olho, para o lugar dela acender no carro. */
  onLook: (sku: string | null) => void;
}

export function ShelfItem({ product, quantity, onChange, onLook }: Props) {
  const { sku, name, available } = product;
  return (
    <li className="item" data-product={sku} aria-labelledby={`item-${sku}`}
      onPointerEnter={() => onLook(sku)} onPointerLeave={() => onLook(null)} onFocus={() => onLook(sku)} onBlur={() => onLook(null)}>
      <div className="item__stand"><img data-picture={sku} src={pictureOf(sku)} alt="" width="168" height="168" /></div>
      <div className="item__tag">
        <LedPrice cents={product.priceCents} />
        {quantity === 0
          ? <button type="button" className="add" disabled={available === 0} onClick={() => onChange(1)} aria-label={`Pôr no carrinho: ${name}`}>+</button>
          : <QuantityStepper name={name} quantity={quantity} max={available} onChange={onChange} />}
      </div>
      <h2 id={`item-${sku}`}>{name}</h2>
      <p className="item__text">{product.description}</p>
      <p className="item__facts">
        <span data-level={available === 0 ? 'none' : available <= 2 ? 'low' : 'fine'}>{stockText(available)}</span>
        <span aria-label={`Nota ${product.rating.toFixed(1).replace('.', ',')} de 5`}>★ {product.rating.toFixed(1).replace('.', ',')}</span>
      </p>
    </li>
  );
}
