# Competitor features stage 2 — Marathi words for the owner to approve

**Status: approved by the owner on 2026-12-12** ("हो, शब्द मंजूर, main वर deploy कर").

Every Marathi string that stage 2 ("तयार चित्रं": दरपत्रक, व्हिजिटिंग कार्ड, शुभेच्छा, Review मागा) adds. It was built on 2026-12-12. Hindi follows the same words (`lib/i18n/messages/hi.ts`). Words in `{curly brackets}` are filled in by the app: a number, the shop name, a link or a date. Changed strings: none.

Totals: **172 new**. 74 are screen words and 98 are greeting words (31 good-morning lines, 17 festival titles plus one festival line, and 16 special days × 3).

## Points for the owner to check

- **Language:** pictures use the shop's language. That is the profile's content language, else the app language.
- **Digits:** dates and prices on pictures always use 0–9 digits, like the prices the owner types.
- **Visiting card address:** the address is street, village, taluka, district and PIN. The state is left off to save space, and the district shows in Marathi (पुणे). The village shows exactly as the owner typed it.
- **A4 page:** one page holds **10 cards** (85 × 55 mm, normal visiting-card size). The plan first said 8; 10 fit with a 10 mm margin.
- **QR code:** the QR on the card opens the shop website when it is public, else the shop's Google Maps link. With neither, the card has no QR, and the page shows "add the Google Maps link".
- **1 May:** in Maharashtra it shows only महाराष्ट्र दिन. Outside Maharashtra it shows कामगार दिन. A shop with no state saved counts as Maharashtra.
- **Upcoming days:** the greeting page shows today's festival/day plus up to 3 coming in the next 10 days. Good morning is always there.
- **File names:** downloaded files have English letters only, because many phones save Marathi file names as "download". An English shop name gives `shree-ganesh-kirana-rate-card.jpg`; a Marathi-only name gives `dukaan-rate-card.jpg`.
- **Cost and sharing:** nothing uses a credit or AI. Nothing is posted to Facebook/Instagram; the owner shares from the phone menu (WhatsApp, status, save).

## Hub, Home card, My Dukaan line, menu (13)

Shown in Lite and Pro. `ready.<tool>.title` / `.desc` are the four tiles.

| Key | English | Marathi |
|---|---|---|
| `ready.title` | Ready pictures for your shop | दुकानासाठी तयार चित्रं |
| `ready.help` | Made from your shop's own details. Send them on WhatsApp, put them on your status or save them. No credits used. | तुमच्या दुकानाच्या माहितीवरून बनतात. WhatsApp वर पाठवा, स्टेटसला ठेवा किंवा फोनमध्ये जतन करा. एकही क्रेडिट लागत नाही. |
| `ready.homeHelp` | Rate card, visiting card, greetings and a review message, ready in one tap. | दरपत्रक, व्हिजिटिंग कार्ड, शुभेच्छा आणि review चा मेसेज, एका टॅपमध्ये तयार. |
| `ready.all` | See all | सगळं पाहा |
| `ready.rate.title` | Rate card | दरपत्रक |
| `ready.rate.desc` | Today's prices in one picture | आजचे भाव एका चित्रात |
| `ready.card.title` | Visiting card | व्हिजिटिंग कार्ड |
| `ready.card.desc` | Your shop's card to send or print | पाठवायला किंवा छापायला दुकानाचं कार्ड |
| `ready.greet.title` | Greetings | शुभेच्छा |
| `ready.greet.desc` | Good morning, festivals and special days | शुभ सकाळ, सण आणि खास दिवस |
| `ready.review.title` | Ask for reviews | ग्राहकांना review मागा |
| `ready.review.desc` | A ready WhatsApp message with your review link | Review link सह तयार WhatsApp मेसेज |
| `nav.ready` | Ready pictures | तयार चित्रं |

## Shared: picture size, share, footer on pictures (10)

`ready.footer.phone` is printed on the rate card and greeting pictures (shop name above it).

