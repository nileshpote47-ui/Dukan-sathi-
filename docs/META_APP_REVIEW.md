# Meta App Review — submission pack

Everything needed to take the Meta app from **Development** to **Live**, so any shop owner (not only people with a
role on the app) can connect a Facebook Page and its Instagram professional account and publish from Dukaan Sathi.

The owner submits; texts below are paste-ready (English, as Meta reviewers expect). Facts are taken from the code
(`lib/config/publishing.ts` `CONNECTOR_SCOPES.meta`, `services/publishing/providers/meta.ts`).

---

## 1. Before submitting (owner checklist)

| # | Where (developers.facebook.com → your app) | What | Status |
|---|---|---|---|
| 1 | Business settings → **Business Verification** | Verify the business that owns the app (legal name, address, phone, document). Advanced Access needs it. | ☐ |
| 2 | App settings → Basic | **App icon** 1024×1024: `docs/brand/app-icon-1024.png` (the owner's Dukaan Sathi logo: shop with orange awning, spark and name, no Meta logos; 512 and 120 px versions beside it for Google branding; updated 2026-12-04) | ☐ upload |
| 3 | App settings → Basic | **Privacy Policy URL** `https://dukaansathi.co.in/privacy` | ✅ (owner, 2026-12-01) |
| 4 | App settings → Basic | **Terms of Service URL** `https://dukaansathi.co.in/terms` | ✅ |
| 5 | App settings → Basic | **App domains** `dukaansathi.co.in` | ✅ |
| 6 | App settings → Basic | **Category**: Business and Pages · **Contact email** `supportdukaansathi@gmail.com` | ☐ |
| 7 | App settings → Basic → Data deletion | **Data deletion callback URL** `https://dukaansathi.co.in/api/webhooks/meta/deauthorize?type=deletion` | ☐ |
| 8 | Facebook Login for Business → Settings | **Deauthorize callback URL** `https://dukaansathi.co.in/api/webhooks/meta/deauthorize` | ☐ |
| 9 | Facebook Login for Business → Settings | **Valid OAuth Redirect URI** `https://dukaansathi.co.in/api/social/meta/callback` | ✅ |
| 10 | Facebook Login for Business → Configurations | The configuration in `META_LOGIN_CONFIG_ID` requests exactly the 6 permissions in section 2 | ☐ check |
| 11 | App Review → Permissions and Features | Request **Advanced Access** for the 6 permissions in section 2 | ☐ |
| 12 | Dukaan Sathi | Reviewer test account (section 4) | ☐ (I prepare it once you create the login) |

Tips: submit all six permissions in **one** submission with **one** screencast that shows every one of them;
the app UI should be in **English** for the recording (profile language: English).

---

## 2. Permissions and how the app uses them (paste into each "How will your app use…" box)

Permissions requested (no others): `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`,
`business_management`, `instagram_basic`, `instagram_content_publish`.

### pages_show_list
> Dukaan Sathi is a marketing assistant for small shops in India. After the shop owner taps "Connect" and logs in
> with Facebook, we call /me/accounts to list the Facebook Pages they manage so they can see which Page is
> connected (name and picture) on the "Connected accounts" screen and choose it when publishing. We only list Pages
> the person manages and only after they connect.

### pages_read_engagement
> We read basic data of the owner's connected Page (id, name, picture, and the Page access token) to show the
> connected Page and to publish to it. After a post is published from Dukaan Sathi, we read that post's own
> reactions, comments and shares count to show the shop owner how their post performed on the in-app "Analytics"
> screen. We read only posts made through Dukaan Sathi on the owner's own Page.

### pages_manage_posts
> The shop owner writes a post, offer or festival greeting (with AI help) in Dukaan Sathi, makes a poster or a
> short reel video, reviews the preview, ticks "I checked this post" and taps "Publish now" or schedules it. We then
> publish that exact content to their own Facebook Page: photo posts through /{page-id}/photos, text posts through
> /{page-id}/feed, and reels through /{page-id}/video_reels. Nothing is ever published without the owner's explicit
> action (Premium "Autopilot" prepares drafts, but every post needs the owner's "Approve" tap).

### instagram_basic
> When the owner connects, we read the Instagram professional account linked to their Page (id, username, profile
> picture) to show it on the "Connected accounts" screen and let them choose it when publishing. After publishing we
> read the post's permalink and its like and comment counts for the in-app Analytics screen.

### instagram_content_publish
> The owner publishes their reviewed poster (JPEG) or reel video (MP4) with its caption to their own Instagram
> professional account by tapping "Publish now" or scheduling it. We create the media container (image_url, or
> media_type=REELS with video_url), wait until it is ready, and call media_publish. Each post is published once,
> only on the owner's explicit action.

### business_management
> Many small shops' Facebook Pages are owned by a business portfolio. Facebook Login for Business needs this
> permission so that, after the owner connects, we can find the Pages (and their Instagram accounts) that the owner
> manages through their business portfolio and publish to them. We do not create, change or delete anything in the
> business portfolio, and we read nothing except the Pages and linked Instagram accounts the owner granted.

---

## 3. Screencast script (one video, 3–5 minutes, English UI, captions on screen)

Record on a phone (screen recording) or a desktop browser at phone width. Show the real Meta login dialog, not a
mock. Add short on-screen captions (in brackets below). Upload as MP4.

1. **Intro (10 s)** — Open `https://dukaansathi.co.in`. *[Dukaan Sathi: a marketing assistant for small shops]*
2. **Sign in (15 s)** — Log in with the reviewer test account. Dashboard appears.
3. **Connect (40 s)** — Menu → Connected accounts → "Facebook & Instagram" → **Connect**. Meta login dialog opens:
   choose the test Page and its Instagram account, show the permission screen, continue. Back in the app:
   "2 account(s) connected", the Page name and the Instagram @username are shown.
   *[pages_show_list, business_management, instagram_basic: listing the Page and Instagram account the owner chose]*
4. **Create a post (40 s)** — Create → Offer → type "Diwali offer: cashews ₹899/kg" → **Write with AI** → show the
   text → Mark as Ready → **Make poster** → save the poster.
5. **Publish to the Page and Instagram (40 s)** — Publish → tick the Facebook Page and Instagram → show the
   caption and preview for each → tick "I checked this post" → **Publish now** → the publishing screen shows
   "Published" with "View post" links. Open both links: the post on the Facebook Page and on Instagram.
   *[pages_manage_posts, instagram_content_publish: the owner publishes their own reviewed post]*
6. **Reel (40 s, optional but recommended)** — A reel → storyboard → **Make video** → **Publish as Reel / Short**
   → Facebook + Instagram → Publish now → open the Reel on both.
7. **Results (20 s)** — Analytics → show the published post with its reactions/comments/likes counts.
   *[pages_read_engagement, instagram_basic: the owner sees results of their own posts]*
8. **Disconnect (15 s)** — Connected accounts → **Disconnect** → account removed; mention
   *[tokens are deleted; scheduled posts to it are cancelled]*.
9. **Privacy (10 s)** — Open `/privacy` (data deletion section).

---

## 4. Reviewer instructions (paste into "Instructions for reviewers")

> 1. Open https://dukaansathi.co.in and log in with: Email `<reviewer email>` · Password `<reviewer password>`.
>    (The account is a sample shop on a plan that allows Facebook and Instagram together.)
> 2. Go to Menu → "Connected accounts" → "Facebook & Instagram" → Connect. Log in with your Facebook test user and
>    select a test Page that has a linked Instagram professional account.
> 3. Go to Content → "Diwali cashew offer" → Publish. Select the Facebook Page and Instagram account, check the
>    preview, tick "I checked this post" and tap "Publish now". The publishing screen shows "Published" with links.
> 4. Analytics shows the post's reactions, comments and likes after a few minutes.
> 5. Connected accounts → Disconnect removes the connection.
> The app language can be changed in Settings; it is set to English for this account.

**Reviewer account (to prepare):** the owner creates the login on `https://dukaansathi.co.in/signup` (an email the
owner controls, e.g. a new Gmail), completes onboarding as a sample shop, and tells Claude the email (never the
password in chat). Claude then gives that shop a temporary Growth subscription (Facebook + Instagram together; the
Free plan allows one account) and adds a ready "Diwali cashew offer" post with a poster. Remove the subscription
after the review.

Never put real passwords in this file or the repository.

---

## 5. Common rejection reasons (and how this pack avoids them)

| Reason | Avoided by |
|---|---|
| Screencast does not show the Meta login and permission dialog | Step 3 shows the real dialog |
| Permission requested but not shown in use | Every permission has a captioned step (3, 5, 7) |
| Reviewer cannot log in / no test data | Section 4 account with a ready post |
| Privacy policy missing data deletion | `/privacy` "Your choices and data deletion" + callback URL (checklist 7–8) |
| Publishing without user action | Every publish needs the owner's tap; Autopilot only after "Approve" |
| `business_management` not justified | Text in section 2 (Pages owned by a business portfolio) |

---

## 6. After approval

1. App Dashboard → switch the app mode to **Live**.
2. Connect your own Page again from `https://dukaansathi.co.in` and publish one post and one reel (end-to-end check).
3. Some Pages need **Page Publishing Authorization** (Page settings) before Instagram/Page publishing works; the
   app shows "permission" errors until it is done.
4. Remove the reviewer's temporary subscription; keep the reviewer login for future reviews.
