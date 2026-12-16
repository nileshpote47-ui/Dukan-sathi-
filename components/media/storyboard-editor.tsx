'use client'

import { ArrowDown, ArrowUp, ChevronDown, Clapperboard, Image as ImageIcon, Minus, Plus, RefreshCw, Save, Timer, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState, type ReactNode } from 'react'
import { generateStoryboard, saveStoryboard } from '@/app/dashboard/content/[id]/storyboard/actions'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { FoldCard } from '@/components/ui/fold-card'
import { FormField } from '@/components/ui/form-field'
import { Input, Select, Textarea } from '@/components/ui/input'
import { ActionError } from '@/components/billing/action-error'
import { useToast } from '@/components/ui/toast'
import { REEL_ASPECT_RATIO, REEL_DURATION, REEL_SCENES, SCENE_DURATION, SCENE_TRANSITIONS, SCENE_TYPES } from '@/lib/config/media'
import { fitDurations, sceneSecondsFor, sumDurations, type Storyboard, type StoryboardScene } from '@/lib/media/storyboard'
import type { MessageKey } from '@/lib/i18n'
import { useI18n } from '@/lib/i18n/provider'
import { cn } from '@/lib/utils/cn'
import { MakeSteps } from './make-steps'
import { PicturePicker, type Picture } from './picture-picker'
import type { StockOptions } from './stock-photo-search'
import type { PartClip } from '@/lib/media/reel-timeline'
import { ReelPreview } from './reel-preview'

interface StoryboardEditorProps {
  contentId: string
  initial: Storyboard | null
  hasCopy: boolean
  editable: boolean
  /** The reel already has a made video (then the scene preview is folded until the scenes change). */
  hasVideo?: boolean
  businessName: string
  pictures: Picture[]
  aiAvailable: boolean
  /** Signed URL of the saved voiceover; plays with the preview. */
  voiceoverUrl?: string | null
  stock?: StockOptions
  /** The shop's own photos, shown behind scenes without a picture. */
  shopPhotoIds?: string[]
  /** The reel's ready AI video parts (Premium): each plays behind its scenes without a picture in the preview. */
  partClips?: (PartClip & { url: string })[]
  /** "व्हिडिओ बनवा" (the reel video panel): the main action once the scenes on screen are saved. */
  videoPanel?: ReactNode
}

const newScene = (): StoryboardScene => ({
  id: crypto.randomUUID(),
  scene_type: 'IMAGE',
  duration_seconds: sceneSecondsFor(''),
  on_screen_text: '',
  voiceover_text: '',
  visual_prompt: '',
  transition: 'fade',
  asset_id: null,
})

/**
 * Reel storyboard: generate scenes from the saved reel script, edit texts and durations,
 * reorder, assign pictures, preview, save. Nothing is saved or generated automatically.
 * Scenes show as short rows (tap one to edit it), so a saved storyboard needs little scrolling.
 * A scene's time follows the length of its text until the owner sets it with − / +.
 */
