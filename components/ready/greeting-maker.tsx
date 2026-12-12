'use client'

import { RefreshCw } from 'lucide-react'
import { useCallback, useState } from 'react'
import { ReadyCanvas } from '@/components/ready/ready-canvas'
import { ShareImageActions, SizeChips } from '@/components/ready/share-image-actions'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { READY_PICTURE_SIZES, type ReadyPictureSize } from '@/lib/config/ready'
import type { ReadyBrand } from '@/lib/data/ready'
import { useI18n } from '@/lib/i18n/provider'
import type { MeasureText } from '@/lib/media/poster-layout'
import { readyFileName } from '@/lib/ready/facts'
import { layoutGreeting } from '@/lib/ready/layouts'

export interface GreetingOption {
  id: string
  /** Chip name in the owner's app language ("दिवाळी", "शेतकरी दिन"). */
  label: string
  /** For a day still to come: its short date in the owner's language; null for today. */
  dateLabel: string | null
  /** The picture's words, in the shop's post language (owner-approved lines). */
  title: string
  line: string
}

/**
 * "आजच्या शुभेच्छा" (competitor features stage 2): today's festival or special day, the good-morning line of the day
 * ("दुसरी ओळ" shows the next one), or a festival/special day coming soon. Owner-approved lines only; no AI.
 */
export function GreetingMaker({
  specials,
  morning,
  shopName,
  footerLine,
  brand,
}: {
  specials: GreetingOption[]
  morning: { label: string; title: string; lines: string[]; start: number }
  shopName: string
  footerLine: string
  brand: ReadyBrand
}) {
  const { t } = useI18n()
  const todaysSpecial = specials.find((s) => !s.dateLabel)
  const [choice, setChoice] = useState<string>(todaysSpecial?.id ?? 'morning')
  const [line, setLine] = useState(morning.start)
  const [size, setSize] = useState<ReadyPictureSize>('post')
  const [file, setFile] = useState<File | null>(null)
  const { width, height } = READY_PICTURE_SIZES[size]

  const special = specials.find((s) => s.id === choice) ?? null
  const title = special ? special.title : morning.title
  const text = special ? special.line : (morning.lines[line] ?? '')

  const build = useCallback(
    (measure: MeasureText, hasLogo: boolean) =>
      layoutGreeting({ width, height, title, line: text, morning: !special, shopName, footerLine, colors: brand.colors, hasLogo, measure }),
    [width, height, title, text, special, shopName, footerLine, brand.colors],
  )

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label={t('ready.greet.pick')} className="flex flex-wrap gap-2">
        {specials
          .filter((s) => !s.dateLabel)
          .map((s) => (
            <Chip key={s.id} selected={choice === s.id} onClick={() => setChoice(s.id)}>
              {s.label}
            </Chip>
          ))}
        <Chip selected={choice === 'morning'} onClick={() => setChoice('morning')}>
          {morning.label}
        </Chip>
        {specials
          .filter((s) => s.dateLabel)
          .map((s) => (
            <Chip key={s.id} selected={choice === s.id} onClick={() => setChoice(s.id)}>
              {t('ready.greet.upcoming', { name: s.label, date: s.dateLabel ?? '' })}
            </Chip>
          ))}
      </div>

      <ReadyCanvas width={width} height={height} build={build} logoUrl={brand.logoUrl} fileName={readyFileName(shopName, 'greeting', 'jpg')} label={`${title} ${text}`} onFile={setFile} className="mx-auto max-w-sm" />

      {!special && (
        <Button variant="secondary" size="lg" className="w-full rounded-2xl" onClick={() => setLine((n) => (n + 1) % morning.lines.length)}>
          <RefreshCw aria-hidden className="size-5" />
          {t('ready.greet.nextLine')}
        </Button>
      )}
      <SizeChips value={size} onChange={setSize} />
      <ShareImageActions file={file} />
      <p className="text-xs text-muted-foreground">{t('ready.greet.note')}</p>
    </div>
  )
}
