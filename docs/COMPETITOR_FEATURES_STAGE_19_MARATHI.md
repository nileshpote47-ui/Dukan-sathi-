# Competitor features stage 19 — Marathi words for "Synqora अभ्यास"

**Status: written on the owner's standing go-ahead ("dont ask me do on your own", 2026-12-14); the owner can ask for
any word to be changed.**

Every Marathi string that stage 19 adds ("माझ्या व्यवसायाचा अभ्यास"). Hindi follows the same words
(`lib/i18n/messages/hi.ts`).

Totals: **73 new, 0 changed.**

## Points for the owner to check

- **"अभ्यास"** — the owner's own word from the choice ("Synqora अभ्यास"); the page title is "माझ्या व्यवसायाचा
  अभ्यास" and the My Dukaan line is "व्यवसायाचा अभ्यास".
- **"Synqora"** stays in English letters everywhere, so the owner knows which service makes the study.
- **"लवकरच"** — shown until Synqora is live; there is no button in that state.
- **"हे कधीच पाठवलं जात नाही: तुमचा फोन, ईमेल, WhatsApp नंबर, UPI ID, तुमचे ग्राहक आणि तुमचं नाव."** — the yellow
  box on the consent screen; it must stay true (a unit test checks the intake never has these).
- **The AI note** — "हा अभ्यास Synqora ने AI वापरून बनवला आहे. त्यात चुका असू शकतात; निर्णय घेण्याआधी स्वतः खात्री
  करा." followed by "इंटरनेटवरच्या माहितीवरून बनवला" or "अंदाजित: …", so the owner never takes it as certain.
- **"स्पर्धक"** for competitors and **"संधी"** for opportunities — plain words a shop owner uses.
- **Removing** says first that no new study can be asked this month, so the owner is not surprised.

## New words (73)

