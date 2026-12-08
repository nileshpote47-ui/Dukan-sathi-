'use client'

import type { ReactNode } from 'react'
import { Button } from './button'
import { Dialog } from './dialog'
import { FormError } from './states'

interface ConfirmDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  description?: string
  confirmLabel: string
  cancelLabel: string
  closeLabel: string
  /** The action is running: the confirm button shows a spinner and both buttons wait. */
  pending?: boolean
  /** Translated, friendly error from the last attempt. */
  error?: string | null
  /** `danger` for deleting or disconnecting; `primary` for other confirmations. */
  tone?: 'danger' | 'primary'
  /** Extra explanation above the buttons (one short line). */
  children?: ReactNode
}

/**
 * "Are you sure?" before anything that cannot be undone (delete, disconnect, cancel). Big buttons, the safe choice
 * first on a phone's thumb row (Cancel is the bottom one), and a friendly error if it fails.
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel,
  closeLabel,
  pending = false,
  error,
  tone = 'danger',
  children,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} title={title} description={description} closeLabel={closeLabel}>
      {children}
      <FormError message={error ?? null} />
      <div className="mt-3 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" size="lg" onClick={onClose} disabled={pending}>
          {cancelLabel}
        </Button>
        <Button variant={tone === 'danger' ? 'danger' : 'primary'} size="lg" onClick={onConfirm} loading={pending}>
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  )
}
