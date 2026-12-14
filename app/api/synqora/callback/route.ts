import { SYNQORA_CALLBACK_MAX_BYTES, SYNQORA_HEADERS } from '@/lib/config/synqora'
import { log } from '@/lib/observability/log'
import { finishStudy } from '@/lib/services/synqora'
import { verifySignature } from '@/lib/synqora/signature'
import { marketStudySchema, studyCallbackSchema } from '@/lib/validation/synqora'
import { synqoraSecret } from '@/services/synqora/provider'

/*
 * Synqora's answer to a study request (competitor features stage 19; docs/SYNQORA_STUDY_API.md). Public route (no
 * session): only a body signed with the shared secret within 5 minutes is read, and the study is saved only for a
 * request DukaanSathi made that is still waiting (synqora_study_finish, server secret). A study that does not match
 * the agreed shape marks the request failed, so the owner may ask again. Nothing from the body is logged.
 *
 * 204 saved · 400 bad body · 401 bad or old signature · 404 off or unknown request · 409 already answered
 * 413 too large · 422 study unreadable (request marked failed)
 */

const answer = (status: number) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(request: Request) {
  const secret = synqoraSecret()
  if (!secret) return answer(404)

  const declared = Number(request.headers.get('content-length') ?? '0')
  if (declared > SYNQORA_CALLBACK_MAX_BYTES) return answer(413)
  const body = await request.text()
  if (Buffer.byteLength(body) > SYNQORA_CALLBACK_MAX_BYTES) return answer(413)

  const signature = verifySignature(secret, request.headers.get(SYNQORA_HEADERS.timestamp), request.headers.get(SYNQORA_HEADERS.signature), body)
  if (!signature.ok) {
    log.warn('[study] callback signature refused', { reason: signature.reason })
    return answer(401)
  }

  let json: unknown
  try {
    json = JSON.parse(body)
  } catch {
    return answer(400)
  }
  const envelope = studyCallbackSchema.safeParse(json)
  if (!envelope.success) return answer(400)

  let study = null
  let unreadable = false
  if (envelope.data.status === 'ready') {
    const parsed = marketStudySchema.safeParse(envelope.data.study)
    if (parsed.success) study = parsed.data
    else unreadable = true
  }

  const outcome = await finishStudy(envelope.data.requestId, study)
  if (outcome === 'error') return answer(500)
  if (outcome === 'unknown') return answer(404)
  if (outcome === 'not_pending') return answer(409)
  if (unreadable) {
    log.warn('[study] callback study did not match the agreed shape; request marked failed')
    return answer(422)
  }
  return answer(204)
}
