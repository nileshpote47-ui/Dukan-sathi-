'use client'

import { Sparkles } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils/cn'

/** "Open Pro" on the Pro-only screen: switches to Pro and stays on the page the owner asked for. */
export function OpenProButton({ action, label }: { action: (formData: FormData) => Promise<void>; label: string }) {
  const pathname = usePathname()
  return (
    <form action={action}>
      <input type="hidden" name="next" value={pathname} />
      <button type="submit" name="mode" value="PRO" className={cn(buttonVariants({ size: 'xl' }), 'w-full rounded-2xl')}>
        <Sparkles aria-hidden className="size-5" />
        {label}
      </button>
    </form>
  )
}
