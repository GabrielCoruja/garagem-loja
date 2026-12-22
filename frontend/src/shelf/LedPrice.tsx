import { Fragment } from 'react';
import { formatPrice } from '../lib/format';

/** Preço na etiqueta de LED, com ponto e vírgula de um ponto só, como em um painel. Centavos zerados somem da etiqueta, mas o leitor de tela ouve o valor inteiro. */
export function LedPrice({ cents, name }: { cents: number; name?: string }) {
  const [whole, fraction] = formatPrice(cents).replace('R$ ', '').split(',');
  const groups = whole.split('.');
  return (
    <span className="price" data-testid={name}>
      <span className="so-leitor">{formatPrice(cents)}</span>
      <span className="price__digits" aria-hidden="true">
        <small>R$</small>
        {groups.map((digits, i) => <Fragment key={i}>{i > 0 && <i className="price__mark" />}<span className="led">{digits}</span></Fragment>)}
        {fraction !== '00' && <><i className="price__mark price__mark--comma" /><span className="led price__cents">{fraction}</span></>}
      </span>
    </span>
  );
}
