import { useState, useEffect } from 'react';
import { Clock3, Ticket } from 'lucide-react';
import { calcularTiempoRestante } from '../compartido/reserva-activa.js';

export default function BarraReservaActiva({ reserva, onAbrir, onExpirada }) {
  const [ahoraMs, setAhoraMs] = useState(() => Date.now());

  useEffect(() => {
    if (!reserva?.expiraEn) return undefined;
    const id = setInterval(() => {
      const ahora = Date.now();
      setAhoraMs(ahora);
      if (calcularTiempoRestante(reserva.expiraEn, ahora).vencido) {
        onExpirada?.();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [reserva?.expiraEn, onExpirada]);

  if (!reserva?.codigo) return null;
  const tiempo = calcularTiempoRestante(reserva.expiraEn, ahoraMs);
  if (tiempo.vencido) return null;

  return (
    <div className="barra-reserva-activa">
      <button type="button" className="barra-reserva-activa__btn press" onClick={onAbrir}>
        <span className="barra-reserva-activa__izq">
          <Ticket size={18} aria-hidden="true" />
          <span>
            Tu reserva: <strong>{reserva.codigo}</strong>
          </span>
        </span>
        <span className="barra-reserva-activa__der">
          <Clock3 size={14} aria-hidden="true" />
          <span>{tiempo.texto}</span>
          <span className="barra-reserva-activa__ver">Ver</span>
        </span>
      </button>
    </div>
  );
}
