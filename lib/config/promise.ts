import type { MessageKey } from '@/lib/i18n'

/** Public path of the "Our promise" page (competitor features stage 27). */
export const PROMISE_PATH = '/promise'

/**
 * "आमची हमी" (competitor features stage 27, owner's report 2026-12-15, feature 33): every section of the promise and
 * its lines, in order. Each line states only how the app already works: keep it in sync with the code and with the
 * Privacy and Cancellation & Refund pages (unit test `competitor-stage-27`).
 */
export const PROMISE_SECTIONS: readonly { title: MessageKey; lines: readonly MessageKey[] }[] = [
  {
    title: 'promise.customersTitle',
    lines: ['promise.customers1', 'promise.customers2', 'promise.customers3', 'promise.customers4', 'promise.customers5'],
  },
  { title: 'promise.moneyTitle', lines: ['promise.money1', 'promise.money2', 'promise.money3'] },
  { title: 'promise.messagesTitle', lines: ['promise.messages1', 'promise.messages2', 'promise.messages3'] },
  { title: 'promise.approvalTitle', lines: ['promise.approval1', 'promise.approval2', 'promise.approval3'] },
  { title: 'promise.leaveTitle', lines: ['promise.leave1', 'promise.leave2', 'promise.leave3'] },
]
