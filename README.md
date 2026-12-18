# Zinda Ho?

**Try it:** https://zinda-ho.zinda-ho.workers.dev

One tap a day tells your family you are okay. Miss it, and they are asked to check on you.

- Daily check-in with a reminder before the family is told
- Family list, chat and "thinking of you" nudges
- Travel mode: "home by 11 PM"
- English, Roman Urdu and Urdu
- Installs to the phone's home screen

Zinda Ho? is not an emergency service. In an emergency call 15 or 1122.

## Run it on your computer

```
npm install
npm run dev
```

Open http://localhost:8787. Run the tests with `npm test`.

## How it works

- `public/` is the mobile web app. No framework and no build step.
- `src/` is the server, a Cloudflare Worker. Every minute it looks for missed taps and sends the reminders and alerts, so it works even when the phone is off.
- `migrations/` is the database (Cloudflare D1).

Travel location is shown to family only when someone is late, and is deleted when they reach home.
