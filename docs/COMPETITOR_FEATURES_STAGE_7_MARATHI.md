# Competitor features stage 7 — Marathi words for the owner to approve

**Status: approved by the owner on 2026-12-13** ("Stage 7 live कर").

These are every Marathi string that stage 7 adds (renewal reminders by email and phone notification, and the free
trial reminder) and the one it changes. Hindi follows the same words (`lib/i18n/messages/hi.ts`). Words in
`{curly brackets}` are filled in by the app.

Totals: **42 new, 1 changed.**

## Points for the owner to check

- **Same words as the app:** the title, line and button of every email and notification are the reminder words you
  already approved ("वेबसाइट: 7 दिवस बाकी", "मोफत Starter महिना: 3 दिवस बाकी", "Starter चालू ठेवा", …). Only the
  trial words are new.
- **Same days as the app:** website 30, 15, 7, 1 days before and on the last day; free Starter month 7, 3, 1 days
  before; free trial 2 days before and on the last day. One email and one notification per day, around 10 a.m.
  India time; never twice.
- **Example email (free month, Marathi), as the owner will see it:**
  > **Subject:** मोफत Starter महिना: 7 दिवस बाकी · श्री गणेश किराणा
  >
  > नमस्कार,
  >
  > **मोफत Starter महिना: 7 दिवस बाकी**
  >
  > श्री गणेश किराणा चा मोफत Starter महिना २० डिसेंबर, २०२६ ला संपतो.
  >
  > Starter चालू ठेवायचा? ₹१९९/महिना.
  >
  > [ Starter चालू ठेवा ]
  >
  > ही आठवण DukaanSathi app मध्येही दिसेल.
  >
  > तुमचं DukaanSathi खातं आहे म्हणून हा ईमेल आला. आठवणीचे ईमेल बंद करा
- **"{shop} चा" has a space** ("श्री गणेश किराणा चा"): the shop name is filled in by the app, so "चा" cannot be joined to
  it. Same for "{shop} च्या" and "{shop} ची".
- **Example notification (website):** title "वेबसाइट: 7 दिवस बाकी", line "आणखी एक वर्ष चालू ठेवायला ₹१९९ भरा.";
  tapping it opens the website page in the app.
- **Prices are never in the words:** they come from the database (₹१९९ today), in Marathi digits like the rest of
  the app.
- **Free trial (new, also in the app):** "मोफत ट्रायल: 2 दिवस बाकी" / "मोफत ट्रायल आज संपेल" — "त्यानंतर तुम्ही मोफत
  प्लॅनवर परत याल. पैसे कापले जाणार नाहीत." Nothing is ever charged for a trial, so the words say so.
- **Turning off:** the Settings tick (on by default) and the link at the bottom of every email. The link opens a page
  that asks once ("आठवणीचे ईमेल बंद करायचे?") before turning them off, so a mail app opening the link by itself
  turns nothing off. In-app reminders always stay.
