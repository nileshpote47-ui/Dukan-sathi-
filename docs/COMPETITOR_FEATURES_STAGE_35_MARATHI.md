# Competitor features stage 35 — Marathi words for yearly plans

**Status: written on the owner's standing go-ahead ("dont ask me do on your own", 2026-12-16). The owner can ask for any word to be changed.**

This file lists every Marathi string that stage 35 adds or changes. Hindi uses the same meaning (`lib/i18n/messages/hi.ts`). Numbers use Western digits.

Totals: **17 new, 2 changed.**

## Points for the owner to check

- The switch reads **"दर महिना | दर वर्षी"**.
- The deal line reads **"12 महिने, 10 महिन्यांच्या किमतीत"**, and the saving line **"वर्षाला ₹398 वाचतात"**.
- Every yearly plan says **"AI पोस्ट आणि बाकी मर्यादा दर महिन्याला मिळत राहतात."** Limits stay monthly.
- The refund line for a year: a year that has started is not refunded. It stays on until the paid year ends.
- The pricing page title lost the word "मासिक": **"सोपे प्लॅन"**.

## New words

| Key | English | Marathi | Hindi |
|---|---|---|---|
| `billing.year` | year | वर्ष | साल |
| `billing.interval.label` | How often to pay | पैसे कधी भरायचे | पैसे कब भरें |
| `billing.interval.monthly` | Every month | दर महिना | हर महीने |
| `billing.interval.yearly` | Every year | दर वर्षी | हर साल |
| `billing.yearly.deal` | 12 months for the price of {n} | 12 महिने, {n} महिन्यांच्या किमतीत | 12 महीने, {n} महीनों की कीमत में |
| `billing.yearly.save` | You save {amount} a year | वर्षाला {amount} वाचतात | साल में {amount} बचते हैं |
| `billing.yearly.monthlyCredits` | AI posts and other limits still come every month. | AI पोस्ट आणि बाकी मर्यादा दर महिन्याला मिळत राहतात. | AI पोस्ट और बाकी सीमाएं हर महीने मिलती रहती हैं। |
| `billing.yearly.choose` | Take {plan} for a year | {plan} वर्षासाठी घ्या | {plan} साल भर के लिए लें |
| `billing.yearly.soon` | Paying for a year: coming soon | वर्षाचे पैसे एकदम भरणे: लवकरच | साल भर का भुगतान एक साथ: जल्द आ रहा है |
| `billing.yearly.switchHint` | The yearly plan starts as soon as you pay, and your monthly plan stops then. | वर्षाचा प्लॅन पैसे भरताच सुरू होतो, आणि तेव्हाच महिन्याचा प्लॅन थांबतो. | साल का प्लान भुगतान करते ही शुरू होता है, और तभी महीने का प्लान रुक जाता है। |
| `billing.yearly.activeHint` | Your yearly plan is on until {date}. You can choose another plan after that. | तुमचा वर्षाचा प्लॅन {date} पर्यंत चालू आहे. त्यानंतर दुसरा प्लॅन निवडता येईल. | आपका साल का प्लान {date} तक चालू है। उसके बाद दूसरा प्लान चुन सकते हैं। |
| `billing.yearly.renewHint` | Every year {price} is taken on the same date. Cancel any time; the paid year stays. | दर वर्षी त्याच तारखेला {price} कापले जातात. कधीही बंद करा; भरलेलं वर्ष चालू राहतं. | हर साल उसी तारीख को {price} कटते हैं। कभी भी बंद करें; भरा हुआ साल चलता रहता है। |
| `billing.freeMonthContinueYearly` | Keep {plan} for a year — {price} | {plan} वर्षासाठी ठेवा — {price} | {plan} साल भर के लिए रखें — {price} |
| `billing.freeMonthContinueYearlyHint` | The yearly payment is taken on {date}, when the free month ends. | वर्षाचे पैसे {date} ला, मोफत महिना संपल्यावर कापले जातील. | साल का भुगतान {date} को, मुफ़्त महीना खत्म होने पर कटेगा। |
| `billing.error.yearlyUnavailable` | Paying for a year is not ready yet. Please choose monthly for now. | वर्षाचे पैसे भरणे अजून तयार नाही. आत्ता महिन्याचा प्लॅन निवडा. | साल का भुगतान अभी तैयार नहीं है। अभी महीने का प्लान चुनें। |
| `billing.error.yearlyActive` | Your yearly plan is on until its year ends. You can choose another plan after that. | तुमचा वर्षाचा प्लॅन वर्ष संपेपर्यंत चालू आहे. त्यानंतर दुसरा प्लॅन निवडता येईल. | आपका साल का प्लान साल खत्म होने तक चालू है। उसके बाद दूसरा प्लान चुन सकते हैं। |
| `legal.refund.s6` | A yearly plan: after you cancel, it stays until the paid year ends. A year that has already started is not refunded. AI posts and limits still come every month. | वर्षाचा प्लॅन: रद्द केल्यावर, पैसे भरलेलं वर्ष संपेपर्यंत चालू राहतो. सुरू झालेल्या वर्षाचे पैसे परत मिळत नाहीत. AI पोस्ट आणि मर्यादा दर महिन्याला मिळत राहतात. | साल का प्लान: रद्द करने के बाद, भरा हुआ साल खत्म होने तक चलता है। शुरू हो चुके साल के पैसे वापस नहीं मिलते। AI पोस्ट और सीमाएं हर महीने मिलती रहती हैं। |

## Changed

| Key | Before (mr) | Now (mr) |
|---|---|---|
| `billing.pricingTitle` | सोपे मासिक प्लॅन | सोपे प्लॅन |
| `legal.terms.s4` | पैसे भरलेला प्लॅन तुम्ही रद्द करेपर्यंत दर महिन्याला पुढे चालू राहतो. रद्द केलं की पुढचं पेमेंट थांबतं. | पैसे भरलेला प्लॅन तुम्ही रद्द करेपर्यंत दर महिन्याला (वर्षाचा प्लॅन असेल तर दर वर्षी) पुढे चालू राहतो. रद्द केलं की पुढचं पेमेंट थांबतं. |

Hindi: "आसान मासिक प्लान" → "आसान प्लान"; the terms line adds "(साल वाले प्लान में हर साल)". English: "Simple monthly plans" → "Simple plans".

The English Refund policy and Terms pages also have new yearly sentences. Their summary lines are the words above.
