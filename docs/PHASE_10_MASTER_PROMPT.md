# MASTER PROMPT: DUKAANSATHI — SIMPLE UI/UX, LITE + PRO, AI SETUP GUIDE

*Version 5, 2026-12-08. Written from the real repository, the production database and the docs (commit `8891df5`), plus all of the owner's decisions of 2026-12-08. Re-check the facts in section 4 before relying on them: the app changes often.*

---

## 0. How to use this prompt

- Use it in a Claude Code session on the repository `nileshpote47-ui/Dukan-sathi-` (production: https://dukaansathi.co.in).
- `CLAUDE.md`, `AGENTS.md` and `PROJECT_PHASES.md` in the repository are binding. If this prompt and `CLAUDE.md` disagree, `CLAUDE.md` wins; tell the owner about the conflict.
- The owner reads and writes Marathi:
  - Reply to the owner in Marathi.
  - Write code, commits and docs in English.

---

## 1. The goal

**Make DukaanSathi so simple that a shop owner who has never used business software can set up the shop's whole digital identity alone, on a phone, in Marathi, and then use it every day.**

This is a UI/UX project first. Judge every decision by one question:

> "Will a tired shop owner, between two customers, understand this screen in 3 seconds and know what to tap?"

Work as one careful team: product designer, UX researcher for non-technical Indian shop owners, UI designer, senior Next.js engineer and design-system owner.

Do not just change colours and buttons. Remove steps, words and choices until only what matters is left.

---

## 2. The owner's decisions (2026-12-08, final; build on these)

### Modes
1. **One app, two modes: DukaanSathi Lite and DukaanSathi Pro.** Same login, same data, same routes.
2. **Lite comes first.** Every new user starts in Lite and fills in the complete business profile and everything the setup needs.
3. **Existing users:** if their profile or business setup is not complete, they open in Lite. Once the setup is complete, they move to Pro.
4. **The switch.** When the setup is complete, the user moves to Pro, and a **Lite | Pro switch** appears (like Claude's Chat | Code switch). It is always visible from then on and lets them go back and forth.

### AI setup guide
5. After the profile, **the DukaanSathi AI guide leads the user through every setup step**.
   - **Where possible, DukaanSathi does the work itself.**
   - **Where it cannot, it guides step by step.**
6. **Every explanation follows ELI10** ("explain it like I am 10 years old"; section 10).
7. **AI guide usage:**
   - Asking and reading the written step guides is **free and unlimited**.
   - The AI answer behind **"मला समजलं नाही, विचारा"** ("I don't understand, ask") has a limit the owner asked us to set. It is fixed as:
     - **10 AI answers per shop per day**, resetting at midnight IST;
     - at most **3 per minute**;
     - not counted against the plan's AI posts.
   - When the limit is used up, show: "आजचे 10 प्रश्न संपले. उद्या पुन्हा विचारा, किंवा 'मदत घ्या' दाबा." ("Today's 10 questions are used up. Ask again tomorrow, or tap 'Get help'.")

### Website, domain and the Lite setup fee
8. **Website:**
   - In the first year we make **only a one-page website**.
   - We buy a **domain only when it is needed**.
   - When we buy one, take a registrar that offers a **low first-year price**.
9. **Domain renewal:** before the domain's next-year payment is due, the user gets a message or notification:
   - "तुमच्या domain चा renew खर्च ₹X आहे. Renew करा, नाहीतर website बंद पडेल."
   - ("Your domain renewal costs ₹X. Renew it, otherwise the website will stop.")
10. **Lite setup fee:**
    - **₹1,049 one-time** for DukaanSathi to set everything up for the user.
    - A user who takes this Lite plan, completes the setup and moves from Lite to Pro gets **Pro's Starter plan free for 1 month**.
    - The free month starts on the day the user moves to Pro.
    - At the end of the month the shop returns to the Free plan, unless the user chooses to pay for Starter (₹199/month). There is no automatic charge.
11. **Two setup paths. The user chooses on one honest screen.**
    - **Automatic setup** ("ऑटोमॅटिक सेटअप — आम्ही करून देतो"):
      - The user pays the **Lite fee, ₹1,049 one-time**.
      - Before paying, the screen shows exactly what they get:
        - the one-page website (required on this path);
        - the first-year domain if needed;
        - DukaanSathi doing every step it can;
        - the team's help with the rest;
        - **1 free Starter month** after moving to Pro.
    - **Manual setup** ("मॅन्युअल सेटअप — मी स्वतः करतो"):
      - **No Lite fee.**
      - The user does each step themselves with the free written guides and the AI "ask" button.
      - **The website is optional:** they may skip it and still finish setup.
      - No free Starter month and no first-year domain.
      - If they want the website later, they can switch to Automatic setup by paying the Lite fee.
    - Both paths use the same steps, statuses and guides. Only who does the work, the fee and whether the website is required differ.
    - The path is stored on the server. Automatic counts only once the payment is confirmed by the signed webhook.
    - "Automatic" never means zero effort, and the screen says plainly what the user still does themselves. For example:
      - approving the website;
      - entering the OTP on their own phone;
      - giving official access to the Facebook Page;
      - Google's verification.
    - The profile and the written guides stay open to everyone (decision 7).
12. **Year 2 onwards = domain renewal fee + DukaanSathi's nominal charge.** The owner asked us to define the nominal charge. It is set as:
    - **₹199 per year**, called "DukaanSathi website शुल्क". It covers hosting, renewal handling, reminders, the payment-gateway fee and support.
    - With a custom domain, the yearly payment is the domain's real renewal price (as quoted by the registrar) + ₹199. Without one, it is ₹199.
    - Stored as billing data; changeable without code.
13. **Not renewed = website closed.** If the yearly payment is not made, the website closes, **including the DukaanSathi address**.
    - The shop's data in the app is kept.
    - Paying reopens it while the domain can still be recovered.
14. **The domain is registered in the shop's name.** The shop is the registrant organisation and the owner is the contact.

### Setup complete, existing users, Meta
15. **"Setup complete" (the owner's rule):** the business profile is complete AND every required setup step is really done.
    - **Automatic setup:** website, Google profile, Facebook Page, Instagram and Review QR.
    - **Manual setup:** Google profile, Facebook Page, Instagram and Review QR. The website is optional.

    "Being checked" and "Later" do not count. Until the required steps are done, the user stays in Lite, where the simple "आजची पोस्ट" action still works.
    - Manual users reach Pro on the Free plan.
    - Automatic users reach Pro with the free Starter month.
16. **Existing users who already have posts or a paid plan get the Pro switch straight away**, even if their setup is incomplete, so nothing they use disappears.
17. **Meta App Review:** the owner is completing it soon. When the Meta app goes Live, the Facebook and Instagram steps work for everyone with no code change. Until then, their statuses stay honest.

### Plans and login
18. **Premium stays as it is:** ₹999/month.
19. **Login with mobile number (OTP) AND with email.** Both options, because not every shop owner has an email address.

### Earlier decisions that still stand
- Pro's bottom tabs: Home, Create, Calendar, Inbox, My Dukaan (2026-12-06).
- Logo colours.
- Plans and prices are data in the database.
- The main purpose of this work is a very simple, user-friendly UI and UX, in Lite and in the existing Pro screens.

---

## 3. Open questions

**None.** The owner answered every question on 2026-12-08 (section 2).

If a new question comes up while building:
- ask it in Marathi, with a recommendation;
- do not build the part it affects until the owner answers.

---

## 4. What DukaanSathi is today (verified 2026-12-08 — do not rebuild it)

### Status
- Phases 1–8 COMPLETED; Phase 9 ("UX Refresh & AI Studio") IN PROGRESS.
- The dashboard redesign was deployed on 2026-12-07.
- Live payments run through Razorpay; the first real ₹199 payment came on 2026-12-04.

### Stack (fixed — do not replace)
- Next.js 16 App Router (middleware is `proxy.ts`), React 19, TypeScript strict, Tailwind CSS 4.
- Supabase: Postgres with RLS on every table, Auth via `@supabase/ssr`, private Storage.
- Zod 4, React Hook Form, Lucide.
- Vitest, Playwright, pgTAP; hosted on Vercel.
- Fonts: Mukta and Baloo 2, self-hosted, Devanagari-ready.
- Own UI kit in `components/ui/`: button, card, dialog, form-field, input, progress, sheet, spinner, states, toast, tone.

### Design tokens (`app/globals.css`, from the logo in `docs/brand/`)
- `--brand #023f2e` (header).
- `--primary #0b6447`, with a subtle two-tone button gradient.
- `--accent #fe9f07` (saffron).
- Background `#f8f5ee` (cream), card `#ffffff`.
- Dark mode and reduced motion are supported.

### Sign-in and onboarding
- **Sign-in:** email + password only, with forgot-password by email.
  - "Confirm email" is OFF until custom SMTP is set up.
  - Reset mails use Supabase's test sender (about 2 an hour, often in Spam).
- **Onboarding (`/onboarding`):** name → category (21) → contact → location → language → brand (optional) → review.
  - Each step is saved on the server; the user resumes where they stopped.

### Business data (`businesses` table)
- Name, category, description, phone, WhatsApp, email.
- Address, village, taluka, district, state, pincode.
- Logo, Brand Kit colours, tagline.
- `opening_hours` (free text, 200 characters).
- Typed-in `website_url`, `facebook_url`, `instagram_url`, `google_business_url`.
- Marketing preferences.
- There is **no products/services table**.

### Pro today (the current app)

**Navigation**
- Bottom tabs: Home, Create, Calendar, Inbox ("Coming soon"), My Dukaan.
- About nine more sections open from My Dukaan.

**Home**
- Today's ready post (Post now / Edit).
- This week's real numbers.
- Ideas for today.

**Create**
- Composer with voice typing (mr-IN / hi-IN / en-IN).
- Drafts saved in Supabase, with chat-style changes and Undo.
- Brand Kit posters, direct AI posters (the owner must confirm them), AI pictures.
- Reels (MP4 made in the browser), AI video in parts (Premium), voiceover.
- Carousels, free photos (Pixabay), Autopilot drafts.

**Publishing**
- Publish sheet:
  - channels: Facebook, Instagram, WhatsApp share (captions adapted per platform);
  - timing: Now, Pick a time or Next free slot.
- Posts: Scheduled / Published / Failed, with Retry.
- Calendar: week view and weekly posting times.

**Other**
- Analytics, billing, the `/admin` area.
- PWA (installable on Android).
- The attention bell (in-app notices for failed posts and accounts to reconnect).

### Plans (data in `billing_plans` / `plan_entitlements`; never hard-code)

| Plan | Price |
|---|---|
| Free | ₹0 |
| Starter | ₹199/month |
| Growth | ₹499/month |
| Premium | ₹999/month |

### External services

**Live:** Gemini (AI text, AI video), OpenAI (direct posters), Sarvam (voice, translation), Pixabay, Razorpay.

**Waiting on the owner:**
- **Meta app is in Development mode.** Until Business Verification and App Review, real owners cannot connect Facebook or Instagram (`docs/META_APP_REVIEW.md`). The owner is completing the review soon (2026-12-08).
- **Google Business Profile** shows "Coming soon" until Google grants API access (`GBP_API_ACCESS`).
- **WhatsApp Cloud API** is not set up. Sharing from the phone to WhatsApp works.
- **AI pictures** need `MEDIA_PROVIDER=gemini`.
- **No SMS provider** is set up yet; it is needed for mobile OTP.

### Not built yet
- Lite mode, the Lite | Pro switch and the "setup complete" rule.
- The AI setup guide.
- Mobile OTP login.
- The one-page website.
- Domain purchase, renewal and reminders.
- The ₹1,049 Lite setup payment and the free-Starter grant.
- Setup statuses.
- The Google Review QR.
- A products/services list.
- The Inbox. It needs these Meta permissions plus App Review:
  - `pages_read_engagement`
  - `pages_manage_engagement`
  - `pages_messaging`
  - `instagram_manage_comments`
  - `instagram_manage_messages`

### Known UX problems (start the audit here)
1. A "Coming soon" tab (Inbox) uses one of the five main tabs.
2. About nine sections are hidden under My Dukaan.
3. About 115 Marathi/Hindi strings still show English (en 1,666 keys; mr and hi 1,551). *(Stage A, 2026-12-08: those 115 keys are admin-only, brand names or test-only; owner screens show English from public pages, database templates and raw technical values instead — see `docs/PHASE_10.md`.)*
4. Reset emails are unreliable until SMTP is set up.
5. There is no skip-to-content link.
6. The launch checklist in `docs/DEPLOYMENT.md` still lists the custom domain as pending, although dukaansathi.co.in is live.

---

## 5. Sign-in: mobile number OR email

### First screen
- Two big choices: **"मोबाईल नंबरने"** (mobile, first and default) and **"ई-मेलने"** (email).

### Mobile login
- Supabase Auth phone OTP: number → 6-digit code → in.
- No password needed.
- "Resend code" only after a countdown.
- Auto-read the SMS code where the phone allows it.

### Before mobile OTP can go live (owner steps; show "Coming soon" until done)
- An SMS provider supported by Supabase (e.g. Twilio, MessageBird, Vonage or Textlocal; verify the current list).
- **TRAI DLT registration:**
  - principal entity;
  - sender ID / header;
  - the OTP message template.
- Each SMS costs money.
- WhatsApp OTP through the same provider is an option to discuss.

### Abuse protection
- CAPTCHA (Supabase supports Cloudflare Turnstile / hCaptcha) plus rate limits per number and per IP, against SMS-pumping fraud.

### Phone-only accounts
Audit everything that assumes an email exists:
- profiles;
- Razorpay prefill and receipts;
- password reset;
- admin lists;
- email notifications.

### One person, one account
Let the user add the other method (email or phone) in Settings, linked to the same account. Never create a second account for the same person.

### Tests
Use Supabase **test phone numbers with a fixed OTP**. Never send real SMS in tests.

### Email login
- Stays as it is, with the existing forgot-password flow.
- Custom SMTP (Resend) remains an owner step.

---

## 6. Lite and Pro: modes and the switch

### Mode
- Stored per user **on the server** (a migration), never only in the browser.
- Routes are shared. A Pro link opened by a Lite user still works: it shows a short "हे Pro मध्ये आहे" ("this is in Pro") screen with the right next step. Never a broken page.

### "Setup complete"
- Computed on the server from real state, using the owner's rule (decision 15): the profile is complete AND every required step is Done. The website is required on the Automatic path and optional on the Manual path. "Being checked" and "Later" do not count.
- When it first becomes true:
  - show a celebration screen;
  - move the user to Pro;
  - show the **Lite | Pro switch** from then on.

### The switch
- A small segmented control in the header: **Lite | Pro**, like Claude's Chat | Code.
- One tap; nothing is lost when switching.

### Lite after setup
The calm "my digital identity" home:
- status of the website, Google profile, Facebook, Instagram and Review QR;
- renewals due;
- profile edits;
- one simple "आजची पोस्ट" (today's post) action.

### Background work runs in both modes
Plans, scheduled posts, Autopilot, publishing and billing keep running whatever mode the user is in.

### Existing users
- Profile or setup incomplete → they open in Lite. Those who already have posts or a paid plan get the Lite | Pro switch at once (decision 16).
- Complete → Pro with the switch.

---

## 7. Lite: the user's journey

### A. Sign-in (section 5)

### B. "माझ्या दुकानाची माहिती" (business profile) — one question per screen
- **Order:** name → category (pictures with words) → phone / WhatsApp → address (village, taluka, district, state, pincode; pick-lists where possible) → language → logo or shop photo (camera or gallery) → description → products / services → opening hours.
- **Input help:**
  - voice typing (the existing `VoiceButton`) on every text field;
  - progress always shown: "पायरी 4 / 9" plus a bar;
  - autosave after every step;
  - "नंतर करतो" (later) on optional steps;
  - required fields clearly marked.
- **"लिहायला मदत करा"** ("help me write") on the description: it polishes only the owner's own words. Never invent facts, prices, awards or years.
- **Database:** products / services need a new table with RLS — propose it first. Structured opening hours would also be a migration; otherwise keep the text field.
- **Last screen:** preview "तुमची डिजिटल ओळख अशी दिसेल" ("this is how your digital identity will look"), with "बदला" (change) and "बरोबर आहे, पुढे चला" (correct, continue).

### C. "सेटअप कसा करायचा?" ("how do you want to set up?") — one honest choice screen (decision 11)
- Two big cards, side by side on a tablet, stacked on a phone.
- **"ऑटोमॅटिक सेटअप — आम्ही करून देतो" · ₹1,049 एकदाच** ("automatic setup — we do it for you · ₹1,049 once"). A short ✓ list:
  - one-page website;
  - first-year domain if needed;
  - DukaanSathi does every step it can;
  - our team helps with the rest;
  - 1 free Starter month after setup.
  Then one line "तुम्हाला फक्त हे करावं लागेल" ("you only need to do this"): approve the website, type the OTP on your own phone, give access to your Facebook Page, complete Google's check.
  Then: "दुसऱ्या वर्षापासून: domain renew खर्च + ₹199 दरवर्षी (domain नसेल तर ₹199)" ("from year 2: domain renewal + ₹199 per year; ₹199 if there is no domain"). Shown before payment.
- **"मॅन्युअल सेटअप — मी स्वतः करतो" · फी नाही** ("manual setup — I'll do it myself · no fee"). A short list:
  - free step-by-step guides with pictures;
  - "मला समजलं नाही, विचारा" ("ask when stuck");
  - website optional.
  Also say plainly that the free Starter month and the domain are not included, and that the user can switch to Automatic any time.
- Do not pre-select a path.
- One primary button on each card.
- Never claim Meta or Google approval is instant or guaranteed.

### D. "माझा डिजिटल सेटअप" (the setup journey)
- **Steps, in order:**
  1. Website
  2. Google profile
  3. Facebook Page
  4. Instagram
  5. Google Review QR
- **Each step card has:**
  - an icon;
  - a one-line ELI10 meaning (e.g. "Google profile म्हणजे Google Maps वर तुमच्या दुकानाची पाटी" — "Google profile is your shop's signboard on Google Maps");
  - its real status (section 11);
  - **one** button.
- The next step is always on top under "आता हे करूया" ("let's do this now").

### E. Finish
- A real "सगळं तयार!" ("all done!") screen listing what is now live, with links.
- Then the move to Pro and the switch (section 6).

### Lite navigation
- At most **3 tabs**: "माझा सेटअप", "माझं दुकान", "मदत" (my setup, my shop, help).
- Or no tabs: the journey screen plus a help button.
- Show the owner Marathi phone mock-ups first.

---

## 8. Billing for Lite, the website and domains

### All prices are data
- ₹1,049, the 1-month free Starter, the ₹199 yearly website charge and renewal prices are never hard-coded.
- Add the one-time Lite product as billing data: a one-time product or plan row, with a migration and pgTAP tests.

### Lite setup payment
- A Razorpay **one-time order**, not a subscription.
- The order is marked paid ONLY in `billing_process_webhook()` (signed webhook).
- **The free Starter month** starts when the user moves from Lite to Pro, not at payment, so it cannot be granted inside the payment webhook.
  - This is a **new owner-approved exception** to `CLAUDE.md`'s billing rule (owner's decision, 2026-12-08). Add it to `CLAUDE.md`.
  - Grant it ONLY through one server-only, security-definer database function. Execute is revoked from `anon` / `authenticated`, and pgTAP tests cover it.
  - The function checks:
    - a paid Lite order exists for this business;
    - setup is complete (computed on the server);
    - no free month was granted before.
  - It writes a subscription with a clear start and end date and an audit row.
  - Never grant it from the browser or a client-callable action.
- **End of the free month:** the shop returns to the Free plan. There is no automatic charge.
  - Reminders 7, 3 and 1 day before: "Starter चालू ठेवायचा? ₹199/महिना".
  - Paying uses the existing subscription checkout.

### Domains

**Provider interface**
- A `services/domains/` interface with a mock provider (`DOMAIN_PROVIDER=mock`) for tests.
- Compare registrars that have an API, INR pricing and low first-year prices; check their current terms before choosing.
- DNS points to Vercel; HTTPS is automatic.

**Before buying, always show both prices**
- "पहिलं वर्ष ₹X, पुढच्या वर्षीपासून ₹Y दरवर्षी" ("first year ₹X, from next year ₹Y per year").
- First-year promotional prices are low, but renewals cost more. This must never be a surprise.

**Ownership**
- Register the domain **in the shop's name** (decision 14): the shop is the registrant organisation, and the owner's name, address, phone and email are the contact.
  - Registrars require an email address. If a phone-only user has none, ask for one at this step and explain why in ELI10. Help them create one if needed.
- Turn on WHOIS privacy where the registrar offers it.
- The owner can get the domain's transfer code on request: the domain belongs to them.
- Store the expiry date and the renewal price quoted by the provider.

### Renewal reminders
- **What renews:** the domain's real renewal price + ₹199 DukaanSathi website charge (without a domain: ₹199 per year), shown as two separate lines.
- **When:** 30, 15, 7 and 1 days before the yearly date, then on the day itself.
- **Channels:**
  - in-app notification (the attention bell) and a Home card;
  - email once SMTP is live;
  - SMS / WhatsApp once those providers are live.
- **Text:**
  - "तुमच्या domain चा renew खर्च ₹Y + DukaanSathi शुल्क ₹199 आहे. Renew करा, नाहीतर website बंद पडेल आणि हे नाव दुसरं कोणी घेऊ शकतं."
  - ("Your domain renewal is ₹Y + ₹199 DukaanSathi charge. Renew, otherwise the website will close and someone else may take this name.")
  - One button: **"Renew करा"**.
  - Saying the name can be lost is true and important: after the registrar's grace period, the name can be lost.
- **Running them:** a secret-gated scheduled job, like the existing `/api/publishing/run` and `/api/autopilot/run` pattern.

### Renewal payment
- A Razorpay one-time order, marked paid only through the signed webhook.
- Then the renewal happens through the domain provider.
- Show the real result.

### If not renewed
- The website closes **on the custom domain and on the DukaanSathi address** (decision 13).
  - It shows a neutral "ही website सध्या बंद आहे" ("this website is closed for now") page, with no shop details.
- Never delete the owner's data in the app.
- Paying reopens the website. The domain comes back only while the registrar still allows renewal; say so honestly.

---

## 9. The DukaanSathi AI guide — does the work where possible, guides where not

| Setup step | DukaanSathi does by itself | Guides step by step (ELI10) |
|---|---|---|
| **Website** | Writes the page text from the owner's own profile (only facts the owner gave). Builds the page from a template. Publishes after the owner approves the preview. Buys and connects a domain when needed (section 8). | Choosing a template, checking the preview, approving. |
| **Google profile** | Prepares every field ready to copy (name, category, address, phone, hours, description). Creates or updates through the API only after `GBP_API_ACCESS` is approved. | Creating the profile in the Google Maps app. Google's verification (video / phone / postcard), with the status "Google तपासत आहे" and how long it usually takes. |
| **Facebook Page** | Prepares the Page name, about text, profile and cover pictures (Brand Kit poster tools), ready to copy or download. Connects with one tap through the existing Meta OAuth. | Creating the Page in the Facebook app (our app cannot create it). Explain the App Review limit honestly while it lasts. |
| **Instagram** | Prepares the bio and profile picture. Connects with one tap through the existing Meta OAuth. | Switching to a professional account in the Instagram app and linking it to the Page. |
| **Review QR** | Makes the QR from the owner's real Google review link. Print-ready PNG/PDF and sharing. | Finding the review link (Google profile → "Ask for reviews"). Printing it and placing it at the counter. |
| **Daily posts (Pro)** | Already built: composer, posters, reels, Autopilot drafts, scheduling. | Approving each post. Nothing is published without the owner. |

### Automatic setup (Lite fee) never means sharing passwords
The team uses official access sharing:
- Meta Business partner / Page roles;
- Google profile manager invites.

Never ask for Facebook, Google or Instagram passwords or OTPs, in the app or in chat.

### Written step guides
- Prepared, owner-reviewed text in `lib/i18n/messages/*` (mr, hi and en), with a picture for each step.
- Free and unlimited.
- Third-party app screens change, so every guide carries "checked on <date>". Re-check the screenshots before each release.

### The AI answer behind "मला समजलं नाही, विचारा"
- A short ELI10 answer, based on the user's current step and the shop's real data.
- Runs only when the user taps; no automatic retries.
- Limits from section 2.7, kept in config through the existing rate limiter.
- It is a **new AI entry point**: add it to `CLAUDE.md` as "owner's request, 2026-12-08".
  - Prompts only in `services/ai/prompts.ts`.
  - Called only from server code.
  - Tests use `AI_PROVIDER=mock`.

### The guide never
- says a step is done unless the backend can prove it;
- publishes without approval;
- invents business facts.

### Every guide ends with
- what happens next;
- how long it usually takes;
- "अडकलात? मदत घ्या" ("stuck? get help"), using the support contact in `siteConfig`.

---

## 10. ELI10 — how every explanation is written

1. **What it is**, in one everyday comparison: "Website म्हणजे इंटरनेटवरचं तुमचं visiting card" ("a website is your visiting card on the internet").
2. **Why it helps**, in one line: "लोक Google वर शोधतात तेव्हा तुमचं दुकान दिसेल" ("people will see your shop when they search Google").
3. **Before starting:** what to keep ready and how long it takes: "फोन आणि दुकानाचा एक फोटो लागेल · 5 मिनिटं" ("you need your phone and one shop photo · 5 minutes").
4. **One action per step.**
   - Start with a verb.
   - Name exactly what they will see, with a picture.
   - Quote another app's English button and give its meaning: `"Next" (पुढे) दाबा`.
5. **Short sentences** (about 12 words or fewer), everyday Marathi, no jargon. If a technical word cannot be avoided, explain it once.
6. **Say the result:** "आता तुमचं दुकान Google Maps वर दिसेल (पडताळणीनंतर)" ("your shop will now show on Google Maps, after verification").
7. **If it does not work:** one fix, then help.

### Word replacements (use everywhere)

| Technical | Simple Marathi |
|---|---|
| Configure DNS | तुमच्या वेबसाइटचं नाव सेट करूया |
| Connect OAuth / Authorize | तुमचं Instagram खातं जोडा |
| Verification pending | Google तपासत आहे |
| Error / Failed | काहीतरी अडलं — पुन्हा करूया |
| Publish | लोकांना दाखवा |
| Draft | तयार, पण अजून न दाखवलेलं |
| Renew | पुढच्या वर्षासाठी चालू ठेवा |
| OTP | फोनवर आलेला 6 अंकी code |

The owner approves every new Marathi string.

---

## 11. Setup statuses — true or nothing

| Status | Marathi | When |
|---|---|---|
| Not started | सुरू झालं नाही | nothing done yet |
| In progress | काम सुरू आहे | DukaanSathi is doing it |
| Your turn | तुमची माहिती / मंजुरी हवी | the user must give information or approve |
| Being checked | Google / Facebook तपासत आहे | a third party is verifying; say how long it usually takes |
| Done | पूर्ण झालं ✓ | proven by stored or provider state, e.g. a CONNECTED row in `social_accounts`, a published website or a verified domain |
| Later | नंतर करतो | the user chose to skip for now |
| Needs attention | लक्ष द्या | failed, expired or renewal due; say the one thing to do |

- Always icon + word + colour; never colour alone.
- Never a fake progress bar or percentage.

---

## 12. Simple UI/UX rules (Lite and Pro)

1. **3-second test** on every screen.
2. **One screen, one job.**
   - One primary button: big (at least 48 px, ideally 56 px tall), full width, at the bottom within thumb reach.
   - Everything else is secondary or folded away.
3. **Fewer words.**
   - A heading, at most one helping line, then the action.
   - No paragraphs on task screens.
   - Button labels never wrap to two lines (check mr and hi).
4. **Pictures and icons with words.** Never an icon alone for an important action.
5. **Speak or snap instead of typing.** Voice on text fields, camera or gallery for pictures, pick-lists instead of blank boxes.
6. **Pre-fill everything we know.** Never ask the same thing twice.
7. **Always show where they are:** "पायरी 3 / 9", a clear Back, autosave and resume.
8. **Instant, kind feedback** for saving, uploading, connecting, making, publishing and waiting.
   - Friendly errors with one fix; never raw errors.
   - Confirm before deleting.
9. **Show it before it goes public:** a preview and the owner's approval before anything is published or paid.
10. **Marathi first.**
    - mr and hi complete on main screens (no English fallbacks).
    - Correct Devanagari (Mukta / Baloo 2, comfortable line height, no clipped matras).
11. **WCAG 2.2 AA:**
    - contrast of at least 4.5:1;
    - visible focus and keyboard use;
    - screen-reader labels;
    - touch targets of 44–48 px or more;
    - a skip link;
    - reduced motion respected.
12. **Fast on a cheap Android phone and a slow network:**
    - small pages and optimised images;
    - skeletons, not blank screens;
    - no layout jumps;
    - no heavy new libraries.
13. **Calm, premium look:**
    - cream and white, with the logo's green and saffron;
    - soft shadows, rounded corners;
    - only the existing subtle button gradients;
    - short animations (150–250 ms) only when they explain something.

*Inspiration only (do not copy):* WhatsApp (simplicity), Google Business Profile (plain statuses), Shopify (merchant clarity), Stripe and Linear (consistency).

---

## 13. Non-negotiable project rules (from `CLAUDE.md`; read the full file)

**Workflow**
- Read `PROJECT_PHASES.md` first.
- Build only the stage the owner approved. Never start the next stage on your own; stop and report.
- Update `PROJECT_PHASES.md` and `docs/PHASE_<n>.md` at the end of each stage.
- Lite, the switch, mobile login, the AI guide, the website, domains and the Lite payment are new work: propose them as **Phase 10**, and add the row only after the owner approves it.

**Data access**
- Read through `lib/auth/dal.ts` and `lib/data/*`.
- Write through `lib/services/*`, after Zod validation on the server.
- Every page and Server Action re-checks the session.
- Never accept `owner_id` from forms.

**Config and text**
- Config in `lib/config/*`; text in `lib/i18n/messages/*`.
- Dates are stored as UTC and shown in IST.

**Vendors and AI**
- Vendor APIs only behind `services/<area>/` interfaces, with mock providers for tests.
- AI only through approved entry points, only on an explicit tap, and it never invents shop facts.

**Billing**
- Prices, plans, the setup fee, free periods and renewal prices are data.
- Payment and subscription state change ONLY in `billing_process_webhook()` (signed webhooks).
  - The one exception is the free Starter month for Lite-plan users (section 8), through its own server-only function, which must be written into `CLAUDE.md`.

**Database**
- Every schema change is a migration, with:
  - RLS policies per operation;
  - pgTAP tests;
  - `npm run db:types`;
  - a Supabase advisors check.
- The public website page reads only an owner-approved snapshot, never the private `businesses` row.

**Honesty**
- No fake functionality, numbers or dead buttons.
- Unbuilt features show "Coming soon".

**Secrets**
- Never expose secrets. Only `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `NEXT_PUBLIC_SITE_URL` are public.
- Never commit `.env*` files.

**Tests**
- Mock providers only.
- Only the e2e test users; never real shops.
- Temporary test subscriptions or secrets are removed right after each run, and the removal is checked.

---

## 14. Work plan — one stage at a time; stop after each

### Stage A — UI/UX audit (no code changes)
1. Walk every screen on a phone viewport in Marathi with a test user, and take screenshots.
2. Run the 3-second test on each screen and note:
   - words, buttons and choices;
   - jargon and English fallbacks;
   - accessibility (automated check plus a keyboard pass);
   - mobile problems;
   - performance (Lighthouse mobile: LCP, INP, CLS, JS size).
3. Map every existing feature to Lite, Pro or both.
4. List everything that assumes an email exists (needed for mobile login).
5. Deliver, for the owner in Marathi:
   - a prioritised list (P0 / P1 / P2, with effort);
   - the questions in section 3.
6. **Stop.**

### Stage B — Simple design system
- Simplify and unify `components/ui/`.
- Add only what Lite needs:
  - step screen and progress "पायरी x / y";
  - status badge and step card;
  - the Lite | Pro switch;
  - empty and error states, skeleton;
  - confirm dialog;
  - photo picker field;
  - big bottom action bar.
- Fix the audit's contrast, focus, skip-link and wrapping problems.
- Complete the mr / hi strings; the owner reviews the Marathi.
- No backend changes.

### Stage C — Sign-in + Lite profile + modes
- Sections 5, 6 and 7 A–B.
- Mobile OTP is built and tested with Supabase test numbers, and switched on in production only after the owner finishes the SMS provider and DLT steps.

### Stage D — Setup journey, AI guide, website
- Sections 7 C–E, 9, 10 and 11.
- Order:
  1. the "सेटअप कसा करायचा?" choice screen (Manual works at once; Automatic needs the Stage E payment, so show it as "लवकरच" — coming soon — until then)
  2. written guides
  3. statuses
  4. website (preview → approval → publish)
  5. Review QR
  6. connect steps
  7. AI "ask" button
- Decided:
  - the two paths (decision 11);
  - what "setup complete" means for each path (decision 15);
  - the website step is optional on the Manual path.

### Stage E — Lite payment, free Starter, domains and renewals
- Section 8.
- Decided: 1 free Starter month, ₹199 per year plus the domain renewal, website closes if not renewed, domain in the shop's name. Includes the new `CLAUDE.md` exception for the free month.

### Stage F — Simplify Pro
- Apply section 12 to the existing Pro screens using the Stage A findings.
- Do not remove features; fold advanced options away.

### QA (after every stage)
- `npm run lint` · `npm run typecheck` · `npm test` · `npm run build` · `npm run test:db` (when the database changed) · `npm run test:e2e` (mock providers; see `tests/e2e/README.md`).
- Phone-width checks in mr, hi and en: no sideways scroll, no clipped Devanagari, no two-line button labels.
- Loading, empty, error and slow-network states.
- Fix regressions before moving on.
- Recommended (owner-run): watch 2–3 real shop owners do the Lite journey without help, and note where they hesitate.

---

## 15. Report after every stage (to the owner, in Marathi)

- What became simpler, with before / after Marathi phone screenshots.
- Files changed; migrations and backend needs.
- Test results as they really are, with failures stated plainly.
- Open issues.
- What the owner must still do: Meta, Google, SMTP, SMS / DLT, registrar account, decisions.
- Confirmation that every existing feature still works.

Commit with `feat:`, `fix:`, `test:` or `docs:` messages. Deploy only when the owner asks.

---

## 16. Acceptance criteria

- A new shop owner signs in with a mobile number or email and finishes the Lite profile on a phone, in Marathi, without help.
- They understand each setup step from its ELI10 text and always know whose turn it is.
- DukaanSathi does every step it can do itself; every other step has a clear guide with pictures.
- Both setup paths work:
  - **Automatic** shows everything included and what the user still does, before the ₹1,049 payment.
  - **Manual** needs no fee and lets the user skip the website.
- When setup is complete, the user lands in Pro and the Lite | Pro switch works both ways without losing anything.
- Prices are shown before payment and come from data: the ₹1,049 fee, the 1-month free Starter, and the yearly renewal (domain + ₹199).
- Renewal reminders arrive on time, with the real price.
- Every status is true: no fake numbers, dead buttons or misleading promises about Meta or Google.
- Every screen passes the 3-second test with one obvious primary action.
- Marathi and Hindi are complete on main screens and render correctly.
- Pro keeps every existing feature, route and integration working; all tests pass.
- It stays fast on an ordinary Android phone.

---

## 17. Start here

1. Read `CLAUDE.md`, `AGENTS.md`, `PROJECT_PHASES.md`, `docs/PHASE_9.md`, `docs/ARCHITECTURE.md` and the launch checklist in `docs/DEPLOYMENT.md`.
2. Re-check section 4 against the code and the database.
3. Do **Stage A**, and give the owner the report and the section 3 questions in Marathi.
4. Wait for the owner's choice, then build only that stage.

**The goal, once more:** an ordinary shop owner sets up and runs the shop's digital identity alone, and finds it simple enough to recommend DukaanSathi to the next shop.
