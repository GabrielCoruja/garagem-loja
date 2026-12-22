import { formatPrice } from '../lib/format';

interface Props { subtotal: number; discount: number; shipping: number; total: number; couponCode?: string | null }

export function Totals({ subtotal, discount, shipping, total, couponCode }: Props) {
  return (
    <dl className="totals">
      <div><dt>Peças</dt><dd>{formatPrice(subtotal)}</dd></div>
      {discount > 0 && <div><dt>Desconto{couponCode ? ` ${couponCode}` : ''}</dt><dd>menos {formatPrice(discount)}</dd></div>}
      <div><dt>Frete</dt><dd>{shipping === 0 ? 'grátis' : formatPrice(shipping)}</dd></div>
      <div className="totals__all"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
    </dl>
  );
}
