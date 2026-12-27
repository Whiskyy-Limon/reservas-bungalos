import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container section narrow center">
      <h1>Página no encontrada</h1>
      <p>La dirección que buscas no existe.</p>
      <Link to="/" className="btn btn--primary">
        Volver al inicio
      </Link>
    </div>
  );
}
