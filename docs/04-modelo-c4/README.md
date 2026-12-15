# Modelo C4 de JAMA

[Trabajo final](../05-trabajo-final/README.md) · [Índice de ingeniería](../README.md)

| Nivel | Pregunta que responde |
| --- | --- |
| [1. Contexto](Nivel1-DiagramadeContextodelSistema.md) | ¿Quién usa JAMA y qué sistemas externos intervienen? |
| [2. Contenedores](Nivel2-DiagramadeContenedores.md) | ¿Cómo se comunican el navegador, la API y los almacenes de datos? |
| [3. Componentes](Nivel3-Diagrama-de-Componentes.md) | ¿Cómo se reparten las responsabilidades entre los módulos? |
| [4. Código](Nivel4-DiagramadeCodigo.md) | ¿Qué clases y estados participan en un pedido? |

## Despliegue de la aplicación

![Contenedores y servicios de JAMA](../05-trabajo-final/despliegue.png)

La fila inferior distingue la validación del código en GitHub Actions del alojamiento en Vercel. El flujo de pago vigente se describe en [ADR-013](../02-arquitectura-software/decisiones/ADR-013-flujo-concierge-cobro-yape-y-publicacion-asistida.md). Las versiones iniciales de los diagramas muestran la evolución del diseño.
