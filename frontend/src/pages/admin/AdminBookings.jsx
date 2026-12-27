import { useEffect, useState } from 'react';
import api, { errorMessage } from '../../api/client';
import Spinner from '../../components/Spinner';
import Alert from '../../components/Alert';
import StatusBadge from '../../components/StatusBadge';
import { formatDate, formatMoney, PAYMENT_LABELS, todayISO } from '../../utils/format';

const EMPTY = { status: '', bungalow: '', from: '', to: '', q: '' };

export default function AdminBookings() {
  const [filters, setFilters] = useState(EMPTY);
  const [applied, setApplied] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [bungalows, setBungalows] = useState([]);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const load = () => {
    const params = Object.fromEntries(Object.entries({ ...applied, page }).filter(([, v]) => v));
    api
      .get('/admin/bookings', { params })
      .then(({ data: d }) => setData(d))
      .catch((err) => setError(errorMessage(err)));
  };

  useEffect(() => {
    api.get('/bungalows', { params: { all: 'true' } }).then(({ data: d }) => setBungalows(d.items));
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [applied, page]);

  const apply = (e) => {
    e.preventDefault();
    setPage(1);
    setApplied(filters);
  };

  const cancel = async (b) => {
    if (!window.confirm(`¿Cancelar la reserva ${b.code} de ${b.user?.name}? Si está pagada se registrará el reembolso.`)) return;
    try {
      await api.patch(`/bookings/${b._id}/cancel`);
      setInfo(`Reserva ${b.code} cancelada`);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const set = (field) => (e) => setFilters({ ...filters, [field]: e.target.value });

  return (
    <>
      <form className="filters" onSubmit={apply}>
        <input placeholder="Código, nombre o correo" value={filters.q} onChange={set('q')} />
        <select value={filters.status} onChange={set('status')}>
          <option value="">Todos los estados</option>
          <option value="pendiente">Pendiente</option>
          <option value="confirmada">Confirmada</option>
          <option value="cancelada">Cancelada</option>
          <option value="expirada">Expirada</option>
        </select>
        <select value={filters.bungalow} onChange={set('bungalow')}>
          <option value="">Todos los bungalós</option>
          {bungalows.map((b) => (
            <option key={b._id} value={b._id}>
              {b.name}
            </option>
          ))}
        </select>
        <input type="date" value={filters.from} onChange={set('from')} aria-label="Desde" />
        <input type="date" value={filters.to} onChange={set('to')} aria-label="Hasta" />
        <button className="btn btn--primary btn--sm">Filtrar</button>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={() => {
            setFilters(EMPTY);
            setApplied(EMPTY);
            setPage(1);
          }}
        >
          Limpiar
        </button>
      </form>

      <Alert onClose={() => setError('')}>{error}</Alert>
      <Alert type="success" onClose={() => setInfo('')}>
        {info}
      </Alert>

      {!data ? (
        <Spinner />
      ) : (
        <>
          <p className="muted small">{data.total} reservas encontradas</p>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Huésped</th>
                  <th>Bungaló</th>
                  <th>Fechas</th>
                  <th>Total</th>
                  <th>Pago</th>
                  <th>Estado</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.items.map((b) => (
                  <tr key={b._id}>
                    <td>
                      <code>{b.code}</code>
                    </td>
                    <td>
                      {b.user?.name}
                      <br />
                      <small className="muted">{b.user?.email}</small>
                    </td>
                    <td>{b.bungalow?.name}</td>
                    <td>
                      {formatDate(b.checkIn, { day: 'numeric', month: 'short' })} →{' '}
                      {formatDate(b.checkOut, { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td>{formatMoney(b.totalPrice)}</td>
                    <td>{PAYMENT_LABELS[b.payment.status]}</td>
                    <td>
                      <StatusBadge status={b.status} />
                    </td>
                    <td>
                      {['pendiente', 'confirmada'].includes(b.status) && b.checkOut.slice(0, 10) > todayISO() && (
                        <button type="button" className="btn btn--danger btn--sm" onClick={() => cancel(b)}>
                          Cancelar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.pages > 1 && (
            <div className="pager">
              <button type="button" className="btn btn--ghost btn--sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                ‹ Anterior
              </button>
              <span>
                Página {data.page} de {data.pages}
              </span>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                disabled={page >= data.pages}
                onClick={() => setPage(page + 1)}
              >
                Siguiente ›
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
