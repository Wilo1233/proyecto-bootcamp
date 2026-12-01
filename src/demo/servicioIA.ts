// El contrato (esquemas de Zod y el tipo Analisis) vive en contratoIA.ts porque
// también lo usa el backend (server/). Se re-exporta aquí para que el resto de
// la demo siga importándolo desde este módulo.
import { esquemaAnalisis } from './contratoIA.ts'
import type { Analisis } from './contratoIA.ts'

export { esquemaEntrada, esquemaAnalisis } from './contratoIA.ts'
export type { Analisis } from './contratoIA.ts'

// Configuración PÚBLICA: las variables VITE_* se copian dentro del código que
// descarga el navegador. Aquí solo va una URL; nunca claves de API ni secretos.
// Si está vacía se usa el simulador (mock).
const URL_IA: string = String(import.meta.env.VITE_IA_API_URL ?? '').trim()

const ERROR_FORMATO = 'El servicio de IA devolvió una respuesta con formato inválido.'

export async function analizarSintomas(sintomas: string): Promise<Analisis> {
  const datos: unknown = URL_IA
    ? await llamarServicio(URL_IA, sintomas)
    : await servicioMock(sintomas)

  const analisis = esquemaAnalisis.safeParse(datos)
  if (!analisis.success) throw new Error(ERROR_FORMATO)
  return analisis.data
}

// Servicio real: POST con JSON {sintomas} y respuesta JSON con el contrato de
// esquemaAnalisis. Cada fallo se convierte en un Error con mensaje en español.
async function llamarServicio(url: string, sintomas: string): Promise<unknown> {
  let respuesta: Response
  try {
    respuesta = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sintomas }),
      signal: AbortSignal.timeout(20_000),
    })
  } catch {
    throw new Error(
      'No se pudo conectar con el servicio de IA (sin red o tiempo agotado).',
    )
  }

  if (!respuesta.ok) {
    throw new Error(`El servicio de IA respondió con error ${respuesta.status}.`)
  }

  try {
    return (await respuesta.json()) as unknown
  } catch {
    throw new Error('El servicio de IA no devolvió un JSON válido.')
  }
}

const NOMBRES = {
  general: 'Medicina General',
  pediatria: 'Pediatría',
  cardiologia: 'Cardiología',
} as const

const RECOMENDACIONES = {
  general: [
    'Mantén reposo e hidratación.',
    'Anota cuándo empezaron los síntomas para contárselo al médico.',
  ],
  pediatria: [
    'Controla la temperatura del niño cada pocas horas.',
    'Lleva el carné de vacunas a la cita.',
  ],
  cardiologia: [
    'Evita esfuerzos físicos hasta la consulta.',
    'Lleva tus últimos controles de presión arterial.',
  ],
} as const

function esperar(milisegundos: number) {
  return new Promise<void>((resolver) => setTimeout(resolver, milisegundos))
}

// Simulador: no usa ningún modelo, solo palabras clave. Imita la latencia de un
// servicio real y ofrece dos fallos controlados para la demostración.
async function servicioMock(sintomas: string): Promise<unknown> {
  await esperar(900)
  const texto = sintomas.toLowerCase()

  if (texto.includes('probar error')) {
    throw new Error('Simulación: el servicio de IA no está disponible (503).')
  }
  if (texto.includes('probar invalido')) {
    // Formato inválido a propósito: la validación con Zod lo rechaza.
    return { especialidadSugerida: 'dermatologia', urgencia: 'quizas' }
  }

  const especialidad: Analisis['especialidadSugerida'] =
    /pecho|coraz[oó]n|palpitaciones|presi[oó]n/.test(texto)
      ? 'cardiologia'
      : /niñ[oa]|bebé|bebe|hij[oa]/.test(texto)
        ? 'pediatria'
        : 'general'

  const urgencia: Analisis['urgencia'] = /fuerte|intens|no puedo respirar/.test(texto)
    ? 'alta'
    : especialidad === 'cardiologia'
      ? 'media'
      : 'baja'

  const recomendaciones: string[] = [...RECOMENDACIONES[especialidad]]
  if (urgencia === 'alta') {
    recomendaciones.push(
      'Si empeora, acude a emergencias: esta demo no atiende urgencias.',
    )
  }

  return {
    especialidadSugerida: especialidad,
    urgencia,
    resumen: `Por los síntomas descritos, la consulta más adecuada es ${NOMBRES[especialidad]}.`,
    recomendaciones,
  }
}
