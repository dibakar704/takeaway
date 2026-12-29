# Takeaway

India trip planner, live weather dashboard, budget estimator, and real-time route tracker built with React, Vite, Express, TypeScript, and Leaflet.

## Features

- **All-India Coverage:** Directory of all 28 states and 8 union territories, plus live search and autocomplete for any city or town in India.
- **Real-Time Weather & 7-Day Forecast:** Current conditions (temperature, feels-like, humidity, wind, precipitation) and 7-day forecast powered by Open-Meteo.
- **Live Price Tracking:** Track routes, refresh live price snapshots, view trend sparklines, and set target price alerts (saved locally in the browser).
- **Grounded Fares & Conversational Advisor:** Optional `GEMINI_API_KEY` enables the **Ask Takeaway** chat assistant and Google Search-grounded transport and stay estimates. Without it, the app uses live FX rates and regional benchmarks.
- **Interactive Maps & Exports:** Day-by-day route mapping with Leaflet/OSRM and downloadable `.txt` and printable `.html` itineraries.

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, Leaflet, Lucide Icons
- **Backend / Serverless API:** Express 4, TypeScript (`api/index.ts` for Vercel, `server.ts` for local/Node)
- **Live Data:** Open-Meteo (weather & geocoding), ExchangeRate API (FX), OSRM (driving routes), Wikimedia (images), optional `@google/genai`

## Getting Started

### Prerequisites

- Node.js 22+
- npm

### Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

### Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional | Server-side key enabling **Ask Takeaway** chat and Google Search-grounded fares. Never expose this in client code. |
| `PORT` | Optional | Local HTTP port (defaults to `3000`). |

## API Endpoints

- `GET /api/health` — Server and AI configuration status
- `POST /api/plan` — Generate or modify a trip itinerary
- `POST /api/price-check` — Force-refresh live pricing for a route
- `POST /api/explore-quotes` — Batch route quotes for curated packages
- `POST /api/agent` — Conversational travel advisor (requires `GEMINI_API_KEY`)
- `GET /api/places?q=...` — India-wide city/town autocomplete
- `GET /api/weather?place=...` or `?lat=...&lon=...` — Real-time weather and 7-day forecast
- `GET /api/route?coords=...` — Road route geometry via OSRM
- `GET /api/images?places=...` — Wikimedia location photos
- `GET /api/photo?url=...&fb=...` — Allowlisted image proxy with local fallback

## Scripts

```bash
npm run dev      # Start Express + Vite dev server
npm run lint     # Run TypeScript type-check (tsc --noEmit)
npm run build    # Build production frontend bundle to dist/
npm run start    # Start production Node server (NODE_ENV=production)
```

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Vercel automatically detects `vercel.json` (Vite output in `dist/`, Express API routed through `api/index.ts`).
4. *(Optional)* Add `GEMINI_API_KEY` under **Project Settings → Environment Variables**.
5. Deploy.

## Project Structure

```text
├── .github/workflows/ci.yml   # GitHub Actions type-check & build CI
├── api/index.ts               # Vercel serverless entry point
├── public/assets/aistudio/    # Static & fallback destination images
├── server.ts                  # Express app & local Node server
├── src/
│   ├── components/            # React views & reusable widgets
│   ├── data/                  # All-India catalog & metadata
│   ├── lib/                   # Client API & itinerary export helpers
│   ├── server/                # Planner, agent, and live data services
│   └── types/                 # Shared TypeScript definitions
├── vercel.json                # Vercel build, rewrites & headers config
└── vite.config.ts             # Vite configuration
```
