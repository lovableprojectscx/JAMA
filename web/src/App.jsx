import { useState, useEffect, useRef, useMemo } from 'react';
import { ArrowLeft, MapPin, Search, X } from 'lucide-react';
import Header from './components/Header.jsx';
import Hero from './components/Hero.jsx';
import OfertaCard from './components/OfertaCard.jsx';
import FiltroCategorias from './components/FiltroCategorias.jsx';
import ModalReservaConcierge from './components/ModalReservaConcierge.jsx';
import BarraReservaActiva from './components/BarraReservaActiva.jsx';
import {
  guardarReservaActiva,
  leerReservaActiva,
  limpiarReservaActiva,
} from './compartido/reserva-activa.js';
import { CRITERIOS_ORDEN, ordenarOfertas } from './compartido/ordenar-ofertas.js';
import {
  CATEGORIAS_BASE,
  normalizarClave,
  resolverEmojiDetalle,
  capitalizar,
} from './compartido/categorias.js';
import EjemplosIlustrativos from './components/EjemplosIlustrativos.jsx';
import ComoFunciona from './components/ComoFunciona.jsx';
import ComunidadWhatsapp from './components/ComunidadWhatsapp.jsx';
import Faq from './components/Faq.jsx';
import CtaNegocio from './components/CtaNegocio.jsx';
import { ENLACES_JAMA } from './compartido/enlaces-jama.js';
import { obtenerOfertas, pedirOferta } from './api.js';
import logoJama from './assets/jama-logo.png';

const ANIO_ACTUAL = new Date().getFullYear();

