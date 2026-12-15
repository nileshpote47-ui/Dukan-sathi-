# Competitor features stage 23 — Marathi words for "Google review मागा, एका टॅपने"

**Status: written on the owner's standing go-ahead ("dont ask me do on your own", 2026-12-15); the owner can ask for
any word to be changed.**

Every Marathi string that stage 23 adds or changes (review request one tap at a time). Hindi follows the same words
(`lib/i18n/messages/hi.ts`). The customer list reuses words that were already approved ("पाठवा", "झाले", "2 पैकी 1
झाले", group chips, the "फक्त 'हो' म्हणणाऱ्यांनाच पाठवा…" caution).

Totals: **11 new, 4 changed.**

## Points for the owner to check

- **The four changed words follow Google's rule**: a shop may not ask only happy customers or offer anything for a
  review. "समाधानी" / "खूश" / "आवडली असेल तर" are gone from the request; the message now asks every customer for
  their experience.
- **"या नंबरवर पाठवा"** is different from the green "WhatsApp वर पाठवा" above it on purpose: the top button lets the
  owner choose a chat in WhatsApp, this one opens the typed number.
- **"नंबर कुठेही साठवला जात नाही."** — true: the typed number is never saved.
- **"review"** stays in English letters as on the rest of the page ("ग्राहकांना review मागा").

## Changed words (4)

| Key | Was (Marathi) | Now — English | Now — Marathi | Now — Hindi |
|---|---|---|---|---|
| `ready.review.help` | समाधानी ग्राहकांना पाठवा. जास्त चांगले review असले की नवे ग्राहक दुकान शोधतात आणि विश्वास ठेवतात. | Send it to your customers. Reviews help new customers find your shop and trust it. | हा मेसेज ग्राहकांना पाठवा. Review मुळे नवे ग्राहक दुकान शोधतात आणि विश्वास ठेवतात. | यह मैसेज ग्राहकों को भेजें। रिव्यू से नए ग्राहक दुकान ढूँढते हैं और भरोसा करते हैं। |
| `ready.review.message` | नमस्कार! {shop} मध्ये आल्याबद्दल धन्यवाद. आमची सेवा आवडली असेल तर कृपया Google वर review द्या. फक्त एक मिनिट लागेल: {link} धन्यवाद! | Namaste! Thank you for visiting {shop}. Please share your experience with a review on Google. It takes just a minute: {link} Thank you! | नमस्कार! {shop} मध्ये आल्याबद्दल धन्यवाद. तुमचा अनुभव Google वर review देऊन सांगा. फक्त एक मिनिट लागेल: {link} धन्यवाद! | नमस्ते! {shop} पर आने के लिए धन्यवाद। अपना अनुभव Google पर रिव्यू देकर बताइए। बस एक मिनट लगेगा: {link} धन्यवाद! |
| `ready.review.stepHelp` | या link सह तयार मेसेज. समाधानी ग्राहकांना पाठवा. | A ready message with this link. Send it to your customers. | या link सह तयार मेसेज. ग्राहकांना पाठवा. | इस लिंक के साथ तैयार मैसेज। ग्राहकों को भेजें। |
| `nearby.compare.tipMessage` | खूश ग्राहकांना रिव्ह्यूचा मेसेज पाठवा | Send the review message to your customers | ग्राहकांना रिव्ह्यूचा मेसेज पाठवा | ग्राहकों को रिव्यू का मैसेज भेजें |

## New words (11)

| Key | English | Marathi | Hindi |
|---|---|---|---|
| `ready.review.rule` | Ask every customer the same way. Do not ask only happy customers, and do not give anything for a review: Google can remove such reviews. | सगळ्या ग्राहकांना सारखंच विचारा. फक्त खूश ग्राहकांनाच मागू नका आणि review साठी काहीही देऊ नका: असे review Google काढून टाकू शकतं. | सभी ग्राहकों से एक जैसे पूछें। सिर्फ़ ख़ुश ग्राहकों से न माँगें और रिव्यू के बदले कुछ न दें: ऐसे रिव्यू Google हटा सकता है। |
| `ready.review.now.title` | Send to the customer in front of you | आत्ता आलेल्या ग्राहकाला पाठवा | अभी आए ग्राहक को भेजें |
| `ready.review.now.help` | Type their mobile number and tap 'Send to this number': WhatsApp opens with the message. The number is not saved. | त्यांचा मोबाईल नंबर टाका आणि 'या नंबरवर पाठवा' दाबा: मेसेजसह WhatsApp उघडेल. नंबर कुठेही साठवला जात नाही. | उनका मोबाइल नंबर लिखें और 'इस नंबर पर भेजें' दबाएँ: मैसेज के साथ WhatsApp खुलेगा। नंबर कहीं सेव नहीं होता। |
| `ready.review.now.label` | Customer's mobile number | ग्राहकाचा मोबाईल नंबर | ग्राहक का मोबाइल नंबर |
| `ready.review.now.send` | Send to this number | या नंबरवर पाठवा | इस नंबर पर भेजें |
| `ready.review.now.invalid` | Type a 10-digit Indian mobile number. | 10 अंकी भारतीय मोबाईल नंबर टाका. | 10 अंकों का भारतीय मोबाइल नंबर लिखें। |
| `ready.review.list.title` | Send to my customers | माझ्या ग्राहकांना पाठवा | मेरे ग्राहकों को भेजें |
| `ready.review.list.empty` | No customers in your list yet. | तुमच्या यादीत अजून ग्राहक नाहीत. | आपकी सूची में अभी कोई ग्राहक नहीं है। |
| `ready.review.list.add` | Add customers | ग्राहक जोडा | ग्राहक जोड़ें |
| `customers.review.cardTitle` | Ask for a Google review | Google review मागा | Google रिव्यू माँगें |
| `customers.review.cardHelp` | Send your review link to a customer on WhatsApp, one at a time. | तुमची review link WhatsApp वर ग्राहकांना एकेक करून पाठवा. | अपना रिव्यू लिंक WhatsApp पर ग्राहकों को एक-एक करके भेजें। |
