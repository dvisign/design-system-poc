import type { RadioProps } from './types'
import '../theme.css'
import '../FormField/styles.css'

export function Radio({ label, ...props }: RadioProps) {
  return (
    <label className="relay-choice">
      <input {...props} type="radio" />
      {label}
    </label>
  )
}