- **Phone notifications** are turned on per phone in Settings → "फोनवर सूचना". On iPhone the app must first be added
  to the Home Screen (Apple's rule); the words say how.
- **Changed:** the "product updates" hint said "आम्ही अजून आपोआप मेसेज पाठवत नाही" — no longer true now that
  reminder emails go out. New: "अजून नवीन सुविधांचे ईमेल पाठवलेले नाहीत. हे फक्त तुमची निवड जतन करतं."
- **English words kept:** app, Settings, Starter, browser, site settings, Allow, Chrome, iPhone, Home Screen, Share,
  Add to Home Screen, Resend (what people see on their phones).

## Changed (1)

| Key | English | Marathi before | Marathi now |
|---|---|---|---|
| `settings.productUpdatesHint` | No news emails have been sent yet. This only saves your choice. | आम्ही अजून आपोआप मेसेज पाठवत नाही. हे फक्त तुमची निवड जतन करतं. | अजून नवीन सुविधांचे ईमेल पाठवलेले नाहीत. हे फक्त तुमची निवड जतन करतं. |

## Settings — reminder emails tick (3)

| Key | English | Marathi |
|---|---|---|
| `settings.reminderEmails` | Email me before my website year, free month or free trial ends | वेबसाइटचं वर्ष, मोफत महिना किंवा मोफत ट्रायल संपण्याआधी मला ईमेल करा |
| `settings.reminderEmailsHint` | On the same days as the reminders in the app. | app मधल्या आठवणींच्याच दिवशी. |
| `settings.reminderNoEmail` | Your account has no email, so reminders come in the app, and as phone notifications if you turn them on below. | तुमच्या खात्याला ईमेल नाही, म्हणून आठवणी app मध्ये येतील, आणि खाली सुरू केल्यास फोनवर सूचना म्हणून. |

## Free trial reminder in the app, email and notification (5)

| Key | English | Marathi |
|---|---|---|
| `reminder.trial.days` | Free trial: {days} days left | मोफत ट्रायल: {days} दिवस बाकी |
| `reminder.trial.tomorrow` | Free trial ends tomorrow | मोफत ट्रायल उद्या संपेल |
| `reminder.trial.today` | Free trial ends today | मोफत ट्रायल आज संपेल |
| `reminder.trial.body` | Then you go back to the Free plan. Nothing is charged. To keep the plan, choose it and pay when you like. | त्यानंतर तुम्ही मोफत प्लॅनवर परत याल. पैसे कापले जाणार नाहीत. प्लॅन चालू ठेवायचा असेल तर तो निवडा आणि हवं तेव्हा पैसे भरा. |
| `reminder.trial.action` | See plans | प्लॅन पाहा |

## Reminder email (7)

`{shop}` is the shop name, `{date}` the end date ("२० डिसेंबर, २०२६").

| Key | English | Marathi |
|---|---|---|
| `remind.email.hello` | Hello, | नमस्कार, |
| `remind.email.website` | The paid year of the {shop} website ends on {date}. | {shop} च्या वेबसाइटचं भरलेलं वर्ष {date} ला संपतं. |
| `remind.email.freeMonth` | The free Starter month of {shop} ends on {date}. | {shop} चा मोफत Starter महिना {date} ला संपतो. |
| `remind.email.trial` | The free trial of {shop} ends on {date}. | {shop} ची मोफत ट्रायल {date} ला संपते. |
| `remind.email.app` | You will also see this reminder in the DukaanSathi app. | ही आठवण DukaanSathi app मध्येही दिसेल. |
| `remind.email.why` | You get this email because you have a DukaanSathi account. | तुमचं DukaanSathi खातं आहे म्हणून हा ईमेल आला. |
| `remind.email.stop` | Stop reminder emails | आठवणीचे ईमेल बंद करा |

## "Stop reminder emails" page (8)

| Key | English | Marathi |
|---|---|---|
| `remind.stop.title` | Stop reminder emails? | आठवणीचे ईमेल बंद करायचे? |
| `remind.stop.body` | You will no longer get emails when your website year, free Starter month or free trial is about to end. The reminders still show in the app. You can turn the emails on again in Settings. | वेबसाइटचं वर्ष, मोफत Starter महिना किंवा मोफत ट्रायल संपत आल्यावर ईमेल येणार नाहीत. आठवणी app मध्ये दिसत राहतील. Settings मध्ये ईमेल पुन्हा सुरू करता येतील. |
| `remind.stop.button` | Stop reminder emails | आठवणीचे ईमेल बंद करा |
| `remind.stop.done` | Reminder emails are off | आठवणीचे ईमेल बंद झाले |
| `remind.stop.doneBody` | You will still see reminders in the app. To get emails again, turn them on in Settings. | आठवणी app मध्ये दिसत राहतील. ईमेल पुन्हा हवे असतील तर Settings मध्ये सुरू करा. |
| `remind.stop.bad` | This link does not work | ही लिंक चालत नाही |
| `remind.stop.badBody` | Sign in and turn reminder emails off in Settings. | लॉगिन करा आणि Settings मध्ये आठवणीचे ईमेल बंद करा. |
| `remind.stop.settings` | Open Settings | Settings उघडा |

## Settings — phone notifications (18)

| Key | English | Marathi |
|---|---|---|
| `push.title` | Phone notifications | फोनवर सूचना |
| `push.hint` | Get the same reminders as a notification on this phone, even when the app is closed. | याच आठवणी या फोनवर सूचना म्हणून मिळवा, app बंद असलं तरी. |
| `push.isOn` | On for this phone. | या फोनवर सुरू आहे. |
| `push.isOff` | Off on this phone. | या फोनवर बंद आहे. |
| `push.on` | Turn on for this phone | या फोनवर सुरू करा |
| `push.off` | Turn off | बंद करा |
| `push.test` | Send a test | चाचणी सूचना पाठवा |
| `push.testBody` | Notifications work on this phone. | या फोनवर सूचना येतात. |
| `push.testSent` | Test sent. It should arrive in a few seconds. | चाचणी पाठवली. काही सेकंदात येईल. |
| `push.testFailed` | The test did not go through. Try again in a little while. | चाचणी पोहोचली नाही. थोड्या वेळाने पुन्हा प्रयत्न करा. |
| `push.testGone` | This phone has stopped taking notifications. Turn them on again. | या फोनवर सूचना येणं बंद झालं आहे. पुन्हा सुरू करा. |
| `push.turnedOn` | Notifications are on for this phone. | या फोनवर सूचना सुरू झाल्या. |
| `push.turnedOff` | Notifications are off for this phone. | या फोनवर सूचना बंद झाल्या. |
| `push.denied` | Notifications are blocked for DukaanSathi on this phone. Allow them in the browser's site settings, then open this page again. | या फोनवर DukaanSathi च्या सूचना बंद केल्या आहेत. browser च्या site settings मध्ये Allow करा आणि हे पान पुन्हा उघडा. |
| `push.unsupported` | This browser cannot show notifications. Open DukaanSathi in Chrome on your phone. | या browser मध्ये सूचना येत नाहीत. फोनवर Chrome मध्ये DukaanSathi उघडा. |
| `push.install` | On iPhone, first add DukaanSathi to the Home Screen (Share → Add to Home Screen), open it from there, then turn notifications on. | iPhone वर आधी DukaanSathi Home Screen वर जोडा (Share → Add to Home Screen), तिथून उघडा आणि मग सूचना सुरू करा. |
| `push.error` | Could not turn notifications on. Try again. | सूचना सुरू झाल्या नाहीत. पुन्हा प्रयत्न करा. |
| `push.notReady` | Phone notifications are not ready yet. | फोनवर सूचना अजून तयार नाहीत. |

## Privacy summary line (1)

| Key | English | Marathi |
|---|---|---|
| `legal.privacy.s6` | We remind you before your website year, free month or free trial ends: in the app, by email (sent through Resend) and, if you turn it on, by phone notification. You can turn emails and notifications off in Settings. | वेबसाइटचं वर्ष, मोफत महिना किंवा मोफत ट्रायल संपण्याआधी आम्ही आठवण देतो: app मध्ये, ईमेलने (Resend मार्फत) आणि तुम्ही सुरू केल्यास फोनवर सूचना म्हणून. ईमेल आणि सूचना Settings मध्ये बंद करता येतात. |

## Resend API key — मालकाने करायच्या पायऱ्या

ईमेल आठवणी सुरू करायला एक Resend key लागते. ती फक्त तुम्हीच तयार करा आणि Vercel मध्ये टाका; chat मध्ये कधीही
पाठवू नका.

1. https://resend.com वर लॉगिन करा (sign-in ईमेलसाठी आधीपासून वापरलेलं खातं).
2. **API Keys → Create API Key**. नाव: `dukaansathi-reminders`. Permission: **Sending access**. Domain:
   **dukaansathi.co.in**. Create दाबा आणि दिसलेली key कॉपी करा (ती एकदाच दिसते).
3. https://vercel.com → project **dukan-sathi** → **Settings → Environment Variables → Add**.
   Key: `RESEND_API_KEY`, Value: कॉपी केलेली key, Environment: फक्त **Production**, **Sensitive** सुरू. Save.
4. मला सांगा "key टाकली". मी production redeploy करून तपासतो (खऱ्या दुकानाला test ईमेल जाणार नाही).

Key नसेल तोपर्यंत आठवणी app मध्ये आणि फोनवर सूचना म्हणून येत राहतील; फक्त ईमेल जाणार नाहीत.
