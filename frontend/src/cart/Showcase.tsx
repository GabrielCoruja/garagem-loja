import type { ReactNode } from 'react';
import { CarBuild } from '../car/CarBuild';
import type { Parts } from '../car/kit';
import { countParts } from '../lib/text';
import { LedPrice } from '../shelf/LedPrice';

interface Props {
  parts: Parts;
  count: number;
  totalCents: number;
  spot?: string | null;
  onPick?: (sku: string) => void;
  /** No celular o carro acompanha a rolagem, e tocar no total leva ao carrinho. */
  onOpen?: () => void;
  children: ReactNode;
}

/** A vitrine: o carro que veste o carrinho e, embaixo dele, a lista. */
export function Showcase({ parts, count, totalCents, spot, onPick, onOpen, children }: Props) {
  return (
    <aside className="showcase" aria-label="Vitrine">
      <div className="showcase__inner">
        <div className="showcase__car">
          <div className="showcase__sum">
            <LedPrice cents={totalCents} name="total" />
            {onOpen && count > 0
              ? <button type="button" onClick={onOpen}>{countParts(count)}, ver carrinho</button>
              : <span>{count === 0 ? 'carro vazio' : countParts(count)}</span>}
          </div>
          <CarBuild parts={parts} spot={spot} onPick={onPick} />
        </div>
        <div className="showcase__cart">{children}</div>
      </div>
    </aside>
  );
}
