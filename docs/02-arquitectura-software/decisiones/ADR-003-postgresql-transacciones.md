# ADR-003: PostgreSQL con transacción y bloqueo de fila para confirmar ventas

- **Estado:** Aceptada
- **Drivers:** DA02 (sin sobreventa), AC02 (consistencia)

## Contexto
Una oferta de cierre tiene pocas unidades (por ejemplo, 3 tortas) y se concentra en la hora de cierre. Si dos clientes tocan "Pedir" al mismo tiempo, ambos podrían leer `stock = 1` y recibir un código, lo que produce una sobreventa y un cliente que paga por algo que no existe.

## Decisión
- Usar **PostgreSQL** como base de datos (también es una restricción del curso, RC05).
- Según ADR-013, `PedirOferta` verifica vigencia y disponibilidad. El código dura 30 minutos y no aparta stock. Las lecturas reutilizan la conexión de la transacción.
- Al validar el pago, `ResolverPedido` bloquea el código y luego la oferta mediante `SELECT … FOR UPDATE`. Descuenta una unidad y registra la venta dentro de la misma transacción.
- PostgreSQL exige `CHECK (stock >= 0)`.
- El caso de uso depende del puerto `UnidadDeTrabajo`, no de `pg` directamente (ADR-002).

## Alternativas consideradas
| Alternativa | Por qué se descartó |
|---|---|
| Base de datos NoSQL (MongoDB) | Las transacciones con bloqueo son más complejas, y el modelo de este sistema es relacional (negocio → oferta → código). |
| Validar el stock solo en el código de la aplicación | Hay una condición de carrera entre la lectura y la escritura. |
| Bloqueo optimista con versión | Es válido, pero obliga a reintentar en la hora de mayor carga; el bloqueo de fila es más simple para este volumen. |

## Consecuencias
La prueba local con 50 códigos y tres unidades registró tres ventas y 47 rechazos por agotamiento. Los códigos pendientes vencen sin reponer stock. Dos clientes podrían transferir dinero antes de la última confirmación. La conciliación de ese pago externo queda fuera de la transacción SQL.
