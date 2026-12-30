#!/usr/bin/env python3
"""Adds the words in content-plan/extra-words/<year>.txt to the yearly lists, in
place of repeats. Safe to run again: it rebuilds the later weeks each time.

Each file has "# <focus>" headings, spelt exactly as in words.json, then
"word|meaning|sentence" lines. Weeks where the curriculum words are first taught
are left alone. After those, Years 3 to 6 run as:
  1. weeks of about ten new words on one to three rules, plus five official
     (statutory) words to revise;
  2. weeks of revision, which bring back every rule word.
Year 2 only has a few missing words, so they replace repeats of other common
exception words.

Afterwards run build_vocab.py, build_morphology.py and count_words.py."""
import json
from collections import Counter, OrderedDict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NEW_PER_WEEK = 10


def read_extra(year):
    groups, focus = OrderedDict(), None
    for line in (ROOT / "content-plan/extra-words" / f"{year}.txt").read_text().splitlines():
        if line.startswith("# "):
            focus = line[2:].strip()
            groups.setdefault(focus, [])
        elif line.strip():
            word, definition, sentence = line.split("|")
            groups[focus].append((word, definition, sentence))
    return groups


def save(path, entries):
    path.write_text(json.dumps(entries, ensure_ascii=False, indent=2) + "\n")


def extend(year):
    path = ROOT / "public/data" / year / "words.json"
    text = path.read_text()
    entries = json.loads(text)
    extra = read_extra(year)
    added = {w[0] for words in extra.values() for w in words}
    base, seen = [], set()  # first teaching of each curriculum word
    for e in entries:
        if e["category"] == "review" or e["word"] in seen or e["word"] in added:
            continue
        seen.add(e["word"])
        base.append(e)
    # What never changes: the baseline week and the first teaching pass, up to the
    # last curriculum word to be taught. (A few are taught under two rules.)
    first = {}
    for i, e in enumerate(entries):
        if e["category"] != "review" and e["word"] not in added:
            first.setdefault(e["word"], i)
    fixed = max(first.values()) + 1

    by_focus = OrderedDict()
    for e in base:
        by_focus.setdefault(e["focus"], e)
    unknown = [f for f in extra if f not in by_focus]
    if unknown:
        raise SystemExit(f"{year}: focus not found: {unknown}")
    new = []
    for focus in by_focus:  # curriculum order
        for word, definition, sentence in extra.get(focus, []):
            like = by_focus[focus]
            if word in seen:
                raise SystemExit(f"{year}: {word} is already taught")
            seen.add(word)
            new.append({**like, "word": word, "source": like["source"] if like["statutory"] else "rule-extension",
                        "definition": definition, "exampleSentence": sentence, "needsContentReview": False})

    statutory = [e for e in base if e["statutory"]]
    rules = [e for e in base if not e["statutory"]]
    # Every rule word again, new and old side by side, rule by rule.
    order = list(by_focus)
    revise = sorted(rules + [e for e in new if not e["statutory"]], key=lambda e: order.index(e["focus"]))

    plan, week_words = entries[:fixed], set()
    weeks = [e["weekOfYear"] for e in entries]
    stat_i = rev_i = new_i = 0

    def pull(pool, i):
        """The next word in the pool that is not in this week already."""
        for step in range(len(pool)):
            e = pool[(i + step) % len(pool)]
            if e["word"] not in week_words:
                return e, i + step + 1
        raise SystemExit("no word left for the week")

    pos = fixed
    week_words = {e["word"] for e in entries[:fixed] if e["weekOfYear"] == weeks[fixed - 1]}
    while pos < len(entries):
        week = weeks[pos]
        if pos == 0 or weeks[pos - 1] != week:
            week_words = set()
        room = sum(1 for w in weeks[pos:] if w == week)
        full = room == sum(1 for w in weeks if w == week)
        picked = []
        if full and new_i < len(new):
            for e in new[new_i:new_i + NEW_PER_WEEK]:
                picked.append((e, False))
                week_words.add(e["word"])
            new_i += NEW_PER_WEEK
        elif full:
            for _ in range(NEW_PER_WEEK):
                e, rev_i = pull(revise, rev_i)
                picked.append((e, True))
                week_words.add(e["word"])
        while len(picked) < room:
            e, stat_i = pull(statutory, stat_i)
            picked.append((e, True))
            week_words.add(e["word"])
        for e, is_revision in picked:
            plan.append({**e, "revision": is_revision})
        pos += room

    out = []
    for slot, e in zip(entries, plan):
        out.append({**{k: e.get(k, slot.get(k)) for k in slot},
                    **{k: slot[k] for k in ("id", "year", "term", "weekOfYear", "weekOfTerm")}})
    save(path, out)
    count = Counter(e["word"] for e in out)
    once = [w for w, n in count.items() if n == 1]
    print(year, "slots", len(out), "different", len(count), "new", len(new), "seen once only", len(once), "most repeats", count.most_common(2))


def year2():
    path = ROOT / "public/data/year2/words.json"
    entries = json.loads(path.read_text())
    focus = "common exception words"
    have = {e["word"] for e in entries}
    todo = [w for w in read_extra("year2")[focus] if w[0] not in have]
    # Take the last repeat of words that come round most, so nothing is lost.
    for word, definition, sentence in todo:
        count = Counter(e["word"] for e in entries)
        i = max(i for i, e in enumerate(entries) if e["focus"] == focus and count[e["word"]] > 1 and e["word"] not in {t[0] for t in todo})
        entries[i] = {**entries[i], "word": word, "definition": definition, "exampleSentence": sentence, "revision": False}
    save(path, entries)
    print("year2 different", len({e["word"] for e in entries}))


for y in ("year3", "year4", "year5", "year6"):
    extend(y)
year2()
