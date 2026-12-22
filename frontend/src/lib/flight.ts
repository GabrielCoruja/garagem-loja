const DURATION = 640;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

/**
 * Leva o desenho de uma peça da prateleira até o lugar dela no carro, em arco.
 * O destino é medido a cada quadro: o carro pode subir na vitrine ou a página rolar durante o voo.
 */
export function fly(from: Element, to: Element, picture: string, delay = 0): Promise<void> {
  const start = from.getBoundingClientRect();
  const size = Math.min(start.width, 120);
  const image = Object.assign(new Image(), { src: picture, alt: '' });
  Object.assign(image.style, { position: 'fixed', left: '0', top: '0', width: `${size}px`, height: `${size}px`, zIndex: '80', pointerEvents: 'none', visibility: 'hidden' });
  document.body.append(image);

  return new Promise((land) => {
    const takeoff = performance.now() + delay;
    const step = (now: number) => {
      const t = Math.min(1, (now - takeoff) / DURATION);
      if (t >= 0) {
        const end = to.getBoundingClientRect();
        const [x0, y0] = [start.left + start.width / 2, start.top + start.height / 2];
        const [x1, y1] = [end.left + end.width / 2, end.top + end.height / 2];
        const scale = 1 + (Math.max(18, Math.min(end.width, end.height)) / size - 1) * t * t;
        const lift = Math.sin(t * Math.PI);
        const [x, y] = [x0 + (x1 - x0) * ease(t), y0 + (y1 - y0) * ease(t) - lift * Math.min(140, 40 + Math.abs(x1 - x0) * 0.18)];
        image.style.visibility = 'visible';
        image.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px) rotate(${lift * 16}deg) scale(${scale})`;
      }
      if (t < 1 && to.isConnected) return requestAnimationFrame(step);
      image.remove();
      land();
    };
    requestAnimationFrame(step);
  });
}

/** Sem animação para quem pediu menos movimento, e nos testes, onde não há tela. */
export const canFly = () => Boolean(window.matchMedia && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
