# Competitor features stage 26 — Marathi words for the "WhatsApp Business" setup step

**Status: written on the owner's standing go-ahead ("dont ask me do on your own", 2026-12-15); the owner can ask for
any word to be changed.**

Every Marathi string that stage 26 adds. Hindi follows the same words (`lib/i18n/messages/hi.ts`). The step reuses
the setup journey's approved words ("ऐच्छिक", "पूर्ण झालं", "नंतर करतो", "मला समजलं नाही, विचारा", "कॉपी", the copy
field names, "कसं करायचं — पायरी पायरीने", "तपासलं").

Totals: **24 new, 0 changed.**

## Points for the owner to check

- **App button names stay in English** ("Agree and continue", "Continue", "Allow", "Settings", "Chats", "Chat
  backup", "Back up", "Tools", "Profile", "Business tools", "Greeting message", "Away message"), because that is what
  the owner sees inside WhatsApp Business; the Marathi meaning follows in brackets where it helps.
- **Guide line 4** — "नंबर तपासायला WhatsApp 6 अंकी SMS पाठवतं. ते अंक फक्त WhatsApp मध्येच टाका — कोणालाही सांगू
  नका, आम्हालाही नाही." (the code is never asked for by us).
- **The two ready messages** go to the shop's customers: "नमस्कार! {shop} मध्ये आपलं स्वागत. काय हवं ते लिहा, आम्ही
  लवकरच उत्तर देतो." and "मेसेजबद्दल धन्यवाद. दुकान आत्ता बंद आहे; उघडल्यावर लगेच उत्तर देतो." The owner can change
  them inside WhatsApp Business.

## New words (24)

| Key | English | Marathi | Hindi |
|---|---|---|---|
| `setup.step.WHATSAPP.title` | WhatsApp Business | WhatsApp Business | WhatsApp Business |
| `setup.step.WHATSAPP.body` | WhatsApp Business is the free WhatsApp app made for shops. | WhatsApp Business हे दुकानांसाठी बनवलेलं मोफत WhatsApp ॲप आहे. | WhatsApp Business दुकानों के लिए बना मुफ़्त WhatsApp ऐप है। |
| `setup.step.WHATSAPP.why` | Customers see your shop's name, timings and address, and get a reply even when you are busy. | ग्राहकांना दुकानाचं नाव, वेळ आणि पत्ता दिसतो, आणि तुम्ही कामात असतानाही त्यांना उत्तर जातं. | ग्राहकों को दुकान का नाम, समय और पता दिखता है, और आप काम में हों तब भी उन्हें जवाब जाता है। |
| `setup.guide.WHATSAPP.before` | Your phone with the shop's number · 10 minutes | दुकानाचा नंबर असलेला फोन · 10 मिनिटं | दुकान के नंबर वाला फ़ोन · 10 मिनट |
| `setup.guide.WHATSAPP.1` | Open the Play Store, search "WhatsApp Business" and install it. | Play Store उघडा, "WhatsApp Business" शोधा आणि install करा. | Play Store खोलें, "WhatsApp Business" खोजें और install करें। |
| `setup.guide.WHATSAPP.2` | Is this number in ordinary WhatsApp now? First open WhatsApp → "Settings" → "Chats" → "Chat backup" → "Back up". | हा नंबर आत्ता साध्या WhatsApp मध्ये आहे? आधी WhatsApp → "Settings" → "Chats" → "Chat backup" → "Back up" दाबा. | यह नंबर अभी साधारण WhatsApp में है? पहले WhatsApp → "Settings" → "Chats" → "Chat backup" → "Back up" दबाएँ। |
| `setup.guide.WHATSAPP.3` | Open WhatsApp Business and tap "Agree and continue". Choose your shop's number, then tap "Continue" and "Allow": your chats come with it. One number works in only one app at a time. | WhatsApp Business उघडा आणि "Agree and continue" (मान्य) दाबा. दुकानाचा नंबर निवडा, मग "Continue" आणि "Allow" दाबा: तुमचे chats सोबत येतात. एक नंबर एका वेळी एकाच ॲपमध्ये चालतो. | WhatsApp Business खोलें और "Agree and continue" (मंज़ूर) दबाएँ। दुकान का नंबर चुनें, फिर "Continue" और "Allow" दबाएँ: आपकी chats साथ आ जाती हैं। एक नंबर एक समय में एक ही ऐप में चलता है। |
| `setup.guide.WHATSAPP.4` | WhatsApp sends an SMS with 6 digits to check the number. Type them only inside WhatsApp — never tell them to anyone, not even us. | नंबर तपासायला WhatsApp 6 अंकी SMS पाठवतं. ते अंक फक्त WhatsApp मध्येच टाका — कोणालाही सांगू नका, आम्हालाही नाही. | नंबर जाँचने के लिए WhatsApp 6 अंकों का SMS भेजता है। वे अंक सिर्फ़ WhatsApp में ही डालें — किसी को न बताएँ, हमें भी नहीं। |
| `setup.guide.WHATSAPP.5` | Type your shop's name, pick the type (category) and add your logo as the photo. Copy the name and type from below. | दुकानाचं नाव टाका, प्रकार (category) निवडा आणि logo फोटो म्हणून लावा. नाव आणि प्रकार खालून कॉपी करा. | दुकान का नाम डालें, प्रकार (category) चुनें और logo फ़ोटो के रूप में लगाएँ। नाम और प्रकार नीचे से कॉपी करें। |
| `setup.guide.WHATSAPP.6` | Open "Tools" at the bottom (older app: ⋮ → "Business tools"), tap "Profile" and paste the address, timings and description from below. | खाली "Tools" उघडा (जुन्या ॲपमध्ये: ⋮ → "Business tools"), "Profile" दाबा आणि पत्ता, वेळ आणि माहिती खालून paste करा. | नीचे "Tools" खोलें (पुराने ऐप में: ⋮ → "Business tools"), "Profile" दबाएँ और पता, समय और जानकारी नीचे से paste करें। |
| `setup.guide.WHATSAPP.7` | In "Tools", turn on "Greeting message" and "Away message" and paste the ready messages from below. | "Tools" मध्ये "Greeting message" (स्वागताचा मेसेज) आणि "Away message" (दुकान बंद असतानाचा मेसेज) चालू करा आणि खालचे तयार मेसेज paste करा. | "Tools" में "Greeting message" (स्वागत मैसेज) और "Away message" (दुकान बंद होने पर मैसेज) चालू करें और नीचे के तैयार मैसेज paste करें। |
| `setup.guide.WHATSAPP.8` | Come back here and save your shop's WhatsApp number (the button below). | इथे परत या आणि दुकानाचा WhatsApp नंबर जतन करा (खालचं बटण). | यहाँ वापस आएँ और दुकान का WhatsApp नंबर सेव करें (नीचे का बटन)। |
| `setup.guide.WHATSAPP.next` | Then customers who scan your QR codes or tap "Order on WhatsApp" on your website reach this number. | मग तुमचे QR स्कॅन करणाऱ्या आणि वेबसाइटवर "WhatsApp वर ऑर्डर करा" दाबणाऱ्या ग्राहकांचे मेसेज याच नंबरवर येतात. | फिर आपके QR स्कैन करने वाले और वेबसाइट पर "WhatsApp पर ऑर्डर करें" दबाने वाले ग्राहकों के मैसेज इसी नंबर पर आते हैं। |
| `setup.whatsapp.done` | Your shop's WhatsApp number is saved: {number} | दुकानाचा WhatsApp नंबर जतन आहे: {number} | दुकान का WhatsApp नंबर सेव है: {number} |
| `setup.whatsapp.messagesTitle` | Ready messages for WhatsApp Business | WhatsApp Business साठी तयार मेसेज | WhatsApp Business के लिए तैयार मैसेज |
| `setup.whatsapp.messagesHelp` | Paste these in "Greeting message" and "Away message". You can change them. | हे "Greeting message" आणि "Away message" मध्ये paste करा. हवे तर बदला. | इन्हें "Greeting message" और "Away message" में paste करें। चाहें तो बदलें। |
| `setup.whatsapp.greetingLabel` | Greeting message | स्वागताचा मेसेज | स्वागत मैसेज |
| `setup.whatsapp.awayLabel` | Away message | दुकान बंद असतानाचा मेसेज | दुकान बंद होने पर मैसेज |
| `setup.whatsapp.greeting` | Namaste! Welcome to {shop}. Tell us what you need and we will reply soon. | नमस्कार! {shop} मध्ये आपलं स्वागत. काय हवं ते लिहा, आम्ही लवकरच उत्तर देतो. | नमस्ते! {shop} में आपका स्वागत है। क्या चाहिए लिखें, हम जल्दी जवाब देंगे। |
| `setup.whatsapp.away` | Thank you for your message. The shop is closed right now; we will reply as soon as we open. | मेसेजबद्दल धन्यवाद. दुकान आत्ता बंद आहे; उघडल्यावर लगेच उत्तर देतो. | मैसेज के लिए धन्यवाद। दुकान अभी बंद है; खुलते ही जवाब देंगे। |
| `setup.whatsapp.numberTitle` | Your shop's WhatsApp number | दुकानाचा WhatsApp नंबर | दुकान का WhatsApp नंबर |
| `setup.whatsapp.numberHelp` | Save the number you use in WhatsApp Business. Customers reach it from your website, QR codes and lists. | WhatsApp Business मध्ये वापरता तो नंबर जतन करा. वेबसाइट, QR आणि यादीतून ग्राहक याच नंबरवर मेसेज करतात. | WhatsApp Business में जो नंबर इस्तेमाल करते हैं, वह सेव करें। वेबसाइट, QR और सूची से ग्राहक इसी नंबर पर मैसेज करते हैं। |
| `setup.whatsapp.numberSave` | Save WhatsApp number | WhatsApp नंबर जतन करा | WhatsApp नंबर सेव करें |
| `setup.whatsapp.numberChange` | Change number | नंबर बदला | नंबर बदलें |
