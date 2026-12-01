# Taller 1 — Integración de IA con un backend intermediario

> Estado: **implementado; la prueba con el modelo real está pendiente de captura**. El backend (`server/`) y el contrato están hechos y se comprobaron las rutas de error y el manejo de las respuestas de Gemini (esta última, con respuestas simuladas). Falta ejecutar una consulta real con una clave de Gemini y capturarla (apartado 8). No se ha inventado ningún resultado.

## 1. Identificación

| Campo | Dato |
|---|---|
| Autor | Wilson Ortiz (trabajo individual) |
| Proyecto | Consultorio Médico Privado (repositorio `proyecto-bootcamp`) |
| Entrega | **Taller 1 · Integración de IA en el proyecto** |
| Fecha | 30 de noviembre de 2026 |
| Repositorio | <https://github.com/Wilo1233/proyecto-bootcamp> |
| Rama | `feature/taller-1-integracion-ia` |
| Enlace a la rama | <https://github.com/Wilo1233/proyecto-bootcamp/tree/feature/taller-1-integracion-ia> |

## 2. Objetivo

Sustituir el simulador (mock) de la orientación con IA de la «Versión 3.0» por una llamada a un **modelo real (Gemini, de Google)** sin exponer la clave de la API. La demo sigue funcionando sin configurar nada: si no se define la URL del servicio, se usa el mock como hasta ahora.

## 3. Arquitectura

```text
Navegador (React, src/)
  analizarSintomas(): valida la entrada con Zod
        │  POST http://localhost:3001/api/analizar   {"sintomas": "..."}
        ▼
Backend propio (server/index.ts, Node, sin dependencias nuevas)
  · CORS solo para el origen del frontend
  · valida el cuerpo (máx. 16 KB; síntomas de 10 a 500 caracteres)
  · añade la clave GEMINI_API_KEY (variable de entorno, nunca sale de aquí)
        │  POST https://generativelanguage.googleapis.com/v1beta/models/<modelo>:generateContent
        │  cabecera x-goog-api-key, salida estructurada (JSON Schema)
        ▼
Gemini (modelo gemini-3.5-flash-lite por defecto)
        │  JSON con el análisis
        ▼
Backend: valida la respuesta con esquemaAnalisis (Zod) → 200 con el análisis
        ▼
Navegador: vuelve a validar con esquemaAnalisis antes de mostrarlo
```

Decisiones:

- **Backend en el mismo repositorio** (`server/`), con `node:http`, `fetch` y Zod, que ya estaban: no se añadieron dependencias ni cambió `pnpm-lock.yaml`. Node 22.18 o superior ejecuta archivos `.ts` sin compilar (borra los tipos), por eso se usa solo sintaxis de TypeScript que se pueda borrar y las importaciones llevan la extensión `.ts`.
- **Contrato compartido:** los esquemas de Zod viven en [`src/demo/contratoIA.ts`](../../src/demo/contratoIA.ts), sin nada del navegador. El frontend los importa a través de `servicioIA.ts` (que los re-exporta) y el backend los importa directamente; así los dos validan exactamente lo mismo.
- **CORS en el servidor**, no con un proxy de Vite: el backend solo permite el origen `CORS_ORIGIN` (por defecto `http://localhost:5173`) y responde a la comprobación previa (`OPTIONS`) con 204.
- **Modelo:** `gemini-3.5-flash-lite` por defecto (estable, con capa gratuita y baja latencia); se cambia con `GEMINI_MODEL`.

## 4. Contrato JSON

**Petición** (`POST /api/analizar`, `Content-Type: application/json`):

```json
{ "sintomas": "Me duele el pecho y tengo palpitaciones desde ayer" }
```

`sintomas`: texto recortado (`trim`) de 10 a 500 caracteres.

**Respuesta 200** (`esquemaAnalisis`):

```json
{
  "especialidadSugerida": "cardiologia",
  "urgencia": "media",
  "resumen": "Por los síntomas descritos conviene una consulta de Cardiología.",
  "recomendaciones": ["Evita esfuerzos físicos hasta la consulta."]
}
```

| Campo | Valores |
|---|---|
| `especialidadSugerida` | `general`, `pediatria` o `cardiologia` |
| `urgencia` | `baja`, `media` o `alta` |
| `resumen` | texto no vacío (1 o 2 frases en español) |
| `recomendaciones` | de 1 a 5 textos no vacíos |

**Respuesta de error** (cualquier código distinto de 200): `{ "error": "mensaje en español" }`.

