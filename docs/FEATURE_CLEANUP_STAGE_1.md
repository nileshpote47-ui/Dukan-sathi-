# Feature cleanup — stage 1: hide and remove (owner's choices 2026-12-17)

DukaanSathi's core: a marketing app with simple automation for **every kind of shop**, with no lean toward one
business. The owner picked, feature by feature, what to keep, merge, simplify, hide or remove
(page "DukaanSathi features: काय ठेवायचं"). Stage 1 does only the hide and remove part. Nothing in the database
changes in this stage.

## Hidden (code and data kept; no screen links to them; the page sends the owner back)
`lib/config/hidden.ts` is the one place: `HIDDEN_PAGES` (redirected in `proxy.ts`), `HIDDEN_CHANNELS`
(filtered in `allowedChannels()`), `SHOW_CUSTOMER_EXTRAS` (group, birthday and last-visit fields and chips).

| Feature | Where it was |
|---|---|
| Google Business Profile and YouTube channels | accounts, setup, publishing, plan cards |
| Birthdays | `/dashboard/customers/birthdays`, Home card, customer forms |
| Customer groups | customer forms, chips on "माझे ग्राहक" and send lists |
| Excel / CSV file | `/dashboard/customers/file` |
| Last visit | "आज आले", edit form, "away" chips and banner |
| "परत या" message | `/dashboard/customers/comeback` |
| Nearby comparison | `/dashboard/nearby`, nav, Lite My Dukaan, Google score card |
| Business study (Synqora) | `/dashboard/study`, nav, Lite My Dukaan |

## Removed from every screen
- Inbox ("लवकरच"): page deleted, off the nav.
- Farmers and crops + crop reminders, crops column in the customer file: off every screen and Home.
  Their code (`lib/*/crops*`, `app/dashboard/customers/crops`, crop components) and tables (`customer_crops`,
  `crop_reminder_steps`) and the 9 Smart Crop Saathi tables (`agri_*`) are deleted in the next step, only after
  the owner's yes, with a backup taken first.

## Next stages (owner's choices)
- Merge: rate card + WhatsApp list; one QR stand (UPI + review + join); "माझे post" (media + drafts);
  "माझा हिशोब" (week + analytics); greeting + festival posters; local fair inside the festival calendar;
  one app instead of Lite and Pro.
- Simplify: reel, carousel, ideas, AI picture, AI video, calendar, festival message, review reply, plans,
  referral, promise/help/settings.
