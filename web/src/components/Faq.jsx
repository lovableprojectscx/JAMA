import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const PREGUNTAS = [
  {
    pregunta: '¿Por qué tienen entre 30% y 50% de descuento?',
    respuesta:
      'Los negocios de comida de Huamanga (pastelerías, panaderías, cevicherías y restaurantes) preparan fresco cada día y liquidan sus porciones disponibles antes de cerrar. Tú ahorras y ellos evitan desperdicios.',
  },
  {
    pregunta: '¿Necesito registrarme o poner tarjeta?',
    respuesta: 'No. Cero registros y cero tarjetas. Generas tu código gratis en 1 toque.',
  },
  {
    pregunta: '¿Cómo y por qué le yapeo a JAMA?',
    respuesta:
      'Al generar tu código tienes 30 minutos para yapear el monto exacto a la cuenta oficial de JAMA (sin comisión) y enviar tu captura por el botón automático de WhatsApp. JAMA confirma tu pago, asegura tu porción con la tienda y le liquida el dinero al local. Si justo se agotara la última unidad antes de validar, te devolvemos el 100% por Yape al instante.',
  },
  {
    pregunta: '¿A qué hora y dónde recojo?',
    respuesta:
      'En el local indicado dentro de la ventana de recojo que figura en cada oferta (generalmente entre las 5:00 p. m. y 8:00 p. m.). Cada ficha muestra la hora de preparación, la hora límite y la ruta en Google Maps.',
  },
  {
    pregunta: '¿Qué hago con el código de 4 letras?',
    respuesta: 'Díselo o muéstraselo al encargado al llegar para que te entregue tu pedido confirmado.',
  },
  {
    pregunta: '¿Tienes un negocio de comida en Ayacucho?',
    respuesta:
      'Toca "Para negocios" arriba, solicita tu cuenta en menos de 2 minutos y publica tus lotes del día sin costo durante el piloto.',
  },
];

export default function Faq() {
  const [abierta, setAbierta] = useState(null);

  return (
    <section className="faq" id="faq">
      <div className="seccion__encabezado">
        <p className="seccion__etiqueta">Dudas</p>
        <h2 className="seccion__titulo">Preguntas frecuentes</h2>
      </div>
      <div className="faq__lista">
        {PREGUNTAS.map((item, indice) => {
          const estaAbierta = abierta === indice;
          return (
            <div className="faq__item" key={item.pregunta}>
              <button
                type="button"
                className="faq__pregunta"
                aria-expanded={estaAbierta}
                onClick={() => setAbierta(estaAbierta ? null : indice)}
              >
                {item.pregunta}
                <ChevronDown
                  aria-hidden="true"
                  className={`faq__icono ${estaAbierta ? 'faq__icono--abierta' : ''}`}
                />
              </button>
              {estaAbierta && <p className="faq__respuesta">{item.respuesta}</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
