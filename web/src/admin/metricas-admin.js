const MS_DIA = 24 * 60 * 60 * 1000;
const KG_CO2_POR_RACION = 2.5;
const LITROS_AGUA_POR_RACION = 800;

function fechaInicioPeriodo(periodo, ahora = new Date()) {
  const base = ahora instanceof Date ? new Date(ahora.getTime()) : new Date(ahora);
  if (periodo === 'hoy') {
    base.setHours(0, 0, 0, 0);
    return base.getTime();
  }
  if (periodo === 'semana') {
    return base.getTime() - 7 * MS_DIA;
  }
  if (periodo === 'mes') {
    return base.getTime() - 30 * MS_DIA;
  }
  return 0;
}

export function filtrarPedidosPorPeriodo(pedidos = [], periodo = 'historico', ahora = new Date()) {
  if (periodo === 'historico') return pedidos;
  const desdeMs = fechaInicioPeriodo(periodo, ahora);
  return pedidos.filter((p) => {
    const t = new Date(p.creadoEn || p.creado_en || 0).getTime();
    return !Number.isNaN(t) && t >= desdeMs;
  });
}

export function calcularDashboardAdmin(pedidos = [], comercios = [], periodo = 'historico', ahora = new Date()) {
  const filtrados = filtrarPedidosPorPeriodo(pedidos, periodo, ahora);

  const mapaComercios = new Map();
  for (const c of comercios) {
    mapaComercios.set(c.id, c);
  }

  let recaudacionTotal = 0;
  let racionesRescatadas = 0;
  let porValidarCount = 0;
  let porValidarMonto = 0;
  let noConcretados = 0;
  let expirados = 0;

  const pendientesPorComercio = new Map();
  const pagadasPorLote = new Map();

  for (const p of filtrados) {
    const monto = Number(p.precio || 0);
    if (p.estado === 'VENDIDO') {
      recaudacionTotal += monto;
      racionesRescatadas += 1;

      const negId = p.negocio?.id || p.negocioId || p.negocio_id || p.negocio?.nombre || p.negocioNombre || 'desconocido';
      const comercioRef = mapaComercios.get(negId);
      const negocioNombre = p.negocio?.nombre || p.negocioNombre || comercioRef?.nombre || 'Comercio aliado';
      const negocioYape = comercioRef?.yape || p.negocio?.yape || p.negocioYape || null;
      const negocioWhatsapp = comercioRef?.whatsapp || p.negocio?.whatsapp || p.negocioWhatsapp || null;

      const liquidadoEn = p.liquidadoEn || p.liquidado_en || null;
      const liquidacionRef = p.liquidacionRef || p.liquidacion_ref || null;

      if (liquidadoEn) {
        const claveLote = `${negId}::${liquidadoEn}::${liquidacionRef || ''}`;
        const lote = pagadasPorLote.get(claveLote) || {
          claveLote,
          negocioId: negId,
          negocioNombre,
          negocioYape,
          negocioWhatsapp,
          estado: 'PAGADA',
          liquidadoEn,
          liquidacionRef,
          raciones: 0,
          codigos: [],
          montoBruto: 0,
          comisionJama: 0,
          montoNetoTransferir: 0,
        };
        lote.raciones += 1;
        if (p.codigo) lote.codigos.push(p.codigo);
        lote.montoBruto = Number((lote.montoBruto + monto).toFixed(2));
        lote.montoNetoTransferir = lote.montoBruto;
        pagadasPorLote.set(claveLote, lote);
      } else {
        const existente = pendientesPorComercio.get(negId) || {
          negocioId: negId,
          negocioNombre,
          negocioYape,
          negocioWhatsapp,
          estado: 'PENDIENTE',
          liquidadoEn: null,
          liquidacionRef: null,
          raciones: 0,
          codigos: [],
          montoBruto: 0,
          comisionJama: 0,
          montoNetoTransferir: 0,
        };
        existente.raciones += 1;
        if (p.codigo) existente.codigos.push(p.codigo);
        existente.montoBruto = Number((existente.montoBruto + monto).toFixed(2));
        existente.montoNetoTransferir = existente.montoBruto;
        pendientesPorComercio.set(negId, existente);
      }
    } else if (p.estado === 'RESERVADO') {
      porValidarCount += 1;
      porValidarMonto += monto;
    } else if (p.estado === 'NO_CONCRETADO') {
      noConcretados += 1;
    } else if (p.estado === 'EXPIRADO') {
      expirados += 1;
    }
  }

  const totalResueltos = racionesRescatadas + noConcretados + expirados;
  const tasaConversion = totalResueltos > 0 ? Number(((racionesRescatadas / totalResueltos) * 100).toFixed(1)) : 0;

  const liquidacionesPendientes = Array.from(pendientesPorComercio.values()).sort(
    (a, b) => b.montoNetoTransferir - a.montoNetoTransferir
  );
  const liquidacionesPagadas = Array.from(pagadasPorLote.values()).sort(
    (a, b) => new Date(b.liquidadoEn).getTime() - new Date(a.liquidadoEn).getTime()
  );

  return {
    periodo,
    totalPedidos: filtrados.length,
    recaudacionTotal: Number(recaudacionTotal.toFixed(2)),
    racionesRescatadas,
    porValidarCount,
    porValidarMonto: Number(porValidarMonto.toFixed(2)),
    noConcretados,
    expirados,
    tasaConversion,
    co2EvitadoKg: Number((racionesRescatadas * KG_CO2_POR_RACION).toFixed(1)),
    aguaPreservadaLitros: racionesRescatadas * LITROS_AGUA_POR_RACION,
    comerciosActivos: comercios.filter((c) => c.estado === 'ACTIVO').length,
    comerciosPendientes: comercios.filter((c) => c.estado === 'PENDIENTE').length,
    liquidaciones: liquidacionesPendientes,
    liquidacionesPendientes,
    liquidacionesPagadas,
  };
}

