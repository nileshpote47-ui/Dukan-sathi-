# Competitor features stage 29 — Marathi words for "शेतकरी आणि पिकं" (farmers' crops and crop reminders)

**Status: written on the owner's standing go-ahead ("dont ask me do on your own", 2026-12-16); the owner can ask for
any word to be changed.**

Every Marathi string that stage 29 adds. Hindi follows the same words (`lib/i18n/messages/hi.ts`). No existing word
changed.

Totals: **105 new, 0 changed.**

## Points for the owner to check

- **"शेतकरी आणि पिकं"** is the name of the page and of the card on "माझे ग्राहक".
- **"माझा पीक reminder आराखडा"** is the shop's own plan. "reminder" stays in English, as on the rest of the app.
- **The message to the farmer** is: "नमस्कार {नाव}! तुमच्या {पीक} पिकाच्या लागवडीला आज {दिवस} दिवस झाले. {तुमची
  ओळ} — {दुकानाचं नाव}", then the stop line. Only the owner's own line says what to do; the app adds no advice.
- **The 25 crop names** (कापूस … हळद, "इतर पीक"). For "इतर पीक" the message says only "तुमच्या पिकाच्या".
- **"पेरणी / लागवडीचा दिवस"**, with the hint "फळबागेसाठी बहार किंवा छाटणीचा दिवस." for orchards.
- Numbers in the words are Western digits ("2020", "45"); dates are written like the other dates on "माझे ग्राहक".

## New words (105)

