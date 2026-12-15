# Aplicación web de JAMA

[Inicio](../README.md) · [Instalación local](../docs/05-trabajo-final/ejecucion.md) · [Capturas](../capturas/README.md)

La aplicación usa React y Vite. El [cliente HTTP](src/api.js) obtiene la URL de la API desde `VITE_API_URL`. Las variables con prefijo `VITE_` son públicas.

| Ruta | Uso | Código |
| --- | --- | --- |
| `/` y `/catalogo` | Consulta de ofertas | [Vitrina](src/App.jsx) |
| `/t/:slug` | Perfil público del comercio | [Tienda](src/tienda/PerfilTienda.jsx) |
| `/panel` | Gestión de ofertas y perfil del comercio | [Panel](src/panel/) |
| `/admin` | Aprobación de negocios y validación de pagos | [Administración](src/admin/AdminPanel.jsx) |

El [modal de reserva](src/components/ModalReservaConcierge.jsx) presenta los pasos de pago y recojo. Las [pruebas de interfaz](tests/) cubren horarios, ordenamiento, métricas y persistencia de la reserva.
