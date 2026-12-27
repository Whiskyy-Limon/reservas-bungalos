import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api/client';
import Spinner from '../components/Spinner';
import Alert from '../components/Alert';
import StatusBadge from '../components/StatusBadge';
import { formatDate, formatMoney, PAYMENT_LABELS, todayISO } from '../utils/format';

export default function MyBookings() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const load = () =>
    api
      .get('/bookings/mine')
      .then(({ data }) => setItems(data.items))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const cancel = async (booking) => {
    if (!window.confirm(`¿Cancelar la reserva ${booking.code}?`)) return;
    setError('');
    try {
      const { data } = await api.patch(`/bookings/${booking._id}/cancel`);
      setInfo(
        data.item.payment.status === 'reembolsado'
          ? 'Reserva cancelada. El reembolso simulado quedó registrado.'
          : 'Reserva cancelada.'
      );
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  if (loading) return <Spinner />;

  const today = todayISO();
  const upcoming = items.filter((b) => b.checkOut.slice(0, 10) > today && ['pendiente', 'confirmada'].includes(b.status));
  const others = items.filter((b) => !upcoming.includes(b));

  const renderList = (list) =>
    list.map((b) => (
      <article key={b._id} className="card booking-row">
        <img src={b.bungalow?.images?.[0] || '/bungalows/palto.svg'} alt="" />
        <div className="booking-row__info">
          <div className="booking-row__title">
            <h3>{b.bungalow?.name}</h3>
            <StatusBadge status={b.status} />
          </div>
          <p>
            {formatDate(b.checkIn)} → {formatDate(b.checkOut)} · {b.nights} noches · {b.guests} huéspedes
          </p>
          <p className="muted small">
            Código {b.code} · {formatMoney(b.totalPrice)} · {PAYMENT_LABELS[b.payment.status]}
            {b.payment.last4 ? ` (•••• ${b.payment.last4})` : ''}
          </p>
        </div>
        <div className="booking-row__actions">
          {b.status === 'pendiente' && (
            <Link className="btn btn--primary btn--sm" to={`/reservas/${b._id}/pagar`}>
              Pagar
            </Link>
          )}
          {['pendiente', 'confirmada'].includes(b.status) && b.checkOut.slice(0, 10) > today && (
            <button type="button" className="btn btn--danger btn--sm" onClick={() => cancel(b)}>
              Cancelar
            </button>
          )}
        </div>
      </article>
    ));

  return (
    <div className="container section">
      <h1>Mis reservas</h1>
      <Alert onClose={() => setError('')}>{error}</Alert>
      <Alert type="success" onClose={() => setInfo('')}>
        {info}
      </Alert>
      {!items.length && (
        <p className="empty">
          Todavía no tienes reservas. <Link to="/">Elige un bungaló</Link>
        </p>
      )}
      {upcoming.length > 0 && (
        <>
          <h2>Próximas</h2>
          <div className="stack">{renderList(upcoming)}</div>
        </>
      )}
      {others.length > 0 && (
        <>
          <h2 className="mt">Historial</h2>
          <div className="stack">{renderList(others)}</div>
        </>
      )}
      <p className="muted small mt">Puedes cancelar sin costo hasta 2 días antes de tu llegada.</p>
    </div>
  );
}
