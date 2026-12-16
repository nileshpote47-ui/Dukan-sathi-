import 'server-only'
import { CROP_KINDS, type CropKind } from '@/lib/config/crops'
import { LANGUAGE_CODES } from '@/lib/config/languages'
import { tidyCropName } from '@/lib/customers/customer-file'
import { getTranslator, type MessageKey } from '@/lib/i18n'

/**
 * The app's crop words in every language (`crops.kind.*`), tidied for matching, so a customer file written in Marathi,
 * Hindi or English is read the same way (competitor features stage 31). Made on the server and passed to the file
 * reader, because the browser loads only the owner's own language.
 */
export function cropNamesForFile(): Record<string, CropKind> {
  const names: Record<string, CropKind> = {}
  for (const code of LANGUAGE_CODES) {
    const t = getTranslator(code)
    for (const kind of CROP_KINDS) {
      const name = tidyCropName(t(`crops.kind.${kind}` as MessageKey))
      if (name && !(name in names)) names[name] = kind
    }
  }
  return names
}
