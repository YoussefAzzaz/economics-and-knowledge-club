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
| Registration form URL, Instagram, Facebook, Google Maps URLs | `src/config.ts` |
| Upcoming events (titles, descriptions, dates, `featured`, access badges, icons) | `src/data/events.ts` |
| Frequently Asked Questions (AR / FR / EN) | `src/data/faq.ts` |
| Arabic section headings, paragraphs, navigation & button labels | `src/locales/ar.json` |
| French translations | `src/locales/fr.json` |
| English translations | `src/locales/en.json` |
| Club logo & social preview image | `public/logo.png`, `public/og-image.png` |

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

## Deploy to Vercel

The project builds to a pure static `dist/` folder and requires **no backend or custom Vercel configuration**:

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
