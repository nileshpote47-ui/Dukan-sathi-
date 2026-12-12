# Phase 10, Stage E — Marathi strings for the owner to approve

**Status: approved by the owner on 2026-12-11** ("हो, शब्द मंजूर").

Every Marathi string that Stage E added or changed: paying ₹1,049 for Automatic setup, the free Starter month, the website's paid year (₹199 from year 2) and its reminders, and the team's list. The owner approves each one; anything that reads wrong is changed before the stage goes live. Hindi follows the same meaning (last column). Names of other apps and plans (Razorpay, UPI AutoPay, Starter, Free plan) stay in English on purpose: that is what the owner sees on their phone and on Razorpay.

Totals: **54 new**, **5 changed**, **0 removed**.

## 1. Changed strings

| Key | Before | Now | Why |
|---|---|---|---|
| `setup.choice.auto.get2` | गरज असेल तर पहिल्या वर्षाचा domain | **वेबसाइटचा पत्ता: नाव.dukaansathi.co.in** | Owner decision 2026-12-11: only name.dukaansathi.co.in for now (own domain is "लवकरच"). |
| `setup.choice.auto.get5` | सेटअपनंतर Starter 1 महिना मोफत | **सेटअपनंतर Starter 1 महिना मोफत (Free plan वरच्या दुकानांना)** | Owner decision 2026-12-11: the free month is only for shops on the Free plan, said before paying. |
| `setup.choice.auto.yearTwo` | दुसऱ्या वर्षापासून: domain renew खर्च + {yearly} दरवर्षी (domain नसेल तर {yearly}). | **दुसऱ्या वर्षापासून: वेबसाइट चालू ठेवायला दरवर्षी {yearly}.** | Owner decision 2026-12-11: the year counts from the day the website goes online; year 1 is included. |
| `setup.choice.manual.note` | यात Starter चा मोफत महिना आणि domain नाही. नंतर कधीही ऑटोमॅटिकला जाता येईल. | **यात Starter चा मोफत महिना नाही. नंतर कधीही ऑटोमॅटिकला जाता येईल.** | No domain in Stage E, so the domain part is gone. |
| `setup.website.publishSoon` | वेबसाइट लोकांना दाखवणं ऑटोमॅटिक सेटअपसोबत येतं — लवकरच. | **वेबसाइट लोकांना दाखवायला ऑटोमॅटिक सेटअप लागतो.** | Payment is built now, so "लवकरच" is gone. |

## 2. Removed strings

None.

## 3. New strings

### Billing: payments by product and the free Starter month

