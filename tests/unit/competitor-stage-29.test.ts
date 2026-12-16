import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  CROP_KINDS,
  CROP_REMINDER_LATE_DAYS,
  CROP_SOWN_EARLIEST,
  CROP_STEP_TEXT_MAX,
  CROP_UPCOMING_DAYS,
  CROPS_PER_CUSTOMER_MAX,
  CROP_STEPS_PER_CROP_MAX,
  isCropKind,
} from '@/lib/config/crops'
import { RATE_LIMITS } from '@/lib/config/rate-limits'
import {
  addDays,
  cleanStepLine,
  cropReminderMessage,
  type CropStep,
  type CustomerCrop,
  daysSinceSowing,
  dueReminders,
  isFarmShop,
  isValidSowingDay,
  isValidStepLine,
  reminderKey,
  upcomingReminders,
} from '@/lib/customers/crops'
import { offerText } from '@/lib/customers/offer'
import { LOG_OUT_PREFIXES } from '@/lib/drafts/store'
import { getTranslator } from '@/lib/i18n'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'
import { INTAKE_KEYS } from '@/lib/synqora/intake'
import { cropAddSchema, cropStepSchema, cropStepUpdateSchema } from '@/lib/validation/crops'

/*
 * Competitor features, stage 29 (owner's choice "शेतकरी यादी + पीक reminder", 2026-12-16; report features 26 and 27):
 * the owner notes which crop a customer grows and the day it was sown; the shop's own plan says after how many days
 * which line of the owner's goes to the farmer; due reminders are sent one at a time from the owner's WhatsApp. The
 * app gives no farming advice, sends nothing itself, uses no AI and no credits.
 */

const TODAY = '2026-12-16'
const ID = '5b0c2a9e-3a55-4c1e-9f0a-8f8c0b1d2e3f'
const LANGS = { en, mr, hi } as const
const read = (path: string) => readFileSync(path, 'utf8')
const migration = read('supabase/migrations/20261216052511_customer_crops.sql')

const crop = (id: string, kind: CustomerCrop['crop'], sownOn: string, contactId = 'c1'): CustomerCrop => ({ id, contactId, crop: kind, sownOn })
const step = (id: string, kind: CropStep['crop'], dayAfter: number, message = 'Line'): CropStep => ({ id, crop: kind, dayAfter, message })

describe('the sowing day', () => {
  it('accepts only real days from 2020 until today', () => {
    expect(isValidSowingDay(TODAY, TODAY)).toBe(true)
    expect(isValidSowingDay(CROP_SOWN_EARLIEST, TODAY)).toBe(true)
    expect(isValidSowingDay('2019-12-31', TODAY)).toBe(false)
    expect(isValidSowingDay('2026-12-17', TODAY)).toBe(false)
    expect(isValidSowingDay('2026-02-29', TODAY)).toBe(false)
    expect(isValidSowingDay('16-12-2026', TODAY)).toBe(false)
  })

  it('counts calendar days since sowing; a day after today counts as nothing', () => {
    expect(daysSinceSowing(TODAY, TODAY)).toBe(0)
    expect(daysSinceSowing('2026-11-01', TODAY)).toBe(45)
    expect(daysSinceSowing('2024-02-28', '2024-03-01')).toBe(2)
    expect(daysSinceSowing('2026-12-17', TODAY)).toBeNull()
    expect(addDays('2026-11-01', 45)).toBe(TODAY)
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29')
  })
})

describe('the shop’s reminder plan', () => {
  it('keeps the owner’s words on one line, tidied as they are saved', () => {
    expect(cleanStepLine('  Stock   has\narrived.  ')).toBe('Stock has arrived.')
    expect(cleanStepLine('x'.repeat(250))).toHaveLength(CROP_STEP_TEXT_MAX)
    expect(isValidStepLine('ok')).toBe(false)
    expect(isValidStepLine('Come to the shop')).toBe(true)
  })

  it('validates a reminder like the database: a crop from the list, day 1–365, one line of 3–200 letters', () => {
    const ok = cropStepSchema.safeParse({ crop: 'cotton', dayAfter: '45', message: '  Second\ndose time  ' })
    expect(ok.success && ok.data).toEqual({ crop: 'cotton', dayAfter: 45, message: 'Second dose time' })
    expect(cropStepSchema.safeParse({ crop: 'coffee', dayAfter: 10, message: 'Line' }).success).toBe(false)
    expect(cropStepSchema.safeParse({ crop: 'cotton', dayAfter: 0, message: 'Line' }).success).toBe(false)
    expect(cropStepSchema.safeParse({ crop: 'cotton', dayAfter: 366, message: 'Line' }).success).toBe(false)
    expect(cropStepSchema.safeParse({ crop: 'cotton', dayAfter: 4.5, message: 'Line' }).success).toBe(false)
    expect(cropStepSchema.safeParse({ crop: 'cotton', dayAfter: 10, message: 'ab' }).success).toBe(false)
    expect(cropStepUpdateSchema.safeParse({ id: ID, dayAfter: '30', message: 'Line' }).success).toBe(true)
    expect(cropStepUpdateSchema.safeParse({ id: 'x', dayAfter: '30', message: 'Line' }).success).toBe(false)
  })

  it('validates a crop: the owner’s customer, a crop from the list, a day from 2020 until today', () => {
    const today = new Date().toISOString().slice(0, 10)
    expect(cropAddSchema.safeParse({ contactId: ID, crop: 'soybean', sownOn: '2026-06-20' }).success).toBe(true)
    expect(cropAddSchema.safeParse({ contactId: ID, crop: 'soybean', sownOn: '2999-01-01' }).success).toBe(false)
    expect(cropAddSchema.safeParse({ contactId: ID, crop: 'soybean', sownOn: '2019-06-20' }).success).toBe(false)
    expect(cropAddSchema.safeParse({ contactId: ID, crop: 'tea', sownOn: '2026-06-20' }).success).toBe(false)
    expect(cropAddSchema.safeParse({ contactId: '', crop: 'soybean', sownOn: today }).success).toBe(false)
  })
})

