# Startling Spelling

Free weekly spelling practice for UK primary schools, Reception to Year 6.
Live at <https://spell-stars.thebuddinglearner.com>.

Word lists follow the National Curriculum's English Appendix 1 for Years 1–6 and
Letters and Sounds for Reception, laid out over 39 teaching weeks (38 for Reception).

## What it does

- **Weekly lists** for each year group, opening on this week by the school
  calendar.
- **Practice**: listen and spell, or spell from the meaning, with spaced
  repetition. Sessions can cover a week, a term or everything so far.
- **Games and sheets**: word search, crossword, dictation, eight word games
  (spot the mistake, fill the gap, word builder, missing letters, scramble,
  memory match, odd one out, star hangman), and printable A4 sheets, including a
  draw-a-line matching sheet, in up to six different versions at a time.
- **Your own lessons**: type words or pick spelling rules, group lessons into
  series, and share them by link or QR code.
- **Learners, badges and backups**, kept on the device.
- **Optional account** (18+) that keeps lessons and series in step across
  devices.
- **Optional AI buttons** that write dictation sentences and word meanings.
- **Accessibility**: light, dark, dyslexia and high-contrast themes, text size
  and reduced motion.

## How it is built

- React 19 (Create React App through [craco](https://craco.js.org/)), Tailwind
  CSS, Radix UI, Framer Motion. Installable and usable offline.
- Hosted on Cloudflare Pages. `functions/api/` holds the server side: the
  feedback form, AI dictation and AI meanings.
- Supabase for the optional account.
- Practice progress stays in the browser.

```
src/pages, src/components   screens and UI
src/lib                     logic (spaced repetition, calendar, sync, games)
functions/api               Cloudflare Pages Functions
public/data                 word lists, one folder per year
scripts                     word data, sitemap and ready-made page tools
supabase/schema.sql         database tables and access rules
```

## Running it

Needs Node 20 and Yarn 4 (`corepack enable`).

```bash
yarn install
yarn start        # http://localhost:3000
yarn test         # tests
yarn build        # production build in build/
```

No settings are needed to run the site. `yarn start` does not run the Cloudflare
functions, so feedback and the AI buttons only work when deployed (or under
`wrangler pages dev`).

## Settings

All optional. Copy `.env.example` to `.env.local` for local values.

| Feature | Setup |
|---|---|
| Accounts | [supabase/README.md](supabase/README.md) |
| Feedback form | Bind a KV namespace as `FEEDBACK_KV` and set `ADMIN_PASSWORD` |
| AI dictation and meanings | Notes at the top of [functions/api/dictation.js](functions/api/dictation.js) |

`/admin/feedback` and `/admin/dictation` use `ADMIN_PASSWORD`. Use a long random
value.

## Limits

To stay inside Cloudflare's free allowances:

- AI requests: 20 dictation sets and 10 meaning requests per person per day, 150
  across the whole site. Failed requests count.
- Feedback: 5 messages per address per day, 50 across the whole site.
- Admin: 10 wrong passwords per address locks it out for an hour.

The numbers are in `src/lib/serverLimits.js`, `src/lib/dictation.js`,
`functions/api/meanings.js` and `functions/api/feedback.js`. They are counted in
KV, which is not exact when many requests arrive at once.

## Keeping it up to date

**Term dates.** `src/lib/weekDates.js` lists each school year's first Monday and
holiday weeks (15 autumn, 12 spring and 12 summer teaching weeks; Reception
has 14 in autumn and starts a week later), currently 2026–27 and 2027–28, using typical England dates:
week 1 is the week of the first Wednesday in September. Scottish term dates
differ and aren't covered. Add
the next year before it starts.

**Word lists.** They live in `public/data/<year>/words.json`; see
[public/data/README.md](public/data/README.md). After changing them, run
`python3 scripts/build_vocab.py` and `python3 scripts/build_morphology.py`
(the pieces Word builder uses; read through the output for words that only look
built from parts). Filling in missing meanings and origins is
described in [content-plan/WORD_CONTENT_PLAN.md](content-plan/WORD_CONTENT_PLAN.md).

**Sample puzzles.** The home hero and 404 page draw on `src/data/programme.json`,
generated from `scripts/programme_data.py` by
`python3 scripts/regen_programme_json.py`.

**Privacy.** If you add anything that stores or sends personal data, update the
privacy page and `src/legal/subprocessors.js`.