| # | Key | English | Marathi | Hindi |
|---|---|---|---|---|
| 1 | `billing.order.alreadyPaid` | Automatic setup is already paid for. | **ऑटोमॅटिक सेटअपचे पैसे आधीच भरले आहेत.** | ऑटोमैटिक सेटअप के पैसे पहले ही भर दिए हैं. |
| 2 | `billing.order.notDue` | The yearly website payment opens 30 days before the paid year ends. | **वेबसाइटचे वर्षाचे पैसे वर्ष संपायच्या 30 दिवस आधीपासून भरता येतात.** | वेबसाइट के साल के पैसे साल खत्म होने से 30 दिन पहले से भर सकते हैं. |
| 3 | `billing.order.activationSlow` | Your payment is going through, but it is taking longer than usual. Refresh this page in a minute — you will not be charged twice. | **तुमचे पैसे जात आहेत, पण नेहमीपेक्षा जास्त वेळ लागत आहे. एका मिनिटाने हे पान रिफ्रेश करा — तुमच्याकडून दोनदा पैसे घेतले जाणार नाहीत.** | आपका भुगतान हो रहा है, पर सामान्य से ज़्यादा समय लग रहा है. एक मिनट बाद यह पेज रिफ्रेश करें — आपसे दो बार पैसे नहीं लिए जाएंगे. |
| 4 | `billing.product.lite-setup` | Automatic setup | **ऑटोमॅटिक सेटअप** | ऑटोमैटिक सेटअप |
| 5 | `billing.product.website-yearly` | Website — 1 year | **वेबसाइट — 1 वर्ष** | वेबसाइट — 1 साल |
| 6 | `billing.state.free_month` | Free Starter month | **मोफत Starter महिना** | मुफ़्त Starter महीना |
| 7 | `billing.freeMonthHint` | Starter is free until {date}. After that you move to the Free plan, unless you continue Starter. | **{date} पर्यंत Starter मोफत आहे. त्यानंतर Starter चालू ठेवला नाही तर Free plan वर याल.** | {date} तक Starter मुफ़्त है. उसके बाद Starter जारी नहीं रखा तो Free plan पर आ जाएंगे. |
| 8 | `billing.freeMonthContinue` | Continue Starter — {price}/month | **Starter चालू ठेवा — {price}/महिना** | Starter जारी रखें — {price}/महीना |
| 9 | `billing.freeMonthContinueHint` | The first monthly payment is taken on {date}, when the free month ends. Cancel any time. | **महिन्याचे पहिले पैसे {date} ला, मोफत महिना संपल्यावर कापले जातील. कधीही बंद करू शकता.** | महीने का पहला भुगतान {date} को, मुफ़्त महीना खत्म होने पर कटेगा. कभी भी बंद कर सकते हैं. |
| 10 | `billing.freeMonthContinuing` | Starter continues from {date}. UPI AutoPay is ready. | **{date} पासून Starter चालू राहील. UPI AutoPay तयार आहे.** | {date} से Starter जारी रहेगा. UPI AutoPay तैयार है. |

### Setup choice: paying for Automatic setup

| # | Key | English | Marathi | Hindi |
|---|---|---|---|---|
| 11 | `setup.choice.auto.ownDomain` | Your own name (like yourshop.com) | **स्वतःचं नाव (जसं तुमचंदुकान.com)** | अपना नाम (जैसे आपकीदुकान.com) |
| 12 | `setup.choice.auto.freeMonthPaid` | You are on {plan}, so the free Starter month does not apply. | **तुमचा {plan} plan चालू आहे, त्यामुळे मोफत Starter महिना लागू होत नाही.** | आपका {plan} plan चालू है, इसलिए मुफ़्त Starter महीना लागू नहीं होता. |
| 13 | `setup.choice.auto.pay` | Pay {fee} and start | **{fee} भरा आणि सुरू करा** | {fee} भरें और शुरू करें |
| 14 | `setup.choice.auto.payNote` | Pay safely with UPI or a card through Razorpay. One time only. | **Razorpay मधून UPI किंवा कार्डने सुरक्षित भरा. फक्त एकदाच.** | Razorpay से UPI या कार्ड से सुरक्षित भरें. सिर्फ़ एक बार. |
| 15 | `setup.paid.activating` | Payment received. Starting Automatic setup… | **पैसे मिळाले. ऑटोमॅटिक सेटअप सुरू करत आहोत…** | पैसे मिल गए. ऑटोमैटिक सेटअप शुरू कर रहे हैं… |
| 16 | `setup.paid.done` | Automatic setup is on ✓ | **ऑटोमॅटिक सेटअप सुरू झाला ✓** | ऑटोमैटिक सेटअप शुरू हो गया ✓ |
| 17 | `setup.switch.title` | Want us to do it for you? | **आम्ही करून देऊ का?** | हम कर दें? |
| 18 | `setup.switch.body` | Move to Automatic setup for {fee} once. Your website goes online and we help with every step. | **एकदाच {fee} भरून ऑटोमॅटिक सेटअपवर जा. वेबसाइट लोकांना दिसेल आणि प्रत्येक टप्प्यात आम्ही मदत करू.** | एक बार {fee} भरकर ऑटोमैटिक सेटअप पर जाएं. वेबसाइट लोगों को दिखेगी और हर कदम पर हम मदद करेंगे. |

