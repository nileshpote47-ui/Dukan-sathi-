# Competitor features stage 33 — Marathi words for the QR join page

**Status: written on the owner's standing go-ahead ("dont ask me do on your own", 2026-12-16); the owner can ask for
any word to be changed.**

Every Marathi string that stage 33 adds or changes. Hindi follows the same words (`lib/i18n/messages/hi.ts`).

Totals: **35 new, 3 changed.**

## Points for the owner to check

- The customer's button says **"हो, मला ऑफर पाठवा"**; under it, the consent line: **"बटण दाबलं की तुमचा नंबर फक्त
  {shop} च्या ग्राहक यादीत जातो. ते त्यांच्या स्वतःच्या WhatsApp वरून ऑफर पाठवतील. नको असेल तेव्हा STOP लिहा."**
- In "माझे ग्राहक" these customers are marked **"QR स्कॅन करून स्वतः जोडले"**.
- After joining the customer sees **"धन्यवाद! तुम्ही यादीत जोडले गेलात"** and an optional **"WhatsApp वर नमस्कार
  पाठवा"** button (the old ready message "नमस्कार {shop}, मला तुमच्या ऑफर WhatsApp वर पाठवा.").
- The QR picture now says **"फोनच्या कॅमेऱ्याने स्कॅन करा आणि तुमचा नंबर द्या"** under the QR.
- The customer's page is in the shop's post language (else the owner's app language), like the QR picture.

## New words

| Key | English | Marathi | Hindi |
|---|---|---|---|
| `ready.join.picture.helpPage` | Scan with your phone camera and give your number | फोनच्या कॅमेऱ्याने स्कॅन करा आणि तुमचा नंबर द्या | फ़ोन के कैमरे से स्कैन करें और अपना नंबर दें |
| `ready.join.howTitle` | How it works | हे कसं चालतं | यह कैसे काम करता है |
| `ready.join.how1` | The customer scans the QR. Your shop's page opens on their phone. | ग्राहक QR स्कॅन करतो. त्याच्या फोनवर तुमच्या दुकानाचं पान उघडतं. | ग्राहक QR स्कैन करता है। उसके फ़ोन पर आपकी दुकान का पेज खुलता है। |
| `ready.join.how2` | They type their mobile number (and their name, if they like) and tap "{button}". | तो आपला मोबाईल नंबर (आणि हवं तर नाव) लिहून "{button}" दाबतो. | वह अपना मोबाइल नंबर (और चाहे तो नाम) लिखकर "{button}" दबाता है। |
| `ready.join.how3` | They appear in "My customers" at once, marked "{source}". Send them offers from there. | तो लगेच 'माझे ग्राहक' मध्ये येतो, "{source}" असं लिहून. मग तिथून त्याला ऑफर पाठवा. | वह तुरंत 'मेरे ग्राहक' में आ जाता है, "{source}" लिखा हुआ। फिर वहीं से उसे ऑफ़र भेजें। |
| `ready.join.count` | Joined through this QR so far: {count} | या QR वरून आतापर्यंत जोडलेले ग्राहक: {count} | इस QR से अब तक जुड़े ग्राहक: {count} |
| `ready.join.oldQr` | An old QR that opens WhatsApp straight away still works, but you have to add those customers by hand. Print this new QR and put it up instead. | थेट WhatsApp उघडणारा जुना QR लावला असेल तर तो चालत राहील, पण त्यातून आलेले ग्राहक तुम्हाला हाताने जोडावे लागतील. त्याऐवजी हा नवीन QR print करून लावा. | सीधे WhatsApp खोलने वाला पुराना QR लगा हो तो वह चलता रहेगा, पर उससे आए ग्राहक आपको हाथ से जोड़ने होंगे। उसकी जगह यह नया QR प्रिंट करके लगाएँ। |
| `ready.join.newTitle` | Make a new QR | नवीन QR बनवा | नया QR बनाएँ |
| `ready.join.newHelp` | Only if your QR went somewhere it should not (for example online): the old QR stops working at once, so print the new one. | फक्त तुमचा QR नको त्या ठिकाणी (उदा. ऑनलाइन) गेला असेल तर: जुना QR लगेच बंद होतो, म्हणून नवीन QR पुन्हा print करा. | सिर्फ़ तब जब आपका QR गलत जगह (जैसे ऑनलाइन) पहुँच गया हो: पुराना QR तुरंत बंद हो जाता है, इसलिए नया QR फिर से प्रिंट करें। |
| `ready.join.newButton` | Make a new QR | नवीन QR बनवा | नया QR बनाएँ |
| `ready.join.newConfirm` | Yes, stop the old QR | हो, जुना QR बंद करा | हाँ, पुराना QR बंद करें |
| `ready.join.newCancel` | Keep the old QR | जुनाच QR ठेवा | पुराना QR ही रखें |
| `ready.join.newDone` | New QR ready. Print it and put it up. | नवीन QR तयार. तो print करून लावा. | नया QR तैयार। इसे प्रिंट करके लगाएँ। |
| `ready.join.openPage` | See the page your customers see | ग्राहकांना दिसणारं पान पाहा | ग्राहकों को दिखने वाला पेज देखें |
| `publishing.contacts.source.qr_join` | Joined by scanning your QR | QR स्कॅन करून स्वतः जोडले | QR स्कैन करके खुद जुड़े |
| `join.page.lead` | Get offers and news from this shop on WhatsApp | या दुकानाच्या ऑफर आणि बातम्या WhatsApp वर मिळवा | इस दुकान के ऑफ़र और खबरें WhatsApp पर पाएँ |
| `join.page.phone` | Your WhatsApp number | तुमचा WhatsApp नंबर | आपका WhatsApp नंबर |
| `join.page.phoneHelp` | 10-digit mobile number | 10 अंकी मोबाईल नंबर | 10 अंकों का मोबाइल नंबर |
| `join.page.name` | Your name (if you like) | तुमचं नाव (हवं असल्यास) | आपका नाम (चाहें तो) |
| `join.page.submit` | Yes, send me offers | हो, मला ऑफर पाठवा | हाँ, मुझे ऑफ़र भेजें |
| `join.page.sending` | Adding… | जोडत आहे… | जोड़ रहे हैं… |
| `join.page.consent` | When you tap the button, your number goes only to {shop}'s customer list. They will send offers from their own WhatsApp. Reply STOP any time to stop. | बटण दाबलं की तुमचा नंबर फक्त {shop} च्या ग्राहक यादीत जातो. ते त्यांच्या स्वतःच्या WhatsApp वरून ऑफर पाठवतील. नको असेल तेव्हा STOP लिहा. | बटन दबाते ही आपका नंबर सिर्फ़ {shop} की ग्राहक सूची में जाता है। वे अपने WhatsApp से ऑफ़र भेजेंगे। कभी भी रोकना हो तो STOP लिखें। |
| `join.page.joinedTitle` | Thank you! You are on the list | धन्यवाद! तुम्ही यादीत जोडले गेलात | धन्यवाद! आप सूची में जुड़ गए |
| `join.page.joinedBody` | {shop} can now send you offers on WhatsApp. | {shop} आता तुम्हाला WhatsApp वर ऑफर पाठवू शकतात. | {shop} अब आपको WhatsApp पर ऑफ़र भेज सकते हैं। |
| `join.page.sayHello` | Say hello on WhatsApp | WhatsApp वर नमस्कार पाठवा | WhatsApp पर नमस्ते भेजें |
| `join.page.sayHelloHelp` | A hello helps the shop recognise your number. | नमस्कार पाठवला की दुकानदाराला तुमचा नंबर ओळखता येतो. | नमस्ते भेजने से दुकानदार आपका नंबर पहचान पाते हैं। |
| `join.page.badPhone` | Type a 10-digit Indian mobile number. | 10 अंकी भारतीय मोबाईल नंबर लिहा. | 10 अंकों का भारतीय मोबाइल नंबर लिखें। |
| `join.page.badName` | Keep the name under 80 letters. | नाव 80 अक्षरांपेक्षा लहान लिहा. | नाम 80 अक्षरों से छोटा लिखें। |
| `join.page.full` | This shop's list is full for now. Send them a WhatsApp message instead. | या दुकानाची यादी सध्या भरली आहे. थेट WhatsApp वर मेसेज पाठवा. | इस दुकान की सूची अभी भरी है। सीधे WhatsApp पर मैसेज भेजें। |
| `join.page.limited` | Too many tries just now. Please try again in a little while. | आत्ता खूप वेळा प्रयत्न झाले. थोड्या वेळाने पुन्हा करा. | अभी बहुत बार कोशिश हुई। थोड़ी देर बाद फिर करें। |
| `join.page.unavailable` | Could not add you just now. Try again later, or send the shop a WhatsApp message. | आत्ता जोडता आलं नाही. थोड्या वेळाने पुन्हा करा, किंवा दुकानाला थेट WhatsApp वर मेसेज पाठवा. | अभी जोड़ नहीं पाए। थोड़ी देर बाद फिर करें, या दुकान को सीधे WhatsApp पर मैसेज भेजें। |
| `join.page.offline` | No internet. Tap again when the net is back. | नेट नाही. नेट आलं की पुन्हा दाबा. | नेट नहीं है। नेट आने पर फिर दबाएँ। |
| `join.page.gone` | This QR no longer works | हा QR आता चालत नाही | यह QR अब काम नहीं करता |
| `join.page.goneHelp` | Ask the shop for their new QR. | दुकानदाराला नवीन QR विचारा. | दुकानदार से नया QR माँगें। |
| `join.page.madeWith` | Page made with {name} | {name} वर बनवलेलं पान | {name} पर बना पेज |

## Changed words (new text)

| Key | English | Marathi | Hindi |
|---|---|---|---|
| `ready.join.desc` | Customers scan it and add themselves to your list | ग्राहक स्कॅन करून स्वतःच तुमच्या यादीत येतात | ग्राहक स्कैन करके खुद आपकी सूची में जुड़ते हैं |
| `ready.join.help` | Put it on your counter. A customer scans it, types their mobile number and taps "Yes, send me offers": they are added to "My customers" by themselves. | हा QR काउंटरवर लावा. ग्राहक स्कॅन करून आपला मोबाईल नंबर लिहितो आणि "हो, मला ऑफर पाठवा" दाबतो: तो आपोआप 'माझे ग्राहक' मध्ये येतो. | इसे काउंटर पर लगाएँ। ग्राहक स्कैन करके अपना मोबाइल नंबर लिखता है और "हाँ, मुझे ऑफ़र भेजें" दबाता है: वह अपने आप 'मेरे ग्राहक' में आ जाता है। |
| `customers.grow.help` | Put the "join for offers" QR on your counter. Customers scan it, give their number and are added to this list by themselves. | काउंटरवर "ऑफरसाठी जोडा" QR लावा. ग्राहक स्कॅन करून आपला नंबर देतात आणि या यादीत आपोआप जोडले जातात. | काउंटर पर "ऑफ़र के लिए जुड़ें" QR लगाएँ। ग्राहक स्कैन करके अपना नंबर देते हैं और इस सूची में अपने-आप जुड़ जाते हैं। |
