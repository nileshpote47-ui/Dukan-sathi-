# Phase 10 — DukaanSathi Lite & Pro (simple UI/UX)

Requested by the owner on 2026-12-08. One app with two modes: every new owner starts in **Lite** (business profile + guided digital setup), then moves to **Pro** (today's app) when the setup is complete. The full plan, with all of the owner's decisions, is in [PHASE_10_MASTER_PROMPT.md](PHASE_10_MASTER_PROMPT.md).

| Stage | Scope | Status |
|---|---|---|
| A | UI/UX audit (no code changes) | **COMPLETED** (2026-12-08) |
| B | Simple design system | **BUILT AND CHECKED** — 3 billing payment tests wait for the owner (temporary test key in Vault, see below) |
| C | Sign-in (mobile OTP + email), Lite profile, Lite/Pro modes | Not started |
| D | Setup journey, AI guide, one-page website, Review QR | Not started |
| E | Lite payment (₹1,049), free Starter month, domains and renewals | Not started |
| F | Simplify Pro | Not started |

---

## Stage A — UI/UX audit

### How it was checked
- **Build:** local production build (`next build` + `next start`).
- **Phone and language:** 360 × 780 Android phone, touch, **Marathi**.
- **Screens:** 42 in total.
  - 8 public pages and 3 sign-in pages, as a Marathi visitor (`ds_lang=mr`).
  - 7 onboarding steps, as a new owner.
  - 24 signed-in screens, as test user A. The test shop "Shree Ganesh Kirana" had a ready offer, a draft post, a reel, a carousel and three weekly posting times.
- **Measured on each screen:**
  - words and tappable things;
  - targets under 44 px and two-line button labels;
  - English on a Marathi screen and technical words;
  - small text and page length;
  - sideways scroll;
  - axe-core 4.10 (WCAG 2.0/2.1/2.2 A + AA).
- **Keyboard pass:** login, Home and Create.
- **Speed:** phone conditions (1.6 Mbit/s, 150 ms, 4× slower CPU) on the local build and on https://dukaansathi.co.in.
- **Test data:** removed after every run (test shops 0, temporary subscriptions 0, checked in the database). No real shop was touched.

### Overall result
- **Already good — keep it:**
  - one clear heading (h1) on every screen;
  - no sideways scroll on any screen;
  - axe finds only one problem type on all 42 screens;
  - onboarding is already one step per screen with "पायरी x / 7";
  - Home shows one ready post with a big "आता पोस्ट करा";
  - five labelled bottom tabs;
  - My Dukaan shows profile completeness (82 %);
  - signed-in pages are fast on a slow phone (LCP 1.4–1.9 s on production).
- **The big gap is structure, not polish:**
  - a new owner goes straight from onboarding into the full Pro app: 5 tabs, 10+ sections, AI tools, plans;
  - there is no Lite mode, no setup journey and no mobile sign-in;
  - these are Stages C–D.
- **The second gap is words:**
  - technical English and transliterated jargon on owner screens;
  - legal and about pages in English only.

### Per-screen numbers (Marathi, 360 px)
"Taps" = tappable things inside the page; "<44" = targets smaller than 44 px; "Eng" = English sentences or values on a Marathi screen; "Len" = page length in phone screens.

| Screen | Words | Taps | <44 | Eng | Len | Notes |
|---|---|---|---|---|---|---|
| Landing `/` | 68 | 2 | 6 | 0 | 1.3 | Language switch 28 px tall |
| Pricing | 277 | 4 | 6 | 0 | 3.3 | — |
| About / Contact / Privacy / Terms / Refund / Shipping | 85–698 | 1–4 | 2 | 7–36 | 1.4–5.0 | **Entire page in English** |
| Login / Sign-up / Forgot | 19–25 | 3–5 | 3 | 0 | 1.0 | Email + password only |
| Onboarding 1–7 | 16–83 | 2–10 | 0–6 | 0 | 1.0–1.6 | Step 2 is a dropdown; step 6 has 6+ optional fields with `https://` |
| Home | 81 | 4 | 1 | 0 | 1.2 | Bell 40 × 40 |
| Create | 203 | **39** | **21** | 1 | 2.9 | 6 primary-looking buttons; chips 36 px |
| Calendar | 122 | 19 | 4 | 0 | 2.3 | **axe: colour contrast ×2**; "PM" in Marathi times |
| Inbox | 28 | 0 | 1 | 0 | 1.0 | Main tab shows only "लवकरच येत आहे" |
| My Dukaan | 111 | 36 | 5 | 0 | 2.8 | Many sections in one list |
| Content list | 98 | 18 | 8 | 0 | 1.6 | Edit/Delete buttons 36 px |
| Content (offer / draft) | 127–136 | 7–8 | 2 | 0 | 2.4–2.6 | — |
| Content edit | 177 | 29 | 7 | 3 | 3.9 | **Template descriptions in English** |
| Poster | 180 | 28 | 5 | 1 | 4.2 | **Template names in English** ("Product Showcase", "Special Offer"…) |
| Publish | 29 | 2 | 1 | 0 | 1.0 | — |
| Reel storyboard | 161 | 20 | 1 | 0 | 2.2 | "स्टोरीबोर्ड", "व्हॉइसओव्हर", MP4 |
| Carousel | 167 | 33 | 14 | 1 | 4.2 | Slide dots 24 × 24; English template names |
| Media | 35 | 6 | 6 | 0 | 1.0 | Filter chips 36 px |
| Autopilot | 57 | 1 | 1 | 0 | 1.0 | "ऑटोपायलट" (jargon) |
| Posts | 30 | 5 | 1 | 0 | 1.0 | — |
| Connected accounts | 125 | 10 | 5 | 3 | 1.8 | **Shows Meta permission codes** (`pages_show_list`…) |
| WhatsApp customers | 84 | 6 | 1 | 0 | 1.5 | "(opt-in)", "STOP" |
| Analytics | 345 | 14 | 2 | 0 | **4.9** | ISO dates ("2026-11-09 ते 2026-12-08") |
| My business / Edit / Marketing | 84–149 | 2–24 | 1 | 0 | 1.5–3.4 | — |
| Billing | **514** | 3 | 1 | **15** | **6.0** | **Raw payment IDs** (`pay_…`); each plan lists 10–12 limits; full payment history |
| Settings | 41 | 5 | 1 | 0 | 1.2 | Shows the account email |

### 3-second test (can an owner tell what the screen is for and what to tap?)
| Screen | Result | Why |
|---|---|---|
| Landing | ✅ Pass | One promise, two buttons (start free / I have an account) |
| Login / Sign-up | ⚠️ Partial | Clear, but no mobile-number option; many owners have no email |
| Onboarding | ⚠️ Partial | One topic per step is good. But: the business type is a small dropdown, not big picture cards; "location" has 5 fields; "brand" has 6+ optional fields including web links |
| Home | ✅ Pass | "आजची तयार पोस्ट" → "आता पोस्ट करा" |
| Create | ❌ Fail | Too much at once: heading, idea strip, writing box, 4 example chips, 5 type chips, 3 language cards, drafts list, step-by-step form |
| Calendar | ✅ Pass | Week list with times; small text and "PM" |
| Inbox | ❌ Fail | A main tab with nothing to do yet |
| My Dukaan | ⚠️ Partial | Profile bar is clear; then about nine sections compete |
| Content edit | ⚠️ Partial | Long form; English template text |
| Poster / Carousel | ⚠️ Partial | Preview is clear; English template names; 4 screens long |
| Reel storyboard | ⚠️ Partial | "स्टोरीबोर्ड / व्हॉइसओव्हर" need explaining |
| Connected accounts | ⚠️ Partial | Two clear buttons; permission codes confuse |
| Analytics | ❌ Fail | Nearly 5 screens of numbers; date fields and ISO dates |
| Billing | ❌ Fail | 6 screens; 40+ limit lines; payment IDs |
| Settings | ✅ Pass | Short |

### Words to replace (ELI10, section 10 of the plan)
| Seen on screen | Where | Simple Marathi (proposal — the owner approves every string) |
|---|---|---|
| कंटेंट / AI कंटेंट | Content list, Billing, Create | पोस्ट / AI ने लिहिलेल्या पोस्ट |
| ड्राफ्ट | Create, Content | तयार, पण अजून न दाखवलेलं |
| काय post करायचा? | Create | काय सांगायचं आहे? |
| स्टोरीबोर्ड | Reel | रीलचे सीन |
| व्हॉइसओव्हर | Reel, Billing | आवाज |
| कॅरोसेल | Create, Content | फोटोंची मालिका (स्वाइप पोस्ट) |
| ऑटोपायलट | Autopilot, Billing | दर आठवड्याला आपोआप पोस्ट |
| मीडिया | Media | फोटो आणि व्हिडिओ |
| विश्लेषण | Analytics | किती लोकांनी पाहिलं |
| (opt-in), STOP | WhatsApp customers | ग्राहकाची परवानगी; "STOP" पाठवलं तर संदेश बंद |
| `pages_show_list`, `pages_manage_posts` … | Connected accounts | Fold away; plain sentence: "आम्ही फक्त तुमच्या पेजवर पोस्ट टाकू आणि कमेंट्स वाचू" |
| `pay_renewal_…`, `mock_pay_…` | Billing | Hide; show date, plan and amount (ID only under "तपशील") |
| 2026-11-09 ते 2026-12-08 | Analytics | ९ नोव्हें ते ८ डिसें |
| ७:०० PM | Calendar | संध्याकाळी ७:०० |

### Marathi / Hindi gaps (known problem 3, corrected)
- The 115 English keys missing in `mr.ts` and `hi.ts` (en 1,666 keys) are:
  - 101 admin keys (staff-only screens);
  - 9 channel brand names (Instagram, Facebook… — the same in every language);
  - 4 mock-payment keys (test mode only);
  - the app name.
- **So every owner-facing string is already translated.**
- The English an owner still sees comes from three other places:
  1. **Public pages:** About, Contact, Privacy, Terms, Refund and Shipping are written in English inside the pages (`app/about`, `app/contact`, `app/privacy`, `app/terms`, `app/refund-policy`, `app/shipping-policy`).
  2. **Content templates:** names and descriptions come from the database (`content_templates`, seeded in `20261118181657_content_workflow.sql`) and are shown untranslated on the Poster, Carousel and Content edit screens.
  3. **Raw technical values:** Meta permission codes, payment IDs, ISO dates, "PM".

### Accessibility
- **axe-core:**
  - 41 of 42 screens have no violations.
  - Calendar has `color-contrast` (serious) on 2 small text items.
- **Touch targets under 44 px:**
  - header bell 40 × 40, on every signed-in screen;
  - language switch 28 px tall, on the landing and sign-in pages;
  - chips and secondary buttons 36 px (Create, Content list, Media, onboarding "बदला", "मजकूर कॉपी करा");
  - carousel slide dots 24 × 24;
  - footer links 20–41 px wide.
- **Keyboard:**
  - Tab order follows the screen (header → page → bottom tabs).
  - Focus rings are visible, except the Create writing box: its card shows the focus, not the box itself.
  - **No skip-to-content link** (known problem 5).
- **Two-line labels:** none found on the main buttons. The fixed "आता पोस्ट करा" stays on one line.

### Speed (phone conditions: 1.6 Mbit/s, 150 ms, 4× slower CPU)
| Page | Production LCP | Local LCP | First-visit JS | Notes |
|---|---|---|---|---|
| `/` landing | **3.5 s** (TTFB 2.5 s, first hit) | 0.9 s | 260 KB | 754 KB in total, **~470 KB of it web fonts** |
| `/login` | 0.7 s | 0.5 s | 55 KB | — |
| `/pricing` | 1.6 s | 1.1 s | cached | — |
| `/dashboard` | 1.4 s | 2.5 s | cached | — |
| `/dashboard/create` | 1.9 s | 2.6 s | +35 KB | — |
| `/dashboard/calendar` | 1.6 s | 3.2 s | +4 KB | — |
| `/dashboard/my-dukaan` | 1.5 s | 2.7 s | +5 KB | — |

- **CLS** is 0.000–0.003 everywhere.
- **Local signed-in pages are slower than production** because the sandbox is farther from the Mumbai database.
- **Fonts are the biggest download on the first visit:**
  - Mukta Devanagari in three weights (400/500/600, about 100 KB each);
  - Baloo 2 700 (65 KB);
  - four Latin files (20 KB each).
  - Dropping Mukta 500 saves about 125 KB.

### Everything that assumes an email (needed for mobile sign-in, Stage C)
| Place | What it does today | Change for phone-only owners |
|---|---|---|
| `components/forms/auth-form.tsx`, `app/(auth)/actions.ts`, `lib/validation/auth.ts` | Sign-up and login are email + password only | Add "मोबाइल नंबर" first, email second (section 5 of the plan) |
| `components/forms/password-reset-forms.tsx`, `app/(auth)/actions.ts:75` | Reset by email | Phone accounts sign in with OTP; no password |
| `lib/auth/dal.ts:25` | Already returns `email: null` when missing | ✅ Ready; add `phone` |
| `app/dashboard/settings/page.tsx:31` | Shows `user.email` under Account | Show the mobile number when there is no email |
| Settings "नवीन सुविधांबद्दल ईमेल करा" | Email-only notice choice | Hide without an email |
| `app/dashboard/billing/actions.ts:71` | Razorpay prefill `email ?? undefined`, contact = phone | ✅ Works with phone only |
| `app/admin/users/*` | Lists `email ?? id` | Show phone when there is no email |
| `app/contact/page.tsx` | "Send the email address of your account" | "…or your mobile number" |
| `app/privacy/page.tsx` | Lists email as account data | Add mobile number |
| Business email in onboarding | Already optional | ✅ Ready |
| Supabase Auth | Phone provider off | Owner: SMS provider + TRAI DLT; tests use Supabase test numbers |

### Lite / Pro feature map
| Feature today | Lite | Pro | Note |
|---|---|---|---|
| Sign-in, onboarding / business profile | ✅ | ✅ | Lite starts here; one question per screen |
| Brand kit (logo, colours) | ✅ | ✅ | Part of the profile in Lite |
| Connected accounts (Facebook, Instagram, Google, WhatsApp) | ✅ as setup steps | ✅ | Lite shows them as guided steps with statuses |
| Settings, language | ✅ | ✅ | — |
| Billing | Lite fee only | ✅ plans | Lite shows only what the chosen setup path needs |
| One-page website, Review QR, Google profile guide | ✅ (new) | ✅ under My Dukaan | Built in Stage D |
| AI "मला समजलं नाही, विचारा" | ✅ (new) | ✅ | 10/day per shop |
| Home (ready post, week) | — | ✅ | — |
| Create (AI posts, poster, reel, carousel, WhatsApp text, voice typing) | — | ✅ | — |
| Calendar, weekly posting times | — | ✅ | — |
| Posts / publishing | — | ✅ | — |
| Inbox (comments, DMs, auto-reply) | — | ✅ when available | Hidden until the Meta review is done |
| Media library, free photos, AI pictures | — | ✅ | — |
| Autopilot | — | ✅ Premium | — |
| Analytics | — | ✅ | — |
| Admin | — | staff only | — |

### Prioritised list
Effort: S ≤ ½ day, M 1–2 days, L 3+ days.

**P0 — blocks Lite, or shows owners something wrong**
| # | Problem | Fix | Effort | Stage |
|---|---|---|---|---|
| 1 | No mobile-number sign-in | Mobile OTP first, email second; "Coming soon" until SMS + DLT | L (+ owner steps) | C |
| 2 | After onboarding, a new owner lands in the full Pro app | Lite mode, setup journey, Lite \| Pro switch | L | C–D |
| 3 | English on Marathi owner screens: template names/descriptions, Meta permission codes, payment IDs, ISO dates, "PM" | Translate templates (i18n keys by slug), hide/fold codes and IDs, format dates in Marathi | M | B |
| 4 | Touch targets under 44 px on every screen | Bell 44, language switch 44, chips/secondary buttons min 44, slide dots with 44 px hit area | S–M | B |

**P1 — confusing or heavy**
| # | Problem | Fix | Effort | Stage |
|---|---|---|---|---|
| 5 | Public pages (About, Contact, legal) English only | Marathi/Hindi versions; English stays the binding legal text with a Marathi summary on top | M | B |
| 6 | Billing is 6 screens long | Plan cards show 3 key points + "सर्व पाहा"; last 3 payments + "सर्व पाहा" | S–M | F |
| 7 | Create has 39 taps and 6 primary-looking buttons | One writing box + one "बनवा"; fold type/language/examples; drafts on their own screen | M | F |
| 8 | Jargon (table above) | ELI10 word table, owner approves | M | B |
| 9 | ~470 KB of fonts | Drop Mukta 500 (use 400/600), keep Baloo 700 | S | B |
| 10 | Onboarding: dropdown business type, 5 location fields, 6+ brand fields | Big picture cards for type; state prefilled; brand links move to "later" | M | C |
| 11 | Inbox "Coming soon" uses a main tab (known problem 1) | Hide in Lite; in Pro show it only when it works | S | C / F |
| 12 | Analytics nearly 5 screens; ISO dates | 3 headline numbers first, details folded; Marathi dates | S–M | F |

**P2 — polish**
| # | Problem | Fix | Effort | Stage |
|---|---|---|---|---|
| 13 | No skip-to-content link (known problem 5) | Add one | S | B |
| 14 | Calendar contrast (axe, 2 items) | Darker muted text | S | B |
| 15 | Truncated shop name next to the logo on every screen ("Shree Ganes…") | Show only on Home / My Dukaan | S | B |
| 16 | Create writing box has no focus ring of its own | Ring on the box | S | B |
| 17 | `docs/DEPLOYMENT.md` lists the domain as pending (known problem 6) | Update | S | B |
| 18 | First production hit of `/` had TTFB 2.5 s | Watch after the font fix; prerender if needed | S | B |

### Open questions
None. All decisions are in section 2 of the plan.

### Recommended next stage
**Stage B — simple design system.** It fixes P0-3, P0-4, P1-5, P1-8, P1-9 and the P2 items, and adds the Lite building blocks: step screen, status badge, step card, Lite | Pro switch, big bottom action bar. No backend changes.

The owner chooses the next stage.

---

## Stage B — simple design system
Built and checked 2026-12-08. Front-end only: no migration, no new provider, no change to what is saved or charged.

### New building blocks (`components/ui/`)
| Piece | File | Used for |
|---|---|---|
| Step screen header ("पायरी 2 / 5", progress bar, the question as the page's h1, one help line) | `step-screen.tsx` (`StepHeader`) | Lite steps (Stage C/D) |
| Big bottom action bar (thumb reach; `aboveNav` lifts it over the phone tab bar) | `step-screen.tsx` (`BottomActionBar`) | Lite steps, task screens |
| Status badge (icon + words, never colour alone) | `status-badge.tsx`, statuses in `lib/config/setup.ts` | Setup journey: सुरू झालं नाही · काम सुरू आहे · तुमची माहिती हवी · मंजुरी हवी · तपासणी सुरू आहे · पूर्ण झालं · नंतर करतो · लक्ष द्या |
| Step card (icon, title, why, status, one action) | `step-card.tsx` | Setup journey list |
| Lite \| Pro switch (two links, `aria-current`) | `mode-switch.tsx` | Built, **not shown yet**: Stage C decides when (never a dead control) |
| Confirm dialog (safe choice nearest the thumb, big buttons, friendly error) | `confirm-dialog.tsx` | Now used by delete post, delete picture, archive, disconnect account, cancel plan, cancel scheduled post |
| Photo picker (one big camera/gallery target, preview, बदला / काढा) | `photo-picker.tsx` | Lite profile (Stage C) |
| Chip (44 px, `aria-pressed`) | `chip.tsx` | Choice chips |
| Skip link ("मुख्य मजकुरावर जा") | `components/layout/skip-link.tsx` | Every layout: dashboard, auth, onboarding, admin, home, pricing, About/Contact/policies |

Empty, error and loading states already existed (`components/ui/states.tsx`, `skeleton.tsx`) and are reused as they are.

### Audit fixes
| # | Fix |
|---|---|
| P0-3 | Template names, descriptions and calls to action come from translations by slug (`lib/content/template-text.ts`; the AI prompt still gets the English row). Meta/Google permission codes are folded under a plain sentence ("इथे Dukaan Sathi काय करू शकतं?"). Payment IDs moved under "तपशील". Analytics dates are written in Marathi/Hindi. Times say "संध्याकाळ ७:००" / "शाम 7:00" instead of "PM" (`clockOptions()` in `lib/utils/datetime.ts`, also for weekly posting slots). A template's call to action is pre-filled only when the post is in the app's language. |
| P0-4 | Every button size (now also a 44 px minimum width), chip, the bell, the language switch, toast close, footer links, summaries and slot "remove" buttons are at least 44 × 44 px. Carousel slide dots are 32 × 44 px on purpose, so that 10 slides fit on one row (swiping the picture is the main way to move). Hidden file inputs are no longer tab stops. |
| P1-5 | About and Contact are fully translated (visitor's language, or the owner's app language when signed in). Privacy, Terms, Refund and Delivery show a Marathi/Hindi "थोडक्यात" box on top and say that the English text below is the binding legal version (`lang="en"` on it). Policy dates are written in the reader's language. Language switch on these pages for visitors. |
| P1-8 | ELI10 word table applied to all Marathi strings, with the same words in Hindi. Full before/after list for the owner: [PHASE_10_STAGE_B_MARATHI.md](PHASE_10_STAGE_B_MARATHI.md). One change from the plan's proposal: a draft is "अजून न दाखवलेली" (not "तयार, पण अजून न दाखवलेलं"), because "तयार" already names the next status; that status is now "दाखवायला तयार". |
| P1-9 | Fonts: Mukta 400 + 600 and Baloo 2 700 only (was Mukta 400/500/600/700 + Baloo 600/700). |
| P2-13 | Skip link on every layout; `main` is its target. |
| P2-14 | Calendar: past days keep readable contrast (no faded row). |
| P2-15 | The truncated shop name next to the logo is gone from the phone header. |
| P2-16 | Create's writing box has its own focus ring. |
| P2-17 | `docs/DEPLOYMENT.md`: domain `dukaansathi.co.in` marked live. |
| P2-18 | Landing page: 742 KB → 627 KB on the local build (fonts trimmed). The 2.5 s first-hit TTFB was measured on production; it is re-measured after the next deploy. |
| Words (late) | The last loanwords on Posts, Calendar and Analytics: "शेड्यूल" → "वेळ ठरलेली / वेळ ठरवा", "प्रकाशित" → "लोकांना दाखवली", "अयशस्वी" → "गेली नाही" (Posts tabs: वेळ ठरलेल्या · दाखवलेल्या · न गेलेल्या); the same in Hindi (समय तय · दिखाई गई · नहीं गई). The Posts tabs wrap instead of scrolling off the screen. |
| Marathi/Hindi | The 115 missing keys (staff pages, test payments, brand names) are translated: mr and hi now have every English key; `tests/unit/i18n-keys.test.ts` fails on any missing key or placeholder mismatch. |

### Tests
| Check | Result |
|---|---|
| `npm run lint`, `npm run typecheck`, `npm run build` | ✅ |
| `npm test` (unit) | ✅ 424 / 424 (26 files), incl. new `design-system.test.ts` and full mr/hi key + placeholder parity |
| `npm run test:e2e` (mock providers, phone size) | ✅ 59 passed · ❌ 1 failed · 17 skipped · 2 did not run — details below |
| Premium + admin end-to-end (`E2E_PLAN=premium E2E_ADMIN=1`, temporary Premium subscription and admin grant) | ✅ ai-video, analytics (with admin), autopilot, reel-video 15 / 15 · publishing 10 / 10 (twice) |
| `npm run test:db` | Not re-run: Stage B has no migration and no database change |

- The 1 failed + 2 not run are the paid billing tests (paid checkout → webhook, webhooks, billing security). They need the temporary `mock_webhook_secret` in Supabase Vault while they run (tests/e2e/README.md); without it the app refuses mock payment events (`not_configured` in the server log — the safety rule working). Storing that throwaway test key needs a step I was not allowed to take on my own; the owner decides (see Owner to-dos). The free-plan billing tests (pricing page, limits, failed payment changes nothing) pass.
- The 17 skipped are the Premium/admin tests, which ran separately (row above).
- Fixed during the run: `foundation.spec.ts` now checks the new shop name on My Dukaan (the phone header no longer repeats it), and `publishing.spec.ts` opens the calendar day chooser only when its panel is closed (one run had clicked an already open panel shut).
- After every run: 0 test shops, 0 temporary subscriptions, 0 temporary admin grants, no Vault test key (checked with SQL); the test users' names are back to "E2E Owner A/B".

### Phone re-check (Marathi, 360 px, same 42 screens as Stage A)
| Measure (42 screens) | Stage A | Stage B |
|---|---|---|
| Touch targets under 44 px | 132 | **3** (the carousel slide dots, on purpose) — plus the skip link, which is hidden until focused (then 48 px tall), and 5 hidden file inputs that are not tab stops |
| English text on Marathi owner screens (signed in) | 24 | **3** — one is sample text the test's mock AI wrote ("Visit us today"); two are the permission codes, now folded away under a Marathi sentence |
| English text on Home, Pricing, About, Contact | 18 | **0** |
| English on policy pages | Whole pages | The binding English text stays (as decided) under a Marathi summary |
| axe-core WCAG 2.2 AA problems | 1 (calendar contrast) | **0** |
| Sideways scroll | 0 | 0 |
| Old Marathi jargon (कंटेंट, ड्राफ्ट, स्टोरीबोर्ड, व्हॉइसओव्हर, कॅरोसेल, ऑटोपायलट, मीडिया, विश्लेषण) | on many screens (e.g. the "कंटेंट" page title, "ड्राफ्ट" badges; this check is new in Stage B) | **0** on all 42 screens |

The audit's "wrapped button" count went up (69 → 103) only because buttons are now 44 px tall with an icon next to the words: the screenshots show one line of text. Remaining for later stages: Create, the reel scenes and the carousel editor are still long (Stage D/E).

### Owner to-dos
- Read [PHASE_10_STAGE_B_MARATHI.md](PHASE_10_STAGE_B_MARATHI.md) and mark any word that reads wrong.
- Allow the 3 paid billing tests to run: they need a throwaway test key stored in Supabase Vault as `mock_webhook_secret` for the run and deleted right after (tests/e2e/README.md).
- Choose the next stage (C: sign-in with mobile OTP + Lite profile + Lite/Pro modes is the plan's order).
