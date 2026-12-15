# Validación técnica de JAMA

[Volver a los 16 criterios](../README.md) · [Instalación local](../ejecucion.md)

## Entorno y versión

La revisión de teoría del 14 y 15 de diciembre de 2026 partió de [3d05c66](https://github.com/lovableprojectscx/JAMA/tree/3d05c6644185a55d26c4e6b5a2e8ea9864379fe6). Las pruebas locales usaron datos ficticios, Node.js 24 y PostgreSQL aislado. Esa copia incluye cambios en la reutilización de conexiones, pruebas de integración, el escenario de k6 y la cabecera de caché. Los archivos de esta carpeta documentan esa ejecución local. La [ejecución de CI del código base](https://github.com/lovableprojectscx/JAMA/actions/runs/46760674112) es independiente.

| Comprobación | Resultado | Evidencia |
| --- | --- | --- |
| API y arquitectura | 147 pruebas aprobadas | [Salida de Node](api.txt) |
| Interfaz | 15 pruebas aprobadas | [Salida de Node](web.txt) |
| Concurrencia y seguridad | 15 pruebas aprobadas | [Pruebas con PostgreSQL](integracion.txt) |
| Tienda y reserva | HTTP 201 en escritorio y móvil, código visible y stock intacto | [Recorrido de prueba](e2e.txt) |
| Búsqueda de oferta | Índice primario sobre 50 072 filas, 0,124 ms en una consulta | [Plan de PostgreSQL](escala.txt) |

En la prueba de concurrencia se emitieron 50 códigos para tres unidades y luego se solicitaron 50 confirmaciones simultáneas. La base registró tres ventas, 47 solicitudes pendientes y cero unidades restantes. La corrección local reutiliza la conexión de cada transacción para evitar que esta solicite una segunda conexión al grupo.

## Desempeño local

| Escenario de k6 | Usuarios virtuales | Solicitudes HTTP | Percentil 95 | Errores HTTP |
| --- | ---: | ---: | ---: | ---: |
| [Catálogo, perfiles y pedidos](k6.txt) | 5 | 86 | 102,90 ms | 0 |
| [Catálogo y perfiles](lectura.txt) | 30 | 538 | 6,26 ms | 0 |

Cada perfil duró 20 segundos. Las cargas incluyen operaciones diferentes. Estos datos no establecen la capacidad máxima de producción. El [script histórico del Sprint 2](../../../tests/carga/k6-prueba-carga-2000-vu.js) apunta por defecto al servicio público y usa una ruta de pedido anterior. No debe ejecutarse contra producción.

## Despliegue público

[Comprobación de DNS, HTTPS y CDN](jama-idenza-site.txt). Vercel devolvió HTTP 200 en la portada, el panel y la API. La portada y el panel registraron HIT. El listado de ofertas registró MISS. La cabecera de cinco segundos se comprobó en local. Un acierto en el catálogo de producción y el despliegue automático de la revisión local quedan pendientes de verificación.
