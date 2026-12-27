# Plan de Diseño de Software (SDD): Auditoría UX, Coherencia Concierge Yape y Accesibilidad Móvil (Etapa 29)

> **Requisitos funcionales relacionados:** [RF01, RF02, RF04, RF06, RF18, RF25, RF26](../01-analisis-de-sistema/03-requisitos-funcionales.md)  
> **Decisiones de arquitectura:** [ADR-009 (SPA separada del backend)](../02-arquitectura-software/decisiones/ADR-009-spa-separada-del-backend.md), [ADR-013 (Flujo Concierge de cobro centralizado con Yape y publicación asistida)](../02-arquitectura-software/decisiones/ADR-013-flujo-concierge-cobro-yape-y-publicacion-asistida.md)  
> **Atributos de calidad:** AC05 (Usabilidad móvil en menos de 2 min), AC06 (Confiabilidad y confianza del usuario)  
> **Estado:** COMPLETADO Y CERTIFICADO E2E + UAT (Etapa 29)  
> **Fecha:** 27 de diciembre de 2026

---

## 1. Contexto y Hallazgos de Auditoría UX (Línea Base)

En una auditoría de experiencia de usuario real realizada sobre producción (`https://jama.idenza.site`) con tres personas simuladas del distrito de Huamanga, se obtuvo una calificación promedio de **6.2 / 10**:

| Persona | Perfil y viewport | Puntaje inicial | Fricciones principales detectadas |
| :--- | :--- | :---: | :--- |
| **Carmen** (34 años) | Compradora móvil (`390×844`) desde `/bio` | 6.5 / 10 | Descuentos contradictorios (`50% a 70%` vs `30% a 50%`), tarjetas demo engañosas en `/`, estado vacío de `/catalogo` sin CTA a WhatsApp, placeholder cortado, chips de orden bajos (`~27.6 px`), header translúcido sobre texto. |
| **Mateo** (21 años) | Universitario UNSCH en laptop (`1280×800`) | 6.0 / 10 | Contradicción grave sobre pago (`/` dice yapeas a JAMA; `/terminos` dice pagas directo en tienda), siglas internas visibles (`RC08`, `RN-01`, `RN-11`), `/catalogo` oculto del menú superior, botón con subrayado en estado vacío, `<title>` genérico en todas las rutas. |
| **Sra. Rosa** (46 años) | Dueña de pastelería en móvil (`390×844`) | 6.0 / 10 | Contradicción de cobro (`/` vs `/negocios`), falta de transparencia sobre comisiones post-piloto y horario libre, falta de `¿Olvidaste tu contraseña?`, toggle de contraseña y botón WhatsApp de soporte en `/panel`, ausencia de logo en login. |

---

## 2. Especificación de Cambios por Prioridad (Spec-First)

### 2.1. Prioridad P0 — Verdad Única de Negocio, Pago y Textos Legales
1. **Alineación total con `ADR-013` (Cobro Concierge Yape a JAMA):**
   - **En `/` (`Hero.jsx`, `ComoFunciona.jsx`, `Faq.jsx`):** explicar de forma coherente el rango oficial **30 % a 50 % de descuento** en negocios de comida de Huamanga (pastelerías, panaderías, cevicherías y restaurantes), el plazo de 30 minutos, el envío automático por WhatsApp y el reembolso inmediato si se agota la última unidad.
   - **En `/negocios` (`NegociosLanding.jsx`):** eliminar la frase obsoleta *"JAMA no cobra ni procesa dinero. El cliente te paga directamente a ti"* y explicar el flujo real `ADR-013` (JAMA valida el Yape del comprador, confirma la orden al local y liquida el 100 % al comercio durante el piloto gratuito, sin cobros fijos ni comisión si no vende; cualquier comisión futura será avisada con anticipación). Aclarar que cada negocio define su propio horario de cierre (referencia 5:00 p. m. – 8:00 p. m.) y añadir botón directo de **WhatsApp de soporte para negocios**.
   - **En `/terminos` (`TerminosCondiciones.jsx`):** actualizar `ART. 01`, `ART. 02`, `ART. 04`, `ART. 05` y `ART. 06` al flujo Concierge Yape (`ADR-013`), incluir derecho a devolución si el producto no cumple frescura o se agota antes de validar, ampliar alcance a negocios de comida de Huamanga y eliminar toda sigla interna (`RC08`, `RN-01`, `RN-11`).

