# Trabajo final de teoría · Arquitectura de Software

**JAMA · UNSCH · IS-488 · 2026-II**<br>
[Inicio](../../README.md) · [Aplicación](https://jama.idenza.site/) · [Evidencias](evidencias/README.md) · [Ejecución local](ejecucion.md) · [Laboratorio](../06-laboratorio/README.md)

## El problema de la última porción

Cuando varias personas solicitan las últimas unidades de una oferta, la aplicación debe impedir que el inventario quede en negativo. JAMA permite generar códigos sin apartar porciones. Al confirmar el pago, el servidor bloquea la oferta y registra la venta dentro de una transacción. Este diseño mantiene disponible el stock mientras el cliente decide y deja un riesgo operativo cuando un pago externo llega después de agotarse el producto.

[Ver el diagrama de despliegue](despliegue.png) · [Seguir un pedido en el código](../../api/src/modulos/pedidos/aplicacion/resolver-pedido.caso-uso.js) · [Consultar los resultados de concurrencia](evidencias/README.md)

## Guía de los 16 criterios

La tabla indica dónde inspeccionar cada criterio. Las dos últimas filas identifican los materiales de la sustentación que se entregan por separado.

| N.º | Criterio | Evidencia o punto de entrada |
| --- | --- | --- |
| 1 | Problema y requerimientos | [Necesidad del negocio](../01-analisis-de-sistema/00-necesidad-del-negocio.md) · [Requisitos funcionales](../01-analisis-de-sistema/03-requisitos-funcionales.md) |
| 2 | Análisis y diseño | [Historias de usuario](../01-analisis-de-sistema/02-historias-del-usuario.md) · [Modelo relacional](../03-diseno-de-software/modelo-datos-erd.md) |
| 3 | Arquitectura de alto y bajo nivel | [Cuatro niveles C4](../04-modelo-c4/README.md) · [Decisiones](../02-arquitectura-software/decisiones/README.md) |
| 4 | Desarrollo basado en SDD | [Documento de diseño](../03-diseno-de-software/README.md) · [Especificación de pedidos](../03-diseno-de-software/plan-flujo-concierge-cobro-yape-y-publicacion-asistida.md) |
| 5 | Pruebas unitarias e integración | [Dominio](../../api/tests/dominio/) · [Integración](../../api/tests/integracion/) · [Web](../../web/tests/) · [Resultados locales](evidencias/README.md) |
| 6 | Pruebas de extremo a extremo | [Escenarios de navegador](../../web/e2e-certificacion.mjs) · [Prueba de reserva](evidencias/e2e.txt) |
| 7 | Interfaz y experiencia de usuario | [Galería por rol y dispositivo](../../capturas/README.md) |
| 8 | Escalabilidad de frontend y backend | [Configuración de servicios](../../vercel.json) · [Grupo de conexiones](../../api/src/compartido/infraestructura/db.js) · [Carga de lectura](evidencias/lectura.txt) |
| 9 | Escalabilidad de la base de datos | [Índices iniciales](../../api/db/migrations/001_init.sql) · [Plan de consulta con 50 072 filas](evidencias/escala.txt) |
| 10 | Dominio, DNS y CDN | [Verificación de jama.idenza.site](evidencias/jama-idenza-site.txt) |
| 11 | Caché | [Cabecera comprobada en local](evidencias/e2e.txt) · [Resultados públicos por ruta](evidencias/jama-idenza-site.txt) |
| 12 | CI/CD | [Flujo de integración](../../.github/workflows/ci.yml) · [GitHub Actions](https://github.com/lovableprojectscx/JAMA/actions) · [Configuración de despliegue](../../vercel.json) |
| 13 | Pruebas de carga con k6 | [Perfil mixto](evidencias/k6.txt) · [Solo lectura](evidencias/lectura.txt) |
| 14 | Código y base de datos en GitHub | [API](../../api/) · [Web](../../web/) · [Migraciones 001 a 007](../../api/db/migrations/) |
| 15 | Informe final | Informe de teoría de ocho páginas y anexo de arquitectura, entregados por separado. [Resumen técnico](evidencias/README.md) |
| 16 | Presentación y dominio del tema | Sustentación de 17 diapositivas. La lámina 4 explica el [modelo de despliegue](despliegue.png). |

## Alcance de la revisión

El código publicado, las mediciones de la copia local y las observaciones del servicio público corresponden a entornos distintos. La [ficha de evidencias](evidencias/README.md) especifica qué se ejecutó y qué queda por verificar. Los [informes de los sprints](../06-laboratorio/README.md) conservan los resultados de laboratorio de cada etapa.
