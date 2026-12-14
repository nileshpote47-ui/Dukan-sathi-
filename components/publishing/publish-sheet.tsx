'use client'

import { CalendarClock, Check, Clock, MessageCircle, Send, Settings2, Share2, Zap } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useMemo, useRef, useState, useTransition } from 'react'
import { setContentStatus } from '@/app/dashboard/content/actions'
import { publishContentAction } from '@/app/dashboard/content/[id]/publish/actions'
import { Button, buttonVariants } from '@/components/ui/button'
import { Checkbox, Input, Textarea } from '@/components/ui/input'
import { Sheet } from '@/components/ui/sheet'
import { useToast } from '@/components/ui/toast'
import { CHANNEL_ICONS, CHANNEL_RULES, type Channel } from '@/lib/config/publishing'
import type { PublishAccountOption, PublishMediaOption } from '@/lib/data/publish-options'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { validateDraft, type SheetChannel } from '@/lib/publishing/compose'
import { cn } from '@/lib/utils/cn'
import { intlLocale, istInputToIso } from '@/lib/utils/datetime'
import { decodeMessage } from '@/lib/validation/messages'

type When = 'now' | 'pick' | 'slot'

export interface PublishSheetProps {
  contentId: string
  title: string
  /** A draft is marked ready first (the same rules as the content page). */
  status: string
  accounts: PublishAccountOption[]
  media: PublishMediaOption[]
  captions: Record<SheetChannel, string>
  publishedAccountIds: string[]
  credits: { remaining: number; limit: number } | null
  maxAccounts: number
  /** The owner's next weekly posting slot with nothing planned near it (India time "YYYY-MM-DDTHH:mm"). */
  nextSlot: { input: string; iso: string } | null
  triggerLabel: string
  triggerClassName?: string
}

const SOCIAL: readonly ('FACEBOOK' | 'INSTAGRAM')[] = ['FACEBOOK', 'INSTAGRAM']
const SHEET_ORDER: readonly SheetChannel[] = ['FACEBOOK', 'INSTAGRAM', 'WHATSAPP']

/**
 * Quick publish sheet (dashboard redesign, owner's request 2026-12-06): pick Facebook, Instagram and/or
 * WhatsApp, each with its own text (written for that platform, editable), and post now, at a picked time or
 * in the next free weekly slot. Facebook and Instagram go through the normal publishing system (checked
 * again on the server, one credit per account); WhatsApp is shared from the owner's own phone (the share
 * menu), so it is always "now" and uses no credit. Everything else is on the full publish page.
 */
