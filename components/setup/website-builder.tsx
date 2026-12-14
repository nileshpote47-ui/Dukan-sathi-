'use client'

import { Check, Save, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { chipVariants } from '@/components/ui/chip'
import { useToast } from '@/components/ui/toast'
import { SITE_ROOT_DOMAIN, SITE_SLUG_MAX, WEBSITE_TEMPLATES, type WebsiteTemplate } from '@/lib/config/website'
import { useI18n } from '@/lib/i18n/provider'
import type { MessageKey } from '@/lib/i18n'
import { cn } from '@/lib/utils/cn'
import { decodeMessage } from '@/lib/validation/messages'
import { isValidSiteSlug } from '@/lib/validation/setup'
import { checkSlugAction, saveWebsiteDraftAction } from '@/app/dashboard/setup/actions'

const SWATCHES: Record<WebsiteTemplate, [string, string]> = { classic: ['#f7f7f5', '#1f7a4d'], bright: ['#fff8ee', '#f2a516'] }

type SlugCheck = 'idle' | 'checking' | 'free' | 'taken' | 'invalid'

/** Step 1 of the website: its address (name.dukaansathi.co.in) and its look. A draft: nothing is public. */
export function WebsiteBuilder({
  initialSlug,
  savedSlug,
  initialTemplate,
  suggestions,
  slugLocked,
}: {
  initialSlug: string
  /** The address already saved for this shop (always free for them), or null before the first save. */
  savedSlug: string | null
  initialTemplate: WebsiteTemplate
  suggestions: string[]
  slugLocked: boolean
}) {
  const { t } = useI18n()
  const id = useId()
  const toast = useToast()
  const router = useRouter()
  const [slug, setSlug] = useState(initialSlug)
  const [template, setTemplate] = useState<WebsiteTemplate>(initialTemplate)
  // The server's answer for the address typed last (only a hint; saving checks again on the server).
  const [remote, setRemote] = useState<{ slug: string; result: SlugCheck } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const needsServer = !slugLocked && Boolean(slug) && isValidSiteSlug(slug) && slug !== savedSlug
  const check: SlugCheck =
    slugLocked || !slug ? 'idle' : !isValidSiteSlug(slug) ? 'invalid' : slug === savedSlug ? 'free' : remote?.slug === slug ? remote.result : 'checking'

  useEffect(() => {
    if (!needsServer) return
    let alive = true
    const timer = setTimeout(async () => {
      const result = await checkSlugAction(slug)
      if (alive) setRemote({ slug, result: result.ok && result.data ? (result.data.free ? 'free' : 'taken') : 'idle' })
    }, 450)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [slug, needsServer])

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    start(async () => {
      const result = await saveWebsiteDraftAction({ slug, template })
      if (result.ok) {
        toast.success(t('setup.website.saved'))
        router.refresh()
        return
      }
      const field = result.fieldErrors?.slug
      if (field) {
        const { key, values } = decodeMessage(field)
        setError(t(key, values))
      } else setError(t(result.error))
    })
  }

  const checkLine: Record<Exclude<SlugCheck, 'idle'>, { key: MessageKey; ok: boolean | null }> = {
    checking: { key: 'setup.website.checking', ok: null },
    free: { key: 'setup.website.free', ok: true },
    taken: { key: 'setup.website.slugTaken', ok: false },
    invalid: { key: 'setup.website.slugRule', ok: false },
  }
  const line = check === 'idle' ? null : checkLine[check]

  return (
    <form onSubmit={save} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-slug`} className="text-sm font-semibold">
          {t('setup.website.addressLabel')}
        </label>
        <div className="flex min-h-12 items-stretch overflow-hidden rounded-xl border border-input bg-card focus-within:outline-2 focus-within:outline-ring">
          <input
            id={`${id}-slug`}
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, SITE_SLUG_MAX))}
            disabled={slugLocked}
            inputMode="url"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            aria-describedby={`${id}-hint ${id}-check`}
            aria-invalid={check === 'taken' || check === 'invalid' ? true : undefined}
            className="min-w-0 flex-1 bg-transparent px-3 text-base outline-none disabled:opacity-70"
          />
          <span lang="en" className="flex items-center bg-muted px-2 text-sm text-muted-foreground">
            .{SITE_ROOT_DOMAIN}
          </span>
        </div>
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {t(slugLocked ? 'setup.website.slugLocked' : 'setup.website.addressHint')}
        </p>
        <p id={`${id}-check`} aria-live="polite" className="min-h-5 text-sm font-medium">
          {line && (
            <span className={cn('inline-flex items-center gap-1', line.ok === true && 'text-success', line.ok === false && 'text-destructive')}>
              {line.ok === true ? <Check aria-hidden className="size-4" /> : line.ok === false ? <X aria-hidden className="size-4" /> : null}
              {t(line.key)}
            </span>
          )}
        </p>
        {!slugLocked && suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label={t('setup.website.suggestions')}>
            {suggestions.map((s) => (
              <button key={s} type="button" onClick={() => setSlug(s)} className={chipVariants({ selected: s === slug })} aria-pressed={s === slug}>
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-semibold">{t('setup.website.lookLabel')}</legend>
        <div className="grid grid-cols-2 gap-3">
          {WEBSITE_TEMPLATES.map((name) => (
            <label
              key={name}
              className={cn(
                'flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 p-3 transition focus-within:outline-2 focus-within:outline-ring',
                template === name ? 'border-primary bg-primary-soft/60' : 'border-border bg-card hover:border-primary/40',
              )}
            >
              <input type="radio" name={`${id}-template`} value={name} checked={template === name} onChange={() => setTemplate(name)} className="sr-only" />
              <span aria-hidden className="flex overflow-hidden rounded-lg border border-border">
                <span className="h-8 w-10" style={{ background: SWATCHES[name][0] }} />
                <span className="h-8 w-10" style={{ background: SWATCHES[name][1] }} />
              </span>
              <span className="text-base font-semibold">{t(`setup.website.template.${name}` as MessageKey)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="rounded-2xl bg-destructive-soft p-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" fullWidth className="rounded-2xl" loading={pending} disabled={check === 'taken' || check === 'invalid' || !slug}>
        <Save aria-hidden className="size-5" />
        {t('setup.website.save')}
      </Button>
    </form>
  )
}