| Key | English | Marathi | Hindi |
|---|---|---|---|
| `crops.kind.cotton` | Cotton | कापूस | कपास |
| `crops.kind.soybean` | Soybean | सोयाबीन | सोयाबीन |
| `crops.kind.tur` | Tur (pigeon pea) | तूर | अरहर (तुअर) |
| `crops.kind.sugarcane` | Sugarcane | ऊस | गन्ना |
| `crops.kind.onion` | Onion | कांदा | प्याज़ |
| `crops.kind.wheat` | Wheat | गहू | गेहूँ |
| `crops.kind.gram` | Gram (chana) | हरभरा | चना |
| `crops.kind.jowar` | Jowar | ज्वारी | ज्वार |
| `crops.kind.bajra` | Bajra | बाजरी | बाजरा |
| `crops.kind.maize` | Maize | मका | मक्का |
| `crops.kind.rice` | Rice (paddy) | भात | धान |
| `crops.kind.moong` | Moong | मूग | मूंग |
| `crops.kind.urad` | Urad | उडीद | उड़द |
| `crops.kind.groundnut` | Groundnut | भुईमूग | मूंगफली |
| `crops.kind.sunflower` | Sunflower | सूर्यफूल | सूरजमुखी |
| `crops.kind.tomato` | Tomato | टोमॅटो | टमाटर |
| `crops.kind.chilli` | Chilli | मिरची | मिर्च |
| `crops.kind.vegetables` | Vegetables | भाजीपाला | सब्ज़ियाँ |
| `crops.kind.pomegranate` | Pomegranate | डाळिंब | अनार |
| `crops.kind.grapes` | Grapes | द्राक्षे | अंगूर |
| `crops.kind.banana` | Banana | केळी | केला |
| `crops.kind.citrus` | Orange / mosambi | संत्री-मोसंबी | संतरा-मौसंबी |
| `crops.kind.mango` | Mango | आंबा | आम |
| `crops.kind.turmeric` | Turmeric | हळद | हल्दी |
| `crops.kind.other` | Other crop | इतर पीक | अन्य फसल |
| `crops.title` | Farmers and crops | शेतकरी आणि पिकं | किसान और फसलें |
| `crops.help` | Note which crop each farmer grows and the day it was sown. On the right day, send them your own reminder from your WhatsApp. | कोणता शेतकरी कोणतं पीक घेतो आणि पेरणी कधी झाली ते नोंदवा. योग्य दिवशी तुमचा स्वतःचा reminder तुमच्या WhatsApp वरून पाठवा. | कौन सा किसान कौन सी फसल लेता है और बुआई कब हुई, यह लिखें। सही दिन अपना खुद का रिमाइंडर अपने WhatsApp से भेजें। |
| `crops.noAdvice` | DukaanSathi gives no farming advice of its own. Every reminder is your own words, from your plan. | DukaanSathi स्वतःचा शेती सल्ला देत नाही. प्रत्येक reminder तुमच्या आराखड्यातले तुमचेच शब्द असतात. | DukaanSathi अपनी ओर से खेती की सलाह नहीं देता। हर रिमाइंडर आपकी योजना में लिखे आपके अपने शब्द होते हैं। |
| `crops.cardTitle` | Farmers and crops | शेतकरी आणि पिकं | किसान और फसलें |
| `crops.cardHelp` | Crop and sowing day, and your reminder on the right day | पीक, पेरणीचा दिवस आणि योग्य दिवशी तुमचा reminder | फसल, बुआई का दिन और सही दिन पर आपका रिमाइंडर |
| `crops.cardDue` | {n} reminders to send today | आज {n} reminder पाठवायचे आहेत | आज {n} रिमाइंडर भेजने हैं |
| `crops.sownDays` | {crop}: {days} days since sowing ({date}) | {crop}: लागवडीपासून {days} दिवस ({date}) | {crop}: बुआई से {days} दिन ({date}) |
| `crops.sownToday` | {crop}: sown today | {crop}: आज लागवड | {crop}: आज बुआई |
| `crops.addFor` | Add crop | पीक जोडा | फसल जोड़ें |
| `crops.addForLabel` | Add a crop for {name} | {name} यांचं पीक जोडा | {name} की फसल जोड़ें |
| `crops.due.title` | Reminders to send today | आज पाठवायचे reminder | आज भेजने वाले रिमाइंडर |
| `crops.due.howTo` | Tap Send: WhatsApp opens with the reminder ready. Check it and press send there. | “पाठवा” दाबा: reminder लिहिलेलं WhatsApp उघडेल. तपासा आणि तिथे send दाबा. | “भेजें” दबाएँ: रिमाइंडर लिखा हुआ WhatsApp खुलेगा। जाँचें और वहीं send दबाएँ। |
| `crops.due.none` | No reminders to send today. | आज कुणालाही reminder पाठवायचा नाही. | आज किसी को रिमाइंडर नहीं भेजना है। |
| `crops.due.late` | {n} days late | {n} दिवस उशीर | {n} दिन देर |
| `crops.due.lateOne` | 1 day late | 1 दिवस उशीर | 1 दिन देर |
| `crops.due.step` | {crop} · day {day} reminder | {crop} · {day} व्या दिवसाचा reminder | {crop} · {day}वें दिन का रिमाइंडर |
| `crops.send` | Send | पाठवा | भेजें |
| `crops.sent` | Sent | पाठवलं | भेजा |
| `crops.sendTo` | Send the reminder to {name} | {name} यांना reminder पाठवा | {name} को रिमाइंडर भेजें |
| `crops.againTo` | Send the reminder to {name} again | {name} यांना reminder पुन्हा पाठवा | {name} को रिमाइंडर फिर से भेजें |
| `crops.upcoming.title` | Next {n} days | पुढच्या {n} दिवसांत | अगले {n} दिनों में |
| `crops.upcoming.none` | No reminders in the next {n} days. | पुढच्या {n} दिवसांत एकही reminder नाही. | अगले {n} दिनों में कोई रिमाइंडर नहीं। |
| `crops.upcoming.tomorrow` | Tomorrow | उद्या | कल |
| `crops.noPlan.title` | First write your reminder plan | आधी तुमचा reminder आराखडा लिहा | पहले अपनी रिमाइंडर योजना लिखें |
| `crops.noPlan.help` | For each crop, write after how many days from sowing what the farmer should hear from you, in your own words. | प्रत्येक पिकासाठी पेरणीनंतर किती दिवसांनी शेतकऱ्याला तुमच्याकडून काय सांगायचं ते तुमच्या शब्दांत लिहा. | हर फसल के लिए बुआई के कितने दिन बाद किसान को आपसे क्या कहना है, वह अपने शब्दों में लिखें। |
| `crops.planLink` | My reminder plan | माझा reminder आराखडा | मेरी रिमाइंडर योजना |
| `crops.planCount` | {n} reminders in your plan | आराखड्यात {n} reminder | योजना में {n} रिमाइंडर |
| `crops.add.title` | Note a crop | पीक नोंदवा | फसल लिखें |
| `crops.add.customer` | Farmer | शेतकरी | किसान |
| `crops.add.customerPick` | Choose a customer | ग्राहक निवडा | ग्राहक चुनें |
| `crops.add.crop` | Crop | पीक | फसल |
| `crops.add.cropPick` | Choose a crop | पीक निवडा | फसल चुनें |
| `crops.add.day` | Sowing or planting day | पेरणी / लागवडीचा दिवस | बुआई / रोपाई का दिन |
| `crops.add.dayHelp` | For an orchard, the day of the bahar or pruning. | फळबागेसाठी बहार किंवा छाटणीचा दिवस. | बाग के लिए बहार या छँटाई का दिन। |
| `crops.add.save` | Save crop | पीक जतन करा | फसल सेव करें |
| `crops.add.saved` | Crop saved. | पीक जतन झालं. | फसल सेव हो गई। |
| `crops.add.customerRequired` | Choose one of your customers. | तुमच्या ग्राहकांपैकी एक निवडा. | अपने ग्राहकों में से एक चुनें। |
| `crops.add.cropRequired` | Choose a crop from the list. | यादीतून पीक निवडा. | सूची से फसल चुनें। |
| `crops.add.dayInvalid` | Choose a day from 2020 until today. | 2020 पासून आजपर्यंतचा दिवस निवडा. | 2020 से आज तक का दिन चुनें। |
| `crops.add.duplicate` | This crop with this day is already noted for this customer. | या ग्राहकाचं हे पीक याच दिवसाचं आधीच नोंदलेलं आहे. | इस ग्राहक की यह फसल इसी दिन की पहले से लिखी हुई है। |
| `crops.add.tooMany` | A customer can have at most 5 crops. Remove an old one first. | एका ग्राहकाची जास्तीत जास्त 5 पिकं. आधी जुनं पीक काढा. | एक ग्राहक की ज़्यादा से ज़्यादा 5 फसलें। पहले पुरानी फसल हटाएँ। |
| `crops.add.noCustomers` | Add customers in “My customers” first. | आधी “माझे ग्राहक” मध्ये ग्राहक जोडा. | पहले “मेरे ग्राहक” में ग्राहक जोड़ें। |
| `crops.add.toCustomers` | Open My customers | माझे ग्राहक उघडा | मेरे ग्राहक खोलें |
| `crops.list.title` | Farmers ({n}) | शेतकरी ({n}) | किसान ({n}) |
| `crops.list.none` | No crop noted yet. | अजून कोणतंही पीक नोंदलेलं नाही. | अभी कोई फसल नहीं लिखी गई। |
| `crops.remove` | Remove | काढा | हटाएँ |
| `crops.removeLabel` | Remove {crop} of {name} | {name} यांचं {crop} पीक काढा | {name} की {crop} फसल हटाएँ |
| `crops.removeYes` | Yes, remove | हो, काढा | हाँ, हटाएँ |
| `crops.removed` | Crop removed. | पीक काढलं. | फसल हटा दी गई। |
| `crops.saidNo` | Does not want messages: no reminders go | मेसेज नको म्हणाले: reminder जाणार नाही | मैसेज नहीं चाहिए कहा: रिमाइंडर नहीं जाएगा |
| `crops.plan.title` | My crop reminder plan | माझा पीक reminder आराखडा | मेरी फसल रिमाइंडर योजना |
| `crops.plan.help` | For each crop, write after how many days from sowing which line goes to the farmer. Write it as you would tell them at the counter. | प्रत्येक पिकासाठी पेरणीनंतर किती दिवसांनी शेतकऱ्याला कोणती ओळ जावी ते लिहा. काउंटरवर जसं सांगता तसंच लिहा. | हर फसल के लिए बुआई के कितने दिन बाद किसान को कौन सी पंक्ति जाए, वह लिखें। जैसे काउंटर पर बताते हैं, वैसे ही लिखें। |
| `crops.plan.add` | Add a reminder | reminder जोडा | रिमाइंडर जोड़ें |
| `crops.plan.day` | Days after sowing | पेरणीनंतर किती दिवसांनी | बुआई के कितने दिन बाद |
| `crops.plan.message` | Your line for the farmer | शेतकऱ्यासाठी तुमची ओळ | किसान के लिए आपकी पंक्ति |
| `crops.plan.messageHelp` | Your own words, one line. For example: “Fertiliser and spray stock has arrived. Come to the shop.” | तुमचे स्वतःचे शब्द, एक ओळ. उदा.: “खत आणि फवारणीचा माल आला आहे. दुकानात या.” | आपके अपने शब्द, एक पंक्ति। जैसे: “खाद और छिड़काव का माल आ गया है। दुकान पर आइए।” |
| `crops.plan.dayInvalid` | Write a day from 1 to {max}. | 1 ते {max} मधला दिवस लिहा. | 1 से {max} तक का दिन लिखें। |
| `crops.plan.save` | Save reminder | reminder जतन करा | रिमाइंडर सेव करें |
| `crops.plan.saved` | Reminder saved. | reminder जतन झाला. | रिमाइंडर सेव हो गया। |
| `crops.plan.removed` | Reminder removed. | reminder काढला. | रिमाइंडर हटा दिया गया। |
| `crops.plan.duplicate` | This crop already has a reminder on this day. Change that one instead. | या पिकाला या दिवशी आधीच reminder आहे. तोच बदला. | इस फसल का इस दिन पहले से रिमाइंडर है। उसी को बदलें। |
| `crops.plan.tooMany` | A crop can have at most 12 reminders. | एका पिकाला जास्तीत जास्त 12 reminder. | एक फसल के ज़्यादा से ज़्यादा 12 रिमाइंडर। |
| `crops.plan.empty` | No reminders yet. Add the first one above. | अजून एकही reminder नाही. वर पहिला जोडा. | अभी कोई रिमाइंडर नहीं। ऊपर पहला जोड़ें। |
| `crops.plan.dayRow` | Day {day} | {day} वा दिवस | {day}वाँ दिन |
| `crops.plan.edit` | Change | बदला | बदलें |
| `crops.plan.editLabel` | Change the day {day} reminder for {crop} | {crop} चा {day} व्या दिवसाचा reminder बदला | {crop} का {day}वें दिन का रिमाइंडर बदलें |
| `crops.plan.cancel` | Cancel | रद्द करा | रद्द करें |
| `crops.plan.remove` | Remove | काढा | हटाएँ |
| `crops.plan.removeLabel` | Remove the day {day} reminder for {crop} | {crop} चा {day} व्या दिवसाचा reminder काढा | {crop} का {day}वें दिन का रिमाइंडर हटाएँ |
| `crops.plan.removeYes` | Yes, remove | हो, काढा | हाँ, हटाएँ |
| `crops.plan.preview` | The farmer gets it like this | शेतकऱ्याला असा संदेश जाईल | किसान को ऐसा संदेश जाएगा |
| `crops.plan.previewName` | Ramesh | रमेश | रमेश |
| `crops.message.named` | Namaste {name}! It has been {days} days since your {crop} was planted. {line} — {shop} | नमस्कार {name}! तुमच्या {crop} पिकाच्या लागवडीला आज {days} दिवस झाले. {line} — {shop} | नमस्ते {name}! आपकी {crop} फसल लगाए आज {days} दिन हो गए। {line} — {shop} |
| `crops.message.plain` | Namaste! It has been {days} days since your {crop} was planted. {line} — {shop} | नमस्कार! तुमच्या {crop} पिकाच्या लागवडीला आज {days} दिवस झाले. {line} — {shop} | नमस्ते! आपकी {crop} फसल लगाए आज {days} दिन हो गए। {line} — {shop} |
| `crops.message.otherNamed` | Namaste {name}! It has been {days} days since your crop was planted. {line} — {shop} | नमस्कार {name}! तुमच्या पिकाच्या लागवडीला आज {days} दिवस झाले. {line} — {shop} | नमस्ते {name}! आपकी फसल लगाए आज {days} दिन हो गए। {line} — {shop} |
| `crops.message.other` | Namaste! It has been {days} days since your crop was planted. {line} — {shop} | नमस्कार! तुमच्या पिकाच्या लागवडीला आज {days} दिवस झाले. {line} — {shop} | नमस्ते! आपकी फसल लगाए आज {days} दिन हो गए। {line} — {shop} |
| `crops.home.title` | Crop reminders to send today | आज शेतकऱ्यांना पिकाचा reminder | आज किसानों को फसल रिमाइंडर |
| `crops.home.body` | {n} reminders are ready: {names} | {n} reminder तयार: {names} | {n} रिमाइंडर तैयार: {names} |
| `crops.home.more` | {names} and {n} more | {names} आणि अजून {n} | {names} और {n} अन्य |
| `crops.home.send` | Send reminders | reminder पाठवा | रिमाइंडर भेजें |
