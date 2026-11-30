import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ListarSolicitudes } from '../../src/modulos/negocios/aplicacion/listar-solicitudes.caso-uso.js';
import { AdminNegociosController } from '../../src/modulos/negocios/presentacion/admin-negocios.controller.js';

function crearRepositorioFake(negociosIniciales) {
  const llamadas = [];
  return {
    llamadas,
    async listarPorEstado(estado) {
      llamadas.push(estado);
      if (!estado) return negociosIniciales;
      return negociosIniciales.filter((n) => n.estado === estado);
    },
  };
}

const NEGOCIOS_FIXTURE = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    nombre: 'Nano',
    slug: 'nano',
    responsable: 'Jhean',
    tipo: 'POLLERIA',
    tipoDetalle: null,
    whatsapp: '51906431380',
    yape: '51906431380',
    direccion: 'Jr. Asamblea 120, Huamanga',
    email: 'jheanps64@gmail.com',
    estado: 'ACTIVO',
    creadoEn: new Date('2026-10-27T23:51:21.566Z'),
    revisadoEn: new Date('2026-11-14T00:56:21.678Z'),
    revisadoPor: 'admin-1',
    motivoEstado: null,
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    nombre: 'Panadería Nueva',
    slug: 'panaderia-nueva',
    responsable: 'Lucía',
    tipo: 'PANADERIA',
    tipoDetalle: null,
    whatsapp: '51987654322',
    yape: '51987654322',
    direccion: 'Jr. 28 de Julio 100, Huamanga',
    email: 'nueva@jama.pe',
    estado: 'PENDIENTE',
    creadoEn: new Date('2026-11-15T10:00:00.000Z'),
    revisadoEn: null,
    revisadoPor: null,
    motivoEstado: null,
  },
];

describe('ListarSolicitudes y AdminNegociosController (RF15, RF21, RF24)', () => {
  it('sin filtro de estado devuelve todos los comercios (PENDIENTE, ACTIVO, etc.) incluyendo slug', async () => {
    const repo = crearRepositorioFake(NEGOCIOS_FIXTURE);
    const casoUso = new ListarSolicitudes({ negocios: repo });

    const lista = await casoUso.ejecutar();

    assert.deepEqual(repo.llamadas, [null]);
    assert.equal(lista.length, 2);
    assert.equal(lista[0].slug, 'nano');
    assert.equal(lista[0].estado, 'ACTIVO');
    assert.equal(lista[1].estado, 'PENDIENTE');
  });

  it('con estado="TODOS" o null devuelve todos los comercios sin filtrar', async () => {
    const repo = crearRepositorioFake(NEGOCIOS_FIXTURE);
    const casoUso = new ListarSolicitudes({ negocios: repo });

    const listaTodos = await casoUso.ejecutar({ estado: 'TODOS' });
    const listaNull = await casoUso.ejecutar({ estado: null });

    assert.deepEqual(repo.llamadas, [null, null]);
    assert.equal(listaTodos.length, 2);
    assert.equal(listaNull.length, 2);
  });

  it('con estado explícito filtra exactamente por ese estado (RF21)', async () => {
    const repo = crearRepositorioFake(NEGOCIOS_FIXTURE);
    const casoUso = new ListarSolicitudes({ negocios: repo });

    const activos = await casoUso.ejecutar({ estado: 'ACTIVO' });
    const pendientes = await casoUso.ejecutar({ estado: 'PENDIENTE' });

    assert.equal(activos.length, 1);
    assert.equal(activos[0].nombre, 'Nano');
    assert.equal(pendientes.length, 1);
    assert.equal(pendientes[0].nombre, 'Panadería Nueva');
  });

  it('AdminNegociosController.listar pasa estado=null cuando no se envía ?estado y respeta ?estado=ACTIVO', async () => {
    const repo = crearRepositorioFake(NEGOCIOS_FIXTURE);
    const listarSolicitudes = new ListarSolicitudes({ negocios: repo });
    const controller = new AdminNegociosController({ listarSolicitudes });

    let statusCode = null;
    let body = null;
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(payload) {
        body = payload;
        return this;
      },
    };

    await controller.listar({ query: {} }, res, (err) => {
      throw err;
    });
    assert.equal(statusCode, 200);
    assert.equal(body.length, 2);
    assert.equal(body[0].slug, 'nano');

    await controller.listar({ query: { estado: 'activo' } }, res, (err) => {
      throw err;
    });
    assert.equal(statusCode, 200);
    assert.equal(body.length, 1);
    assert.equal(body[0].estado, 'ACTIVO');
  });
});
