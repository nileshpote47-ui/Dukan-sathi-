'use client'

import { Check, ChevronDown, ImagePlus, Palette, Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState, useTransition } from 'react'
import { chooseLogoAction, saveBrandColorsAction, uploadLogoAction } from '@/app/dashboard/my-dukaan/actions'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { BRAND_ACCENT_PRESETS, BRAND_PRIMARY_PRESETS, LOGO_MAX_SIZE, textOn, type BrandKit } from '@/lib/config/brand-kit'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { resizeLogo } from '@/lib/media/browser-image'
import { cn } from '@/lib/utils/cn'

function Swatches({
  label,
  presets,
  value,
  onChange,
}: {
  label: string
  presets: readonly string[]
  value: string
  onChange: (hex: string) => void
}) {
  const { t } = useI18n()
  const id = useId()
  const custom = !presets.includes(value)
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2.5">
        {presets.map((hex) => {
          const selected = hex === value
          return (
            <button
              key={hex}
              type="button"
              onClick={() => onChange(hex)}
              aria-pressed={selected}
              aria-label={hex}
              className={cn(
                'flex size-11 items-center justify-center rounded-full border border-black/10 shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                selected && 'ring-2 ring-foreground ring-offset-2 ring-offset-card',
              )}
              style={{ backgroundColor: hex, color: textOn(hex) }}
            >
              {selected && <Check aria-hidden className="size-5" />}
            </button>
          )
        })}
        <label
          htmlFor={id}
          className={cn(
            'relative flex size-11 cursor-pointer items-center justify-center rounded-full border border-dashed border-border bg-card focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring',
            custom && 'ring-2 ring-foreground ring-offset-2 ring-offset-card',
          )}
          style={custom ? { backgroundColor: value, color: textOn(value) } : undefined}
          title={t('brandKit.custom')}
        >
          <Palette aria-hidden className="size-5" />
          <span className="sr-only">{t('brandKit.custom')}</span>
          <input id={id} type="color" value={value} onChange={(e) => onChange(e.target.value.toLowerCase())} className="absolute inset-0 cursor-pointer opacity-0" />
        </label>
      </div>
    </fieldset>
  )
}

/**
 * Brand Kit on My Dukaan: the shop logo (uploaded and shrunk in the browser, checked again on the server)
 * and two colours with a live preview of how posters will look.
 */
export function BrandKitEditor({ kit, businessName }: { kit: BrandKit; businessName: string }) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const busyRef = useRef(false)
  const colorsRef = useRef<HTMLDetailsElement>(null)
  const [primary, setPrimary] = useState(kit.primary)
  const [accent, setAccent] = useState(kit.accent)
  const [uploading, setUploading] = useState(false)
  const [pending, startTransition] = useTransition()
  const changed = primary !== kit.primary || accent !== kit.accent || !kit.custom

  const report = (result: { ok: true; message?: MessageKey } | { ok: false; error: MessageKey }) => {
    if (result.ok) {
      if (result.message) toast.success(t(result.message))
      router.refresh()
    } else toast.error(t(result.error))
  }

  async function onLogo(files: FileList | null) {
    const file = files?.[0]
    if (!file || busyRef.current) return
    busyRef.current = true
    setUploading(true)
    try {
      const blob = await resizeLogo(file, LOGO_MAX_SIZE).catch(() => null)
      if (!blob) return toast.error(t('media.error.notImage'))
      const form = new FormData()
      form.set('file', blob, 'logo.png')
      report(await uploadLogoAction(form).catch(() => ({ ok: false as const, error: 'media.error.uploadFailed' as MessageKey })))
    } finally {
      busyRef.current = false
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  // The colour pickers are folded (Phase 10, Stage F); links to #brand-kit (e.g. from the poster screen) open them.
  useEffect(() => {
    const openOnHash = () => {
      if (window.location.hash === '#brand-kit' && colorsRef.current) colorsRef.current.open = true
    }
    openOnHash()
    window.addEventListener('hashchange', openOnHash)
    return () => window.removeEventListener('hashchange', openOnHash)
  }, [])

  const saveColors = () =>
    startTransition(async () => report(await saveBrandColorsAction({ brand_primary_color: primary, brand_accent_color: accent })))
  const removeLogo = () => startTransition(async () => report(await chooseLogoAction({ asset_id: null })))

  return (
    <div className="flex flex-col gap-6">
      {/* Live preview: what a poster in these colours looks like. */}
      <div
        aria-label={t('brandKit.preview')}
        role="img"
        className="relative flex min-h-36 items-center gap-4 overflow-hidden rounded-2xl p-4 shadow-card"
        style={{ backgroundColor: primary, color: textOn(primary) }}
      >
        <span aria-hidden className="absolute -right-8 -bottom-10 size-32 rounded-full opacity-40 blur-xl" style={{ backgroundColor: accent }} />
        <span className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white/90 p-1.5">
          {kit.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- short-lived signed link from storage
            <img src={kit.logoUrl} alt="" className="size-full object-contain" />
          ) : (
            <span className="font-display text-2xl font-bold" style={{ color: primary }}>
              {Array.from(businessName.trim())[0] ?? '?'}
            </span>
          )}
        </span>
        <span className="relative min-w-0">
          <span className="block truncate font-display text-xl font-bold">{businessName}</span>
          <span className="mt-1.5 inline-block rounded-full px-3 py-0.5 text-sm font-bold" style={{ backgroundColor: accent, color: textOn(accent) }}>
            {t('brandKit.sampleOffer')}
          </span>
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={fileRef}
          type="file"
          // The visible button opens it; not a second tab stop.
          tabIndex={-1}
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          aria-label={t('brandKit.uploadLogo')}
          onChange={(e) => onLogo(e.target.files)}
        />
        <Button type="button" variant="secondary" onClick={() => fileRef.current?.click()} loading={uploading} disabled={pending}>
          <ImagePlus aria-hidden className="size-4" />
          {kit.logoUrl ? t('brandKit.changeLogo') : t('brandKit.uploadLogo')}
        </Button>
        {kit.logoAssetId && (
          <Button type="button" variant="ghost" onClick={removeLogo} disabled={pending || uploading}>
            <Trash2 aria-hidden className="size-4" />
            {t('brandKit.removeLogo')}
          </Button>
        )}
        <p className="w-full text-xs text-muted-foreground">{t('brandKit.logoHint')}</p>
      </div>

      <details ref={colorsRef} className="group/colors">
        <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline active:opacity-70 focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
          <Palette aria-hidden className="size-4" />
          {t('brandKit.changeColors')}
          <ChevronDown aria-hidden className="size-4 transition group-open/colors:rotate-180" />
        </summary>
        <div className="flex flex-col gap-6 pt-3">
          <Swatches label={t('brandKit.primary')} presets={BRAND_PRIMARY_PRESETS} value={primary} onChange={setPrimary} />
          <Swatches label={t('brandKit.accent')} presets={BRAND_ACCENT_PRESETS} value={accent} onChange={setAccent} />

          <Button type="button" onClick={saveColors} loading={pending} disabled={!changed || uploading} className="self-start">
            {t('brandKit.saveColors')}
          </Button>
        </div>
      </details>
    </div>
  )
}