### Website: the paid year and renewing

| # | Key | English | Marathi | Hindi |
|---|---|---|---|---|
| 19 | `setup.website.goAutomatic` | See Automatic setup | **ऑटोमॅटिक सेटअप पहा** | ऑटोमैटिक सेटअप देखें |
| 20 | `setup.website.yearStarts` | The first year is included. It starts the day the website goes online. | **पहिलं वर्ष सेटअपमध्ये आहे. वेबसाइट लोकांना दिसेल त्या दिवसापासून ते सुरू होतं.** | पहला साल सेटअप में शामिल है. वेबसाइट लोगों को दिखने के दिन से वह शुरू होता है. |
| 21 | `setup.website.paidUntil` | Online until {date} (year paid) | **{date} पर्यंत चालू (वर्षाचे पैसे भरलेले)** | {date} तक चालू (साल का भुगतान हो चुका) |
| 22 | `setup.website.renew` | Pay {price} for one more year | **पुढच्या वर्षासाठी {price} भरा** | अगले साल के लिए {price} भरें |
| 23 | `setup.website.renewDue` | Your website year ends in {days} days ({date}). | **तुमच्या वेबसाइटचं वर्ष {days} दिवसांत ({date}) संपतं.** | आपकी वेबसाइट का साल {days} दिन में ({date}) खत्म होता है. |
| 24 | `setup.website.renewTomorrow` | Your website year ends tomorrow ({date}). | **तुमच्या वेबसाइटचं वर्ष उद्या ({date}) संपतं.** | आपकी वेबसाइट का साल कल ({date}) खत्म होता है. |
| 25 | `setup.website.renewToday` | Your website year ends today. | **तुमच्या वेबसाइटचं वर्ष आज संपतं.** | आपकी वेबसाइट का साल आज खत्म होता है. |
| 26 | `setup.website.expired` | Your website is closed: its paid year ended on {date}. Pay {price} and it opens again at once. | **तुमची वेबसाइट बंद आहे: तिचं वर्ष {date} ला संपलं. {price} भरा, ती लगेच पुन्हा सुरू होईल.** | आपकी वेबसाइट बंद है: उसका साल {date} को खत्म हुआ. {price} भरें, वह तुरंत फिर शुरू होगी. |
| 27 | `setup.website.renewFirst` | The website year has ended. Pay for the next year first. | **वेबसाइटचं वर्ष संपलं आहे. आधी पुढच्या वर्षाचे पैसे भरा.** | वेबसाइट का साल खत्म हो गया है. पहले अगले साल के पैसे भरें. |
| 28 | `setup.website.renewing` | Payment received. Adding one more year to your website… | **पैसे मिळाले. वेबसाइटला आणखी एक वर्ष जोडत आहोत…** | पैसे मिल गए. वेबसाइट में एक और साल जोड़ रहे हैं… |
| 29 | `setup.website.renewed` | Paid ✓ Your website is online until {date}. | **पैसे भरले ✓ तुमची वेबसाइट {date} पर्यंत चालू आहे.** | भुगतान हो गया ✓ आपकी वेबसाइट {date} तक चालू है. |

### Finish screen and reminders

