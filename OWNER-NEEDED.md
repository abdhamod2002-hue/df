# Owner Action Checklist — Real Credentials, Links & Assets Needed (`OWNER-NEEDED.md`)

No placeholder emails, phone numbers, social accounts, or unverified YouTube channel IDs are hardcoded in the production interface. Configure the real items below before public launch.

---

## 1. Official YouTube Channel & Live Video Feed (Priority: High)

- **Why needed:** Live video sync in the Homepage Video Library (`#video`) and `/videos` page, plus showing the official "قناة اليوتيوب" button and direct watch links.
- **What to provide in `.env.local` / hosting environment:**
  - `YOUTUBE_API_KEY` — YouTube Data API v3 key (server-side only; never exposed to browser).
  - `NEXT_PUBLIC_YOUTUBE_CHANNEL_ID` — Official channel ID (e.g. `UC...`) for Sheikh Muhammad Ali al-Sabouni's verified channel.
  - `NEXT_PUBLIC_YOUTUBE_CHANNEL_URL` — Full public URL of the official YouTube channel (only when set does the UI display the external YouTube channel CTA).
- **Note:** The archival biographical clip (`about-archive.webp` / `biography-sheet.tsx`) currently cites `@Eilo0o` accurately as an archival recording source (`مصدر التسجيل الأرشيفي على يوتيوب`) rather than claiming it is the Sheikh's official channel. Once `NEXT_PUBLIC_YOUTUBE_CHANNEL_URL` is provided, the Biography Sheet link automatically upgrades to the official channel.

---

## 2. Contact Form Delivery & Official Contact Details (Priority: High)

- **Backend delivery for `POST /api/contact`:**
  - Set `CONTACT_WEBHOOK_URL` (server-side) to forward validated submissions to your email service, Formspree/Resend/Mailgun bridge, Slack/Teams webhook, or archive CRM.
  - Missing destinations return 503 in every environment. Configure NEWSLETTER_WEBHOOK_URL separately. Both receivers must honor Idempotency-Key. Enable TRUST_PROXY only behind a trusted proxy that rewrites X-Forwarded-For.
- **Public official contact channels (optional display over the Kaaba card):**
  - `NEXT_PUBLIC_CONTACT_EMAIL` — Real official archive inbox (e.g., `info@<your-domain>`). Left blank by default so no invented email is displayed.
  - `NEXT_PUBLIC_CONTACT_PHONE` — Real official phone number (if desired). Left blank by default so no invented number is displayed.

---

## 3. Production Domain, SEO & Social Profiles (Priority: Medium)

- `NEXT_PUBLIC_SITE_URL` — Final production domain (e.g., `https://alsabouni.org`). Used for Open Graph `og:url`, canonical metadata, and Schema.org JSON-LD.
- Update `public/robots.txt` (`Sitemap:` URL) and `public/sitemap.xml` (`<loc>` entries) with the final production domain once DNS is live.
- **Official Social Links (if any exist):** Provide verified URLs for X/Twitter, Telegram, Facebook, or SoundCloud if you want social icons added to the footer and Schema.org `sameAs`.

---

## 4. Media & Archival Assets (Priority: Medium)

- **Digital Index (`#digital-index`) preview photography:**
  - Sections 01 (`عن الشيخ`), 02 (`الكتب`), and 04 (`الصوتيات`) use authentic photographs (`about-archive.webp`, `library.webp`, `portrait.webp`).
  - Sections 03 (`الفتاوى`) and 05 (`المرئيات`) currently use clean architectural SVG emblems (`digital-index.ts`) because no dedicated photographs exist for those two scenes yet. Supplying high-resolution photographs (min `800×1000px`, 4:5 portrait crop) will elevate all 5 hover previews uniformly.
- **Video Thumbnails (`src/lib/videos.ts`):**
  - Curated fallback cards use geometric gold-on-obsidian emblems when YouTube API credentials are not configured. Once `YOUTUBE_API_KEY` + `NEXT_PUBLIC_YOUTUBE_CHANNEL_ID` are set, real video thumbnails and playable `youtube-nocookie.com` embeds populate automatically.
- **Open Graph Share Image (`og:image`):**
  - Currently points to `/images/about-archive.webp`. Providing a dedicated `1200×630` Arabic typographic social share card (`public/images/og-card.jpg`) is recommended for crisp WhatsApp / X / Telegram link previews.

---

## 5. Attribution & Licensing Check (Priority: Low)

- **Holy Kaaba photograph (`public/images/kaaba.jpg`):** Currently credited on-card as `المسجد الحرام · عدسة Adli Wahid (CC BY-SA 4.0)`. Please confirm you wish to keep this Wikimedia Commons CC BY-SA 4.0 image with its visible attribution or replace it with an archive-owned photograph.
- **Audio Library external link:** Points to `https://www.alukah.net/audio_books/0/25602/` for the complete audiobook *"من كنوز السنة"*. Confirm this external link remains approved for production.
