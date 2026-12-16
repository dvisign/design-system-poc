import type { CheckboxProps } from './types'
import '../theme.css'
import '../FormField/styles.css'

export function Checkbox({ label, ...props }: CheckboxProps) {
  return (
    <label className="relay-choice">
      <input {...props} type="checkbox" />
      {label}
    </label>
  )
}