export function StoryboardEditor({
  contentId,
  initial,
  hasCopy,
  editable,
  hasVideo = false,
  businessName,
  pictures: initialPictures,
  aiAvailable,
  voiceoverUrl,
  stock,
  shopPhotoIds = [],
  partClips = [],
  videoPanel,
}: StoryboardEditorProps) {
  const { t } = useI18n()
  const toast = useToast()
  const router = useRouter()
  const busyRef = useRef(false)
  const [storyboard, setStoryboard] = useState<Storyboard | null>(initial)
  const [pictures, setPictures] = useState(initialPictures)
  const [dirty, setDirty] = useState(false)
  // Saved at least once (on the server, or here): until then, and whenever there are changes, "सीन जतन करा" is the
  // one main button; after that it is "व्हिडिओ बनवा".
  const [saved, setSaved] = useState(Boolean(initial))
  const [busy, setBusy] = useState<'generate' | 'save' | null>(null)
  const [error, setError] = useState<MessageKey | null>(null)
  const [confirmRebuild, setConfirmRebuild] = useState(false)
  // Scenes opened for editing (all closed after generating or saving), and scenes whose time the owner set by hand.
  const [open, setOpen] = useState<Set<string>>(() => new Set())
  const [manual, setManual] = useState<Set<string>>(() => new Set())

  const urls = {
    ...Object.fromEntries(pictures.filter((p) => p.url).map((p) => [p.id, p.url!])),
    ...Object.fromEntries(partClips.map((p) => [p.clipId, p.url])),
  }
  const videoIds = pictures.filter((p) => p.video).map((p) => p.id)
  const scenes = storyboard?.scenes ?? []
  const total = sumDurations(scenes)
  const totalOk = total >= REEL_DURATION.min && total <= REEL_DURATION.max

  async function run(kind: 'generate' | 'save', task: () => Promise<void>) {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(kind)
    setError(null)
    try {
      await task()
    } finally {
      busyRef.current = false
      setBusy(null)
    }
  }

  const onGenerate = () =>
    run('generate', async () => {
      setConfirmRebuild(false)
      const result = await generateStoryboard(contentId)
      if (!result.ok || !result.data) {
        setError(result.ok ? 'errors.saveFailed' : result.error)
        return
      }
      setStoryboard(result.data.storyboard)
      setOpen(new Set())
      setManual(new Set())
      setDirty(true)
    })

  const onSave = () =>
    run('save', async () => {
      if (!storyboard) return
      const result = await saveStoryboard({ content_id: contentId, storyboard: { ...storyboard, total_duration: total } })
      if (!result.ok) {
        setError(result.error)
        return
      }
      setDirty(false)
      setSaved(true)
      setOpen(new Set())
      toast.success(t('reel.saved'))
      // The video, voice and AI video parts below are made from the saved scenes: show them the new ones.
      router.refresh()
    })

  function updateScenes(update: (scenes: StoryboardScene[]) => StoryboardScene[]) {
    setStoryboard((prev) => (prev ? { ...prev, scenes: update(prev.scenes) } : prev))
    setDirty(true)
  }
  const updateScene = (id: string, patch: Partial<StoryboardScene>) => updateScenes((list) => list.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  // The time follows the text (unless set by hand), without taking the reel below its minimum length.
  const setText = (scene: StoryboardScene, text: string) => {
    if (manual.has(scene.id)) return updateScene(scene.id, { on_screen_text: text })
    const others = total - scene.duration_seconds
    const seconds = Math.min(SCENE_DURATION.max, REEL_DURATION.max - others, Math.max(sceneSecondsFor(text), REEL_DURATION.min - others))
    updateScene(scene.id, {
      on_screen_text: text,
      duration_seconds: Math.max(SCENE_DURATION.min, seconds),
    })
  }
  const setSeconds = (scene: StoryboardScene, seconds: number) => {
    setManual((prev) => new Set(prev).add(scene.id))
    updateScene(scene.id, { duration_seconds: seconds })
  }
  const fitAllToText = () => {
    setManual(new Set())
    updateScenes((list) =>
      fitDurations(
        list.map((s) => ({
          ...s,
          duration_seconds: sceneSecondsFor(s.on_screen_text),
        })),
      ),
    )
    toast.success(t('reel.timesFitted'))
  }
  const move = (index: number, by: -1 | 1) =>
    updateScenes((list) => {
      const next = [...list]
      const [scene] = next.splice(index, 1)
      next.splice(index + by, 0, scene)
      return next
    })

  const limits = t('reel.limits', { min: REEL_DURATION.min, max: REEL_DURATION.max, minScenes: REEL_SCENES.min, maxScenes: REEL_SCENES.max })

  // सीन → व्हिडिओ → लोकांना दाखवा: the scenes are a step until saved (and again while changed), then the video.
  const step = !storyboard || dirty || !saved ? 0 : hasVideo ? 2 : 1
  const steps = (
    <MakeSteps
      label={t('make.steps')}
      doneLabel={t('make.done')}
      steps={[t('make.reel.scenes'), t('make.reel.video'), t('make.show')]}
      current={step}
      className="mb-4"
    />
  )

  if (!storyboard) {
    return (
      <>
      {steps}
      <Card className="flex flex-col items-start gap-3">
        <Clapperboard aria-hidden className="size-8 text-primary" />
        <CardTitle className="text-base">{t('reel.emptyTitle')}</CardTitle>
        <p className="text-sm text-muted-foreground">{hasCopy ? t('reel.emptyHint') : t('reel.noCopyHint')}</p>
        <ActionError messageKey={error} />
        {hasCopy && editable ? (
          <Button type="button" onClick={onGenerate} loading={busy === 'generate'}>
            {busy === 'generate' ? t('reel.generating') : t('reel.generate')}
          </Button>
        ) : (
          editable && (
            <Link href={`/dashboard/content/${contentId}/edit`} className={buttonVariants({ variant: 'secondary' })}>
              {t('reel.writeScript')}
            </Link>
          )
        )}
      </Card>
      </>
    )
  }

  const preview = (
    <ReelPreview scenes={scenes} urls={urls} businessName={businessName} audioUrl={voiceoverUrl} videoIds={videoIds} shopPhotoIds={shopPhotoIds} partClips={partClips} />
  )

  return (
    <>
    {steps}
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="lg:order-2">
        <div className="flex flex-col gap-3 lg:sticky lg:top-4">
          {/* Once the video is made, the scene preview folds away (the video plays below); it opens when a scene changes. */}
          {hasVideo ? (
            <FoldCard testId="scene-preview" lazy title={t('reel.preview')} status={t('reel.summary', { scenes: scenes.length, seconds: total })} defaultOpen={dirty}>
              {preview}
            </FoldCard>
          ) : (
            <Card className="p-3">
              <CardTitle className="mb-3 text-base">{t('reel.preview')}</CardTitle>
              {preview}
            </Card>
          )}
          {editable && (dirty || !saved) ? (
            <div className="flex flex-col gap-2">
              <ActionError messageKey={error} />
              <Button
                type="button"
                variant="accent"
                size="xl"
                fullWidth
                className="rounded-2xl"
                onClick={onSave}
                loading={busy === 'save'}
                disabled={!totalOk || busy !== null}
              >
                <Save aria-hidden className="size-5" />
                {busy === 'save' ? t('common.saving') : t('reel.save')}
              </Button>
              <p className={cn('text-center text-xs', totalOk ? 'text-muted-foreground' : 'font-medium text-destructive')}>{totalOk ? t('reel.saveToMake') : limits}</p>
            </div>
          ) : (
            <>
              <ActionError messageKey={error} />
              {videoPanel}
            </>
          )}
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-3 lg:order-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base font-semibold">{t('reel.scenes')}</h2>
            <p className={cn('text-sm', totalOk ? 'text-muted-foreground' : 'font-medium text-destructive')}>{t('reel.summary', { scenes: scenes.length, seconds: total })}</p>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(open.size ? new Set() : new Set(scenes.map((s) => s.id)))}>
            {open.size ? t('reel.closeAll') : t('reel.openAll')}
          </Button>
        </div>
        <ol className="flex min-w-0 flex-col gap-3" aria-label={t('reel.scenes')}>
          {scenes.map((scene, index) => {
            const isOpen = open.has(scene.id)
            const label = t('reel.sceneLabel', { n: index + 1 })
            return (
              <li key={scene.id}>
                <Card className={cn('flex flex-col gap-3', !isOpen && 'p-3 sm:p-4')} aria-label={label}>
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggle(scene.id)}
                      aria-expanded={isOpen}
                      aria-controls={`scene-${scene.id}`}
                      className="flex min-h-11 min-w-0 flex-1 items-start gap-2 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      <ChevronDown aria-hidden className={cn('mt-0.5 size-5 shrink-0 text-muted-foreground transition', isOpen && 'rotate-180')} />
                      <span className="min-w-0">
                        <span className="font-semibold">{label}</span>
                        <span className="text-sm text-muted-foreground">
                          {' · '}
                          {t(`reel.sceneType.${scene.scene_type}` as MessageKey)} · <span className="whitespace-nowrap">{t('reel.seconds', { n: scene.duration_seconds })}</span>
                        </span>
                        {scene.asset_id && <ImageIcon aria-label={t('reel.pictureAssigned')} className="ml-1.5 inline size-4 align-[-2px] text-primary" />}
                        {!isOpen && <span className="mt-1 line-clamp-2 block text-sm break-words">{scene.on_screen_text.trim() || t('reel.noText')}</span>}
                      </span>
                    </button>
                    {editable && (
                      <div className="flex shrink-0 gap-1">
                        <Button type="button" variant="ghost" size="icon" aria-label={t('reel.moveUp')} disabled={index === 0} onClick={() => move(index, -1)}>
                          <ArrowUp aria-hidden className="size-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" aria-label={t('reel.moveDown')} disabled={index === scenes.length - 1} onClick={() => move(index, 1)}>
                          <ArrowDown aria-hidden className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={t('reel.removeScene')}
                          disabled={scenes.length <= REEL_SCENES.min}
                          onClick={() => updateScenes((list) => list.filter((s) => s.id !== scene.id))}
                        >
                          <Trash2 aria-hidden className="size-4" />
                        </Button>
                      </div>
                    )}
                  </div>

                  {isOpen && (
                    <div id={`scene-${scene.id}`} className="flex flex-col gap-3">
                      <fieldset disabled={!editable} className="flex flex-col gap-3">
                        {/* The three things every scene needs: its time, its words on screen and what is said (stage 34). */}
                        <div>
                          <span className="mb-1.5 block text-sm font-medium" id={`dur-${scene.id}`}>
                            {t('reel.field.duration')}
                          </span>
                          <div className="flex items-center gap-2" role="group" aria-labelledby={`dur-${scene.id}`}>
                            <Button
                              type="button"
                              variant="secondary"
                              size="icon"
                              aria-label={t('reel.shorter')}
                              disabled={scene.duration_seconds <= SCENE_DURATION.min}
                              onClick={() => setSeconds(scene, scene.duration_seconds - 1)}
                            >
                              <Minus aria-hidden className="size-4" />
                            </Button>
                            <span className="min-w-12 text-center font-semibold" aria-live="polite">
                              {t('reel.seconds', { n: scene.duration_seconds })}
                            </span>
                            <Button
                              type="button"
                              variant="secondary"
                              size="icon"
                              aria-label={t('reel.longer')}
                              disabled={scene.duration_seconds >= SCENE_DURATION.max}
                              onClick={() => setSeconds(scene, scene.duration_seconds + 1)}
                            >
                              <Plus aria-hidden className="size-4" />
                            </Button>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">{manual.has(scene.id) ? t('reel.timeManual') : t('reel.timeAuto')}</p>
                        </div>
                        <FormField label={t('reel.field.onScreen')}>
                          <Textarea rows={2} maxLength={120} value={scene.on_screen_text} onChange={(e) => setText(scene, e.target.value)} />
                        </FormField>
                        <FormField label={t('reel.field.voiceover')} optional>
                          <Textarea
                            rows={2}
                            maxLength={300}
                            value={scene.voiceover_text}
                            onChange={(e) =>
                              updateScene(scene.id, {
                                voiceover_text: e.target.value,
                              })
                            }
                          />
                        </FormField>
                      </fieldset>

                      <details className="rounded-xl border p-3" open={Boolean(scene.asset_id)}>
                        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">{scene.asset_id ? t('reel.pictureAssigned') : t('reel.assignPicture')}</summary>
                        <div className="mt-3">
                          {editable ? (
                            <PicturePicker
                              contentId={contentId}
                              pictures={pictures}
                              selectedId={scene.asset_id}
                              onSelect={(p) =>
                                updateScene(scene.id, {
                                  asset_id: p?.id ?? null,
                                })
                              }
                              onAdded={(p) => setPictures((prev) => [p, ...prev])}
                              aiAvailable={aiAvailable}
                              generate={{
                                purpose: 'scene',
                                aspect_ratio: REEL_ASPECT_RATIO,
                                visual: scene.visual_prompt || scene.on_screen_text,
                              }}
                              disabled={busy !== null}
                              stock={stock}
                            />
                          ) : null}
                        </div>
                      </details>
                      <fieldset disabled={!editable}>
                        {/* Kind of scene, what the AI picture shows and the change to the next scene: rarely changed, folded. */}
                        <details className="group/scene rounded-xl border p-3">
                          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
                            {t('reel.sceneMore')}
                            <ChevronDown aria-hidden className="size-4 transition group-open/scene:rotate-180" />
                          </summary>
                          <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            <FormField label={t('reel.field.type')}>
                              <Select
                                value={scene.scene_type}
                                onChange={(e) =>
                                  updateScene(scene.id, {
                                    scene_type: e.target.value as StoryboardScene['scene_type'],
                                  })
                                }
                              >
                                {SCENE_TYPES.map((type) => (
                                  <option key={type} value={type}>
                                    {t(`reel.sceneType.${type}` as MessageKey)}
                                  </option>
                                ))}
                              </Select>
                            </FormField>
                            <FormField label={t('reel.field.transition')}>
                              <Select
                                value={scene.transition}
                                onChange={(e) =>
                                  updateScene(scene.id, {
                                    transition: e.target.value as StoryboardScene['transition'],
                                  })
                                }
                              >
                                {SCENE_TRANSITIONS.map((tr) => (
                                  <option key={tr} value={tr}>
                                    {t(`reel.transition.${tr}` as MessageKey)}
                                  </option>
                                ))}
                              </Select>
                            </FormField>
                            <FormField label={t('reel.field.visual')} optional hint={t('reel.field.visualHint')} className="sm:col-span-2">
                              <Input
                                maxLength={200}
                                value={scene.visual_prompt}
                                onChange={(e) =>
                                  updateScene(scene.id, {
                                    visual_prompt: e.target.value,
                                  })
                                }
                              />
                            </FormField>
                          </div>
                        </details>
                      </fieldset>
                    </div>
                  )}
                </Card>
              </li>
            )
          })}
          {editable && (
            <li>
              <Button
                type="button"
                variant="secondary"
                fullWidth
                disabled={scenes.length >= REEL_SCENES.max}
                onClick={() => {
                  const scene = newScene()
                  updateScenes((list) => [...list, scene])
                  setOpen((prev) => new Set(prev).add(scene.id))
                }}
              >
                <Plus aria-hidden className="size-4" />
                {t('reel.addScene')}
              </Button>
            </li>
          )}
        </ol>
        {scenes.some((s) => !s.asset_id) &&
          (partClips.length ? (
            <p className="text-xs text-muted-foreground">{t('reel.aiVideoUsed')}</p>
          ) : shopPhotoIds.length ? (
            <p className="text-xs text-muted-foreground">{t('reel.shopPhotosUsed', { n: shopPhotoIds.length })}</p>
          ) : (
            <p className="text-xs text-muted-foreground">
              {t('reel.shopPhotosNone')}{' '}
              <Link href="/dashboard/media" className="font-medium text-primary underline underline-offset-4">
                {t('reel.shopPhotosAdd')}
              </Link>
            </p>
          ))}
        {editable && (
          <details className="group/more rounded-2xl border border-border bg-card">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 rounded-2xl px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
              {t('common.moreOptions')}
              <ChevronDown aria-hidden className="size-4 transition group-open/more:rotate-180" />
            </summary>
            <div className="flex flex-col gap-2 border-t border-border p-3">
              <p className="text-xs text-muted-foreground">{limits}</p>
              <Button type="button" variant="secondary" fullWidth onClick={fitAllToText} disabled={busy !== null}>
                <Timer aria-hidden className="size-4" />
                {t('reel.fitTimes')}
              </Button>
              <Button type="button" variant="secondary" fullWidth onClick={() => (dirty || initial ? setConfirmRebuild(true) : onGenerate())} disabled={!hasCopy || busy !== null}>
                <RefreshCw aria-hidden className="size-4" />
                {t('reel.rebuild')}
              </Button>
            </div>
          </details>
        )}
      </div>

      <Dialog open={confirmRebuild} onClose={() => setConfirmRebuild(false)} title={t('reel.rebuildTitle')} description={t('reel.rebuildWarning')} closeLabel={t('common.close')}>
        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={() => setConfirmRebuild(false)}>
            {t('common.cancel')}
          </Button>
          <Button type="button" onClick={onGenerate} loading={busy === 'generate'}>
            {t('reel.rebuild')}
          </Button>
        </div>
      </Dialog>
    </div>
    </>
  )
}
