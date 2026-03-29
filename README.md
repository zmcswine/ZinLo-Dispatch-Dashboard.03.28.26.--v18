# Zinlo App

Short-path, GitHub-friendly, Vercel-ready React + Vite dispatch app.

## Quick start

1. Extract this project to a short path such as `C:\app\zinlo-app`
2. Copy `.env.example` to `.env`
3. Install dependencies:
   - `npm install`
4. Run locally:
   - `npm run dev`
5. Build:
   - `npm run build`

## Firebase

Set these Vite env vars in `.env` and in Vercel Project Settings:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_GOOGLE_MAPS_API_KEY` (optional)

## GitHub upload tips

- Do **not** upload `node_modules`
- Keep the folder name short: `zinlo-app`
- If Windows path errors appear, move the folder to `C:\app\zinlo-app`

## Vercel

Framework preset: **Vite**
Build command: `npm run build`
Output directory: `dist`
