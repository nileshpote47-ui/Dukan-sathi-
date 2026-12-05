import type { Tone } from '@/lib/config/content'

/*
 * Tile and icon colours per tone, from the tokens in app/globals.css (each text/background pair keeps
 * AA contrast in light and dark). Colour only decorates: every icon also has its text label.
 */
export const TONE_TILE: Record<Tone, string> = {
  emerald: 'bg-success-soft text-success',
  saffron: 'bg-accent-soft text-accent-foreground',
  rose: 'bg-rose-soft text-rose',
  indigo: 'bg-indigo-soft text-indigo',
  violet: 'bg-violet-soft text-violet',
  sky: 'bg-sky-soft text-sky',
  gold: 'bg-gold-soft text-gold',
  slate: 'bg-muted text-muted-foreground',
}

export const TONE_TEXT: Record<Tone, string> = {
  emerald: 'text-success',
  saffron: 'text-accent-foreground',
  rose: 'text-rose',
  indigo: 'text-indigo',
  violet: 'text-violet',
  sky: 'text-sky',
  gold: 'text-gold',
  slate: 'text-muted-foreground',
}
