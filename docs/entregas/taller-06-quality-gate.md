# Taller 6 — Quality Gate con ESLint

> Estado: **completado.** Los pasos 1 a 4 están comprobados con ejecuciones reales de GitHub Actions: el PR #3 se fusionó en `main` (commit `299cf08`), el run del `push` terminó en verde con «Build» y «Deploy AWS S3», y el sitio de S3 responde con los archivos del build.

## 1. Identificación

| Campo | Dato |
|---|---|
| Autor | Wilson Ortiz (trabajo individual) |
| Proyecto | Consultorio Médico Privado (repositorio `proyecto-bootcamp`) |
| Cohorte | CB PFSD4 · VI Cohorte Frontend React |
| Entrega | **Taller 6 · Quality Gate** |
| Fecha | 30 de noviembre de 2026 |
| Repositorio | <https://github.com/Wilo1233/proyecto-bootcamp> |
| Pull request | <https://github.com/Wilo1233/proyecto-bootcamp/pull/3> (rama `feature/quality-validation`) |
| Workflow | <https://github.com/Wilo1233/proyecto-bootcamp/actions/workflows/ci.yml> |

## 2. Quality gate

Un quality gate es una puerta de calidad: el código solo avanza si pasa una validación automática. En `.github/workflows/ci.yml` el trabajo «Build» tiene estos pasos, en orden, y el primero que falla detiene el resto:

1. `Checkout`, `Setup pnpm` y `Setup Node.js` (Node 24).
2. `Install dependencies`: `pnpm install --frozen-lockfile`.
3. **`Validar calidad (ESLint)`**: `pnpm lint`, que ahora ejecuta `eslint .`. Es la puerta de calidad.
4. `Build`: `pnpm build` (`tsc -b && vite build`).
5. `Subir artefacto`: guarda `dist/` como `react-build`.

«Deploy AWS S3» tiene `needs: build` y solo corre en un `push` a `main`; en un PR se omite siempre.

**Qué cambió (Reto 1, commit `4410f37`).** Se reemplazó `oxlint` por ESLint 10 con configuración plana (`eslint.config.js`): reglas recomendadas de ESLint y de `typescript-eslint`, más `eslint-plugin-react-hooks` y `eslint-plugin-react-refresh`; `dist/` se ignora. Se actualizaron `package.json` (script `lint`), `pnpm-lock.yaml`, el README y el comentario de supresión de `src/demo/ReservaDemo.tsx` (`eslint-disable-next-line react-hooks/refs`, con su motivo). `pnpm lint` y `pnpm build` pasaron en local antes de subir nada.

## 3. Evidencia

### Paso 1 — Pipeline fallido (Reto 2)

El commit `d1bbfb6` quitó a propósito la llave de cierre `}` de la expresión `{listo ? <IconoCheck /> : numero}` en `src/demo/Paso.tsx` (línea 31). El paso «Validar calidad (ESLint)» falló, «Build» y «Subir artefacto» no se ejecutaron y «Deploy AWS S3» quedó omitido. Ejecución: <https://github.com/Wilo1233/proyecto-bootcamp/actions/runs/46549104522>.

```
$ eslint .

/home/runner/work/proyecto-bootcamp/proyecto-bootcamp/src/demo/Paso.tsx
  32:8  error  Parsing error: '}' expected

✖ 1 problem (1 error, 0 warnings)
##[error]Process completed with exit code 1.
```

![Captura 1: log del paso «Validar calidad (ESLint)» en rojo, con el Parsing error](taller-06-quality-gate/log-eslint.png)

![Captura 2: ejecución fallida, Build en rojo y Deploy AWS S3 omitido](taller-06-quality-gate/run-fallido.png)

### Paso 2 — Corrección y pipeline exitoso

El commit `96ca2ca` restauró la llave. «Validar calidad (ESLint)», «Build» y «Subir artefacto» pasaron; «Deploy AWS S3» se omitió porque el evento es un PR. Ejecución: <https://github.com/Wilo1233/proyecto-bootcamp/actions/runs/46549205520>.

![Captura 3: ejecución en verde con el artefacto react-build](taller-06-quality-gate/run-exitoso.png)

