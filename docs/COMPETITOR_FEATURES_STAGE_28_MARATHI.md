# Competitor features stage 28 — Marathi words for "शेवटची भेट" (a customer's last visit)

**Status: written on the owner's standing go-ahead ("dont ask me do on your own", 2026-12-16); the owner can ask for
any word to be changed.**

Every Marathi string that stage 28 adds or changes. Hindi follows the same words (`lib/i18n/messages/hi.ts`).

Totals: **19 new, 3 changed.**

## Points for the owner to check

- **"आज आले"** (Hindi "आज आए") is the one-tap button. It uses the respectful plural, like the rest of "माझे ग्राहक".
- **"शेवटची भेट"** is the name used everywhere (the line under each customer, the file column, the edit form link).
- **"बरेच दिवस आले नाहीत"** is the badge for 30+ days, and **"30+ दिवस न आलेले"** is the chip.
- Dates in the lines are written like the other dates on "माझे ग्राहक" (for example "शेवटची भेट: 45 दिवसांपूर्वी
  (१ नोव्हें, २०२६)").

## Changed words (3)

| Key | Before (Marathi) | Now (English) | Now (Marathi) | Now (Hindi) |
|---|---|---|---|---|
| `customers.edit.open` | नाव, गट किंवा वाढदिवस बदला | Change name, group, birthday or last visit | नाव, गट, वाढदिवस किंवा शेवटची भेट बदला | नाम, समूह, जन्मदिन या पिछली बार आने का दिन बदलें |
| `customers.file.download.help` | {n} ग्राहक: नाव, नंबर, गट, वाढदिवस, मेसेज हवेत का आणि होकार कसा दिला. … | {n} customers: name, number, group, birthday, last visit, whether they want messages and how they agreed. Opens in Excel or Google Sheets. | {n} ग्राहक: नाव, नंबर, गट, वाढदिवस, शेवटची भेट, मेसेज हवेत का आणि होकार कसा दिला. फाइल Excel किंवा Google Sheets मध्ये उघडते. | {n} ग्राहक: नाम, नंबर, समूह, जन्मदिन, पिछली बार आने का दिन, मैसेज चाहिए या नहीं और सहमति कैसे दी। फ़ाइल Excel या Google Sheets में खुलती है। |
| `customers.file.add.step1` | … गट आणि वाढदिवस हवे असतील तर खालची नमुना फाइल वापरा. | In Excel or Google Sheets, write the name in the first column and the mobile number in the second. For groups, birthdays and last visits, use the sample file below. | Excel किंवा Google Sheets मध्ये पहिल्या कॉलममध्ये नाव आणि दुसऱ्यात मोबाईल नंबर लिहा. गट, वाढदिवस आणि शेवटची भेट हवी असेल तर खालची नमुना फाइल वापरा. | Excel या Google Sheets में पहले कॉलम में नाम और दूसरे में मोबाइल नंबर लिखें। समूह, जन्मदिन और पिछली बार आने के दिन के लिए नीचे की नमूना फ़ाइल इस्तेमाल करें। |

## New words (19)

| Key | English | Marathi | Hindi |
|---|---|---|---|
| `customers.visit.today` | Last came: today | शेवटची भेट: आज | पिछली बार आए: आज |
| `customers.visit.yesterday` | Last came: yesterday | शेवटची भेट: काल | पिछली बार आए: कल |
| `customers.visit.daysAgo` | Last came: {n} days ago ({date}) | शेवटची भेट: {n} दिवसांपूर्वी ({date}) | पिछली बार आए: {n} दिन पहले ({date}) |
| `customers.visit.on` | Last came: {date} | शेवटची भेट: {date} | पिछली बार आए: {date} |
| `customers.visit.away` | Not come for a long time | बरेच दिवस आले नाहीत | काफ़ी दिनों से नहीं आए |
| `customers.visit.mark` | Came today | आज आले | आज आए |
| `customers.visit.markFor` | {name} came today | {name} आज आले | {name} आज आए |
| `customers.visit.marked` | Today's visit noted. | आजची भेट नोंदवली. | आज का आना दर्ज किया। |
| `customers.visit.label` | Last came to the shop | दुकानात शेवटचे कधी आले | दुकान पर पिछली बार कब आए |
| `customers.visit.help` | The day this customer last came to your shop. Leave it empty if you do not know. | हे ग्राहक दुकानात शेवटचे कधी आले तो दिवस. माहीत नसेल तर रिकामं ठेवा. | यह ग्राहक आपकी दुकान पर पिछली बार किस दिन आए। पता न हो तो ख़ाली छोड़ें। |
| `customers.visit.clear` | Remove the date | तारीख काढा | तारीख हटाएँ |
| `customers.visit.invalid` | Choose a day from 2020 until today. | 2020 पासून आजपर्यंतचा दिवस निवडा. | 2020 से आज तक का कोई दिन चुनें। |
| `customers.visit.tip` | When a customer comes to the shop, tap “Came today”. Then you can see who has not come for a long time. | ग्राहक दुकानात आले की “आज आले” दाबा. मग बरेच दिवस कोण आले नाही ते दिसेल. | ग्राहक दुकान पर आएँ तो “आज आए” दबाएँ। फिर दिखेगा कि कौन काफ़ी दिनों से नहीं आया। |
| `customers.away.chip` | Not come in {days}+ days ({n}) | {days}+ दिवस न आलेले ({n}) | {days}+ दिन से नहीं आए ({n}) |
| `customers.away.banner` | {n} customers have not come for {days} days or more. Invite them back with an offer. | {n} ग्राहक {days} किंवा जास्त दिवस आले नाहीत. ऑफर पाठवून त्यांना परत बोलवा. | {n} ग्राहक {days} या ज़्यादा दिनों से नहीं आए। ऑफ़र भेजकर उन्हें फिर बुलाएँ। |
| `customers.away.help` | Customers whose last noted visit was {days} or more days ago. Customers whose visits you have not noted are not here. | ज्यांची शेवटची नोंदवलेली भेट {days} किंवा जास्त दिवसांपूर्वीची आहे ते ग्राहक. ज्यांची भेट नोंदवली नाही ते इथे नाहीत. | जिनका पिछला दर्ज आना {days} या ज़्यादा दिन पहले का है, वे ग्राहक। जिनका आना आपने दर्ज नहीं किया, वे यहाँ नहीं हैं। |
| `customers.away.sendTo` | Send them an offer ({n}) | त्यांना ऑफर पाठवा ({n}) | उन्हें ऑफ़र भेजें ({n}) |
| `customers.file.col.lastVisit` | Last visit | शेवटची भेट | पिछली बार आए |
| `customers.file.note.badVisit` | {n} customers' last visit could not be read (write it like 2026-12-16 or 16-12-2026, not after today); they will be added without one. | {n} ग्राहकांची शेवटची भेट समजली नाही (2026-12-16 किंवा 16-12-2026 अशी लिहा, आजनंतरची नको), ते शेवटच्या भेटीशिवाय जोडले जातील. | {n} ग्राहकों का पिछली बार आने का दिन समझ नहीं आया (2026-12-16 या 16-12-2026 जैसा लिखें, आज के बाद का नहीं), उन्हें उसके बिना जोड़ा जाएगा। |

The Privacy Policy's English text (the binding part) now also names, for customers the owner adds, "their group,
birthday (day and month, no year) and the day they last came to your shop (only the date, nothing else about the
visit)". The short Marathi/Hindi summary at the top of that page is unchanged (it already speaks of the details the
app keeps in general).
