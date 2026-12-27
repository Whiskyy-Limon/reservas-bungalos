import { useEffect, useState } from 'react';
import api, { errorMessage } from '../../api/client';
import Spinner from '../../components/Spinner';
import Alert from '../../components/Alert';
import { formatDate, formatMoney } from '../../utils/format';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/stats')
      .then(({ data }) => setStats(data))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <Alert>{error}</Alert>;
  if (!stats) return <Spinner />;

  const s = stats.bookingsByStatus;
  const cards = [
    { label: 'Ingresos cobrados', value: formatMoney(stats.revenue) },
    { label: 'Ocupación este mes', value: `${stats.occupancyThisMonth}%` },
    { label: 'Reservas confirmadas', value: s.confirmada || 0 },
    { label: 'Pendientes de pago', value: s.pendiente || 0 },
    { label: 'Canceladas', value: s.cancelada || 0 },
    { label: 'Clientes registrados', value: stats.clients },
  ];

  return (
    <>
      <div className="stats">
        {cards.map((c) => (
          <div key={c.label} className="card stat">
            <small>{c.label}</small>
            <strong>{c.value}</strong>
          </div>
        ))}
      </div>

      <h2 className="mt">Llegadas de los próximos 7 días</h2>
      {stats.upcomingCheckIns.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Llegada</th>
                <th>Bungaló</th>
                <th>Huésped</th>
                <th>Celular</th>
                <th>Noches</th>
              </tr>
            </thead>
            <tbody>
              {stats.upcomingCheckIns.map((b) => (
                <tr key={b._id}>
                  <td>{formatDate(b.checkIn)}</td>
                  <td>{b.bungalow?.name}</td>
                  <td>{b.user?.name}</td>
                  <td>{b.user?.phone || '—'}</td>
                  <td>{b.nights}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">No hay llegadas en los próximos 7 días.</p>
      )}
    </>
  );
}
