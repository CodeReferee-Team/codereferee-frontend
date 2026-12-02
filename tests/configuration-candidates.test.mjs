import test from 'node:test'
import assert from 'node:assert/strict'
import {
  candidateValidationYaml,
  configurationCandidates,
} from '../.runtime/testbuild/configuration-candidates.js'

test('returns only usable configuration candidates', () => {
  assert.deepEqual(configurationCandidates([
    { service: 'api', buildContext: 'backend', recommended: true, ports: [8080] },
    null,
    { service: 3 },
  ]), [
    { service: 'api', buildContext: 'backend', recommended: true, ports: [8080] },
  ])
})

test('returns an empty list for an absent candidate payload', () => {
  assert.deepEqual(configurationCandidates(undefined), [])
})

test('builds a complete validation document from a selectable candidate', () => {
  const yaml = candidateValidationYaml({
    service: 'api',
    buildContext: './backend',
    dockerfile: 'backend/Dockerfile',
    ports: [8080],
    healthPath: '/health',
    selectable: true,
  })

  assert.deepEqual(JSON.parse(yaml), {
    version: 1,
    service: {
      buildContext: './backend',
      dockerfile: 'backend/Dockerfile',
      port: 8080,
      healthPath: '/health',
    },
  })
})

test('rejects a candidate without one unambiguous port', () => {
  assert.throws(
    () => candidateValidationYaml({ service: 'worker', ports: [], selectable: false }),
    /선택할 수 없는 서비스/,
  )
})
