# proyecto-bootcamp

[![CI](https://github.com/Wilo1233/proyecto-bootcamp/actions/workflows/ci.yml/badge.svg)](https://github.com/Wilo1233/proyecto-bootcamp/actions/workflows/ci.yml)

Proyecto de curso: reserva de turnos para un consultorio médico privado.

## Qué hay en este repositorio

- **Una demo de reserva de turno** (`src/`), pedida por el docente. Es una sola pantalla con el aspecto de la página de un consultorio ficticio («Consultorio Ejemplo»): cabecera con la marca DEMO, tres pasos numerados y, en pantallas anchas, un resumen «Tu cita» que se mantiene a la vista a la derecha. Sirve para reservar un turno ficticio: se elige especialidad, médico, fecha y hora (cada paso limpia los siguientes), se indica el paciente y su acompañante —o que va solo— y se revisa la reserva en un cuadro antes de confirmarla. Usa React, Mantine y Zod. Desde la «Versión 3.0» incluye una sección de orientación con IA que sugiere una especialidad a partir de los síntomas escritos.
- **Un backend intermediario para la IA** (`server/`): un pequeño servidor de Node que recibe los síntomas, llama a Gemini con la clave de API (que nunca llega al navegador) y devuelve el análisis validado. Es opcional: sin él, la orientación con IA usa un simulador.
- **La demo es solo una demostración:** los datos son ficticios, viven en memoria (se pierden al recargar la página) y no hay envío de mensajes. La orientación con IA es simulada por defecto (un mock con palabras clave) y solo usa un modelo real (Gemini) si levantas el backend y configuras `VITE_IA_API_URL`. No es el producto aprobado: sus diferencias están registradas en `docs/proceso.md`.
- **La documentación del curso** (`docs/`): casos de uso, especificaciones, entregas y el registro del proceso.

## Instalación

Requisitos: Node.js LTS (22.22.0 o superior; el CI usa la 24) y npm, que viene con Node.js. El proyecto usa pnpm 11.17.0 (la versión fijada en `packageManager`); si no lo tienes, instálalo con npm (o con Corepack):

```bash
npm install -g pnpm@11.17.0
# alternativa: corepack enable
```

Después, desde la carpeta del proyecto:

```bash
pnpm install   # instala las dependencias
pnpm dev       # abre la demo en modo desarrollo
pnpm build     # revisa los tipos y genera la versión de producción en dist/
```

Con `pnpm dev`, abre en el navegador la dirección que muestra la terminal (normalmente `http://localhost:5173/`). La orientación con IA funciona de inmediato con el simulador; para usar un modelo real, mira «Backend de IA (Gemini)» más abajo.

## Otros comandos

| Comando | Qué hace |
|---|---|
| `pnpm build` | Revisa los tipos (`tsc -b`, incluido `server/`) y genera la versión de producción (`vite build`). |
| `pnpm lint` | Ejecuta oxlint. |
| `pnpm preview` | Sirve localmente la versión generada por `pnpm build`. |
| `pnpm server` | Levanta el backend de IA en `http://127.0.0.1:3001` (lee `server/.env` si existe). |

## Configuración pública

La demo funciona sin configurar nada. La única opción del frontend es opcional y es **pública**:

| Variable | Para qué sirve | Si está vacía |
|---|---|---|
| `VITE_IA_API_URL` | URL del servicio de IA que cumpla el contrato descrito en «Arquitectura»: en desarrollo, el backend local (`http://localhost:3001/api/analizar`); en producción, una URL HTTPS. | Se usa el simulador (mock) de `src/demo/servicioIA.ts`. |

Para usarla, copia [`.env.example`](.env.example) a `.env.local` (Git lo ignora) y rellena el valor. Ojo: las variables `VITE_*` se copian dentro del código que descarga el navegador, así que cualquiera puede leerlas. **Nunca pongas claves de API ni secretos en el frontend ni en el repositorio.**

## Backend de IA (Gemini)

El backend (`server/index.ts`, Node sin dependencias nuevas) es el único que conoce la clave de Gemini. Para probarlo con un modelo real:

1. Crea una clave en <https://aistudio.google.com/apikey>.
2. Copia [`server/.env.example`](server/.env.example) a `server/.env` (Git lo ignora) y escribe la clave en `GEMINI_API_KEY`. Las demás variables son opcionales: `GEMINI_MODEL` (por defecto `gemini-3.5-flash-lite`), `PORT` (3001) y `CORS_ORIGIN` (`http://localhost:5173`).
3. Copia `.env.example` a `.env.local` y pon `VITE_IA_API_URL=http://localhost:3001/api/analizar`.
4. En una terminal ejecuta `pnpm server` y, en otra, `pnpm dev`.

Sin `server/.env` el backend arranca igual, pero responde 500 a las peticiones válidas. **No escribas datos personales ni de salud reales:** en la capa gratuita de Gemini el contenido puede usarse para mejorar los productos de Google. El detalle (contrato, errores, seguridad de la clave y pruebas) está en [`docs/entregas/taller-01-integracion-ia.md`](docs/entregas/taller-01-integracion-ia.md).

Las credenciales de AWS (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` y `AWS_SESSION_TOKEN`) viven solo como secretos de GitHub («Settings» → «Secrets and variables» → «Actions»). Las variables públicas `AWS_REGION` y `S3_BUCKET_NAME` se guardan como variables de GitHub, no como secretos. El sitio publicado está en <http://wilo-proyecto-bootcamp-2026.s3-website-us-east-1.amazonaws.com>.

## Arquitectura

- **Frontend:** una SPA (aplicación de una sola página) con React, Vite, Mantine y Zod. `pnpm build` la convierte en archivos estáticos en `dist/`.
- **Backend / API:** un backend intermediario solo para la orientación con IA, en [`server/index.ts`](server/index.ts) (`node:http`, sin dependencias nuevas): expone `POST /api/analizar`, con CORS limitado al origen del frontend, tope de 16 KB y errores `{ "error": "..." }` en español (400, 404, 405, 413, 500, 502 y 504). Los datos de la reserva siguen en memoria del navegador.
- **Proveedor de IA:** por defecto, un simulador (mock) en [`src/demo/servicioIA.ts`](src/demo/servicioIA.ts) que decide por palabras clave. Si `VITE_IA_API_URL` está definida, el frontend envía en su lugar un `POST` con `{"sintomas": "..."}` y espera un JSON con `{ especialidadSugerida, urgencia, resumen, recomendaciones }`. Apuntada al backend, el recorrido es navegador → backend → Gemini (salida estructurada, modelo `gemini-3.5-flash-lite` por defecto) y de vuelta. El contrato (esquemas de Zod) está en [`src/demo/contratoIA.ts`](src/demo/contratoIA.ts) y lo validan tanto el frontend como el backend; si el servicio falla o devuelve un formato inválido, se muestra un mensaje controlado y la demo sigue funcionando.
- **Despliegue:** del `git push` al sitio publicado.

```text
git push / pull request
        │
        ▼
GitHub Actions (ci.yml)
  Build:  pnpm install --frozen-lockfile → pnpm lint → pnpm build (tsc -b && vite build)
        │  artefacto «react-build» (upload-artifact)
        ▼
  Deploy AWS S3  (solo en push a main y si Build pasó)
  descarga el artefacto → credenciales temporales de AWS (Secrets) → aws s3 sync
        │
        ▼
Hosting estático: Amazon S3 (website endpoint, HTTP)
        │
        ▼
Navegador (sin CDN: no hay CloudFront)
```

## Integración continua

El workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) se ejecuta en los `pull_request` hacia `main` y en los `push` a `main` (en el Taller 5 se ejecutaba en cada `push` y en cada `pull_request`). Instala las dependencias con `pnpm install --frozen-lockfile` (Node 24; la versión de pnpm sale de `packageManager`) y ejecuta `pnpm build`, que incluye la revisión de tipos. Si hay un error de tipos o de compilación, la ejecución falla y GitHub marca el commit en rojo. Las ejecuciones se ven en la pestaña [Actions](https://github.com/Wilo1233/proyecto-bootcamp/actions). La entrega del Taller 5, con las capturas de una ejecución fallida a propósito y de su corrección, está en [`docs/entregas/taller-05-ci.pdf`](docs/entregas/taller-05-ci.pdf).

### Despliegue continuo a Amazon S3

Tras compilar, el trabajo «Build» guarda la carpeta `dist/` como artefacto (`react-build`) y el trabajo «Deploy AWS S3» la publica en un bucket de Amazon S3 con `aws s3 sync`. Solo se despliega en un `push` a `main` y si «Build» terminó bien; en `pull_request` solo se compila (en el Taller 7 el workflow también compilaba los `push` a otras ramas; desde el Taller 8 ya no se ejecuta en ellas). Para que funcione hay que configurar en GitHub («Settings» → «Secrets and variables» → «Actions») los secretos `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` y `AWS_SESSION_TOKEN` y las variables `AWS_REGION` y `S3_BUCKET_NAME`; sus valores no se guardan en el repositorio. Las credenciales de AWS Academy son temporales: caducan al terminar cada sesión del laboratorio y hay que renovar los tres secretos antes de volver a desplegar. El sitio se sirve por HTTP en `http://<bucket>.s3-website-<región>.amazonaws.com`; el publicado es <http://wilo-proyecto-bootcamp-2026.s3-website-us-east-1.amazonaws.com>. La preparación del bucket, los límites conocidos y la evidencia real (ejecuciones CI #5 y CI #6, capturas y el cambio visual comprobado) están en [`docs/entregas/taller-07-cd.md`](docs/entregas/taller-07-cd.md). La entrega del Taller 7, con la captura del pipeline exitoso y la evidencia del cambio desplegado (antes, pipeline y después), está en [`docs/entregas/taller-07-cd.pdf`](docs/entregas/taller-07-cd.pdf).

### Despliegue seguro (Taller 8)

Desde el Taller 8 el workflow solo se ejecuta en un `push` a `main` y en los `pull_request` hacia `main` (tipos `opened`, `synchronize` y `reopened`). «Build» ejecuta `pnpm lint` y `pnpm build` como validaciones, y «Deploy AWS S3» tiene `needs: build` y la condición `github.event_name == 'push' && github.ref == 'refs/heads/main'`: si «Build» falla no se despliega y un PR nunca despliega, solo se valida. Se comprobó con el PR [#1](https://github.com/Wilo1233/proyecto-bootcamp/pull/1): un error de sintaxis intencional lo detuvo el lint (ejecución `46106983029`, «Deploy AWS S3» omitido), la corrección pasó «Build» sin desplegar (`46107362106`) y, al fusionarlo en `main`, el pipeline publicó la «Versión 2.0» (`46110469609`). La evidencia con capturas está en [`docs/entregas/taller-08-despliegue-seguro.md`](docs/entregas/taller-08-despliegue-seguro.md).

## Limitaciones

- **Solo HTTP:** el endpoint de sitio web de S3 no sirve HTTPS. Para tenerlo haría falta CloudFront, que no está configurado.
- **IA simulada por defecto:** sin el backend, el mock reconoce palabras clave y no es un modelo real. Con el backend, la respuesta viene de Gemini y puede equivocarse. En ambos casos es orientativo, no un diagnóstico, y la demo no atiende emergencias.
- **Backend solo local:** `server/` no está desplegado (el sitio de S3 es estático y el workflow no lo publica) y escucha solo en `127.0.0.1`. El sitio publicado sigue usando el simulador. Desplegarlo exigiría un alojamiento con HTTPS y guardar la clave como secreto de ese alojamiento.
- **Capa gratuita de Gemini:** tiene límites de uso y el contenido enviado puede usarse para mejorar los productos de Google; no se deben enviar datos personales reales.
- **Credenciales temporales:** las de AWS Academy caducan al terminar cada sesión del laboratorio; hay que renovar los tres secretos antes de volver a desplegar.
- **Datos en memoria:** las reservas se pierden al recargar la página.
- **`aws s3 sync` sin `--delete`:** los archivos viejos de despliegues anteriores quedan en el bucket.
- **Restricciones del Learner Lab:** por ejemplo, no se usa Bedrock ni otros servicios de IA de AWS.

## Documentación

Todo está en [`docs/`](docs/). Para saber cómo se demuestra la demo paso a paso y en qué se diferencia de lo aprobado, mira las secciones «Demo de reserva pedida por el docente (tarea 3, 2026-11-12)», «Mejoras de la demo (tarea 4, 2026-11-14)» y «Rediseño visual de la demo (tarea 5, 2026-11-14)» de [`docs/proceso.md`](docs/proceso.md). La última describe el aspecto actual, el recorrido paso a paso actualizado y cómo se comprobó. La sección «Taller 5: integración continua con GitHub Actions (tarea 6, 2026-11-24)» explica el pipeline y la prueba con error. La sección «Taller 7: despliegue continuo a Amazon S3 (tarea 7, 2026-11-26)» explica el trabajo de despliegue, los secretos y variables necesarios y cómo comprobarlo. La sección «Taller 7: evidencia del despliegue y PDF de entrega (tarea 8, 2026-11-26)» registra el despliegue real, el cambio visual y cómo se hizo el PDF. La sección «Taller 8: despliegue seguro y control de versiones (tarea 9, 2026-11-27)» explica los controles del pipeline (solo `main` despliega, y solo si «Build» pasa) y la prueba con un PR que falla y luego se fusiona. La sección «Proyecto final: orientación con IA (tarea 10, 2026-11-28)» describe la orientación con IA simulada, su contrato, las decisiones y cómo demostrarla paso a paso. La sección «Taller 1: integración de IA con un backend intermediario (tarea 16, 2026-11-30)» explica el backend con Gemini, y su entrega completa (arquitectura, contrato, seguridad de la clave, errores y pruebas) está en [`docs/entregas/taller-01-integracion-ia.md`](docs/entregas/taller-01-integracion-ia.md).
