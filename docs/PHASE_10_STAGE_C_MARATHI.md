# Phase 10, Stage C — Marathi strings for the owner to approve

**Status: approved by the owner on 2026-12-12** ("हो, शब्द मंजूर", before Lite was turned on).

Every Marathi string that Stage C added or changed. The owner approves each one; anything that reads wrong is changed in the next stage. Hindi follows the same words.

Spelling: "ई-मेलने" only on the sign-in choice (as written in the plan), "ईमेल" everywhere else. Words in `{curly brackets}` are filled in by the app (a number, a name, a time).

Totals: **141 new**, **4 changed**.

## 1. Changed strings (mobile number added next to email)

| Key | Before | Now |
|---|---|---|
| `admin.searchUsers` | ईमेल किंवा id | **ईमेल, मोबाईल नंबर किंवा id** |
| `legal.privacy.s1` | ॲपला लागते तेवढीच माहिती आम्ही ठेवतो: तुमचं खातं, दुकानाची माहिती, तुम्ही बनवलेल्या पोस्ट आणि तुम्ही जोडलेली खाती. | **ॲपला लागते तेवढीच माहिती आम्ही ठेवतो: तुमचं खातं (ईमेल किंवा मोबाईल नंबर), दुकानाची माहिती, तुम्ही बनवलेल्या पोस्ट आणि तुम्ही जोडलेली खाती.** |
| `legal.shipping.s3` | 24 तासांत सुरू झाला नाही? खात्याचा ईमेल आणि पेमेंट ID घेऊन आम्हाला लिहा. सुरू होऊच शकला नाही तर पूर्ण पैसे परत मिळतात. | **24 तासांत सुरू झाला नाही? खात्याचा ईमेल किंवा मोबाईल नंबर आणि पेमेंट ID घेऊन आम्हाला लिहा. सुरू होऊच शकला नाही तर पूर्ण पैसे परत मिळतात.** |
| `contact.paymentBody` | तुमच्या Dukaan Sathi खात्याचा ईमेल आणि Razorpay पेमेंट ID पाठवा (तो pay_ ने सुरू होतो आणि Razorpay च्या पेमेंट मेसेजमध्ये असतो). त्यामुळे तुमचं पेमेंट पटकन सापडतं. | **तुमच्या Dukaan Sathi खात्याचा ईमेल किंवा मोबाईल नंबर आणि Razorpay पेमेंट ID पाठवा (तो pay_ ने सुरू होतो आणि Razorpay च्या पेमेंट मेसेजमध्ये असतो). त्यामुळे तुमचं पेमेंट पटकन सापडतं.** |

## 2. New strings


### Sign-in (log in, sign up, mobile code) (29)