Cómo se pide la salida estructurada: el backend envía a Gemini el mismo esquema como JSON Schema (`generationConfig.responseFormat`), una instrucción de sistema en español (orientación, no diagnóstico; signos de alarma → urgencia alta y emergencias) y el texto de la persona delimitado como datos, no como instrucciones. Si Gemini rechazara el campo `responseFormat` con un 400, el servidor reintenta **una vez** con la forma clásica equivalente (`responseMimeType` + `responseJsonSchema`). Aun así, la respuesta se valida con `esquemaAnalisis`: un modelo puede equivocarse.

## 5. Seguridad de la clave de API

- **La clave nunca va en una variable `VITE_*`.** Vite copia esas variables dentro del JavaScript que descarga el navegador (`dist/assets/*.js`): cualquiera que abra las herramientas de desarrollo la lee y podría gastar la cuota de la cuenta. Por eso el frontend solo conoce una URL pública (`VITE_IA_API_URL`) y la clave vive únicamente en el backend.
- **Dónde está la clave:** en `server/.env` (variable `GEMINI_API_KEY`). Ese archivo está en `.gitignore` (`.env` y `server/.env`); en el repositorio solo se sube la plantilla `server/.env.example`, sin valor. `.env.local` ya estaba ignorado por `*.local`.
- **El servidor nunca imprime ni devuelve la clave:** se envía solo en la cabecera `x-goog-api-key` (no en la URL, que acabaría en registros), no se escribe en el registro de arranque y, si un mensaje de error la contuviera, se tacha antes de registrarlo. Los cuerpos de error de Google no se reenvían al navegador.
- **Solo escucha en la máquina local** (`127.0.0.1`) salvo que se defina `HOST`, para no dejar expuesto un servidor con una clave a toda la red.
- Si la clave se publicara por error, hay que revocarla en Google AI Studio y crear otra.

## 6. Cómo obtener la clave y ejecutarlo

1. **Obtener la clave:** entrar en <https://aistudio.google.com/apikey> con una cuenta de Google y crear una clave de API.
2. **Configurar el backend:** copiar `server/.env.example` a `server/.env` y escribir la clave en `GEMINI_API_KEY=`. Las demás variables traen un valor por defecto (`GEMINI_MODEL=gemini-3.5-flash-lite`, `PORT=3001`, `CORS_ORIGIN=http://localhost:5173`).
3. **Configurar el frontend:** copiar `.env.example` a `.env.local` y poner `VITE_IA_API_URL=http://localhost:3001/api/analizar`. (Con el valor vacío se sigue usando el mock.)
4. **Levantar los dos procesos**, cada uno en su terminal:

   ```bash
   pnpm server   # backend en http://127.0.0.1:3001
   pnpm dev      # frontend en http://localhost:5173
   ```

5. Abrir <http://localhost:5173>, escribir los síntomas en «Orientación con IA» y pulsar «Analizar con IA».

Para volver al simulador basta con dejar `VITE_IA_API_URL` vacía (o borrar `.env.local`) y reiniciar `pnpm dev`. Si el backend no tiene clave, arranca igualmente y avisa en la terminal; las peticiones válidas responden 500 con un mensaje claro.

## 7. Manejo de errores

| Código | Cuándo | Mensaje (resumen) |
|---|---|---|
| 400 | JSON inválido, falta `sintomas` o no cumple 10 a 500 caracteres | el mismo mensaje de validación que ve la persona en el formulario |
| 404 | ruta distinta de `/api/analizar` | «Ruta no encontrada.» |
| 405 | método distinto de `POST` y `OPTIONS` (cabecera `Allow`) | «Método no permitido: usa POST.» |
| 413 | cuerpo de más de 16 KB (se corta la conexión tras responder) | «La petición es demasiado grande (máximo 16 KB).» |
| 500 | falta `GEMINI_API_KEY` o error inesperado del servidor | «El servidor no tiene configurada la clave de Gemini…» |
| 502 | Gemini falla, bloquea el texto, no completa la respuesta, alcanza su límite de uso o devuelve un formato que no cumple el contrato | mensaje específico, sin detalles internos |
| 504 | Gemini no responde en 15 s | «El servicio de IA tardó demasiado en responder.» |

El frontend espera hasta 20 s (el backend corta a los 15 s para responder antes). Si la respuesta no es 2xx, `servicioIA.ts` muestra el mensaje controlado «El servicio de IA respondió con error NNN.» y la demo sigue funcionando; el detalle queda en el JSON de la respuesta y en el registro del servidor.

## 8. Pruebas

### Comprobado (30 de noviembre de 2026)

