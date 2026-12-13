import { z } from 'zod'
import { isPushEndpoint, PUSH_AUTH, PUSH_ENDPOINT_MAX, PUSH_P256DH } from '@/lib/reminders/push-endpoint'
import { msg } from './fields'

/*
 * Phone notifications (competitor features stage 7): what the browser hands over when the owner turns them on
 * (PushSubscription.toJSON()). The owner is never taken from here; the database adds auth.uid() and checks again.
 */
const endpoint = z.string().max(PUSH_ENDPOINT_MAX).refine(isPushEndpoint, msg('push.error'))

export const pushSubscriptionSchema = z.object({
  endpoint,
  keys: z.object({
    p256dh: z.string().regex(PUSH_P256DH, msg('push.error')),
    auth: z.string().regex(PUSH_AUTH, msg('push.error')),
  }),
})

export const pushEndpointSchema = z.object({ endpoint })

export type PushSubscriptionInput = z.infer<typeof pushSubscriptionSchema>
