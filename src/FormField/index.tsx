import { useId, type ReactNode } from 'react'
import '../theme.css'
import './styles.css'

type FieldProps = {
  label: string
  id: string | undefined
  error: string | undefined
  children: (attributes: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode
}

export function FormField({ label, id, error, children }: FieldProps) {
  const generated = useId()
  const fieldId = id ?? generated
  return (
    <div className="relay-field">
      <label htmlFor={fieldId}>{label}</label>
      {children({ id: fieldId, 'aria-invalid': !!error, ...(error && { 'aria-describedby': fieldId + '-error' }) })}
      {error && <span id={fieldId + '-error'} role="alert">{error}</span>}
    </div>
  )
}
