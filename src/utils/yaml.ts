import * as yaml from 'js-yaml'

// js-yaml 5 leaves "<<" merge keys unexpanded unless the tag is added.
const schema = yaml.CORE_SCHEMA.withTags(yaml.mergeTag)

export function yamlToJson(text: string): string {
  return JSON.stringify(yaml.load(text, { schema }), null, 2)
}

export function jsonToYaml(text: string): string {
  return yaml.dump(JSON.parse(text), { indent: 2, lineWidth: -1, noRefs: true })
}
