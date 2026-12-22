declare global {
  interface Window {
    GARAGEM?: { api?: string; central?: string; links?: Record<string, string> };
  }
}

interface DemoEngine {
  request(system: string, path: string, options?: RequestInit): Promise<Response>;
  subscribe(listener: () => void): () => void;
}

const { api, central = 'https://gabrielcoruja.github.io/garagem-central/', links = {} } = window.GARAGEM ?? {};

export const isDemo = !api;
/** Desafio do portfólio: "?desafio" no endereço, só na demonstração. */
export const isDare = isDemo && new URLSearchParams(window.location.search).has('desafio');
export const fromCentral = (path: string) => new URL(path, new URL(central, document.baseURI)).href;
export const pictureOf = (sku: string) => fromCentral(`pecas/${sku}.svg`);
export const centralUrl = links.central ?? fromCentral('./');
export const workshopUrl = links.workshop ?? 'https://gabrielcoruja.github.io/garagem-oficina/';

/** Sem endereço de API, os quatro sistemas rodam no navegador, com as mesmas rotas e regras. */
let engine: Promise<DemoEngine> | undefined;
const demo = () => {
  engine ??= import(/* @vite-ignore */ fromCentral('demo/garage.js')) as Promise<DemoEngine>;
  return engine;
};

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export interface GarageRequest {
  path: string;
  body?: unknown;
  method?: 'GET' | 'POST';
  /** Identifica uma tentativa de compra: repetir com a mesma chave não compra de novo. */
  idempotencyKey?: string;
}

export async function call({ path, body, method = 'GET', idempotencyKey }: GarageRequest): Promise<unknown> {
  const options: RequestInit = {
    method,
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(idempotencyKey && { 'Idempotency-Key': idempotencyKey }),
    },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  };
  const response = api ? await fetch(api + path, options) : await (await demo()).request('store', path, options);
  const answer = await response.json();
  if (!response.ok) throw new ApiError(response.status, answer?.message ?? '');
  return answer;
}

/** Chama `listener` quando algo muda no servidor, nesta tela ou em outra. */
export function listen(listener: () => void): () => void {
  if (api) {
    const source = new EventSource(`${api}/stream`);
    source.onmessage = listener;
    return () => source.close();
  }
  let stop = () => {};
  let closed = false;
  demo().then((garage) => { if (!closed) stop = garage.subscribe(listener); }).catch(() => undefined);
  return () => { closed = true; stop(); };
}
