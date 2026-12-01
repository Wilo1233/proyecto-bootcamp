# Taller 6 — Quality Gate con ESLint

> Estado: **pasos 1 a 3 comprobados** con ejecuciones reales de GitHub Actions. El paso 4 (integración y despliegue) está **pendiente** y se completará tras fusionar el PR.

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

**PENDIENTE.** Se completará después de fusionar el PR #3 en `main` (ejecución del `push`, «Deploy AWS S3» y sitio publicado).

## 4. Explicación del error y solución

**Error.** En `Paso.tsx` la expresión JSX quedó como `{listo ? <IconoCheck /> : numero` sin la `}` final. Un JSX con una llave abierta no es sintaxis válida, así que el analizador de `typescript-eslint` no puede construir el árbol del archivo y ESLint informa `Parsing error: '}' expected` en la línea 32, donde esperaba el cierre. No es una regla de estilo: es un fallo de análisis, y por eso detiene el pipeline.

**Solución.** Volver a escribir la `}` al final de la expresión (commit `96ca2ca`). El archivo quedó idéntico al del commit `4410f37`.

**Por qué el gate sirve.** El error se detectó en el paso de calidad, antes de compilar, y con la línea exacta. Como «Build» se omitió, nada se empaquetó ni se subió, y como «Deploy AWS S3» depende de «Build» y solo corre en `main`, el sitio publicado no podía cambiar. El mismo `pnpm lint` se puede ejecutar en local antes de hacer `push`.

## 5. Conclusión

El pipeline funciona como puerta de calidad: ESLint rechazó un archivo con un error de sintaxis, la corrección lo dejó pasar y el resultado fue un artefacto de producción listo para desplegar. El despliegue real a Amazon S3 se verificará al fusionar el PR, y esa evidencia (paso 4) se añadirá a este documento.
