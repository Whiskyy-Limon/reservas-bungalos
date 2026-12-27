import { Link } from 'react-router-dom';
import { formatMoney } from '../utils/format';

export default function BungalowCard({ bungalow, search = '' }) {
  return (
    <article className="card bungalow-card">
      <Link to={`/bungalos/${bungalow._id}${search}`} className="bungalow-card__img">
        <img src={bungalow.images?.[0] || '/bungalows/palto.svg'} alt={bungalow.name} loading="lazy" />
      </Link>
      <div className="bungalow-card__body">
        <div className="bungalow-card__head">
          <h3>{bungalow.name}</h3>
          <p className="price">
            {formatMoney(bungalow.pricePerNight)} <span>/ noche</span>
          </p>
        </div>
        <p className="muted">
          {bungalow.capacity} huéspedes · {bungalow.bedrooms} dorm. · {bungalow.bathrooms} baño
          {bungalow.bathrooms === 1 ? '' : 's'}
        </p>
        <ul className="tags">
          {bungalow.amenities.slice(0, 4).map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
        <Link to={`/bungalos/${bungalow._id}${search}`} className="btn btn--primary btn--block">
          Ver disponibilidad
        </Link>
      </div>
    </article>
  );
}
