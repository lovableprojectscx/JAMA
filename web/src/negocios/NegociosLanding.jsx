import {
  TrendingUp,
  Users,
  Sliders,
  ShieldCheck,
  ArrowRight,
  Banknote,
  Sparkles,
  MessageCircle,
} from 'lucide-react';
import logoJama from '../assets/jama-logo.png';
import { ENLACES_JAMA } from '../compartido/enlaces-jama.js';
import './negocios.css';

const ANIO_ACTUAL = 2026;

export default function NegociosLanding() {
  return (
    <div className="negocios-pagina">
      {/* Header */}
      <header className="negocios-header">
        <div className="negocios-header__interior">
          <a href="/" aria-label="JAMA, inicio">
            <img src={logoJama} alt="JAMA" width="92" height="44" />
          </a>
          <div className="negocios-header__acciones">
            <a href="/panel" className="negocios-header__link-panel">
              Ya tengo cuenta
            </a>
            <a href="/negocios/registro" className="negocios-header__btn-unirme press">
              Quiero unirme
            </a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="negocios-hero">
        <span className="negocios-hero__tag">Huamanga · Negocios de comida</span>
        <h1 className="negocios-hero__titulo">
          Vende lo que te queda al cierre,{' '}
          <span className="negocios-hero__resalte">en vez de perderlo</span>
        </h1>
        <p className="negocios-hero__bajada">
          Ayudamos a pastelerías, panaderías, cevicherías y restaurantes de Huamanga a recuperar el valor de sus porciones frescas del día. Publica en menos de 2 minutos desde tu celular (o con nuestra ayuda por WhatsApp) y tus vecinos recogen en tu local.
        </p>

        <div className="negocios-hero__acciones">
          <a href="/negocios/registro" className="negocios-btn-primario press">
            Quiero unirme a JAMA <ArrowRight size={18} />
          </a>
          <a
            href={ENLACES_JAMA.whatsappNegocios}
            target="_blank"
            rel="noopener noreferrer"
            className="negocios-btn-wa press"
          >
            <MessageCircle size={17} aria-hidden="true" />
            ¿Tienes dudas? Escríbenos por WhatsApp
          </a>
          <a href="/panel" className="negocios-btn-secundario">
            ¿Ya tienes cuenta? Ingresar al panel →
          </a>
        </div>

        {/* Insignias de confianza */}
        <div className="negocios-insignias">
          <span className="negocios-insignia">
            <Sparkles size={15} color="#7a5e0b" /> Piloto 100% gratis (S/ 0)
          </span>
          <span className="negocios-insignia">
            <Banknote size={15} color="#2f6b1f" /> Venta pagada por Yape antes del recojo
          </span>
          <span className="negocios-insignia">
            <ShieldCheck size={15} color="#1e2b4d" /> Cero costo si no vendes
          </span>
        </div>
      </section>

      {/* 1. Por qué te conviene */}
      <section className="negocios-seccion">
        <div className="negocios-seccion__header">
          <span className="negocios-seccion__kicker">Beneficios</span>
          <h2 className="negocios-seccion__titulo">¿Por qué vender en JAMA?</h2>
          <p className="negocios-seccion__subtitulo">
            Diseñado para que recuperes costos y ganes clientes sin complicar tu cierre de caja.
          </p>
        </div>

        <div className="negocios-beneficios-grid">
          <div className="negocios-tarjeta-beneficio">
            <div className="negocios-tarjeta-beneficio__icono">
              <TrendingUp size={24} />
            </div>
            <h3 className="negocios-tarjeta-beneficio__titulo">Recuperas tu inversión</h3>
            <p className="negocios-tarjeta-beneficio__desc">
              Cada torta, pan o plato que sobra en vitrina es costo perdido. Con descuentos de entre 30% y 50% recuperas tus insumos en lugar de desecharlos.
            </p>
          </div>

          <div className="negocios-tarjeta-beneficio">
            <div className="negocios-tarjeta-beneficio__icono">
              <Users size={24} />
            </div>
            <h3 className="negocios-tarjeta-beneficio__titulo">Clientes nuevos de tu zona</h3>
            <p className="negocios-tarjeta-beneficio__desc">
              Vecinos de Huamanga que aún no te conocían prueban tus productos al cierre y regresan
              después como clientes habituales a precio regular.
            </p>
          </div>

          <div className="negocios-tarjeta-beneficio">
            <div className="negocios-tarjeta-beneficio__icono">
              <Sliders size={24} />
            </div>
            <h3 className="negocios-tarjeta-beneficio__titulo">Tú eliges qué y a qué hora</h3>
            <p className="negocios-tarjeta-beneficio__desc">
              Tú decides qué publicar, cuántas unidades te quedaron, el descuento (entre 30% y 50%) y tu propio horario de cierre. Puedes pausar o agotar una oferta en un toque.
            </p>
          </div>

          <div className="negocios-tarjeta-beneficio">
            <div className="negocios-tarjeta-beneficio__icono">
              <Banknote size={24} />
            </div>
            <h3 className="negocios-tarjeta-beneficio__titulo">Piloto gratuito y sin letra chica</h3>
            <p className="negocios-tarjeta-beneficio__desc">
              Durante la etapa piloto en Huamanga es 100% gratis: cero inscripción, cero mensualidades y cero comisiones. Al finalizar el piloto te avisaremos con anticipación antes de aplicar cualquier tarifa por venta concretada.
            </p>
          </div>
        </div>
      </section>

      {/* 2. Cómo funciona */}
      <section className="negocios-seccion">
        <div className="negocios-seccion__header">
          <span className="negocios-seccion__kicker">Así de fácil</span>
          <h2 className="negocios-seccion__titulo">Cómo funciona para tu negocio</h2>
          <p className="negocios-seccion__subtitulo">
            En 3 pasos simples, sin instalar apps ni depender de repartidores.
          </p>
        </div>

        <div className="negocios-pasos-lista">
          <div className="negocios-paso-card">
            <div className="negocios-paso-card__numero">1</div>
            <div className="negocios-paso-card__contenido">
              <h3>Publicas en menos de 2 minutos</h3>
              <p>
                Al acercarse tu hora de cierre, entras a tu panel desde el celular (o nos envías la foto y cantidad por WhatsApp para publicarla por ti) indicando precio de oferta, cantidad y hora límite de recojo.
              </p>
            </div>
          </div>

          <div className="negocios-paso-card">
            <div className="negocios-paso-card__numero">2</div>
            <div className="negocios-paso-card__contenido">
              <h3>JAMA valida el Yape y asegura la venta</h3>
              <p>
                El cliente reserva en la web, yapea el monto exacto a JAMA y envía su constancia por WhatsApp. Solo cuando confirmamos el pago te enviamos la orden con el código de 4 letras, evitando reservas falsas.
              </p>
            </div>
          </div>

          <div className="negocios-paso-card">
            <div className="negocios-paso-card__numero">3</div>
            <div className="negocios-paso-card__contenido">
              <h3>Entregas en tienda y recibes tu liquidación</h3>
              <p>
                El cliente recoge en tu local dentro del horario que tú definiste mostrando su código confirmado. JAMA te transfiere el 100% de tus ventas por Yape en tu corte acordado sin comisiones durante el piloto.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Qué necesitas */}
      <section className="negocios-seccion">
        <div className="negocios-seccion__header">
          <span className="negocios-seccion__kicker">Requisitos</span>
          <h2 className="negocios-seccion__titulo">Qué necesitas para empezar</h2>
        </div>

        <div className="negocios-requisitos-caja">
          <ul className="negocios-requisitos-lista">
            <li className="negocios-requisito-item">
              <span className="negocios-requisito-check">✓</span>
              <div>
                <strong>Local físico de comida en Huamanga</strong>
                <span>Pastelería, panadería, cevichería, cafetería o restaurante donde los clientes puedan recoger su pedido.</span>
              </div>
            </li>
            <li className="negocios-requisito-item">
              <span className="negocios-requisito-check">✓</span>
              <div>
                <strong>Celular con WhatsApp y cuenta Yape</strong>
                <span>Para recibir confirmaciones de pedidos, soporte directo y las liquidaciones de tus ventas.</span>
              </div>
            </li>
            <li className="negocios-requisito-item">
              <span className="negocios-requisito-check">✓</span>
              <div>
                <strong>Datos básicos de tu local (sin trámites pesados)</strong>
                <span>Solo nombre comercial, dirección, correo para tu panel y número de WhatsApp; no exigimos pagos previos.</span>
              </div>
            </li>
            <li className="negocios-requisito-item">
              <span className="negocios-requisito-check">✓</span>
              <div>
                <strong>Compromiso de frescura del día</strong>
                <span>
                  Solo se publican alimentos preparados en la misma jornada, bien conservados y aptos para consumo inmediato.
                </span>
              </div>
            </li>
          </ul>
        </div>
      </section>

      {/* 4. Preguntas Frecuentes */}
      <section className="negocios-seccion">
        <div className="negocios-seccion__header">
          <span className="negocios-seccion__kicker">Dudas frecuentes</span>
          <h2 className="negocios-seccion__titulo">Preguntas de negocios</h2>
        </div>

        <div className="negocios-faq-tarjeta">
          <div className="negocios-faq-item">
            <h4>¿Cuánto cuesta vender en JAMA durante y después del piloto?</h4>
            <p>
              Durante el piloto en Huamanga es <strong>100% gratuito</strong> (S/ 0 de inscripción, S/ 0 de mensualidad y 0% de comisión). Cuando concluya el piloto, nunca cobraremos costos fijos si no vendes y te avisaremos con anticipación cualquier comisión por venta efectiva para que decidas libremente si continúas.
            </p>
          </div>

          <div className="negocios-faq-item">
            <h4>¿Cómo y cuándo recibo el dinero de mis ventas por Yape?</h4>
            <p>
              Para protegerte de clientes que reservan y no llegan, JAMA valida el pago por Yape antes de autorizar la entrega. Luego te transferimos el <strong>100% del monto vendido</strong> a tu cuenta Yape en el cierre de la jornada o en tu corte diario acordado, con el detalle de cada código entregado.
            </p>
          </div>

          <div className="negocios-faq-item">
            <h4>¿Qué pasa si un cliente genera un código pero no paga?</h4>
            <p>
              El código vence automáticamente a los 30 minutos si el cliente no envía su pago por WhatsApp y <strong>tu stock nunca se bloquea sin pago validado</strong>, así no pierdes ninguna venta en mostrador.
            </p>
          </div>

          <div className="negocios-faq-item">
            <h4>¿Puedo elegir mi propio horario de cierre?</h4>
            <p>
              Sí. Aunque la mayoría de comercios publica entre las 5:00 p. m. y 8:00 p. m., tú decides la hora exacta en que abres y cierras el recojo cada día según tu jornada.
            </p>
          </div>

          <div className="negocios-faq-item">
            <h4>¿Cuánto demora la aprobación de mi solicitud?</h4>
            <p>
              Revisamos cada negocio manualmente para cuidar la calidad de la plataforma. Te
              escribiremos por WhatsApp en menos de 24 horas para confirmar tu cuenta y guiarte en tu primera publicación.
            </p>
          </div>

          <div className="negocios-faq-item">
            <h4>¿Puedo pausar una oferta si un cliente compra directo en mi tienda?</h4>
            <p>
              Sí. Desde tu panel móvil puedes pausar, reactivar o dar por agotada cualquier oferta en
              cualquier momento con un solo toque.
            </p>
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="negocios-cta-final">
        <h2>¿Listo para no perder lo que te queda hoy?</h2>
        <p>
          Súmate al piloto gratuito en Huamanga y convierte tus porciones del día en ingresos recuperados sin costo fijo.
        </p>
        <div className="negocios-cta-final__acciones">
          <a href="/negocios/registro" className="negocios-btn-lima press">
            Solicitar cuenta de negocio <ArrowRight size={18} />
          </a>
          <a
            href={ENLACES_JAMA.whatsappNegocios}
            target="_blank"
            rel="noopener noreferrer"
            className="negocios-btn-wa-claro press"
          >
            <MessageCircle size={17} aria-hidden="true" />
            Consultar por WhatsApp
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="negocios-footer">
        <p>© {ANIO_ACTUAL} JAMA · Huamanga, Ayacucho</p>
        <p>
          <a href="/">Ir a la vitrina de clientes</a> ·{' '}
          <a href="/panel">Panel de negocio</a> ·{' '}
          <a href="/terminos">Términos y Condiciones</a>
        </p>
      </footer>
    </div>
  );
}
