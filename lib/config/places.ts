import type { LanguageCode } from './languages'

/*
 * Pick-lists for the shop address (Lite profile, Phase 10). The saved value is the English name, the form
 * websites and Google expect; the owner sees the name in their own language. Free text is still accepted
 * (an older answer that is not in the list keeps showing), and the server only checks the length.
 */

export interface Place {
  /** Saved value. */
  en: string
  mr: string
  hi: string
}

export const placeLabel = (place: Place, language: LanguageCode) => (language === 'en' ? place.en : place[language])

/** Most shops using Dukaan Sathi are in Maharashtra: it comes first and is suggested. */
export const DEFAULT_STATE = 'Maharashtra'

/** States, then union territories (2026). */
export const INDIAN_STATES: readonly Place[] = [
  { en: 'Maharashtra', mr: 'महाराष्ट्र', hi: 'महाराष्ट्र' },
  { en: 'Andhra Pradesh', mr: 'आंध्र प्रदेश', hi: 'आंध्र प्रदेश' },
  { en: 'Arunachal Pradesh', mr: 'अरुणाचल प्रदेश', hi: 'अरुणाचल प्रदेश' },
  { en: 'Assam', mr: 'आसाम', hi: 'असम' },
  { en: 'Bihar', mr: 'बिहार', hi: 'बिहार' },
  { en: 'Chhattisgarh', mr: 'छत्तीसगढ', hi: 'छत्तीसगढ़' },
  { en: 'Goa', mr: 'गोवा', hi: 'गोवा' },
  { en: 'Gujarat', mr: 'गुजरात', hi: 'गुजरात' },
  { en: 'Haryana', mr: 'हरियाणा', hi: 'हरियाणा' },
  { en: 'Himachal Pradesh', mr: 'हिमाचल प्रदेश', hi: 'हिमाचल प्रदेश' },
  { en: 'Jharkhand', mr: 'झारखंड', hi: 'झारखंड' },
  { en: 'Karnataka', mr: 'कर्नाटक', hi: 'कर्नाटक' },
  { en: 'Kerala', mr: 'केरळ', hi: 'केरल' },
  { en: 'Madhya Pradesh', mr: 'मध्य प्रदेश', hi: 'मध्य प्रदेश' },
  { en: 'Manipur', mr: 'मणिपूर', hi: 'मणिपुर' },
  { en: 'Meghalaya', mr: 'मेघालय', hi: 'मेघालय' },
  { en: 'Mizoram', mr: 'मिझोराम', hi: 'मिजोरम' },
  { en: 'Nagaland', mr: 'नागालँड', hi: 'नगालैंड' },
  { en: 'Odisha', mr: 'ओडिशा', hi: 'ओडिशा' },
  { en: 'Punjab', mr: 'पंजाब', hi: 'पंजाब' },
  { en: 'Rajasthan', mr: 'राजस्थान', hi: 'राजस्थान' },
  { en: 'Sikkim', mr: 'सिक्कीम', hi: 'सिक्किम' },
  { en: 'Tamil Nadu', mr: 'तमिळनाडू', hi: 'तमिलनाडु' },
  { en: 'Telangana', mr: 'तेलंगणा', hi: 'तेलंगाना' },
  { en: 'Tripura', mr: 'त्रिपुरा', hi: 'त्रिपुरा' },
  { en: 'Uttar Pradesh', mr: 'उत्तर प्रदेश', hi: 'उत्तर प्रदेश' },
  { en: 'Uttarakhand', mr: 'उत्तराखंड', hi: 'उत्तराखंड' },
  { en: 'West Bengal', mr: 'पश्चिम बंगाल', hi: 'पश्चिम बंगाल' },
  { en: 'Andaman and Nicobar Islands', mr: 'अंदमान आणि निकोबार बेटे', hi: 'अंडमान और निकोबार द्वीप समूह' },
  { en: 'Chandigarh', mr: 'चंदीगड', hi: 'चंडीगढ़' },
  { en: 'Dadra and Nagar Haveli and Daman and Diu', mr: 'दादरा आणि नगर हवेली आणि दमण आणि दीव', hi: 'दादरा और नगर हवेली और दमन और दीव' },
  { en: 'Delhi', mr: 'दिल्ली', hi: 'दिल्ली' },
  { en: 'Jammu and Kashmir', mr: 'जम्मू आणि काश्मीर', hi: 'जम्मू और कश्मीर' },
  { en: 'Ladakh', mr: 'लडाख', hi: 'लद्दाख' },
  { en: 'Lakshadweep', mr: 'लक्षद्वीप', hi: 'लक्षद्वीप' },
  { en: 'Puducherry', mr: 'पुदुच्चेरी', hi: 'पुडुचेरी' },
]

