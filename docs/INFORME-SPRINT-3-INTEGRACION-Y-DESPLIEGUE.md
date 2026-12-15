# UNIVERSIDAD NACIONAL DE SAN CRISTÓBAL DE HUAMANGA

> Documento histórico de laboratorio. Para revisar la entrega de teoría, consulta la [matriz de criterios](05-trabajo-final/README.md) y las [mediciones de diciembre](05-trabajo-final/evidencias/README.md).
## FACULTAD DE INGENIERÍA DE MINAS, GEOLOGÍA Y CIVIL
### ESCUELA PROFESIONAL DE INGENIERÍA DE SISTEMAS

---

# INFORME TÉCNICO DE ARQUITECTURA DE SOFTWARE [IS-488]
## SPRINT 3: INTEGRACIÓN Y DESPLIEGUE EN PRODUCCIÓN

**ASIGNATURA:** Arquitectura de Software (IS-488)  
**DOCENTE:** Ing. Lizbeth Jaico Quispe  
**SEMESTRE ACADÉMICO:** 2026-II  
**ESTUDIANTE:** Quispe Luján, Jack Franklin  
**PROYECTO:** JAMA — Marketplace Web de Ofertas de Cierre y Reducción de Merma Alimentaria  
**ÁMBITO:** Distrito de Huamanga, Ayacucho, Perú – 2026  
**ESTADO:** **DESPLEGADO, INTEGRADO Y OPERATIVO EN PRODUCCIÓN**

---

## 1. Tablero de Cumplimiento de Entregables · Sprint 3

```
========================================================================================
ENTREGABLES OFICIALES · SPRINT 3: INTEGRACIÓN Y DESPLIEGUE (IS-488)
========================================================================================
[✓] Entregable 1: Proyecto integrado y desplegado en URL pública operativa (Vercel)
[✓] Entregable 2: Plataformas y componentes documentados (Vercel + Supabase + GitHub)
[✓] Entregable 3: Documentación técnica actualizada (C4, configuración y despliegue)
[✓] Entregable 4: Repositorio Git actualizado con código, scripts y configuración
========================================================================================
```

---

## 2. Entregable 1 · Proyecto Integrado y Desplegado (URLs Operativas)

La plataforma **JAMA** se encuentra integrada de extremo a extremo (Frontend SPA + Backend API REST + Base de Datos PostgreSQL + Almacenamiento de Imágenes) y accesible públicamente:

