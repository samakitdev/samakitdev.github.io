import { PDFCheckBox, PDFDropdown, PDFOptionList, PDFRadioGroup, PDFTextField } from '@cantoo/pdf-lib'
import { loadPdf, type NamedFile } from './pdf'

export interface Field {
  name: string
  kind: 'text' | 'checkbox' | 'radio' | 'dropdown' | 'list'
  value: string | boolean | string[]
  options: string[]
  multiline: boolean
  maxLength?: number
}

export type Values = Record<string, Field['value']>

export interface Form {
  fields: Field[]
  /** The file also holds an XFA form, which only some Adobe software shows. */
  xfa: boolean
}

/** The fields a person can fill in. Buttons, signature boxes and read-only fields are left out. */
export async function readForm(file: NamedFile): Promise<Form> {
  const doc = await loadPdf(file)
  // Asking for the form removes XFA data, so look first.
  const xfa = doc.catalog.getOrCreateAcroForm().dict.toString().includes('/XFA')
  const fields = doc.getForm().getFields().flatMap((field): Field[] => {
    if (field.isReadOnly()) return []
    const base = { name: field.getName(), options: [], multiline: false }
    if (field instanceof PDFTextField) {
      return [{ ...base, kind: 'text', value: field.getText() ?? '', multiline: field.isMultiline(), maxLength: field.getMaxLength() }]
    }
    if (field instanceof PDFCheckBox) return [{ ...base, kind: 'checkbox', value: field.isChecked() }]
    if (field instanceof PDFRadioGroup) return [{ ...base, kind: 'radio', options: field.getOptions(), value: field.getSelected() ?? '' }]
    if (field instanceof PDFDropdown) return [{ ...base, kind: 'dropdown', options: field.getOptions(), value: field.getSelected()[0] ?? '' }]
    if (field instanceof PDFOptionList) return [{ ...base, kind: 'list', options: field.getOptions(), value: field.getSelected() }]
    return []
  })
  return { fields, xfa }
}

/** Writes the changed values. Flattening turns the form into ordinary page content. */
export async function fillForm(file: NamedFile, values: Values, flatten: boolean): Promise<Uint8Array> {
  const doc = await loadPdf(file)
  const form = doc.getForm()
  // The library would silently draw "?" for a character the form's font lacks.
  const drawable = new Set(form.getDefaultFont().getCharacterSet())
  for (const [name, value] of Object.entries(values)) {
    const field = form.getField(name)
    const missing = typeof value === 'string' ? [...value].find((c) => !/\s/.test(c) && !drawable.has(c.codePointAt(0)!)) : undefined
    if (missing) {
      throw new Error(`Could not fill "${name}": the form’s font cannot show "${missing}". Only Latin letters, digits and common symbols work.`)
    }
    try {
      if (field instanceof PDFTextField) field.setText(String(value))
      else if (field instanceof PDFCheckBox) {
        if (value) field.check()
        else field.uncheck()
      } else if (field instanceof PDFRadioGroup || field instanceof PDFDropdown || field instanceof PDFOptionList) {
        const chosen = Array.isArray(value) ? value : value ? [String(value)] : []
        if (!chosen.length) field.clear()
        else if (field instanceof PDFRadioGroup) field.select(chosen[0])
        else field.select(chosen)
      }
      // Draw the new value now, so that a failure is reported against its field.
      if (field instanceof PDFTextField || field instanceof PDFDropdown || field instanceof PDFOptionList) {
        field.defaultUpdateAppearances(form.getDefaultFont())
      }
    } catch (e) {
      throw new Error(`Could not fill "${name}": ${(e as Error).message}`, { cause: e })
    }
  }
  if (flatten) form.flatten()
  return doc.save()
}
