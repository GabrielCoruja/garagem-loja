import type { ReactNode } from 'react';
import { isComplete, type Parts } from './kit';

/*
  O carro da vitrine, de lado e com a frente para a esquerda: embaixo o chassi, em cima a carroceria de cerâmica.
  Cada peça tem um lugar. Sem ela, fica o contorno tracejado; com ela, o desenho. Com tudo no lugar, a carroceria desce.
*/
interface Props {
  parts: Parts;
  /** Peça em que a pessoa está de olho na prateleira: o lugar dela acende. */
  spot?: string | null;
  onPick?: (sku: string) => void;
}

const [FRONT, REAR, HUB] = [132, 500, 258];
const BODY = 'M616 186L620 148C620 128 612 120 594 114L544 104C506 79 464 55 426 48C392 42 340 43 314 51C288 61 262 85 242 107L64 119C34 123 20 137 16 158L14 186H85A47 47 0 0 1 179 186H453A47 47 0 0 1 547 186Z';
const WINDOWS = ['M490 100C464 79 436 63 408 57V102Z', 'M396 55C360 51 334 53 322 59C302 71 286 87 272 104L396 102Z'];
const SEAMS = 'M402 55V178H236C230 150 238 124 254 107M228 108L68 128M402 178H452';

const box = (w: number, h: number, r: number) => {
  const [x, y] = [w / 2, h / 2];
  return `M${r - x} ${-y}H${x - r}A${r} ${r} 0 0 1 ${x} ${r - y}V${y - r}A${r} ${r} 0 0 1 ${x - r} ${y}H${r - x}A${r} ${r} 0 0 1 ${-x} ${y - r}V${r - y}A${r} ${r} 0 0 1 ${r - x} ${-y}Z`;
};
const ring = (r: number) => `M${-r} 0A${r} ${r} 0 1 1 ${r} 0A${r} ${r} 0 1 1 ${-r} 0Z`;
const several = (count: number, draw: (i: number) => ReactNode) => Array.from({ length: count }, (_, i) => draw(i));

const Battery = () => (
  <>
    <rect x="-13" y="-27" width="8" height="7" rx="2" fill="#ffa51f" /><rect x="5" y="-27" width="8" height="7" rx="2" fill="#8e99bb" />
    <path d={box(40, 44, 6)} fill="url(#ceramic)" /><rect x="-15" y="-13" width="30" height="20" rx="4" fill="#05070f" />
    {several(5, (i) => <rect key={i} x={-12 + i * 5} y="-9" width="3.6" height="12" rx="1" fill={i < 4 ? '#ffa51f' : '#39457a'} />)}
    <path d="M-12 14H12" stroke="#8d98b8" strokeWidth="3" strokeLinecap="round" />
  </>
);

const Motor = () => (
  <>
    <rect x="-17" y="-36" width="34" height="13" rx="4" fill="#05070f" />
    {several(4, (i) => <circle key={i} cx={-9 + i * 6} cy="-29.5" r="1.9" fill="#ffa51f" />)}
    <path d={box(62, 50, 12)} fill="url(#steel)" />
    {several(7, (i) => <path key={i} d={`M${-20 + i * 7} -24V24`} stroke="#3c4670" strokeWidth="2" />)}
    <rect x="-41" y="-22" width="13" height="44" rx="5" fill="url(#amber)" /><rect x="31" y="-6" width="11" height="12" rx="3" fill="#aab4cf" />
  </>
);

const Bottle = () => (
  <>
    <rect x="-7" y="-28" width="14" height="10" rx="3" fill="url(#amber)" />
    <path d="M-5 -19H5C7 -13 15 -13 15 -5V20A6 6 0 0 1 9 26H-9A6 6 0 0 1 -15 20V-5C-15 -13 -7 -13 -5 -19Z" fill="url(#ceramic)" />
    <rect x="-9" y="-3" width="18" height="20" rx="3" fill="#05070f" />
    {several(9, (i) => <circle key={i} cx={-5 + (i % 3) * 5} cy={2 + Math.floor(i / 3) * 5} r="1.6" fill="#7db6ff" />)}
  </>
);