| Key | English | Marathi |
|---|---|---|
| `auth.method.label` | How do you want to sign in? | कसं लॉग इन करायचं? |
| `auth.method.phone` | With mobile number | मोबाईल नंबरने |
| `auth.method.email` | With email | ई-मेलने |
| `auth.phone.label` | Mobile number | मोबाईल नंबर |
| `auth.phone.hint` | We'll send a 6-digit code to this number by SMS. | या नंबरवर SMS ने 6 अंकी कोड येईल. |
| `auth.phone.send` | Send code | कोड पाठवा |
| `auth.phone.sending` | Sending… | पाठवतोय… |
| `auth.phone.newHere` | New here? Use the same number. Your account is made as soon as you enter the code. | पहिल्यांदाच येताय? हाच नंबर टाका. कोड टाकताच तुमचं खातं तयार होईल. |
| `auth.phone.invalid` | Enter a 10-digit Indian mobile number (it starts with 6, 7, 8 or 9). | 10 अंकी भारतीय मोबाईल नंबर टाका (तो 6, 7, 8 किंवा 9 ने सुरू होतो). |
| `auth.phone.codeTitle` | Enter the code from the SMS | SMS ने आलेला कोड टाका |
| `auth.phone.codeSentTo` | We sent a 6-digit code to {phone}. | {phone} वर 6 अंकी कोड पाठवला आहे. |
| `auth.phone.changeNumber` | Change number | नंबर बदला |
| `auth.phone.codeLabel` | 6-digit code | 6 अंकी कोड |
| `auth.phone.codeLength` | The code has {length} digits. | कोड {length} अंकी आहे. |
| `auth.phone.verify` | Continue | पुढे |
| `auth.phone.checking` | Checking… | तपासतोय… |
| `auth.phone.notReceived` | Didn't get the SMS? | SMS आला नाही? |
| `auth.phone.resend` | Send the code again | पुन्हा कोड पाठवा |
| `auth.phone.resendIn` | Send again in {seconds} s | {seconds} सेकंदांनी पुन्हा पाठवता येईल |
| `auth.phone.resent` | New code sent. | नवीन कोड पाठवला. |
| `auth.phone.codeWrong` | This code is wrong or has expired. Check it, or ask for a new code. | हा कोड चुकीचा आहे किंवा त्याची वेळ संपली. पुन्हा पाहा, नाहीतर नवीन कोड मागवा. |
| `auth.phone.tooMany` | Too many codes were asked for this number. Please try again after some time, or sign in with email. | या नंबरसाठी खूप वेळा कोड मागवला. थोड्या वेळाने पुन्हा प्रयत्न करा, किंवा ईमेलने या. |
| `auth.phone.tooManyTries` | Too many wrong tries. Wait 15 minutes, then ask for a new code. | खूप वेळा चुकीचा कोड टाकला. 15 मिनिटं थांबा आणि मग नवीन कोड मागवा. |
| `auth.phone.sendFailed` | We couldn't send the SMS right now. Please try again in a little while, or sign in with email. | आत्ता SMS पाठवता आला नाही. थोड्या वेळाने पुन्हा प्रयत्न करा, किंवा ईमेलने या. |
| `auth.phone.unavailable` | Sign-in with mobile number is coming soon. Please use email for now. | मोबाईल नंबरने लॉग इन लवकरच सुरू होईल. सध्या ईमेलने या. |
| `auth.phone.taken` | This mobile number is already linked to another account. | हा मोबाईल नंबर दुसऱ्या खात्याला जोडलेला आहे. |
| `auth.reauthNeeded` | For safety, please log out and log in again, then try once more. | सुरक्षेसाठी एकदा लॉग आउट करून पुन्हा लॉग इन करा, मग परत प्रयत्न करा. |
| `auth.forgotPhoneNote` | Do you sign in with your mobile number? Then you don't need a password: log in with the code we send by SMS. | मोबाईल नंबरने लॉग इन करता? मग पासवर्ड लागत नाही: SMS ने आलेल्या कोडने लॉग इन करा. |
| `auth.forgotPhoneLink` | Log in with mobile number | मोबाईल नंबरने लॉग इन करा |

### Settings → Account (mobile number and email) (9)

| Key | English | Marathi |
|---|---|---|
| `settings.account.phone` | Mobile number | मोबाईल नंबर |
| `settings.account.notAdded` | Not added | जोडलेला नाही |
| `settings.account.addPhone` | Add mobile number | मोबाईल नंबर जोडा |
| `settings.account.addEmail` | Add email | ईमेल जोडा |
| `settings.account.addEmailHint` | Then you can also log in with this email and password. It stays the same account; nothing else changes. | मग या ईमेल आणि पासवर्डनेही लॉग इन करता येईल. खातं एकच राहील; बाकी काहीही बदलणार नाही. |
| `settings.account.emailLinkSent` | We sent a link to {email}. Open it to finish adding the email. | {email} वर एक लिंक पाठवली आहे. ती उघडली की ईमेल जोडला जाईल. |
| `settings.account.phoneAdded` | Mobile number added. You can now log in with it too. | मोबाईल नंबर जोडला. आता त्यानेही लॉग इन करता येईल. |
| `settings.account.emailAlreadyAdded` | This account already has an email. | या खात्याला आधीच ईमेल जोडलेला आहे. |
| `settings.account.phoneAlreadyAdded` | This account already has a mobile number. | या खात्याला आधीच मोबाईल नंबर जोडलेला आहे. |

