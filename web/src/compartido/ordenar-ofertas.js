export const CRITERIOS_ORDEN = [
  { id: 'DESTACADOS', etiqueta: 'Destacados' },
  { id: 'DESCUENTO', etiqueta: 'Mayor descuento' },
  { id: 'PRECIO_ASC', etiqueta: 'Menor precio' },
  { id: 'CIERRA_PRONTO', etiqueta: 'Cierra pronto' },
];

function precioEfectivo(o) {
  return Number(o.precioVigente ?? o.precioOferta ?? 0);
}

function descuentoEfectivo(o) {
  if (typeof o.porcentajeDescuento === 'number') return o.porcentajeDescuento;
  const carta = Number(o.precioCarta || 0);
  if (carta <= 0) return 0;
  return Math.round((1 - precioEfectivo(o) / carta) * 100);
}

export function ordenarOfertas(ofertas = [], criterio = 'DESTACADOS') {
  const copia = [...ofertas];
  if (criterio === 'DESCUENTO') {
    return copia.sort((a, b) => descuentoEfectivo(b) - descuentoEfectivo(a));
  }
  if (criterio === 'PRECIO_ASC') {
    return copia.sort((a, b) => precioEfectivo(a) - precioEfectivo(b));
  }
  if (criterio === 'CIERRA_PRONTO') {
    return copia.sort((a, b) => new Date(a.horaLimite || 0).getTime() - new Date(b.horaLimite || 0).getTime());
  }
  return copia;
}
