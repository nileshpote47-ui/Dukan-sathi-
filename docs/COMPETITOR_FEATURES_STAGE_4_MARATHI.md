# Competitor features stage 4 — Marathi words for the owner to approve

**Status: approved by the owner on 2026-12-12** ("ho").

These are every Marathi string that stage 4 adds: the "ऑफरसाठी जोडा" QR and customer birthdays. Hindi follows the same words (`lib/i18n/messages/hi.ts`). Words in `{curly brackets}` are filled in by the app.

Totals: **58 new, 1 changed** (`ready.homeHelp`, below).

## Points for the owner to check

- **Customer's message from the QR:** "नमस्कार {shop}, मला तुमच्या ऑफर WhatsApp वर पाठवा." The customer sends it from their own WhatsApp to the shop's number; that message is their yes. The owner then adds them in "माझे ग्राहक" and chooses "त्यांनी WhatsApp वर मेसेज केला".
- **No number, no QR:** the QR uses the shop's WhatsApp number, else its phone. Without either, the page asks to add one.
- **The QR was checked:** the Marathi and English pictures were read back by a QR reader, also when shrunk to 30%, and give exactly the WhatsApp link with the message. The Marathi message makes the QR denser than the English one; it is easy to scan on the phone picture and on the A4 print.
- **Birthday:** only the day and month, never the year. Optional. 29 February is remembered on 28 February in other years.
- **Wish:** "{name}, वाढदिवसाच्या हार्दिक शुभेच्छा! तुमचं येणारं वर्ष आनंदाचं आणि आरोग्याचं जावो. — {shop}". No STOP line, no offer, no price. Customers who said no ("नको म्हणाले") get no wish and do not show on Home.
- **Picture:** one picture for everyone ("वाढदिवसाच्या हार्दिक शुभेच्छा!" + the line + the shop name), without the customer's name.
- **Reminder:** only on the day, on Home. The birthdays page also lists the next 7 days.
- **Nothing is sent by the app:** each "शुभेच्छा पाठवा" opens the owner's own WhatsApp with the wish ready. Free, no credit.
- **English words kept:** WhatsApp, QR, A4, "print", STOP, status.

## Changed (1)

The Home "तयार चित्रं" card now names the join QR.

| Key | Before | Now |
|---|---|---|
| `ready.homeHelp` | दरपत्रक, व्हिजिटिंग कार्ड, शुभेच्छा, review चा मेसेज आणि UPI पेमेंट QR, एका टॅपमध्ये तयार. | दरपत्रक, व्हिजिटिंग कार्ड, शुभेच्छा, review चा मेसेज, UPI पेमेंट QR आणि ऑफरसाठी जोडा QR, एका टॅपमध्ये तयार. |

English now: "Rate card, visiting card, greetings, a review message, a UPI payment QR and a QR to join for offers, ready in one tap."

## ऑफरसाठी जोडा QR (ready pictures, sixth tool) (14)

`{shop}` is the shop name; `{question}`, `{answer}` and `{stop}` are filled in with the customer form's own words ("त्यांनी संमती कशी दिली?", "त्यांनी WhatsApp वर मेसेज केला", "संदेश बंद करा"), so the steps always match the form.

