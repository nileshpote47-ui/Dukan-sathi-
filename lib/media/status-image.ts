/*
 * WhatsApp Status picture (competitor feature list, stage 1: "one tap to WhatsApp Status"). Pure layout maths,
 * shared by the browser drawing code and the unit tests. A status is a tall phone screen (9:16): the owner's own
 * picture is shown whole in the middle (never cropped, so the text and price on a poster stay readable), and the
 * space above and below is filled with a blurred, darker copy of the same picture. Nothing is added or invented.
 */

/** WhatsApp shows status pictures full screen; 1080 × 1920 is a common phone screen (9:16). */
export const STATUS_WIDTH = 1080
export const STATUS_HEIGHT = 1920
/** Space kept free at the top and bottom of the status for WhatsApp's own name bar and reply box. */
export const STATUS_SAFE_TOP = 180
export const STATUS_SAFE_BOTTOM = 220
/** WhatsApp plays at most 90 seconds of a video status; longer reels are cut into parts by WhatsApp itself. */
export const STATUS_VIDEO_MAX_SECONDS = 90

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

/** Scale (width, height) to fill the box completely (parts outside are cut off), centred. */
export function coverRect(width: number, height: number, box: { width: number; height: number }): Rect {
  if (width <= 0 || height <= 0) return { x: 0, y: 0, width: box.width, height: box.height }
  const scale = Math.max(box.width / width, box.height / height)
  const w = Math.round(width * scale)
  const h = Math.round(height * scale)
  return { x: Math.round((box.width - w) / 2), y: Math.round((box.height - h) / 2), width: w, height: h }
}

/** Scale (width, height) to fit wholly inside the area (nothing cut off), centred in it. */
export function containRect(width: number, height: number, area: Rect): Rect {
  if (width <= 0 || height <= 0) return { ...area }
  const scale = Math.min(area.width / width, area.height / height)
  const w = Math.round(width * scale)
  const h = Math.round(height * scale)
  return { x: area.x + Math.round((area.width - w) / 2), y: area.y + Math.round((area.height - h) / 2), width: w, height: h }
}

export interface StatusLayout {
  /** The blurred background copy (fills the whole status). */
  background: Rect
  /** The owner's picture, whole and sharp. */
  picture: Rect
}

/**
 * Where to draw a picture of (width × height) on the status. A picture that is already tall like a phone screen
 * (9:16 or taller) fills the status; anything wider is shown whole between WhatsApp's top and bottom bars.
 */
export function statusLayout(width: number, height: number): StatusLayout {
  const box = { width: STATUS_WIDTH, height: STATUS_HEIGHT }
  const background = coverRect(width, height, box)
  const tall = height > 0 && width / height <= STATUS_WIDTH / STATUS_HEIGHT + 0.01
  const area: Rect = tall
    ? { x: 0, y: 0, width: STATUS_WIDTH, height: STATUS_HEIGHT }
    : { x: 0, y: STATUS_SAFE_TOP, width: STATUS_WIDTH, height: STATUS_HEIGHT - STATUS_SAFE_TOP - STATUS_SAFE_BOTTOM }
  return { background, picture: tall ? coverRect(width, height, box) : containRect(width, height, area) }
}

/** A short, safe file name for the shared picture (letters, digits and dashes; Devanagari kept). */
export function statusFileName(title: string, extension: 'jpg' | 'mp4'): string {
  const base = title
    .normalize('NFC')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return `${base || 'status'}-status.${extension}`
}
