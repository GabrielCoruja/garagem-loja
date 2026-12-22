import { useRef, useState, type ChangeEvent, type FormEvent, type InputHTMLAttributes } from 'react';
import { Link, useNavigate } from 'react-router';
import { isDemo } from '../api/garage';
import { useGetProductsQuery, usePlaceOrderMutation } from '../api/storeApi';
import { CouponForm } from '../cart/CouponForm';
import { Showcase } from '../cart/Showcase';
import { Totals } from '../cart/Totals';
import { formatPrice } from '../lib/format';
import { explain } from '../lib/text';
import { useAppDispatch, useAppSelector } from '../store';
import { clearCart } from '../store/cartSlice';
import { rememberOrder } from '../store/ordersSlice';
import { selectCartCount, selectCartLines, selectCouponCode, selectQuantities, selectTotals } from '../store/selectors';
import type { Customer, OrderRequest, PaymentMethod } from '../types';
import { formatCep, SAMPLE_CUSTOMER, validateCustomer, type CheckoutErrors } from './checkoutValidation';

const PAYMENTS: Record<PaymentMethod, string> = { pix: 'Pix', cartao: 'Cartão', boleto: 'Boleto' };
const NOBODY: Customer = { name: '', email: '', cep: '', address: '', city: '', payment: 'pix' };

export function CheckoutPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { isLoading } = useGetProductsQuery();
  const [placeOrder, { isLoading: sending, error }] = usePlaceOrderMutation();
  const lines = useAppSelector(selectCartLines);
  const quantities = useAppSelector(selectQuantities);
  const count = useAppSelector(selectCartCount);
  const totals = useAppSelector(selectTotals);
  const couponCode = useAppSelector(selectCouponCode);
  const [customer, setCustomer] = useState(NOBODY);
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const form = useRef<HTMLFormElement>(null);
  // Tentar de novo depois de uma queda usa a mesma chave, e a API devolve o pedido que já existe.
  const attempt = useRef({ content: '', key: '' });

  if (lines.length === 0) {
    return (
      <main className="shop shop--note">
        <h1 className="cartaz">{isLoading ? 'Buscando o carrinho' : 'O carrinho está vazio'}</h1>
        {!isLoading && <Link to="/" className="botao">Voltar para a prateleira</Link>}
      </main>
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = validateCustomer(customer);
    setErrors(found);
    const [firstWrong] = Object.keys(found);
    if (firstWrong) return form.current?.querySelector<HTMLInputElement>(`[name="${firstWrong}"]`)?.focus();

    const request: OrderRequest = { items: lines.map(({ product, quantity }) => ({ sku: product.sku, quantity })), couponCode, customer };
    const content = JSON.stringify(request);
    if (attempt.current.content !== content) attempt.current = { content, key: crypto.randomUUID() };
    const order = await placeOrder({ request, idempotencyKey: attempt.current.key }).unwrap().catch(() => null);
    if (!order) return;
    dispatch(rememberOrder(order.id));
    dispatch(clearCart());
    navigate(`/pedido/${order.id}`);
  };

  const change = (field: keyof Customer) => ({ target }: ChangeEvent<HTMLInputElement>) =>
    setCustomer((now) => ({ ...now, [field]: field === 'cep' ? formatCep(target.value) : target.value }));

  const field = (name: keyof Customer, label: string, props: InputHTMLAttributes<HTMLInputElement>) => (
    <div className="campo">
      <label htmlFor={`field-${name}`}>{label}</label>
      <input id={`field-${name}`} name={name} value={customer[name]} onChange={change(name)} aria-invalid={Boolean(errors[name])} aria-describedby={`${name}-wrong`} {...props} />
      <span id={`${name}-wrong`} className="campo__erro">{errors[name]}</span>
    </div>
  );

  return (
    <main className="shop">
      <div className="shop__head">
        <Link to="/" className="back">Voltar para a prateleira</Link>
        <h1 className="cartaz">Para onde vai?</h1>
        <p className="abre">
          {isDemo ? 'Esta é uma demonstração: nada é cobrado e nenhum dado sai do seu navegador.' : 'Nada é cobrado aqui: este projeto não processa pagamento.'}
        </p>
        <button type="button" className="botao botao--vidro" onClick={() => { setCustomer(SAMPLE_CUSTOMER); setErrors({}); }}>Preencher com um exemplo</button>
      </div>

      <form ref={form} className="delivery" onSubmit={submit} noValidate>
        {field('name', 'Nome completo', { autoComplete: 'name' })}
        {field('email', 'E-mail', { type: 'email', autoComplete: 'email' })}
        {field('cep', 'CEP', { inputMode: 'numeric', autoComplete: 'postal-code', placeholder: '00000-000' })}
        {field('city', 'Cidade', { autoComplete: 'address-level2' })}
        {field('address', 'Rua e número', { autoComplete: 'street-address' })}
        <fieldset className="delivery__payment">
          <legend>Como vai pagar</legend>
          <div className="seletor">
            {(Object.keys(PAYMENTS) as PaymentMethod[]).map((method) => (
              <label key={method}><input type="radio" name="payment" checked={customer.payment === method} onChange={() => setCustomer((now) => ({ ...now, payment: method }))} /><span>{PAYMENTS[method]}</span></label>
            ))}
          </div>
        </fieldset>
        <div className="delivery__send">
          <button type="submit" className="botao botao--grande" disabled={sending}>{sending ? 'Enviando' : `Confirmar pedido de ${formatPrice(totals.total)}`}</button>
          {error && <p className="campo__erro" role="alert">{explain(error)}</p>}
        </div>
      </form>

      <Showcase parts={quantities} count={count} totalCents={totals.total}>
        <section className="cart" aria-labelledby="summary-title">
          <h2 className="subtitulo" id="summary-title">O que vai</h2>
          <ul className="plain">
            {lines.map(({ product, quantity, lineTotal }) => <li key={product.sku}><span>{quantity} × {product.name}</span><span>{formatPrice(lineTotal)}</span></li>)}
          </ul>
          <CouponForm />
          <Totals {...totals} couponCode={couponCode} />
        </section>
      </Showcase>
    </main>
  );
}
