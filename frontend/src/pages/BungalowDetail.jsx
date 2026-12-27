import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import api, { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import AvailabilityCalendar from '../components/AvailabilityCalendar';
import Spinner from '../components/Spinner';
import Alert from '../components/Alert';
import { addDaysISO, formatDate, formatMoney, nightsBetween, todayISO } from '../utils/format';

export default function BungalowDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [bungalow, setBungalow] = useState(null);
  const [bookedDates, setBookedDates] = useState([]);
  const [stay, setStay] = useState({ checkIn: params.get('checkIn') || '', checkOut: params.get('checkOut') || '' });
  const [guests, setGuests] = useState(Number(params.get('guests')) || 2);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadAvailability = () =>
    api
      .get(`/bungalows/${id}/availability`, { params: { from: todayISO(), to: addDaysISO(todayISO(), 365) } })
      .then(({ data }) => setBookedDates(data.bookedDates));

  useEffect(() => {
    Promise.all([api.get(`/bungalows/${id}`).then(({ data }) => setBungalow(data.item)), loadAvailability()])
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) return <Spinner />;
  if (!bungalow) {
    return (
      <div className="container section">
        <Alert>{error || 'Bungaló no encontrado'}</Alert>
        <Link to="/">Volver al inicio</Link>
      </div>
    );
  }

  const nights = nightsBetween(stay.checkIn, stay.checkOut);
  const total = nights * bungalow.pricePerNight;

  const reserve = async () => {
    if (!user) {
      navigate('/login', { state: { from: { pathname: `/bungalos/${id}` } } });
      return;
    }
    setSaving(true);
    setError('');
    try {
      const { data } = await api.post('/bookings', { bungalowId: id, ...stay, guests, notes: notes || undefined });
      navigate(`/reservas/${data.item._id}/pagar`);
    } catch (err) {
      setError(errorMessage(err));
      if (err?.response?.status === 409) {
        setStay({ checkIn: '', checkOut: '' });
        loadAvailability();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container section detail">
      <Link to="/" className="back">
        ‹ Todos los bungalós
      </Link>
      <div className="detail__layout">
        <div>
          <img className="detail__img" src={bungalow.images?.[0] || '/bungalows/palto.svg'} alt={bungalow.name} />
          <h1>{bungalow.name}</h1>
          <p className="muted">
            Hasta {bungalow.capacity} huéspedes · {bungalow.bedrooms} dormitorio{bungalow.bedrooms === 1 ? '' : 's'} ·{' '}
            {bungalow.bathrooms} baño{bungalow.bathrooms === 1 ? '' : 's'}
          </p>
          <p>{bungalow.description}</p>
          <ul className="tags">
            {bungalow.amenities.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>

          <h2 className="mt">Elige tus fechas</h2>
          <AvailabilityCalendar bookedDates={bookedDates} value={stay} onChange={setStay} />
        </div>

        <aside className="card booking-box">
          <p className="price price--lg">
            {formatMoney(bungalow.pricePerNight)} <span>/ noche</span>
          </p>
          <div className="booking-box__dates">
            <div>
              <small>Llegada</small>
              <strong>{stay.checkIn ? formatDate(stay.checkIn) : 'Elige en el calendario'}</strong>
            </div>
            <div>
              <small>Salida</small>
              <strong>{stay.checkOut ? formatDate(stay.checkOut) : '—'}</strong>
            </div>
          </div>
          <label>
            Huéspedes
            <select value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
              {Array.from({ length: bungalow.capacity }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'huésped' : 'huéspedes'}
                </option>
              ))}
            </select>
          </label>
          <label>
            Notas para el anfitrión (opcional)
            <textarea rows="2" maxLength="500" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>
          {nights > 0 && (
            <div className="summary">
              <span>
                {formatMoney(bungalow.pricePerNight)} × {nights} {nights === 1 ? 'noche' : 'noches'}
              </span>
              <strong>{formatMoney(total)}</strong>
            </div>
          )}
          <Alert onClose={() => setError('')}>{error}</Alert>
          <button
            type="button"
            className="btn btn--primary btn--block"
            disabled={!nights || saving}
            onClick={reserve}
          >
            {saving ? 'Reservando…' : user ? 'Reservar y pagar' : 'Inicia sesión para reservar'}
          </button>
          <p className="muted small">Al reservar, las fechas quedan apartadas por unos minutos mientras pagas.</p>
        </aside>
      </div>
    </div>
  );
}
