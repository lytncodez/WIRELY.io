# Wirely

Find what's next: jobs, internships, events and courses, with a profile that updates itself.

## What's inside

```
wirely/
├── client/            The app (plain HTML, CSS and JavaScript, no build step)
│   ├── index.html
│   ├── styles.css     All the styling: colours, tickets, stickers, sheets
│   ├── app.js         Every screen and button
│   ├── core.js        All the app logic (shared by the browser and the server)
│   ├── store.js       Talks to the server, or runs on its own in demo mode
│   ├── avatars.js     Psychedelic generated avatars and profile covers
│   ├── manifest.webmanifest + sw.js   Makes it installable on a phone
│   └── icons/         Opal asterisk app icon (180, 192, 512, 1024) + logo
└── server/
    ├── server.js      Zero-dependency Node server: accounts, sessions, API
    └── package.json
```

## Run it

You need Node 18 or newer. Nothing to install.

```bash
cd wirely/server
npm start
```

Open http://localhost:3000. Data is saved in `server/data/wirely.json`.

If you open `client/index.html` without the server, the app runs in **demo mode**: everything still works, but it is saved only in that browser.

## Install it on a phone

Deploy the `wirely` folder to any Node host (Render, Railway, Fly.io). Start command: `node server/server.js`. Set `DATA_DIR` to a persistent disk path so data survives restarts.

On the phone, open the site, then:
- **Android (Chrome):** menu → *Add to Home screen* / *Install app*
- **iPhone (Safari):** Share → *Add to Home Screen*

It opens full screen with the opal asterisk icon.

## What works

**For members**
- Splash, onboarding, sign up / log in, password reset by email code, demo accounts
- Pick skills, interests and city; "Fits you" and "Near you" matching, ranked by skills, interests, city and who you follow
- **Home:** greeting, Closing soon countdowns, filters (incl. Following), ticket posts, "This week in your city" and "Picked for you" sections mixed into the feed, loads more as you scroll
- Like, comment, send (share), save, report (3 reports hide a post), follow people and organisations
- Apply with a short note; track Applied → Reviewed → Interview → Offer; accept offers; withdraw
- Active internship: weeks ring, tasks you can tick and add, "I've finished" → the organisation confirms
- **Events:** search, city, category, 7-day strip, register, then **check in at the door with the organiser's 6-letter code**
- **Profile:** your photo or a generated avatar, followers, "Verified on Wirely" (only checked-in events, completed courses and confirmed internships), coming up, saved, posts
- Dark mode (Auto / Light / Dark)

**For organisations**
- Sign up as an organisation (shows "verification pending" until you verify them; set `verified: true` in the data)
- **Dashboard:** open posts, applicants, new to review, registered
- Move applicants through stages, decline or reconsider, see their skills and note
- Check-in code for every event, check people in by hand, mark course completions, confirm internship completions
- Post internships, jobs, events, courses, training and updates, with an optional picture
- Organisation profile with followers

**Under the hood**
- Fonts are bundled (`client/fonts`), so the look never depends on Google Fonts
- Passwords hashed with scrypt, 30-day sessions, rate-limited login and reset
- Reset codes are emailed through Resend when `RESEND_API_KEY` is set (and `MAIL_FROM`), otherwise printed in the server log
- `npm test` runs the core tests (apply → offer → completion, check-in, reporting, follows, posting rules)

Demo accounts: on the login screen tap **Try as a member** (Esi) or **Try as Studio Kora** (organisation). Turn them off in production with `DISABLE_DEMO=1`.

## Still to do

1. **PostgreSQL.** The JSON file is fine for a pilot, not for many users at once. All queries live in `client/core.js`.
2. **Email verification** on sign-up, and an admin screen to verify organisations.
3. **Push notifications** (the notifications list is ready; it needs Web Push).
4. **Your avatar art** in place of the generated avatars (`client/avatars.js`).
5. **Native store apps** with Capacitor, and only re-rendering what changed once the feed gets big.