| # | Key | English | Marathi | Hindi |
|---|---|---|---|---|
| 30 | `setup.finish.freeMonth` | Start Pro and get 1 Starter month free. | **Pro सुरू करा आणि 1 महिना Starter मोफत मिळवा.** | Pro शुरू करें और 1 महीना Starter मुफ़्त पाएं. |
| 31 | `setup.finish.freeMonthStarted` | Free Starter month started — until {date}. | **मोफत Starter महिना सुरू झाला — {date} पर्यंत.** | मुफ़्त Starter महीना शुरू हुआ — {date} तक. |
| 32 | `reminder.website.days` | Website: {days} days left | **वेबसाइट: {days} दिवस बाकी** | वेबसाइट: {days} दिन बाकी |
| 33 | `reminder.website.tomorrow` | Website: last day tomorrow | **वेबसाइट: उद्या शेवटचा दिवस** | वेबसाइट: कल आखिरी दिन |
| 34 | `reminder.website.today` | Website: last day today | **वेबसाइट: आज शेवटचा दिवस** | वेबसाइट: आज आखिरी दिन |
| 35 | `reminder.website.body` | Pay {price} to keep it online for one more year. | **आणखी एक वर्ष चालू ठेवायला {price} भरा.** | एक और साल चालू रखने के लिए {price} भरें. |
| 36 | `reminder.website.closedTitle` | Your website is closed | **तुमची वेबसाइट बंद झाली आहे** | आपकी वेबसाइट बंद हो गई है |
| 37 | `reminder.website.closedBody` | Pay {price} and it opens again at once. | **{price} भरा, ती लगेच पुन्हा सुरू होईल.** | {price} भरें, वह तुरंत फिर शुरू होगी. |
| 38 | `reminder.website.action` | Pay for the website | **वेबसाइटचे पैसे भरा** | वेबसाइट के पैसे भरें |
| 39 | `reminder.freeMonth.days` | Free Starter month: {days} days left | **मोफत Starter महिना: {days} दिवस बाकी** | मुफ़्त Starter महीना: {days} दिन बाकी |
| 40 | `reminder.freeMonth.tomorrow` | Free Starter month ends tomorrow | **मोफत Starter महिना उद्या संपतो** | मुफ़्त Starter महीना कल खत्म होता है |
| 41 | `reminder.freeMonth.today` | Free Starter month ends today | **मोफत Starter महिना आज संपतो** | मुफ़्त Starter महीना आज खत्म होता है |
| 42 | `reminder.freeMonth.body` | Keep Starter? {price}/month. | **Starter चालू ठेवायचा? {price}/महिना.** | Starter जारी रखना है? {price}/महीना. |
| 43 | `reminder.freeMonth.action` | Continue Starter | **Starter चालू ठेवा** | Starter जारी रखें |

### Team (admin) list of Automatic setups

| # | Key | English | Marathi | Hindi |
|---|---|---|---|---|
| 44 | `admin.nav.automatic` | Automatic setups | **ऑटोमॅटिक सेटअप** | ऑटोमैटिक सेटअप |
| 45 | `admin.automatic.note` | Shops that paid for Automatic setup, and how far each step is. Read-only. | **ऑटोमॅटिक सेटअपचे पैसे भरलेली दुकानं आणि प्रत्येक टप्पा कुठपर्यंत आला. फक्त पाहण्यासाठी.** | ऑटोमैटिक सेटअप के पैसे भरने वाली दुकानें और हर कदम कहां तक पहुंचा. सिर्फ़ देखने के लिए. |
| 46 | `admin.automatic.paid` | Paid | **पैसे भरले** | भुगतान |
| 47 | `admin.automatic.phone` | Phone | **फोन** | फ़ोन |
| 48 | `admin.automatic.website` | Website | **वेबसाइट** | वेबसाइट |
| 49 | `admin.automatic.google` | Google | **Google** | Google |
| 50 | `admin.automatic.social` | Facebook / Instagram | **Facebook / Instagram** | Facebook / Instagram |
| 51 | `admin.automatic.review` | Review link | **Review link** | रिव्यू लिंक |
| 52 | `admin.automatic.finished` | Finished | **पूर्ण** | पूरा |
| 53 | `admin.automatic.freeMonth` | Free month until | **मोफत महिना पर्यंत** | मुफ़्त महीना तक |
| 54 | `admin.automatic.googleSent` | Sent for check | **तपासणीला पाठवलं** | जांच के लिए भेजा |

