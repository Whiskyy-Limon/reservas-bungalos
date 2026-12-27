import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errorMessage } from '../api/client';
import Spinner from '../components/Spinner';
import Alert from '../components/Alert';
import StatusBadge from '../components/StatusBadge';
import { formatDate, formatMoney } from '../utils/format';

const TEST_CARDS = [
  { number: '4242 4242 4242 4242', result: 'se aprueba' },
  { number: '4000 0000 0000 0002', result: 'se rechaza' },
  { number: '4000 0000 0000 9995', result: 'fondos insuficientes' },
];

const formatCard = (v) => v.replace(/\D/g, '').slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ');
const formatExpiry = (v) => {
  const digits = v.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
};

function useCountdown(until) {
  const [left, setLeft] = useState(() => (until ? new Date(until) - Date.now() : 0));
  useEffect(() => {
    if (!until) return undefined;
    const timer = setInterval(() => setLeft(new Date(until) - Date.now()), 1000);
    return () => clearInterval(timer);
  }, [until]);
  return Math.max(0, left);
}

export default function Payment() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [card, setCard] = useState({ cardNumber: '', cardName: '', expiry: '', cvv: '' });
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/bookings/${id}`)
      .then(({ data }) => setBooking(data.item))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  const left = useCountdown(booking?.status === 'pendiente' ? booking.holdExpiresAt : null);
  const minutes = String(Math.floor(left / 60000)).padStart(2, '0');
  const seconds = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');

  if (loading) return <Spinner />;
  if (!booking) {
    return (
      <div className="container section narrow">
        <Alert>{error}</Alert>
        <Link to="/mis-reservas">Ir a mis reservas</Link>
      </div>
    );
  }

  const pay = async (e) => {
    e.preventDefault();
    setPaying(true);
    setError('');
    try {
      const { data } = await api.post(`/bookings/${id}/pay`, card);
      setBooking(data.item);
    } catch (err) {
      setError(errorMessage(err));
      if (err?.response?.status === 410) setBooking({ ...booking, status: 'expirada' });
    } finally {
      setPaying(false);
    }
  };

  const expired = booking.status === 'expirada' || (booking.status === 'pendiente' && left === 0);

  return (
    <div className="container section narrow">
      <div className="card summary-card">
        <div className="summary-card__head">
          <div>
            <small className="muted">Reserva {booking.code}</small>
            <h1>{booking.bungalow.name}</h1>
          </div>
          <StatusBadge status={expired ? 'expirada' : booking.status} />
        </div>
        <dl className="facts">
          <div>
            <dt>Llegada</dt>
            <dd>{formatDate(booking.checkIn)}</dd>
          </div>
          <div>
            <dt>Salida</dt>
            <dd>{formatDate(booking.checkOut)}</dd>
          </div>
          <div>
            <dt>Huéspedes</dt>
            <dd>{booking.guests}</dd>
          </div>
          <div>
            <dt>Total ({booking.nights} noches)</dt>
            <dd className="price">{formatMoney(booking.totalPrice)}</dd>
          </div>
        </dl>
      </div>

      {booking.status === 'confirmada' && (
        <div className="card success">
          <h2>¡Reserva confirmada! 🎉</h2>
          <p>
            Pagaste {formatMoney(booking.totalPrice)} con {booking.payment.brand} terminada en {booking.payment.last4}.
          </p>
          <p className="muted small">Operación {booking.payment.transactionId} (pago simulado, no se cobró dinero real).</p>
          <Link to="/mis-reservas" className="btn btn--primary">
            Ver mis reservas
          </Link>
        </div>
      )}

      {expired && (
        <div className="card">
          <h2>Se acabó el tiempo para pagar</h2>
          <p>Las fechas se liberaron. Puedes volver a reservarlas si siguen libres.</p>
          <Link to={`/bungalos/${booking.bungalow._id}`} className="btn btn--primary">
            Volver a reservar
          </Link>
        </div>
      )}

      {booking.status === 'cancelada' && (
        <div className="card">
          <h2>Esta reserva fue cancelada</h2>
          <Link to="/">Buscar otras fechas</Link>
        </div>
      )}

      {booking.status === 'pendiente' && !expired && (
        <form className="card pay-form" onSubmit={pay}>
          <div className="pay-form__head">
            <h2>Pago con tarjeta</h2>
            <span className="timer">
              Fechas apartadas por {minutes}:{seconds}
            </span>
          </div>
          <div className="notice">
            <strong>Pago simulado.</strong> No uses una tarjeta real. Prueba con:
            <ul>
              {TEST_CARDS.map((c) => (
                <li key={c.number}>
                  <button
                    type="button"
                    className="link"
                    onClick={() => setCard({ cardNumber: c.number, cardName: 'Cliente Demo', expiry: '12/30', cvv: '123' })}
                  >
                    {c.number}
                  </button>{' '}
                  → {c.result}
                </li>
              ))}
            </ul>
          </div>
          <label>
            Número de tarjeta
            <input
              inputMode="numeric"
              autoComplete="off"
              placeholder="4242 4242 4242 4242"
              value={card.cardNumber}
              onChange={(e) => setCard({ ...card, cardNumber: formatCard(e.target.value) })}
              required
            />
          </label>
          <label>
            Nombre del titular
            <input
              autoComplete="off"
              value={card.cardName}
              onChange={(e) => setCard({ ...card, cardName: e.target.value })}
              required
            />
          </label>
          <div className="row">
            <label>
              Vencimiento
              <input
                inputMode="numeric"
                placeholder="MM/AA"
                value={card.expiry}
                onChange={(e) => setCard({ ...card, expiry: formatExpiry(e.target.value) })}
                required
              />
            </label>
            <label>
              CVV
              <input
                inputMode="numeric"
                autoComplete="off"
                maxLength="4"
                value={card.cvv}
                onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, '') })}
                required
              />
            </label>
          </div>
          <Alert onClose={() => setError('')}>{error}</Alert>
          <button className="btn btn--primary btn--block" disabled={paying}>
            {paying ? 'Procesando pago…' : `Pagar ${formatMoney(booking.totalPrice)}`}
          </button>
        </form>
      )}
    </div>
  );
}