### Lite tabs, Lite home and "this is in Pro" (21)

| Key | English | Marathi |
|---|---|---|
| `nav.lite.setup` | My setup | माझा सेटअप |
| `nav.lite.shop` | My shop | माझं दुकान |
| `nav.lite.help` | Help | मदत |
| `proGate.title` | This is in Pro | हे Pro मध्ये आहे |
| `proGate.bodySwitch` | This page is part of Pro. Open Pro to use it — nothing you made will be lost. | हे पान Pro मध्ये आहे. ते वापरायला Pro उघडा — तुमचं काहीही हरवणार नाही. |
| `proGate.bodySetup` | First, let's finish your shop's details and digital setup. When that is done, Pro opens for you. | आधी तुमच्या दुकानाची माहिती आणि डिजिटल सेटअप पूर्ण करूया. ते झालं की Pro तुमच्यासाठी उघडेल. |
| `proGate.openPro` | Open Pro | Pro उघडा |
| `proGate.continueProfile` | Finish shop details | दुकानाची माहिती पूर्ण करा |
| `proGate.goSetup` | Go to My setup | माझा सेटअप उघडा |
| `liteHome.next.title` | Let's do this now | आता हे करूया |
| `liteHome.profile.title` | Finish your shop's details | तुमच्या दुकानाची माहिती पूर्ण करा |
| `liteHome.profile.body` | {done} of {total} steps done | {total} पैकी {done} पायऱ्या झाल्या |
| `liteHome.profile.start` | Continue | पुढे चला |
| `liteHome.profileDone` | Your shop's details are complete. | तुमच्या दुकानाची माहिती पूर्ण झाली. |
| `liteHome.setup.title` | Your digital setup | तुमचा डिजिटल सेटअप |
| `liteHome.setup.body` | Website, Google profile, Facebook, Instagram and a Review QR — soon you can set these up right here. | वेबसाइट, Google profile, Facebook, Instagram आणि Review QR — हे सगळं लवकरच इथूनच करता येईल. |
| `liteHome.today.title` | Today's post | आजची पोस्ट |
| `liteHome.today.make` | Make today's post | आजची पोस्ट बनवा |
| `liteHome.today.share` | Send on WhatsApp | WhatsApp वर पाठवा |
| `liteHome.today.hint` | Copy it or send it on WhatsApp. Posting to Facebook and Instagram from here comes after the digital setup. | कॉपी करा किंवा WhatsApp वर पाठवा. Facebook आणि Instagram वर इथून टाकणं डिजिटल सेटअपनंतर करता येईल. |
| `liteShop.subtitle` | This is how customers will see your shop. Tap “Change” to fix anything. | ग्राहकांना तुमचं दुकान असं दिसेल. काही बदलायचं असेल तर “बदला” दाबा. |

### Help (11)

| Key | English | Marathi |
|---|---|---|
| `help.title` | Help | मदत |
| `help.subtitle` | We are here to help you. | आम्ही तुमच्या मदतीला आहोत. |
| `help.contactTitle` | Talk to us | आमच्याशी बोला |
| `help.call` | Call us | आम्हाला फोन करा |
| `help.email` | Write an email | ई-मेल लिहा |
| `help.noContact` | Our phone number will be shown here soon. | आमचा फोन नंबर लवकरच इथे दिसेल. |
| `help.contactPage` | All contact details | संपर्काची सगळी माहिती |
| `help.guides.title` | Step-by-step guides | पायरी-पायरीने मार्गदर्शन |
| `help.guides.body` | Simple guides with pictures for every setup step. | प्रत्येक सेटअप पायरीसाठी चित्रांसह सोपं मार्गदर्शन. |
| `help.ask.title` | I don't understand — ask | मला समजलं नाही, विचारा |
| `help.ask.body` | Ask in your own words and get a simple answer. | तुमच्या शब्दांत विचारा आणि सोपं उत्तर मिळवा. |

