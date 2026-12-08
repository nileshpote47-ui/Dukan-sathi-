'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getModeState } from '@/lib/modes/mode'
import { log } from '@/lib/observability/log'
import { updateProfile } from '@/lib/services/business'
import { safeNextPath } from '@/lib/validation/auth'
import { switchModeSchema } from '@/lib/validation/modes'

/**
 * Lite | Pro switch (Phase 10, Stage C). Only owners the server offers the switch to can change mode;
 * the choice is stored on their profile. Nothing else changes: posts, plans and Autopilot keep running.
 */
export async function switchModeAction(formData: FormData): Promise<void> {
  const parsed = switchModeSchema.safeParse({ mode: formData.get('mode'), next: formData.get('next') ?? undefined })
  if (!parsed.success) redirect('/dashboard')
  const state = await getModeState()
  if (!state.liteEnabled || !state.switchAvailable) redirect('/dashboard')

  const saved = await updateProfile({ preferred_mode: parsed.data.mode })
  if (!saved.ok) log.error('[mode] switch not saved', saved.error)
  revalidatePath('/dashboard', 'layout')

  // Every Lite page also exists in Pro, so going to Pro keeps the page; Lite starts at its home.
  const next = safeNextPath(parsed.data.next, '/dashboard')
  redirect(parsed.data.mode === 'PRO' && next.startsWith('/dashboard') ? next : '/dashboard')
}