const Shock = () => (
  <>
    <path d="M0 -34V30" stroke="#aab4cf" strokeWidth="7" strokeLinecap="round" />
    <path d="M-10 -24L10 -18L-10 -11L10 -4L-10 3L10 10L-10 17" fill="none" stroke="#c56c00" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M-10 -25L10 -19L-10 -12L10 -5L-10 2L10 9L-10 16" fill="none" stroke="#ffb547" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

const Disc = () => (
  <>
    <circle r="26" fill="url(#steel)" /><circle r="25" fill="none" stroke="#66719a" strokeWidth="1.4" />
    {several(12, (i) => <circle key={i} r="1.9" cx="0" cy="-19.5" fill="#1b2348" transform={`rotate(${i * 30})`} />)}
    {several(12, (i) => <circle key={i} r="1.6" cx="0" cy="-14" fill="#1b2348" transform={`rotate(${15 + i * 30})`} />)}
  </>
);

const Caliper = () => (
  <g fill="none" strokeLinecap="round">
    <path d="M-24.6 -8.6A26 26 0 0 1 -6 -25.3" stroke="#05070f" strokeWidth="15" /><path d="M-24.6 -8.6A26 26 0 0 1 -6 -25.3" stroke="url(#ceramic)" strokeWidth="11" />
    <path d="M-20.6 -8.5A22.3 22.3 0 0 1 -7 -21.2" stroke="#ffa51f" strokeWidth="2.6" />
  </g>
);

const Wheel = () => (
  <>
    <circle r="35.5" fill="none" stroke="#05070f" strokeWidth="14" /><circle r="42" fill="none" stroke="#56639b" strokeWidth="1.6" /><circle r="36" fill="none" stroke="#27305a" strokeWidth="2" strokeDasharray="4 4" />
    <circle r="27" fill="#05070f" fillOpacity=".38" /><circle r="26.5" fill="none" stroke="url(#steel)" strokeWidth="5" />
    {several(5, (i) => <path key={i} d="M-5 -6L-7 -25H7L5 -6Z" fill="url(#steel)" stroke="#39457a" strokeWidth=".8" transform={`rotate(${i * 72})`} />)}
    <circle r="8.5" fill="#ffa51f" /><circle r="3.4" fill="#05070f" />
  </>
);

const Owl = () => (
  <>
    <path d="M0 -26V-13" stroke="#aab4cf" strokeWidth="2.4" /><circle cy="-28" r="4.4" fill="none" stroke="#66719a" strokeWidth="2.4" />
    <path d="M-15 -13C-9 -8 9 -8 15 -13C17 -6 17 6 13 12Q12 14 10 14H-10Q-12 14 -13 12C-17 6 -17 -6 -15 -13Z" fill="#05070f" />
    <circle cx="-6.6" cy="1" r="5" fill="#ffa51f" /><circle cx="6.6" cy="1" r="5" fill="#ffa51f" /><circle cx="-6.6" cy="1" r="2" fill="#05070f" /><circle cx="6.6" cy="1" r="2" fill="#05070f" />
    <path d="M0 1L2.6 4L0 8.6L-2.6 4Z" fill="#ff5c1a" />
  </>
);

export function CarBuild({ parts, spot = null, onPick }: Props) {
  const closed = isComplete(parts);
  const has = (sku: string, unit = 1) => (parts[sku] ?? 0) >= unit;

  /** O lugar de uma unidade: contorno sempre, desenho só quando a peça está no carro. */
  const slot = (sku: string, unit: number, x: number, y: number, outline: string, drawing: ReactNode) => (
    <g key={`${sku}:${unit}`} data-slot={`${sku}:${unit}`} className="slot" data-on={has(sku, unit) || undefined} data-spot={spot === sku || undefined}
      transform={`translate(${x} ${y})`} onClick={onPick && (() => onPick(sku))}>
      {has(sku, unit) && <g className="slot__part">{drawing}</g>}
      <path className="slot__outline" d={outline} />
    </g>
  );

  return (
    <svg className="build" data-closed={closed || undefined} data-pickable={onPick ? true : undefined} viewBox="-50 0 720 332" aria-hidden="true">
      <defs>
        <linearGradient id="paint" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset=".45" stopColor="#eef1f8" /><stop offset=".72" stopColor="#c6cee1" /><stop offset="1" stopColor="#7f8bb0" /></linearGradient>
        <linearGradient id="ceramic" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset=".5" stopColor="#e6eaf4" /><stop offset="1" stopColor="#a3adc8" /></linearGradient>
        <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f4f6fc" /><stop offset=".45" stopColor="#b3bcd5" /><stop offset="1" stopColor="#66719a" /></linearGradient>
        <linearGradient id="amber" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd08a" /><stop offset=".45" stopColor="#ffa51f" /><stop offset="1" stopColor="#c56c00" /></linearGradient>
        <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a5fa8" /><stop offset=".5" stopColor="#131b3d" /><stop offset="1" stopColor="#05070f" /></linearGradient>
        <linearGradient id="beam" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stopColor="#ffdca6" stopOpacity=".9" /><stop offset=".35" stopColor="#ffc56b" stopOpacity=".42" /><stop offset=".7" stopColor="#ffb547" stopOpacity=".1" /><stop offset="1" stopColor="#ffa51f" stopOpacity="0" /></linearGradient>
        <radialGradient id="pool"><stop offset="0" stopColor="#ffa51f" stopOpacity=".42" /><stop offset="1" stopColor="#ffa51f" stopOpacity="0" /></radialGradient>
      </defs>

      <ellipse cx="316" cy="302" rx="360" ry="26" fill="url(#pool)" />
      <ellipse cx="316" cy="302" rx="270" ry="8" fill="#05070f" fillOpacity=".55" />

      {/* Rodas do outro lado, um pouco atrás */}
      <g className="far">{slot('WHL-15', 3, FRONT + 20, HUB - 7, '', <Wheel />)}{slot('WHL-15', 4, REAR + 20, HUB - 7, '', <Wheel />)}</g>

      {/* Cavaletes seguram o chassi enquanto faltam rodas */}
      {[[FRONT, 1], [REAR, 2]].map(([x, unit]) => (
        <g key={x} className="stand" data-away={has('WHL-15', unit) || undefined} transform={`translate(${x} 300)`}>
          <path d="M-22 0L-6 -34H6L22 0" fill="none" stroke="#ffa51f" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" /><path d="M-14 -14H14" stroke="#ffa51f" strokeWidth="5" />
        </g>
      ))}

      {/* Chassi: longarina e bandeja das baterias */}
      <path d="M52 250H586" stroke="#05070f" strokeWidth="22" strokeLinecap="round" /><path d="M52 250H586" stroke="#2f3a6e" strokeWidth="17" strokeLinecap="round" />
      <path d="M50 245H588" stroke="#7d8cc4" strokeWidth="2.4" strokeLinecap="round" />
      {several(12, (i) => <circle key={i} cx={74 + i * 45} cy="252" r="3" fill="#0b1024" />)}

      {slot('CLN-FLD', 1, 46, 214, box(34, 54, 7), <Bottle />)}
      {slot('MOT-120', 1, 218, 214, box(78, 54, 10), <Motor />)}
      {several(4, (i) => slot('BAT-MOD', i + 1, 292 + i * 46, 217, box(40, 44, 6), <Battery />))}
      <g className="axle">
        {[FRONT, REAR].map((x) => <g key={x}><circle cx={x} cy={HUB} r="11" fill="#2f3a6e" stroke="#7d8cc4" strokeWidth="2" /><circle cx={x} cy={HUB} r="4" fill="#7d8cc4" /></g>)}
      </g>
      {/* O par: um na frente e um atrás */}
      <g data-slot="SUS-KIT:1" className="slot" data-on={has('SUS-KIT') || undefined} data-spot={spot === 'SUS-KIT' || undefined} onClick={onPick && (() => onPick('SUS-KIT'))}>
        {[FRONT, REAR].map((x) => (
          <g key={x} transform={`translate(${x} 212)`}>{has('SUS-KIT') && <g className="slot__part"><Shock /></g>}<path className="slot__outline" d={box(26, 66, 9)} /></g>
        ))}
      </g>
      {slot('BRK-DSC', 1, FRONT, HUB, ring(26), <Disc />)}{slot('BRK-DSC', 2, REAR, HUB, ring(26), <Disc />)}
      <g data-slot="BRK-PAD:1" className="slot" data-on={has('BRK-PAD') || undefined} data-spot={spot === 'BRK-PAD' || undefined} onClick={onPick && (() => onPick('BRK-PAD'))}>
        {[FRONT, REAR].map((x) => (
          <g key={x} transform={`translate(${x} ${HUB})`}>{has('BRK-PAD') && <g className="slot__part"><Caliper /></g>}<path className="slot__outline" d="M-31 -10A32.5 32.5 0 0 1 -7 -31.7L-5 -19A20 20 0 0 0 -19.5 -5.5Z" /></g>
        ))}
      </g>
      {slot('WHL-15', 1, FRONT, HUB, ring(42), <Wheel />)}{slot('WHL-15', 2, REAR, HUB, ring(42), <Wheel />)}

      {/* Linhas de montagem entre o chassi e a carroceria */}
      <path className="guides" d="M196 150V238M418 150V238M572 140V238" />

      <g className="shell">
        {has('LGT-LED') && <path className="shell__beam" d="M30 128L-150 66V252L30 152Z" fill="url(#beam)" />}
        <path d={BODY} fill="url(#paint)" />
        <path d="M640 126C440 116 200 118 0 136V143C200 126 440 124 640 134Z" fill="#fff" fillOpacity=".55" clipPath="url(#shell-clip)" />
        <clipPath id="shell-clip"><path d={BODY} /></clipPath>
        {WINDOWS.map((d) => <path key={d} d={d} fill="url(#glass)" stroke="#fff" strokeOpacity=".7" strokeWidth="2.4" strokeLinejoin="round" />)}
        <path d={SEAMS} fill="none" stroke="#0a0f28" strokeOpacity=".32" strokeWidth="2" strokeLinejoin="round" />
        <rect x="372" y="124" width="24" height="5" rx="2.5" fill="#66719a" /><rect x="609" y="124" width="9" height="24" rx="4" fill="#ff4326" />
        <circle cx="560" cy="126" r="7" fill="#05070f" />
        {slot('LGT-LED', 1, 31, 140, 'M-10 0A10 15 0 1 1 10 0A10 15 0 1 1 -10 0Z', <><ellipse rx="10" ry="15" fill="url(#steel)" /><ellipse cx="-2" rx="6.6" ry="11" fill="#fff6e4" /></>)}
        {slot('STW-35', 1, 312, 88, 'M-15 9A19 7 -62 0 1 4 -17A19 7 -62 0 1 8 -12A19 7 -62 0 1 -9 16A19 7 -62 0 1 -15 9Z', <><ellipse rx="19" ry="6.4" transform="rotate(-62)" fill="none" stroke="#ffd08a" strokeWidth="4.2" /><path d="M0 0L-16 10" stroke="#aab4cf" strokeWidth="4" strokeLinecap="round" /></>)}
        {slot('CAB-FLT', 1, 226, 116, box(40, 15, 4), <g transform="rotate(-4)"><path d={box(40, 15, 3)} fill="#1b3a9e" />{several(8, (i) => <path key={i} d={`M${-16 + i * 4.6} -5.5V5.5`} stroke="#8fbfff" strokeWidth="1.6" />)}</g>)}
        {slot('KEY-OWL', 1, 352, 150, 'M-18 -16H18V17H-18Z', <Owl />)}
        {slot('CHG-CBL', 1, 560, 126, ring(11), <><path className="cable" d="M4 0C40 4 66 26 72 78" stroke="#05070f" strokeWidth="9" /><path className="cable" d="M4 0C40 4 66 26 72 78" stroke="#56639b" strokeWidth="5" /><rect x="-7" y="-7" width="22" height="14" rx="6" fill="url(#ceramic)" /><circle r="2.8" fill="#7db6ff" /></>)}
      </g>
    </svg>
  );
}
