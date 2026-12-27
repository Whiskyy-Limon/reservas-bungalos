import { useEffect, useState } from 'react';
import api, { errorMessage } from '../../api/client';
import Spinner from '../../components/Spinner';
import Alert from '../../components/Alert';
import { formatMoney } from '../../utils/format';

const SAMPLE_IMAGES = ['/bungalows/molle.svg', '/bungalows/lucuma.svg', '/bungalows/palto.svg', '/bungalows/huarango.svg'];

const EMPTY = {
  name: '',
  description: '',
  capacity: 2,
  bedrooms: 1,
  bathrooms: 1,
  pricePerNight: 200,
  amenities: '',
  image: SAMPLE_IMAGES[0],
  isActive: true,
};

function toForm(b) {
  return {
    name: b.name,
    description: b.description,
    capacity: b.capacity,
    bedrooms: b.bedrooms,
    bathrooms: b.bathrooms,
    pricePerNight: b.pricePerNight,
    amenities: b.amenities.join(', '),
    image: b.images?.[0] || '',
    isActive: b.isActive,
  };
}

function toPayload(f) {
  return {
    name: f.name,
    description: f.description,
    capacity: Number(f.capacity),
    bedrooms: Number(f.bedrooms),
    bathrooms: Number(f.bathrooms),
    pricePerNight: Number(f.pricePerNight),
    amenities: f.amenities
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean),
    images: f.image ? [f.image.trim()] : [],
    isActive: f.isActive,
  };
}

export default function AdminBungalows() {
  const [items, setItems] = useState(null);
  const [editing, setEditing] = useState(null); // null = cerrado, 'new' = nuevo, o el _id
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () =>
    api
      .get('/bungalows', { params: { all: 'true' } })
      .then(({ data }) => setItems(data.items))
      .catch((err) => setError(errorMessage(err)));

  useEffect(() => {
    load();
  }, []);

  const open = (b) => {
    setError('');
    setEditing(b ? b._id : 'new');
    setForm(b ? toForm(b) : EMPTY);
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editing === 'new') await api.post('/bungalows', toPayload(form));
      else await api.put(`/bungalows/${editing}`, toPayload(form));
      setInfo(editing === 'new' ? 'Bungaló creado' : 'Cambios guardados');
      setEditing(null);
      load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (b) => {
    try {
      await api.put(`/bungalows/${b._id}`, { isActive: !b.isActive });
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const remove = async (b) => {
    if (!window.confirm(`¿Eliminar ${b.name}?`)) return;
    try {
      const { data } = await api.delete(`/bungalows/${b._id}`);
      setInfo(data.message);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const set = (field) => (e) =>
    setForm({ ...form, [field]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  if (!items) return error ? <Alert>{error}</Alert> : <Spinner />;

  return (
    <>
      <div className="section__head">
        <p className="muted">{items.length} bungalós</p>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => open(null)}>
          + Nuevo bungaló
        </button>
      </div>
      <Alert onClose={() => setError('')}>{!editing && error}</Alert>
      <Alert type="success" onClose={() => setInfo('')}>
        {info}
      </Alert>

      {editing && (
        <form className="card admin-form" onSubmit={save}>
          <h2>{editing === 'new' ? 'Nuevo bungaló' : 'Editar bungaló'}</h2>
          <label>
            Nombre
            <input value={form.name} onChange={set('name')} required minLength="3" />
          </label>
          <label>
            Descripción
            <textarea rows="3" value={form.description} onChange={set('description')} required minLength="10" />
          </label>
          <div className="row row--4">
            <label>
              Capacidad
              <input type="number" min="1" max="20" value={form.capacity} onChange={set('capacity')} required />
            </label>
            <label>
              Dormitorios
              <input type="number" min="0" max="10" value={form.bedrooms} onChange={set('bedrooms')} />
            </label>
            <label>
              Baños
              <input type="number" min="0" max="10" value={form.bathrooms} onChange={set('bathrooms')} />
            </label>
            <label>
              Precio por noche (S/)
              <input type="number" min="1" step="1" value={form.pricePerNight} onChange={set('pricePerNight')} required />
            </label>
          </div>
          <label>
            Comodidades (separadas por comas)
            <input value={form.amenities} onChange={set('amenities')} placeholder="Wifi, Parrilla, Cochera" />
          </label>
          <label>
            Imagen (URL o una de ejemplo)
            <input value={form.image} onChange={set('image')} list="sample-images" />
            <datalist id="sample-images">
              {SAMPLE_IMAGES.map((src) => (
                <option key={src} value={src} />
              ))}
            </datalist>
          </label>
          <label className="check">
            <input type="checkbox" checked={form.isActive} onChange={set('isActive')} /> Visible para los clientes
          </label>
          <Alert onClose={() => setError('')}>{error}</Alert>
          <div className="row-actions">
            <button className="btn btn--primary" disabled={saving}>
              {saving ? 'Guardando…' : 'Guardar'}
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => setEditing(null)}>
              Cerrar
            </button>
          </div>
        </form>
      )}

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Bungaló</th>
              <th>Capacidad</th>
              <th>Precio</th>
              <th>Estado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((b) => (
              <tr key={b._id}>
                <td className="with-thumb">
                  <img src={b.images?.[0] || '/bungalows/palto.svg'} alt="" />
                  {b.name}
                </td>
                <td>{b.capacity}</td>
                <td>{formatMoney(b.pricePerNight)}</td>
                <td>
                  <span className={`badge ${b.isActive ? 'badge--confirmada' : 'badge--expirada'}`}>
                    {b.isActive ? 'Visible' : 'Oculto'}
                  </span>
                </td>
                <td className="row-actions">
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => open(b)}>
                    Editar
                  </button>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => toggle(b)}>
                    {b.isActive ? 'Ocultar' : 'Mostrar'}
                  </button>
                  <button type="button" className="btn btn--danger btn--sm" onClick={() => remove(b)}>
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