export default function App({ soloCatalogo = false }) {
  const [ofertas, setOfertas] = useState([]);
  const [cargandoLista, setCargandoLista] = useState(true);
  const [errorLista, setErrorLista] = useState(null);
  const [ofertaEnProceso, setOfertaEnProceso] = useState(null);
  const [ofertaPendiente, setOfertaPendiente] = useState(null);
  const [reservaGuardada, setReservaGuardada] = useState(() => leerReservaActiva());
  const [modalAbierto, setModalAbierto] = useState(false);
  const [avisoError, setAvisoError] = useState(null);
  const [categoriaActiva, setCategoriaActiva] = useState('TODAS');
  const [busqueda, setBusqueda] = useState('');
  const [ordenActivo, setOrdenActivo] = useState('DESTACADOS');

  const refOfertas = useRef(null);

  const { categorias, conteos, ofertasFiltradas } = useMemo(() => {
    const mapaConteos = { TODAS: ofertas.length };
    const categoriasDinamicasMap = new Map();

    function resolverCategoriaId(oferta) {
      const tipo = oferta.negocioTipo || 'OTRO';
      const detalle = (oferta.negocioTipoDetalle || '').trim();
      if (tipo === 'OTRO' && detalle) {
        return `OTRO:${normalizarClave(detalle)}`;
      }
      return tipo;
    }

    for (const o of ofertas) {
      const catId = resolverCategoriaId(o);
      mapaConteos[catId] = (mapaConteos[catId] || 0) + 1;

      if (catId.startsWith('OTRO:') && !categoriasDinamicasMap.has(catId)) {
        const detalle = o.negocioTipoDetalle.trim();
        categoriasDinamicasMap.set(catId, {
          id: catId,
          etiqueta: capitalizar(detalle),
          emoji: resolverEmojiDetalle(detalle),
        });
      }
    }

    const categoriasCompletas = [
      ...CATEGORIAS_BASE,
      ...Array.from(categoriasDinamicasMap.values()),
    ];

    const termino = busqueda.trim().toLowerCase();
    const filtradas = ofertas.filter((o) => {
      if (categoriaActiva !== 'TODAS' && resolverCategoriaId(o) !== categoriaActiva) {
        return false;
      }
      if (termino) {
        const texto = `${o.titulo || ''} ${o.negocioNombre || ''} ${o.negocioTipoDetalle || ''}`.toLowerCase();
        return texto.includes(termino);
      }
      return true;
    });

    return {
      categorias: categoriasCompletas,
      conteos: mapaConteos,
      ofertasFiltradas: ordenarOfertas(filtradas, ordenActivo),
    };
  }, [ofertas, categoriaActiva, busqueda, ordenActivo]);

  async function cargarOfertas(opciones = {}) {
    const { silencioso = false } = opciones;
    if (!silencioso) setCargandoLista(true);
    setErrorLista(null);
    try {
      const datos = await obtenerOfertas();
      setOfertas(datos);
    } catch {
      setErrorLista('No pudimos cargar las ofertas. Revisa tu conexión.');
    } finally {
      if (!silencioso) setCargandoLista(false);
    }
  }

  useEffect(() => {
    cargarOfertas();
  }, []);

  function handleAbrirPrevia(oferta) {
    setAvisoError(null);
    setOfertaPendiente(oferta);
    setModalAbierto(true);
  }

  async function handleConfirmarPedido(oferta) {
    setOfertaEnProceso(oferta.id);
    setAvisoError(null);
    try {
      const resultado = await pedirOferta(oferta.id);
      const nuevaReserva = { ...resultado, oferta };
      guardarReservaActiva(nuevaReserva);
      setReservaGuardada(nuevaReserva);
      setOfertaPendiente(null);
      setModalAbierto(true);
      cargarOfertas({ silencioso: true });
    } catch (error) {
      if (error.status === 409) {
        setAvisoError('Justo se agotó esta oferta. Alguien más la pidió primero.');
        cargarOfertas({ silencioso: true });
      } else if (error.status === 429) {
        setAvisoError('Muchos pedidos seguidos. Espera un momento e inténtalo de nuevo.');
      } else {
        setAvisoError('No pudimos generar tu código. Inténtalo de nuevo.');
      }
    } finally {
      setOfertaEnProceso(null);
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

  function handleVerOfertas() {
    refOfertas.current?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div className="pagina">
      <Header />
      {!soloCatalogo && <Hero onVerOfertas={handleVerOfertas} />}

      <main className={`contenido${soloCatalogo ? ' contenido--catalogo' : ''}`} id="ofertas" ref={refOfertas}>
        {avisoError && <div className="aviso aviso--error">{avisoError}</div>}

        {/* Encabezado de la vitrina con badge de Zona Centro */}
        <div className="seccion__encabezado">
          {soloCatalogo && (
            <a href="/" className="catalogo-volver">
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Volver al inicio</span>
            </a>
          )}
          <div className="seccion__badge-zona">
            <span className="seccion__badge-punto" aria-hidden="true" />
            <MapPin size={13} aria-hidden="true" />
            <span>Huamanga · Centro</span>
          </div>
          <h2 className="seccion__titulo">{soloCatalogo ? 'Catálogo de Ofertas' : 'La JAMA de hoy'}</h2>
          <p className="seccion__bajada">
            Excedentes frescos de locales del Centro de Huamanga con 30% a 50% de descuento.
          </p>
        </div>

        {soloCatalogo && !cargandoLista && !errorLista && (
          <div className="catalogo-controles">
            <div className="catalogo-buscador">
              <Search size={17} className="catalogo-buscador__icono" aria-hidden="true" />
              <input
                type="search"
                className="catalogo-buscador__input"
                placeholder="Buscar torta, pan, comida..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                aria-label="Buscar ofertas en el catálogo"
              />
              {busqueda && (
                <button
                  type="button"
                  className="catalogo-buscador__limpiar"
                  onClick={() => setBusqueda('')}
                  aria-label="Limpiar búsqueda"
                >
                  <X size={15} />
                </button>
              )}
            </div>
            <div className="catalogo-orden" role="group" aria-label="Ordenar ofertas">
              {CRITERIOS_ORDEN.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={ordenActivo === c.id}
                  className={`catalogo-orden__btn ${ordenActivo === c.id ? 'catalogo-orden__btn--activo' : ''}`}
                  onClick={() => setOrdenActivo(c.id)}
                >
                  {c.etiqueta}
                </button>
              ))}
            </div>
          </div>
        )}

        {!cargandoLista && !errorLista && ofertas.length > 0 && (
          <FiltroCategorias
            categorias={categorias}
            categoriaSeleccionada={categoriaActiva}
            onSeleccionarCategoria={setCategoriaActiva}
            conteos={conteos}
          />
        )}

        {cargandoLista && <p className="estado">Cargando ofertas de hoy...</p>}
        {!cargandoLista && errorLista && <p className="estado estado--error">{errorLista}</p>}
        {!cargandoLista && !errorLista && ofertas.length === 0 && (
          soloCatalogo ? (
            <div className="filtro-vacio">
              <span className="filtro-vacio__icono">🍽️</span>
              <h3 className="filtro-vacio__titulo">Aún no hay ofertas publicadas hoy</h3>
              <p className="filtro-vacio__desc">
                Los negocios de comida de Huamanga publican sus lotes frescos del día entre las 5:00 p. m. y 8:00 p. m. Únete al grupo de WhatsApp para recibir el aviso apenas salgan.
              </p>
              <div className="filtro-vacio__acciones">
                <a
                  href={ENLACES_JAMA.grupoWhatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="filtro-vacio__btn filtro-vacio__btn--wa press"
                >
                  Avísame por WhatsApp cuando publiquen
                </a>
                <a href="/" className="filtro-vacio__btn filtro-vacio__btn--sec press">
                  Ver cómo funciona JAMA
                </a>
              </div>
            </div>
          ) : (
            <EjemplosIlustrativos />
          )
        )}
        {!cargandoLista && !errorLista && ofertas.length > 0 && ofertasFiltradas.length > 0 && (
          <div className="lista-ofertas">
            {ofertasFiltradas.map((oferta) => (
              <OfertaCard
                key={oferta.id}
                oferta={oferta}
                onPedir={handleAbrirPrevia}
                cargando={ofertaEnProceso === oferta.id}
              />
            ))}
          </div>
        )}
        {!cargandoLista && !errorLista && ofertas.length > 0 && ofertasFiltradas.length === 0 && (
          <div className="filtro-vacio">
            <span className="filtro-vacio__icono">🔍</span>
            <h3 className="filtro-vacio__titulo">No encontramos ofertas con ese filtro</h3>
            <p className="filtro-vacio__desc">
              Prueba limpiando la búsqueda o explorando todas las categorías disponibles hoy.
            </p>
            <button
              type="button"
              className="filtro-vacio__btn press"
              onClick={() => {
                setCategoriaActiva('TODAS');
                setBusqueda('');
              }}
            >
              Ver todas las ofertas
            </button>
          </div>
        )}
      </main>

      <ModalReservaConcierge
        ofertaPendiente={modalAbierto ? ofertaPendiente : null}
        confirmacion={modalAbierto && !ofertaPendiente ? reservaGuardada : null}
        cargando={Boolean(ofertaEnProceso)}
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

      {!soloCatalogo && (
        <>
          <ComoFunciona />
          <ComunidadWhatsapp />
          <Faq />
          <CtaNegocio />
        </>
      )}

      <footer className="pie">
        <div className="pie__interior">
          <div className="pie__marca">
            <img src={logoJama} alt="JAMA" className="pie__logo" />
            <p className="pie__eslogan">La comida más rica de Ayacucho, sin desperdicios.</p>
          </div>
          <div className="pie__enlaces">
            <a href="/catalogo" className="pie__enlace">Catálogo</a>
            <span aria-hidden="true"> · </span>
            <a href="/bio" className="pie__enlace">Conoce JAMA</a>
            <span aria-hidden="true"> · </span>
            <a
              href={ENLACES_JAMA.grupoWhatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="pie__enlace"
            >
              Grupo WhatsApp
            </a>
            <span aria-hidden="true"> · </span>
            <a
              href={ENLACES_JAMA.facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="pie__enlace"
            >
              Facebook
            </a>
            <span aria-hidden="true"> · </span>
            <a
              href={ENLACES_JAMA.tiktok}
              target="_blank"
              rel="noopener noreferrer"
              className="pie__enlace"
            >
              TikTok
            </a>
            <span aria-hidden="true"> · </span>
            <a href="/negocios" className="pie__enlace">Para Negocios</a>
            <span aria-hidden="true"> · </span>
            <a href="/terminos" className="pie__enlace">Términos</a>
          </div>
          <p className="pie__legal">
            © {ANIO_ACTUAL} JAMA · Huamanga, Ayacucho. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
