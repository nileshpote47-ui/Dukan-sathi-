/*
 * Brand fonts on slow phones (competitor features stage 13: app speed). See app/globals.css.
 * FONTS_SEEN_KEY remembers (in the phone's own storage, nothing about the owner) that the fonts were
 * downloaded once, so later visits use them from the first paint.
 */
export const FONTS_SEEN_KEY = 'ds_fonts'

/** The faces the app uses: Mukta 400/600 and Baloo 2 700, in Devanagari and Latin. */
export const BRAND_FONT_FACES = ['400 1em Mukta', '600 1em Mukta', '700 1em "Baloo 2"'] as const
export const BRAND_FONT_SAMPLE = 'अa'

/**
 * Runs before the first paint (inline in <head>): brand fonts at once unless the connection is slow
 * (2G/3G or Data Saver) and the fonts were never downloaded on this phone. Phones without the
 * Network Information API (iPhone, Firefox) count as normal.
 */
export const FONT_CHOICE_SCRIPT = `(function(){var d=document.documentElement;try{var c=navigator.connection,slow=!!c&&(!!c.saveData||/2g|3g/.test(c.effectiveType||''));if(!slow||localStorage.getItem('${FONTS_SEEN_KEY}')==='1')d.classList.add('brand-fonts')}catch(e){d.classList.add('brand-fonts')}})()`