/** The 36 districts of Maharashtra (current official names), alphabetical in English. */
export const MAHARASHTRA_DISTRICTS: readonly Place[] = [
  { en: 'Ahilyanagar', mr: 'अहिल्यानगर (अहमदनगर)', hi: 'अहिल्यानगर (अहमदनगर)' },
  { en: 'Akola', mr: 'अकोला', hi: 'अकोला' },
  { en: 'Amravati', mr: 'अमरावती', hi: 'अमरावती' },
  { en: 'Beed', mr: 'बीड', hi: 'बीड' },
  { en: 'Bhandara', mr: 'भंडारा', hi: 'भंडारा' },
  { en: 'Buldhana', mr: 'बुलढाणा', hi: 'बुलढाणा' },
  { en: 'Chandrapur', mr: 'चंद्रपूर', hi: 'चंद्रपुर' },
  { en: 'Chhatrapati Sambhajinagar', mr: 'छत्रपती संभाजीनगर (औरंगाबाद)', hi: 'छत्रपति संभाजीनगर (औरंगाबाद)' },
  { en: 'Dharashiv', mr: 'धाराशिव (उस्मानाबाद)', hi: 'धाराशिव (उस्मानाबाद)' },
  { en: 'Dhule', mr: 'धुळे', hi: 'धुले' },
  { en: 'Gadchiroli', mr: 'गडचिरोली', hi: 'गडचिरोली' },
  { en: 'Gondia', mr: 'गोंदिया', hi: 'गोंदिया' },
  { en: 'Hingoli', mr: 'हिंगोली', hi: 'हिंगोली' },
  { en: 'Jalgaon', mr: 'जळगाव', hi: 'जलगांव' },
  { en: 'Jalna', mr: 'जालना', hi: 'जालना' },
  { en: 'Kolhapur', mr: 'कोल्हापूर', hi: 'कोल्हापुर' },
  { en: 'Latur', mr: 'लातूर', hi: 'लातूर' },
  { en: 'Mumbai City', mr: 'मुंबई शहर', hi: 'मुंबई शहर' },
  { en: 'Mumbai Suburban', mr: 'मुंबई उपनगर', hi: 'मुंबई उपनगर' },
  { en: 'Nagpur', mr: 'नागपूर', hi: 'नागपुर' },
  { en: 'Nanded', mr: 'नांदेड', hi: 'नांदेड़' },
  { en: 'Nandurbar', mr: 'नंदुरबार', hi: 'नंदुरबार' },
  { en: 'Nashik', mr: 'नाशिक', hi: 'नासिक' },
  { en: 'Palghar', mr: 'पालघर', hi: 'पालघर' },
  { en: 'Parbhani', mr: 'परभणी', hi: 'परभणी' },
  { en: 'Pune', mr: 'पुणे', hi: 'पुणे' },
  { en: 'Raigad', mr: 'रायगड', hi: 'रायगढ़' },
  { en: 'Ratnagiri', mr: 'रत्नागिरी', hi: 'रत्नागिरी' },
  { en: 'Sangli', mr: 'सांगली', hi: 'सांगली' },
  { en: 'Satara', mr: 'सातारा', hi: 'सतारा' },
  { en: 'Sindhudurg', mr: 'सिंधुदुर्ग', hi: 'सिंधुदुर्ग' },
  { en: 'Solapur', mr: 'सोलापूर', hi: 'सोलापुर' },
  { en: 'Thane', mr: 'ठाणे', hi: 'ठाणे' },
  { en: 'Wardha', mr: 'वर्धा', hi: 'वर्धा' },
  { en: 'Washim', mr: 'वाशिम', hi: 'वाशिम' },
  { en: 'Yavatmal', mr: 'यवतमाळ', hi: 'यवतमाल' },
]

/** District pick-lists per state (saved English name). States without a list get a text box. */
export const DISTRICTS_BY_STATE: Readonly<Record<string, readonly Place[]>> = {
  Maharashtra: MAHARASHTRA_DISTRICTS,
}

/**
 * A saved state or district name (English) in the reader's language, for pictures customers read (competitor
 * features stage 2). Old names in brackets are left out ("अहिल्यानगर (अहमदनगर)" → "अहिल्यानगर"). A name that is
 * not in the lists (typed by the owner) is shown as saved.
 */
export function placeName(value: string, language: LanguageCode): string {
  const key = value.trim().toLowerCase()
  const lists = [INDIAN_STATES, ...Object.values(DISTRICTS_BY_STATE)]
  for (const list of lists) {
    const place = list.find((p) => p.en.toLowerCase() === key)
    if (place) return placeLabel(place, language).replace(/\s*\([^)]*\)\s*$/, '')
  }
  return value.trim()
}
