import { useCallback, useState } from 'react';
import { pictureOf } from '../api/garage';
import { canFly, fly } from '../lib/flight';
import { slotFor, type Parts } from './kit';

/** Peças que saíram da prateleira e ainda não chegaram. O carrinho já conta com elas; o carro espera. */
export function useFlights() {
  const [inAir, setInAir] = useState<Parts>({});

  const launch = useCallback(async (sku: string, unit: number, delay = 0) => {
    const from = document.querySelector(`[data-picture="${sku}"]`);
    const to = document.querySelector(`[data-slot="${slotFor(sku, unit)}"]`);
    if (!from || !to || !canFly()) return;
    const change = (by: number) => setInAir((now) => ({ ...now, [sku]: (now[sku] ?? 0) + by }));
    change(1);
    try {
      await fly(from, to, pictureOf(sku), delay);
    } finally {
      change(-1);
    }
  }, []);

  const landed = useCallback((parts: Parts): Parts =>
    Object.fromEntries(Object.entries(parts).map(([sku, quantity]) => [sku, quantity - (inAir[sku] ?? 0)])), [inAir]);

  return { launch, landed };
}