| Key | English | Marathi | Hindi |
|---|---|---|---|
| `nav.study` | Business study | व्यवसायाचा अभ्यास | व्यवसाय का अध्ययन |
| `study.title` | Study of my business | माझ्या व्यवसायाचा अभ्यास | मेरे व्यवसाय का अध्ययन |
| `study.subtitle` | Synqora looks at the market in your area and tells you: nearby competitors, what people want, what is missing and where the chances are. Once a month. | Synqora तुमच्या भागातला बाजार पाहून सांगेल: जवळचे स्पर्धक, लोकांची मागणी, काय कमी आहे आणि कुठे संधी आहे. महिन्यातून एकदा. | Synqora आपके इलाके का बाज़ार देखकर बताएगा: पास के प्रतियोगी, लोगों की माँग, क्या कमी है और कहाँ मौका है। महीने में एक बार। |
| `study.off` | Coming soon: once Synqora is live, you can ask for a study of your business here. | लवकरच: Synqora सुरू झाल्यावर इथून तुमच्या व्यवसायाचा अभ्यास मागवता येईल. | जल्द ही: Synqora शुरू होने पर यहाँ से अपने व्यवसाय का अध्ययन मँगवा सकेंगे। |
| `study.missing.title` | First fill in a little about your shop | आधी दुकानाची थोडी माहिती भरा | पहले दुकान की थोड़ी जानकारी भरें |
| `study.missing.help` | For the study, Synqora needs a few words about your shop and its 6-digit pincode. | अभ्यासासाठी Synqora ला दुकानाची माहिती आणि 6 अंकी पिनकोड लागतो. | अध्ययन के लिए Synqora को दुकान का विवरण और 6 अंकों का पिनकोड चाहिए। |
| `study.missing.description` | Write about your shop | दुकानाची माहिती लिहा | दुकान का विवरण लिखें |
| `study.missing.pincode` | Fill in the address and pincode | पत्ता आणि पिनकोड भरा | पता और पिनकोड भरें |
| `study.consent.title` | Only this will be sent to Synqora | Synqora ला फक्त हे पाठवलं जाईल | Synqora को सिर्फ़ यह भेजा जाएगा |
| `study.consent.never` | Never sent: your phone, email, WhatsApp number, UPI ID, your customers and your name. | हे कधीच पाठवलं जात नाही: तुमचा फोन, ईमेल, WhatsApp नंबर, UPI ID, तुमचे ग्राहक आणि तुमचं नाव. | यह कभी नहीं भेजा जाता: आपका फ़ोन, ईमेल, WhatsApp नंबर, UPI ID, आपके ग्राहक और आपका नाम। |
| `study.field.businessName` | Shop name | दुकानाचं नाव | दुकान का नाम |
| `study.field.description` | About the shop | दुकानाची माहिती | दुकान का विवरण |
| `study.field.pincode` | Pincode | पिनकोड | पिनकोड |
| `study.field.city` | District | जिल्हा | ज़िला |
| `study.field.area` | Village / taluka | गाव / तालुका | गाँव / तहसील |
| `study.field.products` | Products / services | वस्तू / सेवा | सामान / सेवाएँ |
| `study.field.customers` | Who your customers are | ग्राहक कोण | ग्राहक कौन |
| `study.field.language` | Language of the study | अभ्यासाची भाषा | अध्ययन की भाषा |
| `study.field.salesMode` | How do you sell? | विक्री कशी करता? | बिक्री कैसे करते हैं? |
| `study.field.empty` | (not filled in) | (लिहिलेलं नाही) | (लिखा नहीं है) |
| `study.sales.offline` | In the shop | दुकानातून | दुकान से |
| `study.sales.online` | Online | ऑनलाइन | ऑनलाइन |
| `study.sales.both` | Both | दोन्ही | दोनों |
| `study.consent.tick` | I allow the details above to be sent to Synqora for the study. | वरची माहिती अभ्यासासाठी Synqora ला पाठवायला माझी परवानगी आहे. | ऊपर की जानकारी अध्ययन के लिए Synqora को भेजने की मेरी अनुमति है। |
| `study.consent.required` | Tick the permission box to continue. | पुढे जाण्यासाठी परवानगीवर टिक करा. | आगे बढ़ने के लिए अनुमति पर टिक करें। |
| `study.limit` | Once a month. A study that could not be made is not counted. | महिन्यातून एकदा. अभ्यास तयार झाला नाही तर तो मोजला जात नाही. | महीने में एक बार। अध्ययन तैयार न हो तो वह गिना नहीं जाता। |
| `study.start` | Start the study | अभ्यास सुरू करा | अध्ययन शुरू करें |
| `study.started` | The study has started. It will be ready soon. | अभ्यास सुरू झाला. थोड्या वेळात तयार होईल. | अध्ययन शुरू हो गया। थोड़ी देर में तैयार होगा। |
| `study.pending.title` | Synqora is making the study | Synqora अभ्यास करत आहे | Synqora अध्ययन कर रहा है |
| `study.pending.help` | It usually takes a few minutes. Open this page again in a little while. | साधारण काही मिनिटं लागतात. थोड्या वेळाने हे पान पुन्हा उघडा. | आमतौर पर कुछ मिनट लगते हैं। थोड़ी देर बाद यह पेज फिर खोलें। |
| `study.pending.already` | A study is already being made. Let it finish. | एक अभ्यास आधीच सुरू आहे. तो तयार होऊ द्या. | एक अध्ययन पहले से चल रहा है। उसे तैयार होने दें। |
| `study.refresh` | Check again | पुन्हा पाहा | फिर देखें |
| `study.month.used` | This month's study is done. | या महिन्याचा अभ्यास झाला आहे. | इस महीने का अध्ययन हो चुका है। |
| `study.month.next` | You can ask for the next study from {date}. | पुढचा अभ्यास {date} पासून मागवता येईल. | अगला अध्ययन {date} से मँगवा सकते हैं। |
| `study.failed` | The last study could not be made. It is not counted; you can ask again. | मागचा अभ्यास तयार झाला नाही. तो मोजलेला नाही; पुन्हा मागवू शकता. | पिछला अध्ययन तैयार नहीं हुआ। वह गिना नहीं गया; फिर से मँगवा सकते हैं। |
| `study.error.synqora` | Synqora is not answering right now. Try again in a little while. This try is not counted. | Synqora आत्ता उत्तर देत नाही. थोड्या वेळाने पुन्हा प्रयत्न करा. हा प्रयत्न मोजलेला नाही. | Synqora अभी जवाब नहीं दे रहा। थोड़ी देर बाद फिर कोशिश करें। यह कोशिश गिनी नहीं गई। |
| `study.ready.title` | Your study | तुमचा अभ्यास | आपका अध्ययन |
| `study.ready.date` | Made on {date} | {date} रोजी तयार झाला | {date} को तैयार हुआ |
| `study.ready.ai` | Synqora made this study with AI. It can have mistakes; check for yourself before you decide anything. | हा अभ्यास Synqora ने AI वापरून बनवला आहे. त्यात चुका असू शकतात; निर्णय घेण्याआधी स्वतः खात्री करा. | यह अध्ययन Synqora ने AI से बनाया है। इसमें गलतियाँ हो सकती हैं; फ़ैसला लेने से पहले खुद जाँच लें। |
| `study.basis.researched` | Made from information on the internet | इंटरनेटवरच्या माहितीवरून बनवला | इंटरनेट की जानकारी से बनाया |
| `study.basis.estimated` | Estimated: from general knowledge, without direct information about your area | अंदाजित: सर्वसाधारण माहितीवरून, तुमच्या भागाची थेट माहिती न घेता | अनुमानित: सामान्य जानकारी से, आपके इलाके की सीधी जानकारी के बिना |
| `study.section.overview` | Your area | तुमचा भाग | आपका इलाका |
| `study.section.opportunities` | Chances | संधी | मौके |
| `study.section.gaps` | What is missing | काय कमी आहे | क्या कमी है |
| `study.section.competitors` | Competitors | स्पर्धक | प्रतियोगी |
| `study.section.demand` | Demand | मागणी | माँग |
| `study.section.search` | What people search for | लोक काय शोधतात | लोग क्या खोजते हैं |
| `study.section.online` | Online demand | ऑनलाइन मागणी | ऑनलाइन माँग |
| `study.section.seasonality` | Seasons | हंगाम | मौसम |
| `study.section.needs` | What customers need | ग्राहकांच्या गरजा | ग्राहकों की ज़रूरतें |
| `study.section.risks` | Risks | धोके | जोखिम |
| `study.section.sources` | Where the information came from | माहिती कुठून घेतली | जानकारी कहाँ से ली |
| `study.level.low` | Low | कमी | कम |
| `study.level.medium` | Medium | मध्यम | मध्यम |
| `study.level.high` | High | जास्त | ज़्यादा |
| `study.level.unknown` | Not known | माहीत नाही | पता नहीं |
| `study.impact` | Benefit: {level} | फायदा: {level} | फ़ायदा: {level} |
| `study.effort` | Effort: {level} | मेहनत: {level} | मेहनत: {level} |
| `study.howToFill` | What you can do: {text} | काय करू शकता: {text} | क्या कर सकते हैं: {text} |
| `study.strengths` | Good at | चांगलं | अच्छा |
| `study.weaknesses` | Weak at | कमी पडतं | कमज़ोरी |
| `study.kind.local_shop` | Local shop | जवळचं दुकान | पास की दुकान |
| `study.kind.online_seller` | Online seller | ऑनलाइन विक्रेता | ऑनलाइन विक्रेता |
| `study.kind.chain_or_brand` | Chain or brand | मोठी चेन / ब्रँड | बड़ी चेन / ब्रांड |
| `study.kind.marketplace` | Online marketplace | ऑनलाइन बाजार | ऑनलाइन बाज़ार |
| `study.kind.informal` | Hawkers / home sellers | फेरीवाले / घरगुती विक्री | फेरीवाले / घरेलू बिक्री |
| `study.unreadable` | This study could not be opened. Remove it and ask for a new one next month. | हा अभ्यास उघडता आला नाही. तो काढून टाकून पुढच्या महिन्यात नवीन मागवा. | यह अध्ययन खोला नहीं जा सका। इसे हटाकर अगले महीने नया मँगवाएँ। |
| `study.forget` | Remove this study | हा अभ्यास काढून टाका | यह अध्ययन हटाएँ |
| `study.forget.confirm` | Remove it for sure? It is removed from DukaanSathi and Synqora. You will not get another study this month. | नक्की काढायचा? DukaanSathi आणि Synqora दोन्हीकडून काढला जाईल. या महिन्यात दुसरा अभ्यास मिळणार नाही. | पक्का हटाना है? DukaanSathi और Synqora दोनों से हटेगा। इस महीने दूसरा अध्ययन नहीं मिलेगा। |
| `study.forget.yes` | Yes, remove | हो, काढा | हाँ, हटाएँ |
| `study.forgotten` | The study was removed. | अभ्यास काढून टाकला. | अध्ययन हटा दिया। |
| `study.again` | Ask for a new study | नवीन अभ्यास मागवा | नया अध्ययन मँगवाएँ |
| `study.myDukaan` | Market study (Synqora) | बाजाराचा अभ्यास (Synqora) | बाज़ार का अध्ययन (Synqora) |