| Key | English | Marathi |
|---|---|---|
| `ready.footer.phone` | Call: {phone} | संपर्क: {phone} |
| `ready.share.button` | Share | शेअर करा |
| `ready.share.download` | Download | डाउनलोड |
| `ready.share.preparing` | Preparing the picture… | चित्र तयार होत आहे… |
| `ready.share.hint` | In the menu choose WhatsApp: send it to a customer, a group or "My status". | मेनूमध्ये WhatsApp निवडा: ग्राहकाला, ग्रुपमध्ये किंवा “माझे स्टेटस” ला पाठवा. |
| `ready.share.shared` | Done ✓ Make another one any time. | झालं ✓ हवं तेव्हा अजून एक बनवा. |
| `ready.share.downloaded` | The picture is saved on your phone. Open WhatsApp to send it. | चित्र फोनमध्ये जतन झालं. पाठवायला WhatsApp उघडा. |
| `ready.size.label` | Size | आकार |
| `ready.size.post` | Post | पोस्ट |
| `ready.size.status` | Status (full screen) | स्टेटस (पूर्ण स्क्रीन) |

## दरपत्रक (rate card) (23)

`ready.rate.heading.*` is the big heading on the picture. Prices the owner types are saved to the profile when they tap “भाव जतन करा”.

| Key | English | Marathi |
|---|---|---|
| `ready.rate.help` | Tick the items to show and check their prices. The picture changes as you type. | दाखवायच्या वस्तूंवर टिक करा आणि त्यांचे भाव तपासा. तुम्ही लिहाल तसं चित्र बदलतं. |
| `ready.rate.emptyTitle` | Your list of products is empty | तुमची वस्तूंची यादी अजून रिकामी आहे |
| `ready.rate.emptyHelp` | Add what you sell or the services you give, with prices. The rate card is made from that list. | तुम्ही काय विकता किंवा कोणती सेवा देता ते भावासकट टाका. दरपत्रक त्याच यादीतून बनतं. |
| `ready.rate.addItems` | Add products | वस्तू टाका |
| `ready.rate.alt` | Rate card picture | दरपत्रकाचं चित्र |
| `ready.rate.pickOne` | Tick at least one item with a price to make the picture. | चित्र बनवण्यासाठी भाव असलेल्या किमान एका वस्तूवर टिक करा. |
| `ready.rate.titleLabel` | Heading on the picture | चित्रावरचं शीर्षक |
| `ready.rate.heading.today` | Today's prices | आजचे भाव |
| `ready.rate.heading.list` | Price list | दरपत्रक |
| `ready.rate.heading.services` | Services and rates | सेवा आणि दर |
| `ready.rate.picture.today` | Today's prices | आजचे भाव |
| `ready.rate.picture.list` | Price list | दरपत्रक |
| `ready.rate.picture.services` | Services and rates | सेवा आणि दर |
| `ready.rate.unsaved` | Prices you changed are not saved yet. Tap "Save prices" to keep them in your profile. | बदललेले भाव अजून जतन झाले नाहीत. ते profile मध्ये ठेवायला "भाव जतन करा" दाबा. |
| `ready.rate.itemsTitle` | What to show | काय दाखवायचं |
| `ready.rate.count` | {n} / {max} on the picture | चित्रावर {n} / {max} |
| `ready.rate.itemsHelp` | Write the price in your own words, like "₹40/kg". Items without a price are not shown. | भाव तुमच्या शब्दांत लिहा, जसं "₹40 किलो". भाव नसलेल्या वस्तू चित्रावर येत नाहीत. |
| `ready.rate.priceLabel` | Price of {name} | {name} चा भाव |
| `ready.rate.pricePlaceholder` | e.g. ₹40/kg | उदा. ₹40 किलो |
| `ready.rate.full` | The picture holds {max} items. Untick one to add another. | चित्रात {max} वस्तू मावतात. दुसरी टाकायला एखादी काढा. |
| `ready.rate.save` | Save prices | भाव जतन करा |
| `ready.rate.saved` | Prices saved in your profile ✓ | भाव profile मध्ये जतन झाले ✓ |
| `ready.rate.editList` | Add or change items | वस्तू टाका किंवा बदला |

