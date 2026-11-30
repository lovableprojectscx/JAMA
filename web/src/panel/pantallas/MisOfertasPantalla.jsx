import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { Edit3, RotateCcw, Clock, X, Calendar, ShoppingBag, Camera, Trash2 } from 'lucide-react';
import { obtenerMisOfertasDeHoy, obtenerTodasMisOfertas, cambiarEstadoOferta, editarOferta, subirFoto } from '../api.js';
import { optimizarImagenAWebp } from '../../compartido/optimizarImagen.js';
import { hhmmAFechaHoyIso, isoAHhmm, opcionesHoraLimiteHoy, presetsRecojoHoy } from '../horarios.js';

function formatearPrecio(valor) {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(valor);
}

function formatearHora(fechaIso) {
  if (!fechaIso) return '';
  return new Date(fechaIso).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
}

function formatearFecha(fechaIso) {
  if (!fechaIso) return '';
  return new Date(fechaIso).toLocaleDateString('es-PE', { day: '2-digit', month: 'short' });
}

function mensajeAmigable(mensaje) {
  return mensaje?.replace(/^RN-\d+:\s*/, '') ?? 'No se pudo completar la operación.';
}

const PUEDE_CAMBIAR_ESTADO = new Set(['ACTIVA', 'PAUSADA']);

