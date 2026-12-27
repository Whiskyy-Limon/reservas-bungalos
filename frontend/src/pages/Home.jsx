import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { errorMessage } from '../api/client';
import BungalowCard from '../components/BungalowCard';
import Spinner from '../components/Spinner';
import Alert from '../components/Alert';
import { addDaysISO, todayISO } from '../utils/format';

export default function Home() {
  const [params, setParams] = useSearchParams();
  const [form, setForm] = useState({
    checkIn: params.get('checkIn') || '',
    checkOut: params.get('checkOut') || '',
    guests: params.get('guests') || '',
  });
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const query = Object.fromEntries([...params.entries()].filter(([, v]) => v));
  const searchString = params.toString() ? `?${params.toString()}` : '';
  const filtering = Boolean(query.checkIn || query.guests);

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .get('/bungalows', { params: query })
      .then(({ data }) => setItems(data.items))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const submit = (e) => {
    e.preventDefault();
    if ((form.checkIn && !form.checkOut) || (!form.checkIn && form.checkOut)) {
      setError('Elige la fecha de llegada y la de salida');
      return;
    }
    setParams(Object.fromEntries(Object.entries(form).filter(([, v]) => v)));
  };

  const clear = () => {
    setForm({ checkIn: '', checkOut: '', guests: '' });
    setParams({});
  };

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Tu escapada al campo empieza aquí</h1>
          <p>Bungalós entre árboles frutales, piscina y cielo despejado. Mira la disponibilidad y reserva en minutos.</p>
          <form className="search" onSubmit={submit}>
            <label>
              Llegada
              <input
                type="date"
                min={todayISO()}
                value={form.checkIn}
                onChange={(e) => setForm({ ...form, checkIn: e.target.value })}
              />
            </label>
            <label>
              Salida
              <input
                type="date"
                min={form.checkIn ? addDaysISO(form.checkIn, 1) : addDaysISO(todayISO(), 1)}
                value={form.checkOut}
                onChange={(e) => setForm({ ...form, checkOut: e.target.value })}
              />
            </label>
            <label>
              Huéspedes
              <input
                type="number"
                min="1"
                max="20"
                placeholder="2"
                value={form.guests}
                onChange={(e) => setForm({ ...form, guests: e.target.value })}
              />
            </label>
            <button className="btn btn--primary" type="submit">
              Buscar
            </button>
          </form>
        </div>
      </section>

      <section className="container section">
        <div className="section__head">
          <h2>{filtering ? 'Disponibles para tu búsqueda' : 'Nuestros bungalós'}</h2>
          {filtering && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={clear}>
              Quitar filtros
            </button>
          )}
        </div>
        <Alert onClose={() => setError('')}>{error}</Alert>
        {loading ? (
          <Spinner />
        ) : items.length ? (
          <div className="grid">
            {items.map((b) => (
              <BungalowCard key={b._id} bungalow={b} search={searchString} />
            ))}
          </div>
        ) : (
          <p className="empty">No hay bungalós libres con esos filtros. Prueba con otras fechas.</p>
        )}
      </section>
    </>
  );
}
