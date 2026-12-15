# JAMA · Arquitectura de Software

**Universidad Nacional de San Cristóbal de Huamanga · Ingeniería de Sistemas · IS-488 · 2026-II**

JAMA permite a los comercios de comida de Huamanga publicar las porciones disponibles al cierre del día. El cliente consulta el precio y la hora de recojo, solicita un código y envía su comprobante de pago. JAMA valida la venta.

**[Revisar los 16 criterios del trabajo final](docs/05-trabajo-final/README.md)** · [Aplicación pública](https://jama.idenza.site/) · [API documentada](https://jama.idenza.site/api/docs/) · [Sprints de laboratorio](docs/06-laboratorio/README.md)

## ¿Dónde vive JAMA?

![Modelo de despliegue con IONOS, Vercel, React, Express, Supabase y GitHub Actions](docs/05-trabajo-final/despliegue.png)

La web y la API comparten un dominio. Vercel enruta las solicitudes al frontend de React o a la API de Express. El backend es un **monolito modular** con cuatro módulos. Cada uno organiza el código en presentación, aplicación, dominio e infraestructura.

| Módulo | Responsabilidad | Código para revisar |
| --- | --- | --- |
| [Acceso](api/src/modulos/acceso/) | Identidad y permisos | [Inicio de sesión](api/src/modulos/acceso/aplicacion/login.caso-uso.js) |
| [Negocios](api/src/modulos/negocios/) | Afiliación y visibilidad de tiendas | [Verificación del comercio](api/src/modulos/negocios/aplicacion/verificar-negocio-activo.caso-uso.js) |
| [Ofertas](api/src/modulos/ofertas/) | Precio, vigencia e inventario | [Reglas de la oferta](api/src/modulos/ofertas/dominio/oferta.js) |
| [Pedidos](api/src/modulos/pedidos/) | Códigos, ventas y liquidaciones | [Confirmación del pago](api/src/modulos/pedidos/aplicacion/resolver-pedido.caso-uso.js) |

## ¿Cuándo se descuenta la última unidad?

1. [PedirOferta](api/src/modulos/pedidos/aplicacion/pedir-oferta.caso-uso.js) verifica la disponibilidad y genera un código válido por 30 minutos. El stock sigue disponible.
2. El administrador verifica el pago externo por Yape. [ResolverPedido](api/src/modulos/pedidos/aplicacion/resolver-pedido.caso-uso.js) comprueba el código y solicita una unidad a Ofertas.
3. El [repositorio de ofertas](api/src/modulos/ofertas/infraestructura/oferta-repository-pg.js) bloquea la fila en PostgreSQL. La [unidad de trabajo](api/src/compartido/infraestructura/unidad-de-trabajo-pg.js) confirma la venta y el descuento juntos o revierte ambos.

Si el producto se agota después de una transferencia, el equipo debe conciliar ese pago por separado. [Ver la decisión del flujo de pago](docs/02-arquitectura-software/decisiones/ADR-013-flujo-concierge-cobro-yape-y-publicacion-asistida.md).

## Recorrido del repositorio

| Para revisar | Abrir |
| --- | --- |
| Problema, requisitos y diseño | [Índice de ingeniería](docs/README.md) · [Documento de diseño](docs/03-diseno-de-software/README.md) |
| Arquitectura | [Modelo C4](docs/04-modelo-c4/README.md) · [Decisiones arquitectónicas](docs/02-arquitectura-software/decisiones/README.md) |
| Implementación | [Guía de la API](api/README.md) · [Interfaz web](web/README.md) · [Siete migraciones SQL](api/db/migrations/) |
| Ejecución y pruebas | [Instalación local](docs/05-trabajo-final/ejecucion.md) · [Evidencias y límites](docs/05-trabajo-final/evidencias/README.md) |
| Automatización | [GitHub Actions](.github/workflows/ci.yml) · [Ejecuciones](https://github.com/lovableprojectscx/JAMA/actions) · [Configuración de Vercel](vercel.json) |
| Evolución del proyecto | [Laboratorio](docs/06-laboratorio/README.md) · [Bitácora del MVP](REPORTE.md) |

Para comprobar la aplicación sin modificar datos, abre la [vitrina](https://jama.idenza.site/) o el [listado de ofertas en JSON](https://jama.idenza.site/api/v1/ofertas).
