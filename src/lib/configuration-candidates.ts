export interface ConfigurationCandidate {
  service: string
  buildContext?: string
  dockerfile?: string
  ports?: number[]
  healthPath?: string
  selectable?: boolean
  recommended?: boolean
  evidence?: string[]
}

export function configurationCandidates(value: unknown): ConfigurationCandidate[] {
  if (!Array.isArray(value)) return []
  return value.filter((candidate): candidate is ConfigurationCandidate =>
    !!candidate && typeof candidate === 'object'
      && typeof (candidate as Record<string, unknown>).service === 'string',
  )
}

export function candidateValidationYaml(candidate: ConfigurationCandidate): string {
  if (candidate.selectable === false || candidate.ports?.length !== 1) {
    throw new Error('선택할 수 없는 서비스예요.')
  }
  const service: Record<string, unknown> = { port: candidate.ports[0] }
  if (candidate.buildContext) service.buildContext = candidate.buildContext
  if (candidate.dockerfile) service.dockerfile = candidate.dockerfile
  if (candidate.healthPath) service.healthPath = candidate.healthPath
  return JSON.stringify({ version: 1, service })
}
