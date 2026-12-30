# SPELL STARS — Generated Word List Data

Generated against the rules agreed in planning: 38 teaching weeks/year
(Autumn 1–14, Spring 15–26, Summer 27–38, matching a 7-week summer holiday,
2-week Christmas, 2-week Easter, and a 1-week half-term in each term),
wordsPerWeek Reception 5 / Year 1 10 / Year 2 12 / Year 3+ 15, letter→word
progression for Reception, and the `capabilities` block (input mode, TTS
rate, session caps, word search grid, definition style) from the previous
planning doc.

## Files

```
years.config.json      -- year list, term structure, per-year capabilities
reception/words.json   -- 190 entries (35 letters, 155 words)
year1/words.json       -- 380 entries
year2/words.json       -- 456 entries
year3/words.json       -- 570 entries
year4/words.json       -- 570 entries
year5/words.json       -- 570 entries
year6/words.json       -- 570 entries
```

## Sourcing

- **Reception**: built from the general Letters and Sounds Phase 2–4 GPC
  progression (public DfE-origin framework, not a specific commercial
  scheme's exact wording). `scheme: "letters-and-sounds"` is a placeholder —
  swap in your actual phonics provider's own sequence if it differs.
- **Years 1–6**: sourced directly from the DfE's **English Appendix 1:
  Spelling** (National Curriculum in England), which is Crown copyright,
  reusable under the Open Government Licence. Years 3/4 and 5/6 use the
  official statutory 100-word lists (split across the two years in each
  pair); all years also draw on the document's non-statutory rule/example
  words.

## Definitions and examples

Every word in every year now has a definition and an example sentence, and
`needsContentReview` is `false` throughout.

| Year | Definition style |
|---|---|
| Reception – Year 4 | Plain, concrete definitions in child-friendly language |
| Year 5 – Year 6 | Etymological: where the word comes from, then what it means |

Years 3–6 were completed in September 2026 (455 distinct words; the rest were
repeats of words already written). The wording is original, but the word
origins are worth a spot check against a reliable dictionary before the next
release. A word that appears in more than one year has the same wording each
time.

## Different words and revision

Every week has a full list, but words come round again so children revise them. The
site shows the number of **different** words (`differentWords` in `years.config.json`,
written by `scripts/count_words.py`), never the number of weekly slots.

Years 3 to 6 first teach every word in the curriculum document, then new words that
follow the same rules (`content-plan/extra-words/`, `source: "rule-extension"`), about
ten a week with five official words to revise, then a round of revision. After any
change run, in this order: `extend_word_lists.py`, `count_words.py`, `build_vocab.py`,
`build_morphology.py`.
