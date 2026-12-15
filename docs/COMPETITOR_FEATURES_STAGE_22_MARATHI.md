# Competitor features stage 22 — Marathi words for "Excel / CSV फाइल"

**Status: written on the owner's standing go-ahead ("dont ask me do on your own", 2026-12-15); the owner can ask for
any word to be changed.**

Every Marathi string that stage 22 adds (the customer list as a CSV file on "माझे ग्राहक"). Hindi follows the same
words (`lib/i18n/messages/hi.ts`). The page reuses words that were already approved: "त्यांनी संमती कशी दिली?" and its
choices, the consent tick ("या सगळ्या ग्राहकांनी … परवानगी दिली आहे"), "गट: {name}" and "{name} काढा".

Totals: **48 new, 0 changed.**

## Points for the owner to check

- **"Excel / CSV फाइल"** — the card and page title keep "Excel" and "CSV" in English letters, the way they appear on
  the phone and in Excel/Google Sheets menus. The steps quote the English menu names ("Save As → CSV UTF-8",
  "File → Download → CSV") because that is what the owner sees in those apps.
- **"फाइल"** (Hindi **"फ़ाइल"**), **"डाउनलोड"**, **"मोबाईल"** — the spellings already used in the app.
- **"मेसेज हवेत?" — "हो" / "नाही"** is the column in the download; a "नाही" (or "No", "नहीं") in a file means the customer
  is never added.
