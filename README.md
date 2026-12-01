# proyecto-bootcamp

[![CI](https://github.com/Wilo1233/proyecto-bootcamp/actions/workflows/ci.yml/badge.svg)](https://github.com/Wilo1233/proyecto-bootcamp/actions/workflows/ci.yml)

Proyecto de curso: reserva de turnos para un consultorio médico privado.

## Qué hay en este repositorio

- **Una demo de reserva de turno** (`src/`), pedida por el docente. Es una sola pantalla con el aspecto de la página de un consultorio ficticio («Consultorio Ejemplo»): cabecera con la marca DEMO, tres pasos numerados y, en pantallas anchas, un resumen «Tu cita» que se mantiene a la vista a la derecha. Sirve para reservar un turno ficticio: se elige especialidad, médico, fecha y hora (cada paso limpia los siguientes), se indica el paciente y su acompañante —o que va solo— y se revisa la reserva en un cuadro antes de confirmarla. Usa React, Mantine y Zod. Desde la «Versión 3.0» incluye una sección de orientación con IA que sugiere una especialidad a partir de los síntomas escritos.
- **La demo es solo una demostración:** los datos son ficticios, viven en memoria (se pierden al recargar la página), no hay servidor propio ni envío de mensajes y la orientación con IA es simulada (un mock con palabras clave, no un modelo real). No es el producto aprobado: sus diferencias están registradas en `docs/proceso.md`.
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

Con `pnpm dev`, abre en el navegador la dirección que muestra la terminal (normalmente `http://localhost:5173/`).

## Otros comandos

| Comando | Qué hace |
|---|---|
| `pnpm build` | Revisa los tipos (`tsc -b`) y genera la versión de producción (`vite build`). |
| `pnpm lint` | Valida la calidad del código con ESLint (también corre en el pipeline de CI). |
| `pnpm preview` | Sirve localmente la versión generada por `pnpm build`. |

## Configuración pública

La demo funciona sin configurar nada. La única opción es opcional y es **pública**:

| Variable | Para qué sirve | Si está vacía |
|---|---|---|
| `VITE_IA_API_URL` | URL (HTTPS) de un servicio de IA que cumpla el contrato descrito en «Arquitectura». | Se usa el simulador (mock) de `src/demo/servicioIA.ts`. |

Para usarla, copia [`.env.example`](.env.example) a `.env.local` (Git lo ignora) y rellena el valor. Ojo: las variables `VITE_*` se copian dentro del código que descarga el navegador, así que cualquiera puede leerlas. **Nunca pongas claves de API ni secretos en el frontend ni en el repositorio.**

Las credenciales de AWS (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` y `AWS_SESSION_TOKEN`) viven solo como secretos de GitHub («Settings» → «Secrets and variables» → «Actions»). Las variables públicas `AWS_REGION` y `S3_BUCKET_NAME` se guardan como variables de GitHub, no como secretos. El sitio publicado está en <http://wilo-proyecto-bootcamp-2026.s3-website-us-east-1.amazonaws.com>.

## Arquitectura

- **Frontend:** una SPA (aplicación de una sola página) con React, Vite, Mantine y Zod. `pnpm build` la convierte en archivos estáticos en `dist/`.
- **Backend / API:** ninguno propio. Los datos de la reserva viven en memoria del navegador.
- **Proveedor de IA:** un simulador (mock) en [`src/demo/servicioIA.ts`](src/demo/servicioIA.ts) que decide por palabras clave. Si `VITE_IA_API_URL` está definida, el frontend envía en su lugar un `POST` con `{"sintomas": "..."}` y espera un JSON con `{ especialidadSugerida, urgencia, resumen, recomendaciones }`. El texto que escribe la persona y la respuesta se validan con Zod; si el servicio falla o devuelve un formato inválido, se muestra un mensaje controlado y la demo sigue funcionando.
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

El workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) se ejecuta en los `pull_request` hacia `main` y en los `push` a `main` (en el Taller 5 se ejecutaba en cada `push` y en cada `pull_request`). Instala las dependencias con `pnpm install --frozen-lockfile` (Node 24; la versión de pnpm sale de `packageManager`) y ejecuta primero `pnpm lint` (paso «Validar calidad (ESLint)», el quality gate desde el Taller 6) y después `pnpm build`, que incluye la revisión de tipos. Si hay un error de ESLint, de tipos o de compilación, la ejecución falla, los pasos siguientes (y el despliegue) se omiten y GitHub marca el commit en rojo. Las ejecuciones se ven en la pestaña [Actions](https://github.com/Wilo1233/proyecto-bootcamp/actions). La entrega del Taller 5, con las capturas de una ejecución fallida a propósito y de su corrección, está en [`docs/entregas/taller-05-ci.pdf`](docs/entregas/taller-05-ci.pdf). La del Taller 6 (quality gate con ESLint, error intencional detectado, artefacto, fusión y despliegue) está en [`docs/entregas/taller-06-quality-gate.pdf`](docs/entregas/taller-06-quality-gate.pdf) y su detalle en [`docs/entregas/taller-06-quality-gate.md`](docs/entregas/taller-06-quality-gate.md).

### Despliegue continuo a Amazon S3

Tras compilar, el trabajo «Build» guarda la carpeta `dist/` como artefacto (`react-build`) y el trabajo «Deploy AWS S3» la publica en un bucket de Amazon S3 con `aws s3 sync`. Solo se despliega en un `push` a `main` y si «Build» terminó bien; en `pull_request` solo se compila (en el Taller 7 el workflow también compilaba los `push` a otras ramas; desde el Taller 8 ya no se ejecuta en ellas). Para que funcione hay que configurar en GitHub («Settings» → «Secrets and variables» → «Actions») los secretos `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` y `AWS_SESSION_TOKEN` y las variables `AWS_REGION` y `S3_BUCKET_NAME`; sus valores no se guardan en el repositorio. Las credenciales de AWS Academy son temporales: caducan al terminar cada sesión del laboratorio y hay que renovar los tres secretos antes de volver a desplegar. El sitio se sirve por HTTP en `http://<bucket>.s3-website-<región>.amazonaws.com`; el publicado es <http://wilo-proyecto-bootcamp-2026.s3-website-us-east-1.amazonaws.com>. La preparación del bucket, los límites conocidos y la evidencia real (ejecuciones CI #5 y CI #6, capturas y el cambio visual comprobado) están en [`docs/entregas/taller-07-cd.md`](docs/entregas/taller-07-cd.md). La entrega del Taller 7, con la captura del pipeline exitoso y la evidencia del cambio desplegado (antes, pipeline y después), está en [`docs/entregas/taller-07-cd.pdf`](docs/entregas/taller-07-cd.pdf).

### Despliegue seguro (Taller 8)

Desde el Taller 8 el workflow solo se ejecuta en un `push` a `main` y en los `pull_request` hacia `main` (tipos `opened`, `synchronize` y `reopened`). «Build» ejecuta `pnpm lint` y `pnpm build` como validaciones, y «Deploy AWS S3» tiene `needs: build` y la condición `github.event_name == 'push' && github.ref == 'refs/heads/main'`: si «Build» falla no se despliega y un PR nunca despliega, solo se valida. Se comprobó con el PR [#1](https://github.com/Wilo1233/proyecto-bootcamp/pull/1): un error de sintaxis intencional lo detuvo el lint (ejecución `46106983029`, «Deploy AWS S3» omitido), la corrección pasó «Build» sin desplegar (`46107362106`) y, al fusionarlo en `main`, el pipeline publicó la «Versión 2.0» (`46110469609`). La evidencia con capturas está en [`docs/entregas/taller-08-despliegue-seguro.md`](docs/entregas/taller-08-despliegue-seguro.md).

## Limitaciones

- **Solo HTTP:** el endpoint de sitio web de S3 no sirve HTTPS. Para tenerlo haría falta CloudFront, que no está configurado.
- **IA simulada:** el mock reconoce palabras clave, no es un modelo real. Es orientativo, no un diagnóstico, y la demo no atiende emergencias.
- **Credenciales temporales:** las de AWS Academy caducan al terminar cada sesión del laboratorio; hay que renovar los tres secretos antes de volver a desplegar.
- **Datos en memoria:** las reservas se pierden al recargar la página.
- **`aws s3 sync` sin `--delete`:** los archivos viejos de despliegues anteriores quedan en el bucket.
- **Restricciones del Learner Lab:** por ejemplo, no se usa Bedrock ni otros servicios de IA de AWS.

## Documentación

Todo está en [`docs/`](docs/). Para saber cómo se demuestra la demo paso a paso y en qué se diferencia de lo aprobado, mira las secciones «Demo de reserva pedida por el docente (tarea 3, 2026-11-12)», «Mejoras de la demo (tarea 4, 2026-11-14)» y «Rediseño visual de la demo (tarea 5, 2026-11-14)» de [`docs/proceso.md`](docs/proceso.md). La última describe el aspecto actual, el recorrido paso a paso actualizado y cómo se comprobó. La sección «Taller 5: integración continua con GitHub Actions (tarea 6, 2026-11-24)» explica el pipeline y la prueba con error. La sección «Taller 7: despliegue continuo a Amazon S3 (tarea 7, 2026-11-26)» explica el trabajo de despliegue, los secretos y variables necesarios y cómo comprobarlo. La sección «Taller 7: evidencia del despliegue y PDF de entrega (tarea 8, 2026-11-26)» registra el despliegue real, el cambio visual y cómo se hizo el PDF. La sección «Taller 8: despliegue seguro y control de versiones (tarea 9, 2026-11-27)» explica los controles del pipeline (solo `main` despliega, y solo si «Build» pasa) y la prueba con un PR que falla y luego se fusiona. La sección «Proyecto final: orientación con IA (tarea 10, 2026-11-28)» describe la orientación con IA simulada, su contrato, las decisiones y cómo demostrarla paso a paso.
