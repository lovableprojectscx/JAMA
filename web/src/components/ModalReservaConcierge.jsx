import { useState, useEffect } from 'react';
import {
  Check,
  Clock3,
  Compass,
  Copy,
  MapPin,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Store,
  X,
} from 'lucide-react';
import { calcularTiempoRestante } from '../compartido/reserva-activa.js';

function formatearPrecio(valor) {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(Number(valor || 0));
}

function formatearHora(fechaIso) {
  if (!fechaIso) return '';
  return new Date(fechaIso).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
}

function copiarTextoSeguro(texto) {
  if (navigator?.clipboard?.writeText) {
    return navigator.clipboard.writeText(texto).then(() => true).catch(() => fallbackCopiar(texto));
  }
  return Promise.resolve(fallbackCopiar(texto));
}

function fallbackCopiar(texto) {
  try {
    const area = document.createElement('textarea');
    area.value = texto;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export default function ModalReservaConcierge({
  ofertaPendiente,
  confirmacion,
  cargando = false,
  errorConfirmacion = null,
  onConfirmarPedido,
  onCerrar,
  onDescartarReserva,
}) {
  const [copiadoYape, setCopiadoYape] = useState(false);
  const [ahoraMs, setAhoraMs] = useState(() => Date.now());

  useEffect(() => {
    if (!confirmacion?.expiraEn) return undefined;
    const id = setInterval(() => setAhoraMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [confirmacion?.expiraEn]);

  if (!ofertaPendiente && !confirmacion) return null;

  async function handleCopiarYape(numero) {
    const ok = await copiarTextoSeguro(numero);
    if (ok) {
      setCopiadoYape(true);
      setTimeout(() => setCopiadoYape(false), 2000);
    }
  }

  // Vista 1: Confirmación previa antes de disparar POST /pedidos
  if (ofertaPendiente && !confirmacion) {
    const precio = ofertaPendiente.precioVigente ?? ofertaPendiente.precioOferta;
    const nombreLocal = ofertaPendiente.negocioNombre || 'Comercio afiliado';
    const direccionLocal = ofertaPendiente.negocioDireccion || 'Centro, Huamanga';

    return (
      <div className="modal-confirmacion-overlay" onClick={onCerrar} role="dialog" aria-modal="true">
        <div className="modal-confirmacion modal-confirmacion--compacto" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="modal-confirmacion__cerrar"
            onClick={onCerrar}
            aria-label="Cerrar resumen"
          >
            <X size={20} />
          </button>

          <div className="modal-previa__cabecera">
            <span className="modal-previa__badge">Confirma tu pedido</span>
            <h2 className="modal-confirmacion__titulo">{ofertaPendiente.titulo}</h2>
            {ofertaPendiente.descripcion && (
              <p className="modal-previa__desc">{ofertaPendiente.descripcion}</p>
            )}
          </div>

          <div className="modal-previa__ficha">
            {ofertaPendiente.fotoUrl ? (
              <img src={ofertaPendiente.fotoUrl} alt={ofertaPendiente.titulo} className="modal-previa__foto" />
            ) : (
              <div className="modal-previa__foto modal-previa__foto--placeholder">
                <ShoppingBag size={24} />
              </div>
            )}
            <div className="modal-previa__datos">
              <div className="modal-previa__precio-row">
                <strong className="modal-previa__precio">{formatearPrecio(precio)}</strong>
                {ofertaPendiente.precioCarta > precio && (
                  <span className="modal-previa__tachado">{formatearPrecio(ofertaPendiente.precioCarta)}</span>
                )}
              </div>
              <p className="modal-previa__linea">
                <Store size={13} aria-hidden="true" /> {nombreLocal}
              </p>
              <p className="modal-previa__linea">
                <MapPin size={13} aria-hidden="true" /> {direccionLocal}
              </p>
              <p className="modal-previa__linea">
                <Clock3 size={13} aria-hidden="true" /> Recojo hasta {formatearHora(ofertaPendiente.horaLimite)} ·{' '}
                <strong>{ofertaPendiente.stock} disponibles</strong>
              </p>
            </div>
          </div>

          <div className="modal-previa__aviso">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>
              El código dura <strong>30 minutos</strong>. La unidad se descuenta cuando JAMA valida tu pago por <strong>Yape</strong>. Hasta entonces puede agotarse.
            </span>
          </div>

          {errorConfirmacion && <div className="aviso aviso--error">{errorConfirmacion}</div>}

          <div className="modal-previa__acciones">
            <button
              type="button"
              className="oferta-card__btn-pedir press"
              onClick={() => onConfirmarPedido(ofertaPendiente)}
              disabled={cargando}
            >
              {cargando ? 'Generando código...' : `Confirmar reserva · ${formatearPrecio(precio)}`}
            </button>
            <button type="button" className="modal-confirmacion__btn-listo" onClick={onCerrar} disabled={cargando}>
              Cancelar
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Vista 2: Reserva generada con cuenta regresiva en vivo
  const yapeNumero = confirmacion.pago?.yapeNumero || import.meta.env.VITE_JAMA_YAPE_NUMERO || '';
  const yapeTitular = confirmacion.pago?.yapeTitular || import.meta.env.VITE_JAMA_YAPE_TITULAR || 'JAMA Huamanga';
  const monto = Number(
    confirmacion.precio ?? confirmacion.oferta?.precioVigente ?? confirmacion.oferta?.precioOferta ?? 0
  );
  const tiempo = calcularTiempoRestante(confirmacion.expiraEn, ahoraMs);
  const nombreComercio = confirmacion.negocioNombre || confirmacion.oferta?.negocioNombre || 'Comercio afiliado';
  const dirComercio = confirmacion.negocioDireccion || confirmacion.oferta?.negocioDireccion || 'Centro, Huamanga';
  const enlaceMaps = confirmacion.enlaceMaps || confirmacion.oferta?.enlaceMaps || null;

  return (
    <div className="modal-confirmacion-overlay" onClick={onCerrar} role="dialog" aria-modal="true">
      <div className="modal-confirmacion modal-confirmacion--compacto" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-confirmacion__cerrar"
          onClick={onCerrar}
          aria-label="Minimizar reserva"
        >
          <X size={20} />
        </button>

        <div className="modal-confirmacion__cabecera modal-confirmacion__cabecera--compacta">
          <div className="modal-confirmacion__titulo-fila">
            <span className="modal-confirmacion__icono-mini">
              <Check size={16} />
            </span>
            <h2 className="modal-confirmacion__titulo">¡Reserva generada!</h2>
          </div>
          <div className={`modal-timer ${tiempo.vencido ? 'modal-timer--vencido' : ''}`}>
            <Clock3 size={14} aria-hidden="true" />
            {tiempo.vencido ? (
              <span>Reserva vencida · Genera un nuevo código</span>
            ) : (
              <span>
                Vence en <strong>{tiempo.texto}</strong> (hasta {formatearHora(confirmacion.expiraEn)})
              </span>
            )}
          </div>
        </div>

        {/* Paso 1: Paga con Yape a JAMA */}
        <div className="modal-confirmacion__paso-caja modal-confirmacion__paso-caja--yape">
          <div className="modal-confirmacion__paso-cabecera">
            <span className="modal-confirmacion__paso-badge">Paso 1</span>
            <span className="modal-confirmacion__paso-titulo">Yapea {formatearPrecio(monto)} a JAMA</span>
          </div>
          <div className="modal-confirmacion__yape-datos">
            <div className="modal-confirmacion__yape-fila">
              <span>Yape / Plin:</span>
              <div className="modal-confirmacion__yape-copiar">
                <strong>{yapeNumero || 'Consultar por WhatsApp'}</strong>
                {yapeNumero && (
                  <button
                    type="button"
                    onClick={() => handleCopiarYape(yapeNumero)}
                    className="modal-confirmacion__btn-copiar"
                    title="Copiar número"
                  >
                    {copiadoYape ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiadoYape ? '¡Copiado!' : 'Copiar'}</span>
                  </button>
                )}
              </div>
            </div>
            <div className="modal-confirmacion__yape-fila">
              <span>Titular:</span>
              <strong>{yapeTitular}</strong>
            </div>
          </div>
        </div>

        {/* Paso 2: Envía tu comprobante por WhatsApp a JAMA (manual, tras yapear) */}
        <div className="modal-confirmacion__paso-caja">
          <div className="modal-confirmacion__paso-cabecera">
            <span className="modal-confirmacion__paso-badge">Paso 2</span>
            <span className="modal-confirmacion__paso-titulo">Envía tu captura por WhatsApp</span>
          </div>
          <a
            className="modal-confirmacion__btn-wa press"
            href={confirmacion.enlaceWhatsapp}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={18} />
            <span>Enviar constancia por WhatsApp</span>
          </a>
        </div>

        {/* Paso 3: Código de recojo y dirección */}
        <div className="modal-confirmacion__paso-caja modal-confirmacion__paso-caja--recojo">
          <div className="modal-confirmacion__paso-cabecera">
            <span className="modal-confirmacion__paso-badge">Paso 3</span>
            <span className="modal-confirmacion__paso-titulo">Recoge en tienda con tu código</span>
          </div>
          <div className="modal-confirmacion__codigo-caja modal-confirmacion__codigo-caja--compacta">
            <span className="modal-confirmacion__codigo-etiqueta">Código de recojo</span>
            <div className="modal-confirmacion__codigo-valor">{confirmacion.codigo}</div>
          </div>
          <div className="modal-confirmacion__comercio-ficha" style={{ margin: 0 }}>
            <div className="modal-confirmacion__comercio-icono">
              <Store size={20} />
            </div>
            <div className="modal-confirmacion__comercio-info">
              <h4 className="modal-confirmacion__comercio-nombre">{nombreComercio}</h4>
              <p className="modal-confirmacion__comercio-dir">📍 {dirComercio}</p>
              <p className="modal-confirmacion__comercio-item">
                🛍️ <strong>{confirmacion.oferta?.titulo}</strong> · {formatearPrecio(monto)}
              </p>
            </div>
          </div>
          {enlaceMaps && (
            <a
              className="modal-confirmacion__btn-maps press"
              href={enlaceMaps}
              target="_blank"
              rel="noopener noreferrer"
              style={{ marginTop: 8 }}
            >
              <Compass size={16} />
              <span>Cómo llegar (Google Maps)</span>
            </a>
          )}
        </div>

        <div className="modal-confirmacion__pie-acciones">
          <button type="button" className="modal-confirmacion__btn-listo" onClick={onCerrar}>
            Minimizar (tu código sigue guardado)
          </button>
          {onDescartarReserva && (
            <button
              type="button"
              className="modal-confirmacion__btn-descartar"
              onClick={onDescartarReserva}
            >
              Ya recogí / Limpiar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
