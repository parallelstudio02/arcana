# Arcana Have a Moment?

An iPad-friendly tarot journal for two people, each with a separate private journal. Designed for physical readings with **Tarot of the Divine by Yoshi Yoshitani**.

## Using the journal

- Sign in with your own username and access code. No ChatGPT sign-in or email account is needed.
- Choose a daily draw, mind/body/spirit, past/present/future, two options/things to consider, or relationship-energy spread. An open-ended custom question supports 1–10 cards and editable position names.
- Questions support both typing and a separate Pencil writing page. Both versions save together. The reading list includes a private preview of handwritten questions.
- Readings are grouped by date and numbered in creation order within each day. The list displays the question or Daily draw. Search runs across saved questions, cards, moods, and dates, with paginated history.
- Write what you feel or think about the card, then open its meanings. The extra reflection fields, reversal explainer, and journal pets have been removed from the interface. Historical saved data remains intact.
- Tap **Write full screen** for a large paper surface. Blue, black, red, and green inks have visible labels, with Fine and Medium widths. Pencil/mouse writes; a finger only scrolls. The finger-drawing control and Bold width have been removed. Pen, eraser, undo/redo, and paper styles remain available. Ink follows measured coordinates and pressure directly, with no smoothing filter or stored smoothing preference. Only new segments are painted while writing. Window-level tracking keeps strokes going through pointer-capture loss; long strokes continue in overlapping storage chunks instead of hitting a silent point limit. Writing controls cannot be text-selected, and selection gestures are prevented while ink is active. Save messages float over the page so they do not move the paper. Existing saved coordinates and older stroke widths remain compatible.
- **Daily learning** starts on Day 1 with Ace of Coins, then progresses through Coins, Cups, Swords, Wands, and Major Arcana, for 78 cards. Each lesson includes upright/reversed meanings and a small practice prompt. Learned checkmarks and their dates sync privately per user, and can be unchecked. Days are lesson numbers, not a calendar lock or streak that resets. No scheduled notifications are enabled.
- Each card in **Meanings** has **My notes** with Type/Write controls. Typed notes and handwriting save together with that reading and card; they also appear in the card guide’s reading history. Daily Learning’s **My notes & photo** opens this same reading’s Meanings section, with the same typed notes, handwriting, and photo. It uses the currently open matching reading, otherwise the most recently saved matching reading. If none exists, it opens a new reading for that card, where you can add notes and a photo and tap Save reading. The general upright/reversed card notebook in Card guide remains separate.
- You can take, add, or change a photo directly in Meanings. Tap **Rotate** under an uploaded photo (or Rotate photo in Meanings) to turn it 90 degrees clockwise. The angle saves with the reading and applies to every view. Rotation changes the display without altering the original private photo or the card’s upright/reversed selection.
- **General notes** contains one copy of your supplied tarot reference: five sections, 33 topics, and 156 starting pointers. Tap Edit pointers to change, add, or remove a pointer, then Save notes. The search covers all sections. Saved edits are private per username and sync through D1; stale saves from another device are rejected with a draft-export/reload option. Unsaved changes are guarded when leaving the tab. New accounts receive the starting reference, while saved personal edits are retained.
- **Card guide** keeps longer meanings and your separate upright/reversed personal notes, plus thoughts from earlier readings with each card.
- Tap **Save reading** or **Save card notes** to save to the hosted cloud. Sign into the same username on another device to continue. Unsaved changes stay in the current tab; there is no offline sync queue.
- Export a reading or card note to JSON for a portable backup, including from the full-screen pad's **Export backup** button. Reading exports include photos and vector strokes. This version has no import interface.
- Handwriting saves losslessly in private R2 objects, with searchable reading metadata and revision checks in D1. The former 1.8 MB sketch limit has been replaced with a 16 MB request limit and up to 10,000 strokes per page. Every measured coordinate and pressure value is retained; existing inline handwriting still opens and migrates when next saved. Each save uses an immutable object key, keeping stale-device saves from replacing newer handwriting. Older object versions are retained privately to avoid removing ink from an in-flight read. No database migration is required for this storage format.

## Two-account setup

