import type { FestivalSlug } from '@/lib/config/festivals'
import type { SpecialDaySlug } from '@/lib/config/greetings'

/*
 * "सणांचे पोस्टर" (competitor features stage 25, from the owner's report 2026-12-15, feature 37: "सणाचे पोस्टर एकदाच
 * बनवून सगळ्या दुकानांना, फक्त logo/नाव बदलून"). Every festival and special day of the greeting calendar has ONE
 * drawing (motif), festival colours and a top decoration, made once in code for every shop; only the shop's name,
 * phone/place and logo change. The words are the owner-approved greetings (greet.*). No AI, no stock pictures, no
 * deities or people: lamps, kites, flags, flowers, leaves and the like (lib/ready/festival-art.ts draws them).
 */

/** The three looks of every poster: the festival's colours, a light frame, or the shop's own Brand Kit colours. */
export const POSTER_DESIGNS = ['festive', 'light', 'brand'] as const
export type PosterDesign = (typeof POSTER_DESIGNS)[number]

/** Festivals and special days are listed this many days ahead (a whole year). */
export const FESTIVAL_POSTER_DAYS_AHEAD = 365
/** The page shows this many coming occasions first; "सगळे सण दाखवा" shows the rest. */
export const FESTIVAL_POSTER_FIRST = 6

export const POSTER_MOTIFS = [
  'diwali',
  'diya',
  'kite',
  'tricolour',
  'gudi',
  'rakhi',
  'holi',
  'crescent',
  'xmasTree',
  'fireworks',
  'modak',
  'dandiya',
  'aapta',
  'belpatra',
  'sun',
  'sunrise',
  'fort',
  'coins',
  'book',
  'flowers',
  'shield',
  'gear',
  'tree',
  'lotus',
  'wheat',
  'heart',
  'charkha',
  'balloons',
] as const
export type PosterMotif = (typeof POSTER_MOTIFS)[number]

/** A marigold-and-mango-leaf toran, a string of flags, the tricolour flags, or nothing on top. */
export type PosterDecor = 'toran' | 'bunting' | 'tricolourBunting' | 'none'

export interface PosterPalette {
  /** Background gradient, top then bottom. */
  bg: readonly [string, string]
  /** The big greeting. */
  title: string
  /** The line under it. */
  ink: string
  /** The footer band with the shop's name. */
  band: string
}

export interface PosterArt {
  motif: PosterMotif
  palette: PosterPalette
  decor: PosterDecor
}

const DIWALI: PosterPalette = { bg: ['#4a0d2e', '#1f0614'], title: '#ffd36b', ink: '#fff3dc', band: '#ffb627' }
const SAFFRON: PosterPalette = { bg: ['#a63c06', '#5c1f02'], title: '#ffe8a3', ink: '#fff6e0', band: '#ff9f1c' }
const NATIONAL: PosterPalette = { bg: ['#ffffff', '#fdf0e1'], title: '#0b3d91', ink: '#1f2a44', band: '#138808' }

export const FESTIVAL_POSTER_ART: Record<FestivalSlug, PosterArt> = {
  christmas: { motif: 'xmasTree', palette: { bg: ['#0f5132', '#07301d'], title: '#ffd166', ink: '#f1faee', band: '#c1121f' }, decor: 'bunting' },
  new_year: { motif: 'fireworks', palette: { bg: ['#14213d', '#000814'], title: '#ffd60a', ink: '#f8f9fa', band: '#ffc300' }, decor: 'bunting' },
  makar_sankranti: { motif: 'kite', palette: { bg: ['#0077b6', '#023e8a'], title: '#ffdd00', ink: '#ffffff', band: '#ffb703' }, decor: 'toran' },
  republic_day: { motif: 'tricolour', palette: NATIONAL, decor: 'tricolourBunting' },
  maha_shivratri: { motif: 'belpatra', palette: { bg: ['#1b263b', '#0d1b2a'], title: '#f4d35e', ink: '#e0e1dd', band: '#f4d35e' }, decor: 'none' },
  eid_al_fitr: { motif: 'crescent', palette: { bg: ['#0b6e4f', '#073b2a'], title: '#f9d56e', ink: '#f1faee', band: '#f9d56e' }, decor: 'none' },
  holi: { motif: 'holi', palette: { bg: ['#c9184a', '#5a189a'], title: '#ffffff', ink: '#ffffff', band: '#ffbe0b' }, decor: 'none' },
  gudi_padwa: { motif: 'gudi', palette: SAFFRON, decor: 'toran' },
  ram_navami: { motif: 'sun', palette: { bg: ['#9d0208', '#4a0105'], title: '#ffe8a3', ink: '#fff6e0', band: '#ffba08' }, decor: 'toran' },
  akshaya_tritiya: { motif: 'coins', palette: { bg: ['#6f4518', '#3e2723'], title: '#ffd700', ink: '#fff8e1', band: '#e9c46a' }, decor: 'toran' },
  independence_day: { motif: 'tricolour', palette: NATIONAL, decor: 'tricolourBunting' },
  raksha_bandhan: { motif: 'rakhi', palette: { bg: ['#9d0b6e', '#4a0b8a'], title: '#ffe5ec', ink: '#ffffff', band: '#f72585' }, decor: 'toran' },
  ganesh_chaturthi: { motif: 'modak', palette: { bg: ['#b00020', '#5c0011'], title: '#ffd54f', ink: '#fff8e1', band: '#ffb300' }, decor: 'toran' },
  navratri: { motif: 'dandiya', palette: { bg: ['#7209b7', '#3a0ca3'], title: '#ffd166', ink: '#ffffff', band: '#ef476f' }, decor: 'toran' },
  dussehra: { motif: 'aapta', palette: { bg: ['#9c2c00', '#4e1600'], title: '#ffd166', ink: '#fff3e0', band: '#f4a261' }, decor: 'toran' },
  dhanteras: { motif: 'coins', palette: DIWALI, decor: 'toran' },
  diwali: { motif: 'diwali', palette: DIWALI, decor: 'toran' },
}