| Key | English | Marathi |
|---|---|---|
| `ready.join.title` | QR to join for offers | ऑफरसाठी जोडा QR |
| `ready.join.desc` | Customers scan it to get your offers on WhatsApp | ग्राहक स्कॅन करून WhatsApp वर तुमच्या ऑफरसाठी जोडतात |
| `ready.join.help` | Put it on your counter. A customer scans it and WhatsApp opens with a message to you asking for your offers. When they send it, they have said yes. | हा QR काउंटरवर लावा. ग्राहकाने स्कॅन केला की WhatsApp मध्ये तुम्हाला "ऑफर पाठवा" असा मेसेज तयार दिसतो. त्यांनी तो पाठवला, म्हणजे त्यांनी 'हो' म्हटलं. |
| `ready.join.messageTitle` | The message your customer sends you | ग्राहक तुम्हाला हा मेसेज पाठवेल |
| `ready.join.nextTitle` | When the message comes | मेसेज आला की |
| `ready.join.next1` | Save the customer's number in your phone. | ग्राहकाचा नंबर फोनमध्ये जतन करा. |
| `ready.join.next2` | In "My customers", add them. For "{question}" choose "{answer}". | 'माझे ग्राहक' मध्ये त्यांना जोडा. "{question}" मध्ये "{answer}" निवडा. |
| `ready.join.next3` | Then send them offers from "My customers". If they reply STOP, tap "{stop}" under their name. | मग 'माझे ग्राहक' मधून त्यांना ऑफर पाठवा. त्यांनी STOP लिहिलं तर त्यांच्या नावाखाली '{stop}' दाबा. |
| `ready.join.toCustomers` | Open My customers | माझे ग्राहक उघडा |
| `ready.join.noNumber` | Add your WhatsApp number first | आधी तुमचा WhatsApp नंबर जोडा |
| `ready.join.noNumberHelp` | The QR sends the customer's message to your shop's WhatsApp number (or phone number). Save it in your shop details. | QR ग्राहकाचा मेसेज तुमच्या दुकानाच्या WhatsApp नंबरवर (तो नसेल तर फोन नंबरवर) पाठवतो. तो दुकानाच्या माहितीत जतन करा. |
| `ready.join.addNumber` | Add number | नंबर जोडा |
| `ready.join.print` | Print on A4 | A4 वर print करा |
| `ready.join.alt` | QR to join {shop}'s WhatsApp offers | {shop} च्या WhatsApp ऑफरसाठी जोडायचा QR |

## On the QR picture and in the customer's message (4)

Written in the shop's post language, because customers read them. `{number}` is the shop's WhatsApp number (else its phone), e.g. "98220 12345".

| Key | English | Marathi |
|---|---|---|
| `ready.join.message` | Hello {shop}, please send me your offers on WhatsApp. | नमस्कार {shop}, मला तुमच्या ऑफर WhatsApp वर पाठवा. |
| `ready.join.picture.title` | Scan for offers | ऑफरसाठी स्कॅन करा |
| `ready.join.picture.number` | WhatsApp: {number} | WhatsApp: {number} |
| `ready.join.picture.help` | Scan with your phone camera and send the message | फोनच्या कॅमेऱ्याने स्कॅन करा आणि मेसेज पाठवा |

## माझे ग्राहक: more customers, change name or birthday (6)

| Key | English | Marathi |
|---|---|---|
| `customers.grow.title` | Get more customers | आणखी ग्राहक जोडा |
| `customers.grow.help` | Put the "join for offers" QR on your counter. Customers scan it and message you on WhatsApp: that message is their yes. | काउंटरवर "ऑफरसाठी जोडा" QR लावा. ग्राहक स्कॅन करून तुम्हाला WhatsApp वर मेसेज करतात: तो मेसेज म्हणजेच त्यांचं 'हो'. |
| `customers.grow.open` | Open the QR | QR उघडा |
| `customers.edit.open` | Change name or birthday | नाव किंवा वाढदिवस बदला |
| `customers.edit.save` | Save | जतन करा |
| `customers.edit.saved` | Saved. | जतन झालं. |

## Birthday: in the customer form and the list (9)

`{date}` is the day and month, e.g. "15 ऑगस्ट" (no year). `{names}` are the customers' names.

| Key | English | Marathi |
|---|---|---|
| `customers.bday.label` | Birthday (if you like) | वाढदिवस (हवं असेल तर) |
| `customers.bday.day` | Day | दिवस |
| `customers.bday.month` | Month | महिना |
| `customers.bday.both` | Choose both the day and the month. | दिवस आणि महिना दोन्ही निवडा. |
| `customers.bday.invalid` | This date doesn't exist. Check the day and month. | ही तारीख नसते. दिवस आणि महिना तपासा. |
| `customers.bday.noYear` | Only the day and month. The year is not asked. | फक्त दिवस आणि महिना. वर्ष विचारत नाही. |
| `customers.bday.on` | Birthday: {date} | वाढदिवस: {date} |
| `customers.bday.link` | Birthdays | वाढदिवस |
| `customers.bday.todayBanner` | Birthday today: {names}. Send wishes | आज वाढदिवस: {names}. शुभेच्छा पाठवा |

## ग्राहकांचे वाढदिवस page (18)

`{name}` is the customer's name, `{shop}` the shop name, `{n}` the number of days (7) and `{edit}` the words "नाव किंवा वाढदिवस बदला".