## व्हिजिटिंग कार्ड (14)

`ready.card.phone` / `whatsapp` / `address` and `ready.card.qr.*` are printed on the card.

| Key | English | Marathi |
|---|---|---|
| `ready.card.help` | Made from your shop's saved name, phone and address. Send it on WhatsApp or print it. | दुकानाचं जतन केलेलं नाव, फोन आणि पत्ता यांवरून बनतं. WhatsApp वर पाठवा किंवा छापा. |
| `ready.card.alt` | Visiting card of {name} | {name} चं व्हिजिटिंग कार्ड |
| `ready.card.print` | Print {n} cards on one page | एका पानावर {n} कार्ड print करा |
| `ready.card.printHelp` | {n} cards fit on one A4 page. Cut along the light lines. "Save as PDF" in the same menu makes a PDF too. | एका A4 पानावर {n} कार्ड बसतात. हलक्या रेषांवर कापा. याच मेनूमध्ये "Save as PDF" निवडून PDF पण बनवता येईल. |
| `ready.card.printNow` | Print | Print करा |
| `ready.card.missingTitle` | Add these to make the card complete | कार्ड पूर्ण करायला हे भरा |
| `ready.card.missing.contact` | Phone number | फोन नंबर |
| `ready.card.missing.address` | Shop address | दुकानाचा पत्ता |
| `ready.card.missing.qr` | Google Maps link (for the QR code) | Google Maps link (QR साठी) |
| `ready.card.phone` | Phone | फोन |
| `ready.card.whatsapp` | WhatsApp | WhatsApp |
| `ready.card.address` | Address | पत्ता |
| `ready.card.qr.website` | Scan for our website | वेबसाइटसाठी स्कॅन करा |
| `ready.card.qr.maps` | Scan for directions | रस्त्यासाठी स्कॅन करा |

## शुभेच्छा page (buttons) (5)

| Key | English | Marathi |
|---|---|---|
| `ready.greet.help` | A greeting with your shop's name. Post one every day so customers remember your shop. | दुकानाच्या नावासह शुभेच्छा. रोज एक टाका, म्हणजे ग्राहकांना दुकानाची आठवण राहील. |
| `ready.greet.pick` | Choose a greeting | शुभेच्छा निवडा |
| `ready.greet.upcoming` | {name} · {date} | {name} · {date} |
| `ready.greet.nextLine` | Another line | दुसरी ओळ |
| `ready.greet.note` | These are ready-made words. Your shop's name and phone number go at the bottom. | हे तयार शब्द आहेत. खाली तुमच्या दुकानाचं नाव आणि फोन नंबर येतो. |

## Review मागा (page and Review QR step) (9)

`ready.review.message` is the WhatsApp message; `{shop}` is the shop name and `{link}` the saved Google review link. The owner can change it before sending.

| Key | English | Marathi |
|---|---|---|
| `ready.review.help` | Send it to happy customers. More good reviews help new customers find your shop and trust it. | समाधानी ग्राहकांना पाठवा. जास्त चांगले review असले की नवे ग्राहक दुकान शोधतात आणि विश्वास ठेवतात. |
| `ready.review.label` | Message (you can change it) | मेसेज (हवा तर बदला) |
| `ready.review.hint` | WhatsApp opens on your phone and you choose who to send it to. The app sends nothing itself. | तुमच्या फोनवर WhatsApp उघडेल; कोणाला पाठवायचं ते तुम्ही निवडा. ॲप स्वतः काहीही पाठवत नाही. |
| `ready.review.message` | Namaste! Thank you for visiting {shop}. If you liked our service, please give us a review on Google. It takes just a minute:<br>{link}<br>Thank you! | नमस्कार! {shop} मध्ये आल्याबद्दल धन्यवाद. आमची सेवा आवडली असेल तर कृपया Google वर review द्या. फक्त एक मिनिट लागेल:<br>{link}<br>धन्यवाद! |
| `ready.review.emptyTitle` | Save your Google review link first | आधी Google review link जतन करा |
| `ready.review.emptyHelp` | The message needs your shop's review link. Save it once in the Review QR step; it takes a minute. | मेसेजमध्ये तुमच्या दुकानाची review link लागते. ती Review QR च्या पायरीत एकदा जतन करा, एक मिनिट लागेल. |
| `ready.review.addLink` | Save review link | Review link जतन करा |
| `ready.review.stepTitle` | Ask customers on WhatsApp | ग्राहकांना WhatsApp वर मागा |
| `ready.review.stepHelp` | A ready message with this link. Send it to happy customers. | या link सह तयार मेसेज. समाधानी ग्राहकांना पाठवा. |

