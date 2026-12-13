# Competitor features stage 8 — Marathi words for the owner to approve

**Status: approved by the owner on 2026-12-13 ("yes please").**

These are every Marathi string that stage 8 adds (comparing the shop with nearby shops on Google). Hindi follows
the same words (`lib/i18n/messages/hi.ts`). Words in `{curly brackets}` are filled in by the app.

Totals: **38 new, 0 changed.**

## Points for the owner to check

- **Where it is:** Lite → "माझं दुकान" → "जवळच्या दुकानांशी तुलना"; Pro → "माझं दुकान" → "इतर सर्व" → "दुकान आणि प्लॅन";
  and a line at the bottom of the Google profile score card on the Google step ("जवळच्या दुकानांशी Google वर तुलना").
- **First time:** "Google वर माझं दुकान शोधा" searches with the shop's own saved name and town (shown on the screen),
  and the owner taps "हे माझं दुकान" on their own shop. Only Google's ID for that shop is saved. "हे माझं दुकान नाही?
  परत निवडा" forgets it.
- **Once a month:** before the button the owner reads: "ही यादी महिन्यातून एकदाच दिसते. Google च्या नियमांमुळे आम्ही
  ती साठवू शकत नाही: हे पान बंद केलं की ती पुढच्या महिन्यातच परत दिसेल." After that month's list, the page says
  "या महिन्याची तुलना पाहून झाली. पुढची तुलना १ जानेवारी, २०२७ ला." (the 1st of next month, India time).
- **The list:** each shop's name (as Google writes it), "4.5 स्टार" or "अजून स्टार नाहीत", and "64 रिव्ह्यू". The owner's
  shop has the "तुमचं दुकान" mark. Most reviews first. A tap on a name opens that shop on Google Maps.
- **"Google Maps" stays in English** next to the list (and next to the shops found when searching): Google requires
  exactly these words, untranslated.
- **No score of our own:** Google does not allow us to make averages or scores from its numbers, so the page shows
  only Google's stars and reviews as they are, with the line "स्टार आणि रिव्ह्यू Google वरचे, आजचे आहेत. आम्ही ते
  साठवत नाही."
