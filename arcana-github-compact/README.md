# Arcana Have a Moment?

An iPad-friendly tarot journal for two people, each with a separate private journal. Designed for physical readings with **Tarot of the Divine by Yoshi Yoshitani**.

## Using the journal

- Sign in with your own username and access code. No ChatGPT sign-in or email account is needed.
- Choose a daily draw, mind/body/spirit, or situation spread. Draw physical cards, add optional photos, and select upright or reversed.
- Write first impressions with text, Apple Pencil, or sketches before opening the meanings.
- Use **Full screen** for a large writing page. Pen, eraser, undo/redo, ink colours, lined/dotted/blank paper, and Move page controls stay available while writing. Save is available inside the writing screen.
- **Card guide** shows longer meanings immediately, separate upright/reversed personal notes, and reflections from your past readings with that card.
- Choose Boba the dog, Pip the penguin, or Fern the sprout as a journal buddy. Tap for prompts and reactions. Motion can be paused, and the buddy can be hidden. The operating system's reduced-motion preference is respected. Buddy appearance preferences are device-local and separate for each username.
- Tap **Save reading** or **Save card notes** to save to the hosted cloud. Sign into the same username on another device to continue. Unsaved changes stay in the current tab; there is no offline sync queue.
- Export a reading or card note to JSON for a portable backup. Reading exports include photos and vector strokes. This version has no import interface.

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
```

The API checks create disposable local test users only if local setup is unconfigured. They default to a clearly marked development setup key and fake test access codes. Set the JOURNAL*TEST*\* environment variables when using custom local credentials. The script rejects non-loopback targets and never provisions production accounts.

## Hosting and source control

The app uses React/Vinext on Cloudflare Workers, D1 for account/session/reading/note records, and private R2 objects for photos. `.openai/hosting.json` declares the Site identity and `DB`/`BUCKET` bindings. Drizzle migrations are in `drizzle/`; Sites applies hosted migrations during publication. Existing reading and note schemas are preserved, and account one reuses the previous owner's data namespace so private photo keys continue to work.

The GitHub repository contains source code only. The provided GitHub Actions workflow checks types and builds; it does not automatically deploy this Site. GitHub Pages cannot run these server routes or provide the database and private photo storage. Self-hosting requires equivalent Worker bindings and the two setup secrets.

The maintained Sites starter files support local development and packaging. Its optional ChatGPT helper is unused; application authentication uses `lib/auth.ts` and `/api/auth/*`. Local mock ChatGPT authentication is disabled.

## Content and device notes

Meanings are original general tarot learning notes, not reproductions of the deck's guidebook or folklore. Use Yoshi Yoshitani's guidebook for the deck-specific stories. Coins is also known as Pentacles. Card artwork comes from your own photos. The three animated SVG buddies are original interface illustrations.

The enlarged writing page preserves the original handwriting coordinate scale and extends the available vertical space. Existing strokes retain their shape when switching between normal and full-screen views. Full-screen browser drawing and saving have been checked; pressure sensitivity and palm handling still need a real iPad/Apple Pencil check.


## Compact GitHub upload

This package omits unused starter UI components, the unused connector-error
component, example apps, and unused mobile hook and UI generator configuration.
All tarot journal features, authentication, database migrations, and build files
are retained. Extract this ZIP and upload all its contents together to the root
of your repository. Include dotfiles and folders such as `.github` and `.openai`.
The repository stores source code; uploading it does not deploy the live Site.
