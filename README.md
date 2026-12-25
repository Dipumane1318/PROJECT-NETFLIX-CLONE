# PROJECT-NETFLIX-CLONE

An upgraded, fully responsive, interactive **Netflix India Clone** built with pure **HTML5, CSS3, and Vanilla JavaScript** — zero frameworks, zero build step, and 100% local assets for reliable hosting on GitHub Pages or local viewing.

## Key Features

### Landing Page Experience
- **Modern Cinematic Hero**: Layered vignette backdrop with subtle drift motion, iconic curved red glow divider, sticky glass header that transitions on scroll, and properly linked favicon + SEO metadata.
- **Multi-Language Support (`English`, `हिन्दी`, `मराठी`)**: Live language switcher in both header and footer that translates the UI, validation messages, plans, and FAQ items instantly and persists across refreshes via `localStorage`.
- **Real-Time Email Validation & 2-Step Sign-Up Flow**: Floating-label email forms with inline validation that carry your email directly into a simulated Sign-Up wizard (account setup → plan selection → instant demo membership).
- **Trending Now (Top 10 India) Carousel**: Smooth horizontal scrolling shelf with bold outlined rank badges (`1`–`10`), genre filter chips (`All`, `Movies`, `TV Shows`, `Thriller`, `Sci-Fi`, `Action`, `Drama`, `Kids`), arrow controls, hover quick-actions (`Play Preview` & `My List`), and custom local poster artwork (6 photorealistic posters + 4 bespoke minimalist SVG posters — zero broken external links).
- **More Reasons to Join & Interactive Device Showcase**:
  - Smart TV mockup with looping local video (`assets/video/Video.m4v`) and live Play/Pause toggle.
  - Mobile Offline Download mockup with interactive animated download progress demo.
  - Watch Everywhere synced multi-device mockup (laptop, tablet, phone).
  - Kids Profile preview launcher that opens the kid-safe filtered catalog (`U` & `UA 13+`).
- **Interactive Plans Comparison**: Monthly / Annual billing toggle (`Save 15%`) across Mobile (₹149), Basic (₹199), Standard (₹499), and Premium (₹649) plans; choosing any plan pre-selects it in Sign-Up.
- **Accessible FAQ Accordion**: Six authentic Netflix India FAQs with smooth height transitions, rotating `+` icon, and ARIA attributes.
- **Refined Footer & Info Modals**: Clean 4-column link grid with no duplicate entries and interactive info modals for footer links.

### Interactive Streaming Browse App
Click **Browse App**, **Or explore the interactive demo catalog instantly**, or complete **Sign In / Sign Up**:
- **Profile Selector ("Who's watching?")**: Switch between Dipak, Priya, Family, Kids (kid-safe filter), or create custom profiles saved in `localStorage`.
- **Billboard Hero & Curated Rows**: Rotating featured billboard with blurred ambient backdrop, crisp framed poster, *Continue Watching* progress bars, *Top 10 in India*, *My List*, and genre rows.
- **Live Search & Category Tabs**: Instant debounced search across titles, genres, cast, director, and year, plus responsive category tabs on both desktop and mobile (`Home`, `TV Shows`, `Movies`, `New & Popular`, `My List`).
- **Rich Title Detail Modal**: Cast, director, genres, audio languages, match %, episodes list for series, Like toggle, *My List* persistence, and *More Like This* suggestions.
- **Fullscreen Interactive Preview Player**: Custom video controls with play/pause, scrubbing timeline (automatically saves progress to *Continue Watching*), `-10s` / `+10s` skip, volume/mute, playback speed (`0.75x`–`1.5x`), fullscreen toggle, and keyboard shortcuts (`Space`, `M`, `ArrowLeft`, `ArrowRight`, `Esc`).

## Project Structure

```text
netflix_clone/
├── index.html                  # Semantic HTML5 markup (Landing, Profiles, Browse App, Modals, Player)
├── style.css                   # Responsive CSS3 design system & animations
├── favicon.ico                 # Site favicon
├── js/
│   ├── i18n.js                 # English, Hindi, and Marathi translations
│   ├── data.js                 # Catalog, plans, and default profiles
│   └── app.js                  # Interactive UI, persistence, validation, modals & player logic
├── assets/
│   ├── images/
│   │   ├── bg.jpg              # Hero backdrop collage
│   │   ├── logo netflix.svg    # Brand wordmark
│   │   └── posters/            # Local Top 10 poster artwork (poster-01..10)
│   └── video/
│       └── Video.m4v           # Local preview video loop
└── README.md
```

## How to Run Locally

Simply open `index.html` in any modern web browser, or serve it with a static server (e.g., VS Code Live Server or `python -m http.server`).

## Disclaimer

This is an educational front-end portfolio clone built with HTML, CSS, and JavaScript. Accounts, plans, search, *My List*, and playback are simulated locally in your browser using `localStorage` — no backend, real authentication, or payments are connected.
