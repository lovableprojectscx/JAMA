import { useEffect, useState } from 'react';
import { obtenerPedidosPorConfirmar } from '../api.js';

function formatearPrecio(valor) {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(valor);
}

export default function PedidosPantalla({ token }) {
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  async function cargar() {
    setCargando(true);
    setError(null);
    try {
      const datos = await obtenerPedidosPorConfirmar(token);
      setPedidos(datos);
    } catch {
      setError('No pudimos cargar los pedidos en espera.');
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="panel-pantalla">
      <h1 className="panel-pantalla__titulo">Pedidos</h1>

      <div className="panel-aviso panel-aviso--republicar" style={{ marginBottom: '16px' }}>
        <span>
          <strong>Cobro centralizado por JAMA (Concierge):</strong> JAMA recibe el pago Yape del cliente, descuenta
          automáticamente tu stock al confirmarlo y te avisa por WhatsApp para que entregues la ración con el código.
        </span>
      </div>

      <h2 className="panel-pantalla__subtitulo">Solicitudes en espera de validación por JAMA</h2>

      {cargando && <p className="panel-estado">Cargando...</p>}
      {!cargando && error && <p className="panel-estado panel-estado--error">{error}</p>}
      {!cargando && !error && pedidos.length === 0 && (
        <p className="panel-estado">No hay solicitudes pendientes de pago en este momento.</p>
      )}

      <div className="panel-lista">
        {pedidos.map((pedido) => (
          <article key={pedido.codigo} className="panel-tarjeta">
            <div className="panel-tarjeta__cabecera">
              <h2 className="panel-tarjeta__titulo">{pedido.codigo}</h2>
              <span className="panel-chip panel-chip--reservado">Por validar · {pedido.minutosRestantes} min</span>
            </div>
            <p className="panel-tarjeta__linea">{pedido.oferta.titulo}</p>
            <p className="panel-tarjeta__detalle">
              {formatearPrecio(pedido.precio)} · El stock se descuenta cuando JAMA confirme el Yape.
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