![Captura 4: PR #3 con sus tres commits: el segundo en rojo y el tercero en verde](taller-06-quality-gate/pr.png)

### Paso 3 — Artefacto (Reto 3)

El run exitoso publicó el artefacto `react-build` (id 15441175350, 187 729 bytes comprimido). Se descargó con `gh run download 46549205520 -n react-build` y contiene la versión de producción de la aplicación:

| Archivo | Tamaño (bytes) |
|---|---|
| `index.html` | 663 |
| `assets/index-DDuscQcu.css` | 224 819 |
| `assets/index-IgzL2JKL.js` | 499 965 |
| `favicon.svg` | 9 522 |
| `icons.svg` | 5 031 |

Los nombres con hash (`index-DDuscQcu.css`, `index-IgzL2JKL.js`) coinciden con los de `pnpm build` en local: el artefacto es el mismo `dist/` que se probó antes de subir el código.

![Captura 5: contenido del artefacto react-build descargado](taller-06-quality-gate/artefacto.png)

### Paso 4 — Integración y despliegue

**Fusión.** Con «Build» en verde y «Deploy AWS S3» omitido (es un PR), el PR #3 se fusionó en `main` con `gh pr merge 3 --merge` y sin borrar la rama `feature/quality-validation`. El commit de fusión es `299cf08` (`Merge pull request #3 from Wilo1233/feature/quality-validation`), a las 01:01 UTC del 1 de diciembre de 2026 (20:01 del 30 de noviembre, hora local). El error intencional del Reto 2 nunca llegó a `main`.

![Captura 6: PR #3 con la etiqueta «Merged», 4 commits en main](taller-06-quality-gate/pr-merged.png)

**Ejecución del `push` a `main`.** La fusión disparó el run **CI #17** (id `46550044671`, commit `299cf08`): <https://github.com/Wilo1233/proyecto-bootcamp/actions/runs/46550044671>. Terminó en **Success** en 40 s:

| Trabajo | Resultado | Duración | Pasos relevantes |
|---|---|---|---|
| Build | Éxito | 28 s | `Validar calidad (ESLint)`, `Build` y `Subir artefacto` en verde |
| Deploy AWS S3 | Éxito | 7 s | `Descargar artefacto`, `Configurar credenciales AWS`, `Verificar identidad AWS` y `Desplegar en Amazon S3` en verde |

«Deploy AWS S3» corrió porque ahora el evento es un `push` a `main` y «Build» terminó bien (`needs: build`). Las credenciales temporales de AWS Academy se renovaron antes de la fusión, y el despliegue funcionó al primer intento, sin relanzar el run. Las únicas advertencias son avisos de Node.js 20 de las acciones `upload-artifact`, `download-artifact` y `configure-aws-credentials`; no afectan al resultado.

![Captura 7: run CI #17 en main, Build y Deploy AWS S3 en verde](taller-06-quality-gate/run-main-deploy.png)

**Sitio publicado.** <http://wilo-proyecto-bootcamp-2026.s3-website-us-east-1.amazonaws.com> (HTTP, sin HTTPS: el alojamiento web de S3 solo sirve HTTP). Se comprobó con `curl` justo después del despliegue:

| Comprobación | Resultado |
|---|---|
| `GET /` | HTTP 200; `<title>` «Consultorio Ejemplo (ficticio) — Demo de reserva» |
| `index.html` referencia | `assets/index-IgzL2JKL.js` y `assets/index-DDuscQcu.css` |
| `GET /assets/index-IgzL2JKL.js` | HTTP 200, 499 965 bytes (igual que en el artefacto) |
| `GET /assets/index-DDuscQcu.css` | HTTP 200, 224 819 bytes (igual que en el artefacto) |

Los nombres con hash y los tamaños son los del artefacto `react-build` del Paso 3: lo que se publicó en S3 es el mismo `dist/` que se compiló y se revisó en el PR.

![Captura 8: sitio publicado en S3 con el build de la fusión](taller-06-quality-gate/sitio.png)

## 4. Explicación del error y solución

**Error.** En `Paso.tsx` la expresión JSX quedó como `{listo ? <IconoCheck /> : numero` sin la `}` final. Un JSX con una llave abierta no es sintaxis válida, así que el analizador de `typescript-eslint` no puede construir el árbol del archivo y ESLint informa `Parsing error: '}' expected` en la línea 32, donde esperaba el cierre. No es una regla de estilo: es un fallo de análisis, y por eso detiene el pipeline.

**Solución.** Volver a escribir la `}` al final de la expresión (commit `96ca2ca`). El archivo quedó idéntico al del commit `4410f37`.

**Por qué el gate sirve.** El error se detectó en el paso de calidad, antes de compilar, y con la línea exacta. Como «Build» se omitió, nada se empaquetó ni se subió, y como «Deploy AWS S3» depende de «Build» y solo corre en `main`, el sitio publicado no podía cambiar. El mismo `pnpm lint` se puede ejecutar en local antes de hacer `push`.

## 5. Conclusión

El pipeline funciona como puerta de calidad: ESLint rechazó un archivo con un error de sintaxis, la corrección lo dejó pasar y el resultado fue un artefacto de producción. Al fusionar el PR #3 (commit `299cf08`), el run CI #17 repitió la validación, compiló, subió el artefacto y desplegó en Amazon S3; el sitio responde con los mismos archivos del artefacto (`index-IgzL2JKL.js` e `index-DDuscQcu.css`). El flujo completo es: rama, validación automática, PR, fusión y despliegue, con el error detenido antes de llegar a `main`.
