# Phase 10, Stage F — Marathi strings for the owner to approve

**Status: approved by the owner on 2026-12-11** (all 4 new and 2 changed strings, as listed below).

Every Marathi string that Stage F added or changed. The owner approves each one. Anything that reads wrong is changed in the next stage. Hindi uses the same words.

The Inbox decision of 2026-12-11 (Inbox listed in My Dukaan under "लवकरच येत आहे" instead of a bottom tab) reuses the existing `common.comingSoon` and `nav.inbox` words; nothing new to approve.

Stage F mostly reused words that already existed (for example "बदला", "भाषा", "काय बनवायचं" and the Analytics headings). Only the strings below are new or changed.

Totals: **4 new**, **2 changed**.

## 1. Changed strings

| Key | Before | Now | Why |
|---|---|---|---|
| `drafts.empty` | अजून पोस्ट नाही. वर एक ओळ लिहा आणि 'बनवा' दाबा. | **अजून पोस्ट नाही. 'तयार करा' मध्ये एक ओळ लिहा आणि 'बनवा' दाबा.** | The drafts now have their own screen, so there is no writing box "above" any more. |
| `drafts.seeAll` | सर्व drafts पाहा | **सर्व पाहा** | Removes the English word "drafts". |

Hindi: `drafts.empty` → "अभी कोई पोस्ट नहीं। 'बनाएं' में एक लाइन लिखें और 'बनाएं' दबाएं।" and `drafts.seeAll` → "सभी देखें".

## 2. New strings

| Key | English | Marathi | Hindi | Where |
|---|---|---|---|---|
| `common.seeAll` | See all | सर्व पाहा | सभी देखें | Billing: under the plan points, the usage list and the payments |
| `common.moreOptions` | More options | अजून पर्याय | और विकल्प | Edit a post: call to action, style, template and notes are folded under it. These are the same words already used on the publish sheet. |
| `brandKit.changeColors` | Change colours | रंग बदला | रंग बदलें | My Dukaan › Brand Kit: opens the colour pickers |
| `composer.needWords` | First write or say one line: what do you want to tell your customers? | आधी एक ओळ लिहा किंवा बोला: ग्राहकांना काय सांगायचं आहे? | पहले एक लाइन लिखें या बोलें: ग्राहकों को क्या बताना है? | Create: shown under the box when "बनवा" is tapped with nothing written (UI/UX skill pass) |
