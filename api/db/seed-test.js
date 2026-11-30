import 'dotenv/config';
import bcrypt from 'bcrypt';
import pg from 'pg';

const { Pool } = pg;

const SCHEMA = process.env.DB_SCHEMA?.trim() || 'jama_test';
if (SCHEMA === 'public') {
  console.error('❌ Protección de producción: seed-test.js no puede ejecutarse sobre el esquema "public".');
  process.exit(1);
}
if (!/^[a-z_][a-z0-9_]*$/i.test(SCHEMA)) {
  console.error(`❌ DB_SCHEMA inválido: ${SCHEMA}`);
  process.exit(1);
}

async function seedTest() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('DATABASE_URL no está definida en .env');
    process.exit(1);
  }

  const pool = new Pool({
    connectionString,
    options: `-c search_path=${SCHEMA},extensions`,
  });

  try {
    console.log(`Sembrando entorno de pruebas en esquema "${SCHEMA}" (producción "public" intacta)...`);

    // Limpiar solo el esquema de pruebas
    await pool.query('TRUNCATE codigos_canje, ofertas, negocios, administradores RESTART IDENTITY CASCADE');

    const hashAdmin = await bcrypt.hash('admin1234', 10);
    const hashNegocio = await bcrypt.hash('demo1234', 10);

    // 1. Administrador de pruebas (ADR-011)
    const { rows: [admin] } = await pool.query(
      `INSERT INTO administradores (nombre, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, nombre, email`,
      ['Administrador JAMA QA', 'admin@jama.pe', hashAdmin]
    );

    const ahora = new Date();
    const haceDosHoras = new Date(ahora.getTime() - 2 * 60 * 60 * 1000);
    const enTresHoras = new Date(ahora.getTime() + 3 * 60 * 60 * 1000);
    const enTreintaMin = new Date(ahora.getTime() + 30 * 60 * 1000);
    const haceUnaHora = new Date(ahora.getTime() - 60 * 60 * 1000);

    // 2. Comercios en los estados del ciclo de vida (RF15, RF19, RF21, RN-14, RN-15, RC08, RC09)
    const { rows: [negActivo1] } = await pool.query(
      `INSERT INTO negocios
         (nombre, responsable, tipo, email, password_hash, whatsapp, yape, direccion,
          estado, declaracion_aceptada_en, revisado_en, revisado_por, slug,
          descripcion, horario_atencion, instagram)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'ACTIVO',now(),now(),$9,$10,$11,$12,$13)
       RETURNING id, nombre, slug`,
      [
        'Panadería San Cristóbal',
        'Luciana Quispe Mendoza',
        'PANADERIA',
        'sancristobal.test@jama.pe',
        hashNegocio,
        '51987000101',
        '987000101',
        'Jr. 28 de Julio 240, Huamanga',
        admin.id,
        'panaderia-san-cristobal',
        'Pan artesanal ayacuchano y bollería horneada cada mañana en el centro de Huamanga.',
        'Lun a Sáb · 18:00 a 21:30',
        '@panaderiasancristobal',
      ]
    );

    const { rows: [negActivo2] } = await pool.query(
      `INSERT INTO negocios
         (nombre, responsable, tipo, email, password_hash, whatsapp, yape, direccion,
          estado, declaracion_aceptada_en, revisado_en, revisado_por, slug,
          descripcion, horario_atencion)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'ACTIVO',now(),now(),$9,$10,$11,$12)
       RETURNING id, nombre, slug`,
      [
        'Pastelería Portal Unión',
        'Valeria Huamán Torres',
        'PASTELERIA',
        'portalunion.test@jama.pe',
        hashNegocio,
        '51987000102',
        '987000102',
        'Portal Unión 18, Plaza Mayor, Huamanga',
        admin.id,
        'pasteleria-portal-union',
        'Tortas caseras, alfajores y postres del día rescatados al cierre.',
        'Todos los días · 19:00 a 21:00',
      ]
    );

    const { rows: [negPendiente] } = await pool.query(
      `INSERT INTO negocios
         (nombre, responsable, tipo, email, password_hash, whatsapp, yape, direccion,
          estado, declaracion_aceptada_en, slug)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'PENDIENTE',now(),$9)
       RETURNING id, nombre`,
      [
        'Pollería El Mirador',
        'Carlos Rojas Paredes',
        'POLLERIA',
        'elmirador.test@jama.pe',
        hashNegocio,
        '51987000103',
        '987000103',
        'Av. Mariscal Cáceres 412, Huamanga',
        'polleria-el-mirador',
      ]
    );

    await pool.query(
      `INSERT INTO negocios
         (nombre, responsable, tipo, email, password_hash, whatsapp, yape, direccion,
          estado, declaracion_aceptada_en, revisado_en, revisado_por, motivo_estado, slug)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'RECHAZADO',now(),now(),$9,$10,$11)`,
      [
        'Cafetería Ruta Sur',
        'Diego Sulca',
        'CAFETERIA',
        'rutasur.test@jama.pe',
        hashNegocio,
        '51987000104',
        '987000104',
        'Carretera Los Libertadores Km 9',
        admin.id,
        'Local fuera del radio urbano de Huamanga Centro',
        'cafeteria-ruta-sur',
      ]
    );

    // 3. Ofertas vigentes (RF01, RF08, RN-01, RN-03)
    const { rows: [oferta1] } = await pool.query(
      `INSERT INTO ofertas
         (negocio_id, titulo, descripcion, precio_carta, precio_oferta, stock,
          hora_elaboracion, hora_limite, estado, tramos_precio)
       VALUES ($1,$2,$3,18.00,8.50,5,$4,$5,'ACTIVA','[]'::jsonb)
       RETURNING id, titulo`,
      [
        negActivo1.id,
        'Pack 6 Chaplas y Panes de Yema Artesanales',
        'Horneados hoy en horno de leña. Empaque higiénico listo para recojo.',
        haceDosHoras,
        enTresHoras,
      ]
    );

    const { rows: [oferta2] } = await pool.query(
      `INSERT INTO ofertas
         (negocio_id, titulo, descripcion, precio_carta, precio_oferta, stock,
          hora_elaboracion, hora_limite, estado, tramos_precio)
       VALUES ($1,$2,$3,24.00,11.00,3,$4,$5,'ACTIVA','[]'::jsonb)
       RETURNING id, titulo`,
      [
        negActivo2.id,
        'Caja Sorpresa de 3 Porciones de Torta Casera',
        'Porciones frescas del día (chocolate, tres leches y maracuyá).',
        haceDosHoras,
        enTresHoras,
      ]
    );

    // 4. Pedidos / códigos de canje Concierge Yape (RF04, RF05, RF11, RF25)
    await pool.query(
      `INSERT INTO codigos_canje
         (codigo, oferta_id, negocio_id, estado, precio, creado_en, expira_en, historial)
       VALUES
         ('JM7K', $1, $2, 'RESERVADO', 8.50, $5, $6, $8::jsonb),
         ('JM8P', $3, $4, 'VENDIDO', 11.00, $7, $5, $9::jsonb),
         ('JM9R', $1, $2, 'EXPIRADO', 8.50, $7, $5, $10::jsonb)`,
      [
        oferta1.id,
        negActivo1.id,
        oferta2.id,
        negActivo2.id,
        ahora,
        enTreintaMin,
        haceUnaHora,
        JSON.stringify([{ estado: 'RESERVADO', fecha: ahora.toISOString(), actor: 'CLIENTE' }]),
        JSON.stringify([
          { estado: 'RESERVADO', fecha: haceUnaHora.toISOString(), actor: 'CLIENTE' },
          { estado: 'VENDIDO', fecha: ahora.toISOString(), actor: 'ADMIN' },
        ]),
        JSON.stringify([
          { estado: 'RESERVADO', fecha: haceUnaHora.toISOString(), actor: 'CLIENTE' },
          { estado: 'EXPIRADO', fecha: ahora.toISOString(), actor: 'SISTEMA' },
        ]),
      ]
    );

    console.log('✅ Datos de prueba sembrados correctamente en', SCHEMA);
    console.log(`   - Admin: ${admin.email} / admin1234`);
    console.log(`   - Negocios: 2 ACTIVO (${negActivo1.nombre}, ${negActivo2.nombre}), 1 PENDIENTE (${negPendiente.nombre}), 1 RECHAZADO`);
    console.log(`   - Ofertas vigentes: 2`);
    console.log(`   - Pedidos Concierge: 1 RESERVADO (JM7K), 1 VENDIDO (JM8P), 1 EXPIRADO (JM9R)`);
  } finally {
    await pool.end();
  }
}

seedTest().catch((err) => {
  console.error('Error al sembrar esquema de pruebas:', err);
  process.exit(1);
});
