import type { TextareaProps } from './types'
import { FormField } from '../FormField'

export function Textarea({ label, id, error, ...props }: TextareaProps) {
  return (
    <FormField label={label} id={id} error={error}>
      {attributes => <textarea {...props} {...attributes} />}
    </FormField>
  )
}