export default function MisOfertasPantalla({ token, onRepublicar, onVerImpacto }) {
  const [tabActiva, setTabActiva] = useState('hoy'); // 'hoy' | 'historial'
  const [ofertasHoy, setOfertasHoy] = useState([]);
  const [ofertasTodas, setOfertasTodas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [mensajeExito, setMensajeExito] = useState(null);
  const [ofertaEnProceso, setOfertaEnProceso] = useState(null);

  // Estado para el modal de edición
  const [ofertaEditando, setOfertaEditando] = useState(null);
  const [datosEdit, setDatosEdit] = useState({
    titulo: '',
    descripcion: '',
    fotoUrl: '',
    precioCarta: '',
    precioOferta: '',
    stock: '',
    horaLimite: '',
  });
  const [previewFotoEdit, setPreviewFotoEdit] = useState(null);
  const [subiendoFotoEdit, setSubiendoFotoEdit] = useState(false);
  const [errorFotoEdit, setErrorFotoEdit] = useState(null);
  const previewFotoEditRef = useRef(null);
  const [guardandoEdit, setGuardandoEdit] = useState(false);
  const [errorEdit, setErrorEdit] = useState(null);

  const opcionesLimiteEdit = useMemo(
    () => opcionesHoraLimiteHoy(new Date(), datosEdit.horaLimite),
    [datosEdit.horaLimite]
  );
  const chipsRecojoEdit = useMemo(() => presetsRecojoHoy(), []);

  useEffect(() => {
    previewFotoEditRef.current = previewFotoEdit;
  }, [previewFotoEdit]);

  useEffect(() => {
    return () => {
      if (previewFotoEditRef.current && previewFotoEditRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(previewFotoEditRef.current);
      }
    };
  }, []);

  const cargarOfertas = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const [datosHoy, datosTodas] = await Promise.all([
        obtenerMisOfertasDeHoy(token),
        obtenerTodasMisOfertas(token),
      ]);
      setOfertasHoy(datosHoy);
      setOfertasTodas(datosTodas);
    } catch {
      setError('No pudimos cargar tus ofertas. Revisa tu conexión.');
    } finally {
      setCargando(false);
    }
  }, [token]);

  useEffect(() => {
    cargarOfertas();
  }, [cargarOfertas]);

  async function handleCambiarEstado(oferta) {
    const nuevoEstado = oferta.estado === 'ACTIVA' ? 'PAUSADA' : 'ACTIVA';
    setOfertaEnProceso(oferta.id);
    setError(null);
    try {
      const actualizada = await cambiarEstadoOferta(token, oferta.id, nuevoEstado);
      setOfertasHoy((prev) => prev.map((o) => (o.id === actualizada.id ? actualizada : o)));
      setOfertasTodas((prev) => prev.map((o) => (o.id === actualizada.id ? actualizada : o)));
    } catch {
      setError('No pudimos cambiar el estado de la oferta.');
    } finally {
      setOfertaEnProceso(null);
    }
  }

  function limpiarPreviewFotoEdit() {
    if (previewFotoEdit && previewFotoEdit.startsWith('blob:')) {
      URL.revokeObjectURL(previewFotoEdit);
    }
    setPreviewFotoEdit(null);
  }

  function abrirEdicion(oferta) {
    setErrorEdit(null);
    setErrorFotoEdit(null);
    limpiarPreviewFotoEdit();
    setOfertaEditando(oferta);
    const horaActual = isoAHhmm(oferta.horaLimite);
    const opciones = opcionesHoraLimiteHoy(new Date(), horaActual);
    const horaInicial = opciones.includes(horaActual) ? horaActual : opciones[0];
    setDatosEdit({
      titulo: oferta.titulo || '',
      descripcion: oferta.descripcion || '',
      fotoUrl: oferta.fotoUrl || '',
      precioCarta: oferta.precioCarta || '',
      precioOferta: oferta.precioOferta || '',
      stock: oferta.stock ?? '',
      horaLimite: horaInicial,
    });
    if (oferta.fotoUrl) {
      setPreviewFotoEdit(oferta.fotoUrl);
    }
  }

  function cerrarEdicion() {
    limpiarPreviewFotoEdit();
    setOfertaEditando(null);
    setErrorEdit(null);
    setErrorFotoEdit(null);
    setSubiendoFotoEdit(false);
  }

  async function handleSeleccionarFotoEdit(evento) {
    const archivo = evento.target.files?.[0];
    evento.target.value = '';
    if (!archivo) return;

    const fotoAnterior = datosEdit.fotoUrl;
    limpiarPreviewFotoEdit();
    setPreviewFotoEdit(URL.createObjectURL(archivo));
    setErrorFotoEdit(null);
    setSubiendoFotoEdit(true);

    try {
      const archivoWebp = await optimizarImagenAWebp(archivo, { anchoMaximo: 800, calidad: 0.82 });
      const { fotoUrl } = await subirFoto(token, archivoWebp);
      setDatosEdit((prev) => ({ ...prev, fotoUrl }));
    } catch (err) {
      setErrorFotoEdit(mensajeAmigable(err.message));
      limpiarPreviewFotoEdit();
      if (fotoAnterior) {
        setPreviewFotoEdit(fotoAnterior);
      }
    } finally {
      setSubiendoFotoEdit(false);
    }
  }

  function handleQuitarFotoEdit() {
    limpiarPreviewFotoEdit();
    setErrorFotoEdit(null);
    setDatosEdit((prev) => ({ ...prev, fotoUrl: '' }));
  }

  async function handleGuardarEdicion(e) {
    e.preventDefault();
    setGuardandoEdit(true);
    setErrorEdit(null);

    try {
      const payload = {
        titulo: datosEdit.titulo.trim(),
        descripcion: datosEdit.descripcion.trim(),
        fotoUrl: datosEdit.fotoUrl,
        precioCarta: Number(datosEdit.precioCarta),
        precioOferta: Number(datosEdit.precioOferta),
        stock: Number(datosEdit.stock),
      };

      if (datosEdit.horaLimite) {
        payload.horaLimite = hhmmAFechaHoyIso(datosEdit.horaLimite);
      }

      const actualizada = await editarOferta(token, ofertaEditando.id, payload);

      setOfertasHoy((prev) => prev.map((o) => (o.id === actualizada.id ? actualizada : o)));
      setOfertasTodas((prev) => prev.map((o) => (o.id === actualizada.id ? actualizada : o)));

      cerrarEdicion();
      setMensajeExito('¡Oferta actualizada con éxito!');
      setTimeout(() => setMensajeExito(null), 3000);
    } catch (err) {
      setErrorEdit(mensajeAmigable(err.message) || 'No se pudo guardar la edición de la oferta');
    } finally {
      setGuardandoEdit(false);
    }
  }

  return (
    <div className="panel-pantalla">
      <div className="panel-pantalla__titulo-row">
        <h1 className="panel-pantalla__titulo">Mis ofertas</h1>
        {onVerImpacto && (
          <button
            type="button"
            onClick={onVerImpacto}
            className="panel-btn-impacto-pill press"
            title="Ver métricas de impacto comercial"
          >
            🌱 Ver mi impacto
          </button>
        )}
      </div>

      {/* Selector de pestañas: Hoy vs Historial */}
      <div className="panel-tabs-ofertas" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tabActiva === 'hoy'}
          className={`panel-tab-btn ${tabActiva === 'hoy' ? 'panel-tab-btn--activo' : ''}`}
          onClick={() => setTabActiva('hoy')}
        >
          <span>Ofertas de hoy</span>
          {ofertasHoy.length > 0 && <span className="panel-tab-badge">{ofertasHoy.length}</span>}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tabActiva === 'historial'}
          className={`panel-tab-btn ${tabActiva === 'historial' ? 'panel-tab-btn--activo' : ''}`}
          onClick={() => setTabActiva('historial')}
        >
          <RotateCcw size={14} />
          <span>Historial / Catálogo</span>
        </button>
      </div>

      {mensajeExito && <div className="panel-aviso panel-aviso--exito">{mensajeExito}</div>}
      {error && <div className="panel-aviso panel-aviso--error">{error}</div>}

      {cargando && <p className="panel-estado">Cargando tus ofertas...</p>}

      {/* PESTAÑA 1: OFERTAS DE HOY */}
      {!cargando && tabActiva === 'hoy' && (
        <>
          {ofertasHoy.length === 0 ? (
            <div className="panel-estado">
              <ShoppingBag size={32} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
              <p>Todavía no has publicado ninguna oferta hoy.</p>
              <p style={{ fontSize: '13px', color: 'var(--gris-texto)', marginTop: '4px' }}>
                Ve a "Publicar" para crear una nueva o a "Historial" para republicar en 1 clic.
              </p>
            </div>
          ) : (
            <div className="panel-lista">
              {ofertasHoy.map((oferta) => (
                <article key={oferta.id} className="panel-tarjeta">
                  <div className="panel-tarjeta__cabecera">
                    <h2 className="panel-tarjeta__titulo">{oferta.titulo}</h2>
                    <span className={`panel-chip panel-chip--${oferta.estado.toLowerCase()}`}>
                      {oferta.estado}
                    </span>
                  </div>

                  <p className="panel-tarjeta__linea">
                    Quedan <strong>{oferta.stock} unid.</strong> · {formatearPrecio(oferta.precioVigente)}
                    {oferta.precioCarta && (
                      <span className="panel-tarjeta__detalle" style={{ textDecoration: 'line-through', marginLeft: '6px' }}>
                        {formatearPrecio(oferta.precioCarta)}
                      </span>
                    )}
                  </p>

                  {oferta.proximoTramo && (
                    <p className="panel-tarjeta__detalle">
                      Baja a {formatearPrecio(oferta.proximoTramo.precio)} a las {oferta.proximoTramo.desde}
                    </p>
                  )}
                  <p className="panel-tarjeta__detalle">
                    <Clock size={12} style={{ display: 'inline', verticalAlign: '-1px', marginRight: '4px' }} />
                    Recojo hasta las {formatearHora(oferta.horaLimite)}
                  </p>

                  <div className="panel-tarjeta__acciones">
                    {/* Botón de Edición Rápida */}
                    <button
                      type="button"
                      className="panel-boton--editar press"
                      onClick={() => abrirEdicion(oferta)}
                    >
                      <Edit3 size={14} /> Editar
                    </button>

                    {/* Botón Pausar / Reanudar */}
                    {PUEDE_CAMBIAR_ESTADO.has(oferta.estado) && (
                      <button
                        type="button"
                        className="panel-boton panel-boton--secundario press"
                        disabled={ofertaEnProceso === oferta.id}
                        onClick={() => handleCambiarEstado(oferta)}
                        style={{ padding: '8px 14px', minHeight: 'auto' }}
                      >
                        {ofertaEnProceso === oferta.id
                          ? 'Guardando...'
                          : oferta.estado === 'ACTIVA'
                            ? 'Pausar'
                            : 'Reanudar'}
                      </button>
                    )}

                    {/* Botón Republicar para Agotadas */}
                    {oferta.estado === 'AGOTADA' && onRepublicar && (
                      <button
                        type="button"
                        className="panel-boton--republicar press"
                        onClick={() => onRepublicar(oferta)}
                      >
                        <RotateCcw size={14} /> Republicar
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {/* PESTAÑA 2: HISTORIAL COMPLETO / REPUBLICACIÓN EN 1 CLIC */}
      {!cargando && tabActiva === 'historial' && (
        <>
          {ofertasTodas.length === 0 ? (
            <p className="panel-estado">No hay ofertas en el historial aún.</p>
          ) : (
            <div className="panel-lista">
              {ofertasTodas.map((oferta) => (
                <article key={oferta.id} className="panel-tarjeta">
                  <div className="panel-tarjeta__cabecera">
                    <h2 className="panel-tarjeta__titulo">{oferta.titulo}</h2>
                    <span className="panel-tarjeta__detalle">
                      <Calendar size={12} style={{ display: 'inline', verticalAlign: '-1px', marginRight: '3px' }} />
                      {formatearFecha(oferta.horaElaboracion)}
                    </span>
                  </div>

                  <p className="panel-tarjeta__linea">
                    Precio: <strong>{formatearPrecio(oferta.precioOferta)}</strong> (antes {formatearPrecio(oferta.precioCarta)})
                  </p>

                  {oferta.descripcion && (
                    <p className="panel-tarjeta__detalle" style={{ fontStyle: 'italic' }}>
                      "{oferta.descripcion}"
                    </p>
                  )}

                  <div className="panel-tarjeta__acciones">
                    {onRepublicar && (
                      <button
                        type="button"
                        className="panel-boton--republicar press"
                        onClick={() => onRepublicar(oferta)}
                      >
                        <RotateCcw size={14} /> Republicar para hoy en 1 clic
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {/* MODAL BOTTOM-SHEET DE EDICIÓN DE OFERTA */}
      {ofertaEditando && (
        <div className="panel-modal-overlay" onClick={cerrarEdicion} role="dialog" aria-modal="true">
          <div className="panel-modal" onClick={(e) => e.stopPropagation()}>
            <div className="panel-modal__cabecera">
              <h3 className="panel-modal__titulo">Editar oferta</h3>
              <button
                type="button"
                className="panel-modal__cerrar press"
                onClick={cerrarEdicion}
                aria-label="Cerrar modal de edición"
              >
                <X size={20} />
              </button>
            </div>

            {errorEdit && <div className="panel-aviso panel-aviso--error">{errorEdit}</div>}

            <form onSubmit={handleGuardarEdicion} className="panel-formulario">
              {/* Foto de la oferta (RF09 + RN-12) */}
              <div className="panel-campo">
                <span className="panel-campo__etiqueta">Foto de la oferta</span>
                {previewFotoEdit && (
                  <img className="panel-foto-preview" src={previewFotoEdit} alt="Foto actual de la oferta" />
                )}
                <div className="panel-foto-acciones">
                  <label className="panel-boton panel-boton--secundario panel-foto-btn-subir press">
                    <Camera size={15} />
                    <span>{previewFotoEdit ? 'Cambiar foto' : 'Subir foto'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleSeleccionarFotoEdit}
                      style={{ display: 'none' }}
                    />
                  </label>
                  {previewFotoEdit && (
                    <button
                      type="button"
                      className="panel-boton panel-boton--quitar press"
                      onClick={handleQuitarFotoEdit}
                      disabled={subiendoFotoEdit}
                      title="Quitar foto"
                    >
                      <Trash2 size={15} /> Quitar
                    </button>
                  )}
                </div>
                {subiendoFotoEdit && <span className="panel-foto-estado">Subiendo foto...</span>}
                {!subiendoFotoEdit && datosEdit.fotoUrl && previewFotoEdit && (
                  <span className="panel-foto-estado panel-foto-estado--ok">Foto lista ✓</span>
                )}
                {errorFotoEdit && <p className="panel-aviso panel-aviso--error">{errorFotoEdit}</p>}
              </div>

              <label className="panel-campo">
                <span className="panel-campo__etiqueta">Título de la oferta</span>
                <input
                  className="panel-campo__input"
                  required
                  maxLength={100}
                  value={datosEdit.titulo}
                  onChange={(e) => setDatosEdit({ ...datosEdit, titulo: e.target.value })}
                />
              </label>

              <div className="panel-fila">
                <label className="panel-campo">
                  <span className="panel-campo__etiqueta">Precio carta (S/)</span>
                  <input
                    className="panel-campo__input"
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={datosEdit.precioCarta}
                    onChange={(e) => setDatosEdit({ ...datosEdit, precioCarta: e.target.value })}
                  />
                </label>

                <label className="panel-campo">
                  <span className="panel-campo__etiqueta">Precio oferta (S/)</span>
                  <input
                    className="panel-campo__input"
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={datosEdit.precioOferta}
                    onChange={(e) => setDatosEdit({ ...datosEdit, precioOferta: e.target.value })}
                  />
                </label>
              </div>

              <label className="panel-campo">
                <span className="panel-campo__etiqueta">Stock disponible</span>
                <input
                  className="panel-campo__input"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={datosEdit.stock}
                  onChange={(e) => setDatosEdit({ ...datosEdit, stock: e.target.value })}
                />
              </label>

              <div className="panel-campo">
                <span className="panel-campo__etiqueta">Recojo límite hoy</span>
                <div className="panel-chips-rapidos">
                  {chipsRecojoEdit.map((chip) => (
                    <button
                      key={chip.hhmm}
                      type="button"
                      className={`panel-chip-opcion ${datosEdit.horaLimite === chip.hhmm ? 'panel-chip-opcion--activo' : ''}`}
                      onClick={() => setDatosEdit({ ...datosEdit, horaLimite: chip.hhmm })}
                    >
                      {chip.etiqueta}
                    </button>
                  ))}
                </div>
                <select
                  className="panel-campo__input"
                  aria-label="Hora límite de recojo hoy"
                  value={datosEdit.horaLimite}
                  onChange={(e) => setDatosEdit({ ...datosEdit, horaLimite: e.target.value })}
                >
                  {opcionesLimiteEdit.map((h) => (
                    <option key={h} value={h}>
                      Hasta hoy {h}
                    </option>
                  ))}
                </select>
              </div>

              <label className="panel-campo">
                <span className="panel-campo__etiqueta">Descripción (opcional)</span>
                <textarea
                  className="panel-campo__input panel-campo__input--textarea"
                  maxLength={200}
                  value={datosEdit.descripcion}
                  onChange={(e) => setDatosEdit({ ...datosEdit, descripcion: e.target.value })}
                />
              </label>

              <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                <button
                  type="button"
                  className="panel-boton panel-boton--secundario press"
                  onClick={cerrarEdicion}
                  disabled={guardandoEdit}
                  style={{ flex: 1 }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="panel-boton panel-boton--primario press"
                  disabled={guardandoEdit || subiendoFotoEdit}
                  style={{ flex: 1.5 }}
                >
                  {guardandoEdit ? 'Guardando...' : subiendoFotoEdit ? 'Subiendo foto...' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