## शुभ सकाळ — 31 lines (one per day, “दुसरी ओळ” shows the next) (32)

The heading on the picture is `greet.morning.title`; the line under it changes every day of the month.

| Key | English | Marathi |
|---|---|---|
| `greet.morning.title` | Good morning | शुभ सकाळ |
| `greet.morning.1` | A new day, a new beginning. May today bring you joy. | नवा दिवस, नवी सुरुवात. आजचा दिवस आनंदाचा जावो. |
| `greet.morning.2` | A smiling face is the best start to any day. | हसतमुख चेहरा हीच दिवसाची खरी सुरुवात. |
| `greet.morning.3` | Hard work always pays off. Let's give today our best. | मेहनतीला यश नक्की मिळतं. आजही मनापासून काम करूया. |
| `greet.morning.4` | Wishing you a sweet and prosperous day. | तुमचा दिवस गोड आणि भरभराटीचा जावो. |
| `greet.morning.5` | May today be full of little joys. | छोट्या छोट्या आनंदांनी आजचा दिवस भरून जावो. |
| `greet.morning.6` | Trust and hard work are the keys to success. | विश्वास आणि मेहनत, हीच यशाची गुरुकिल्ली. |
| `greet.morning.7` | May today bring you a new opportunity. | आजचा दिवस तुमच्यासाठी नवी संधी घेऊन येवो. |
| `greet.morning.8` | Good thoughts, a happy mind, a successful day. | चांगले विचार, आनंदी मन, यशस्वी दिवस. |
| `greet.morning.9` | Good health is real wealth. Take care of yourself. | चांगलं आरोग्य हीच खरी संपत्ती. स्वतःची काळजी घ्या. |
| `greet.morning.10` | Every morning is a fresh page. Let's write it well. | प्रत्येक सकाळ एक नवं पान आहे. ते सुंदर लिहूया. |
| `greet.morning.11` | May your home be filled with happiness, peace and contentment. | तुमच्या घरात सुख, शांती आणि समाधान नांदो. |
| `greet.morning.12` | Time with our loved ones is true happiness. | आपल्या माणसांसोबतचा वेळ हाच खरा आनंद. |
| `greet.morning.13` | Let's smile a little more and share a little more love today. | आज थोडं जास्त हसूया, थोडं जास्त प्रेम वाटूया. |
| `greet.morning.14` | Bread earned by hard work always tastes sweet. | कष्टाची भाकरी नेहमीच गोड लागते. |
| `greet.morning.15` | Good work begins with a good morning. | चांगल्या कामाची सुरुवात चांगल्या सकाळने होते. |
| `greet.morning.16` | With hope in your heart, every day is special. | मनात आशा असली की प्रत्येक दिवस खास असतो. |
| `greet.morning.17` | May today take you closer to your dreams. | आजचा दिवस तुम्हाला तुमच्या स्वप्नांच्या जवळ घेऊन जावो. |
| `greet.morning.18` | There is real joy in helping others. | दुसऱ्यांना मदत करण्यात खरा आनंद आहे. |
| `greet.morning.19` | A calm mind and a cheerful face make a good day. | शांत मन आणि प्रसन्न चेहरा, दिवस नक्कीच छान जाईल. |
| `greet.morning.20` | May all your wishes come true. | तुमच्या सगळ्या इच्छा पूर्ण होवोत. |
| `greet.morning.21` | Honesty is the greatest earning. | प्रामाणिकपणा हीच सगळ्यात मोठी कमाई. |
| `greet.morning.22` | New hope, new energy, a new day. | नवी उमेद, नवा उत्साह, नवा दिवस. |
| `greet.morning.23` | May today bring you happiness, health and success. | आजचा दिवस आनंदात, आरोग्यात आणि यशात जावो. |
| `greet.morning.24` | A cup of tea and good thoughts make a bright morning. | एक कप चहा आणि चांगले विचार, सकाळ प्रसन्न. |
| `greet.morning.25` | May the bond with our village and our people always stay strong. | आपल्या गावाची, आपल्या माणसांची साथ सदैव राहो. |
| `greet.morning.26` | Be patient; good days always come. | धीर धरा, चांगले दिवस नक्की येतात. |
| `greet.morning.27` | Every day is a new chance to learn. | प्रत्येक दिवस शिकण्याची एक नवी संधी आहे. |
| `greet.morning.28` | Joy grows when shared. Let's make someone smile today. | आनंद वाटला की वाढतो. आज कोणाला तरी हसवूया. |
| `greet.morning.29` | May your hard work bring great success today. | तुमच्या मेहनतीला आज भरघोस यश मिळो. |
| `greet.morning.30` | May God's grace always be with you. | ईश्वराची कृपा सदैव तुमच्यावर राहो. |
| `greet.morning.31` | May today bring joy and contentment to your family. | आजचा दिवस तुमच्या कुटुंबासाठी आनंदाचा आणि समाधानाचा जावो. |

