import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils/cn'
import { Spinner } from './spinner'

const variants = {
  primary: 'bg-primary gradient-primary text-primary-foreground shadow-primary hover:brightness-110 active:translate-y-px',
  // Saffron, for the one main action on a screen (e.g. "Make" in the composer).
  accent: 'bg-accent gradient-accent font-semibold text-accent-ink shadow-accent hover:brightness-105 active:translate-y-px',
  secondary: 'border border-input bg-card text-foreground shadow-[0_1px_2px_rgb(23_32_28/0.05)] hover:border-primary/50 hover:bg-primary-soft/60 active:bg-primary-soft',
  ghost: 'text-foreground hover:bg-muted active:bg-muted',
  danger: 'bg-destructive text-white hover:opacity-90 active:opacity-80',
  link: 'text-primary underline-offset-4 hover:underline active:opacity-70 min-h-0 px-0',
} as const

// Every size is at least 44 × 44 px (WCAG 2.2 target size; easy for a thumb). `xl` is the one big action of a step screen.
const sizes = {
  md: 'min-h-11 min-w-11 px-4 text-base',
  lg: 'min-h-12 min-w-12 px-6 text-base',
  xl: 'min-h-14 min-w-14 px-6 text-lg font-semibold',
  sm: 'min-h-11 min-w-11 px-3 text-sm',
  icon: 'size-11',
} as const

export type ButtonVariant = keyof typeof variants
export type ButtonSize = keyof typeof sizes

/** Classes for a button — also used to style links as buttons. */
export function buttonVariants({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; fullWidth?: boolean; className?: string } = {}) {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    'disabled:pointer-events-none disabled:opacity-60',
    variants[variant],
    sizes[size],
    fullWidth && 'w-full',
    className,
  )
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  /** Shows a spinner, disables the button and announces the busy state. */
  loading?: boolean
}

export function Button({
  variant,
  size,
  fullWidth,
  loading = false,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonVariants({ variant, size, fullWidth, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  )
}
