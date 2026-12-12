# Phase 10 — DukaanSathi Lite & Pro (simple UI/UX)

Requested by the owner on 2026-12-08. One app with two modes: every new owner starts in **Lite** (business profile + guided digital setup), then moves to **Pro** (today's app) when the setup is complete. The full plan, with all of the owner's decisions, is in [PHASE_10_MASTER_PROMPT.md](PHASE_10_MASTER_PROMPT.md).

| Stage | Scope | Status |
|---|---|---|
| A | UI/UX audit (no code changes) | **COMPLETED** (2026-12-08) |
| B | Simple design system | **BUILT AND CHECKED**, deployed 2026-12-09 — 3 billing payment tests wait for the owner (temporary test key in Vault, see below) |
| C | Sign-in (mobile OTP + email), Lite profile, Lite/Pro modes | **BUILT AND CHECKED** (2026-12-08), deployed 2026-12-09 — behind two server switches, both off in production (see below) |
| D | Setup journey, AI guide, one-page website, Review QR | **BUILT AND CHECKED** (2026-12-11); words approved by the owner — **deployed 2026-12-11** (commit `da2fab5`, `*.dukaansathi.co.in` added, checked on dukaansathi.co.in) |
| E | Lite payment (₹1,049), free Starter month, domains and renewals | Not started |
| F | Simplify Pro | **BUILT AND CHECKED** (2026-12-10); words approved and Inbox kept off the bottom tabs while "लवकरच" (owner, 2026-12-11) — **deployed 2026-12-11** (commit `a230da8`, checked on dukaansathi.co.in) |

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
All of these were handled in Stage C (see "Stage C — email assumptions, resolved" below).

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
| P2-18 | Landing page: 742 KB → 627 KB on the local build (fonts trimmed). The 2.5 s first-hit TTFB was measured on production; after the 2026-12-09 deploy it was 0.36–0.49 s (three fresh requests from a cloud machine, not a phone). |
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

---

## Stage C — sign-in, Lite/Pro modes, Lite profile
Built and checked 2026-12-08 (sections 5, 6 and 7 A–B of the plan). Everything new for owners sits behind two **server switches that stay off in production** until the owner says so:

| Switch | On | Unset (production today) |
|---|---|---|
| `LITE_MODE` | New owners start in Lite: one question per screen, three tabs, Pro after the setup | Today's app for everyone (Pro, no switch, old onboarding) |
| `PHONE_LOGIN` | "मोबाईल नंबरने" sign-in with an SMS code (also needs `PUBLISHING_SERVER_SECRET`, used to count code limits) | The mobile choice shows "लवकरच येत आहे"; email sign-in works as before |

What owners see in production after this stage is deployed, with both switches off: the new sign-in chooser (mobile marked "लवकरच येत आहे", email as today), and Settings → Account listing the email and "मोबाईल नंबर: जोडलेला नाही" with a "लवकरच" mark. Nothing else changes until a switch is turned on.

**Deployed** to production on 2026-12-09 with the owner's go-ahead (together with Stage B), both switches off. Checked on https://dukaansathi.co.in: main pages answer 200, the Marathi sign-in page shows "मोबाईल नंबरने — लवकरच येत आहे" and "ई-मेलने", the sign-in and hardening end-to-end tests pass on production (12 passed, 2 skipped because they need the mobile switch), no runtime errors after the deploy, test data removed (checked with SQL).

### Owner's decisions for this stage
1. Products and services: their own list (`business_offerings`), not a text box.
2. Opening hours: day + time per weekday (`businesses.opening_hours_weekly`); the old free-text field stays.
3. Lite has three bottom tabs: माझा सेटअप · माझं दुकान · मदत.
4. A server switch keeps Lite off in production until Stage D.

### C1 — database (migrations `20261208200300_lite_modes_profile`, `20261208201046_offerings_fk_index`)
- `profiles.preferred_mode` (the owner's last choice; only a preference) and `profiles.pro_switch_granted_at` (written only by the database: column privileges keep it out of the browser's reach).
- `grant_pro_switch_to_active_owners()`: owners who already have posts or a paid plan keep Pro and the switch. **Run it again, as a migration, just before `LITE_MODE` goes on in production** (owners who joined between now and then are covered that way).
- `businesses.opening_hours_weekly`: per weekday open/closed with opening and closing times, checked by `is_valid_weekly_hours()`.
- `business_offerings`: name, product or service, optional price in the owner's own words, optional own photo; at most 50 per shop; RLS per operation, owner only; foreign-key index.
- Lists in `lib/config/modes.ts`, `offerings.ts`, `opening-hours.ts`, mirrored by the database checks (`config-sync.test.ts`).

### C2 — Lite and Pro
- The mode is worked out on the server (`lib/modes/`, pure rule unit-tested): `LITE_MODE` off → Pro for everyone. On: without the switch the owner is in Lite. The switch is offered once the setup is complete (Stage D; never true before it), straight away to owners granted at Lite start, and to owners on a paid plan now. With the switch, the owner's last choice wins (Pro by default).
- Lite | Pro switch in the header only when it is available (never a dead control); the choice is saved on the profile and nothing is lost either way.
- A Pro page opened in Lite says "हे Pro मध्ये आहे" with the right next step, never a broken page.
- Lite tabs: माझा सेटअप (one next step and today's post: copy or send on WhatsApp), माझं दुकान, मदत. Help has real contact options (phone and email from the site settings); step-by-step guides and "मला समजलं नाही, विचारा" are marked "लवकरच" (Stage D).

### C4 — the Lite shop profile, one question per screen (`/profile/<step>`)
| Step | Required | Notes |
|---|---|---|
| Shop name | ✅ | |
| Category | ✅ | Big picture tiles; the shop is created here |
| Mobile / WhatsApp | ✅ | Pre-filled with the sign-in mobile number when there is one |
| Address | ✅ | |
| Language | ✅ | After this step the shop counts as set up |
| Shop photo | — | Camera or gallery; "नंतर करतो" skips |
| About the shop | — | Voice typing; "लिहायला मदत करा" tidies only the owner's own words (1 AI text credit, never new facts, saved only when they tap Next) |
| Products and services | — | Up to 50, each with optional price and photo |
| Opening hours | — | Day + time, quick "same every day" |
| Preview | | The shop as customers will see it, with a change link per answer |

- "पायरी x / y", one question as the page's h1, a big bottom button; each answer is saved on "पुढे", so Back never loses it.
- My Dukaan in Lite shows the same summary; each "बदला" opens that one question and comes back to My Dukaan.
- The old `/onboarding` sends owners to the journey while Lite is on.

### C3 — sign in with a mobile number or an email
- Log in and Sign up show two big choices: "मोबाईल नंबरने" (first) and "ई-मेलने". Mobile: number → 6-digit SMS code → in, no password; the same steps create a new owner's account. Indian mobile numbers only (`normalizeIndianMobile()`).
- The code box fills itself where the phone allows (one-time-code autocomplete and WebOTP on Android), goes ahead at 6 digits; "पुन्हा कोड पाठवा" opens after 60 seconds; "नंबर बदला" goes back.
- **SMS-pumping protection.** Every code sent or checked is counted before Supabase is asked (`maySendCode()` / `mayCheckCode()`, `lib/auth/phone-login.ts`). Counts are kept per mobile number and per network address, stored only as keyed hashes (`auth_rate_counters`, written only through the server-secret-gated `auth_rate_hit()`, old rows removed after 2 days). If the count cannot be made, no code is sent (fails closed). This matters because Supabase's own per-address limit sees our server's address, not the owner's.

| Limit (`lib/config/rate-limits.ts`) | Count |
|---|---|
| Codes sent to one number | 3 per 15 minutes and 8 per day |
| Codes sent from one network address | 10 per hour |
| Codes checked for one number | 10 per 15 minutes |

- **One person, one account.** Settings → Account shows the account's mobile number and email; the missing one can be added to the same account (mobile: SMS code; email: email + new password, confirmed by email). A second account is never created for the same person.

### Stage C — email assumptions, resolved
| Place | Now |
|---|---|
| Sign-up / log in | Mobile first, email second |
| Forgot password | Says mobile owners need no password and links to mobile sign-in |
| `lib/auth/dal.ts` | Returns `phone` as well as `email` |
| Settings → Account | Mobile number and email, each with "add" when missing |
| "नवीन सुविधांबद्दल ईमेल करा" | Hidden when the account has no email |
| Admin users list / detail | Shows and searches mobile numbers |
| Contact page, Privacy summary | "your account email or mobile number" |
| Lite contact step | Pre-filled from the sign-in mobile number |

### Words
141 new Marathi (and Hindi) strings and 4 changed ones (contact, privacy, delivery and staff search now say "email or mobile number"), listed for the owner to approve in [PHASE_10_STAGE_C_MARATHI.md](PHASE_10_STAGE_C_MARATHI.md). Spelling choice: "ई-मेलने" only on the sign-in chooser (as written in the plan), "ईमेल" everywhere else.

### Tests
| Check | Result |
|---|---|
| `npm run lint`, `npm run typecheck`, `npm run build` | ✅ |
| `npm test` (unit) | ✅ 462 / 462 (30 files), incl. the mode rule, Lite tabs, profile steps and progress, Indian mobile numbers, code limits, sign-in errors |
| pgTAP (remote runner) | ✅ `lite_profile` 37 / 37 · `phone_sign_in` 16 / 16. Extra SQL check: row level security on every `public` table, `search_path` set on every security-definer function |
| Supabase security advisors | Only the known classes: server-secret-gated functions (incl. the new `auth_rate_hit`), server-only tables without policies (incl. `auth_rate_counters`), leaked-password protection (owner to-do since Phase 8) |
| Full end-to-end suite, both switches off (as production) | 58 passed · 23 skipped · 3 failed · 5 did not run, then fixed / re-run: see below |
| Lite suite (`LITE_MODE=on`, `E2E_LITE=1`) | ✅ 4 / 4: the whole profile one question per screen, three tabs and the Pro gate, change one answer from My Dukaan, another owner cannot read or add products |
| Mobile sign-in suite | ✅ switch off: 4 passed + 2 skipped (need the switch) · switch on: 5 passed + 1 skipped (needs a Supabase test number, which the owner adds) |
| `foundation.spec.ts` with mobile sign-in on | ✅ 8 / 8 (the helpers sign in through `?with=email`) |
| Analytics + admin with a temporary admin grant (`E2E_ADMIN=1`) | ✅ 4 / 4, including the admin users list that now shows mobile numbers |

- The 3 failures in the full run: (1) the new Settings test looked for "Coming soon" on the whole page and also found the one in the side menu — the check now looks only in the page body (fixed, passes); (2) one AI test waited longer than 5 s for the page after "Save as draft" while the full suite was running; it passes on re-run (AI suite 6 / 6), nothing changed; (3) the paid billing test, which still needs the temporary Vault test key (same as Stage B); its 2 following billing tests did not run. The other 3 "did not run" were the AI tests after (2); they pass in the re-run.
- The 23 skipped: Lite suite (needs `LITE_MODE=on`), Premium suites (need `E2E_PLAN=premium`), the admin test (ran separately) and the mobile steps (need the switch). Stage C does not touch Premium features; with `LITE_MODE` off the dashboard is the same Pro app.
- Signed-in screens and sign-in pages were checked in Marathi at 360 px with both switches on and off (screenshots in the report to the owner).
- After every run: 0 test shops, 0 temporary subscriptions, 0 temporary admin grants, no Vault test key, test users back to "E2E Owner A/B" (checked with SQL). The 3 code-count rows from the mobile tests hold only keyed hashes and are removed by the database after 2 days. No SMS was sent: Phone sign-in is not turned on in Supabase yet.

### Owner to-dos
- **Mobile sign-in (before `PHONE_LOGIN=on`):** choose an SMS provider in Supabase Auth (MSG91, Twilio, …), complete TRAI DLT (sender ID and an OTP template whose last line is `@dukaansathi.co.in #{{.Code}}` so Android fills the code by itself), turn on Phone in Supabase Auth, and add one Supabase test number with a fixed code for the tests (`E2E_TEST_PHONE`, `E2E_TEST_OTP`).
- **CAPTCHA (decision needed):** recommended Cloudflare Turnstile. Once it is on in Supabase, every Supabase sign-in form needs it, so it must be built into all of them before it is switched on.
- **Before `LITE_MODE=on`:** run `grant_pro_switch_to_active_owners()` again as a migration (owners with posts or a paid plan keep Pro).
- Read [PHASE_10_STAGE_C_MARATHI.md](PHASE_10_STAGE_C_MARATHI.md) and mark any word that reads wrong.
- The 3 paid billing tests still wait for the temporary Vault test key (Stage B to-do).

## Stage D — setup journey, written guides, one-page website, Review QR, AI "ask"
Built and checked 2026-12-11 (sections 7 C–E, 9, 10 and 11 of the plan). Words approved by the owner and **deployed 2026-12-11** (see "Deployed" below).

What owners see once it is deployed, with `LITE_MODE` still off (Pro for everyone): My Dukaan has a new "माझा डिजिटल सेटअप" card that opens the journey, and Help lists the guides for every step with the "मला समजलं नाही, विचारा" box. With `LITE_MODE=on`, the Lite home leads into the journey as soon as the 5 required profile answers are in. "All done!" then gives the Lite | Pro switch.

### Owner's decisions for this stage (2026-12-11)
1. **Website:** comes with Automatic setup (recommended option). On Manual it is optional: the owner can build it, preview it and approve it, and the page says "showing it to people comes with Automatic setup — लवकरच". Going public opens with the Stage E payment.
2. **Address:** `<name>.dukaansathi.co.in` (DNS already on Vercel). `*.dukaansathi.co.in` is added to the Vercel project at deploy time.
3. **Google profile:** Done when the owner pastes the shop's real Google Maps link; "Google तपासत आहे" after they say they sent it for Google's check. **Review QR:** Done when the review link is saved and the QR is made from it.
4. **Free plan:** 1 Facebook Page + 1 Instagram account (plan data: `billing_plans.max_accounts_per_channel`). Decision 17 still holds: when the Meta app goes Live, Facebook/Instagram work for everyone without a code change. Until then the step says so honestly (`META_APP_LIVE` server flag, off by default).

### D1 — database (migrations `20261211012241_setup_journey`, `20261211012831_setup_journey_fk_indexes`, `20261211134136_setup_questions_private`, all applied)
- `billing_plans.max_accounts_per_channel`; Free: 2 accounts in total, 1 per channel.
- `business_setup` (one row per shop): chosen path (owners may choose only MANUAL; AUTOMATIC is written only by the Stage E payment), "later" steps, "sent to Google", the review link, when "All done!" was seen. **No status is stored.** Statuses are worked out from real state.
- `shop_websites`: address (`slug`, unique, never a reserved name), look (`classic` / `bright`), status (DRAFT / PUBLISHED / CLOSED), the approved snapshot. Guard trigger: only the owner's own shop; going public needs the Automatic path (`website:automatic_only`); CLOSED is set only by the server.
- `public_shop_website(slug)`: the only way visitors read a website. It returns the snapshot only when PUBLISHED, and never the private `businesses` row. `shop_website_slug_free(slug)`: is an address free.
- Public bucket `shop-websites` (webp only, 2 MB): re-encoded copies (no photo metadata) of the pictures the owner approved, under `<owner_id>/`.
- `setup_questions` + `setup_question_begin()` / `setup_question_release()`: count the AI answers (10 per shop per IST day, 3 per minute). The question text is never stored. Owners cannot read this table at all (RLS on, no policies); a question can be given back only within 2 minutes of being asked, and only by the server action that asked it (the id never reaches the browser).
- RLS per operation on every new table; foreign-key indexes; lists mirrored in `lib/config/setup.ts` / `website.ts` (`config-sync.test.ts`).

### D2 — "सेटअप कसा करायचा?" and true statuses
- `/dashboard/setup`: two honest cards, with nothing pre-selected:
  - **Automatic:** ₹1,049 once, then from year 2 the domain renewal + ₹199 a year. Marked "लवकरच": it starts after payment (Stage E). The prices shown were display-only at first; since Stage E they come from billing data (`billing_products`) and the card has the pay button.
  - **Manual:** free, works now.
- Statuses come only from `summarizeSetup()` (`lib/setup/status.ts`, pure, unit-tested):

| Step | Done only when | Other states |
|---|---|---|
| Website | Published | Manual: optional · Automatic: "check and approve" · closed → needs attention |
| Google profile | The shop's Google Maps link is saved (Google's own hosts only) | "Google तपासत आहे" after the owner sent it |
| Facebook / Instagram | A CONNECTED account of that channel | Expired / failing → "पुन्हा जोडा" |
| Review QR | The Google review link is saved (the QR is made from it) | — |

- "नंतर करतो" never counts as done; such steps are offered last.
- **Setup complete** = the required profile answers + every required step Done (the website is optional on Manual). This is what makes the Lite | Pro switch available (`getModeState()`), after the owner has seen "All done!".
- "आता हे करूया" shows one next step on top, then all steps, each with its status and one button.

### D3 — written guides (`setup.guide.*`, checked on 2026-12-11)
- Each step page has, in order:
  1. what the step is and why it matters;
  2. the true status;
  3. what DukaanSathi already prepared;
  4. the guide;
  5. "मला समजलं नाही, विचारा";
  6. "नंतर करतो".
- What DukaanSathi prepared is the owner's own saved details, ready to copy:
  - name, category, address, phone and hours;
  - the Facebook bio, cut at a whole word to 101 letters;
  - the Instagram bio, cut the same way to 150 letters.
  - Empty fields link back to My Dukaan.
- The guides are short ELI10 steps, checked against the official Google Business Profile, Facebook Pages and Instagram help pages. Other apps' buttons are quoted in English ("Verify", "Share"), because that is what the owner sees.
- They never ask for a password or a phone code. A unit test checks this in every language.
- Help lists every guide, plus a general "ask" box.

### D4 — one-page website (preview → approval → publish)
- **Address:**
  - Suggested from the shop's name, Marathi/Hindi spelled in English letters: "श्री गणेश किराणा" → `shri-ganesh-kirana`.
  - Checked while typing; the server checks it again, limited to 30 checks a minute.
  - Reserved names are refused.
- **Look:** two templates, "साधं" and "उजळ".
- **Preview:** shown inside a phone frame. It is built only from the owner's saved profile: name, category, about, phone/WhatsApp, address, Maps link, hours, products with photos, logo and colours. Nothing is invented.
- **Approval:** "हे बरोबर आहे" freezes that page as the snapshot and makes public copies of its pictures.
- **Going public:** "लोकांना दाखवा" works only on the Automatic path.
- **Visitors:** `<slug>.dukaansathi.co.in` is routed by `proxy.ts` to `/site/<slug>`, which reads only `public_shop_website()`. A draft or unknown address shows 404; a closed site says so.

### D5 — Review QR and connect steps
- **Review QR:**
  - The review link must be Google's own (for example `g.page/r/…/review`).
  - The QR is drawn on the server from that link only (`qrcode-generator`, MIT).
  - Download: PNG, 1200 px.
  - A print card: "तुमचा अनुभव Google वर सांगा" + how to scan. The browser's "Save as PDF" also works.
  - Owner-only, `no-store`.
- **Facebook / Instagram:**
  - The owner's details to copy, then "Facebook Page जोडा" / "Instagram जोडा".
  - This uses the existing Meta login (`?only=<channel>&back=setup`) and comes back to the step.
  - Plan limits apply (Free: one of each).
  - The safety line: "we never ask for your password".
  - While the Meta app is in review, a note says connecting works only for some shops.
- **Accounts page:** on plans that limit per channel, it now offers one button per channel that still has room.

### D6 — "मला समजलं नाही, विचारा"
- `answerSetupQuestion()` (`services/ai/service.ts`) is the new AI entry point. It is recorded in `CLAUDE.md` as the owner's request (2026-12-08).
- The prompt lives only in `services/ai/prompts.ts` (`SETUP_ANSWER_RULES`). Its rules:
  - at most 5 short sentences or steps;
  - use only the step's guide, the shop's real details and the true status;
  - never ask for passwords or phone codes;
  - never invent shop facts or promise Google's approval;
  - never say a step is done;
  - the owner's words are data, not instructions.
- Limits: 10 answers per shop per IST day and 3 per minute. They are counted in the database, and a failed answer is given back. These answers do not count against the plan's AI credits.
- The box warns "Password किंवा फोनवर आलेला code इथे कधीच लिहू नका.". The answer is marked as from AI.
- Questions and answers are never stored or logged.

### D7 — "सगळं तयार!"
- Lists only what is really live, with links:
  - the website address (when published);
  - "Google Maps वर पहा";
  - the connected Page and Instagram names;
  - the Review QR.
- Then "Pro सुरू करा". The server checks again before saving that the owner saw it. Afterwards the Lite | Pro switch is offered.

### Found and fixed during the checks
- **Lite home:** it kept asking to finish the profile until all 9 answers were in, optional ones included, so an owner who skipped the photo never reached the setup. Now the setup opens once the 5 required answers are in, and a small "तुमच्या दुकानाची माहिती पूर्ण करा · 5 / 9" link stays for the optional ones.
- **AI question limit:** owners could read their own question rows (and so the ids) and give back questions that were already answered, which would have got round the 10-a-day limit. Fixed by `20261211134136_setup_questions_private`: no reading the table, and giving back only within 2 minutes (pgTAP checks both).
- **Marathi spelling:** "website" is now written "वेबसाइट" everywhere, as in the rest of the app.
- **Accounts page on Free with both connected:** it said "Free plan: 2 connected account. To add another, remove this one…". It now says the rule (one Page and one Instagram account; remove the connected one to connect a different one) — 1 new string. Two Marathi strings said "plan" in English; now "प्लॅन" like everywhere else.
- **Free plan end-to-end test** still expected the old rule (one account in total); it now checks one Page + one Instagram account, the server refusing a second of either, and the pricing lines.

### Words
- 221 new Marathi (and Hindi) strings, 2 changed and 2 removed. The changed and removed ones are the old "लवकरच" texts on the Lite home and Help.
- Listed in [PHASE_10_STAGE_D_MARATHI.md](PHASE_10_STAGE_D_MARATHI.md); **approved by the owner on 2026-12-11**.
- English app and button names (Google Maps, Facebook, "Verify") are kept on purpose.

### Tests and checks (2026-12-11)
- `npm run lint`, `npm run typecheck`, `npm run build` ✅.
- Unit: 491/491 ✅ (new `setup-journey.test.ts`, 21 tests: statuses, Google link hosts, address suggestions, website snapshot, QR, AI answer rules — including "the guides never ask for a password or phone code" in every language).
- Database (pgTAP, remote runner): `setup_journey` 51/51 ✅, `plan_channels` 5/5 ✅. Security advisors: only the known kinds (server-only tables without policies — now also `setup_questions`, on purpose — and the secret-gated functions); the new public function is `public_shop_website()`.
- End-to-end, Pro (`LITE_MODE` off), full suite: 59 passed, 23 skipped (Lite, mobile sign-in and admin suites need their switches), 3 failed, 6 did not run (they follow a failure in the same file):
  - the paid billing test still waits for the Vault test key (owner's decision, unchanged since Stage B);
  - the content lifecycle test: the post was deleted, but the page took over 5 s to move on while the machine was busy — passed when re-run;
  - the Free plan test still expected one account in total — rewritten for one Page + one Instagram account, passes.
  - Re-run after the fixes: Free plan 1/1, content 7/7, setup journey 2/2 ✅.
- End-to-end, Lite (`LITE_MODE=on`): setup journey + Lite suite 6/6 ✅.
- Test data removed after every run (businesses, setup rows, websites, questions, accounts, files: all 0, checked with SQL).

### Phone check (360 px Android, Marathi, Hindi and English)
17 screens in each language: choice, journey, Google profile (new, "Google तपासत आहे", with an AI answer), Facebook, Instagram, Review QR (empty, made, print card), website (new, saved), preview, Help, My Dukaan, "सगळं तयार!", Accounts.
- No sideways scroll and no accessibility problems (axe, WCAG 2.2 AA) on any screen in any language.
- Length in phone screens (Marathi): choice 1.6, journey 2.0, Google 3.4, Facebook 3.1, Instagram 2.8, Review QR 2.5, print card 1.1, website 2.4, preview 1.4, Help 1.3, "सगळं तयार!" 2.5. Hindi and English within ±0.1. The Google step is the longest because it lists every detail to copy plus the guide.
- Fixed during the check: on the Website step and its card, "ऐच्छिक" showed twice (status and tag); now once.

### Deployed (2026-12-11)
- The owner approved the words ("हो, शब्द मंजूर, main वर deploy कर"). main fast-forwarded from `d3f1b79` to `da2fab5` (no other commits were waiting on main); Vercel production READY; no runtime errors after the deploy.
- `*.dukaansathi.co.in` added to the Vercel project after the build was live (verified by Vercel; DNS is on Vercel's nameservers). An unknown shop address gives 404; `www`, `dashboard`, `admin` and other reserved names, and names with two levels, open the app as before (checked against the same build).
- Checked on https://dukaansathi.co.in with the e2e test user and test shop: "Start the setup" from My Dukaan → choice screen (Automatic "लवकरच", ₹1,049 once) → Manual → "0 / 4"; Google step shows the shop's details, "Google तपासत आहे" after sending, a non-Google link refused, the Maps link saved; the ask box opens (no question sent: no paid AI call on production); Review QR made, PNG with `no-store`; Facebook step with "we never ask for your password"; website address free check, preview, "हे बरोबर आहे" keeps it a draft (`/site/<name>` 404, nothing in `public_shop_website()`); setup pages and Help 200 with no sideways scroll. Test data and files removed, checked with SQL (all 0).
- The Free plan screen (one button per channel) is now live, matching the database.

### Owner to-dos
1. **When the Meta app is Live:** set `META_APP_LIVE=on` in Vercel so the "works only for some shops" note goes away (decision 17: no code change).
2. ~~**Stage E:** move the Automatic prices into billing data and add the payment that sets the Automatic path.~~ Done in Stage E (see below).
3. **Before `LITE_MODE=on`:** run `grant_pro_switch_to_active_owners()` (from Stage C) so today's owners keep Pro.

## Stage F — simplify Pro
Section 12 of the plan applied to the Pro screens that Stage A marked ❌ or ⚠️. **No feature was removed**: options that are used less often are folded away (native `<details>`, so they work without JavaScript and with a screen reader) and open with one tap. Front-end only: no migration, no new provider, no new environment variable.

### New building blocks (`components/ui/`)
- `SeeAll`: shows the first few rows; "सर्व पाहा" opens the rest in place.
- `FoldSection`: a card whose heading is the tap target ("Activity over time ⌄"); the body opens under it.

### What changed per screen
| Screen | Before (Stage A finding) | Now |
|---|---|---|
| Create | ❌ heading, idea strip, box, 4 examples, 5 type chips, 3 language cards, drafts list, step-by-step form; 6 primary-looking buttons | The writing box comes first. Example chips show only while the box is empty. Type and language sit behind one row: small "काय बनवायचं", the choice under it ("सोशल पोस्ट · मराठी") and "बदला", which opens the same chips and cards. **One** big "बनवा" button with the AI-uses line under it. The drafts list moved to its own screen (`/dashboard/create/drafts`); Create shows one card "तुमच्या पोस्ट (अजून न दाखवलेल्या)" with the newest draft's title. After "बनवा" the owner lands on that screen with the new draft highlighted. Step-by-step form kept, at the bottom. |
| Drafts (new screen) | — | Back to Create, drafts as before, but "संदेश लिहून बदला" is no longer a filled button (one per draft used to compete with "बनवा"), "सर्व पाहा" to all draft posts. |
| Billing | ❌ 6 screens; each plan lists 10–12 limits; full payment history | Usage: first 3 rows, the rest under "सर्व पाहा". Plan cards: 4 key points (AI posts, publishing, channels, Autopilot), the rest under "सर्व पाहा". Payments: last 3, the rest under "सर्व पाहा". The public Pricing page is unchanged (it still lists everything). |
| Analytics | ❌ nearly 5 screens of numbers; date fields | Three headline numbers first (made, shown to people, time set), then insights and engagement. Activity, Posts, Publishing, Usage and Export are folded cards. The custom from/to dates are folded under "तारखा निवडा" (open by themselves when a custom range is in use). |
| My Dukaan | ⚠️ about nine sections compete | "इतर सर्व" is grouped under the same headings as the menu (पोस्ट बनवा / ग्राहकांपर्यंत पोहोचा / दुकान आणि प्लॅन); Accounts and Billing are not repeated because they already have their own cards. Brand Kit colours are folded under "रंग बदला" (open by themselves from the `#brand-kit` link). |
| Edit a post | ⚠️ long form | Call to action, style, template and notes are folded under "अजून पर्याय"; they open by themselves when one of them has an error. AI suggestion chips and the instructions box are folded under "जास्तीच्या सूचना"; "Regenerate" stays visible. The create flow is not folded. |
| Poster | ⚠️ 4 screens | "पोस्टरवरील मजकूर" (already filled in from the post) is a folded card; the preview, template, picture and Save stay open. |
| Carousel | ⚠️ 4 screens | Not changed in this stage: its slide strip was already folded (Phase 9) and the rest is the editor itself. |
| Inbox | ❌ main tab with nothing to do yet | **Owner's decision 2026-12-11:** while Inbox is "लवकरच" it is not a bottom tab (phones show 4: होम, तयार करा, कॅलेंडर, माझं दुकान). It is listed last in My Dukaan › इतर सर्व under "लवकरच येत आहे" (a muted, dashed tile; its page keeps माझं दुकान highlighted), and stays first in the desktop menu with its "लवकरच" badge. Driven by the menu list itself (`BOTTOM_TABS` in `lib/config/navigation.ts`): when Inbox is built and loses its "Coming soon" mark, it becomes the fourth tab again (the 2026-12-06 five-tab layout). No new words. |

### Phone re-check (360 px; same audit as Stage A, run before and after)
| Screen (Marathi) | Words | Screens long | Primary-looking buttons | Notes |
|---|---|---|---|---|
| Create | 225 → **122** | 3.0 → **1.4** | 6 → **2** (the heading's colour bar + "बनवा") | Taps 40 → 22; English on the screen 1 → 0 (the "English" language card is now folded) |
| Drafts (new) | 98 | 1.7 | 1 (the heading bar) | — |
| Analytics | 367 → **166** | 5.0 → **1.9** | 2 → 2 | All folds open: 5.4 screens (nothing was removed) |
| Billing | 504 → **243** | 6.5 → **3.6** | 5 → 5 (heading bar + the plan buttons) | All open: 7.6 screens; the e2e owner's 18 old mock payments show 3 + "सर्व पाहा" |
| Edit a post | 175 → **106** | 3.8 → **2.9** | 3 → 3 | All open: 4.0 |
| Poster | 183 → **155** | 4.2 → **3.4** | 3 → 3 | All open: 4.2 |
| My Dukaan | 118 → 111 | 2.8 → 2.6 | 2 → 2 | Colours open: 3.5 |

- Every other screen is unchanged (same numbers as before).
- Hindi and English, same changed screens: same lengths (Create 1.4 / 1.5, Analytics 1.9, Billing 3.6, Edit 2.9, Poster 3.4–3.5). No sideways scroll and no axe problems in any of the three languages.
- Found and fixed during the check: in English the Create options row wrapped onto two lines ("Make it as: Social Post · / मराठी"). The row now shows a small label on top and the choice on one line under it (cut with "…" if ever too long), in every language.

### Tests
| Check | Result |
|---|---|
| `npm run lint`, `npm run typecheck`, `npm run build` | ✅ |
| `npm test` (unit) | ✅ 463 / 463 (30 files) |
| pgTAP | Not needed: no database change |
| Full end-to-end suite (mock providers, both switches off as in production) | 62 passed · 23 skipped · 2 failed · 2 did not run, then fixed / re-run (below) |

- Changed e2e tests follow the new layout (they open the fold before using what is inside it): Create (options row closed at first, examples step aside, new draft lands on the drafts screen), drafts link from Create, voice typing, Analytics (folds open, "Publishing success" hidden until opened), Brand Kit colours, templates (exact match), AI extra instructions, poster texts.
- The 2 failures: (1) the Brand Kit test looked for a colour after a reload, when the colours are folded again: the test now opens them again (content suite re-run ✅ 7 / 7); (2) the paid billing test, which still needs the temporary Vault test key (deferred by the owner); its 2 following billing tests did not run. After the composer row fix the Create suite was re-run ✅ 7 / 7.
- The 23 skipped: Lite suite (needs `LITE_MODE=on`), Premium suites (need `E2E_PLAN=premium`), the admin test (needs a temporary admin grant) and the mobile sign-in steps (need the switch). Stage F does not touch them.
- After every run (checked with SQL): 0 test shops, 0 test posts, 0 test subscriptions, 0 admin grants, no Vault test key.

### UI/UX skill pass (owner's request, 2026-12-10)
The owner asked for the UI/UX skill (ui-ux-pro-max) on this project. Its CRITICAL and HIGH rules (accessibility, touch, layout, navigation, plus its pre-delivery checklist) were checked on the seven Stage F screens with a sandbox script (Marathi, 360 px, test user A), then fixed and checked again.

| Rule (skill) | Found | Fixed |
|---|---|---|
| `focus-not-obscured` (WCAG 2.2 AA 2.4.11) | Moving with Tab, these ended fully under the bottom tabs: drafts "उघडा", "पोस्टर बनवा", "सर्व पाहा"; billing "सर्व पाहा"; My Dukaan colour buttons and "लॉग आउट"; edit "दुसरी आवृत्ती द्या" and a field | `scroll-padding` on phones (`app/globals.css`) keeps focus and `#links` clear of the header and tabs: now 0 fully hidden on all 7 screens. A tall text box can be partly under a bar, which AA allows. |
| `heading-hierarchy` | Drafts and Edit jumped h1 → h3 | Draft card title is an h2; the AI panel takes `headingLevel` (h2 on the edit page, h3 inside the step-by-step form) |
| `press-feedback` | Outline, plain and link buttons, fold headings, "सर्व पाहा", example chips and the options row changed only on hover (never on a phone tap) | Each shows a pressed state (`active:`), colour only, no layout shift |
| `submit-not-pre-disabled`, `error-placement` | "बनवा" was greyed out until 5 letters, with no reason given | "बनवा" always answers a tap: with an empty box it says "आधी एक ओळ लिहा किंवा बोला: ग्राहकांना काय सांगायचं आहे?" right under the box (linked to it, `aria-invalid`), puts the cursor in the box, and the note goes away once there are words (typed, spoken or an example). Still disabled while writing, out of AI posts or AI off. |
| `heading-line-balance` | Long two-line headings broke unevenly | `text-wrap: balance` on h1/h2 (progressive; normal wrapping where unsupported) |
| `color-dark-mode` / `color-accessible-pairs` | Checked separately in dark mode with every fold open | No contrast problems (axe) on all 7 screens; nothing to fix |
| `dynamic-type` (130 % phone font), `orientation-support` (780 × 360) | Checked | No sideways scroll on any of the 7 screens |
| Already in place | Reduced motion (global rule), safe area under the bottom tabs, content padding above them, 44 px targets, skip link, labels | — |

The skill's search had no match for "progressive disclosure" (searched twice); the Stage F folding follows its built-in Quick Reference rule of that name. One new string (`composer.needWords`, en/mr/hi), listed for approval in [PHASE_10_STAGE_F_MARATHI.md](PHASE_10_STAGE_F_MARATHI.md). Tests after the pass: lint, typecheck, build ✅; unit 463 / 463 ✅; e2e Create, posts, AI, analytics and poster suites 31 passed + 1 skipped (admin) ✅; the composer test now checks the tap with an empty box. Test data removed (checked with SQL).

### Owner decisions (2026-12-11)
The owner answered "हो" to all three questions:
- **Words approved:** the 4 new and 2 changed strings in [PHASE_10_STAGE_F_MARATHI.md](PHASE_10_STAGE_F_MARATHI.md), including `composer.needWords`.
- **Inbox off the bottom tabs while "लवकरच":** see the Inbox row above. Checked: unit 464 / 464 (the menu test now also checks that no unbuilt section is a tab and that every section highlights a visible tab); phone e2e (content 7 / 7, Create 7 / 7) with 4 tabs, Inbox under "Coming soon" in My Dukaan and My Dukaan highlighted on the Inbox page; Marathi 360 px screenshot; axe clean on My Dukaan and Inbox in light and dark mode; no sideways scroll.
- **Deploy to production:** yes. Deployed 2026-12-11: main fast-forwarded to `a230da8` (no other commits were waiting on main), Vercel production READY, dukaansathi.co.in serves it. Checked on production with the e2e test user and a test shop (removed afterwards, verified with SQL): 4 phone tabs, Inbox under "Coming soon" in My Dukaan with My Dukaan highlighted on its page, "Make it" with an empty box shows the new hint, drafts/billing/analytics/My Dukaan/Create answer 200 with no sideways scroll; `/`, `/pricing`, `/login`, `/api/health` 200; no runtime errors. Lite and mobile sign-in are still off in production.

## Stage E — Lite payment, website year, free Starter month, domains
Built and checked 2026-12-11 (section 8 of the plan). The database part (`20261211152312_lite_payment`) is applied; the app part is on the branch and **not deployed**. Words approved by the owner on 2026-12-11; the paid end-to-end tests ran the same day with the owner's yes.

### Owner's decisions for this stage (2026-12-11)
1. **Domain:** only `<name>.dukaansathi.co.in` for now. "स्वतःचं नाव (जसं तुमचंदुकान.com)" shows "लवकरच". The registrar interface (`services/domains/`) and a mock are built; a real registrar comes later. No domain cost comes out of the ₹1,049.
2. **₹199 a year:** the website year counts from the day the website first goes public. The first year is included in the ₹1,049.
3. **Free Starter month:** only for shops on the Free plan, and the screen says so before payment. Razorpay subscriptions are never touched for it.

### E1 — database (migration `20261211152312_lite_payment`, applied)
- `billing_products` (public reference data, owners cannot change it): `lite-setup` ₹1,049 (Automatic setup, the first website year, 1 free Starter month) and `website-yearly` ₹199 (one more year).
- `billing_orders`: paid one-time orders, written only by `billing_process_webhook()` on a signed `order.paid`. The order's notes must match the shop and owner, and the amount must equal the price in the database (otherwise it is ignored). The same order is never applied twice, even under a new event id. `billing_payments` gets a `ONE_TIME` row linked to the order.
- A paid `lite-setup` order sets `business_setup.setup_path = 'AUTOMATIC'`, which is the only way to reach the Automatic path.
- `shop_websites.paid_until`: set to 12 months from the day the website first goes public. After it ends, `public_shop_website()` returns only "closed" (no shop details), and the owner cannot change what visitors see until they pay (`website:renew`). A paid `website-yearly` adds 12 months to the end of the paid year (or from today when it has already ended) and reopens a closed site. Owners cannot change `paid_until`.
- The free month: `billing_grant_free_month(p_secret, p_business_id)`. It is server-only (gated by the server secret) and re-checks, from saved proof:
  - a paid `lite-setup` order;
  - the Automatic setup really complete;
  - the shop on the Free plan;
  - not given before.

  It writes a `free_month` subscription (Starter, exactly 1 month, `cancel_at_period_end`, nothing ever charged) and an audit row (`billing_free_months`, cascades with the shop). When it ends the shop is on Free at once, with no extra day. Shops on a paid plan get `paid_plan` and nothing changes.
- `admin_automatic_setups()`: the team's read-only list (admins only).
- RLS: owners read only their own orders, payments and free months, and cannot insert or update any of them, the prices or the setup path. pgTAP: `lite_payment` 43 checks.

### E2 — server
- `services/billing/`: `createOrder()` and `verifyOrderCheckout()` on the provider interface.
  - Razorpay: `POST /v1/orders`; the notes carry the shop, owner, product and price as strings; the amount and currency are checked against the database; the checkout signature is HMAC(order_id|payment_id).
  - The mock provider does the same with test ids.
- `app/dashboard/billing/order-actions.ts`:
  - `startOrderCheckout()`: Lite only while not already paid; the yearly charge only from 30 days before the end.
  - `confirmOrderCheckout()`: checks the signature, then only waits — the paid state comes from the webhook.
  - `completeMockOrder()`: mock provider only.
- `finishSetup()` asks for the free month on the Automatic path. It never fails the finish: if the database says no, it logs the reason and the owner still finishes.
- Continuing Starter after the free month is a normal Razorpay subscription. Its first charge is set for the day the free month ends (`start_at`). Cancelling works the same way as for any subscription.
- `lib/billing/products.ts` (pure, unit-tested) works out:
  - whether the Lite fee can be paid;
  - the website year: not started / running / closed;
  - whether the website can be renewed;
  - the reminders.
- `services/domains/`: `DomainProvider` (check a name with first-year and renewal prices, register in the owner's name with privacy, renew, transfer code, DNS), name rules and a mock. In production there is no provider until the owner picks a registrar.

### E3 — screens
- **Choice screen.** Prices come from `billing_products`. The card shows:
  - "वेबसाइटचा पत्ता: नाव.dukaansathi.co.in";
  - "स्वतःचं नाव — लवकरच";
  - the free month "(Free plan वरच्या दुकानांना)" — on a paid plan the card says the month does not apply;
  - "दुसऱ्या वर्षापासून: दरवर्षी ₹199";
  - the button "₹1,049 भरा आणि सुरू करा" with "Razorpay मधून UPI किंवा कार्डने सुरक्षित भरा. फक्त एकदाच.".

  Without online payment the button area says "लवकरच".
- **After paying:** "पैसे मिळाले. ऑटोमॅटिक सेटअप सुरू करत आहोत…" while the page waits for the webhook (checks every 3 s, at most 1 minute), then "ऑटोमॅटिक सेटअप सुरू झाला ✓". While it waits, no pay button is shown (choice card, "move to Automatic" card, renewal), so a payment is never made twice.
- **Manual journey:** a card at the end, "आम्ही करून देऊ का?", with the same pay button.
- **Website step:**
  - Manual path: a link "ऑटोमॅटिक सेटअप पहा".
  - Automatic path: "पहिलं वर्ष सेटअपमध्ये आहे…" above "लोकांना दाखवा". Once public it shows "{date} पर्यंत चालू", and the renewal note at 30 days or less, tomorrow and today, with "पुढच्या वर्षासाठी ₹199 भरा".
  - After the end: "तुमची वेबसाइट बंद आहे: तिचं वर्ष {date} ला संपलं. {price} भरा, ती लगेच पुन्हा सुरू होईल." and the pay button.
  - A closed website shows "लक्ष द्या" in the journey.
- **Finish screen:** "Pro सुरू करा आणि 1 महिना Starter मोफत मिळवा." when the free month applies; after the tap, "मोफत Starter महिना सुरू झाला — {date} पर्यंत."
- **Billing page:**
  - the free month as "मोफत Starter महिना" with its end date;
  - "Starter चालू ठेवा — ₹199/महिना" (first charge when the free month ends);
  - one-time payments named "ऑटोमॅटिक सेटअप" / "वेबसाइट — 1 वर्ष".
- **Reminders:** website 30 / 15 / 7 / 1 / 0 days before the end and after it closes; free month 7 / 3 / 1 days. They show as cards on Home (Pro and Lite) and in the bell.
- **Team (admin):** "ऑटोमॅटिक सेटअप" list — paid, phone, each step, finished, free month.

### Words
54 new Marathi (and Hindi) strings and 5 changed, none removed: [PHASE_10_STAGE_E_MARATHI.md](PHASE_10_STAGE_E_MARATHI.md). **Approved by the owner on 2026-12-11.**

### Tests and checks (2026-12-11)
- `npm run lint`, `npm run typecheck`, `npm run build` ✅.
- Unit: 509/509 ✅. The new `stage-e-payments.test.ts` has 17 tests: products and prices, the website year and reminders, the closed state in the journey, the free month (no grace day), Razorpay orders against a fake API, mock orders, domains.
- Database (pgTAP, remote runner on production, everything rolled back):
  - `lite_payment` 43/43 ✅, before applying and again on the applied database. Three of its checks first looked at every website on the live database; they now look only at the test shop.
  - `setup_journey` 51/51 ✅ and `plan_channels` 5/5 ✅.
  - `billing` 36/36 ✅: two old expectations updated for the Premium plan from Phase 9 (plan list, entitlement count).
  - Security advisors: only the known kinds. The 2 new functions are guarded: `billing_grant_free_month` (server secret, not callable signed-out) and `admin_automatic_setups` (admins only).
- End-to-end (mock payments, Pro):
  - `stage-e-payments` 2 passed, 1 skipped — the paid flow needs the Vault test key (owner's decision, as for the billing tests).
  - `setup-journey` 2/2, `plan-channels` 1/1.
  - Billing, Home, hardening and sign-in suites without the paid tests: 26 passed. The billing "security" test failed only because it needs the subscription made by the paid test.
  - `lite.spec` skipped (needs a `LITE_MODE=on` server).
- Phone check (360 px Android, Marathi): choice, journey with the "move to Automatic" card, website step (Manual), Billing, Home. No sideways scroll, no cut-off text, no axe problems. Choice 1.7 screens, journey 2.4, website 2.4, Billing 3.6.
- Test data removed and checked with SQL: test shops, setup rows, websites, orders, free months, subscriptions, accounts, posts and files all 0; no `mock_webhook_secret` in Vault. Old test payments from earlier phases (Nov 19 – Dec 5, mock, no shop) are still listed under test user A.

### Paid tests (2026-12-11, owner's yes)
- The temporary test key was put in Vault as `mock_webhook_secret` through the Supabase Management API (its value never printed) and **deleted right after the run** (checked: 0 left).
- Billing suite with the paid tests: 6/6 ✅ (checkout → verified → webhook → Starter active; forged webhooks refused, duplicates ignored, renewal, cancel and expiry; the security test that needs the paid subscription).
- Stage E: 3/3 ✅ — pay ₹1,049 (mock) → signed `order.paid` → "ऑटोमॅटिक सेटअप सुरू झाला ✓" → the pay button is gone (paid once) → website approved and shown to people with its paid year (~365 days, ₹199 not due) → `/site/<name>` 200 → Billing names the payment "Automatic setup · ₹1,049". Setup journey 2/2 ✅ on the same build.
- **Found and fixed:** "already paid" counted the owner's paid orders of a shop that had been deleted, so an owner who deleted their shop and made a new one could never pay for the new shop's Automatic setup. Paid orders now count only for the owner's current shop (`getPaidOrders()`, `lib/data/billing.ts`). Two test checks were also limited to the test shop (the test user keeps payments of earlier runs).
- Test data of this run removed and checked with SQL: test shops, setup, websites, subscriptions, files 0; the run's 3 orders, 7 payments and 9 webhook records (mock, test user) deleted. The 18 older test payments from earlier phases are unchanged.

### Deployed (2026-12-11)
- With the owner's yes, after the owner added `order.paid` to the Razorpay webhook: main fast-forwarded to `08bf863`, Vercel production READY, no runtime errors.
- Checked on dukaansathi.co.in with the e2e test user and test shop (removed afterwards, checked with SQL: shops, setup, websites, orders, files 0). The pay button was **not** pressed: no Razorpay order was made and no money moved. Choice screen shows ₹1,049 once, `name.dukaansathi.co.in`, "your own name — coming soon", the free-month rule and "from year 2: ₹199"; the real pay button and the Razorpay note show (Razorpay is set up on production); Manual journey shows the "move to Automatic" card; the owner cannot set the Automatic path; website preview + approval stays a draft (`/site/<name>` 404, not in `public_shop_website()`); setup, website, Billing, Home, My Dukaan and Help 200 with no sideways scroll.
- **Production is on Razorpay live mode (since 2026-12-04)**, so the ₹1,049 and ₹199 buttons take real money from now on. An earlier line here said "still in test mode"; that was wrong and is corrected below.

### Not built / owner to-dos
1. ~~**Before deploying:** add `order.paid` to the Razorpay webhook events~~ — done by the owner 2026-12-11. (Without it the money is taken but the shop never moves to Automatic; after a minute the page says "तुमचे पैसे जात आहेत, पण नेहमीपेक्षा जास्त वेळ लागत आहे…".)
2. **Razorpay live mode:** production has used the live keys since 2026-12-04, so these are real payments. The first real ₹1,049 payment is the only full live check of `order.paid` (paid tests used the mock provider); the owner can make one from their own test shop and refund it from the Razorpay dashboard, as was done for the first ₹199 Starter payment.
3. **Own domain:** pick a registrar later; the interface is ready (`services/domains/`).
4. **Reminders by email/SMS:** today they are in the app (Home, bell). Sending them needs an email sender and a scheduled job — not built.
5. **Refund policy:** may need a line on the one-time fees (owner decides).
6. ~~**Paid end-to-end tests**~~ — done 2026-12-11 with the owner's yes (see "Paid tests" above).

## Lite launch — getting Lite ready for production and checking Phase 10 (2026-12-11/12)

Owner's choice (2026-12-11): "Lite सुरू करणे + Phase 10 ची पूर्ण तपासणी". Lite goes on in production only after the owner's "हो"; mobile sign-in stays off (SMS provider + TRAI DLT are the owner's job).

### Owner's decision: Meta not Live must not block the setup (2026-12-11)
"Meta Live होईपर्यंत FB/IG ने setup अडवू नये." Facebook's Business Verification and App Review are not done, so most shops cannot connect Facebook or Instagram yet. Until `META_APP_LIVE=on`:
- the Facebook Page and Instagram cards say **"Facebook ची मंजुरी बाकी"** (`metaPending`), are not counted ("0 / 2 पायऱ्या पूर्ण" on Manual, 3 on Automatic) and are never shown as Done unless an account really is connected;
- setup complete = profile + Google profile + Review QR (+ website on Automatic), then "सगळं तयार!" → "Pro सुरू करा" → the Lite | Pro switch;
- the step pages say that approval is pending and the setup can finish without this step; connecting is not blocked (testers of the Meta app can still connect);
- the free Starter month is granted without Facebook/Instagram (`billing_grant_free_month(..., p_social_required => false)`);
- `META_APP_LIVE=off` forces this even with mock publishing (used by the tests). With `META_APP_LIVE=on`, Facebook and Instagram are required again for new owners; owners who already finished keep the switch.

### What changed
- `isMetaAppLive()` (`services/publishing/env.ts`): `off` forces false.
- `summarizeSetup()` (`lib/setup/status.ts`): new fact `metaLive`; Facebook/Instagram not required while it is false, status `metaPending`.
- The switch stays after "सगळं तयार!" (decision 4): `setupFinished()` is now the finish mark alone, so an expired Facebook connection later does not take the switch away.
- The finish mark is server-only: `business_setup.completed_at` is written by `setup_mark_finished(p_secret)` (server secret, the owner's own row, keeps the first time) from `finishSetup()`; the owners' column grants on it are revoked by migration part 2 (below).
- **Found and fixed — free month:** a Manual shop that finished, then paid ₹1,049 for Automatic, never saw "Pro सुरू करा" again and so never got the free month the Automatic card promises. The finish card now shows the free-month line and the button again while the month is still available (Automatic, Free plan, not given yet).
- **Found and fixed — phone header:** in Pro, the logo + Lite | Pro switch + bell were 361 px wide on a 360 px phone, so the bell was cut off and the page scrolled sideways. The logo is smaller below 400 px when the switch shows, and the switch buttons are a little narrower (still 44 px tall).

### Database
- `20261211192948_lite_launch` — **applied**: `setup_mark_finished(p_secret)`; `billing_grant_free_month(p_secret, p_business_id, p_social_required default true)`. Safe with the app now in production (old code does not call them).
- `20261212050126_setup_finish_server_only` — **applied 2026-12-12**, after the new app was live and before `LITE_MODE=on`: revokes owners' insert/update of `business_setup.completed_at` and runs `grant_pro_switch_to_active_owners()` once more.
- pgTAP `lite_launch` (16): column grants, owners cannot write the finish mark, the function needs the secret, keeps the first time, refuses a shop without a path, free month without Facebook/Instagram only when asked, wrong secret refused, website still required on Automatic, visitors cannot run either function.

### Production owners when Lite turns on (read-only count, 2026-12-11)
11 real accounts: 6 have posts (3 of them on a paid plan) and already have the switch (Pro stays as it is); 4 have no shop yet (they start in Lite); 1 has a shop but no posts (starts in Lite, can finish the setup to get Pro). Running the grant again now adds nobody.

### Tests and checks (2026-12-12)
- lint, typecheck, build ✅; unit 511/511 ✅.
- pgTAP (dry run with both migrations, rolled back): `lite_launch` 16/16, `setup_journey` 51/51, `lite_payment` 43/43, `lite_profile` 37/37 ✅.
- Security advisors: only the known kinds (server-secret functions callable by signed-in users, server-only tables without policies); `setup_mark_finished` is like the other secret-gated functions (signed-in only, not visitors).
- End-to-end, Lite off (as production today): setup journey, Stage E, foundation, hardening, Free-plan channels, sign-in 25 passed (8 skipped: need other switches); Home/Create/content/publishing/AI/analytics/Autopilot/direct poster 25 passed (16 skipped: Premium or other switches).
- End-to-end, Lite on: Lite profile, setup journey (from the Lite home, ends with "Start Pro"), Stage E, sign-in 12 passed (3 skipped). Hardening and Free-plan channels are Pro-only suites: on a Lite server a new owner sees the Pro gate on those pages, as designed.
- New `setup-meta-pending.spec.ts` (server with `META_APP_LIVE=off`): 1/1 in Lite and 1/1 in Pro — "Waiting for Facebook's approval", "0 / 2", Google first, Google + Review QR → "All done!" without Facebook → "Start Pro" → the switch.
- Not run: the paid billing tests (need the temporary Vault test key; billing is not changed in this work).
- Phone check (360 px Android, Lite on, Meta not Live), 14 screens in Marathi, Hindi and English — new owner, Lite home, Pro gate, choice, journey, Facebook, Instagram, Google, Review QR, "सगळं तयार!", Pro home, switch to Lite, setup in Lite, back to Pro: no sideways scroll (after the header fix), every button at least 44 px, no axe problems.
- Test data removed after every run, checked with SQL (test shops, setup, websites, accounts, orders, free months, files: 0; no orders in the last 3 hours; no test key in Vault).

### Words
2 new strings (en/mr/hi): [PHASE_10_LITE_LAUNCH_MARATHI.md](PHASE_10_LITE_LAUNCH_MARATHI.md). **Approved by the owner on 2026-12-12**, together with the Stage C words (141 new, 4 changed, [PHASE_10_STAGE_C_MARATHI.md](PHASE_10_STAGE_C_MARATHI.md)).

### Deployed and Lite on (2026-12-12)
The owner said "हो, शब्द मंजूर, main वर deploy कर आणि Lite चालू कर" (2026-12-12). Done in this order:
1. Words approved (2 new + Stage C), recorded in `5de48fe`; deployed (Vercel production READY).
2. `20261212050126_setup_finish_server_only` applied once that deploy was live.
3. `LITE_MODE=on` added to Vercel production (plain, production only) and redeployed (`7a63777`, READY). `META_APP_LIVE` and `PHONE_LOGIN` are not set in production: Facebook/Instagram show "Facebook ची मंजुरी बाकी" and mobile sign-in shows "लवकरच".
4. Production check with the e2e test user (no AI, no payment): new owner → first profile question; Lite home "Start the setup" with no switch; Create says "This is in Pro"; Manual setup "0 / 2 steps done" and "Waiting for Facebook's approval"; Maps link + review link → "All done!" → "Start Pro" → Home with the switch (Pro → Lite → Pro); Create open; finish mark saved, and the owner's own update of it refused (42501); no sideways scroll; no page errors. 1/1 passed. Test data removed and checked with SQL (test shops, setup, websites, accounts, orders, subscriptions, files: 0; no orders in the last 3 hours).
5. **Found and fixed during the check — free month flag:** the server log showed "[billing] free month read" on the setup page. `freeMonthUsed()` (`lib/data/setup-offer.ts`, from Stage E) asked for an `id` column, but `billing_free_months` is keyed by `business_id`, so every read failed and was taken as "already given": the finish card hid the free-month line, and a Manual shop that later paid for Automatic got no "Pro सुरू करा" button for its month. Granting itself (`billing_grant_free_month()` from `finishSetup()`) never depended on it. No real shop was affected (no Automatic shops, paid orders or free months in production). Fixed to read `business_id`; checked as the e2e user against the real database (old read refused, new read works); lint, typecheck, unit 511/511, build ✅; deployed (`f5aa869`, READY) and the production check run again: 1/1 passed, no new errors in the server log, test data removed (SQL: 0).

Noted, not part of this work: another session applied `20261212031302_free_trial` to the production database on 2026-12-12 from the branch `feat/competitor-phase-1` (not on main). It does not touch the tables or functions of this work.