export const SPECIAL_DAY_POSTER_ART: Record<SpecialDaySlug, PosterArt> = {
  youth_day: { motif: 'sunrise', palette: { bg: ['#b23a07', '#5c1a03'], title: '#ffe8a3', ink: '#fff6e0', band: '#ff9f1c' }, decor: 'none' },
  shivaji_jayanti: { motif: 'fort', palette: SAFFRON, decor: 'toran' },
  marathi_day: { motif: 'book', palette: { bg: ['#6a040f', '#370617'], title: '#ffd60a', ink: '#fff3e0', band: '#ffba08' }, decor: 'none' },
  womens_day: { motif: 'flowers', palette: { bg: ['#7b2cbf', '#3c096c'], title: '#ffffff', ink: '#ffffff', band: '#ff70a6' }, decor: 'none' },
  consumer_day: { motif: 'shield', palette: { bg: ['#006d77', '#003d44'], title: '#ffffff', ink: '#e0fbfc', band: '#83c5be' }, decor: 'none' },
  ambedkar_jayanti: { motif: 'book', palette: { bg: ['#1d3fa5', '#0b1f5c'], title: '#ffffff', ink: '#e8f0ff', band: '#4895ef' }, decor: 'none' },
  maharashtra_day: { motif: 'sunrise', palette: SAFFRON, decor: 'toran' },
  labour_day: { motif: 'gear', palette: { bg: ['#9b2226', '#5c0f12'], title: '#ffffff', ink: '#fff1e6', band: '#ee9b00' }, decor: 'none' },
  environment_day: { motif: 'tree', palette: { bg: ['#2d6a4f', '#1b4332'], title: '#d8f3dc', ink: '#ffffff', band: '#95d5b2' }, decor: 'none' },
  yoga_day: { motif: 'lotus', palette: { bg: ['#035e7b', '#023047'], title: '#ffffff', ink: '#e0fbfc', band: '#ffb703' }, decor: 'none' },
  krishi_din: { motif: 'wheat', palette: { bg: ['#386641', '#1f3a24'], title: '#f2e8cf', ink: '#ffffff', band: '#a7c957' }, decor: 'none' },
  doctors_day: { motif: 'heart', palette: { bg: ['#0077b6', '#03045e'], title: '#ffffff', ink: '#e0fbfc', band: '#90e0ef' }, decor: 'none' },
  teachers_day: { motif: 'book', palette: { bg: ['#5f0f40', '#2e051f'], title: '#ffd6a5', ink: '#fff3e0', band: '#fb8b24' }, decor: 'none' },
  gandhi_jayanti: { motif: 'charkha', palette: { bg: ['#f3e5c8', '#e4cc9c'], title: '#3e2723', ink: '#3e2723', band: '#5d4037' }, decor: 'none' },
  childrens_day: { motif: 'balloons', palette: { bg: ['#2667d9', '#023e8a'], title: '#ffffff', ink: '#ffffff', band: '#ffbe0b' }, decor: 'bunting' },
  farmers_day: { motif: 'wheat', palette: { bg: ['#4a6b2a', '#25391a'], title: '#f2e8cf', ink: '#ffffff', band: '#e9c46a' }, decor: 'none' },
}
