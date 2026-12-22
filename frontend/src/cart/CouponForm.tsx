import { useState, type FormEvent } from 'react';
import { findCoupon } from '../lib/pricing';
import { useAppDispatch, useAppSelector } from '../store';
import { applyCoupon, removeCoupon } from '../store/cartSlice';
import { selectCoupon, selectCouponPending } from '../store/selectors';

export function CouponForm() {
  const dispatch = useAppDispatch();
  const coupon = useAppSelector(selectCoupon);
  const pending = useAppSelector(selectCouponPending);
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!findCoupon(code)) return setWrong(true);
    dispatch(applyCoupon(code));
    setCode('');
    setWrong(false);
  };

  if (coupon) {
    return (
      <p className="coupon coupon--on">
        <span><strong>{coupon.code}</strong>, {coupon.description}.{pending && ' O carrinho ainda não chegou lá.'}</span>
        <button type="button" className="link" onClick={() => dispatch(removeCoupon())}>Tirar cupom</button>
      </p>
    );
  }
  return (
    <form className="coupon" onSubmit={submit} noValidate>
      <label className="campo">Cupom
        <input value={code} onChange={(event) => { setCode(event.target.value); setWrong(false); }} aria-invalid={wrong} aria-describedby="coupon-help" autoComplete="off" />
      </label>
      <button type="submit" className="botao botao--vidro">Aplicar</button>
      <p id="coupon-help" className={wrong ? 'campo__erro' : 'menor apagado'} role={wrong ? 'alert' : undefined}>
        {wrong ? 'Este cupom não existe. ' : ''}Vale CORUJA10, BEMVINDO20 ou FRETEGRATIS.
      </p>
    </form>
  );
}
