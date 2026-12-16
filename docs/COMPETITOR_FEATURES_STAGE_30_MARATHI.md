# Competitor features stage 30 — Marathi words for "परत या मेसेज"

**Status: written on the owner's standing go-ahead ("dont ask me do on your own", 2026-12-16); the owner can ask for
any word to be changed.**

Every Marathi string that stage 30 adds. Hindi follows the same words (`lib/i18n/messages/hi.ts`).

Totals: **15 new, 0 changed.**

## Points for the owner to check

- **"परत या मेसेज"** is the page name and **"परत या मेसेज पाठवा (n)"** the button on the "30+ दिवस न आलेले" chip.
- The customer gets **"नमस्कार {name}! बऱ्याच दिवसांत आपली भेट झाली नाही. एकदा दुकानात नक्की या, आम्ही तुमची वाट
  पाहतो आहोत."**: polite, no number of days, no date, no offer unless the owner writes one.
- **"{n} दिवस आले नाहीत"** is shown only to the owner, next to each number.

## New words

| Key | English | Marathi | Hindi |
|---|---|---|---|
| `comeback.title` | Come back message | परत या मेसेज | फिर आइए संदेश |
| `comeback.help` | A ready message, by name, for customers who have not come to your shop for {days} days or more. Send it to one customer at a time from your own WhatsApp. | {days} किंवा जास्त दिवस दुकानात न आलेल्या ग्राहकांसाठी त्यांच्या नावाने तयार मेसेज. एकेका ग्राहकाला तुमच्या स्वतःच्या WhatsApp मधून पाठवा. | {days} या ज़्यादा दिनों से दुकान न आए ग्राहकों के लिए उनके नाम से तैयार संदेश। अपने WhatsApp से एक-एक ग्राहक को भेजें। |
| `comeback.open` | Send a come back message ({n}) | परत या मेसेज पाठवा ({n}) | फिर आइए संदेश भेजें ({n}) |
| `comeback.step1` | 1. Your line (if you want) | 1. तुमची ओळ (हवी असेल तर) | 1. आपकी पंक्ति (चाहें तो) |
| `comeback.lineLabel` | An offer or new stock (one line) | ऑफर किंवा नवीन माल (एक ओळ) | ऑफ़र या नया माल (एक पंक्ति) |
| `comeback.linePlaceholder` | e.g. 5% off everything this week | उदा. या आठवड्यात सगळ्या वस्तूंवर 5% सूट | जैसे इस हफ़्ते सब चीज़ों पर 5% छूट |
| `comeback.lineHelp` | Your line goes into the message exactly as you write it. You can leave it empty. | तुम्ही लिहाल तशीच ओळ मेसेजमध्ये जाईल. रिकामी ठेवली तरी चालेल. | आप जैसी पंक्ति लिखेंगे, वैसी ही संदेश में जाएगी। ख़ाली छोड़ें तो भी चलेगा। |
| `comeback.previewHelp` | Each customer gets it with their own name. The number of days is never in the message. | प्रत्येक ग्राहकाला त्याच्या नावाने जाईल. किती दिवस झाले ते मेसेजमध्ये कधीच नसतं. | हर ग्राहक को उसके नाम से जाएगा। कितने दिन हुए, यह संदेश में कभी नहीं होता। |
| `comeback.step2` | 2. Send to one customer at a time | 2. एकेका ग्राहकाला पाठवा | 2. एक-एक ग्राहक को भेजें |
| `comeback.daysAway` | not come for {n} days | {n} दिवस आले नाहीत | {n} दिन से नहीं आए |
| `comeback.emptyTitle` | No customers away for {days}+ days | {days}+ दिवस न आलेले ग्राहक नाहीत | {days}+ दिन से न आए ग्राहक नहीं हैं |
| `comeback.emptyHelp` | When a customer comes to the shop, tap “Came today” in “My customers”. Customers who have not come for a long time then show here. Customers who said no to messages are never here. | ग्राहक दुकानात आले की “माझे ग्राहक” मध्ये “आज आले” दाबा. बरेच दिवस न आलेले ग्राहक मग इथे दिसतील. ज्यांनी मेसेज नको म्हटलं ते इथे कधीच नसतात. | ग्राहक दुकान आएँ तो “मेरे ग्राहक” में “आज आए” दबाएँ। काफ़ी दिनों से न आए ग्राहक फिर यहाँ दिखेंगे। जिन्होंने संदेश के लिए मना किया, वे यहाँ कभी नहीं होते। |
| `comeback.openList` | Open my customers | माझे ग्राहक उघडा | मेरे ग्राहक खोलें |
| `comeback.message.named` | Hello {name}! We have not seen you for a while. Do come to the shop soon, we look forward to seeing you. | नमस्कार {name}! बऱ्याच दिवसांत आपली भेट झाली नाही. एकदा दुकानात नक्की या, आम्ही तुमची वाट पाहतो आहोत. | नमस्ते {name}! काफ़ी दिनों से आपसे मुलाक़ात नहीं हुई। एक बार दुकान ज़रूर आइए, हम आपका इंतज़ार कर रहे हैं। |
| `comeback.message.plain` | Hello! We have not seen you for a while. Do come to the shop soon, we look forward to seeing you. | नमस्कार! बऱ्याच दिवसांत आपली भेट झाली नाही. एकदा दुकानात नक्की या, आम्ही तुमची वाट पाहतो आहोत. | नमस्ते! काफ़ी दिनों से आपसे मुलाक़ात नहीं हुई। एक बार दुकान ज़रूर आइए, हम आपका इंतज़ार कर रहे हैं। |
