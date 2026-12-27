# PackPilot AI — Intelligent Travel Packing Planner

A university final-year AI project that helps travellers create personalized packing checklists based on destination, trip duration, live weather forecasts, travel style, and planned activities.

## Features

- **Landing Page & Dashboard** — Modern SaaS travel-planning interface with trip stats, completion summaries, and empty states.
- **Trip Creation & Geocoding** — Validated trip form with automatic duration calculation and Open-Meteo city search/disambiguation.
- **Live Weather Integration (Open-Meteo)** — Real daily forecasts (temperature range, rain probability, precipitation, wind speed, UV index, weather codes) with proper 16-day forecast limit handling.
- **Weather-Based Packing Suggestions** — Dynamic suggestions generated strictly from real forecast metrics with deduplication and one-click **Add to Checklist**.
- **AI Packing List Generation (Google Gemini)** — Secure server-side endpoint (`POST /api/generate-packing-list`) using `gemini-3.5-flash-lite` returning validated structured JSON across 6 categories, with automatic fallback to local sample generation.
- **Interactive Checklist & Local Storage** — Toggle packed/unpacked, add/remove custom items, mark all packed or reset, filter by category, track progress live, and persist everything in the browser.
- **PDF Export & Print View (`jsPDF`)** — Download branded, multi-page A4 packing lists (`PackPilot_<City>_Packing_List.pdf`) offline with progress, weather summary, custom items, and checked statuses, or print cleanly with `@media print`.

## Tech Stack

- **Frontend:** React 19, Vite 6, Tailwind CSS v4, React Router v7
- **Weather API:** Open-Meteo Geocoding & Forecast APIs (free, no key required)
- **AI API:** Google Gemini API (`gemini-3.5-flash-lite`) via Vercel Serverless Function
- **PDF Export:** `jsPDF` (lazy-loaded on demand)
- **Persistence:** Browser Local Storage
- **Testing:** Node built-in test runner (`node --test`)
- **Deployment:** Vercel (`vercel.json` configured)

## Project Structure

```text
packpilot_ai/
├── api/
│   └── generate-packing-list.js   # Vercel serverless endpoint (keeps API key server-side)
├── public/
├── src/
│   ├── assets/
│   ├── components/                # Navbar, Footer, TripCard, WeatherSection, ChecklistItem, etc.
│   ├── pages/                     # Landing, Dashboard, MyTrips, CreateTrip, PackingResults, NotFound
│   ├── services/                  # weatherService, geminiService, storageService
│   ├── utils/                     # tripHelpers, packingGenerator, packingValidator, weatherRecommendations, pdfExporter
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── tests/
│   └── packpilot.test.js          # Automated unit & mocked integration tests
├── .env.example
├── vercel.json
├── vite.config.js
└── package.json
```

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your Gemini API key:
   ```bash
   cp .env.example .env
   ```
   ```env
   GEMINI_API_KEY=your_api_key_here
   ```
3. Run the development server (includes local middleware for `/api/generate-packing-list` so Gemini works directly under `npm run dev`):
   ```bash
   npm run dev
   ```
4. Run automated tests:
   ```bash
   npm test
   ```
5. Build for production:
   ```bash
   npm run build
   ```

## Deploying to Vercel

1. Push the repository to GitHub (`.env` is gitignored — never commit API keys).
2. Import the project in **Vercel**.
3. Add the environment variable `GEMINI_API_KEY` in **Project Settings → Environment Variables**.
4. Deploy — `vercel.json` automatically routes `/api/*` to serverless functions and all client routes to `index.html`.
