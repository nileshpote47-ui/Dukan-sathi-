# Competitor features stage 21 — Marathi words for "ग्राहकांचे गट"

**Status: written on the owner's standing go-ahead ("dont ask me do on your own", 2026-12-15); the owner can ask for
any word to be changed.**

Every Marathi string that stage 21 adds or changes (customer groups on "माझे ग्राहक"). Hindi follows the same words
(`lib/i18n/messages/hi.ts`). The send lists reuse words that were already approved (stage 3: "पाठवा", "{total} पैकी
{done} झाले", the stop line and the caution).

Totals: **27 new, 1 changed.**

## Points for the owner to check

- **"गट"** (Hindi **"समूह"**) — chosen instead of "ग्रुप" so it is not mistaken for a WhatsApp group. The help line says
  so plainly: "गट फक्त तुम्हाला दिसतो, हा WhatsApp ग्रुप नाही."
- **The three ready groups** "नेहमीचे ग्राहक", "घाऊक", "शेतकरी" (Hindi "नियमित ग्राहक", "थोक", "किसान") — one tap each;
  the owner can type any other name ("किंवा नवा गट लिहा"). A ready group becomes the shop's own group only when a
  customer is put in it.
- **"सगळे (4)", "शेतकरी (2)", "गट नाही (1)"** — the chips show how many customers each has.
- **"{name} गटाला ऑफर पाठवा (2)"** — counts only customers who still want messages.
- **Renaming onto a name the shop already has joins the two groups** — the rename help says so ("हे नाव दुसऱ्या गटाचं
  आधीच असेल तर दोन्ही गट एक होतील.").
- **The group limit** ("या दुकानाचे जितके गट होऊ शकतात तितके झाले…") does not show the number (20) in the words, so the
  words never disagree with the database.

## Changed word (1)

| Key | Before (Marathi) | Now: English | Marathi | Hindi |
|---|---|---|---|---|
| `customers.edit.open` | नाव किंवा वाढदिवस बदला | Change name, group or birthday | नाव, गट किंवा वाढदिवस बदला | नाम, समूह या जन्मदिन बदलें |

The birthdays page's empty note (`customers.bday.emptyHelp`) quotes this word through `{edit}`, so it follows the
change by itself.

## New words (27)

| Key | English | Marathi | Hindi |
|---|---|---|---|
| `customers.group.label` | Group | गट | समूह |
| `customers.group.help` | For example regular customers, wholesale, farmers. Then you can send an offer to just that group. Only you see it: it is not a WhatsApp group. | उदा. नेहमीचे ग्राहक, घाऊक, शेतकरी. मग ऑफर फक्त त्या गटाला पाठवता येते. गट फक्त तुम्हाला दिसतो, हा WhatsApp ग्रुप नाही. | जैसे नियमित ग्राहक, थोक, किसान। फिर ऑफ़र सिर्फ़ उसी समूह को भेज सकते हैं। समूह सिर्फ़ आपको दिखता है, यह WhatsApp ग्रुप नहीं है। |
| `customers.group.none` | No group | गट नाही | कोई समूह नहीं |
| `customers.group.newLabel` | Or type a new group | किंवा नवा गट लिहा | या नया समूह लिखें |
| `customers.group.suggest.regular` | Regular customers | नेहमीचे ग्राहक | नियमित ग्राहक |
| `customers.group.suggest.wholesale` | Wholesale | घाऊक | थोक |
| `customers.group.suggest.farmers` | Farmers | शेतकरी | किसान |
| `customers.group.tooMany` | This shop already has as many groups as it can. To make a new one, remove a group or rename one first. | या दुकानाचे जितके गट होऊ शकतात तितके झाले. नवा गट हवा असेल तर आधी एखादा गट काढा किंवा त्याचं नाव बदला. | इस दुकान के जितने समूह हो सकते हैं, उतने हो गए। नया समूह चाहिए तो पहले कोई समूह हटाएँ या उसका नाम बदलें। |
| `customers.group.gone` | This group is no longer there. Open the page again. | हा गट आता नाही. पान पुन्हा उघडा. | यह समूह अब नहीं है। पेज फिर से खोलें। |
| `customers.group.filter` | Show a group | गटानुसार पाहा | समूह के हिसाब से देखें |
| `customers.group.all` | Everyone ({n}) | सगळे ({n}) | सभी ({n}) |
| `customers.group.noneCount` | No group ({n}) | गट नाही ({n}) | कोई समूह नहीं ({n}) |
| `customers.group.count` | {name} ({n}) | {name} ({n}) | {name} ({n}) |
| `customers.group.badge` | Group: {name} | गट: {name} | समूह: {name} |
| `customers.group.sendTo` | Send an offer to {name} ({n}) | {name} गटाला ऑफर पाठवा ({n}) | {name} समूह को ऑफ़र भेजें ({n}) |
| `customers.group.manage` | Rename or remove the group “{name}” | “{name}” गट बदला किंवा काढा | “{name}” समूह बदलें या हटाएँ |
| `customers.group.renameLabel` | New name for the group | गटाचं नवं नाव | समूह का नया नाम |
| `customers.group.renameHelp` | If another group already has this name, the two groups become one. | हे नाव दुसऱ्या गटाचं आधीच असेल तर दोन्ही गट एक होतील. | यह नाम पहले से किसी दूसरे समूह का हो, तो दोनों समूह एक हो जाएँगे। |
| `customers.group.renameSave` | Save name | नाव जतन करा | नाम सेव करें |
| `customers.group.renamed` | Group renamed. | गटाचं नाव बदललं. | समूह का नाम बदल गया। |
| `customers.group.remove` | Remove this group | हा गट काढा | यह समूह हटाएँ |
| `customers.group.removeHelp` | The customers stay in your list; only this group goes. | ग्राहक यादीत राहतील, फक्त हा गट निघेल. | ग्राहक सूची में रहेंगे, सिर्फ़ यह समूह हटेगा। |
| `customers.group.removeYes` | Yes, remove the group | हो, गट काढा | हाँ, समूह हटाएँ |
| `customers.group.removed` | Group removed. The customers are still in your list. | गट काढला. ग्राहक यादीत आहेत. | समूह हटा दिया। ग्राहक सूची में हैं। |
| `customers.group.sendFilter` | Who should get it? | कोणाला पाठवायचं? | किसे भेजना है? |
| `customers.group.emptyFilter` | Nobody in this group wants messages right now. | या गटात आत्ता मेसेज घेणारे ग्राहक नाहीत. | इस समूह में अभी कोई मैसेज लेने वाला ग्राहक नहीं है। |
| `customers.group.pickHelp` | The new customers you picked get this group. Customers already in your list keep theirs. | निवडलेल्या नव्या ग्राहकांना हा गट लागेल. आधीच यादीत असलेल्यांचा गट बदलत नाही. | चुने गए नए ग्राहकों को यह समूह मिलेगा। जो पहले से सूची में हैं, उनका समूह नहीं बदलेगा। |