- **"फक्त ज्या ग्राहकांनी ऑफर घ्यायला होकार दिला आहे, तेच जोडा."** — shown before choosing a file.
- **"या फाइलमध्ये ग्राहकांचे मोबाईल नंबर आहेत. ती जपून ठेवा आणि कोणालाही पाठवू नका."** — shown next to the download.
- **The list-full message names 500** in the words (the server's message cannot carry a number); a unit test keeps it
  equal to the real limit.
- **Counts** ("{n} ओळींमध्ये…", "{n} ग्राहक…") use one form for one and many, as elsewhere in the app.

## New words (48)

| Key | English | Marathi | Hindi |
|---|---|---|---|
| `customers.file.cardTitle` | Excel / CSV file | Excel / CSV फाइल | Excel / CSV फ़ाइल |
| `customers.file.cardHelp` | Download your customer list to your phone, or add many customers at once from a file. | ग्राहकांची यादी फोनवर डाउनलोड करा, किंवा फाइलमधून एकदम अनेक ग्राहक जोडा. | ग्राहकों की सूची फ़ोन पर डाउनलोड करें, या फ़ाइल से एक साथ कई ग्राहक जोड़ें। |
| `customers.file.title` | Excel / CSV file | Excel / CSV फाइल | Excel / CSV फ़ाइल |
| `customers.file.help` | Keep your customer list safe as a file, or add many customers at once from a list in Excel or Google Sheets. | ग्राहकांची यादी फाइल म्हणून जपून ठेवा, किंवा Excel / Google Sheets मधल्या यादीतून एकदम अनेक ग्राहक जोडा. | ग्राहकों की सूची फ़ाइल के रूप में संभालकर रखें, या Excel / Google Sheets की सूची से एक साथ कई ग्राहक जोड़ें। |
| `customers.file.download.title` | Download the list | यादी डाउनलोड करा | सूची डाउनलोड करें |
| `customers.file.download.help` | {n} customers: name, number, group, birthday, whether they want messages and how they agreed. Opens in Excel or Google Sheets. | {n} ग्राहक: नाव, नंबर, गट, वाढदिवस, मेसेज हवेत का आणि होकार कसा दिला. फाइल Excel किंवा Google Sheets मध्ये उघडते. | {n} ग्राहक: नाम, नंबर, समूह, जन्मदिन, मैसेज चाहिए या नहीं और सहमति कैसे दी। फ़ाइल Excel या Google Sheets में खुलती है। |
| `customers.file.download.button` | Download the list (CSV) | यादी डाउनलोड करा (CSV) | सूची डाउनलोड करें (CSV) |
| `customers.file.download.empty` | Nobody is in your list yet. Add customers first. | यादीत अजून कोणी नाही. आधी ग्राहक जोडा. | सूची में अभी कोई नहीं है। पहले ग्राहक जोड़ें। |
| `customers.file.download.private` | This file has your customers' mobile numbers. Keep it safe and do not send it to anyone. | या फाइलमध्ये ग्राहकांचे मोबाईल नंबर आहेत. ती जपून ठेवा आणि कोणालाही पाठवू नका. | इस फ़ाइल में ग्राहकों के मोबाइल नंबर हैं। इसे संभालकर रखें और किसी को न भेजें। |
| `customers.file.add.title` | Add customers from a file | फाइलमधून ग्राहक जोडा | फ़ाइल से ग्राहक जोड़ें |
| `customers.file.add.step1` | In Excel or Google Sheets, write the name in the first column and the mobile number in the second. For groups and birthdays, use the sample file below. | Excel किंवा Google Sheets मध्ये पहिल्या कॉलममध्ये नाव आणि दुसऱ्यात मोबाईल नंबर लिहा. गट आणि वाढदिवस हवे असतील तर खालची नमुना फाइल वापरा. | Excel या Google Sheets में पहले कॉलम में नाम और दूसरे में मोबाइल नंबर लिखें। समूह और जन्मदिन के लिए नीचे की नमूना फ़ाइल इस्तेमाल करें। |
| `customers.file.add.step2` | Save it with “Save As → CSV UTF-8” in Excel, or “File → Download → CSV” in Google Sheets. | Excel मध्ये “Save As → CSV UTF-8” ने, किंवा Google Sheets मध्ये “File → Download → CSV” ने फाइल जतन करा. | Excel में “Save As → CSV UTF-8” से, या Google Sheets में “File → Download → CSV” से फ़ाइल सेव करें। |
| `customers.file.add.step3` | Choose that file below, check the list and add. | खाली ती फाइल निवडा, यादी तपासा आणि जोडा. | नीचे वह फ़ाइल चुनें, सूची जाँचें और जोड़ें। |
| `customers.file.add.sample` | Download an empty sample file | रिकामी नमुना फाइल डाउनलोड करा | खाली नमूना फ़ाइल डाउनलोड करें |
| `customers.file.add.onlyAgreed` | Add only customers who agreed to get your offers. | फक्त ज्या ग्राहकांनी ऑफर घ्यायला होकार दिला आहे, तेच जोडा. | सिर्फ़ उन्हीं ग्राहकों को जोड़ें जिन्होंने ऑफ़र लेने की सहमति दी है। |
| `customers.file.add.choose` | Choose a CSV file | CSV फाइल निवडा | CSV फ़ाइल चुनें |
| `customers.file.add.chooseAgain` | Choose another file | दुसरी फाइल निवडा | दूसरी फ़ाइल चुनें |
| `customers.file.error.tooBig` | This file is too big. Files up to {max} KB work. | ही फाइल खूप मोठी आहे. {max} KB पर्यंतची फाइल चालते. | यह फ़ाइल बहुत बड़ी है। {max} KB तक की फ़ाइल चलती है। |
| `customers.file.error.spreadsheet` | This is an Excel file. Save it as “CSV” in Excel or Google Sheets and choose that file. | ही Excel फाइल आहे. Excel किंवा Google Sheets मध्ये ती “CSV” म्हणून जतन करा आणि ती फाइल निवडा. | यह Excel फ़ाइल है। Excel या Google Sheets में इसे “CSV” के रूप में सेव करें और वह फ़ाइल चुनें। |
| `customers.file.error.unreadable` | This file could not be read. Choose a CSV file. | ही फाइल वाचता आली नाही. CSV फाइल निवडा. | यह फ़ाइल पढ़ी नहीं जा सकी। CSV फ़ाइल चुनें। |
| `customers.file.error.none` | No new customer to add was found in this file. | या फाइलमध्ये जोडण्यासारखा एकही नवीन ग्राहक सापडला नाही. | इस फ़ाइल में जोड़ने लायक कोई नया ग्राहक नहीं मिला। |
| `customers.file.error.groups` | This file has {n} new groups. A shop can have at most {max} groups (you have {have}). Use fewer groups in the file and choose it again. | या फाइलमध्ये {n} नवीन गट आहेत. एका दुकानात जास्तीत जास्त {max} गट होतात (आत्ता {have} आहेत). फाइलमधले गट कमी करा आणि ती पुन्हा निवडा. | इस फ़ाइल में {n} नए समूह हैं। एक दुकान में ज़्यादा से ज़्यादा {max} समूह हो सकते हैं (अभी {have} हैं)। फ़ाइल में समूह कम करें और उसे फिर से चुनें। |
| `customers.file.full` | “My customers” can hold at most 500 customers. The list is full, so no more can be added. | “माझे ग्राहक” मध्ये जास्तीत जास्त 500 ग्राहक ठेवता येतात. यादी भरली आहे, म्हणून आणखी जोडता येत नाहीत. | “मेरे ग्राहक” में ज़्यादा से ज़्यादा 500 ग्राहक रखे जा सकते हैं। सूची भर गई है, इसलिए और नहीं जोड़े जा सकते। |
| `customers.file.notes` | About the file | फाइलबद्दल | फ़ाइल के बारे में |
| `customers.file.note.badPhone` | {n} rows had no proper mobile number (row {rows}) and were left out. | {n} ओळींमध्ये योग्य मोबाईल नंबर नव्हता (ओळ {rows}), त्या सोडल्या. | {n} पंक्तियों में सही मोबाइल नंबर नहीं था (पंक्ति {rows}), उन्हें छोड़ दिया। |
| `customers.file.note.repeated` | {n} numbers were in the file more than once; each was taken once. | {n} नंबर फाइलमध्ये पुन्हा आले होते, प्रत्येक एकदाच घेतला. | {n} नंबर फ़ाइल में एक से ज़्यादा बार थे, हर एक को एक बार लिया। |
| `customers.file.note.inList` | {n} customers are already in your list. Nothing about them changes. | {n} ग्राहक आधीच यादीत आहेत. त्यांच्यात काही बदलणार नाही. | {n} ग्राहक पहले से सूची में हैं। उनमें कुछ नहीं बदलेगा। |
| `customers.file.note.saidNo` | {n} customers are marked “No” (no messages), so they were not added. | {n} ग्राहकांपुढे “नाही” (मेसेज नकोत) लिहिले आहे, म्हणून ते जोडले नाहीत. | {n} ग्राहकों के आगे “नहीं” (मैसेज नहीं चाहिए) लिखा है, इसलिए उन्हें नहीं जोड़ा। |
| `customers.file.note.longGroup` | {n} customers have a group name longer than {max} letters; they will be added without a group. | {n} ग्राहकांचे गट नाव {max} अक्षरांपेक्षा मोठे आहे, ते गटाशिवाय जोडले जातील. | {n} ग्राहकों का समूह नाम {max} अक्षरों से लंबा है, उन्हें बिना समूह के जोड़ा जाएगा। |
| `customers.file.note.badBirthday` | {n} customers' birthdays could not be read; they will be added without one. | {n} ग्राहकांचा वाढदिवस समजला नाही, ते वाढदिवसाशिवाय जोडले जातील. | {n} ग्राहकों का जन्मदिन समझ नहीं आया, उन्हें बिना जन्मदिन के जोड़ा जाएगा। |
| `customers.file.note.cut` | Your list can hold at most {max} customers, so {n} more from the file were not taken. | यादीत जास्तीत जास्त {max} ग्राहक ठेवता येतात, म्हणून फाइलमधले आणखी {n} घेतले नाहीत. | सूची में ज़्यादा से ज़्यादा {max} ग्राहक रखे जा सकते हैं, इसलिए फ़ाइल के और {n} नहीं लिए गए। |
| `customers.file.found` | Ready to add: {n} customers | जोडण्यासाठी तयार: {n} ग्राहक | जोड़ने के लिए तैयार: {n} ग्राहक |
| `customers.file.existingNote` | Tap ✕ next to anyone you do not want to add. Customers already in your list do not change. | ज्यांना जोडायचे नाही त्यांच्यापुढचे ✕ दाबा. आधीच यादीत असलेल्या ग्राहकांमध्ये काही बदलत नाही. | जिसे नहीं जोड़ना है, उसके आगे ✕ दबाएँ। जो पहले से सूची में हैं, उनमें कुछ नहीं बदलता। |
| `customers.file.saving` | Adding… {done}/{n} | जोडत आहे… {done}/{n} | जोड़ रहे हैं… {done}/{n} |
| `customers.file.save` | Add {n} customers | {n} ग्राहक जोडा | {n} ग्राहक जोड़ें |
| `customers.file.saved` | {n} new customers added. | {n} नवीन ग्राहक जोडले. | {n} नए ग्राहक जोड़े गए। |
| `customers.file.savedSome` | {n} new customers added. {m} were already in your list. | {n} नवीन ग्राहक जोडले. {m} आधीच यादीत होते. | {n} नए ग्राहक जोड़े गए। {m} पहले से सूची में थे। |
| `customers.file.partly` | {done} customers added; {left} are still to add. | {done} ग्राहक जोडले; बाकीचे {left} अजून जोडायचे आहेत. | {done} ग्राहक जोड़े गए; बाकी {left} अभी जोड़ने हैं। |
| `customers.file.col.name` | Name | नाव | नाम |
| `customers.file.col.phone` | Mobile number | मोबाईल नंबर | मोबाइल नंबर |
| `customers.file.col.group` | Group | गट | समूह |
| `customers.file.col.bdayDay` | Birthday day | वाढदिवस दिवस | जन्मदिन दिन |
| `customers.file.col.bdayMonth` | Birthday month | वाढदिवस महिना | जन्मदिन महीना |
| `customers.file.col.wants` | Wants messages? | मेसेज हवेत? | मैसेज चाहिए? |
| `customers.file.col.source` | How they agreed | होकार कसा दिला | सहमति कैसे दी |
| `customers.file.col.added` | Added on | जोडल्याची तारीख | जोड़ने की तारीख |
| `customers.file.yes` | Yes | हो | हाँ |
| `customers.file.no` | No | नाही | नहीं |