| Key | English | Marathi |
|---|---|---|
| `customers.bday.title` | Customer birthdays | ग्राहकांचे वाढदिवस |
| `customers.bday.help` | Send birthday wishes from your own WhatsApp. Only the day and month are kept, never the year. | तुमच्याच WhatsApp वरून वाढदिवसाच्या शुभेच्छा पाठवा. फक्त दिवस आणि महिना जतन होतो, वर्ष कधीच नाही. |
| `customers.bday.todayTitle` | Birthdays today | आजचे वाढदिवस |
| `customers.bday.todayNone` | No customer has a birthday today. | आज कुठल्याही ग्राहकाचा वाढदिवस नाही. |
| `customers.bday.howTo` | Tap "Send wishes": WhatsApp opens with the wish ready. Press send there, then come back here. | 'शुभेच्छा पाठवा' दाबा: WhatsApp मध्ये शुभेच्छा तयार दिसतील. तिथे पाठवा दाबा आणि इथे परत या. |
| `customers.bday.send` | Send wishes | शुभेच्छा पाठवा |
| `customers.bday.sendTo` | Send birthday wishes to {name} on WhatsApp | {name} यांना WhatsApp वर वाढदिवसाच्या शुभेच्छा पाठवा |
| `customers.bday.sent` | Done | झालं |
| `customers.bday.againTo` | Open WhatsApp for {name} again | {name} यांच्यासाठी WhatsApp पुन्हा उघडा |
| `customers.bday.pictureTitle` | Birthday picture | वाढदिवसाचं चित्र |
| `customers.bday.pictureHelp` | One picture for everyone, with your shop's name. Send it after the wish or put it on your status. | सगळ्यांसाठी एकच चित्र, तुमच्या दुकानाच्या नावासह. शुभेच्छांनंतर पाठवा किंवा status ला ठेवा. |
| `customers.bday.pictureAlt` | Birthday wishes picture from {shop} | {shop} कडून वाढदिवसाच्या शुभेच्छांचं चित्र |
| `customers.bday.upcomingTitle` | Next {n} days | पुढचे {n} दिवस |
| `customers.bday.upcomingNone` | No birthdays in the next {n} days. | पुढच्या {n} दिवसांत कुणाचा वाढदिवस नाही. |
| `customers.bday.tomorrow` | Tomorrow | उद्या |
| `customers.bday.emptyTitle` | No birthdays saved yet | अजून एकही वाढदिवस जतन नाही |
| `customers.bday.emptyHelp` | In "My customers", tap "{edit}" under a customer and choose the day and month. | 'माझे ग्राहक' मध्ये ग्राहकाच्या नावाखाली '{edit}' दाबा आणि दिवस व महिना निवडा. |
| `customers.bday.toList` | Open My customers | माझे ग्राहक उघडा |

## The birthday wish (WhatsApp message) and the picture (4)

Written in the shop's post language. There is no STOP line, no offer and no price (owner's decision). A customer saved without a name (only a number) gets the wish without a name. The picture is the same for everyone and has no customer name.

| Key | English | Marathi |
|---|---|---|
| `customers.bday.message` | Happy birthday, {name}! Wishing you a happy, healthy year ahead. — {shop} | {name}, वाढदिवसाच्या हार्दिक शुभेच्छा! तुमचं येणारं वर्ष आनंदाचं आणि आरोग्याचं जावो. — {shop} |
| `customers.bday.messageNoName` | Happy birthday! Wishing you a happy, healthy year ahead. — {shop} | वाढदिवसाच्या हार्दिक शुभेच्छा! तुमचं येणारं वर्ष आनंदाचं आणि आरोग्याचं जावो. — {shop} |
| `customers.bday.picture.title` | Happy Birthday! | वाढदिवसाच्या हार्दिक शुभेच्छा! |
| `customers.bday.picture.line` | Wishing you a year full of happiness and good health. | तुमचं येणारं वर्ष आनंदाचं आणि आरोग्याचं जावो. |

## Home card (on the birthday only) (3)

`{names}` are up to 3 names; `{n}` is how many more.

| Key | English | Marathi |
|---|---|---|
| `customers.bday.home.title` | Birthday today | आज वाढदिवस |
| `customers.bday.home.more` | {names} and {n} more | {names} आणि आणखी {n} |
| `customers.bday.home.send` | Send wishes | शुभेच्छा पाठवा |
