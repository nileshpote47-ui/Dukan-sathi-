import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { AI_FIELD_SPECIFIC_KEYS } from '@/components/ai/ai-field-label'
import { BRAND_FONT_FACES, FONT_CHOICE_SCRIPT, FONTS_SEEN_KEY } from '@/lib/fonts'
import { ERROR_WORDS_EN } from '@/lib/i18n/error-words'
import { en } from '@/lib/i18n/messages/en'
import { hi } from '@/lib/i18n/messages/hi'
import { mr } from '@/lib/i18n/messages/mr'

/*
 * Competitor features stage 13: "App चा वेग: स्वस्त Android + कमी net". The phone downloads only the owner's
 * language (one cached file), never all three inside every page; screens that only show an error do not load
 * zod; on a slow connection the first visit uses the phone's own fonts and the brand fonts come quietly later.
 */

const read = (path: string) => readFileSync(path, 'utf8')

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sourceFiles(path)
    return /\.(ts|tsx)$/.test(name) ? [path] : []
  })
}
const clientFiles = ['app', 'components', 'lib']
  .flatMap(sourceFiles)
  .filter((path) => /^\s*['"]use client['"]/.test(read(path)))

/** Import lines that bring in real code (not `import type`). */
const valueImports = (src: string) => src.split('\n').filter((line) => /^import (?!type )/.test(line))

describe('stage 13: words', () => {
  it('Marathi and Hindi have every English word, so the phone needs only its own language', () => {
    for (const [name, dict] of [['mr', mr], ['hi', hi]] as const) {
      const missing = Object.keys(en).filter((key) => !(key in dict))
      expect(missing, name).toEqual([])
    }
  })

  it('browser code never imports a whole dictionary (only types)', () => {
    expect(clientFiles.length).toBeGreaterThan(50)
    for (const path of clientFiles) {
      for (const line of valueImports(read(path))) {
        expect(line, path).not.toMatch(/from '@\/lib\/i18n'$|from '@\/lib\/i18n\/messages\/(en|mr|hi)'$|from '\.\/messages\/(en|mr|hi)'$|from '\.\/index'$/)
      }
    }
  })

  it('the provider loads one language file on demand; the translator has no words of its own', () => {
    const provider = read('lib/i18n/provider.tsx')
    for (const lang of ['en', 'mr', 'hi']) expect(provider).toContain(`import('./messages/${lang}')`)
    expect(provider).toMatch(/use\(loadMessages\(locale\)\)/)
    expect(valueImports(read('lib/i18n/translate.ts'))).toEqual([])
    // Layouts send only the language, never the words.
    for (const path of ['app/dashboard/layout.tsx', 'app/(auth)/layout.tsx', 'app/profile/layout.tsx', 'app/admin/layout.tsx', 'app/onboarding/page.tsx']) {
      expect(read(path), path).toMatch(/<Providers locale=\{locale\}>/)
      expect(read(path), path).not.toMatch(/messages=\{/)
    }
  })

  it('the few words kept outside the dictionary match English', () => {
    for (const [key, value] of Object.entries(ERROR_WORDS_EN)) expect(en[key as keyof typeof en], key).toBe(value)
    const specific = Object.keys(en).filter((key) => /^aiField\.[A-Z_]+\.[a-z_]+$/.test(key))
    expect([...AI_FIELD_SPECIFIC_KEYS].sort()).toEqual(specific.sort())
  })
})

describe('stage 13: smaller screens', () => {
  it('error messages are decoded without zod', () => {
    expect(read('lib/validation/messages.ts')).not.toMatch(/from 'zod'/)
    expect(read('components/ui/form-field.tsx')).toContain("from '@/lib/validation/messages'")
    for (const path of clientFiles) expect(read(path), path).not.toMatch(/import \{ decodeMessage \} from '@\/lib\/validation\/fields'/)
  })
})

describe('stage 13: fonts on slow connections', () => {
  type Run = { effectiveType?: string; saveData?: boolean; seen?: boolean; storageBreaks?: boolean; noConnection?: boolean }
  function choose({ effectiveType = '4g', saveData = false, seen = false, storageBreaks = false, noConnection = false }: Run) {
    const classes = new Set<string>()
    runInNewContext(FONT_CHOICE_SCRIPT, {
      document: { documentElement: { classList: { add: (c: string) => classes.add(c) } } },
      navigator: noConnection ? {} : { connection: { effectiveType, saveData } },
      localStorage: {
        getItem: (key: string) => {
          if (storageBreaks) throw new Error('blocked')
          return key === FONTS_SEEN_KEY && seen ? '1' : null
        },
      },
    })
    return classes.has('brand-fonts')
  }

  it('brand fonts at once on a normal connection, on phones without the network API, and when storage fails', () => {
    expect(choose({ effectiveType: '4g' })).toBe(true)
    expect(choose({ noConnection: true })).toBe(true)
    expect(choose({ effectiveType: '3g', storageBreaks: true })).toBe(true)
  })

  it("the phone's own fonts on the first slow visit (2G, 3G, Data Saver); brand fonts once they were downloaded", () => {
    for (const effectiveType of ['slow-2g', '2g', '3g']) expect(choose({ effectiveType }), effectiveType).toBe(false)
    expect(choose({ effectiveType: '4g', saveData: true })).toBe(false)
    expect(choose({ effectiveType: '3g', seen: true })).toBe(true)
  })

  it('the brand fonts apply only with the class; the script runs before the first paint; fonts warm up when idle', () => {
    const css = read('app/globals.css')
    expect(css).toMatch(/--font-sans: var\(--app-font-sans\)/)
    expect(css).toMatch(/:root\.brand-fonts \{\s*--app-font-sans: "Mukta"/)
    expect(css.match(/:root \{\s*--app-font-sans: ([^;]+);/)?.[1]).not.toContain('Mukta')
    const layout = read('app/layout.tsx')
    expect(layout).toMatch(/<head>\s*<script dangerouslySetInnerHTML=\{\{ __html: FONT_CHOICE_SCRIPT \}\} \/>/)
    expect(layout).toContain('<FontWarmup />')
    expect(layout).toContain('suppressHydrationWarning')
    const warmup = read('components/layout/font-warmup.tsx')
    expect(warmup).toMatch(/requestIdleCallback/)
    expect(warmup).toMatch(/addEventListener\('load'/)
    expect(BRAND_FONT_FACES).toEqual(['400 1em Mukta', '600 1em Mukta', '700 1em "Baloo 2"'])
    // The three font files the layout imports are the three faces warmed up.
    for (const css of ['@fontsource/mukta/400.css', '@fontsource/mukta/600.css', '@fontsource/baloo-2/700.css']) expect(layout).toContain(css)
  })
})
