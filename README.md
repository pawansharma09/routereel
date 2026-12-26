# RouteReel — Travel Route Map Animation Studio

Turn your trips into smooth, watermark-free animated map videos for **Instagram Reels, YouTube Shorts, and vlogs**—right in your browser. Zero sign-ups, zero paid APIs, and 100% private.

**Live Demo:** https://routereelgov.vercel.app/

---

## Features

- **Simple 3-Step Flow:** Guided **Stops → Look & Sound → Save Video** interface built for everyone, with no confusing editor jargon.
- **2D Map & 3D Globe:** Switch between Dark, Light, Vintage, and Satellite map styles with smooth camera flyovers.
- **Every Way You Travel:** Animate **Flight, Train, Bus, Car, Motorbike, Ship, and Walking** legs with rotating icons, custom route styles (curved flight arcs, dashed rail lines, optional real road routes), and optional leg labels like *Vande Bharat* or *IndiGo 6E*.
- **Stop Photos & Micro-Captions:** Attach local photos to any stop so large rounded photo cards pop up during playback—or drop multiple photos to auto-plot your route from their saved location data.
- **Custom & Built-In Sound:** Export with **No Sound** (ideal for adding trending music inside Instagram Reels), pick from 3 built-in royalty-free ambient tracks, or upload your own MP3/WAV/M4A clip.
- **Watermark-Free Video Export:** Save vertical **Reels (`9:16`)**, **Square (`1:1`)**, or **Widescreen (`16:9`)** videos directly in your browser with zero watermarks or paywall limits.
- **Speed & Pacing Control:** Play at `0.5x–3x`, adjust trip duration (`5s–300s`), and pause at each stop so viewers can take in your photos.
- **Travel Passport End Card:** Wraps up with total distance (km), cities/stops visited, states/countries count, and transport modes used.
- **Mobile & Desktop Friendly:** Works smoothly on Android, iOS, and desktop browsers—with trips auto-saved locally in `localStorage`.

---

## Privacy First

Everything runs **100% client-side in your browser**. Your trip photos, custom audio files, and saved itineraries never leave your device.

---

## Built With

- **Frontend:** [Vite](https://www.google.com/search?q=https%3A%2F%2Fvitejs.dev%2F) + [React](https://www.google.com/search?q=https%3A%2F%2Freact.dev%2F) + [Tailwind CSS](https://www.google.com/search?q=https%3A%2F%2Ftailwindcss.com%2F)
- **Maps & Routing:** [MapLibre GL JS](https://www.google.com/search?q=https%3A%2F%2Fmaplibre.org%2F), Carto / OpenFreeMap tiles, OpenStreetMap Nominatim (search), and OSRM (optional road routes)
- **Geometry & Animation:** [Turf.js](https://www.google.com/search?q=https%3A%2F%2Fturfjs.org%2F) + HTML5 Canvas + Web Audio API + `MediaRecorder`
- **Icons & Metadata:** [Lucide React](https://www.google.com/search?q=https%3A%2F%2Flucide.dev%2F) & `exifr` *(for photo-to-route)*
- **Hosting & Analytics:** [Vercel](https://www.google.com/search?q=https%3A%2F%2Fvercel.com%2F) + `@vercel/analytics`

---

## Run Locally

```bash
# 1. Clone the repository
git clone https://github.com/your-username/your-repo-name.git
cd your-repo-name

# 2. Install dependencies
npm install

# 3. Start the dev server
npm run dev
```

To create a production build:

```bash
npm run build
npm run preview
```

---

## Deploy on Vercel

1. Push this repository to GitHub.
2. Go to [vercel.com/new](https://www.google.com/search?q=https%3A%2F%2Fvercel.com%2Fnew) and import the repo.
3. Keep the default Vite settings:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Click **Deploy**—no environment variables required.
5. Open your project's **Analytics** tab in Vercel and click **Enable** to start viewing `@vercel/analytics` traffic.

---

## Keyboard Shortcuts

- `Space` — Play / Pause animation
- `R` — Replay from the start

---

## Notes & Attribution

- Map data © [OpenStreetMap](https://www.google.com/search?q=https%3A%2F%2Fwww.openstreetmap.org%2Fcopyright) contributors; basemaps by Carto / OpenFreeMap.
- For best results on long exports, keep the browser tab open until the video finishes saving (under 2 minutes works smoothly on most phones and laptops).
- Want to use trending Bollywood or pop songs? Choose **No Sound** when exporting and attach the audio directly inside Instagram Reels.

---

## License

This project is open for personal and educational use. Feel free to customize, remix, and share!