describe('due and upcoming reminders', () => {
  const crops = [crop('k1', 'cotton', '2026-11-01'), crop('k2', 'soybean', '2026-12-10', 'c2'), crop('k3', 'cotton', '2026-12-14', 'c3')]
  const steps = [step('s1', 'cotton', 45), step('s2', 'cotton', 43), step('s3', 'cotton', 41), step('s4', 'soybean', 7), step('s5', 'cotton', 5), step('s6', 'wheat', 1)]

  it('are due on the day and up to 3 days late, oldest first, never for another crop', () => {
    expect(CROP_REMINDER_LATE_DAYS).toBe(3)
    const due = dueReminders(crops, steps, TODAY)
    // Cotton sown 1 Nov: day 45 = today, day 43 = 14 Dec (2 late); day 41 = 12 Dec (4 late) is gone.
    expect(due.map((r) => [r.crop.id, r.step.id, r.date])).toEqual([
      ['k1', 's2', '2026-12-14'],
      ['k1', 's1', '2026-12-16'],
    ])
    expect(due[0].daysToday).toBe(45)
    expect(due[0].key).toBe(reminderKey('k1', 's2', '2026-12-14'))
  })

  it('shows the next 7 days, soonest first, read only', () => {
    expect(CROP_UPCOMING_DAYS).toBe(7)
    const upcoming = upcomingReminders(crops, steps, TODAY)
    expect(upcoming.map((r) => [r.crop.id, r.step.id, r.date])).toEqual([
      ['k2', 's4', '2026-12-17'],
      ['k3', 's5', '2026-12-19'],
    ])
    expect(upcomingReminders(crops, [], TODAY)).toEqual([])
  })
})

describe('the reminder message', () => {
  const t = getTranslator('mr')

  it('puts the owner’s own line word for word in the approved frame, with the stop line', () => {
    const body = cropReminderMessage(t, { name: 'रमेश', crop: 'cotton', days: 45, line: ' खताचा  दुसरा डोस. ', shop: 'साई कृषी' })
    expect(body).toBe('नमस्कार रमेश! तुमच्या कापूस पिकाच्या लागवडीला आज 45 दिवस झाले. खताचा दुसरा डोस. — साई कृषी')
    const text = offerText(body, t('customers.send.optOutLine'))
    expect(text.endsWith(t('customers.send.optOutLine'))).toBe(true)
  })

  it('greets without a name (or a number), and never names an "other" crop', () => {
    expect(cropReminderMessage(t, { name: '+91 98765 43210', crop: 'onion', days: 3, line: 'Line', shop: 'S' })).toBe('नमस्कार! तुमच्या कांदा पिकाच्या लागवडीला आज 3 दिवस झाले. Line — S')
    expect(cropReminderMessage(t, { name: null, crop: 'other', days: 3, line: 'Line', shop: 'S' })).not.toContain(mr['crops.kind.other'])
    for (const lang of ['en', 'mr', 'hi'] as const) {
      const message = cropReminderMessage(getTranslator(lang), { name: 'A', crop: 'tur', days: 30, line: 'OWNER LINE', shop: 'SHOP' })
      expect(message, lang).toContain('OWNER LINE')
      expect(message, lang).toContain('30')
      expect(message, lang).toContain('SHOP')
      expect(message, lang).toContain(LANGS[lang]['crops.kind.tur'])
    }
  })

  it('carries no farming advice of its own: the plan starts empty and only the owner writes lines', () => {
    // No ready-made reminder lines anywhere: the frame words never hold advice, and the plan has no seed rows.
    for (const lang of ['en', 'mr', 'hi'] as const) {
      for (const key of ['crops.message.named', 'crops.message.plain', 'crops.message.other', 'crops.message.otherNamed'] as const) {
        const words = (LANGS[lang] as Record<string, string>)[key] ?? ''
        expect(words, `${lang} ${key}`).toMatch(/\{line\}/)
        expect(words.replace(/\{\w+\}/g, '')).not.toMatch(/spray|fertili|dose|फवारणी|खत|डोस|छिड़काव|खाद/i)
      }
    }
    expect(migration).not.toMatch(/insert into public\.crop_reminder_steps/)
  })
})

