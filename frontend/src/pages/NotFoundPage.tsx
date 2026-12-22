import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <main className="shop shop--note">
      <h1 className="cartaz">Esta página não existe</h1>
      <Link to="/" className="botao">Voltar para a loja</Link>
    </main>
  );
}