## सण — titles on the picture (18)

Festivals come from the app’s festival calendar (same dates as before). The picture shows the title, then `greet.festival.line`, then the shop name and phone in the footer.

| Key | English | Marathi |
|---|---|---|
| `greet.festival.line` | Wishing you and your family happiness, good health and prosperity. | तुम्हाला आणि तुमच्या कुटुंबाला सुख, समृद्धी आणि आरोग्य लाभो. |
| `greet.festival.christmas` | Merry Christmas | नाताळच्या हार्दिक शुभेच्छा |
| `greet.festival.new_year` | Happy New Year | नववर्षाच्या हार्दिक शुभेच्छा |
| `greet.festival.makar_sankranti` | Happy Makar Sankranti | मकर संक्रांतीच्या हार्दिक शुभेच्छा |
| `greet.festival.republic_day` | Happy Republic Day | प्रजासत्ताक दिनाच्या हार्दिक शुभेच्छा |
| `greet.festival.maha_shivratri` | Happy Maha Shivratri | महाशिवरात्रीच्या हार्दिक शुभेच्छा |
| `greet.festival.eid_al_fitr` | Eid Mubarak | ईद मुबारक |
| `greet.festival.holi` | Happy Holi | होळीच्या हार्दिक शुभेच्छा |
| `greet.festival.gudi_padwa` | Happy Gudi Padwa | गुढीपाडव्याच्या हार्दिक शुभेच्छा |
| `greet.festival.ram_navami` | Happy Ram Navami | रामनवमीच्या हार्दिक शुभेच्छा |
| `greet.festival.akshaya_tritiya` | Happy Akshaya Tritiya | अक्षय्य तृतीयेच्या हार्दिक शुभेच्छा |
| `greet.festival.independence_day` | Happy Independence Day | स्वातंत्र्य दिनाच्या हार्दिक शुभेच्छा |
| `greet.festival.raksha_bandhan` | Happy Raksha Bandhan | रक्षाबंधनाच्या हार्दिक शुभेच्छा |
| `greet.festival.ganesh_chaturthi` | Happy Ganesh Chaturthi | गणेश चतुर्थीच्या हार्दिक शुभेच्छा |
| `greet.festival.navratri` | Happy Navratri | नवरात्रीच्या हार्दिक शुभेच्छा |
| `greet.festival.dussehra` | Happy Dussehra | दसऱ्याच्या हार्दिक शुभेच्छा |
| `greet.festival.dhanteras` | Happy Dhanteras | धनत्रयोदशीच्या हार्दिक शुभेच्छा |
| `greet.festival.diwali` | Happy Diwali | दिवाळीच्या हार्दिक शुभेच्छा |

