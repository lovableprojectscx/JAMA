# Ejecución local

[Inicio](../../README.md) · [Criterios](README.md) · [Resultados](evidencias/README.md)

Utiliza Node.js 22.12 o posterior, npm y PostgreSQL. Ejecuta los comandos desde la raíz de una copia limpia. Para consultar la aplicación publicada sin instalar dependencias, abre [la vitrina](https://jama.idenza.site/).

## 1. Preparar la base

Crea dos bases locales vacías con una cuenta de desarrollo. Mantén los datos de prueba separados de la base de la aplicación.

```bash
createdb jama
createdb jama_test
```

Copia [api/.env.example](../../api/.env.example) como `api/.env`. Define `DATABASE_URL` para `jama`, `DATABASE_URL_TEST` para `jama_test` y un `JWT_SECRET` local. Configura las variables de Supabase Storage para probar la subida de imágenes. Mantén las claves del servidor fuera del frontend y de Git.

## 2. Arrancar la API

```bash
cd api
npm ci
npm run migrate
npm start
```

El [migrador](../../api/db/migrate.js) aplica los siete archivos SQL en orden. La [migración 007](../../api/db/migrations/007_liquidaciones_comercios.sql) agrega los campos de liquidación. La documentación local se sirve en `http://localhost:3000/api/docs/`. Para cargar datos de ejemplo en una base local vacía está disponible `npm run seed`.

## 3. Arrancar la web

En otra terminal desde la raíz, copia [web/.env.example](../../web/.env.example) como `web/.env`. Usa `VITE_API_URL=http://localhost:3000/api/v1`.

```bash
cd web
npm ci
npm run dev
```

Abre la dirección que muestra Vite. Una base sin ofertas puede devolver una lista vacía.

## 4. Revisar las pruebas sin escribir en PostgreSQL

Desde la raíz y con las dependencias instaladas, ejecuta estos comandos en orden.

```bash
cd api
npm run test:unit
cd ../web
npm test
npm run lint
npm run build
```

Las pruebas de integración requieren un esquema de prueba migrado y generan registros. Los escenarios históricos de navegador y carga pueden usar URLs públicas. Revisa su destino antes de cualquier ejecución. Consulta el [alcance de la validación](evidencias/README.md).
