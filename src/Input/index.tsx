import type { InputProps } from './types'
import { FormField } from '../FormField'

export function Input({ label, id, error, type = 'text', ...props }: InputProps) {
  return (
    <FormField label={label} id={id} error={error}>
      {attributes => <input {...props} {...attributes} type={type} />}
    </FormField>
  )
}
