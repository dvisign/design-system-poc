const paths = {
  plus: 'M8 2.5V13.5M2.5 8H13.5',
  arrowRight: 'M2.5 8H13.5M8 2.5L13.5 8L8 13.5',
  check: 'M2.5 8L6.2 11.7L13.5 4.4',
  close: 'M3 3L13 13M13 3L3 13',
}
export type IconName = keyof typeof paths

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 16 16" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  )
}
