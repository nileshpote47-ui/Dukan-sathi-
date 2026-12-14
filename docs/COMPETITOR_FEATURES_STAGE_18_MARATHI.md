# Competitor features stage 18 — Marathi words for "last week's summary"

**Status: written on the owner's standing go-ahead ("dont ask me do on your own", 2026-12-14); the owner can ask for
any word to be changed.**

Every Marathi string that stage 18 adds ("आठवड्याचा हिशोब"). Hindi follows the same words
(`lib/i18n/messages/hi.ts`).

Totals: **22 new, 1 changed.**

## Points for the owner to check

- **"हिशोब"** — the owner's own word from the choice ("आठवड्याचा हिशोब"); it means an account of the week, not money.
- **"वेबसाइट पाहणारे"** — the same count as the stage 16 card (one phone once a day), shown only for shops whose
  website has been public.
- **"नवीन पोस्ट = या app मध्ये बनवलेल्या पोस्ट"** — said under the numbers so nobody thinks posts made outside the app
  are counted.
- **"मागचा आठवडा शांत होता. या आठवड्यात रोज एक पोस्ट टाकूया!"** — the honest message when every number is 0; it is
  also the notification text for such a week.
- The notification title is the page title ("मागच्या आठवड्याचा हिशोब"), so the owner sees the same words on the phone
  and in the app.

## New words (22)

| Key | English | Marathi | Hindi |
|---|---|---|---|
| `nav.week` | Weekly summary | आठवड्याचा हिशोब | हफ़्ते का हिसाब |
| `week.title` | Last week's summary | मागच्या आठवड्याचा हिशोब | पिछले हफ़्ते का हिसाब |
| `week.range` | {from} to {to} | {from} ते {to} | {from} से {to} |
| `week.visits` | Website visitors | वेबसाइट पाहणारे | वेबसाइट देखने वाले |
| `week.made` | New posts | नवीन पोस्ट | नई पोस्ट |
| `week.published` | Posts published | टाकलेल्या पोस्ट | डाली गई पोस्ट |
| `week.customers` | New customers | नवीन ग्राहक | नए ग्राहक |
| `week.quiet` | Last week was quiet. Let's put up one post a day this week! | मागचा आठवडा शांत होता. या आठवड्यात रोज एक पोस्ट टाकूया! | पिछला हफ़्ता शांत रहा। इस हफ़्ते रोज़ एक पोस्ट डालें! |
| `week.how` | New posts = posts made in this app. Only you can see these numbers. | नवीन पोस्ट = या app मध्ये बनवलेल्या पोस्ट. हे आकडे फक्त तुम्हाला दिसतात. | नई पोस्ट = इस app में बनाई गई पोस्ट। ये आंकड़े सिर्फ़ आपको दिखते हैं। |
| `week.todayPost` | Today's post | आजची पोस्ट | आज की पोस्ट |
| `week.addCustomers` | Add customers | ग्राहक जोडा | ग्राहक जोड़ें |
| `week.getOnPhone` | Want this on your phone every Monday? | हा हिशोब दर सोमवारी फोनवर हवा? | यह हिसाब हर सोमवार फ़ोन पर चाहिए? |
| `week.see` | See last week | मागचा आठवडा पाहा | पिछला हफ़्ता देखें |
| `week.settings.title` | Weekly summary every Monday | दर सोमवारी आठवड्याचा हिशोब | हर सोमवार हफ़्ते का हिसाब |
| `week.settings.hint` | Every Monday morning a notification comes on your phone: how many people saw your website last week, how many new posts you made and how many new customers you added. | दर सोमवारी सकाळी फोनवर एक सूचना येईल: मागच्या आठवड्यात वेबसाइट किती लोकांनी पाहिली, किती नवीन पोस्ट बनवल्या आणि किती नवीन ग्राहक जोडले. | हर सोमवार सुबह फ़ोन पर एक सूचना आएगी: पिछले हफ़्ते वेबसाइट कितने लोगों ने देखी, कितनी नई पोस्ट बनाईं और कितने नए ग्राहक जोड़े। |
| `week.settings.on` | On | सुरू | चालू |
| `week.settings.off` | Off | बंद | बंद |
| `week.settings.isOn` | On: every Monday morning. | सुरू: दर सोमवारी सकाळी. | चालू: हर सोमवार सुबह। |
| `week.settings.isOff` | Off. The Monday summary will not come. | बंद आहे. सोमवारचा हिशोब येणार नाही. | बंद है। सोमवार का हिसाब नहीं आएगा। |
| `week.settings.saved` | Weekly summary turned on. | आठवड्याचा हिशोब सुरू केला. | हफ़्ते का हिसाब चालू किया। |
| `week.settings.turnedOff` | Weekly summary turned off. | आठवड्याचा हिशोब बंद केला. | हफ़्ते का हिसाब बंद किया। |
| `week.settings.needsPhone` | Turn on phone notifications above, or the summary will not reach you. | वर फोनवर सूचना सुरू करा, नाहीतर हिशोब तुमच्यापर्यंत पोहोचणार नाही. | ऊपर फ़ोन पर सूचना चालू करें, नहीं तो हिसाब आप तक नहीं पहुँचेगा। |

## Changed words (1)

`legal.privacy.s6` (the privacy summary) now also says that every Monday morning one phone notification with last
week's numbers of the owner's own shop is sent, and that it can be turned off in Settings.

| Language | Now |
|---|---|
| English | We remind you before your website year, free month or free trial ends: in the app, by email (sent through Resend) and, if you turn it on, by phone notification. If you pick a time in Settings, we also send one phone notification a day about today's post. Every Monday morning we send one phone notification with last week's numbers of your own shop (website visitors, new posts, new customers); you can turn it off in Settings. You can turn emails and notifications off in Settings. |
| Marathi | वेबसाइटचं वर्ष, मोफत महिना किंवा मोफत ट्रायल संपण्याआधी आम्ही आठवण देतो: app मध्ये, ईमेलने (Resend मार्फत) आणि तुम्ही सुरू केल्यास फोनवर सूचना म्हणून. Settings मध्ये वेळ निवडल्यास आजच्या पोस्टबद्दल रोज एक फोन सूचनाही पाठवतो. दर सोमवारी सकाळी तुमच्या दुकानाचा मागच्या आठवड्याचा हिशोब (वेबसाइट पाहणारे, नवीन पोस्ट, नवीन ग्राहक) एका फोन सूचनेत पाठवतो; तो Settings मध्ये बंद करता येतो. ईमेल आणि सूचना Settings मध्ये बंद करता येतात. |
| Hindi | वेबसाइट का साल, मुफ़्त महीना या मुफ्त ट्रायल खत्म होने से पहले हम याद दिलाते हैं: ऐप में, ईमेल से (Resend के ज़रिए) और आप चालू करें तो फ़ोन पर सूचना से। Settings में समय चुनें तो आज की पोस्ट के बारे में रोज़ एक फ़ोन सूचना भी भेजते हैं। हर सोमवार सुबह आपकी दुकान का पिछले हफ़्ते का हिसाब (वेबसाइट देखने वाले, नई पोस्ट, नए ग्राहक) एक फ़ोन सूचना में भेजते हैं; इसे Settings में बंद कर सकते हैं। ईमेल और सूचनाएँ Settings में बंद कर सकते हैं। |
