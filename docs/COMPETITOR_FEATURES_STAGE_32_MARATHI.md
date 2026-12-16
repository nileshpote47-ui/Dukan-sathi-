# Competitor features stage 32 — Marathi words for "जत्रा / उत्सव ऑफर"

**Status: written on the owner's standing go-ahead ("dont ask me do on your own", 2026-12-16); the owner can ask for
any word to be changed.**

Every Marathi string that stage 32 adds. Hindi follows the same words (`lib/i18n/messages/hi.ts`).

Totals: **33 new, 0 changed.**

## Points for the owner to check

- The page is called **"जत्रा / उत्सव ऑफर"** (Hindi "मेला / उत्सव ऑफ़र"); the Home card says **"जत्रा / उत्सवाची
  ऑफर"**.
- The picture and the message start with **"{event} निमित्त हार्दिक शुभेच्छा"**, with the name exactly as the owner
  wrote it, e.g. "खंडोबा यात्रा निमित्त हार्दिक शुभेच्छा". Then the owner's own offer line and the shop name.
- The example name in the box is **"उदा. खंडोबा यात्रा"**.
- Limits in the words: **15 दिवस** per fair and **20** fairs noted at a time (the same numbers as the database).

## New words

| Key | English | Marathi | Hindi |
|---|---|---|---|
| `jatra.title` | Local fair offer | जत्रा / उत्सव ऑफर | मेला / उत्सव ऑफ़र |
| `jatra.help` | Note your town's fair (jatra), yatra or festival. From {n} days before it starts until its last day, make the offer picture and the message for customers here. | तुमच्या गावची जत्रा, यात्रा किंवा उत्सव नोंदवा. सुरू होण्याच्या {n} दिवस आधीपासून शेवटच्या दिवसापर्यंत इथे ऑफरचं चित्र आणि ग्राहकांसाठी मेसेज तयार करता येतो. | अपने गाँव का मेला, यात्रा या उत्सव दर्ज करें। शुरू होने से {n} दिन पहले से आख़िरी दिन तक यहाँ ऑफ़र की तस्वीर और ग्राहकों के लिए मैसेज तैयार कर सकते हैं। |
| `jatra.pick` | Which fair or festival? | कोणती जत्रा / उत्सव? | कौन सा मेला / उत्सव? |
| `jatra.wish` | Best wishes for {event} | {event} निमित्त हार्दिक शुभेच्छा | {event} की हार्दिक शुभकामनाएँ |
| `jatra.ongoing` | On now | सुरू आहे | चल रहा है |
| `jatra.days` | {from} – {to} | {from} – {to} | {from} – {to} |
| `jatra.list.title` | Your fairs and festivals ({n}) | तुमच्या जत्रा / उत्सव ({n}) | आपके मेले / उत्सव ({n}) |
| `jatra.list.empty` | Nothing noted yet. Note your town's fair or festival below. | अजून काही नोंदवलेलं नाही. खाली तुमच्या गावची जत्रा किंवा उत्सव नोंदवा. | अभी कुछ दर्ज नहीं है। नीचे अपने गाँव का मेला या उत्सव दर्ज करें। |
| `jatra.list.ready` | Offer ready to make • {when} | ऑफर तयार करता येते • {when} | ऑफ़र तैयार कर सकते हैं • {when} |
| `jatra.list.later` | The offer can be made in {n} days | ऑफर {n} दिवसांनी तयार करता येईल | ऑफ़र {n} दिन बाद तैयार कर सकेंगे |
| `jatra.removeLabel` | Remove {event} | {event} काढा | {event} हटाएँ |
| `jatra.removed` | Removed | काढलं | हटा दिया |
| `jatra.add.title` | Note a fair or festival | जत्रा / उत्सव नोंदवा | मेला / उत्सव दर्ज करें |
| `jatra.add.help` | Write the name in your own words. For a one-day event leave the last day empty. At most {days} days. | नाव तुमच्या शब्दांत लिहा. एकाच दिवसाचा असेल तर शेवटचा दिवस रिकामा ठेवा. जास्तीत जास्त {days} दिवस. | नाम अपने शब्दों में लिखें। एक दिन का हो तो आख़िरी दिन खाली छोड़ें। ज़्यादा से ज़्यादा {days} दिन। |
| `jatra.add.name` | Name | नाव | नाम |
| `jatra.add.nameHelp` | As your customers say it — this name goes on the picture and in the message. | ग्राहक जसं म्हणतात तसं लिहा — हेच नाव चित्रात आणि मेसेजमध्ये जाईल. | जैसे ग्राहक कहते हैं वैसे लिखें — यही नाम तस्वीर और मैसेज में जाएगा। |
| `jatra.add.namePlaceholder` | e.g. Khandoba Yatra | उदा. खंडोबा यात्रा | जैसे: खंडोबा यात्रा |
| `jatra.add.start` | First day | पहिला दिवस | पहला दिन |
| `jatra.add.end` | Last day | शेवटचा दिवस | आख़िरी दिन |
| `jatra.add.endHelp` | Leave empty if it is one day. | एकच दिवस असेल तर रिकामा ठेवा. | एक ही दिन हो तो खाली छोड़ें। |
| `jatra.add.save` | Note it | नोंदवा | दर्ज करें |
| `jatra.add.saved` | Noted | नोंदवलं | दर्ज हो गया |
| `jatra.add.full` | {n} fairs and festivals are noted. Remove one before noting a new one. | {n} जत्रा / उत्सव नोंदवले आहेत. नवीन नोंदवण्यासाठी आधी एखादा काढा. | {n} मेले / उत्सव दर्ज हैं। नया दर्ज करने के लिए पहले कोई हटाएँ। |
| `jatra.add.dayInvalid` | Pick a correct day. | योग्य दिवस निवडा. | सही दिन चुनें। |
| `jatra.add.endBeforeStart` | The last day cannot be before the first day. | शेवटचा दिवस पहिल्या दिवसाच्या आधी असू शकत नाही. | आख़िरी दिन पहले दिन से पहले नहीं हो सकता। |
| `jatra.add.tooLong` | A fair or festival can be at most 15 days long. | जत्रा / उत्सव जास्तीत जास्त 15 दिवसांचा नोंदवता येतो. | मेला / उत्सव ज़्यादा से ज़्यादा 15 दिन का दर्ज हो सकता है। |
| `jatra.add.over` | This fair is over. Note one that is coming. | ही जत्रा संपून गेली आहे. येणारी जत्रा / उत्सव नोंदवा. | यह मेला ख़त्म हो चुका है। आने वाला मेला / उत्सव दर्ज करें। |
| `jatra.add.tooFar` | Pick a day within a year. | एका वर्षाच्या आतला दिवस निवडा. | एक साल के अंदर का दिन चुनें। |
| `jatra.add.tooMany` | At most 20 fairs and festivals can be noted. Remove one first. | 20 पेक्षा जास्त जत्रा / उत्सव नोंदवता येत नाहीत. आधी एखादा काढा. | 20 से ज़्यादा मेले / उत्सव दर्ज नहीं हो सकते। पहले कोई हटाएँ। |
| `jatra.add.duplicate` | This fair is already noted on this day. | हीच जत्रा याच दिवशी आधीच नोंदवली आहे. | यही मेला इसी दिन पहले से दर्ज है। |
| `jatra.cardHelp` | Note your town's fair, yatra or festival — make an offer before it. | गावची जत्रा, यात्रा, उत्सव नोंदवा — त्याआधी ऑफर तयार करा. | गाँव का मेला, यात्रा, उत्सव दर्ज करें — उससे पहले ऑफ़र तैयार करें। |
| `jatra.festivalLink` | Big festivals like Diwali and Ganesh Chaturthi are already in the app — their offer is here. | दिवाळी, गणपती असे मोठे सण ॲपमध्ये आधीच आहेत — त्यांची ऑफर इथे. | दिवाली, गणपति जैसे बड़े त्योहार ऐप में पहले से हैं — उनका ऑफ़र यहाँ। |
| `jatra.home.title` | Fair or festival offer | जत्रा / उत्सवाची ऑफर | मेले / उत्सव का ऑफ़र |
