import { useState } from 'react'
import {
  Alert,
  Badge,
  Button,
  List,
  Paper,
  Stack,
  Text,
  Textarea,
  Title,
} from '@mantine/core'
import { ESPECIALIDADES } from './datos.ts'
import {
  analizarSintomas,
  esquemaEntrada,
  type Analisis,
} from './servicioIA.ts'

// Color de la insignia según la urgencia (tema: exito = verde, aviso = ámbar).
const COLOR_URGENCIA = {
  baja: 'exito',
  media: 'aviso',
  alta: 'red',
} as const

// Orientación con IA: la persona describe síntomas y se sugiere una
// especialidad. Es orientativo (no un diagnóstico) y el servicio es simulado.
export function OrientacionIA({
  onUsarEspecialidad,
}: {
  onUsarEspecialidad: (id: string) => void
}) {
  const [sintomas, setSintomas] = useState('')
  const [errorEntrada, setErrorEntrada] = useState<string | null>(null)
  const [errorServicio, setErrorServicio] = useState<string | null>(null)
  const [resultado, setResultado] = useState<Analisis | null>(null)
  const [cargando, setCargando] = useState(false)

  async function analizar() {
    setResultado(null)
    setErrorServicio(null)

    const entrada = esquemaEntrada.safeParse(sintomas)
    if (!entrada.success) {
      setErrorEntrada(entrada.error.issues[0]?.message ?? 'Texto no válido')
      return
    }
    setErrorEntrada(null)

    setCargando(true)
    try {
      setResultado(await analizarSintomas(entrada.data))
    } catch (error) {
      setErrorServicio(error instanceof Error ? error.message : 'Error desconocido')
    } finally {
      setCargando(false)
    }
  }

  const nombreSugerido =
    ESPECIALIDADES.find((e) => e.id === resultado?.especialidadSugerida)?.nombre ?? ''

  return (
    <Paper withBorder radius="md" p="lg">
      <Stack gap="md">
        <div>
          <Title order={2} size="h3">
            ¿No sabes qué especialidad elegir? Orientación con IA
          </Title>
          <Text size="sm" c="dimmed">
            Describe los síntomas y la IA sugiere una especialidad. Es orientativo,
            no un diagnóstico.
          </Text>
        </div>

        <Textarea
          label="Síntomas"
          placeholder="Ej.: mi hijo tiene fiebre y tos desde ayer"
          autosize
          minRows={3}
          maxLength={500}
          value={sintomas}
          onChange={(evento) => setSintomas(evento.currentTarget.value)}
          error={errorEntrada}
        />

        <div>
          <Button loading={cargando} onClick={() => void analizar()}>
            Analizar con IA
          </Button>
        </div>

        <div role="status" aria-live="polite">
          {errorServicio && (
            <Alert color="red" variant="light" title="No se pudo obtener el análisis">
              {errorServicio} Puedes intentarlo de nuevo o elegir la especialidad
              manualmente.
            </Alert>
          )}

          {resultado && (
            <Alert color="clinica" variant="light" title="Análisis de IA">
              <Stack gap="xs" align="flex-start">
                <Text size="sm">
                  <Text span fw={700}>
                    Especialidad sugerida:
                  </Text>{' '}
                  {nombreSugerido}
                </Text>
                <Badge color={COLOR_URGENCIA[resultado.urgencia]} variant="light">
                  Urgencia {resultado.urgencia}
                </Badge>
                <Text size="sm">{resultado.resumen}</Text>
                <List size="sm" spacing={4}>
                  {resultado.recomendaciones.map((recomendacion) => (
                    <List.Item key={recomendacion}>{recomendacion}</List.Item>
                  ))}
                </List>
                <Button
                  size="xs"
                  variant="light"
                  onClick={() => onUsarEspecialidad(resultado.especialidadSugerida)}
                >
                  Usar esta especialidad
                </Button>
              </Stack>
            </Alert>
          )}
        </div>
      </Stack>
    </Paper>
  )
}