## खास दिवस — 16 days × name / title / line (48)

`name` is the button, `title` the heading on the picture, `line` the words under it. Maharashtra only: शिवजयंती (19 Feb), मराठी भाषा दिन (27 Feb), महाराष्ट्र दिन (1 May), कृषी दिन (1 Jul). Outside Maharashtra 1 May shows कामगार दिन instead.

| Key | English | Marathi |
|---|---|---|
| `greet.day.youth_day.name` | Youth Day | युवा दिन |
| `greet.day.youth_day.title` | Happy National Youth Day | राष्ट्रीय युवा दिनाच्या शुभेच्छा |
| `greet.day.youth_day.line` | Remembering Swami Vivekananda: arise, awake, and do not stop till the goal is reached. | स्वामी विवेकानंदांना अभिवादन. उठा, जागे व्हा आणि ध्येय गाठेपर्यंत थांबू नका. |
| `greet.day.shivaji_jayanti.name` | Shiv Jayanti | शिवजयंती |
| `greet.day.shivaji_jayanti.title` | Shiv Jayanti greetings | शिवजयंतीच्या हार्दिक शुभेच्छा |
| `greet.day.shivaji_jayanti.line` | Respectful salutes to Chhatrapati Shivaji Maharaj. | छत्रपती शिवाजी महाराजांना मानाचा मुजरा! |
| `greet.day.marathi_day.name` | Marathi Language Day | मराठी भाषा गौरव दिन |
| `greet.day.marathi_day.title` | Happy Marathi Language Day | मराठी भाषा गौरव दिनाच्या शुभेच्छा |
| `greet.day.marathi_day.line` | Proud of our Marathi language, today and every day. | माझ्या मराठीचा अभिमान, आज आणि रोज. |
| `greet.day.womens_day.name` | Women's Day | महिला दिन |
| `greet.day.womens_day.title` | Happy Women's Day | जागतिक महिला दिनाच्या शुभेच्छा |
| `greet.day.womens_day.line` | A salute to every woman who runs a home, a farm or a business with strength. | घर, शेत आणि व्यवसाय समर्थपणे सांभाळणाऱ्या प्रत्येक स्त्रीला सलाम. |
| `greet.day.consumer_day.name` | Consumer Rights Day | ग्राहक हक्क दिन |
| `greet.day.consumer_day.title` | World Consumer Rights Day | जागतिक ग्राहक हक्क दिन |
| `greet.day.consumer_day.line` | Thank you, customers! Your trust is our biggest strength. | ग्राहकांनो, धन्यवाद! तुमचा विश्वास हीच आमची खरी ताकद. |
| `greet.day.ambedkar_jayanti.name` | Ambedkar Jayanti | भीम जयंती |
| `greet.day.ambedkar_jayanti.title` | Ambedkar Jayanti greetings | भीम जयंतीच्या हार्दिक शुभेच्छा |
| `greet.day.ambedkar_jayanti.line` | Respectful tributes to Dr. Babasaheb Ambedkar, architect of our Constitution. | संविधानाचे शिल्पकार डॉ. बाबासाहेब आंबेडकर यांना विनम्र अभिवादन. |
| `greet.day.maharashtra_day.name` | Maharashtra Day | महाराष्ट्र दिन |
| `greet.day.maharashtra_day.title` | Happy Maharashtra Day | महाराष्ट्र दिनाच्या हार्दिक शुभेच्छा |
| `greet.day.maharashtra_day.line` | Proud of our Maharashtra. Jai Maharashtra! | आपल्या महाराष्ट्राचा अभिमान. जय महाराष्ट्र! |
| `greet.day.labour_day.name` | Labour Day | कामगार दिन |
| `greet.day.labour_day.title` | Happy Labour Day | कामगार दिनाच्या शुभेच्छा |
| `greet.day.labour_day.line` | A salute to every hand that works hard and builds our country. | कष्ट करून देश घडवणाऱ्या प्रत्येक हाताला सलाम. |
| `greet.day.environment_day.name` | Environment Day | पर्यावरण दिन |
| `greet.day.environment_day.title` | World Environment Day | जागतिक पर्यावरण दिन |
| `greet.day.environment_day.line` | Plant a tree, save water, carry a cloth bag. Let's keep our village green. | झाड लावूया, पाणी वाचवूया, कापडी पिशवी वापरूया. आपलं गाव हिरवं ठेवूया. |
| `greet.day.yoga_day.name` | Yoga Day | योग दिन |
| `greet.day.yoga_day.title` | International Yoga Day | आंतरराष्ट्रीय योग दिन |
| `greet.day.yoga_day.line` | A little yoga every day for a healthy body and a calm mind. | निरोगी शरीर आणि शांत मनासाठी रोज थोडा योग. |
| `greet.day.krishi_din.name` | Krishi Din | कृषी दिन |
| `greet.day.krishi_din.title` | Happy Maharashtra Krishi Din | महाराष्ट्र कृषी दिनाच्या शुभेच्छा |
| `greet.day.krishi_din.line` | Respect to our farmers, who feed us all. | आपल्या सगळ्यांचं पोट भरणाऱ्या बळीराजाला मानाचा मुजरा. |
| `greet.day.doctors_day.name` | Doctors' Day | डॉक्टर्स डे |
| `greet.day.doctors_day.title` | Happy Doctors' Day | राष्ट्रीय डॉक्टर्स दिनाच्या शुभेच्छा |
| `greet.day.doctors_day.line` | Thank you to every doctor who cares for our health. | आपल्या आरोग्याची काळजी घेणाऱ्या प्रत्येक डॉक्टरांना धन्यवाद. |
| `greet.day.teachers_day.name` | Teachers' Day | शिक्षक दिन |
| `greet.day.teachers_day.title` | Happy Teachers' Day | शिक्षक दिनाच्या हार्दिक शुभेच्छा |
| `greet.day.teachers_day.line` | Grateful to every teacher who showed us the way. | आपल्याला योग्य वाट दाखवणाऱ्या सर्व गुरुजनांना वंदन. |
| `greet.day.gandhi_jayanti.name` | Gandhi Jayanti | गांधी जयंती |
| `greet.day.gandhi_jayanti.title` | Gandhi Jayanti | गांधी जयंती |
| `greet.day.gandhi_jayanti.line` | Truth, non-violence and cleanliness: respectful tributes to Mahatma Gandhi. | सत्य, अहिंसा आणि स्वच्छतेचा संदेश देणाऱ्या महात्मा गांधींना विनम्र अभिवादन. |
| `greet.day.childrens_day.name` | Children's Day | बालदिन |
| `greet.day.childrens_day.title` | Happy Children's Day | बालदिनाच्या शुभेच्छा |
| `greet.day.childrens_day.line` | Children are our future. Let them learn, play and smile. | मुलं हेच आपलं भविष्य. त्यांना शिकू द्या, खेळू द्या, हसू द्या. |
| `greet.day.farmers_day.name` | Farmers' Day | शेतकरी दिन |
| `greet.day.farmers_day.title` | Happy Kisan Diwas | राष्ट्रीय शेतकरी दिनाच्या शुभेच्छा |
| `greet.day.farmers_day.line` | Thank you, farmers. Your hard work feeds the nation. | बळीराजा, तुमच्या कष्टामुळेच देशाचं पोट भरतं. धन्यवाद! |
