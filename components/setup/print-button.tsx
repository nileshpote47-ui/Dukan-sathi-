'use client'

import { Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'

/** Opens the phone's or computer's print menu (save as PDF works there too). */
export function PrintButton({ label }: { label: string }) {
  return (
    <Button size="xl" fullWidth className="rounded-2xl print:hidden" onClick={() => window.print()}>
      <Printer aria-hidden className="size-5" />
      {label}
    </Button>
  )
}