describe('the database and the server', () => {
  it('mirrors the config: the crop list, 2020, 5 crops per customer, 12 reminders per crop', () => {
    expect(CROP_KINDS).toHaveLength(25)
    expect(isCropKind('cotton')).toBe(true)
    expect(isCropKind('coffee')).toBe(false)
    expect(migration).toContain(`check (sown_on >= date '${CROP_SOWN_EARLIEST}')`)
    expect(migration).toContain(`> ${CROPS_PER_CUSTOMER_MAX}`)
    expect(migration).toContain(`> ${CROP_STEPS_PER_CROP_MAX}`)
    expect(migration).toContain("(now() at time zone 'Asia/Kolkata')::date")
    // Only a crop and a day: no area, field, yield or money.
    expect(migration).not.toMatch(/\b(area|acre|yield|amount|price|rupee)\b\s+(numeric|integer|text|smallint)/i)
    // Both tables: the owner's only, no update on a noted crop.
    expect(migration).toContain('grant select, insert, delete on public.customer_crops to authenticated')
    expect(migration).toContain('alter table public.customer_crops enable row level security')
    expect(migration).toContain('alter table public.crop_reminder_steps enable row level security')
    expect(migration).toMatch(/foreign key \(contact_id, owner_id\) references public\.whatsapp_contacts \(id, owner_id\) on delete cascade/)
  })

  it('writes only through Server Actions that check the session, validate and rate-limit', () => {
    const actions = read('app/dashboard/customers/crops/actions.ts')
    expect(actions.match(/await requireOnboardedBusiness\(\)/g)).toHaveLength(5)
    expect(actions.match(/allowRequest\('customer_crop'\)/g)).toHaveLength(2)
    expect(actions.match(/allowRequest\('crop_plan'\)/g)).toHaveLength(3)
    expect(actions).not.toMatch(/owner_id|ownerId/)
    expect(RATE_LIMITS.customer_crop).toEqual({ limit: 120, windowSeconds: 600 })
    expect(RATE_LIMITS.crop_plan).toEqual({ limit: 60, windowSeconds: 600 })
    const service = read('lib/services/crops.ts')
    expect(service).toContain("owner_id: ctx.user.id")
    expect(service.match(/\.eq\('owner_id', ctx\.user\.id\)/g)?.length).toBeGreaterThanOrEqual(4)
  })

  it('sends only to customers who still want messages, from the owner’s own WhatsApp, with the stop line', () => {
    const page = read('app/dashboard/customers/crops/page.tsx')
    expect(page).toContain('!contact.opted_out_at')
    expect(page).toContain("offerText(body, optOutLine)")
    expect(read('lib/data/crops.ts')).toContain(".is('opted_out_at', null)")
    expect(read('components/customers/crop-reminders.tsx')).toContain('whatsAppSendLink(item.phone, item.message)')
    expect(LOG_OUT_PREFIXES).toContain('ds-crop-sent')
  })

  it('is shown to farm shops on My customers and on Home (Lite and Pro) when reminders are due', () => {
    expect(isFarmShop('agriculture_agro_input')).toBe(true)
    expect(isFarmShop('nursery')).toBe(true)
    expect(isFarmShop('farm_equipment')).toBe(true)
    expect(isFarmShop('grocery')).toBe(false)
    expect(read('app/dashboard/customers/page.tsx')).toContain('isFarmShop(business.business_category)')
    for (const home of ['app/dashboard/page.tsx', 'components/lite/lite-home.tsx']) expect(read(home), home).toContain('<CropRemindersHomeCard t={t} />')
  })

  it('is never sent to Synqora and is named in the privacy policy', () => {
    expect(INTAKE_KEYS.join(' ')).not.toMatch(/crop|sow/i)
    expect(read('lib/synqora/intake.ts')).not.toMatch(/customer_crops|crop_reminder/)
    expect(read('app/privacy/page.tsx')).toContain('the crops a customer grows and the day each was sown or planted')
  })
})

describe('words', () => {
  it('has every word in English, Marathi and Hindi with the same placeholders', () => {
    const keys = Object.keys(en).filter((k) => k.startsWith('crops.'))
    expect(keys.length).toBeGreaterThanOrEqual(100)
    for (const kind of CROP_KINDS) expect(keys).toContain(`crops.kind.${kind}`)
    for (const key of keys) {
      const want = ((en as Record<string, string>)[key].match(/\{\w+\}/g) ?? []).sort()
      for (const lang of ['mr', 'hi'] as const) {
        const value = (LANGS[lang] as Record<string, string>)[key]
        expect(value, `${lang} ${key}`).toBeTruthy()
        expect((value.match(/\{\w+\}/g) ?? []).sort(), `${lang} ${key}`).toEqual(want)
      }
    }
    expect(mr['crops.title']).toBe('शेतकरी आणि पिकं')
    expect(mr['crops.kind.cotton']).toBe('कापूस')
    // Marathi and Hindi numbers stay Western digits (like "2020").
    for (const key of keys) for (const lang of ['mr', 'hi'] as const) expect((LANGS[lang] as Record<string, string>)[key], key).not.toMatch(/[०-९]/)
  })
})
