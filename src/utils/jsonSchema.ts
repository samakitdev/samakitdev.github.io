import { Validator, type OutputUnit, type SchemaDraft } from '@cfworker/json-schema'

export interface SchemaResult {
  valid: boolean
  draft: SchemaDraft
  errors: { path: string; message: string }[]
}

function draftOf(schema: unknown): SchemaDraft {
  const id = String((schema as { $schema?: unknown } | null)?.$schema ?? '')
  if (id.includes('draft-04')) return '4'
  if (id.includes('draft-06') || id.includes('draft-07')) return '7'
  if (id.includes('2019-09')) return '2019-09'
  return '2020-12'
}

function parse(text: string, label: string): unknown {
  try {
    return JSON.parse(text)
  } catch (e) {
    throw new Error(`${label} is not valid JSON: ${(e as Error).message}`, { cause: e })
  }
}

export function validateJson(documentText: string, schemaText: string): SchemaResult {
  const value = parse(documentText, 'The document')
  const schema = parse(schemaText, 'The schema')
  if (typeof schema !== 'boolean' && (schema === null || typeof schema !== 'object' || Array.isArray(schema))) {
    throw new Error('A schema must be an object, true or false.')
  }
  const draft = draftOf(schema)
  const { valid, errors } = new Validator(schema as object, draft, false).validate(value)

  // A parent's "does not match" error only repeats what the errors below it say.
  const below = (parent: OutputUnit) => errors.some((e) => e.keywordLocation.startsWith(`${parent.keywordLocation}/`))
  return {
    valid,
    draft,
    errors: errors
      .filter((e) => !below(e))
      .map((e) => ({ path: e.instanceLocation.replace(/^#\/?/, '/'), message: e.error })),
  }
}
