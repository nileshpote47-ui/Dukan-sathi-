# Competitor features stage 20 — Marathi words for "WhatsApp वस्तूंची यादी"

**Status: written on the owner's standing go-ahead ("dont ask me do on your own", 2026-12-15); the owner can ask for
any word to be changed.**

Every Marathi string that stage 20 adds ("WhatsApp वस्तूंची यादी"). Hindi follows the same words
(`lib/i18n/messages/hi.ts`). The tool also reuses words that were already approved: the three headings of the rate
card ("आजचे भाव", "दरपत्रक", "सेवा आणि दर"), "तुमची वस्तूंची यादी अजून रिकामी आहे", "वस्तू टाका", "काय दाखवायचं",
"वस्तू टाका किंवा बदला", "माझे ग्राहक उघडा", the "माझे ग्राहक" send list (stage 3) with its stop line, and "Call: …" /
the town at the end (the rate card's footer).

Totals: **22 new, 0 changed.**

## Points for the owner to check

- **"WhatsApp वस्तूंची यादी"** — the owner's own words from the choice; the tile on "दुकानासाठी तयार चित्रं" sits right
  after "दरपत्रक".
- **The order line** "ऑर्डरसाठी वस्तूचा नंबर आणि किती हवं ते लिहून पाठवा (उदा. 2 - 3)." — it tells customers how to
  answer; the owner can untick it ("ऑर्डर कशी करायची ती ओळ जोडा"). The example uses plain digits so it reads the
  same in every language and matches the item numbers.
- **"वस्तू" / "सेवा"** — the two groups in the message, shown only when the shop has both kinds.
- **"भाव नाही"** — shown next to an item that has no saved price; in the message such an item shows only its name
  (no price is ever made up).
- **The list is written in the shop's post language** (customers read it), while the screen around it is in the
  owner's own language — the same rule as the rate card picture.

## New words (22)

| Key | English | Marathi | Hindi |
|---|---|---|---|
| `ready.list.title` | WhatsApp list | WhatsApp वस्तूंची यादी | WhatsApp चीज़ों की सूची |
| `ready.list.desc` | Your items and prices as one numbered message | तुमच्या वस्तू आणि भाव, नंबरसह एकाच मेसेजमध्ये | आपकी चीज़ें और भाव, नंबर के साथ एक ही मैसेज में |
| `ready.list.help` | A numbered list of your products and services with your own prices. Customers reply with the number and how much they want. | तुमच्या वस्तू आणि सेवांची नंबर दिलेली यादी, तुमच्याच भावांसह. ग्राहक फक्त नंबर आणि किती हवं ते लिहून उत्तर देतात. | आपकी चीज़ों और सेवाओं की नंबर वाली सूची, आपके अपने भाव के साथ। ग्राहक बस नंबर और कितना चाहिए लिखकर जवाब देते हैं। |
| `ready.list.emptyHelp` | Add your products and services first (with prices if you like), then send them as a list on WhatsApp. | आधी तुमच्या वस्तू आणि सेवा टाका (हवं तर भावासह), मग त्यांची यादी WhatsApp वर पाठवा. | पहले अपनी चीज़ें और सेवाएँ डालें (चाहें तो भाव के साथ), फिर उनकी सूची WhatsApp पर भेजें। |
| `ready.list.todayHeading` | Today's prices ({date}) | आजचे भाव ({date}) | आज के भाव ({date}) |
| `ready.list.products` | Items | वस्तू | चीज़ें |
| `ready.list.services` | Services | सेवा | सेवाएँ |
| `ready.list.orderLine` | To order, send the item number and how much you want (for example: 2 - 3). | ऑर्डरसाठी वस्तूचा नंबर आणि किती हवं ते लिहून पाठवा (उदा. 2 - 3). | ऑर्डर के लिए चीज़ का नंबर और कितना चाहिए लिखकर भेजें (जैसे 2 - 3)। |
| `ready.list.websiteLine` | Our website: {url} | आमची वेबसाइट: {url} | हमारी वेबसाइट: {url} |
| `ready.list.messageTitle` | Your list | तुमची यादी | आपकी सूची |
| `ready.list.withOrderLine` | Add the line on how to order | ऑर्डर कशी करायची ती ओळ जोडा | ऑर्डर कैसे करें, वह लाइन जोड़ें |
| `ready.list.pickOne` | Tick at least one item for the list. | यादीसाठी किमान एक वस्तू निवडा. | सूची के लिए कम से कम एक चीज़ चुनें। |
| `ready.list.tooLong` | {n} more items did not fit in one message. Untick a few, or send the rest as a second list. | आणखी {n} वस्तू एका मेसेजमध्ये बसल्या नाहीत. काही वस्तू काढा, किंवा उरलेल्यांची दुसरी यादी पाठवा. | {n} और चीज़ें एक मैसेज में नहीं आईं। कुछ हटाएँ, या बाकी की दूसरी सूची भेजें। |
| `ready.list.shareHint` | Send it to a customer, a group or your status. Nothing goes out until you press Send in WhatsApp. | ग्राहकाला, ग्रुपमध्ये किंवा तुमच्या स्टेटसवर पाठवा. WhatsApp मध्ये Send दाबेपर्यंत काहीच जात नाही. | ग्राहक को, ग्रुप में या अपने स्टेटस पर भेजें। WhatsApp में Send दबाने तक कुछ नहीं जाता। |
| `ready.list.count` | {n} in the list | यादीत {n} | सूची में {n} |
| `ready.list.noPrices` | No prices saved yet, so the list shows only names. Add prices on the rate card. | अजून एकही भाव जतन केलेला नाही, म्हणून यादीत फक्त नावं दिसतील. भाव दरपत्रकात टाका. | अभी कोई भाव सेव नहीं है, इसलिए सूची में सिर्फ़ नाम दिखेंगे। भाव रेट कार्ड में डालें। |
| `ready.list.tickAll` | Tick all | सगळ्या निवडा | सब चुनें |
| `ready.list.untickAll` | Untick all | सगळ्या काढा | सब हटाएँ |
| `ready.list.noPrice` | No price | भाव नाही | भाव नहीं |
| `ready.list.editPrices` | Change prices | भाव बदला | भाव बदलें |
| `ready.list.toCustomers` | Send to my customers | माझ्या ग्राहकांना पाठवा | मेरे ग्राहकों को भेजें |
| `ready.list.noCustomers` | No customers yet. Add customers who agreed to get messages, then send them this list one by one. | अजून ग्राहक जोडलेले नाहीत. मेसेज घ्यायला होकार दिलेले ग्राहक जोडा, मग त्यांना ही यादी एकेक करून पाठवा. | अभी कोई ग्राहक नहीं जोड़ा। मैसेज पाने के लिए हाँ कहने वाले ग्राहक जोड़ें, फिर उन्हें यह सूची एक-एक करके भेजें। |
