import type { IconName } from '../Icon'

export type ButtonProps = {
  label: string
  variant?: 'primary' | 'secondary' | 'neutral' | 'success' | 'danger'
  size?: 'sm' | 'md'
  disabled?: boolean
  leadingIcon?: IconName
  trailingIcon?: IconName
  onClick?: React.MouseEventHandler<HTMLButtonElement>
}