- `pnpm lint` y `pnpm build` (`tsc -b && vite build`, que ahora revisa también `server/` con `tsconfig.server.json`) pasan sin errores. `pnpm-lock.yaml` no cambió.
- `git check-ignore -v server/.env` confirma que el archivo con la clave está ignorado.
- **Backend sin clave** (servidor arrancado con `pnpm server`, en el puerto 3011 mediante `PORT`; sin `server/.env`, Node avisa «server/.env not found. Continuing without it.» y el servidor arranca):

  | Petición | Resultado |
  |---|---|
  | `OPTIONS /api/analizar` con `Origin: http://localhost:5173` | **204**, con `Access-Control-Allow-Origin: http://localhost:5173`, `Allow-Methods: POST, OPTIONS`, `Allow-Headers: Content-Type`, `Max-Age: 600` y `Vary: Origin` |
  | `OPTIONS` con otro `Origin` | 204 sin `Access-Control-Allow-Origin` |
  | `GET /api/analizar` | **405** con `Allow: POST, OPTIONS` |
  | `GET /otra` | **404** |
  | `POST` con `{"sintomas":"corto"}` | **400** «Describe los síntomas con al menos 10 caracteres» |
  | `POST` con JSON inválido / sin `sintomas` / `sintomas` numérico / más de 500 caracteres | **400** (mensaje distinto en cada caso) |
  | `POST` con síntomas válidos y sin clave | **500** «El servidor no tiene configurada la clave de Gemini (GEMINI_API_KEY).» |
  | `POST` de 20 KB (con y sin `Content-Length`) | **413** con `Connection: close` |

- **Tratamiento de las respuestas de Gemini**, con un script desechable (no incluido en el repositorio) que sustituye `fetch` solo para las URL de Gemini y usa una clave falsa. Son respuestas **simuladas**, no del modelo real:

  | Respuesta simulada de Gemini | Resultado del backend |
  |---|---|
  | 200 con JSON válido | 200 con el análisis; la clave va solo en la cabecera `x-goog-api-key`, no en la URL |
  | 400 por `responseFormat` | un solo reintento con `responseJsonSchema` y luego 200 |
  | 400 por clave inválida | 502, sin reintento |
  | 400 dos veces / 429 / 500 | 502 con mensaje específico; si el mensaje contenía la clave, se tachó en el registro |
  | `blockReason`, `finishReason` ≠ `STOP`, texto que no es JSON, JSON fuera de contrato | 502 |
  | tiempo agotado | 504 |

### Prueba con el modelo real — pendiente de captura del estudiante

No se ha ejecutado ninguna consulta contra Gemini con una clave real, así que **no hay resultado que mostrar todavía**. Para completarla:

1. Seguir el apartado 6 con una clave real.
2. Con los dos procesos en marcha, escribir un texto **ficticio** (ver el apartado 9), por ejemplo «Tengo palpitaciones y me falta el aire al subir escaleras desde hace dos días», y pulsar «Analizar con IA».
3. Capturar la pantalla con el resultado (especialidad, urgencia, resumen y recomendaciones) y la terminal del backend sin la clave visible.
4. Anotar aquí la fecha, el modelo usado y la captura. Si hace falta, repetir con `curl`:

   ```bash
   curl -s -X POST http://localhost:3001/api/analizar \
     -H "Content-Type: application/json" \
     -d '{"sintomas":"Tengo palpitaciones y me falta el aire al subir escaleras"}'
   ```

## 9. Aviso de privacidad

No escribas datos personales ni de salud reales en la orientación con IA. Según las condiciones de la API de Gemini, en la **capa gratuita** el contenido enviado puede usarse para mejorar los productos de Google. Esta demo es solo un ejercicio: usa siempre textos inventados. La orientación es informativa, no un diagnóstico, y la demo no atiende emergencias.

## 10. Archivos de esta entrega

| Archivo | Cambio |
|---|---|
| `server/index.ts` | nuevo: backend `POST /api/analizar` |
| `server/.env.example` | nuevo: plantilla de variables del backend (sin clave) |
| `src/demo/contratoIA.ts` | nuevo: `esquemaEntrada`, `esquemaAnalisis` y `Analisis`, compartidos por frontend y backend |
| `src/demo/servicioIA.ts` | los esquemas se re-exportan desde `contratoIA.ts`; el tiempo máximo de la llamada sube de 10 s a 20 s; el mock sigue siendo el valor por defecto |
| `tsconfig.server.json`, `tsconfig.json` | el backend se revisa con `tsc -b` |
| `package.json` | script `server` (sin dependencias nuevas) |
| `.gitignore`, `.env.example` | se ignoran `.env` y `server/.env`; se documenta `VITE_IA_API_URL` para desarrollo |
| `README.md`, `docs/proceso.md` | documentación actualizada |
