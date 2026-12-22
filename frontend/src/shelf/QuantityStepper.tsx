interface Props {
  name: string;
  quantity: number;
  /** Até onde dá para aumentar. */
  max: number;
  onChange: (quantity: number) => void;
}

export function QuantityStepper({ name, quantity, max, onChange }: Props) {
  return (
    <div className="stepper" role="group" aria-label={`Quantidade de ${name}`}>
      <button type="button" onClick={() => onChange(quantity - 1)} aria-label={`Tirar um: ${name}`}>−</button>
      <output className="led led--limpo" aria-live="polite">{quantity}</output>
      <button type="button" onClick={() => onChange(quantity + 1)} disabled={quantity >= max} aria-label={`Pôr mais um: ${name}`}>+</button>
    </div>
  );
}
