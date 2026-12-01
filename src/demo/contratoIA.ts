import { z } from 'zod/v4'

// Contrato de la orientación con IA. Lo comparten el frontend (src/) y el
// backend (server/): por eso este archivo NO usa import.meta ni nada del
// navegador, solo Zod.

// Lo que escribe la persona: se recorta y se limita antes de enviarlo a nada.
export const esquemaEntrada = z
  .string()
  .trim()
  .min(10, { error: 'Describe los síntomas con al menos 10 caracteres' })
  .max(500, { error: 'Máximo 500 caracteres' })

// Lo que debe devolver el servicio de IA (sea el simulador o uno real). Se
// valida siempre: nunca se muestra una respuesta que no cumpla este contrato.
export const esquemaAnalisis = z.object({
  especialidadSugerida: z.enum(['general', 'pediatria', 'cardiologia']),
  urgencia: z.enum(['baja', 'media', 'alta']),
  resumen: z.string().min(1),
  recomendaciones: z.array(z.string().min(1)).min(1).max(5),
})

export type Analisis = z.infer<typeof esquemaAnalisis>
