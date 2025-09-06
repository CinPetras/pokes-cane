# Pokémon Card Tracker — AI Scan version (Vercel)

This version adds an `/api/scan` serverless endpoint that uses OpenAI Vision (Responses API) to identify a Pokémon card from an uploaded photo.
It expects you to set the following in Vercel Environment Variables:
- `OPENAI_API_KEY` (required): your OpenAI secret key (starts with `sk-`)
- `POKEMONTCG_API_KEY` (optional): if you want the frontend to fetch official images and prices

## Files
- `index.html` — UI and dialogs
- `styles.css` — simple responsive styles
- `app.js` — frontend logic; uploads images to `/api/scan`
- `api/scan.js` — Vercel serverless function (Node) that calls OpenAI Responses API
- `README.md` — this file

## Deploying to Vercel
1. Push the repo to GitHub.
2. In Vercel, create a new project from the repo.
3. Add environment variables under Project Settings → Environment Variables:
   - `OPENAI_API_KEY` (value: your key)
   - (optional) `POKEMONTCG_API_KEY`
4. Deploy — Vercel will serve the static files and the `/api/scan` function automatically.

## Client flow
1. Upload or snap a photo in the browser.
2. Click "Scan (AI)". The image (base64 data URL) is POSTed to `/api/scan`.
3. The serverless function calls OpenAI; the model returns a small JSON with `{ name, set, number }`.
4. The frontend fills these fields; you can then Add the card and (optionally) refresh prices.

## Notes & security
- Never commit your API keys to the repo. Use Vercel Environment Variables.
- The serverless function forwards the image to OpenAI; ensure you follow any data/privacy rules you need.
- This code is a starting point and may need tuning for edge cases and OCR accuracy.
