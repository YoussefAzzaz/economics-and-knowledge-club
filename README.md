# نادي الاقتصاد والمعرفة — Economics and Knowledge Club (EKC)

Official static, responsive, trilingual (**Arabic · Français · English**) landing page for the **Economics and Knowledge Club (EKC)** at the Faculty of Economic, Commercial and Management Sciences, Mustapha Stambouli University of Mascara.

---

## Tech Stack

- **Framework:** React 18 + Vite 6 + TypeScript
- **Styling:** Tailwind CSS (strict 6-color design token palette + RTL/LTR logical properties)
- **Animations:** Framer Motion (scroll-reveal, staggered entrances, `prefers-reduced-motion` support)
- **Carousel:** `embla-carousel-react` + `embla-carousel-autoplay` (RTL-aware loop + glassmorphism cards)
- **QR Code:** `qr-code-styling` (SVG, Error Correction Level `H`, club emblem centered)
- **Internationalization:** `i18next` + `react-i18next` + `i18next-browser-languagedetector`
- **Icons:** `lucide-react` (UI icons) + `react-icons` (Instagram & Facebook)

---

## Run Locally

### Prerequisites
- Node.js 18+ and npm

### Commands

```bash
# 1. Install dependencies
npm install

# 2. Start local development server (http://localhost:5173)
npm run dev

# 3. Type-check and build static production bundle into dist/
npm run build

# 4. Preview the production build locally
npm run preview
```

---

## Edit Content Without Touching Components

All visible copy, links, events, and FAQs are separated from UI components:

| What you want to update | File to edit |
|---|---|
| Registration form route, leader dashboard route, Apps Script URL, social & Maps URLs | `src/config.ts` |
| Registration form choice labels & payload types | `src/data/registrationForm.ts` |
| University of Mascara faculties & specialties dropdown lists | `src/data/mascaraUniversity.ts` |
| Upcoming events (titles, descriptions, dates, `featured`, access badges, icons) | `src/data/events.ts` |
| Frequently Asked Questions (AR / FR / EN) | `src/data/faq.ts` |
| Arabic section headings, paragraphs, form copy, dashboard & navigation labels | `src/locales/ar.json` |
| French translations | `src/locales/fr.json` |
| English translations | `src/locales/en.json` |
| Google Sheets webhook & dashboard API script | `google-apps-script/Code.gs` |
| Club logo & social preview image | `public/logo.png`, `public/logo.svg`, `public/og-image.png` |

### Example: Updating an Event Date in `src/data/events.ts`
Replace `'قريبًا'` / `'Bientôt'` / `'Coming soon'` with the announced date:

```ts
date: {
  ar: '18 أفريل 2027',
  fr: '18 avril 2027',
  en: 'April 18, 2027',
},
```

---

## Google Sheets & Club Leader Dashboard Setup

All "Join us" buttons and the Join QR code route students to **`/register`** (the custom trilingual membership form), which shows an instant confirmation screen and syncs each submission in the background to your Google Sheet. The Club Leader Dashboard lives at **`/leader-portal`**.

1. **Open a Google Sheet:** Open an existing Sheet (for example, the Sheet linked to your previous Google Form) or create a blank Google Sheet.
2. **Add the Apps Script backend:**
   - In Google Sheets, click **Extensions -> Apps Script**.
   - Replace the editor contents with the full code from `google-apps-script/Code.gs`.
   - Change `LEADER_PASSCODE` at the top of `Code.gs` from `'EKC-MASCARA-2026'` to your own private club leader passcode.
   - Optionally set `TARGET_SHEET_NAME` if you want to target a specific tab rather than the first sheet tab.
3. **Deploy as a Web App:**
   - Click **Deploy -> New deployment -> Web app**.
   - Set **Execute as** to **Me**.
   - Set **Who has access** to **Anyone** (this allows the static Vercel frontend to submit forms and verify your passcode).
   - Authorize the script and copy the deployed Web App URL ending in `/exec`.