| Componente / Canal | URL Pública en Producción | Estado |
|:---|:---|:---:|
| **Vitrina Pública (Clientes)** | [`https://jama-web.vercel.app/`](https://jama-web.vercel.app/) | Operativo (`200 OK`) |
| **Landing / Link-in-Bio** | [`https://jama-web.vercel.app/bio`](https://jama-web.vercel.app/bio) | Operativo (`200 OK`) |
| **Perfil de Tienda y Kit QR** | [`https://jama-web.vercel.app/t/:slug`](https://jama-web.vercel.app/t/panaderia-ejemplo) | Operativo (`200 OK`) |
| **Panel del Comercio Aliado** | [`https://jama-web.vercel.app/panel`](https://jama-web.vercel.app/panel) | Operativo (`200 OK`) |
| **Consola Admin / Concierge Yape** | [`https://jama-web.vercel.app/admin`](https://jama-web.vercel.app/admin) | Operativo (`200 OK`) |
| **API REST Base (`/api/v1`)** | [`https://jama-web.vercel.app/api/v1/ofertas`](https://jama-web.vercel.app/api/v1/ofertas) | Operativo (`200 OK`) |
| **Documentación Swagger UI** | [`https://jama-web.vercel.app/api/docs/`](https://jama-web.vercel.app/api/docs/) | Operativo (`200 OK`) |
| **Esquema OpenAPI 3.0.3 (JSON)** | [`https://jama-web.vercel.app/api/v1/docs.json`](https://jama-web.vercel.app/api/v1/docs.json) | Operativo (`200 OK`) |

---

## 3. Entregable 2 · Plataformas de Despliegue y Componentes Alojados

Se adoptó una arquitectura **Cloud Serverless + Managed Database** con cero administración de servidores físicos:

| Proveedor | Servicio Utilizado | Componentes Desplegados | Función en la Arquitectura |
|:---|:---|:---|:---|
| **Vercel** | Edge Network CDN + Static Hosting | Frontend SPA (`jama-web/web` · React 18 + Vite 5) | Sirve los estáticos compilados y aplica caché de borde (`s-maxage=30`) para absorber hasta el 92.4% del tráfico de lectura. |
| **Vercel** | Serverless Functions (Node.js 20 LTS) | Backend API (`jama-web/api` · `src/entrada-vercel.js`) | Ejecuta el Monolito Modular Express (`Acceso`, `Negocios`, `Ofertas`, `Pedidos y Métricas`). |
| **Vercel** | Vercel Cron Jobs | Endpoint `/api/v1/cron/expirar-reservas` | Ejecuta la expiración automática programada protegida con `CRON_SECRET`. |
| **Supabase** | Managed PostgreSQL 15 + PgBouncer | Esquemas `public` (producción) y `jama_test` (pruebas) | Persistencia relacional ACID, bloqueo pesimista `SELECT ... FOR UPDATE` e índice único parcial `uq_codigos_canje_activo`. |
| **Supabase** | Supabase Storage (S3-Compatible) | Bucket público `fotos-ofertas` | Almacena fotografías de ofertas, logos y portadas de comercios con nombres `UUIDv4`. |
| **GitHub** | GitHub Actions (CI/CD) | Workflow `.github/workflows/ci.yml` | Ejecuta automáticamente en cada push a `main` la verificación de Clean Architecture, 137 pruebas unitarias y cobertura `c8`. |

### Enrutamiento Unificado (`jama-web/vercel.json`)
Vercel enruta en un único dominio (`jama-web.vercel.app`) tanto la API como la SPA sin problemas de CORS cruzado:
- `/api/(.*)` $\rightarrow$ Servicio `api` (`src/entrada-vercel.js`).
- `/(.*)` $\rightarrow$ Servicio `web` (SPA React + rewrite a `/index.html` para rutas como `/panel`, `/admin`, `/bio`, `/t/:slug`).

---

## 4. Entregable 3 · Arquitectura, Diagramas C4 y Procedimiento de Integración/Despliegue

### 4.1. Arquitectura Implementada y Diagramas C4
El sistema mantiene estrictamente las decisiones del Sprint 1 y Sprint 2:
- **Estilo:** Monolito Modular ([ADR-001](02-arquitectura-software/decisiones/ADR-001-monolito-modular.md)) con 4 módulos aislados (`Acceso`, `Negocios`, `Ofertas`, `Pedidos y Métricas`).
- **Enfoque:** Clean Architecture en 4 capas ([ADR-002](02-arquitectura-software/decisiones/ADR-002-clean-architecture.md)), verificada en CI/CD por `arquitectura.test.js`.
- **Diagramas C4 Actualizados:**
  - [Nivel 1 · Contexto del Sistema](04-modelo-c4/Nivel1-DiagramadeContextodelSistema.md)
  - [Nivel 2 · Contenedores (Vercel + Supabase)](04-modelo-c4/Nivel2-DiagramadeContenedores.md)
  - [Nivel 3 · Componentes Internos](04-modelo-c4/Nivel3-Diagrama-de-Componentes.md)
  - [Nivel 4 · Clases, Estados y Secuencia](04-modelo-c4/Nivel4-DiagramadeCodigo.md)

### 4.2. Configuración de Variables de Entorno
Para reproducir el despliegue en producción o staging se configuran las siguientes variables (sin exponer secretos en el repositorio):

| Variable | Servicio | Descripción |
|:---|:---|:---|
| `DATABASE_URL` | API | Cadena de conexión PostgreSQL al Transaction Pooler de Supabase (`sslmode=require`). |
| `DB_SCHEMA` | API | Esquema objetivo (`public` en producción, `jama_test` en entorno aislado de pruebas). |
| `JWT_SECRET` | API | Clave criptográfica para firmar tokens JWT (`HS256`, TTL 12h). |
| `SUPABASE_URL` | API | URL base del proyecto Supabase para subida a Storage. |
| `SUPABASE_SERVICE_ROLE_KEY` | API | Llave de servicio para escribir imágenes en el bucket `fotos-ofertas`. |
| `SUPABASE_STORAGE_BUCKET` | API | Nombre del bucket (`fotos-ofertas`). |
| `CRON_SECRET` | API / Vercel | Token Bearer exigido por `/api/v1/cron/expirar-reservas`. |
| `JAMA_YAPE_NUMERO` / `JAMA_YAPE_TITULAR` / `JAMA_WHATSAPP` | API | Datos oficiales mostrados en el modal Concierge Yape de 3 pasos. |

### 4.3. Flujo de Integración Continua y Despliegue (CI/CD)
1. **Integración local y pruebas:** `npm run test:unit` (137 tests en memoria) y `vite build` en `web/`.
2. **Push a GitHub (`origin/main`):** Dispara `.github/workflows/ci.yml` en Ubuntu + Node 20 LTS (verifica Clean Architecture + 137 pruebas + cobertura `c8`).
3. **Despliegue automático en Vercel:** Al actualizar `main`, Vercel compila `web/` (`vite build`) y empaqueta `api/src/entrada-vercel.js` como función Serverless.
4. **Verificación Post-Despliegue (`npm run test:qa`):** Ejecución de `tests/qa/smoke-produccion.qa.test.js` contra `https://jama-web.vercel.app` validando Swagger UI (`QA-01`), OpenAPI JSON (`QA-02`), vitrina/ofertas (`QA-03`) y seguridad de administración (`QA-04`).

### 4.4. Procedimiento para Reproducir Localmente
```bash
# 1. Clonar repositorio
git clone https://github.com/lovableprojectscx/JAMA.git
cd JAMA

# 2. Backend: instalar, migrar BD, sembrar datos de prueba y arrancar
cd api
npm install
npm run migrate
npm run seed:test
npm run dev

# 3. Frontend (en otra terminal)
cd ../web
npm install
npm run dev

# 4. Verificación de calidad
cd ../api
npm run test:unit   # 137 pruebas unitarias y de arquitectura
npm run test:qa     # 4 pruebas QA smoke contra producción
```

---

## 5. Entregable 4 · Evidencia de Verificación en Vivo (Post-Despliegue)

Ejecución certificada contra producción (`https://jama-web.vercel.app`):
- **Suite Unitaria y Arquitectura (`npm run test:unit`):** **137 / 137 pruebas PASS** (34 suites, 0 fallos).
- **Suite QA Live (`npm run test:qa`):** **4 / 4 pruebas PASS** (`QA-01`, `QA-02`, `QA-03`, `QA-04`) verificando respuesta HTTP 200, carga de assets de Swagger UI, esquema OpenAPI 3.0.3, vitrina pública y protección RBAC en `/api/v1/admin/*`.
- **Repositorio GitHub:** [`https://github.com/lovableprojectscx/JAMA`](https://github.com/lovableprojectscx/JAMA) (compartido con `Lizbeth.jaico@unsch.edu.pe` en caso de acceso privado).
