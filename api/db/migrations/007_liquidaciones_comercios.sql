-- JAMA · Etapa 28: Liquidaciones Concierge a Comercios (RN-11)
-- Registra cuándo el administrador de JAMA transfirió por Yape el monto de
-- cada pedido VENDIDO al comercio aliado, evitando dobles pagos.

ALTER TABLE codigos_canje
  ADD COLUMN IF NOT EXISTS liquidado_en timestamptz,
  ADD COLUMN IF NOT EXISTS liquidado_por uuid,
  ADD COLUMN IF NOT EXISTS liquidacion_ref text;

CREATE INDEX IF NOT EXISTS idx_codigos_canje_liquidacion
  ON codigos_canje (negocio_id, estado, liquidado_en)
  WHERE estado = 'VENDIDO';