- **Distance:** within 2 km; if fewer than 3 other shops are found, within 5 km ("5 km मधली तुमच्यासारखी 4 दुकानं").
- **Shops with "इतर" as their kind:** the app uses the kind Google gives the shop; if Google's kind is too general,
  the page asks to choose the right kind in the profile ("याच महिन्यात परत पाहा": the month's comparison is not used up;
  that look counts as one of the day's 10 searches).
- **Searching for the shop:** up to 10 times a day ("आज खूप वेळा शोधलं. उद्या परत शोधा.").
- **When Google does not answer:** "Google कडून आत्ता उत्तर आलं नाही. थोड्या वेळाने परत करा." The month's comparison is
  not used up.
- **English words kept:** Google, Google Maps, km.

## Menu, page title and "Coming soon" (4)

| Key | English | Marathi |
|---|---|---|
| `nav.nearby` | Compare with nearby shops | जवळच्या दुकानांशी तुलना |
| `nearby.entry` | Compare with nearby shops on Google | जवळच्या दुकानांशी Google वर तुलना |
| `nearby.subtitle` | See your shop's Google stars and reviews next to the same kind of shops near you. | Google वरचे तुमच्या दुकानाचे स्टार आणि रिव्ह्यू, जवळच्या तुमच्यासारख्या दुकानांच्या शेजारी पाहा. |
| `nearby.off` | Coming soon: comparing with nearby shops on Google. | लवकरच: Google वर जवळच्या दुकानांशी तुलना. |

## Finding your shop on Google (14)

| Key | English | Marathi |
|---|---|---|
| `nearby.find.title` | Find your shop on Google | Google वर तुमचं दुकान शोधा |
| `nearby.find.body` | We search Google with your shop's name and town: {words}. Then you pick your own shop from the list. | तुमच्या दुकानाचं नाव आणि गाव वापरून Google वर शोधतो: {words}. मग यादीतून तुमचं दुकान निवडा. |
| `nearby.find.button` | Find my shop on Google | Google वर माझं दुकान शोधा |
| `nearby.find.searching` | Searching Google… | Google वर शोधतोय… |
| `nearby.find.pick` | Which one is your shop? | यातलं तुमचं दुकान कोणतं? |
| `nearby.find.choose` | This is my shop | हे माझं दुकान |
| `nearby.find.none` | Your shop was not found on Google. On the Google step, check that your shop is on Google Maps, then search again. | Google वर तुमचं दुकान सापडलं नाही. Google च्या स्टेपमध्ये तुमचं दुकान Google Maps वर आहे का ते पाहा, मग परत शोधा. |
| `nearby.find.noneLink` | Open the Google step | Google ची स्टेप उघडा |
| `nearby.find.notMine` | None of these is my shop | यातलं कोणतंच माझं दुकान नाही |
| `nearby.find.dayLimit` | You have searched many times today. Search again tomorrow. | आज खूप वेळा शोधलं. उद्या परत शोधा. |
| `nearby.find.saved` | Saved. This is your shop on Google. | जतन केलं. हे तुमचं Google वरचं दुकान. |
| `nearby.find.forgotten` | Removed. Find your shop again. | काढलं. तुमचं दुकान परत शोधा. |
| `nearby.find.chosen` | Your shop on Google is chosen. | Google वरचं तुमचं दुकान निवडलं आहे. |
| `nearby.find.change` | Not my shop? Choose again | हे माझं दुकान नाही? परत निवडा |

## The monthly comparison (16)

| Key | English | Marathi |
|---|---|---|
| `nearby.compare.title` | This month's comparison | या महिन्याची तुलना |
| `nearby.compare.once` | You can see this list once a month. Google's rules do not let us keep it: once you close this page, you will see it again only next month. | ही यादी महिन्यातून एकदाच दिसते. Google च्या नियमांमुळे आम्ही ती साठवू शकत नाही: हे पान बंद केलं की ती पुढच्या महिन्यातच परत दिसेल. |
| `nearby.compare.button` | Show the comparison | तुलना दाखवा |
| `nearby.compare.working` | Asking Google… | Google ला विचारतोय… |
| `nearby.compare.monthDone` | You have seen this month's comparison. The next one opens on {date}. | या महिन्याची तुलना पाहून झाली. पुढची तुलना {date} ला. |
| `nearby.compare.noShop` | First find your shop on Google. | आधी Google वर तुमचं दुकान शोधा. |
| `nearby.compare.shopGone` | Google no longer shows the shop you chose. Find your shop again; this month's comparison is still open. | तुम्ही निवडलेलं दुकान आता Google वर दिसत नाही. तुमचं दुकान परत शोधा; या महिन्याची तुलना अजून बाकी आहे. |
| `nearby.compare.noKind` | We could not find shops like yours because your kind of shop is set to 'Other'. Choose the right kind in your profile, then look again this month. | तुमच्यासारखी दुकानं शोधता आली नाहीत, कारण दुकानाचा प्रकार 'इतर' निवडला आहे. प्रोफाइलमध्ये योग्य प्रकार निवडा आणि याच महिन्यात परत पाहा. |
| `nearby.compare.within` | {n} shops like yours within {km} km. Most reviews first. | {km} km मधली तुमच्यासारखी {n} दुकानं. जास्त रिव्ह्यू असलेली वर. |
| `nearby.compare.none` | No other shop like yours was found on Google within {km} km. | {km} km मध्ये तुमच्यासारखं दुसरं दुकान Google वर सापडलं नाही. |
| `nearby.compare.yours` | Your shop | तुमचं दुकान |
| `nearby.compare.stars` | {rating} stars | {rating} स्टार |
| `nearby.compare.noStars` | No stars yet | अजून स्टार नाहीत |
| `nearby.compare.reviews` | {n} reviews | {n} रिव्ह्यू |
| `nearby.compare.open` | Open {name} on Google Maps | {name} Google Maps वर उघडा |
| `nearby.compare.source` | Stars and reviews are Google's, as they are today. We do not keep them. | स्टार आणि रिव्ह्यू Google वरचे, आजचे आहेत. आम्ही ते साठवत नाही. |

## Tips under the list (3)

| Key | English | Marathi |
|---|---|---|
| `nearby.compare.tipsTitle` | Get more reviews | रिव्ह्यू वाढवा |
| `nearby.compare.tipQr` | Put the Review QR at your counter | रिव्ह्यू QR काउंटरवर लावा |
| `nearby.compare.tipMessage` | Send the review message to happy customers | खूश ग्राहकांना रिव्ह्यूचा मेसेज पाठवा |

## When Google does not answer (1)

| Key | English | Marathi |
|---|---|---|
| `nearby.error.google` | Google did not answer just now. Please try again in a little while. | Google कडून आत्ता उत्तर आलं नाही. थोड्या वेळाने परत करा. |
