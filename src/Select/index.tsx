import type { SelectProps } from './types'
import { FormField } from '../FormField'

export function Select({ label, id, error, options, placeholder, ...props }: SelectProps) {
  return (
    <FormField label={label} id={id} error={error}>
      {attributes => (
        <select {...props} {...attributes}
          defaultValue={props.value === undefined ? props.defaultValue ?? (placeholder ? '' : undefined) : undefined}>
          {placeholder && <option data-placeholder="" value="" disabled>{placeholder}</option>}
          {options.map(option => (
            <option key={option.value} value={option.value} disabled={option.disabled ?? false}>{option.label}</option>
          ))}
        </select>
      )}
    </FormField>
  )
}
