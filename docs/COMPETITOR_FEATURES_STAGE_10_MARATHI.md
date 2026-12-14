# Competitor features stage 10 — Marathi words for replying to Google reviews

**Status: written on the owner's standing go-ahead ("dont ask me do on your own", 2026-12-13); the owner can ask for
any word to be changed.**

Every Marathi string that stage 10 adds ("Google review ला उत्तर"). Hindi follows the same words
(`lib/i18n/messages/hi.ts`). Words in `{curly brackets}` are filled in by the app: `{count}` is a number of stars.

Totals: **24 new, 0 changed.**

## Points for the owner to check

- **Where it is:** माझं दुकान → "Google review ला उत्तर" (Lite and Pro), and "review आला? त्याला उत्तर लिहा" on
  "ग्राहकांना review मागा".
- **"review", "paste", "Reply", "Post" stay in English letters**: they are the words owners see on Google Maps and
  on their phone's keyboard menu. "Google Maps" stays untranslated, as on the nearby shops page.
- **Cost line:** "तुमच्या प्लॅनमधली 1 AI पोस्ट वापरली जाईल. app स्वतः काहीही टाकत नाही." — the same words as the
  profile's "लिहायला मदत करा" (one AI post from the plan), plus a reminder that the owner posts the reply.
- **The reply itself** is written by AI in the chosen language; the owner reads and can change it before copying.

## New words (24)

| Key | English | Marathi |
|---|---|---|
| `reviewReply.title` | Reply to a Google review | Google review ला उत्तर द्या |
| `reviewReply.help` | Paste a customer's review from Google. AI writes a short, polite reply from your shop. Check it, change it if you like, and post it on Google yourself. | ग्राहकाने Google वर लिहिलेला review इथे paste करा. AI तुमच्या दुकानाकडून छोटं, नम्र उत्तर लिहील. ते वाचा, हवं तर बदला आणि Google वर स्वतः टाका. |
| `reviewReply.reviewLabel` | Customer's review | ग्राहकाचा review |
| `reviewReply.reviewPlaceholder` | Paste the review here | review इथे paste करा |
| `reviewReply.starsLabel` | How many stars did they give? (optional) | ग्राहकाने किती स्टार दिले? (ऐच्छिक) |
| `reviewReply.stars` | {count} stars | {count} स्टार |
| `reviewReply.more` | Name and language (optional) | नाव आणि भाषा (ऐच्छिक) |
| `reviewReply.nameLabel` | Customer's name, as on Google | ग्राहकाचं नाव, Google वर आहे तसं |
| `reviewReply.languageLabel` | Language of the reply | उत्तराची भाषा |
| `reviewReply.write` | Write a reply | उत्तर लिहा |
| `reviewReply.again` | Write another reply | दुसरं उत्तर लिहा |
| `reviewReply.writing` | Writing… | लिहित आहे… |
| `reviewReply.cost` | Uses 1 AI post from your plan. Nothing is posted by the app. | तुमच्या प्लॅनमधली 1 AI पोस्ट वापरली जाईल. app स्वतः काहीही टाकत नाही. |
| `reviewReply.noUses` | This month's AI posts are used up. Upgrade your plan to write more replies. | या महिन्याच्या AI पोस्ट संपल्या. आणखी उत्तरांसाठी प्लॅन वाढवा. |
| `reviewReply.replyTitle` | Your reply | तुमचं उत्तर |
| `reviewReply.replyHint` | Read it before posting and change anything you like. | टाकण्याआधी वाचा; हवं ते बदला. |
| `reviewReply.openGoogle` | Open on Google Maps | Google Maps वर उघडा |
| `reviewReply.step1` | Copy the reply. | उत्तर कॉपी करा. |
| `reviewReply.step2` | Open your shop on Google Maps and go to Reviews. | Google Maps वर तुमचं दुकान उघडा आणि Reviews मध्ये जा. |
| `reviewReply.step3` | Under that review, tap "Reply", paste and tap "Post". | त्या review खाली "Reply" दाबा, paste करा आणि "Post" दाबा. |
| `reviewReply.error.short` | Paste the customer's review first. | आधी ग्राहकाचा review paste करा. |
| `reviewReply.error.long` | This review is too long. Paste only the review text. | हा review खूप मोठा आहे. फक्त review चा मजकूर paste करा. |
| `reviewReply.fromAsk` | Got a review? Write a reply to it | review आला? त्याला उत्तर लिहा |
| `nav.reviewReply` | Reply to Google reviews | Google review ला उत्तर |
