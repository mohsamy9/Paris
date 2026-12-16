# Samy in Paris

**[samyinparis.vercel.app](https://samyinparis.vercel.app)**

My food spots in Paris, on a map. I wanted a quick way to answer "where do we eat?" depending on where I am, what I feel like and the budget, so I built it. The app is in French.

## What you can do

- Filter by type of place, cuisine, budget and halal status
- Browse by list, by arrondissement, or around you
- Let "Surprise" pick a place for you
- Keep your favourites, places to try, ratings and reviews with just a username, no email
- Install it on your phone (PWA)

## Stack

React, TypeScript, Vite, Tailwind and Mapbox. Accounts run on a serverless function with Redis (Upstash). Hosted on Vercel.

## Run it

```bash
npm install
npm run dev
```

You need a Mapbox token in `VITE_MAPBOX_TOKEN` to see the map. For online accounts, connect an Upstash Redis database to the Vercel project (`KV_REST_API_URL` and `KV_REST_API_TOKEN`). Without it, accounts stay on the device.

## Notes to self

- Places are in `src/data/places.ts`: `review` for my opinion, `rating` for my mark out of 10
- Photos are in `public/photos/`, their credits in `src/data/photos.ts`
- `public/sw.js` handles offline mode, in production only. Change `VERSION` to clear old caches
- `legacy/` is the first version