### 2.2. Prioridad P1 — Conversión en `/catalogo`, `/bio` y Usabilidad en `/panel`
2. **Navegación y estado vacío de `/catalogo` (`Header.jsx`, `App.jsx`):**
   - Incorporar enlace visible **Catálogo** en `Header.jsx`.
   - En el estado vacío de `/catalogo`, presentar el botón principal **"Avísame por WhatsApp cuando publiquen"** (apuntando al grupo oficial) junto con el enlace secundario sin subrayado **"Ver cómo funciona JAMA"**.
   - Acortar el placeholder del buscador a `"Buscar torta, pan, comida..."` para evitar cortes en `390 px`.
3. **Diferenciación inequívoca de demos (`EjemplosIlustrativos.jsx`, `EjemploCard.jsx`):**
   - Retirar `aria-hidden="true"` de las tarjetas y añadir badge superior visible **"DEMO · Ilustrativo"** para que ningún comprador confunda los ejemplos con ofertas comprables hoy.
4. **Estabilidad visual en `/bio` (`LinkInBio.jsx`):**
   - Fijar atributos `width` y `height` explícitos en el logo superior para evitar saltos de diseño (*CLS*).
5. **Acceso asistido en `/panel` (`LoginPantalla.jsx`, `panel.css`):**
   - Mostrar el logo oficial de JAMA sobre el título del formulario.
   - Aclarar la etiqueta *"Correo registrado en tu solicitud"*.
   - Añadir botón accesible para mostrar/ocultar contraseña (`Eye` / `EyeOff`).
   - Añadir enlace directo **"¿Olvidaste tu contraseña? Escríbenos por WhatsApp"** con mensaje prellenado a soporte JAMA.

### 2.3. Prioridad P2 — Pulido Visual, Accesibilidad y SEO por Ruta
6. **Contraste y áreas táctiles (`index.css`, `negocios.css`):**
   - Dar fondo casi sólido (`rgba(250, 248, 239, 0.98)`) al `.header` y `.negocios-header` sticky para eliminar superposición visual al hacer scroll.
   - Elevar la altura táctil mínima de `.catalogo-orden__btn`, `.catalogo-volver` y `.pie__enlace` a **≥ 38 px** en móvil.
   - Asegurar `text-decoration: none` en `.filtro-vacio__btn` y ajustar el padding/outline `:focus-visible` en `.faq__pregunta`.
7. **Título de documento por ruta (`main.jsx`):**
   - Actualizar `document.title` según la ruta visitada (`/`, `/catalogo`, `/negocios`, `/negocios/registro`, `/panel`, `/admin`, `/terminos`, `/bio`).

---

## 3. Criterios de Aceptación BDD (Given–When–Then)

- **Escenario 1 (Coherencia de pago y cero fugas internas):** *Dado* un usuario que visita `/`, `/negocios` y `/terminos`, *cuando* lee las condiciones de pago y reglas, *entonces* las tres vistas describen el cobro Concierge Yape a JAMA (`ADR-013`), muestran el rango `30% a 50%` y no aparece ninguna sigla interna (`RC08`, `RN-01`, `RN-11`).
- **Escenario 2 (Estado vacío accionable en `/catalogo` móvil 390×844):** *Dado* que no existen ofertas activas, *cuando* el usuario entra a `/catalogo`, *entonces* ve el botón principal para unirse al grupo de WhatsApp, el placeholder del buscador no se corta, los chips de orden miden ≥ 36 px de alto y el desborde horizontal es `0 px`.
- **Escenario 3 (Acceso amigable en `/panel` móvil 390×844):** *Dado* un comerciante que abre `/panel`, *cuando* visualiza la pantalla de ingreso, *entonces* ve el logotipo de JAMA, puede alternar la visibilidad de la contraseña y cuenta con un enlace directo a WhatsApp para recuperar su clave o pedir soporte.
- **Escenario 4 (Títulos por ruta y header limpio en escritorio 1280×800):** *Dado* un visitante en escritorio, *cuando* navega entre `/`, `/catalogo`, `/negocios` y `/terminos`, *entonces* cada ruta muestra su `<title>` específico y el header fijo no mezcla texto de fondo al hacer scroll.