function escaparCsv(valor) {
  const texto = valor == null ? '' : String(valor);
  if (/[",\r\n]/.test(texto)) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

export function generarCsvPedidos(pedidos = []) {
  const cabecera = [
    'Codigo',
    'Estado',
    'Precio_PEN',
    'Comercio',
    'Oferta',
    'Fecha_Reserva',
    'Expira_En',
    'Liquidado_En',
    'Referencia_Liquidacion',
  ];
  const filas = pedidos.map((p) =>
    [
      p.codigo,
      p.estado,
      Number(p.precio || 0).toFixed(2),
      p.negocio?.nombre || p.negocioNombre || '',
      p.oferta?.titulo || p.ofertaTitulo || '',
      p.creadoEn || '',
      p.expiraEn || '',
      p.liquidadoEn || p.liquidado_en || '',
      p.liquidacionRef || p.liquidacion_ref || '',
    ]
      .map(escaparCsv)
      .join(',')
  );
  return `\uFEFF${[cabecera.join(','), ...filas].join('\r\n')}`;
}

export function generarCsvLiquidaciones(liquidaciones = []) {
  const cabecera = [
    'Comercio',
    'Yape',
    'WhatsApp',
    'Estado_Liquidacion',
    'Raciones_Vendidas',
    'Codigos',
    'Monto_Bruto_PEN',
    'Comision_JAMA',
    'Neto_Transferir_PEN',
    'Liquidado_En',
    'Referencia_Yape',
  ];
  const filas = liquidaciones.map((l) =>
    [
      l.negocioNombre,
      l.negocioYape || 'Sin Yape',
      l.negocioWhatsapp || '',
      l.estado || 'PENDIENTE',
      l.raciones,
      Array.isArray(l.codigos) ? l.codigos.join(' ') : '',
      l.montoBruto.toFixed(2),
      l.comisionJama.toFixed(2),
      l.montoNetoTransferir.toFixed(2),
      l.liquidadoEn || '',
      l.liquidacionRef || '',
    ]
      .map(escaparCsv)
      .join(',')
  );
  return `\uFEFF${[cabecera.join(','), ...filas].join('\r\n')}`;
}
