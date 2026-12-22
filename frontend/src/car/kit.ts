/** O que um carro inteiro leva. É também quantos lugares cada peça tem no desenho. */
export const FULL_KIT: Record<string, number> = {
  'WHL-15': 4, 'BAT-MOD': 4, 'MOT-120': 1, 'BRK-DSC': 2, 'BRK-PAD': 1, 'SUS-KIT': 1,
  'CLN-FLD': 1, 'CAB-FLT': 1, 'STW-35': 1, 'LGT-LED': 1, 'CHG-CBL': 1, 'KEY-OWL': 1,
};

export type Parts = Record<string, number>;

/** Tem todas as peças, com quatro rodas: a carroceria pode descer. */
export const isComplete = (parts: Parts) =>
  Object.keys(FULL_KIT).every((sku) => (parts[sku] ?? 0) >= (sku === 'WHL-15' ? 4 : 1));

/** Lugar onde a próxima unidade da peça entra. Depois do último, ela vai para o mesmo lugar. */
export const slotFor = (sku: string, unit: number) => `${sku}:${Math.min(unit, FULL_KIT[sku] ?? 1)}`;
