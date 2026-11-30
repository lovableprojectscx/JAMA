import { useEffect, useMemo, useRef, useState } from 'react';
import { publicarOferta, subirFoto } from '../api.js';
import { optimizarImagenAWebp } from '../../compartido/optimizarImagen.js';
import {
  aMinutos,
  generarOpcionesHora,
  hhmmAFechaHoyIso,
  horaElaboracionPorDefecto,
  horaLimitePorDefecto,
  opcionesHoraLimiteHoy,
  presetsElaboracionHoy,
  presetsRecojoHoy,
} from '../horarios.js';

// Los errores de reglas de negocio llegan con un prefijo técnico ("RN-11: ...");
// se quita para mostrarle al dueño solo el mensaje en español.
function mensajeAmigable(mensaje) {
  return mensaje?.replace(/^RN-\d+:\s*/, '') ?? 'No pudimos publicar la oferta.';
}

function datosIniciales() {
  return {
    titulo: '',
    descripcion: '',
    fotoUrl: '',
    precioCarta: '',
    precioOferta: '',
    stock: '',
    horaElaboracion: horaElaboracionPorDefecto(),
    horaLimite: horaLimitePorDefecto(),
  };
}

export default function PublicarOfertaPantalla({ token, ofertaPrellenada, onPublicada }) {
  const [datos, setDatos] = useState(datosIniciales);
  const [tramos, setTramos] = useState([]);
  const [mostrarTramos, setMostrarTramos] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(false);
  const [previewFoto, setPreviewFoto] = useState(null);
  const [subiendoFoto, setSubiendoFoto] = useState(false);
  const [errorFoto, setErrorFoto] = useState(null);
  const previewFotoRef = useRef(null);

  const opcionesElaboracion = useMemo(() => generarOpcionesHora(30), []);
  const opcionesLimite = useMemo(() => opcionesHoraLimiteHoy(new Date(), datos.horaLimite), [datos.horaLimite]);
  const chipsElaboracion = useMemo(() => presetsElaboracionHoy(), []);
  const chipsRecojo = useMemo(() => presetsRecojoHoy(), []);

  useEffect(() => {
    previewFotoRef.current = previewFoto;
  }, [previewFoto]);

  // Si se pasa una oferta para republicar, prellenamos los datos automáticamente
  useEffect(() => {
    if (ofertaPrellenada) {
      setDatos({
        titulo: ofertaPrellenada.titulo || '',
        descripcion: ofertaPrellenada.descripcion || '',
        fotoUrl: ofertaPrellenada.fotoUrl || '',
        precioCarta: ofertaPrellenada.precioCarta || '',
        precioOferta: ofertaPrellenada.precioOferta || '',
        stock: ofertaPrellenada.stock || '',
        horaElaboracion: horaElaboracionPorDefecto(),
        horaLimite: horaLimitePorDefecto(),
      });
      if (ofertaPrellenada.fotoUrl) {
        setPreviewFoto(ofertaPrellenada.fotoUrl);
      }
      if (Array.isArray(ofertaPrellenada.tramosPrecio) && ofertaPrellenada.tramosPrecio.length > 0) {
        setTramos(
          ofertaPrellenada.tramosPrecio.map((t) => ({
            desde: t.desde,
            descuentoPct: t.descuentoPct,
          }))
        );
        setMostrarTramos(true);
      }
    }
  }, [ofertaPrellenada]);

  // Libera el object URL de la vista previa al salir de esta pantalla.
  useEffect(() => {
    return () => {
      if (previewFotoRef.current && previewFotoRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(previewFotoRef.current);
      }
    };
  }, []);

  function actualizarCampo(campo, valor) {
    setDatos((actuales) => ({ ...actuales, [campo]: valor }));
  }

  function limpiarVistaPreviaFoto() {
    if (previewFoto && previewFoto.startsWith('blob:')) URL.revokeObjectURL(previewFoto);
    setPreviewFoto(null);
  }

  async function handleSeleccionarFoto(evento) {
    const archivo = evento.target.files?.[0];
    evento.target.value = ''; // permite volver a elegir el mismo archivo si falla
    if (!archivo) return;

    limpiarVistaPreviaFoto();
    setPreviewFoto(URL.createObjectURL(archivo));
    setErrorFoto(null);
    setSubiendoFoto(true);
    actualizarCampo('fotoUrl', '');

    try {
      const archivoWebp = await optimizarImagenAWebp(archivo, { anchoMaximo: 800, calidad: 0.82 });
      const { fotoUrl } = await subirFoto(token, archivoWebp);
      actualizarCampo('fotoUrl', fotoUrl);
    } catch (err) {
      setErrorFoto(mensajeAmigable(err.message));
      limpiarVistaPreviaFoto();
    } finally {
      setSubiendoFoto(false);
    }
  }

  function agregarTramo() {
    const sugerida =
      opcionesLimite.find((h) => aMinutos(h) < aMinutos(datos.horaLimite)) ??
      opcionesLimite[0] ??
      '19:00';
    setTramos((actuales) => [...actuales, { desde: sugerida, descuentoPct: '' }]);
  }

  function actualizarTramo(indice, campo, valor) {
    setTramos((actuales) => actuales.map((t, i) => (i === indice ? { ...t, [campo]: valor } : t)));
  }

  function quitarTramo(indice) {
    setTramos((actuales) => actuales.filter((_, i) => i !== indice));
  }

  function toggleMostrarTramos() {
    setMostrarTramos((prev) => {
      const siguiente = !prev;
      if (siguiente && tramos.length === 0) {
        const sugerida =
          opcionesLimite.find((h) => aMinutos(h) < aMinutos(datos.horaLimite)) ??
          opcionesLimite[0] ??
          '19:00';
        setTramos([{ desde: sugerida, descuentoPct: '' }]);
      }
      return siguiente;
    });
  }

  async function handleSubmit(evento) {
    evento.preventDefault();
    setEnviando(true);
    setError(null);
    setExito(false);

    try {
      const tramosActivos = mostrarTramos
        ? tramos
            .filter((t) => t.desde && t.descuentoPct)
            .map((t) => ({ desde: t.desde, descuentoPct: Number(t.descuentoPct) }))
        : [];

      await publicarOferta(token, {
        titulo: datos.titulo,
        descripcion: datos.descripcion,
        fotoUrl: datos.fotoUrl,
        precioCarta: Number(datos.precioCarta),
        precioOferta: Number(datos.precioOferta),
        stock: Number(datos.stock),
        horaElaboracion: hhmmAFechaHoyIso(datos.horaElaboracion),
        horaLimite: hhmmAFechaHoyIso(datos.horaLimite),
        tramosPrecio: tramosActivos,
      });

      setExito(true);
      setDatos(datosIniciales());
      setTramos([]);
      setMostrarTramos(false);
      limpiarVistaPreviaFoto();
      if (onPublicada) {
        setTimeout(() => onPublicada(), 1200);
      }
    } catch (err) {
      setError(mensajeAmigable(err.message));
    } finally {
      setEnviando(false);
    }
  }

  const precioCartaNum = Number(datos.precioCarta);
  const precioOfertaNum = Number(datos.precioOferta);

  return (
    <div className="panel-pantalla">
      <h1 className="panel-pantalla__titulo">Publicar oferta</h1>

      {ofertaPrellenada && (
        <div className="panel-aviso panel-aviso--republicar">
          <span>
            🔁 Republicando oferta: <strong>{ofertaPrellenada.titulo}</strong>. Revisa el stock y los horarios para hoy.
          </span>
        </div>
      )}

      {exito && <p className="panel-aviso panel-aviso--exito">¡Publicada! Ya aparece en la vitrina.</p>}
      {error && <p className="panel-aviso panel-aviso--error">{error}</p>}

      <form className="panel-formulario" onSubmit={handleSubmit}>
        <label className="panel-campo">
          <span className="panel-campo__etiqueta">Título</span>
          <input
            className="panel-campo__input"
            required
            placeholder="Ej. Pack 6 panes de yema artesanales"
            value={datos.titulo}
            onChange={(e) => actualizarCampo('titulo', e.target.value)}
          />
        </label>

        <label className="panel-campo">
          <span className="panel-campo__etiqueta">Descripción (opcional)</span>
          <textarea
            className="panel-campo__input panel-campo__input--textarea"
            placeholder="Ej. Horneados hoy en la tarde, listos para recojo."
            value={datos.descripcion}
            onChange={(e) => actualizarCampo('descripcion', e.target.value)}
          />
        </label>

        <label className="panel-campo">
          <span className="panel-campo__etiqueta">Foto</span>
          {previewFoto && (
            <img className="panel-foto-preview" src={previewFoto} alt="Vista previa de la oferta" />
          )}
          <input
            className="panel-campo__input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleSeleccionarFoto}
          />
          {subiendoFoto && <span className="panel-foto-estado">Subiendo foto...</span>}
          {!subiendoFoto && datos.fotoUrl && <span className="panel-foto-estado panel-foto-estado--ok">Foto lista ✓</span>}
          {errorFoto && <p className="panel-aviso panel-aviso--error">{errorFoto}</p>}
        </label>

        <div className="panel-fila">
          <label className="panel-campo">
            <span className="panel-campo__etiqueta">Precio de carta (S/)</span>
            <input
              className="panel-campo__input"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              required
              value={datos.precioCarta}
              onChange={(e) => actualizarCampo('precioCarta', e.target.value)}
            />
          </label>

          <label className="panel-campo">
            <span className="panel-campo__etiqueta">Precio de oferta (S/)</span>
            <input
              className="panel-campo__input"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              required
              value={datos.precioOferta}
              onChange={(e) => actualizarCampo('precioOferta', e.target.value)}
            />
          </label>
        </div>

        <label className="panel-campo">
          <span className="panel-campo__etiqueta">Stock (raciones disponibles)</span>
          <input
            className="panel-campo__input"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            required
            value={datos.stock}
            onChange={(e) => actualizarCampo('stock', e.target.value)}
          />
        </label>

        {/* Horarios simplificados para HOY (AC05 + RN-03 + RC08) */}
        <div className="panel-campo">
          <span className="panel-campo__etiqueta">Elaborado hoy</span>
          <div className="panel-chips-rapidos">
            {chipsElaboracion.map((chip) => (
              <button
                key={chip.etiqueta}
                type="button"
                className={`panel-chip-opcion ${datos.horaElaboracion === chip.hhmm ? 'panel-chip-opcion--activo' : ''}`}
                onClick={() => actualizarCampo('horaElaboracion', chip.hhmm)}
              >
                {chip.etiqueta}
              </button>
            ))}
          </div>
          <select
            className="panel-campo__input"
            aria-label="Hora de elaboración hoy"
            value={datos.horaElaboracion}
            onChange={(e) => actualizarCampo('horaElaboracion', e.target.value)}
          >
            {opcionesElaboracion.map((h) => (
              <option key={h} value={h}>
                Hoy a las {h}
              </option>
            ))}
          </select>
        </div>

        <div className="panel-campo">
          <span className="panel-campo__etiqueta">Recojo límite hoy</span>
          <div className="panel-chips-rapidos">
            {chipsRecojo.map((chip) => (
              <button
                key={chip.hhmm}
                type="button"
                className={`panel-chip-opcion ${datos.horaLimite === chip.hhmm ? 'panel-chip-opcion--activo' : ''}`}
                onClick={() => actualizarCampo('horaLimite', chip.hhmm)}
              >
                {chip.etiqueta}
              </button>
            ))}
          </div>
          <select
            className="panel-campo__input"
            aria-label="Hora límite de recojo hoy"
            required
            value={datos.horaLimite}
            onChange={(e) => actualizarCampo('horaLimite', e.target.value)}
          >
            {opcionesLimite.map((h) => (
              <option key={h} value={h}>
                Hasta hoy {h}
              </option>
            ))}
          </select>
        </div>

        {/* Tramos de precio opcionales colapsables (RN-11) */}
        <div className="panel-tramos-contenedor">
          <button
            type="button"
            className="panel-tramos-toggle"
            aria-expanded={mostrarTramos}
            onClick={toggleMostrarTramos}
          >
            <span>{mostrarTramos ? '▾' : '▸'} ¿Bajar más el precio cerca del cierre? (opcional)</span>
          </button>

          {mostrarTramos && (
            <fieldset className="panel-tramos">
              <legend className="panel-campo__etiqueta">Descuento automático por hora</legend>

              {tramos.map((tramo, indice) => {
                const pct = Number(tramo.descuentoPct);
                const precioCalculado =
                  precioCartaNum > 0 && pct >= 1 && pct <= 99
                    ? Number((precioCartaNum * (1 - pct / 100)).toFixed(2))
                    : null;
                const esValido = precioCalculado !== null && (!precioOfertaNum || precioCalculado < precioOfertaNum);

                return (
                  <div key={indice} className="panel-tramos__bloque">
                    <div className="panel-tramos__fila">
                      <select
                        className="panel-campo__input"
                        aria-label="Desde qué hora"
                        required
                        value={tramo.desde}
                        onChange={(e) => actualizarTramo(indice, 'desde', e.target.value)}
                      >
                        {opcionesLimite.map((h) => (
                          <option key={h} value={h}>
                            Desde {h}
                          </option>
                        ))}
                      </select>

                      <input
                        className="panel-campo__input"
                        type="number"
                        inputMode="numeric"
                        min="1"
                        max="99"
                        aria-label="Porcentaje de descuento"
                        placeholder="% desc."
                        required
                        value={tramo.descuentoPct}
                        onChange={(e) => actualizarTramo(indice, 'descuentoPct', e.target.value)}
                      />

                      <button
                        type="button"
                        className="panel-boton panel-boton--quitar"
                        onClick={() => quitarTramo(indice)}
                        aria-label="Quitar este tramo"
                      >
                        ✕
                      </button>
                    </div>

                    {precioCalculado !== null && (
                      <span
                        className={`panel-tramos__preview ${esValido ? 'panel-tramos__preview--ok' : 'panel-tramos__preview--alerta'}`}
                      >
                        {esValido
                          ? `→ Baja a S/ ${precioCalculado.toFixed(2)} desde las ${tramo.desde}`
                          : `⚠ S/ ${precioCalculado.toFixed(2)} debe ser menor a tu precio de oferta (S/ ${precioOfertaNum.toFixed(2)})`}
                      </span>
                    )}
                  </div>
                );
              })}

              <button type="button" className="panel-boton panel-boton--secundario" onClick={agregarTramo}>
                + Agregar otro horario
              </button>
            </fieldset>
          )}
        </div>

        <button type="submit" className="panel-boton panel-boton--primario" disabled={enviando || subiendoFoto}>
          {enviando ? 'Publicando...' : subiendoFoto ? 'Esperando la foto...' : 'Publicar oferta'}
        </button>
      </form>
    </div>
  );
}
