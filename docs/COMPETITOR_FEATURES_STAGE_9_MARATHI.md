# Competitor features stage 9 — Marathi words for the daily post reminder

**Status: written on the owner's standing go-ahead ("dont ask me do on your own", 2026-12-13); the owner can ask for
any word to be changed.**

Every Marathi string that stage 9 adds (the daily post reminder). Hindi follows the same words
(`lib/i18n/messages/hi.ts`). Words in `{curly brackets}` are filled in by the app: `{time}` is one of the hour
words below, `{title}` is the owner's own post title, `{idea}` is today's idea title (the one Home shows).

Totals: **18 new, 1 changed.**

## Points for the owner to check

- **Where it is:** Settings → "रोज पोस्टची आठवण" (under "फोनवर सूचना"), and a line "रोज पोस्टची आठवण हवी?" under
  today's post on Home (Lite and Pro) until a time is chosen.
- **Off until the owner picks a time.** Times are India time: सकाळी 8, सकाळी 10, दुपारी 1, संध्याकाळी 6, रात्री 8.
  Digits are written the way the rest of the app writes times ("सकाळी 9 – रात्री 9").
- **Only phones with notifications on** (the card above it). Without one, the card says so.
- **What the notification says:** with a post ready, "आजची पोस्ट तयार आहे" / "<post title> — उघडा आणि एका टॅपमध्ये
  पाठवा."; otherwise "आज दुकानासाठी कल्पना" / "<today's idea> — पोस्ट बनवण्यासाठी उघडा.". A tap opens Home.
- **Once a day, and not on a day a post was already published.** No AI, no credits.

## New words (18)

| Key | English | Marathi |
|---|---|---|
| `daily.title` | Daily post reminder | रोज पोस्टची आठवण |
| `daily.hint` | Every day at the time you pick, your phone gets one notification: today's post if it is ready, else an idea for today. It does not come on a day you have already posted. | तुम्ही निवडलेल्या वेळी रोज फोनवर एक सूचना येईल: आजची पोस्ट तयार असेल तर ती, नाहीतर आजची कल्पना. ज्या दिवशी पोस्ट आधीच टाकली, त्या दिवशी ती येणार नाही. |
| `daily.off` | Off | बंद |
| `daily.isOff` | Off. No daily reminder. | बंद आहे. रोजची आठवण येणार नाही. |
| `daily.isOn` | On: every day at {time}. | सुरू: रोज {time}. |
| `daily.needsPhone` | Turn on phone notifications above, or the reminder cannot reach you. | वर फोनवर सूचना सुरू करा, नाहीतर आठवण तुमच्यापर्यंत पोहोचणार नाही. |
| `daily.saved` | Daily reminder saved. | रोजची आठवण सेव्ह झाली. |
| `daily.turnedOff` | Daily reminder turned off. | रोजची आठवण बंद केली. |
| `daily.hour.8` | 8 am | सकाळी 8 |
| `daily.hour.10` | 10 am | सकाळी 10 |
| `daily.hour.13` | 1 pm | दुपारी 1 |
| `daily.hour.18` | 6 pm | संध्याकाळी 6 |
| `daily.hour.20` | 8 pm | रात्री 8 |
| `daily.push.readyTitle` | Today's post is ready | आजची पोस्ट तयार आहे |
| `daily.push.readyBody` | {title} — open it and post it with one tap. | {title} — उघडा आणि एका टॅपमध्ये पाठवा. |
| `daily.push.ideaTitle` | An idea for your shop today | आज दुकानासाठी कल्पना |
| `daily.push.ideaBody` | {idea} — open to make the post. | {idea} — पोस्ट बनवण्यासाठी उघडा. |
| `daily.homeLink` | Want a daily post reminder? | रोज पोस्टची आठवण हवी? |


## Changed (1): the privacy page's reminders line

| Key | English | Marathi |
|---|---|---|
| `legal.privacy.s6` | We remind you before your website year, free month or free trial ends: in the app, by email (sent through Resend) and, if you turn it on, by phone notification. If you pick a time in Settings, we also send one phone notification a day about today's post. You can turn emails and notifications off in Settings. | वेबसाइटचं वर्ष, मोफत महिना किंवा मोफत ट्रायल संपण्याआधी आम्ही आठवण देतो: app मध्ये, ईमेलने (Resend मार्फत) आणि तुम्ही सुरू केल्यास फोनवर सूचना म्हणून. Settings मध्ये वेळ निवडल्यास आजच्या पोस्टबद्दल रोज एक फोन सूचनाही पाठवतो. ईमेल आणि सूचना Settings मध्ये बंद करता येतात. |
