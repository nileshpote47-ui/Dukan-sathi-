# Competitor features stage 5 — Marathi words for the owner to approve

**Status: approved by the owner on 2026-12-13** ("ho, shabd manjur").

These are every Marathi string that stage 5 adds: "सणाची ऑफर" (festival offer) and the refund line for the one-time
payments. Hindi follows the same words (`lib/i18n/messages/hi.ts`). Words in `{curly brackets}` are filled in by the
app.

Totals: **25 new, none changed** (24 festival offer + 1 refund line).

## Points for the owner to check

- **When it shows:** from 7 days before a festival until the festival day, only festivals of the shop's kind (the
  same list as the "आजची पोस्ट" ideas; e.g. धनत्रयोदशी only for some shops). Next one: नाताळ (25 December), so the
  card first shows on 18 December. Outside that time the page says "पुढच्या 7 दिवसांत सण नाही" and names the next one.
- **Home card:** "सणाची ऑफर" — "नाताळ • 5 दिवस बाकी" (or "आज") — button "ऑफर तयार करा". Lite and Pro.
- **The offer is only the owner's words:** what the owner types goes on the picture and into the message exactly as
  typed (only extra spaces removed, at most 120 letters). Nothing is invented, no AI, no price added.
- **Picture:** the approved festival wish ("नाताळच्या हार्दिक शुभेच्छा") with the offer under it, shop name and
  phone at the bottom. Until an offer is written the picture has the usual line ("तुम्हाला आणि तुमच्या कुटुंबाला…").
  Post size or full-screen status size; share or download.
- **Message to customers:** the wish + the offer + "— {shop}", and the STOP line always added (offers, unlike
  birthday wishes, always have it). Example:
  > नाताळच्या हार्दिक शुभेच्छा!
  >
  > रविवारपर्यंत सगळ्या वस्तूंवर 10% सूट
  >
  > — श्री गणेश किराणा
  >
  > हे मेसेज नको असतील तर STOP असं उत्तर द्या.
- **Sending:** one "पाठवा" per customer, from the owner's own WhatsApp (like "ग्राहकांना ऑफर पाठवा"). Customers who
  said no get nothing. Without an offer the buttons stay off. Free, no credit; nothing is stored on our server (the
  typed offer is remembered only on the owner's phone).
- **Example in the box:** "उदा. रविवारपर्यंत सगळ्या वस्तूंवर 10% सूट" is only a grey hint; it is never sent.
- **Refund line (one-time payments):** your choice "सुरू झाल्यावर परत नाही". It does not name a price (prices
  come from the database). The full policy page (English) now has a "One-time payments" part: the setup starts as
  soon as it is paid (the Automatic setup opens at once); a website year starts on the day the website first goes
  public, a renewal year when the year before it ends. So a renewal paid early, before its year starts, can still be
  refunded on request. Full refund for a double charge or when we could not start. The Terms say the same in one line.
- **English words kept:** WhatsApp, STOP, status.

## सणाची ऑफर (24)

`{festival}` is the festival name ("नाताळ"), `{when}` is "आज" or "{n} दिवस बाकी", `{date}` the date ("२५ डिसेंबर").

| Key | English | Marathi |
|---|---|---|
| `festOffer.title` | Festival offer | सणाची ऑफर |
| `festOffer.help` | A festival picture with your own offer, the same picture for WhatsApp status, and the offer message for your customers. | तुमची ऑफर असलेलं सणाचं चित्र, WhatsApp स्टेटससाठी तेच चित्र, आणि ग्राहकांना ऑफरचा मेसेज. |
| `festOffer.pick` | Which festival? | कोणता सण? |
| `festOffer.chip` | {festival} • {when} | {festival} • {when} |
| `festOffer.step1` | 1. Write your offer | 1. तुमची ऑफर लिहा |
| `festOffer.offerLabel` | Your offer — {festival} | तुमची ऑफर — {festival} |
| `festOffer.placeholder` | e.g. 10% off on everything till Sunday | उदा. रविवारपर्यंत सगळ्या वस्तूंवर 10% सूट |
| `festOffer.offerHint` | Write it exactly as customers should read it. Only what you write goes on the picture and in the message. | ग्राहकांनी जसं वाचावं तसंच लिहा. तुम्ही लिहाल तेवढंच चित्रात आणि मेसेजमध्ये जाईल. |
| `festOffer.step2` | 2. Picture and WhatsApp status | 2. चित्र आणि WhatsApp स्टेटस |
| `festOffer.pictureHelp` | Your offer is on the picture. Pick the size, then share or download. | चित्रात तुमची ऑफर आहे. आकार निवडा, मग शेअर करा किंवा डाउनलोड करा. |
| `festOffer.pictureNoOffer` | Write your offer above to put it on the picture. For now the picture has only the wish. | चित्रात ऑफर टाकण्यासाठी वर ऑफर लिहा. सध्या चित्रात फक्त शुभेच्छा आहेत. |
| `festOffer.statusHint` | Pick “Status” for the WhatsApp status size. | WhatsApp स्टेटसच्या आकारासाठी “स्टेटस” निवडा. |
| `festOffer.step3` | 3. Send the offer to customers | 3. ग्राहकांना ऑफर पाठवा |
| `festOffer.noCustomers` | No customers saved yet. Add customers who agreed to get your offers, then come back here. | अजून एकही ग्राहक जोडलेला नाही. ऑफर घ्यायला तयार असलेले ग्राहक जोडा, मग इथे परत या. |
| `festOffer.writeFirst` | Write your offer in step 1 first. | आधी पायरी 1 मध्ये तुमची ऑफर लिहा. |
| `festOffer.today` | today | आज |
| `festOffer.daysLeft` | {n} days left | {n} दिवस बाकी |
| `festOffer.none.title` | No festival in the next {n} days | पुढच्या {n} दिवसांत सण नाही |
| `festOffer.none.next` | Next festival: {festival} on {date}. This page opens {n} days before it. | पुढचा सण: {festival}, {date}. हे पान सणाच्या {n} दिवस आधी उघडेल. |
| `festOffer.none.body` | This page opens a few days before a festival. | हे पान सणाच्या काही दिवस आधी उघडतं. |
| `festOffer.home.title` | Festival offer | सणाची ऑफर |
| `festOffer.home.when` | {festival} • {when} | {festival} • {when} |
| `festOffer.home.help` | Make the picture, status and customer message in one place. | चित्र, स्टेटस आणि ग्राहकांना मेसेज एकाच ठिकाणी तयार करा. |
| `festOffer.home.cta` | Make the offer | ऑफर तयार करा |

## Refund line for one-time payments (1)

Shown in the short summary at the top of the refund policy page, after the four lines about monthly plans.

| Key | English | Marathi |
|---|---|---|
| `legal.refund.s5` | The one-time setup payment and the website's yearly payment are not refunded once the setup or the website year has started. Charged twice, or we could not start it? The full amount comes back. | सेटअपचे एकदाच भरायचे पैसे आणि वेबसाइटचे वर्षाचे पैसे, सेटअप किंवा वेबसाइटचं वर्ष सुरू झाल्यावर परत मिळत नाहीत. दोनदा पैसे कापले, किंवा आम्ही सुरूच करू शकलो नाही? पूर्ण पैसे परत येतात. |