On a fresh deployment, use the private one-time setup link supplied by the site owner. Choose two different usernames and an access code of at least 12 characters for each. Setup creates both accounts atomically and then permanently closes public registration. The first account retains the previously owner-only journal; the second starts empty.

Access codes are stored as salted scrypt hashes, never plaintext. Sign-in issues random HttpOnly sessions; production cookies are Secure and SameSite=Lax. Sign-in attempts are limited, sessions expire after 30 days, and sign-out revokes the session. Every reading, note, history query, and photo request is scoped to the signed-in user. There is no email-based access-code recovery in this version.

The sign-in page is publicly reachable. Journal APIs and media remain protected by the application's username session. Do not add a platform-wide ChatGPT login requirement when deploying this custom sign-in version.

## Development

Requires Node.js 22.13 or newer.

```sh
npm ci
npm run build
```

Apply the migrations once to a fresh local database, in filename order. For each migration, use:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_lying_randall.sql
```

Replace the final filename for `0001_rich_energizer.sql` and `0002_flashy_deathbird.sql`. Existing local databases only need migrations not already applied.

Copy `.dev.vars.example` to `.dev.vars`. Set `AUTH_SETUP_KEY` to a newly generated random key and `AUTH_SETUP_EXPIRES_AT` to a future Unix timestamp in milliseconds. Generate suitable values with:

```sh
node -e "const c=require('node:crypto');console.log(c.randomBytes(32).toString('hex'));console.log(Date.now()+7*86400000)"
npm run dev
```

Open the printed local URL with `/#setup=YOUR_SETUP_KEY` to create the two local accounts. The key is read from the URL fragment, removed from the address bar, and retained only in that tab's session storage until setup completes. A fragment is not sent in HTTP requests. The local preview is clearly labelled and stores accounts and test data only on that computer.

For hosted deployment, configure both setup values as server secrets. Never include the real `.dev.vars`, setup link, access codes, sessions, database state, or exported journal contents in GitHub.

Checks:

```sh
node node_modules/typescript/bin/tsc --noEmit
npm run build
# Run against an initialized local preview only:
node scripts/check-journal-api.mjs
node scripts/check-reading-flow.mjs
node scripts/check-ink-engine.mjs
node scripts/check-reading-flow.mjs --general-notes
```

The API checks create disposable local test users only if local setup is unconfigured. They default to a clearly marked development setup key and fake test access codes. Set the JOURNAL*TEST*\* environment variables when using custom local credentials. The script rejects non-loopback targets and never provisions production accounts.

## Hosting and source control

The app uses React/Vinext on Cloudflare Workers, D1 for account/session/reading/note records, and private R2 objects for photos. `.openai/hosting.json` declares the Site identity and `DB`/`BUCKET` bindings. Drizzle migrations are in `drizzle/`; Sites applies hosted migrations during publication. Existing reading and note schemas are preserved, and account one reuses the previous owner's data namespace so private photo keys continue to work.

The GitHub repository contains source code only. The provided GitHub Actions workflow checks types and builds; it does not automatically deploy this Site. GitHub Pages cannot run these server routes or provide the database and private photo storage. Self-hosting requires equivalent Worker bindings and the two setup secrets.

The maintained Sites starter files support local development and packaging. The compact GitHub ZIP omits unused UI starter components and example files; it retains all app and build files. Its root index.html forwards GitHub Pages visitors to the hosted app. Uploading source does not deploy the backend on Pages. Its optional ChatGPT helper is unused; application authentication uses `lib/auth.ts` and `/api/auth/*`. Local mock ChatGPT authentication is disabled.

## Content and device notes

Meanings are original general tarot learning notes, not reproductions of the deck's guidebook or folklore. Use Yoshi Yoshitani's guidebook for the deck-specific stories. Coins is also known as Pentacles. Card artwork comes from your own photos.

The enlarged writing page preserves the original handwriting coordinate scale and extends the available vertical space. Existing strokes retain their shape when switching between normal and full-screen views. Full-screen browser drawing and saving have been checked; pressure sensitivity and palm handling still need a real iPad/Apple Pencil check.


## Compact GitHub upload

Extract this ZIP and upload its contents to the root of your repository. Include dotfiles and folders such as `.github` and `.openai`. This package omits unused starter components. The root `index.html` opens the hosted journal; GitHub Pages does not run its private database or backend.
