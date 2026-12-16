# Competitor features stage 31 — Marathi words for crops in the customer file

**Status: written on the owner's standing go-ahead ("dont ask me do on your own", 2026-12-16); the owner can ask for
any word to be changed.**

Every Marathi string that stage 31 adds. Hindi follows the same words (`lib/i18n/messages/hi.ts`).

Totals: **5 new, 0 changed.**

## Points for the owner to check

- The column is called **"पिकं"** (the same word as "शेतकरी आणि पिकं").
- The example uses the app's own crop words: **"कापूस 2026-06-15; सोयाबीन 2026-07-01"**.

## New words

| Key | English | Marathi | Hindi |
|---|---|---|---|
| `customers.file.col.crops` | Crops | पिकं | फसलें |
| `customers.file.add.crops` | Crops: write the crop and its sowing or planting day, like “Cotton 2026-06-15; Soybean 2026-07-01” (up to {max} per customer). Crops are added only for new customers. | पिकं: पिकाचं नाव आणि लागवडीची तारीख लिहा, उदा. “कापूस 2026-06-15; सोयाबीन 2026-07-01” (एका ग्राहकाची {max} पिकं पर्यंत). पिकं फक्त नवीन ग्राहकांसाठी जोडली जातात. | फसलें: फसल का नाम और बुआई की तारीख लिखें, जैसे “कपास 2026-06-15; सोयाबीन 2026-07-01” (एक ग्राहक की {max} फसलों तक)। फसलें सिर्फ़ नए ग्राहकों के लिए जोड़ी जाती हैं। |
| `customers.file.note.badCrop` | {n} crops could not be read (write the crop and the day like “Cotton 2026-06-15”, not after today, up to {max} per customer); the customers will be added without them. | {n} पिकं समजली नाहीत (पीक आणि तारीख “कापूस 2026-06-15” अशी लिहा, आजनंतरची नको, एका ग्राहकाची {max} पर्यंत), ग्राहक त्या पिकांशिवाय जोडले जातील. | {n} फसलें समझ नहीं आईं (फसल और तारीख “कपास 2026-06-15” जैसा लिखें, आज के बाद की नहीं, एक ग्राहक की {max} तक), ग्राहकों को उनके बिना जोड़ा जाएगा। |
| `customers.file.cropsSaved` | {n} crops noted. | {n} पिकं नोंदवली. | {n} फसलें दर्ज की गईं। |
| `customers.file.cropsFailed` | The customers were added, but their crops were not saved. Note them on the “Farmers and crops” page. | ग्राहक जोडले, पण त्यांची पिकं जतन झाली नाहीत. ती “शेतकरी आणि पिकं” पानावर नोंदवा. | ग्राहक जोड़े गए, पर उनकी फसलें सहेजी नहीं गईं। उन्हें “किसान और फसलें” पेज पर दर्ज करें। |
