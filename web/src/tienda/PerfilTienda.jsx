import { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Store,
  MapPin,
  Clock,
  Smartphone,
  Share2,
  CheckCircle2,
  Navigation,
  MessageCircle,
  ShoppingBag,
  Check,
  Loader2,
} from 'lucide-react';
import { obtenerPerfilPublico, pedirOferta } from '../api.js';
import OfertaCard from '../components/OfertaCard.jsx';
import ModalReservaConcierge from '../components/ModalReservaConcierge.jsx';
import BarraReservaActiva from '../components/BarraReservaActiva.jsx';
import {
  guardarReservaActiva,
  leerReservaActiva,
  limpiarReservaActiva,
} from '../compartido/reserva-activa.js';
import logoJama from '../assets/jama-logo.png';
import {
  InstagramIcon,
  FacebookIcon,
  TikTokIcon,
} from '../compartido/iconos-redes.jsx';
import './tienda.css';

export default function PerfilTienda({ slug }) {
  const [tienda, setTienda] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [pedirCargandoId, setPedirCargandoId] = useState(null);
  const [ofertaPendiente, setOfertaPendiente] = useState(null);
  const [reservaGuardada, setReservaGuardada] = useState(() => leerReservaActiva());
  const [modalAbierto, setModalAbierto] = useState(false);
  const [avisoError, setAvisoError] = useState(null);
  const [copiado, setCopiado] = useState(false);

  const cargarTienda = useCallback(async (silencioso = false) => {
    if (!silencioso) setCargando(true);
    setError(null);
    try {
      const data = await obtenerPerfilPublico(slug);
      setTienda(data);
    } catch (err) {
      if (!silencioso) setError(err.message || 'No se pudo cargar la tienda');
    } finally {
      if (!silencioso) setCargando(false);
    }
  }, [slug]);

  useEffect(() => {
    cargarTienda();
  }, [cargarTienda]);

  function handleAbrirPrevia(oferta) {
    setAvisoError(null);
    setOfertaPendiente({
      ...oferta,
      negocioNombre: oferta.negocioNombre || tienda?.nombre,
      negocioDireccion: oferta.negocioDireccion || tienda?.direccion,
    });
    setModalAbierto(true);
  }

  async function handleConfirmarPedido(oferta) {
    setPedirCargandoId(oferta.id);
    setAvisoError(null);
    try {
      const resultado = await pedirOferta(oferta.id);
      const nuevaReserva = {
        ...resultado,
        oferta,
        negocioNombre: resultado.negocioNombre || tienda?.nombre,
        negocioDireccion: resultado.negocioDireccion || tienda?.direccion,
      };
      guardarReservaActiva(nuevaReserva);
      setReservaGuardada(nuevaReserva);
      setOfertaPendiente(null);
      setModalAbierto(true);
      cargarTienda(true);
    } catch (err) {
      if (err.status === 409) {
        setAvisoError('Justo se agotó esta oferta. Alguien más la pidió primero.');
        cargarTienda(true);
      } else if (err.status === 429) {
        setAvisoError('Muchos pedidos seguidos. Espera un momento e inténtalo de nuevo.');
      } else {
        setAvisoError(err.message || 'No se pudo reservar la oferta. Inténtalo de nuevo.');
      }
    } finally {
      setPedirCargandoId(null);
    }
  }

  function handleCerrarModal() {
    setOfertaPendiente(null);
    setModalAbierto(false);
    setAvisoError(null);
  }

  function handleDescartarReserva() {
    limpiarReservaActiva();
    setReservaGuardada(null);
    setOfertaPendiente(null);
    setModalAbierto(false);
  }

  function handleCompartir() {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({
        title: `${tienda?.nombre} en JAMA`,
        text: `¡Mira las ofertas de cierre de ${tienda?.nombre} en JAMA Huamanga!`,
        url,
      }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    }
  }

  if (cargando) {
    return (
      <div className="tienda-cargando">
        <Loader2 className="animar-spin" size={36} />
        <p>Cargando tienda...</p>
      </div>
    );
  }

  if (error || !tienda) {
    return (
      <div className="tienda-error-pantalla">
        <Store size={48} />
        <h2>Tienda no encontrada</h2>
        <p>El comercio que buscas no existe o aún no está activo en JAMA.</p>
        <a href="/" className="tienda-btn-volver press">
          <ArrowLeft size={16} /> Ver ofertas del Centro
        </a>
      </div>
    );
  }

  const queryMaps = encodeURIComponent(`${tienda.nombre} ${tienda.direccion} Huamanga Ayacucho`.trim());
  const enlaceMaps = tienda.direccion
    ? `https://www.google.com/maps/search/?api=1&query=${queryMaps}`
    : null;

  const mensajeWa = encodeURIComponent(
    `¡Hola ${tienda.nombre}! Vi su perfil en JAMA Huamanga y quisiera consultar sobre sus ofertas de hoy.`
  );
  const enlaceWa = `https://wa.me/${tienda.whatsapp}?text=${mensajeWa}`;

  return (
    <div className="tienda-pagina">
      {/* Barra Superior Sticky */}
      <header className="tienda-cabecera">
        <a href="/" className="tienda-btn-atras press" title="Volver a la vitrina">
          <ArrowLeft size={18} />
          <span>Ofertas</span>
        </a>

        <a href="/" className="tienda-cabecera__logo-link">
          <img src={logoJama} alt="JAMA" className="tienda-cabecera__logo" />
        </a>

        <button type="button" onClick={handleCompartir} className="tienda-btn-compartir press" title="Compartir tienda">
          {copiado ? <Check size={16} /> : <Share2 size={16} />}
        </button>
      </header>

      {/* Portada Panorámica */}
      <div
        className={`tienda-portada ${!tienda.portadaUrl ? 'tienda-portada--fallback' : ''}`}
        style={{
          backgroundImage: tienda.portadaUrl ? `url(${tienda.portadaUrl})` : undefined,
        }}
      >
        <div className="tienda-portada__overlay" />
      </div>

      {/* Tarjeta de Identidad del Comercio */}
      <main className="tienda-contenedor">
        <div className="tienda-tarjeta-perfil">
          {/* Logotipo */}
          <div className="tienda-logo-wrapper">
            {tienda.logoUrl ? (
              <img src={tienda.logoUrl} alt={tienda.nombre} className="tienda-logo-img" />
            ) : (
              <div className="tienda-logo-placeholder">
                <Store size={36} />
              </div>
            )}
          </div>

          {/* Información Comercial */}
          <div className="tienda-info-header">
            <h1 className="tienda-nombre">{tienda.nombre}</h1>

            <div className="tienda-badges-row">
              <span className="tienda-badge tienda-badge--rubro">
                {tienda.tipo === 'OTRO' && tienda.tipoDetalle ? tienda.tipoDetalle : tienda.tipo}
              </span>
              <span className="tienda-badge tienda-badge--verificado">
                <CheckCircle2 size={13} /> Verificado JAMA
              </span>
              <span className="tienda-badge tienda-badge--zona">📍 Huamanga · Centro</span>
            </div>

            {tienda.descripcion && <p className="tienda-descripcion">"{tienda.descripcion}"</p>}
          </div>

          {/* Ficha de Detalles y Contacto Rápido */}
          <div className="tienda-contacto-card">
            <div className="tienda-contacto-item">
              <MapPin size={16} className="tienda-icono-acento" />
              <div className="tienda-contacto-texto">
                <span className="tienda-contacto-label">Dirección en Huamanga</span>
                <span className="tienda-contacto-valor">{tienda.direccion}</span>
                {enlaceMaps && (
                  <a href={enlaceMaps} target="_blank" rel="noopener noreferrer" className="tienda-link-maps">
                    <Navigation size={12} /> Abrir en Google Maps
                  </a>
                )}
              </div>
            </div>

            <div className="tienda-contacto-item">
              <Clock size={16} className="tienda-icono-acento" />
              <div className="tienda-contacto-texto">
                <span className="tienda-contacto-label">Horario de recojo</span>
                <span className="tienda-contacto-valor">
                  {tienda.horarioAtencion || 'De 6:00 p. m. a 7:30 p. m. (horario de cierre)'}
                </span>
              </div>
            </div>

            <div className="tienda-contacto-item">
              <Smartphone size={16} className="tienda-icono-acento" />
              <div className="tienda-contacto-texto">
                <span className="tienda-contacto-label">Pago de ofertas JAMA</span>
                <span className="tienda-contacto-valor">Yape Concierge JAMA (sin comisión) y recojo con código</span>
              </div>
            </div>

            <a href={enlaceWa} target="_blank" rel="noopener noreferrer" className="tienda-btn-whatsapp press">
              <MessageCircle size={18} />
              <span>Escribir al WhatsApp del local</span>
            </a>

            {(tienda.enlaceInstagram || tienda.enlaceFacebook || tienda.enlaceTiktok) && (
              <div className="tienda-redes-wrapper">
                <span className="tienda-redes-titulo">Canales oficiales:</span>
                <div className="tienda-redes-fila">
                  {tienda.enlaceInstagram && (
                    <a
                      href={tienda.enlaceInstagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tienda-red-boton tienda-red-boton--ig press"
                      title="Visitar Instagram oficial"
                    >
                      <InstagramIcon size={16} />
                      <span>Instagram</span>
                    </a>
                  )}
                  {tienda.enlaceFacebook && (
                    <a
                      href={tienda.enlaceFacebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tienda-red-boton tienda-red-boton--fb press"
                      title="Visitar página de Facebook oficial"
                    >
                      <FacebookIcon size={16} />
                      <span>Facebook</span>
                    </a>
                  )}
                  {tienda.enlaceTiktok && (
                    <a
                      href={tienda.enlaceTiktok}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tienda-red-boton tienda-red-boton--tt press"
                      title="Visitar TikTok oficial"
                    >
                      <TikTokIcon size={16} />
                      <span>TikTok</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sección de Ofertas del Comercio */}
        <section className="tienda-seccion-ofertas">
          <div className="tienda-seccion-titulo-row">
            <h2 className="tienda-seccion-titulo">Ofertas vigentes de hoy</h2>
            <span className="tienda-conteo-ofertas">
              {tienda.ofertas?.length || 0} {tienda.ofertas?.length === 1 ? 'oferta' : 'ofertas'}
            </span>
          </div>

          {tienda.ofertas && tienda.ofertas.length > 0 ? (
            <div className="tienda-grid-ofertas">
              {tienda.ofertas.map((oferta) => (
                <OfertaCard
                  key={oferta.id}
                  oferta={oferta}
                  onPedir={handleAbrirPrevia}
                  cargando={pedirCargandoId === oferta.id}
                />
              ))}
            </div>
          ) : (
            <div className="tienda-vacio-card">
              <div className="tienda-vacio-icono">
                <ShoppingBag size={36} />
              </div>
              <h3 className="tienda-vacio-titulo">Hoy no hay ofertas de cierre publicadas</h3>
              <p className="tienda-vacio-desc">
                Este local suele publicar sus excedentes entre las <strong>5:00 p. m.</strong> y{' '}
                <strong>6:30 p. m.</strong> conforme termina su producción del día.
              </p>
              <div className="tienda-vacio-acciones">
                <a href={enlaceWa} target="_blank" rel="noopener noreferrer" className="tienda-vacio-btn-wa press">
                  <MessageCircle size={16} /> Consultar disponibilidad por WhatsApp
                </a>
                <a href="/" className="tienda-vacio-btn-todas press">
                  Ver otras ofertas del Centro
                </a>
              </div>
            </div>
          )}
        </section>
      </main>

      <ModalReservaConcierge
        ofertaPendiente={modalAbierto ? ofertaPendiente : null}
        confirmacion={modalAbierto && !ofertaPendiente ? reservaGuardada : null}
        cargando={Boolean(pedirCargandoId)}
        errorConfirmacion={avisoError}
        onConfirmarPedido={handleConfirmarPedido}
        onCerrar={handleCerrarModal}
        onDescartarReserva={handleDescartarReserva}
      />

      {!modalAbierto && (
        <BarraReservaActiva
          reserva={reservaGuardada}
          onAbrir={() => {
            setOfertaPendiente(null);
            setModalAbierto(true);
          }}
          onExpirada={handleDescartarReserva}
        />
      )}
    </div>
  );
}