### Shop profile, one question per screen (70)

| Key | English | Marathi |
|---|---|---|
| `validation.time` | Choose a valid time. | योग्य वेळ निवडा. |
| `profile.later` | I'll do it later | नंतर करतो |
| `profile.required` | required | आवश्यक |
| `profile.close` | Close | बंद करा |
| `profile.name.title` | What is your shop's name? | तुमच्या दुकानाचं नाव काय आहे? |
| `profile.name.help` | Write or say it just as it is on your signboard. | पाटीवर जसं लिहिलं आहे तसंच लिहा किंवा बोला. |
| `profile.category.title` | What kind of shop is it? | तुमचं दुकान कशाचं आहे? |
| `profile.category.help` | Pick one. You can change it later. | एक निवडा. नंतर बदलता येईल. |
| `profile.contact.title` | Which number should customers call? | ग्राहकांनी कोणत्या नंबरवर फोन करायचा? |
| `profile.contact.help` | Customers will use this number to reach you. | ग्राहक तुम्हाला या नंबरवर संपर्क करतील. |
| `profile.contact.sameWhatsapp` | WhatsApp is on this number too | WhatsApp पण याच नंबरवर आहे |
| `profile.address.title` | Where is your shop? | तुमचं दुकान कुठे आहे? |
| `profile.address.help` | This helps customers find your shop. | यामुळे ग्राहकांना दुकान शोधायला सोपं जाईल. |
| `profile.address.pickDistrict` | Choose your district | जिल्हा निवडा |
| `profile.language.title` | Which language is easiest for you? | तुम्हाला कोणती भाषा सोपी वाटते? |
| `profile.language.help` | The app and your posts will use this language. You can change it later. | ॲप आणि तुमच्या पोस्ट याच भाषेत असतील. नंतर बदलता येईल. |
| `profile.photo.title` | Add a photo of your shop or your logo | दुकानाचा फोटो किंवा लोगो टाका |
| `profile.photo.help` | Customers recognise a shop from its photo. | फोटोमुळे ग्राहक दुकान लगेच ओळखतात. |
| `profile.photo.pick` | Choose a photo | फोटो निवडा |
| `profile.photo.pickHelp` | Take one with the camera or choose from the gallery | कॅमेऱ्याने काढा किंवा गॅलरीतून निवडा |
| `profile.photo.saved` | Photo saved. | फोटो सेव्ह झाला. |
| `profile.photo.alt` | Shop photo | दुकानाचा फोटो |
| `profile.description.title` | Tell us about your shop in 2–3 lines | तुमच्या दुकानाबद्दल 2-3 ओळी सांगा |
| `profile.description.help` | What you sell, since when, what is special — in your own words. | काय विकता, किती वर्षांपासून, काय खास आहे — तुमच्या शब्दांत. |
| `profile.description.placeholder` | e.g. Fresh groceries and home delivery since 2010. | उदा. 2010 पासून ताजा किराणा आणि घरपोच सेवा. |
| `profile.description.helpWrite` | Help me write | लिहायला मदत करा |
| `profile.description.helpHint` | Tidies your own words; it never adds new facts. Uses 1 AI post from your plan. | तुमचेच शब्द नीट करून देतो, नवीन माहिती टाकत नाही. तुमच्या प्लॅनमधली 1 AI पोस्ट वापरली जाईल. |
| `profile.description.needMore` | First write or say a few words (at least 10 letters). | आधी थोडं लिहा किंवा बोला (किमान 10 अक्षरं). |
| `profile.description.polished` | Done. Read it, change anything you like, then tap “Next”. | नीट केलं. वाचून पाहा, हवं तर बदला, मग “पुढे” दाबा. |
| `profile.description.undo` | Bring back my words | माझे शब्द परत आणा |
| `profile.offerings.title` | What do you sell, or which services do you give? | तुम्ही काय विकता किंवा कोणती सेवा देता? |
| `profile.offerings.help` | Add your main items one by one. Price and photo only if you want. | मुख्य वस्तू किंवा सेवा एकेक करून टाका. किंमत आणि फोटो हवं तरच. |
| `profile.offerings.list` | Your list ({count} / {max}) | तुमची यादी ({count} / {max}) |
| `profile.offerings.addFirst` | Add the first one | पहिली वस्तू किंवा सेवा टाका |
| `profile.offerings.addAnother` | Add another | अजून एक टाका |
| `profile.offerings.name` | Name | नाव |
| `profile.offerings.namePlaceholder` | e.g. Basmati rice | उदा. बासमती तांदूळ |
| `profile.offerings.kindLabel` | What is it? | हे काय आहे? |
| `profile.offerings.kind.PRODUCT` | Product | वस्तू |
| `profile.offerings.kind.SERVICE` | Service | सेवा |
| `profile.offerings.price` | Price | किंमत |
| `profile.offerings.priceHint` | In your own words. Leave it empty to show no price. | तुमच्या शब्दांत. रिकामं ठेवलं तर किंमत दिसणार नाही. |
| `profile.offerings.pricePlaceholder` | e.g. ₹40 / kg | उदा. ₹40 / किलो |
| `profile.offerings.photo` | Add a photo (optional) | फोटो टाका (हवा असल्यास) |
| `profile.offerings.add` | Add to my list | यादीत टाका |
| `profile.offerings.remove` | Remove {name} | {name} काढा |
| `profile.offerings.limit` | Your list is full. Remove one to add another. | यादी भरली आहे. नवीन टाकायला आधी एखादी काढा. |
| `profile.hours.title` | When is your shop open? | दुकान कधी उघडं असतं? |
| `profile.hours.help` | Set the time for each day. Turn off the days you are closed. | प्रत्येक दिवसाची वेळ निवडा. सुट्टीचा दिवस बंद करा. |
| `profile.hours.copyAll` | Same time for every day | सगळ्या दिवसांना हीच वेळ |
| `profile.hours.copied` | The first open day's time is now set for every day. | पहिल्या दिवसाची वेळ सगळ्या दिवसांना लावली. |
| `profile.hours.closed` | Closed | बंद |
| `profile.hours.openOn` | Open on {day} | {day} उघडं |
| `profile.hours.opensAt` | {day}: opens at | {day}: उघडण्याची वेळ |
| `profile.hours.closesAt` | {day}: closes at | {day}: बंद होण्याची वेळ |
| `profile.hours.closeAfterOpen` | Closing time must be after opening time. | बंद होण्याची वेळ उघडण्याच्या वेळेनंतर हवी. |
| `profile.hours.invalid` | Please check the times. | कृपया वेळा तपासा. |
| `profile.preview.title` | This is how your digital identity will look | तुमची डिजिटल ओळख अशी दिसेल |
| `profile.preview.help` | Check everything. To change something, tap “Change”. | सगळं बरोबर आहे का पाहा. काही बदलायचं असेल तर “बदला” दाबा. |
| `profile.preview.confirm` | Looks right, continue | बरोबर आहे, पुढे चला |
| `profile.preview.missingRequired` | Please fill in the required details first. | आधी आवश्यक माहिती भरा. |
| `profile.preview.add` | Add | टाका |
| `profile.preview.photo` | Shop photo | दुकानाचा फोटो |
| `profile.preview.about` | About the shop | दुकानाबद्दल |
| `profile.preview.contact` | Phone | फोन |
| `profile.preview.address` | Address | पत्ता |
| `profile.preview.hours` | Opening hours | दुकानाची वेळ |
| `profile.preview.offerings` | Products and services | वस्तू आणि सेवा |
| `profile.preview.language` | Language | भाषा |
| `profile.preview.more` | +{count} more | +{count} आणखी |

### Staff pages (1)

| Key | English | Marathi |
|---|---|---|
| `admin.col.account` | Email / mobile | ईमेल / मोबाईल |