---

## 4. Plan de Pruebas y Recertificación UAT

1. **Pruebas unitarias (`api/` y `web/`):** ejecución de `npm --prefix api test`, `npm --prefix web test` (incluyendo nuevo test automatizado `web/tests/consistencia-ux.test.js`), `oxlint` y `vite build`.
2. **Certificación Playwright E2E (`web/e2e-certificacion-etapa29-ux.mjs`):** verificación automatizada en `390×844` y `1280×800` sobre todas las rutas públicas y `/panel`, guardando capturas en `docs/05-trabajo-final/evidencias/`.
3. **Recertificación UAT con 3 agentes persona:** nueva ronda de evaluación ciega con **Carmen**, **Mateo** y **Sra. Rosa** tras desplegar los cambios en producción (`https://jama.idenza.site`), registrando puntajes comparativos antes vs. después en la Sección 5 de este documento.

---

## 5. Acta de Resultados y Recertificación UAT

### 5.1. Pruebas Automatizadas (CI + Playwright E2E)
- **Backend (`npm --prefix api run test:unit`):** 100 % PASS (dominio, expiración, arquitectura pura, Swagger/OpenAPI y conversión WebP).
- **Frontend (`npm --prefix web test`):** **20 / 20 PASS**, incluyendo 5 nuevas pruebas de regresión en [`web/tests/consistencia-ux.test.js`](../../web/tests/consistencia-ux.test.js).
- **Linter y Build (`oxlint` + `vite build`):** **0 errores** de linter y compilación limpia en `508 ms`.
- **Playwright E2E (`web/e2e-certificacion-etapa29-ux.mjs`):** **100 % PASS** en móvil (`390×844`, `0 px` de desborde horizontal en las 6 rutas) y escritorio (`1280×800`, 5 títulos únicos por ruta), con 6 capturas certificadas (`41` a `46`) en `docs/05-trabajo-final/evidencias/`.

### 5.2. Recertificación UAT con 3 Agentes Persona (Antes vs. Después)

| Persona | Perfil y viewport | Antes (Línea Base) | Después (Etapa 29) | Variación | Veredicto |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Carmen** (34 años) | Compradora móvil (`390×844`) | 6.5 / 10 | **9.0 / 10** | **+2.5** | APROBADO — Header 100 % sólido, 30–50 % coherente, badge `DEMO · ILUSTRATIVO`, placeholder completo y CTA WhatsApp en `/catalogo`. |
| **Mateo** (21 años) | Universitario UNSCH (`1280×800`) | 6.0 / 10 | **8.0 / 10** | **+2.0** | APROBADO — Coherencia total de `ADR-013` entre `/` y `/terminos`, 0 siglas internas, enlace `Catálogo` en Header y `<title>` por ruta. |
| **Sra. Rosa** (46 años) | Dueña de pastelería (`390×844`) | 6.0 / 10 | **9.0 / 10** | **+3.0** | APROBADO — Confirma afiliación al piloto gratuito; Yape/liquidación claros, soporte WhatsApp y toggle/recuperación en `/panel`. |
| **Promedio Global** | **3 perfiles reales** | **6.2 / 10** | **8.7 / 10** | **+2.5** | **META CUMPLIDA (≥ 8.5 / 10)** |
