# API de JAMA

[Inicio](../README.md) · [Ejecución local](../docs/05-trabajo-final/ejecucion.md) · [Contrato OpenAPI](docs/openapi.yaml)

[crear-aplicacion.js](src/crear-aplicacion.js) conecta los módulos, los repositorios y los adaptadores. [app.js](src/api/app.js) monta las rutas bajo `/api/v1`. El proceso local arranca desde [server.js](src/server.js) y Vercel usa [entrada-vercel.js](src/entrada-vercel.js).

| Directorio | Contenido |
| --- | --- |
| [src/modulos](src/modulos/) | Acceso, Negocios, Ofertas y Pedidos |
| [src/compartido](src/compartido/) | Errores de dominio, conexiones y transacciones |
| [db/migrations](db/migrations/) | Esquema SQL versionado desde el modelo inicial hasta las liquidaciones |
| [tests](tests/) | Dominio, arquitectura, expiración, integración, seguridad y concurrencia |

El [servidor local](src/jobs/expirar-reservas.job.js) programa la expiración cada minuto. La [configuración de Vercel](../vercel.json) programa la ruta de expiración a las 09:00 UTC. El caso de uso comprueba el vencimiento al confirmar, incluso si la tarea todavía no ha actualizado el estado.