export function PublishSheet(props: PublishSheetProps) {
  const { t, locale } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const tabsId = useId()
  const [open, setOpen] = useState(false)
  const { accounts, media, maxAccounts } = props

  // One account per platform here: the first one the plan allows (more choices on the full page).
  const accountFor = useMemo(() => {
    const map: Partial<Record<Channel, PublishAccountOption>> = {}
    for (const channel of SOCIAL) map[channel] = accounts.find((a) => a.channel === channel && a.inPlan) ?? accounts.find((a) => a.channel === channel)
    return map
  }, [accounts])
  // A reel goes out as its video; other posts with their newest picture.
  const picture = media.find((m) => m.kind === 'video') ?? media[0] ?? null
  const startWith = SOCIAL.filter((c) => accountFor[c]?.inPlan).slice(0, Math.max(1, maxAccounts))
  const [platforms, setPlatforms] = useState<SheetChannel[]>(startWith.length ? startWith : ['WHATSAPP'])
  const [tab, setTab] = useState<SheetChannel>(platforms[0])
  const [captions, setCaptions] = useState(props.captions)
  const [when, setWhen] = useState<When>('now')
  const [picked, setPicked] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [allowRepeat, setAllowRepeat] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)
  const [serverIssues, setServerIssues] = useState<string[]>([])
  const [submitted, setSubmitted] = useState(false)
  const [pending, startTransition] = useTransition()
  const shareFile = useRef<File | null>(null)

  const social = platforms.filter((p): p is 'FACEBOOK' | 'INSTAGRAM' => p !== 'WHATSAPP')
  const chosen = social.map((c) => accountFor[c]!).filter(Boolean)
  const whatsapp = platforms.includes('WHATSAPP')
  const scheduleInput = when === 'pick' ? picked : when === 'slot' ? (props.nextSlot?.input ?? '') : ''
  const scheduleIso = when === 'now' ? null : scheduleInput ? istInputToIso(scheduleInput) : null
  const alreadyPublished = chosen.some((a) => props.publishedAccountIds.includes(a.id))
  const noCredits = props.credits !== null && props.credits.remaining < chosen.length
  const label = (c: SheetChannel) => t(`publishing.channel.${c}` as MessageKey)

  // The picture is fetched once WhatsApp is chosen, so the share menu opens straight from the tap.
  useEffect(() => {
    if (!open || !whatsapp || !picture || picture.kind !== 'image' || shareFile.current) return
    let active = true
    fetch(picture.url)
      .then((r) => (r.ok ? r.blob() : null))
      .then((blob) => {
        if (active && blob) shareFile.current = new File([blob], `${props.title.slice(0, 40) || 'post'}.${blob.type.includes('png') ? 'png' : 'jpg'}`, { type: blob.type })
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [open, whatsapp, picture, props.title])

  const toggle = (channel: SheetChannel) => {
    if (platforms.includes(channel)) {
      const next = platforms.filter((c) => c !== channel)
      setPlatforms(next)
      if (tab === channel && next[0]) setTab(next[0])
      return
    }
    // Plans that post to one account at a time: choosing the other platform switches to it.
    const keep = channel !== 'WHATSAPP' && maxAccounts < 2 ? platforms.filter((c) => c === 'WHATSAPP') : platforms
    setPlatforms(SHEET_ORDER.filter((c) => c === channel || keep.includes(c)))
    setTab(channel)
  }

  const issues = useMemo(() => {
    const all = chosen.flatMap((a) =>
      validateDraft({
        channel: a.channel,
        caption: captions[a.channel as SheetChannel],
        media: picture ? { width: picture.width, height: picture.height, mimeType: picture.mimeType, kind: picture.kind, audioCodec: picture.audioCodec } : null,
        scheduledFor: when === 'now' ? null : scheduleIso ? new Date(scheduleIso) : new Date(NaN),
      }),
    )
    const seen = new Set<string>()
    return all.filter((issue) => {
      const id = `${issue.key}|${JSON.stringify(issue.values ?? {})}`
      return seen.has(id) ? false : (seen.add(id), true)
    })
  }, [chosen, captions, picture, when, scheduleIso])

  const shareOnWhatsApp = async () => {
    const text = captions.WHATSAPP
    const file = shareFile.current
    try {
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text })
        return
      }
      if (!file && navigator.share) {
        await navigator.share({ text })
        return
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return // the owner closed the share menu
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  }

  const submit = () => {
    setSubmitted(true)
    setError(null)
    setServerIssues([])
    if (!chosen.length || issues.length) return
    if (!confirm) return setError('publishing.validation.confirm')
    startTransition(async () => {
      if (props.status === 'DRAFT') {
        const ready = await setContentStatus({ id: props.contentId, to: 'READY' })
        if (!ready.ok) return setError(ready.error)
      }
      const result = await publishContentAction({
        contentId: props.contentId,
        accountIds: chosen.map((a) => a.id),
        mediaAssetId: picture?.id ?? null,
        captions: Object.fromEntries(social.map((c) => [c, captions[c]])),
        mode: when === 'now' ? 'now' : 'schedule',
        scheduledFor: when === 'now' ? undefined : scheduleInput,
        allowRepeat,
        confirm: true,
      })
      if (!result.ok) {
        setError(result.error)
        setServerIssues(result.issues ?? [])
        return
      }
      const failed = result.results.filter((r) => r.outcome === 'FAILED' || r.outcome === 'NOT_CREATED')
      if (failed.length) toast.error(t('publishing.form.someFailed', { channels: failed.map((r) => label(r.channel as SheetChannel)).join(', ') }))
      else if (when !== 'now') toast.success(t('publishing.form.scheduled'))
      else if (result.results.every((r) => r.outcome === 'PUBLISHED')) toast.success(t('publishing.form.published', { channel: result.results.map((r) => label(r.channel as SheetChannel)).join(', ') }))
      else toast.success(t('publishing.form.queued'))
      setOpen(false)
      const first = result.results.find((r) => r.jobId)
      router.push(first ? `/dashboard/publishing?job=${first.jobId}` : '/dashboard/publishing')
    })
  }

  const slotLabel = props.nextSlot
    ? new Intl.DateTimeFormat(intlLocale(locale), { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(
        new Date(props.nextSlot.iso),
      )
    : null
  const shownIssues = submitted ? issues : issues.filter((i) => i.key === 'publishing.validation.aspect' || i.key === 'publishing.validation.captionTooLong')
  const activeTab = platforms.includes(tab) ? tab : platforms[0]

  const whenOptions: { value: When; icon: typeof Zap; label: MessageKey }[] = [
    { value: 'now', icon: Zap, label: 'sheet.now' },
    { value: 'pick', icon: CalendarClock, label: 'sheet.pick' },
    { value: 'slot', icon: Clock, label: 'sheet.slot' },
  ]

  return (
    <>
      <Button type="button" variant="accent" size="lg" className={props.triggerClassName} onClick={() => setOpen(true)}>
        <Send aria-hidden className="size-5" />
        {props.triggerLabel}
      </Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={t('sheet.title')}
        description={props.title}
        closeLabel={t('common.close')}
        footer={
          <div className="flex flex-col gap-2">
            {chosen.length > 0 && (
              <Button type="button" size="lg" className="w-full rounded-2xl" onClick={submit} loading={pending} disabled={noCredits || (alreadyPublished && !allowRepeat)}>
                <Send aria-hidden className="size-5" />
                {when === 'now' ? t('home.postNow') : t('publishing.form.submitSchedule')}
              </Button>
            )}
            {whatsapp && (
              <Button type="button" variant={chosen.length ? 'secondary' : 'primary'} size="lg" className="w-full rounded-2xl" onClick={shareOnWhatsApp}>
                <Share2 aria-hidden className="size-5" />
                {t('sheet.shareWhatsApp')}
              </Button>
            )}
            <Link href={`/dashboard/content/${props.contentId}/publish`} className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'self-center')}>
              <Settings2 aria-hidden className="size-4" />
              {t('sheet.more')}
            </Link>
          </div>
        }
      >
        <div className="flex flex-col gap-5">
          {picture && (
            <div className="flex items-center gap-3 rounded-2xl bg-muted/60 p-2">
              {picture.kind === 'video' ? (
                <video src={`${picture.url}#t=0.5`} muted playsInline preload="metadata" className="size-16 shrink-0 rounded-xl bg-black object-cover" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
                <img src={picture.url} alt="" className="size-16 shrink-0 rounded-xl bg-muted object-cover" />
              )}
              <p className="text-sm text-muted-foreground">{t(picture.slides ? 'sheet.withSlides' : picture.kind === 'video' ? 'sheet.withVideo' : 'sheet.withPicture', { n: picture.slides?.length ?? 0 })}</p>
            </div>
          )}

          <fieldset>
            <legend className="mb-2 text-sm font-semibold">{t('sheet.where')}</legend>
            <div className="grid grid-cols-3 gap-2">
              {SHEET_ORDER.map((channel) => {
                const Icon = channel === 'WHATSAPP' ? MessageCircle : CHANNEL_ICONS[channel]
                const account = channel === 'WHATSAPP' ? null : accountFor[channel]
                const on = platforms.includes(channel)
                if (channel !== 'WHATSAPP' && !account) {
                  return (
                    <Link
                      key={channel}
                      href="/dashboard/accounts"
                      className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-border p-2 text-center text-xs text-muted-foreground hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      <Icon aria-hidden className="size-6" />
                      <span className="text-sm font-semibold text-foreground">{label(channel)}</span>
                      {t('sheet.connect')}
                    </Link>
                  )
                }
                const disabled = Boolean(account && !account.inPlan)
                return (
                  <button
                    key={channel}
                    type="button"
                    aria-pressed={on}
                    disabled={disabled}
                    onClick={() => toggle(channel)}
                    className={cn(
                      'relative flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl border-2 p-2 text-center transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50',
                      on ? 'border-primary bg-primary-soft' : 'border-border bg-card hover:border-primary/40',
                    )}
                  >
                    {on && (
                      <span aria-hidden className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="size-3.5" />
                      </span>
                    )}
                    <Icon aria-hidden className={cn('size-6', on ? 'text-primary' : 'text-muted-foreground')} />
                    <span className="text-sm font-semibold">{label(channel)}</span>
                    <span className="line-clamp-1 text-xs text-muted-foreground">
                      {disabled ? t('publishing.form.notInPlan') : channel === 'WHATSAPP' ? t('sheet.fromPhone') : account?.name}
                    </span>
                  </button>
                )
              })}
            </div>
            {maxAccounts < 2 && accountFor.FACEBOOK?.inPlan && accountFor.INSTAGRAM?.inPlan && (
              <p className="mt-2 text-xs text-muted-foreground">{t('sheet.oneAccount')}</p>
            )}
          </fieldset>

          {platforms.length > 0 && (
            <div>
              <div role="tablist" aria-label={t('sheet.text')} className="mb-2 flex gap-1 rounded-2xl bg-muted p-1">
                {platforms.map((channel) => (
                  <button
                    key={channel}
                    type="button"
                    role="tab"
                    id={`${tabsId}-${channel}`}
                    aria-selected={activeTab === channel}
                    aria-controls={`${tabsId}-${channel}-panel`}
                    onClick={() => setTab(channel)}
                    className={cn(
                      'min-h-11 flex-1 rounded-xl px-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-ring',
                      activeTab === channel ? 'bg-card shadow-card' : 'text-muted-foreground',
                    )}
                  >
                    {label(channel)}
                  </button>
                ))}
              </div>
              {activeTab && (
                <div role="tabpanel" id={`${tabsId}-${activeTab}-panel`} aria-labelledby={`${tabsId}-${activeTab}`}>
                  <Textarea
                    rows={7}
                    aria-label={t('sheet.textFor', { channel: label(activeTab) })}
                    value={captions[activeTab]}
                    maxLength={CHANNEL_RULES[activeTab].maxCaption + 500}
                    onChange={(e) => setCaptions((c) => ({ ...c, [activeTab]: e.target.value }))}
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t('sheet.adapted')} · {captions[activeTab].length}/{CHANNEL_RULES[activeTab].maxCaption}
                  </p>
                </div>
              )}
            </div>
          )}

          {chosen.length > 0 && (
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">{t('sheet.when')}</legend>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t('sheet.when')}>
                {whenOptions.map(({ value, icon: Icon, label: key }) => {
                  const unavailable = value === 'slot' && !props.nextSlot
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={when === value}
                      disabled={unavailable}
                      onClick={() => setWhen(value)}
                      className={cn(
                        'flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border-2 p-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50',
                        when === value ? 'border-primary bg-primary-soft text-primary' : 'border-border',
                      )}
                    >
                      <Icon aria-hidden className="size-5" />
                      {t(key)}
                    </button>
                  )
                })}
              </div>
              {when === 'pick' && (
                <label className="mt-3 flex flex-col gap-1 text-sm font-medium">
                  {t('publishing.form.dateTime')}
                  <Input type="datetime-local" value={picked} onChange={(e) => setPicked(e.target.value)} />
                </label>
              )}
              {when === 'slot' && slotLabel && <p className="mt-3 rounded-xl bg-primary-soft p-3 text-sm font-semibold">{t('sheet.slotAt', { when: slotLabel })}</p>}
              {!props.nextSlot && (
                <p className="mt-2 text-xs text-muted-foreground">
                  {t('sheet.noSlot')}{' '}
                  <Link href="/dashboard/calendar" className="font-medium text-primary underline underline-offset-4">
                    {t('sheet.setSlots')}
                  </Link>
                </p>
              )}
            </fieldset>
          )}

          {whatsapp && <p className="rounded-xl bg-success-soft p-3 text-sm">{t('sheet.whatsappNote')}</p>}

          {chosen.length > 0 && (
            <div className="flex flex-col gap-3">
              {props.credits && (
                <p className={cn('text-sm', noCredits ? 'font-semibold text-destructive' : 'text-muted-foreground')}>
                  {noCredits ? t('publishing.form.noCredits') : t('publishing.form.credits', { n: props.credits.remaining, limit: props.credits.limit })}
                </p>
              )}
              {alreadyPublished && (
                <label className="flex min-h-11 items-start gap-3 rounded-xl bg-accent-soft p-3 text-sm">
                  <Checkbox className="mt-0.5" checked={allowRepeat} onChange={(e) => setAllowRepeat(e.target.checked)} />
                  <span>
                    {t('publishing.form.alreadyPublished')} {t('publishing.form.allowRepeat')}
                  </span>
                </label>
              )}
              <label className="flex min-h-11 items-start gap-3 text-sm">
                <Checkbox className="mt-0.5" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} />
                <span>{t('publishing.form.confirm', { account: chosen.map((a) => `${label(a.channel as SheetChannel)} (${a.name})`).join(', ') })}</span>
              </label>
              {(shownIssues.length > 0 || serverIssues.length > 0 || error) && (
                <div role="alert" className="rounded-xl bg-destructive-soft p-3 text-sm text-destructive">
                  {error && <p className="font-semibold">{t(error)}</p>}
                  {(shownIssues.length > 0 || serverIssues.length > 0) && (
                    <ul className="mt-1 list-inside list-disc">
                      {shownIssues.map((issue) => (
                        <li key={issue.key}>{t(issue.key, issue.values)}</li>
                      ))}
                      {serverIssues.map((encoded) => {
                        const decoded = decodeMessage(encoded)
                        return <li key={encoded}>{t(decoded.key, decoded.values)}</li>
                      })}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </Sheet>
    </>
  )
}

