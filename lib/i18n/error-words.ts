import type { Messages } from './messages/en'

/**
 * English words for the error page when it is shown outside the app's language provider (the root error
 * boundaries). Kept here so browser code never loads the whole dictionary (stage 13: app speed);
 * `tests/unit/competitor-stage-13.test.ts` checks they match `en`.
 */
export const ERROR_WORDS_EN = {
  'errors.pageTitle': 'Something went wrong',
  'errors.pageBody': 'This page could not be loaded. Your data is safe.',
  'errors.reference': 'Reference: {code}',
  'errors.offline': 'No internet right now. Check that the net is on, then try again.',
  'common.tryAgain': 'Try again',
} as const satisfies Partial<Messages>
