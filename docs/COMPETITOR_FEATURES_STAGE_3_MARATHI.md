# Competitor features stage 3 — Marathi words for the owner to approve

**Status: waiting for the owner's approval** (built 2026-12-12).

These are every Marathi string that stage 3 adds: माझे ग्राहक + ऑफर, the website order button, UPI पेमेंट QR, and मित्र दुकानदाराला सांगा. Hindi follows the same words (`lib/i18n/messages/hi.ts`). Words in `{curly brackets}` are filled in by the app, for example a number, a name, the shop name, a link or a price.

Totals: **107 new, 1 changed** (`ready.homeHelp`, below).

## Points for the owner to check

- **"ॲप":** the new words write ॲप (one letter). The old "अॅप" spelling drew broken in the font on phones.
- **English words kept:** WhatsApp, UPI, UPI ID, QR, PhonePe/Google Pay/Paytm/BHIM, PDF, A4, "print", "block / report" (the words WhatsApp itself shows), "STOP" (the reply customers type), "Save as PDF" (the phone's own menu word), and AI.
- **Message to customers:** every offer message ends with "हे मेसेज नको असतील तर STOP असं उत्तर द्या." The owner cannot remove this line. When a customer says no, the owner taps "संदेश बंद करा" and that customer moves to "नको म्हणाले" with no send button.
- **Nothing is sent by the app:** each "पाठवा" opens the owner's own WhatsApp with the message ready, and the owner presses send. It is free and uses no credit.
- **Website order message:** "नमस्कार {shop}, मला {item} ऑर्डर करायचं आहे." It goes to the shop's WhatsApp number (else its phone). Every website that is already public gets the button at once.
- **UPI:** the QR has no amount, so the customer types it. Before putting it on the counter, the page asks the owner to send ₹1 from another phone and check that their bank name shows.
- **Referral:** 20 free AI posts when a shop the owner told pays ₹1,049, at most 5 times a year. They count for that month, or for next month if the payment is in the last 10 days of the month. A code can be saved only before paying for setup. Codes have 6 letters/digits with no 0, O, 1 or I (e.g. K7P2QX).

## Changed (1)

The Home "तयार चित्रं" card now names the UPI QR.

| Key | Before | Now |
|---|---|---|
| `ready.homeHelp` | दरपत्रक, व्हिजिटिंग कार्ड, शुभेच्छा आणि review चा मेसेज, एका टॅपमध्ये तयार. | दरपत्रक, व्हिजिटिंग कार्ड, शुभेच्छा, review चा मेसेज आणि UPI पेमेंट QR, एका टॅपमध्ये तयार. |

English now: "Rate card, visiting card, greetings, a review message and a UPI payment QR, ready in one tap."

## Menu (2)

Pro sidebar and My Dukaan tiles.

| Key | English | Marathi |
|---|---|---|
| `nav.customers` | My customers | माझे ग्राहक |
| `nav.refer` | Tell a shop | मित्र दुकानदाराला सांगा |

## माझे ग्राहक: list, pick from the phone, Home card (25)

`{business}` is the shop name; `{n}` / `{m}` are numbers.

| Key | English | Marathi |
|---|---|---|
| `customers.title` | My customers | माझे ग्राहक |
| `customers.help` | Customers who said yes to getting your offers on WhatsApp. Send them an offer one by one, from your own WhatsApp. | ज्या ग्राहकांनी WhatsApp वर ऑफर घ्यायला 'हो' म्हटलं आहे, ते इथे. तुमच्याच WhatsApp वरून एकेकाला ऑफर पाठवा. |
| `customers.policy` | Add only people who said yes. If someone says "no" or "stop", tap "Stop messages" under their name. The app never sends anything by itself. | फक्त 'हो' म्हणणाऱ्यांनाच जोडा. कोणी 'नको' किंवा 'बंद करा' म्हटलं तर त्यांच्या नावाखाली 'संदेश बंद करा' दाबा. ॲप स्वतःहून कधीच कुणाला काही पाठवत नाही. |
| `customers.pick.title` | Pick from your phone | फोनमधून नावं निवडा |
| `customers.pick.help` | From the numbers saved in your phone, pick the customers who agreed to get your offers. | फोनमध्ये जतन केलेल्या नंबरमधून ऑफर घ्यायला तयार असलेले ग्राहक निवडा. |
| `customers.pick.open` | Open phone contacts | फोनमधले नंबर उघडा |
| `customers.pick.more` | Pick more | आणखी निवडा |
| `customers.pick.skipped` | {n} had no proper mobile number and were left out. | {n} जणांचा योग्य मोबाईल नंबर नव्हता, ते सोडले. |
| `customers.pick.tooMany` | You can save {n} at a time. Save these, then pick more. | एका वेळी {n} जण जतन होतात. हे जतन करा, मग आणखी निवडा. |
| `customers.pick.count` | Picked: {n} | निवडले: {n} |
| `customers.pick.remove` | Remove {name} | {name} काढा |
| `customers.pick.consent` | All these customers agreed to get offers and news from {business} on WhatsApp. | या सगळ्या ग्राहकांनी {business} कडून WhatsApp वर ऑफर व माहिती घ्यायला परवानगी दिली आहे. |
| `customers.pick.save` | Save {n} customers | {n} ग्राहक जतन करा |
| `customers.pick.saved` | {n} customers saved. | {n} ग्राहक जतन झाले. |
| `customers.pick.savedSome` | {n} customers saved. {m} were already in your list. | {n} ग्राहक जतन झाले. {m} आधीच यादीत होते. |
| `customers.pick.unsupported` | This phone or browser can't open your contacts. Add customers one by one below. (Chrome on Android can open contacts.) | या फोनवर किंवा ब्राउझरमध्ये नंबर उघडता येत नाहीत. खाली एकेक ग्राहक जोडा. (Android फोनवर Chrome मध्ये नंबर उघडतात.) |
| `customers.addOne` | Add one customer | एक ग्राहक जोडा |
| `customers.list` | Customer list · offers can go to {n} | ग्राहकांची यादी · {n} जणांना ऑफर पाठवता येते |
| `customers.saidNo` | Said no | नको म्हणाले |
| `customers.emptyHelp` | Pick customers from your phone, or add them one by one. | फोनमधून ग्राहक निवडा, किंवा एकेक जोडा. |
| `customers.add` | Add customers | ग्राहक जोडा |
| `customers.home.title` | Offers for your customers | ग्राहकांना ऑफर पाठवा |
| `customers.home.body` | {n} customers said yes to getting your offers on WhatsApp. | {n} ग्राहकांनी WhatsApp वर ऑफर घ्यायला 'हो' म्हटलं आहे. |
| `customers.home.empty` | Save your regular customers' numbers and send them offers on WhatsApp. Free. | नेहमीच्या ग्राहकांचे नंबर जतन करा आणि WhatsApp वर ऑफर पाठवा. मोफत. |
| `customers.home.send` | Send an offer | ऑफर पाठवा |

## ग्राहकांना ऑफर पाठवा (26)

`customers.send.piece.*` and `customers.send.optOutLine` go **inside the message to customers**. The STOP line is always added at the end.

| Key | English | Marathi |
|---|---|---|
| `customers.sendOffer` | Send an offer to {n} customers | {n} ग्राहकांना ऑफर पाठवा |
| `customers.send.title` | Send an offer | ऑफर पाठवा |
| `customers.send.help` | Write the message once. Then tap each customer: WhatsApp opens with the message ready and you press send. Free; the app sends nothing by itself. | मेसेज एकदा लिहा. मग एकेका ग्राहकासमोर दाबा: WhatsApp मेसेज तयार ठेवून उघडतं, तुम्ही पाठवा दाबा. मोफत; ॲप स्वतः काहीच पाठवत नाही. |
| `customers.send.emptyTitle` | No customers yet | अजून ग्राहक नाहीत |
| `customers.send.step1` | 1. Write the message | 1. मेसेज लिहा |
| `customers.send.addHelp` | Tap to add a ready line: | तयार ओळ जोडायला दाबा: |
| `customers.send.add.offer` | Offer line | ऑफरची ओळ |
| `customers.send.add.prices` | Today's prices | आजचे भाव |
| `customers.send.add.website` | Website link | वेबसाइटची लिंक |
| `customers.send.label` | Message | मेसेज |
| `customers.send.placeholder` | e.g. Diwali offer: 10% off on all seeds until Sunday. | उदा. दिवाळी ऑफर: रविवारपर्यंत सगळ्या बियाण्यांवर 10% सूट. |
| `customers.send.preview` | Your customer will see: | ग्राहकाला असं दिसेल: |
| `customers.send.step2` | 2. Send to each customer | 2. एकेका ग्राहकाला पाठवा |
| `customers.send.progress` | {done} of {total} done | {total} पैकी {done} झाले |
| `customers.send.howTo` | Tap "Send": WhatsApp opens with the message ready. Press send there, then come back here for the next customer. | 'पाठवा' दाबा: WhatsApp मध्ये मेसेज तयार दिसेल. तिथे पाठवा दाबा आणि पुढच्या ग्राहकासाठी इथे परत या. |
| `customers.send.writeFirst` | Write the message first. | आधी मेसेज लिहा. |
| `customers.send.to` | Send to {name} on WhatsApp | {name} यांना WhatsApp वर पाठवा |
| `customers.send.againTo` | Open WhatsApp for {name} again | {name} यांच्यासाठी WhatsApp पुन्हा उघडा |
| `customers.send.sent` | Done | झालं |
| `customers.send.send` | Send | पाठवा |
| `customers.send.startAgain` | Start again from the top | पुन्हा सुरुवातीपासून |
| `customers.send.caution` | Send only to people who said yes, and not too often (once or twice a week at most). If many people block or report your number, WhatsApp can stop it. | फक्त 'हो' म्हणणाऱ्यांनाच पाठवा, आणि फार वेळा नाही (आठवड्यात जास्तीत जास्त एक-दोनदा). खूप लोकांनी तुमचा नंबर block किंवा report केला तर WhatsApp तो बंद करू शकतं. |
| `customers.send.piece.offer` | Special offer at {shop}! | {shop} मध्ये खास ऑफर! |
| `customers.send.piece.pricesHeading` | Today's prices: | आजचे भाव: |
| `customers.send.piece.website` | See more: {url} | अधिक माहिती: {url} |
| `customers.send.optOutLine` | If you don't want these messages, reply STOP. | हे मेसेज नको असतील तर STOP असं उत्तर द्या. |

## Website order button (3)

`site.orderMessage` is the message the **website visitor** sends to the shop on WhatsApp. It is in the website's language.

| Key | English | Marathi |
|---|---|---|
| `site.order` | Order on WhatsApp | WhatsApp वर ऑर्डर करा |
| `site.orderAria` | Order {item} on WhatsApp | {item} WhatsApp वर ऑर्डर करा |
| `site.orderMessage` | Hello {shop}, I want to order: {item} | नमस्कार {shop}, मला {item} ऑर्डर करायचं आहे. |

## UPI पेमेंट QR (21)

`ready.upi.picture.*` is printed **on the QR picture** for the counter.

| Key | English | Marathi |
|---|---|---|
| `ready.upi.title` | UPI payment QR | UPI पेमेंट QR |
| `ready.upi.desc` | Scan-and-pay QR for your counter | काउंटरसाठी स्कॅन करून पैसे भरायचा QR |
| `ready.upi.help` | Customers scan it with any UPI app and the money goes straight to your bank. DukaanSathi never touches the money. | ग्राहक कोणत्याही UPI ॲपने स्कॅन करतात आणि पैसे थेट तुमच्या बँकेत जातात. DukaanSathi पैशांना हात लावत नाही. |
| `ready.upi.addTitle` | Save your UPI ID | तुमचा UPI ID जतन करा |
| `ready.upi.label` | UPI ID | UPI ID |
| `ready.upi.placeholder` | e.g. 9876543210@ybl | उदा. 9876543210@ybl |
| `ready.upi.where` | Open your profile in your UPI app (PhonePe, Google Pay, Paytm, BHIM). It looks like name@bank. | तुमच्या UPI ॲपमध्ये (PhonePe, Google Pay, Paytm, BHIM) प्रोफाइल उघडा. तो नाव@बँक असा दिसतो. |
| `ready.upi.save` | Save UPI ID | UPI ID जतन करा |
| `ready.upi.remove` | Remove UPI ID | UPI ID काढा |
| `ready.upi.saved` | UPI ID saved. | UPI ID जतन झाला. |
| `ready.upi.removed` | UPI ID removed. | UPI ID काढला. |
| `ready.upi.invalid` | This doesn't look like a UPI ID. It looks like name@bank, e.g. 9876543210@ybl. | हा UPI ID वाटत नाही. तो नाव@बँक असा असतो, उदा. 9876543210@ybl. |
| `ready.upi.checkTitle` | Check it first with ₹1 | आधी ₹1 पाठवून तपासा |
| `ready.upi.checkBody` | Before putting it on the counter, scan this QR from another phone and send ₹1. Check that your name (as in the bank) shows and that the ₹1 reaches your bank. UPI ID: {id} | काउंटरवर लावण्याआधी दुसऱ्या फोनने हा QR स्कॅन करून ₹1 पाठवा. तुमचं (बँकेतलं) नाव दिसतं का आणि ₹1 तुमच्या बँकेत आला का ते पाहा. UPI ID: {id} |
| `ready.upi.change` | Change UPI ID | UPI ID बदला |
| `ready.upi.print` | Print on A4 | A4 वर print करा |
| `ready.upi.printHelp` | Choose your printer in the menu. "Save as PDF" in the same menu makes a PDF to print at a shop. | मेनूमध्ये प्रिंटर निवडा. याच मेनूमध्ये "Save as PDF" निवडून दुकानात छापायला PDF पण बनवता येईल. |
| `ready.upi.printNow` | Print | Print करा |
| `ready.upi.alt` | UPI payment QR for {id} | {id} साठी UPI पेमेंट QR |
| `ready.upi.picture.title` | Scan and pay | स्कॅन करा, पैसे भरा |
| `ready.upi.picture.apps` | PhonePe · Google Pay · Paytm · BHIM · any UPI app | PhonePe · Google Pay · Paytm · BHIM · कोणतंही UPI ॲप |

## मित्र दुकानदाराला सांगा (30)

`refer.shareText` is the WhatsApp message the owner sends to another shop owner. `{price}` = ₹1,049 (from the database), `{credits}` = 20, `{max}` = 5, `{days}` = 10.

| Key | English | Marathi |
|---|---|---|
| `refer.title` | Tell a shop | मित्र दुकानदाराला सांगा |
| `refer.help` | Know a shop owner who would like DukaanSathi? Send them your link. When their shop pays for setup, you get free AI posts. | DukaanSathi आवडेल असा ओळखीचा दुकानदार आहे? त्यांना तुमची लिंक पाठवा. त्यांच्या दुकानाने सेटअपचे पैसे भरले की तुम्हाला मोफत AI पोस्ट मिळतात. |
| `refer.unavailable` | This page couldn't load right now. Please try again in a little while. | हे पान आत्ता उघडलं नाही. थोड्या वेळाने पुन्हा प्रयत्न करा. |
| `refer.rulesTitle` | What you get | तुम्हाला काय मिळतं |
| `refer.ruleReward` | When a shop you told pays the {price} setup, you get {credits} free AI posts. | तुम्ही सांगितलेल्या दुकानाने {price} चा सेटअप भरला की तुम्हाला {credits} मोफत AI पोस्ट. |
| `refer.ruleRewardNoPrice` | When a shop you told pays for setup, you get {credits} free AI posts. | तुम्ही सांगितलेल्या दुकानाने सेटअपचे पैसे भरले की तुम्हाला {credits} मोफत AI पोस्ट. |
| `refer.ruleLimit` | Up to {max} times a year. | वर्षात जास्तीत जास्त {max} वेळा. |
| `refer.ruleMonth` | The posts are for that month. If they pay in the last {days} days of the month, the posts are for next month. | पोस्ट त्याच महिन्यासाठी असतात. महिन्याच्या शेवटच्या {days} दिवसांत पैसे भरले तर पुढच्या महिन्यासाठी. |
| `refer.yourCode` | Your code | तुमचा कोड |
| `refer.codeHelp` | Your friend can open your link, or type this code in DukaanSathi under "Tell a shop" before paying for setup. | मित्र तुमची लिंक उघडू शकतात, किंवा सेटअपचे पैसे भरण्याआधी DukaanSathi मध्ये 'मित्र दुकानदाराला सांगा' इथे हा कोड लिहू शकतात. |
| `refer.shareWhatsApp` | Send on WhatsApp | WhatsApp वर पाठवा |
| `refer.copyLink` | Copy link | लिंक कॉपी करा |
| `refer.shareText` | For your shop's daily posts, website and Google listing, try DukaanSathi: {link} | दुकानाच्या रोजच्या पोस्ट, वेबसाइट आणि Google वर दिसण्यासाठी DukaanSathi वापरून पाहा: {link} |
| `refer.countsTitle` | Shops you told | तुम्ही सांगितलेली दुकानं |
| `refer.joined` | Joined | जोडली गेली |
| `refer.paid` | Paid setup | सेटअप भरला |
| `refer.thisYear` | Rewards this year | या वर्षीची बक्षिसं |
| `refer.creditsThisYear` | Free posts this year | या वर्षी मोफत पोस्ट |
| `refer.limitReached` | You've reached this year's limit. Thank you! Shops you tell can still join. | या वर्षीची मर्यादा पूर्ण झाली. धन्यवाद! तुम्ही सांगितलेली दुकानं तरीही जोडली जाऊ शकतात. |
| `refer.recorded` | The shop that told you about DukaanSathi is saved. Thank you! | तुम्हाला DukaanSathi बद्दल सांगणाऱ्या दुकानाची नोंद झाली आहे. धन्यवाद! |
| `refer.claim.title` | Did a shop tell you about DukaanSathi? | तुम्हाला DukaanSathi बद्दल कोणी सांगितलं? |
| `refer.claim.help` | Type their code before you pay for setup. They get the reward; it costs you nothing extra. | सेटअपचे पैसे भरण्याआधी त्यांचा कोड लिहा. बक्षीस त्यांना मिळतं; तुम्हाला काहीच जास्त लागत नाही. |
| `refer.claim.label` | Their code | त्यांचा कोड |
| `refer.claim.placeholder` | e.g. K7P2QX | उदा. K7P2QX |
| `refer.claim.save` | Save code | कोड जतन करा |
| `refer.claim.done` | Saved. Thank you! | नोंद झाली. धन्यवाद! |
| `refer.claim.already` | A code is already saved for your shop. | तुमच्या दुकानासाठी कोड आधीच नोंदला आहे. |
| `refer.claim.own` | This is your own code. Type the code of the shop that told you. | हा तुमचाच कोड आहे. तुम्हाला सांगणाऱ्या दुकानाचा कोड लिहा. |
| `refer.claim.invalid` | This code is not right. It has 6 letters and numbers, e.g. K7P2QX. | हा कोड बरोबर नाही. त्यात 6 अक्षरं आणि आकडे असतात, उदा. K7P2QX. |
| `refer.claim.tooLate` | A code can be saved only before paying for setup. | कोड फक्त सेटअपचे पैसे भरण्याआधीच नोंदता येतो. |
