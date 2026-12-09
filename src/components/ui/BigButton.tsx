import type { MouseEvent, ReactNode } from 'react'

export type BigButtonVariant = 'primary' | 'secondary' | 'ghost'
export type BigButtonSize = 'lg' | 'xl'

export interface BigButtonProps {
  variant?: BigButtonVariant
  size?: BigButtonSize
  fullWidth?: boolean
  disabled?: boolean
  type?: 'button' | 'submit'
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void
  children: ReactNode
  'aria-label'?: string
}

const variantClasses: Record<BigButtonVariant, string> = {
  primary: 'bg-ember-500 text-ink-50',
  secondary: 'bg-ink-800 text-ink-50',
  ghost: 'text-ink-400',
}

const sizeClasses: Record<BigButtonSize, string> = {
  xl: 'min-h-[88px] px-6 text-2xl',
  lg: 'min-h-14 px-5 text-lg',
}

export function BigButton({
  variant = 'primary',
  size = 'xl',
  fullWidth = false,
  disabled = false,
  type = 'button',
  onClick,
  children,
  'aria-label': ariaLabel,
}: BigButtonProps) {
  const classes = [
    'rounded-3xl font-bold transition active:scale-[0.98] disabled:opacity-40 motion-reduce:transition-none',
    variantClasses[variant],
    sizeClasses[size],
    fullWidth && 'w-full',
  ].filter((c): c is string => Boolean(c))

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      className={classes.join(' ')}
    >
      {children}
    </button>
  )
}
