import type { ButtonProps } from './types'
import { base, sizes, variants } from './styles'

import { Icon } from '../Icon'

export function Button({
  label, variant = 'primary', size = 'md', disabled = false,
  leadingIcon, trailingIcon, onClick,
}: ButtonProps) {
  // 빈 슬롯을 만들지 않아야 flex gap도 실제로 보이는 요소 사이에만 생긴다.
  return (
    <button type="button" disabled={disabled} onClick={onClick}
      style={{ ...base, ...sizes[size], ...variants[variant], opacity: disabled ? 0.4 : 1 }}>
      {leadingIcon && <Icon name={leadingIcon} />}
      <span>{label}</span>
      {trailingIcon && <Icon name={trailingIcon} />}
    </button>
  )
}
