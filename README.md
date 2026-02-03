# Erfan Davoodi Nasr Portfolio

Everything you need is documented here in a single README.

## 1) Deploy (cPanel, no build)
1. Upload the entire project folder contents to `public_html/`.
2. Keep this structure intact: `css/`, `js/`, `data/`, `assets/`, `fonts/`, `icons/`.
3. Open `your-domain.com/index.html`.

## 2) Replace Assets (Profile + Resume + Fonts + Icons)
- Profile photo: replace `assets/profile.jpg` (recommended 420x520 or similar ratio).
- Resume PDF: replace `assets/resume.pdf`.
- Font: place `fonts/Vazirmatn-Regular.woff2` (required).
- Icons: replace these placeholders with your real PNGs:
  - `icons/icon-192.png`
  - `icons/icon-512.png`
  - `icons/maskable-192.png`
  - `icons/maskable-512.png`

## 3) Edit Content (Bilingual)
- All content lives in:
  - `data/en.json`
  - `data/fa.json`

## 4) Language Persistence
- Language is stored in `localStorage` under `preferredLang`.
- You can force a language with `?lang=fa` or `?lang=en`.

## 5) PWA / Offline / Install
### PWA Local Test
1. Run a static server: `python -m http.server 8000`
2. Open `http://localhost:8000/index.html`
3. DevTools → Application → check Service Worker + Manifest

### Install Prompt
- The “Install App” banner only appears when `beforeinstallprompt` is available.
- Dismissal is stored in `localStorage` so it doesn’t reappear.

### Offline Behavior
- Core pages and assets are precached.
- Navigation uses network-first with `offline.html` fallback.
- JSON uses stale-while-revalidate.
- PDF is cached on first request and available offline afterward.

## 6) Lighthouse Checklist (Target ≥ 90)
- Single CSS file and single JS file.
- `defer` on JS to avoid render blocking.
- Self-hosted Vazirmatn WOFF2 with `font-display: swap`.
- Preload primary font file in `<head>`.
- Use width and height for images to avoid CLS.
- Clean semantic HTML and accessible nav toggle.
- Minimal JS and no heavy dependencies.
- PWA assets included (manifest, service worker, icons).