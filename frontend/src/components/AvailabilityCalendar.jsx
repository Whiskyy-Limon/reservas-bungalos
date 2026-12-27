import { useMemo, useState } from 'react';
import { addDaysISO, todayISO } from '../utils/format';

const WEEKDAYS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];
const monthName = new Intl.DateTimeFormat('es-PE', { month: 'long', year: 'numeric', timeZone: 'UTC' });

function monthDays(year, month) {
  const first = new Date(Date.UTC(year, month, 1));
  const offset = (first.getUTCDay() + 6) % 7; // semana empieza en lunes
  const total = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells = Array(offset).fill(null);
  for (let d = 1; d <= total; d += 1) cells.push(new Date(Date.UTC(year, month, d)).toISOString().slice(0, 10));
  return cells;
}

// ¿Están libres todas las noches desde checkIn hasta el día anterior a checkOut?
function rangeIsFree(checkIn, checkOut, booked) {
  for (let d = checkIn; d < checkOut; d = addDaysISO(d, 1)) if (booked.has(d)) return false;
  return true;
}

/**
 * Calendario de dos meses. Los días tachados tienen la noche ocupada.
 * Primer clic: llegada. Segundo clic: salida (el día de salida puede estar ocupado,
 * porque el siguiente huésped llega ese mismo día).
 */
export default function AvailabilityCalendar({ bookedDates = [], value, onChange, maxNights = 30 }) {
  const booked = useMemo(() => new Set(bookedDates), [bookedDates]);
  const today = todayISO();
  const [cursor, setCursor] = useState(() => {
    const [y, m] = (value?.checkIn || today).split('-').map(Number);
    return { y, m: m - 1 };
  });
  const [hint, setHint] = useState('');

  const months = [cursor, { y: cursor.m === 11 ? cursor.y + 1 : cursor.y, m: (cursor.m + 1) % 12 }];
  const { checkIn, checkOut } = value || {};
  const canGoBack = cursor.y > Number(today.slice(0, 4)) || cursor.m > Number(today.slice(5, 7)) - 1;

  const move = (delta) =>
    setCursor(({ y, m }) => {
      const next = m + delta;
      return { y: y + Math.floor(next / 12), m: ((next % 12) + 12) % 12 };
    });

  function pick(day) {
    setHint('');
    const choosingCheckOut = checkIn && !checkOut && day > checkIn;
    if (choosingCheckOut) {
      const tooLong = (new Date(day) - new Date(checkIn)) / 86400000 > maxNights;
      if (rangeIsFree(checkIn, day, booked) && !tooLong) {
        onChange({ checkIn, checkOut: day });
        return;
      }
      // El rango no sirve: si el día está libre, se toma como una nueva llegada.
      const reason = tooLong ? `Puedes reservar como máximo ${maxNights} noches` : 'Entre esas fechas hay noches ocupadas';
      if (booked.has(day)) {
        setHint(`${reason}. Elige otra fecha de salida.`);
      } else {
        setHint(`${reason}, así que tomé este día como tu nueva llegada.`);
        onChange({ checkIn: day, checkOut: '' });
      }
      return;
    }
    if (booked.has(day)) {
      setHint('Esa noche ya está ocupada.');
      return;
    }
    onChange({ checkIn: day, checkOut: '' });
  }

  function dayClass(day) {
    const classes = ['cal__day'];
    if (day < today) classes.push('is-past');
    if (booked.has(day)) classes.push('is-booked');
    if (day === today) classes.push('is-today');
    if (day === checkIn) classes.push('is-start');
    if (day === checkOut) classes.push('is-end');
    if (checkIn && checkOut && day > checkIn && day < checkOut) classes.push('is-between');
    return classes.join(' ');
  }

  return (
    <div className="cal">
      <div className="cal__nav">
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => move(-1)} disabled={!canGoBack}>
          ‹ Anterior
        </button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => move(1)}>
          Siguiente ›
        </button>
      </div>
      <div className="cal__months">
        {months.map(({ y, m }) => (
          <div key={`${y}-${m}`} className="cal__month">
            <h4>{monthName.format(new Date(Date.UTC(y, m, 1)))}</h4>
            <div className="cal__grid">
              {WEEKDAYS.map((w) => (
                <span key={w} className="cal__weekday">
                  {w}
                </span>
              ))}
              {monthDays(y, m).map((day, i) =>
                day ? (
                  <button
                    key={day}
                    type="button"
                    className={dayClass(day)}
                    disabled={day < today}
                    onClick={() => pick(day)}
                    aria-label={`${day}${booked.has(day) ? ' ocupado' : ''}`}
                  >
                    {Number(day.slice(8))}
                  </button>
                ) : (
                  <span key={`empty-${i}`} />
                )
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="cal__legend">
        <span><i className="dot dot--free" /> Libre</span>
        <span><i className="dot dot--booked" /> Ocupado</span>
        <span><i className="dot dot--selected" /> Tu estadía</span>
      </div>
      {hint && <p className="cal__hint">{hint}</p>}
    </div>
  );
}