4. **Connect the website:**
   - Open `src/config.ts` and paste your `/exec` URL into `SITE_CONFIG.googleSheets.appsScriptUrl`.
   - Rebuild or push to GitHub so Vercel redeploys.
   *(While `appsScriptUrl` is empty, `/register` and `/leader-portal` run in browser-local preview mode so you can test all flows locally without hitting Google Sheets.)*
5. **View submissions in the Leader Dashboard:**
   - Open **`https://your-site.vercel.app/leader-portal`**.
   - Enter your `LEADER_PASSCODE` to load submission counts, approve or refuse applicants (`Awaiting Approval`, `Accepted`, `Refused`), paginate 5-per-page, filter, inspect full answers, and export filtered results to an Excel workbook (`.xlsx`).
   - Because this repository is public, never store your real production `LEADER_PASSCODE` inside `src/`.

---

## Deploy to Vercel

The project builds to a pure static `dist/` folder and includes `vercel.json` SPA rewrites (`/(.*)` -> `/index.html`) so `/register` and `/leader-portal` work cleanly on direct page loads and refreshes:

1. Push this repository to GitHub.
2. Open [vercel.com/new](https://vercel.com/new) and import the repository.
3. Keep Vercel's auto-detected **Vite** defaults:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Click **Deploy**.

---

## Decisions

1. **WCAG AA Contrast on Orange Elements (`#0C3165` on `#F09C41`):** White text on `#F09C41` yields a `2.20:1` contrast ratio (failing WCAG AA), whereas deep navy `#0C3165` on `#F09C41` achieves **`5.79:1`**. All orange buttons, badges, and the Upcoming Events header use `#0C3165` text.
2. **Logo Framing (`BrandLogo`):** The supplied `public/logo.png` is preserved unmodified (`150×150` deep-navy emblem on an opaque white canvas). Framing it inside a rounded white crest container with calibrated crop scaling (`scale-[1.48]`) keeps the shield legible on dark navy backgrounds (Hero, unscrolled Navbar, Footer) as well as white surfaces and the QR code center.
3. **Guaranteed Arabic First Visit with `localStorage` Persistence:** `i18next-browser-languagedetector` is configured with `order: ['localStorage']` and `fallbackLng: 'ar'`, ensuring first-time visitors always land on Arabic (`dir="rtl" lang="ar"`) regardless of browser locale while saving subsequent language selections to `localStorage` (`ekc-language`).
4. **Distinct Section Compositions:** About Us uses an editorial two-column intro + vertical divided list; Our Goals uses a `3×2` vertical card grid on `#E8EEF7`; Our Activities uses a `2×2` wide horizontal panel grid on `#FFFFFF`; Upcoming Events uses glassmorphism cards over an orange rounded showcase container.
5. **Accessible Carousel Autoplay Control:** Alongside hover-pause and automatic disable under `prefers-reduced-motion: reduce`, a dedicated Pause/Play button is included next to the desktop carousel navigation arrows so users can pause continuous motion at any time.
6. **Palette-Strict Tailwind Configuration & Social Card:** `tailwind.config.js` defines `theme.colors` (rather than `extend.colors`) exclusively with the 6 approved palette tokens so off-palette colors cannot enter the stylesheet. A `1200×630` `public/og-image.png` card using the same palette and club emblem is included for social link previews.
7. **Custom `/register` Form & Background Google Sheets Sync:** Every "Join us" CTA and the QR code routes to `/register` inside the SPA. Submitting valid answers immediately presents the confirmation screen and returns home while sending the payload in the background via `fetch` (`mode: 'no-cors'`, `keepalive: true`, `text/plain;charset=utf-8` to avoid Apps Script CORS preflights).
8. **Leader Portal (`/leader-portal`) Security Model:** Because the repository is public and deployed as static files, leader authentication is checked server-side inside the user's private Google Apps Script deployment (`LEADER_PASSCODE` checked on `doGet`), preventing any secret from being committed in frontend source files. `vercel.json` rewrites all paths to `/index.html` for direct deep-link access.
