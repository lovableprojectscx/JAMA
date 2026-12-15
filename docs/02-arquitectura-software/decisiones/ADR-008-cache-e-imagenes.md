# ADR-008: Caché del listado e imágenes optimizadas

- **Estado:** Aceptada
- **Drivers:** DA05 (rendimiento móvil), AC01

## Contexto
Entre las 17:00 y las 21:00, muchos clientes abren el listado de ofertas desde celulares con datos móviles. El listado es la consulta más repetida, y las fotos son lo que más pesa en la página.

## Política evaluada en la copia local de teoría
El listado público de ofertas admite caché HTTP compartida durante cinco segundos. El navegador debe revalidar y la API vuelve a consultar PostgreSQL al crear el código y al confirmar una venta. La cabecera se prueba de forma local. La [verificación pública](../../05-trabajo-final/evidencias/jama-idenza-site.txt) registró un MISS en la API. La política de cinco segundos todavía requiere validación en producción.

La propuesta inicial de un decorador en memoria con duración de 30 segundos y paginación queda como alternativa. Las imágenes de ofertas se procesan por separado con el adaptador WebP.

## Consecuencias
El catálogo puede mostrar una unidad que acaba de agotarse. La aplicación debe manejar la respuesta de disponibilidad del servidor. Las rutas privadas y los pedidos quedan fuera de esta política.
